#!/bin/bash
# NFC enablement prep on production (item (a), without the key directory; deployment/NFC-ENABLEMENT.md, NFC-HANDOFF.md
# "Expiry and backups"). NFC_TAP_ENABLED stays ABSENT: turning taps on is the owner's go, not this installer.
#   1. Connection budget: ALTER ROLE sophomores_production CONNECTION LIMIT 22 -> 46 (online). Per app process the pools
#      add to 23 (Payload 10, nfc-read 3, nfc-write 4, member-auth 4, recovery 2); a swap runs two processes. 46 + key job
#      4 + cleanup 1 + read role 1 = 52 of the 57 usable (max_connections 60, 3 reserved).
#      Handoff cleanup role sophomores_production_nfc_cleanup: login, CONNECTION LIMIT 1, NO password. PostgreSQL's
#      parsed pg_hba rules must send it to trust on the container's local socket only and require a password on every
#      host rule; the installer then proves it logs in through the socket and is refused over TCP. SELECT and DELETE on
#      public.nfc_tap_handoffs plus UPDATE on its id column only (PostgreSQL requires an UPDATE privilege for the
#      cleanup's FOR UPDATE SKIP LOCKED).
#   2. app.env: NFC_TAP_FINGERPRINT_SECRET (32 random bytes, base64url, generated on the host once and never printed; an
#      existing value must be a canonical 32-byte encoding and is kept, never rotated). The only NFC names app.env may
#      carry are NFC_TAP_ENABLED, NFC_TAP_FINGERPRINT_SECRET and NFC_TAP_KEY_FILE; the key file and its mount come with the
#      key-directory step. app.env is read when a container is created: the value reaches the app at the next deploy.
#   3. The backup script (dumps exclude the handoff rows; the restore check asserts the restored table is empty) and the
#      alert script (it accepts the cleanup unit), installed BEFORE the cleanup unit, so its first failure is handled.
#   4. production-nfc-handoff-cleanup.{service,timer}: nfc-handoff-cleanup.sql + nfc-handoff-stale-check.sql once a
#      minute; a failure (including expired handoffs older than 5 minutes) mails the owner at most once an hour. Its first
#      run is the LAST step and the only one that deletes rows.
# One-shot: --check (read only) first. --apply copies and fsyncs everything it replaces BEFORE the first change and
# prints the manual recovery; any failure undoes every step it made, in reverse, and verifies. Not restorable: expired
# handoff rows the first cleanup run deleted (expired by definition; the app never reads them again).
#   sudo bash 20261206-nfc-prep.sh [--check]
#   sudo bash 20261206-nfc-prep.sh --apply
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"   # deployment/ops of the reviewed checkout
PG=sophomores-production-pg; DB=sophomores_production; APPROLE=sophomores_production; DBNET=sophomores-production-db
CROLE=sophomores_production_nfc_cleanup; LIMIT_OLD=22; LIMIT_NEW=46; KJROLE=sophomores_production_key_job
ENVF=/etc/sophomores/production/app.env
SQLDST=/usr/local/share/sophomores/nfc-handoff-cleanup.sql
SVC=production-nfc-handoff-cleanup.service; TMR=production-nfc-handoff-cleanup.timer
BACKUP_BIN=/usr/local/sbin/sophomores-preview-db-backup; BACKUP_BASE=173482c893769a088ced554aafee166816eb5cbc61a9739ead4b7069f3e952eb
ALERT_BIN=/usr/local/sbin/sophomores-preview-db-backup-alert; ALERT_BASE=dad7e0092faf8c23efb070ee5bbf6039d1606c11429c1a632e4631c7927d28c4
# The reviewed repo files, pinned whole.
declare -A PIN=(
  [preview-db-backup.sh]=56da98d872feb3ed0b3b9216df9240d5d8474905c4706b9eed32763fee835985
  [preview-db-backup-alert.sh]=399bb3681cf686e5bb77d62f6224edbbbce41c5fb760c8d1c483a47de64775be
  [nfc-handoff-cleanup.sql]=af886b7d8ef972ab36269d7b450966a5aae2670df83b4514171b0d82ce685056
  [nfc-handoff-stale-check.sql]=a58d287a25a1cc4e0cb2907395bc6f3c4984ba76389b965647cc3a166149e118
  [production-nfc-handoff-cleanup.service]=418c53073a9235e5f1606ddf509feb3c919e2fcda39edcaf0a316e7a21c3444c
  [production-nfc-handoff-cleanup.timer]=144edc1ea5312189c745ef75891c77565fc9253c7c0cc2cca3425574444f9693
)
OPS=/var/lib/sophomores-ops/nfc-prep-20261206
RUN="$OPS/run-$(date -u +%Y%m%dT%H%M%SZ)"; RECEIPT="$RUN/receipt.txt"
MODE=check
case "${1:-}" in ""|--check) ;; --apply) MODE=apply ;; *) echo "nfc-prep: FAIL: only --check or --apply"; exit 1 ;; esac
STEP=0          # set BEFORE each mutation: 1 database, 2 app.env, 3 backup and alert scripts, 4 cleanup files and units
FIRST_DELETE=0  # set BEFORE the first cleanup run, the only step that deletes rows
START_LOCAL="$(date '+%Y-%m-%d %H:%M:%S')"   # the journal window the alert line is read from

say() { if [ -d "$RUN" ]; then echo "nfc-prep: $*" | tee -a "$RECEIPT"; else echo "nfc-prep: $*"; fi; }
die() { say "FAIL: $*"; exit 1; }
d() { timeout 60 docker "$@"; }
sha() { sha256sum < "$1" | cut -d' ' -f1; }
# q <db> <sql>: the superuser through the container's local socket (as installer B), one transaction, stop on error.
q() { printf '%s\n' "$2" | d exec -i "$PG" sh -c 'exec psql -U "$POSTGRES_USER" -q -X -1 -v ON_ERROR_STOP=1 -At -F "|" -d "$0"' "$1"; }
put_inode() { # put_inode <dst> <src>: the bytes of src into dst's own inode (owner and mode kept), fsynced
  python3 - "$1" "$2" <<'PY'
import os, sys
dst, src = sys.argv[1:]
data = open(src, "rb").read(); st = os.stat(dst)
fd = os.open(dst, os.O_WRONLY | os.O_NOFOLLOW)
try:
    os.ftruncate(fd, 0); view = memoryview(data)
    while len(view): view = view[os.write(fd, view):]
    os.fsync(fd)
finally:
    os.close(fd)
st2 = os.stat(dst)
if (st.st_ino, st.st_uid, st.st_mode) != (st2.st_ino, st2.st_uid, st2.st_mode) or open(dst, "rb").read() != data: sys.exit("not the same inode or the bytes differ")
PY
}
# The role is dropped only if it exists (a rolled-back creation leaves none), in its own transaction.
DROP_ROLE_SQL="DO \$\$ BEGIN IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '$CROLE') THEN
  EXECUTE 'REVOKE ALL ON public.nfc_tap_handoffs FROM $CROLE'; EXECUTE 'REVOKE ALL ON SCHEMA public FROM $CROLE';
  EXECUTE 'REVOKE ALL ON DATABASE $DB FROM $CROLE'; EXECUTE 'DROP ROLE $CROLE'; END IF; END \$\$;"
LIMIT_SQL="ALTER ROLE $APPROLE CONNECTION LIMIT $LIMIT_OLD;"
units_gone() { # both units stopped, unloaded and their files removed
  local s; s="$(systemctl show -p ActiveState --value "$SVC" 2>/dev/null || true)"
  case "$s" in active|activating|deactivating|reloading) return 1 ;; esac
  [ "$(systemctl show -p ActiveState --value "$TMR" 2>/dev/null || true)" != active ] &&
  [ ! -e "/etc/systemd/system/$SVC" ] && [ ! -e "/etc/systemd/system/$TMR" ] &&
  [ "$(systemctl show -p LoadState --value "$SVC" 2>/dev/null)" = not-found ] && [ "$(systemctl show -p LoadState --value "$TMR" 2>/dev/null)" = not-found ]
}
# alert_idle: the first-failure alert for the cleanup unit is neither queued nor running, seen on two polls two seconds apart.
# systemd queues OnFailure as its own job, so the cleanup units being gone does not mean the alert has finished.
ALERT_INST="preview-db-backup-alert@$SVC.service"
alert_busy() {
  systemctl list-jobs --no-legend 2>/dev/null | grep -qF "$ALERT_INST" && return 0
  case "$(systemctl show -p ActiveState --value "$ALERT_INST" 2>/dev/null)" in activating|active|deactivating|reloading) return 0 ;; esac
  return 1
}
alert_idle() {
  local i=0 quiet=0
  while [ "$i" -lt "${ALERT_WAIT_TRIES:-120}" ]; do
    if alert_busy; then quiet=0; else quiet=$((quiet + 1)); [ "$quiet" -ge 2 ] && return 0; fi
    sleep "${ALERT_POLL_SECONDS:-2}"; i=$((i + 1))
  done
  return 1
}
undo() {
  local rc=$? ok=1 quiet=1 i
  trap - ERR EXIT
  if [ "$STEP" -gt 0 ]; then
    say "undoing every step made, in reverse (exit $rc)"
    if [ "$STEP" -ge 4 ]; then
      systemctl disable --now "$TMR" >/dev/null 2>&1 || say "undo: disabling $TMR reported an error"
      systemctl stop "$SVC" >/dev/null 2>&1 || say "undo: stopping $SVC reported an error"
      rm -f -- "/etc/systemd/system/$SVC" "/etc/systemd/system/$TMR" "$SQLDST" || ok=0
      systemctl daemon-reload || ok=0
      systemctl reset-failed "$SVC" "$TMR" >/dev/null 2>&1 || true
      for i in $(seq 1 70); do units_gone && break; sleep 1; done
      units_gone || { ok=0; quiet=0; say "undo: the cleanup units are NOT confirmed stopped and gone: the role is left in place"; }
    fi
    if [ "$STEP" -ge 3 ]; then
      { install -m 700 -o root -g root "$RUN/backup.orig" "$BACKUP_BIN" && [ "$(sha "$BACKUP_BIN")" = "$BACKUP_BASE" ]; } || ok=0
      # The alert handler is restored only after any queued or running first-failure alert for the cleanup unit has
      # finished: otherwise that alert runs the old handler, which refuses this unit, and no mail is sent.
      if alert_idle; then
        say "undo: the first-failure alert for $SVC is idle; its last journal line: $(journalctl -u "$ALERT_INST" --since "$START_LOCAL" -o cat --no-pager 2>/dev/null | tail -1 | cut -c1-200)"
        { install -m 700 -o root -g root "$RUN/alert.orig" "$ALERT_BIN" && [ "$(sha "$ALERT_BIN")" = "$ALERT_BASE" ]; } || ok=0
      else
        ok=0
        say "undo: an alert job for $SVC is still queued or running after the wait: the alert handler is NOT restored; restore it by hand once it finishes (manual recovery, step 2)"
      fi
    fi
    if [ "$STEP" -ge 2 ]; then { put_inode "$ENVF" "$RUN/app.env.orig" && cmp -s "$ENVF" "$RUN/app.env.orig"; } || ok=0; fi
    if [ "$STEP" -ge 1 ]; then
      if [ "$quiet" = 1 ]; then
        q "$DB" "$DROP_ROLE_SQL" >/dev/null || ok=0
        [ "$(q postgres "SELECT count(*) FROM pg_roles WHERE rolname = '$CROLE'")" = 0 ] || ok=0
      fi
      q postgres "$LIMIT_SQL" >/dev/null || ok=0
      [ "$(q postgres "SELECT rolconnlimit FROM pg_roles WHERE rolname = '$APPROLE'")" = "$LIMIT_OLD" ] || ok=0
    fi
    [ "$FIRST_DELETE" = 0 ] || say "not restorable: the expired handoff rows the first cleanup run deleted (expired; the app never reads them)"
    if [ "$ok" = 1 ]; then say "UNDONE: units removed, scripts and app.env as before, cleanup role absent, $APPROLE limit $LIMIT_OLD"
    else say "FAILED: THE UNDO DID NOT COMPLETE. Recovery commands are in $RECEIPT"; fi
  fi
  exit "$rc"
}

# --- preconditions (read only) --------------------------------------------------------------------------------------
[ "$(id -u)" = 0 ] || { echo "nfc-prep: FAIL: run as root"; exit 1; }
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then echo "nfc-prep: FAIL: certbot window (02:30-03:30 KST)"; exit 1; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 530 ]; then echo "nfc-prep: FAIL: backup and restore-check window (04:10-05:30 KST)"; exit 1; fi
install -d -m 700 "$OPS"; mkdir -m 700 "$RUN" || { echo "nfc-prep: FAIL: run folder exists"; exit 1; }; sync -- "$OPS"
for u in production-db-backup.service production-db-restore-check.service; do
  case "$(systemctl show -p ActiveState --value "$u" 2>/dev/null)" in active|activating) die "$u is running" ;; esac
done
for f in "${!PIN[@]}"; do [ "$(sha "$SRC/$f")" = "${PIN[$f]}" ] || die "the repo's $f is not the reviewed file"; done
[ "$(sha "$BACKUP_BIN")" = "$BACKUP_BASE" ] || die "$BACKUP_BIN is not the reviewed installed file"
[ "$(sha "$ALERT_BIN")" = "$ALERT_BASE" ] || die "$ALERT_BIN is not the reviewed installed file"
[ -f /etc/systemd/system/preview-db-backup-alert@.service ] || die "the alert unit preview-db-backup-alert@.service is not installed"
for f in "/etc/systemd/system/$SVC" "/etc/systemd/system/$TMR" "$SQLDST"; do [ ! -e "$f" ] || die "$f already exists"; done
# app.env: a root 0600 regular file; NFC names only from the allowlist; the flag absent; an existing secret canonical.
{ [ -f "$ENVF" ] && [ ! -L "$ENVF" ] && [ "$(stat -c '%U %a' "$ENVF")" = "root 600" ]; } || die "$ENVF is not a root 0600 regular file"
bad="$(grep -oE '^NFC_[A-Za-z0-9_]*=' "$ENVF" | grep -vxE 'NFC_TAP_(ENABLED|FINGERPRINT_SECRET|KEY_FILE)=' || true)"
[ -z "$bad" ] || die "app.env carries an NFC name outside the allowlist: ${bad//=/}"
! grep -q '^NFC_TAP_ENABLED=' "$ENVF" || die "app.env already has NFC_TAP_ENABLED: enabling is the owner's go, not this installer"
case "$(grep -c '^NFC_TAP_FINGERPRINT_SECRET=' "$ENVF" || true)" in
  0) FP=new ;;
  1) # The app decodes it as base64url and requires exactly 32 bytes that re-encode to the same text (tap-entry-runtime.ts).
     python3 - "$ENVF" <<'PY' || die "the existing NFC_TAP_FINGERPRINT_SECRET is not a canonical 32-byte base64url value (not rotated; fix by hand)"
import base64, binascii, re, sys
v = [l[len("NFC_TAP_FINGERPRINT_SECRET="):].rstrip("\n") for l in open(sys.argv[1], encoding="utf-8") if l.startswith("NFC_TAP_FINGERPRINT_SECRET=")][0]
if not re.fullmatch(r"[A-Za-z0-9_-]{43}", v): sys.exit(1)
try: raw = base64.urlsafe_b64decode(v + "=")
except (binascii.Error, ValueError): sys.exit(1)
if len(raw) != 32 or base64.urlsafe_b64encode(raw).decode().rstrip("=") != v: sys.exit(1)
PY
     FP=keep ;;
  *) die "app.env has more than one NFC_TAP_FINGERPRINT_SECRET" ;;
esac
# Database.
[ "$(d inspect -f '{{.State.Running}}' "$PG")" = true ] || die "$PG is not running"
PGIMG="$(d inspect -f '{{.Config.Image}}' "$PG")" || die "cannot read $PG's image"
[ "$(q postgres "SHOW max_connections")|$(q postgres "SHOW superuser_reserved_connections")" = "60|3" ] || die "max_connections is not 60 with 3 reserved"
[ "$(q postgres "SELECT rolconnlimit FROM pg_roles WHERE rolname = '$APPROLE'")" = "$LIMIT_OLD" ] || die "$APPROLE's connection limit is not $LIMIT_OLD"
[ "$(q postgres "SELECT rolconnlimit FROM pg_roles WHERE rolname = '$KJROLE'")" = 4 ] || die "$KJROLE's connection limit is not 4"
[ "$(q postgres "SELECT count(*) FROM pg_roles WHERE rolname = '$CROLE'")" = 0 ] || die "$CROLE already exists"
[ "$(q "$DB" "SELECT to_regclass('public.nfc_tap_handoffs') IS NOT NULL")" = t ] || die "public.nfc_tap_handoffs does not exist"
[ "$(q "$DB" "SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'nfc_tap_handoffs' AND column_name IN ('id','expires_at')")" = 2 ] || die "nfc_tap_handoffs has no id and expires_at"
# PostgreSQL's PARSED authentication rules (pg_hba_file_rules: includes resolved, in rule order): no rule in error; every
# host rule needs a password (or rejects); the FIRST local rule that matches this database and role is trust.
hba="$(q postgres "SELECT count(*) FILTER (WHERE error IS NOT NULL),
  count(*) FILTER (WHERE type LIKE 'host%' AND auth_method NOT IN ('scram-sha-256','md5','reject')),
  (SELECT auth_method FROM pg_hba_file_rules r WHERE r.type = 'local'
     AND ('all' = ANY(r.database) OR '$DB' = ANY(r.database))
     AND ('all' = ANY(r.user_name) OR '$CROLE' = ANY(r.user_name)) ORDER BY r.rule_number LIMIT 1)
  FROM pg_hba_file_rules")" || die "cannot read pg_hba_file_rules"
[ "$hba" = "0|0|trust" ] || die "the parsed pg_hba rules are not: no errors, password on every host rule, local trust first for $CROLE (got $hba)"
say "app.env: NFC_TAP_FINGERPRINT_SECRET $([ "$FP" = new ] && echo 'will be generated' || echo 'present, canonical, kept'); NFC_TAP_ENABLED absent"
say "database: $APPROLE limit $LIMIT_OLD -> $LIMIT_NEW; budget $LIMIT_NEW + key job 4 + cleanup 1 + read 1 = 52 of 57 usable; parsed pg_hba as required"
if [ "$MODE" = check ]; then say "CHECK PASS: repo files pinned, installed scripts are the reviewed ones, app.env allowlist clean and the flag absent, database and parsed pg_hba as expected, no cleanup role/unit yet. Nothing changed."; exit 0; fi

# --- backups BEFORE the first change -------------------------------------------------------------------------------
cp -p "$ENVF" "$RUN/app.env.orig"; cp -p "$BACKUP_BIN" "$RUN/backup.orig"; cp -p "$ALERT_BIN" "$RUN/alert.orig"
sync -- "$RUN/app.env.orig" "$RUN/backup.orig" "$RUN/alert.orig"; sync -- "$RUN"
{ [ "$(sha "$RUN/backup.orig")" = "$BACKUP_BASE" ] && [ "$(sha "$RUN/alert.orig")" = "$ALERT_BASE" ] && cmp -s "$ENVF" "$RUN/app.env.orig"; } || die "a backup copy does not match"
printf '%s\n' "$DROP_ROLE_SQL" >"$RUN/drop-role.sql"; printf '%s\n' "$LIMIT_SQL" >"$RUN/limit.sql"
{
  echo "MANUAL RECOVERY (if this run dies; root; all files are in $RUN), in this order:"
  echo "  1. systemctl disable --now $TMR; systemctl stop $SVC; rm -f /etc/systemd/system/$SVC /etc/systemd/system/$TMR $SQLDST; systemctl daemon-reload"
  echo "     confirm: systemctl show -p ActiveState,LoadState $SVC $TMR   (inactive/failed, not-found) BEFORE step 4"
  echo "  2. install -m 700 $RUN/backup.orig $BACKUP_BIN; install -m 700 $RUN/alert.orig $ALERT_BIN"
  echo "  3. cat $RUN/app.env.orig > $ENVF        # same inode"
  echo "  4. docker exec -i $PG sh -c 'psql -U \"\$POSTGRES_USER\" -d $DB -v ON_ERROR_STOP=1' < $RUN/drop-role.sql   # drops the role only if it exists"
  echo "  5. docker exec -i $PG sh -c 'psql -U \"\$POSTGRES_USER\" -d postgres -v ON_ERROR_STOP=1' < $RUN/limit.sql"
  echo "  Not restorable: expired handoff rows a cleanup run already deleted."
} | tee -a "$RECEIPT" >/dev/null
sync -- "$RECEIPT" "$RUN/drop-role.sql" "$RUN/limit.sql"; sed -n '1,9p' "$RECEIPT"
trap undo ERR EXIT

# --- 1. database (one transaction), then the role's reach proved both ways -------------------------------------------
STEP=1
q "$DB" "ALTER ROLE $APPROLE CONNECTION LIMIT $LIMIT_NEW;
CREATE ROLE $CROLE LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS CONNECTION LIMIT 1;
GRANT CONNECT ON DATABASE $DB TO $CROLE;
GRANT USAGE ON SCHEMA public TO $CROLE;
GRANT SELECT, DELETE ON public.nfc_tap_handoffs TO $CROLE;
GRANT UPDATE (id) ON public.nfc_tap_handoffs TO $CROLE;" >/dev/null || die "the database change failed (one transaction: nothing applied)"
[ "$(q postgres "SELECT rolconnlimit FROM pg_roles WHERE rolname = '$APPROLE'")" = "$LIMIT_NEW" ] || die "$APPROLE's limit is not $LIMIT_NEW"
[ "$(q postgres "SELECT rolpassword IS NULL, rolconnlimit FROM pg_authid WHERE rolname = '$CROLE'")" = "t|1" ] || die "$CROLE is not passwordless with limit 1"
[ "$(q "$DB" "SELECT has_table_privilege('$CROLE','public.nfc_tap_handoffs','SELECT'), has_table_privilege('$CROLE','public.nfc_tap_handoffs','DELETE'), has_table_privilege('$CROLE','public.nfc_tap_handoffs','INSERT'), has_column_privilege('$CROLE','public.nfc_tap_handoffs','expires_at','UPDATE')")" = "t|t|f|f" ] ||
  die "$CROLE's privileges on the handoff table are not SELECT, DELETE and UPDATE (id) only"
[ "$(q "$DB" "SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relkind IN ('r','p','v','m','S') AND n.nspname NOT IN ('pg_catalog','information_schema') AND NOT (n.nspname = 'public' AND c.relname = 'nfc_tap_handoffs') AND (has_table_privilege('$CROLE', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') OR has_any_column_privilege('$CROLE', c.oid, 'SELECT,INSERT,UPDATE,REFERENCES'))")" = 0 ] ||
  die "$CROLE can reach another relation"
# Through the local socket it logs in; over TCP (loopback in the container, and the database network) it is refused.
[ "$(d exec -i "$PG" psql -U "$CROLE" -d "$DB" -X -q -At -c 'SELECT current_user' 2>&1)" = "$CROLE" ] || die "$CROLE cannot log in through the local socket"
out="$(d exec "$PG" psql -h 127.0.0.1 -U "$CROLE" -d "$DB" -w -X -q -At -c 'SELECT 1' 2>&1)" && die "$CROLE logged in over TCP (loopback)"
grep -qi 'password' <<<"$out" || die "$CROLE over TCP (loopback) was not refused for a missing password: ${out:0:120}"
out="$(d run --rm --pull=never --network "$DBNET" --log-driver none --read-only --cap-drop ALL --security-opt no-new-privileges \
  --user 65534:65534 -e HOME=/tmp --tmpfs /tmp:size=8m --memory 128m --entrypoint psql "$PGIMG" \
  -h "$PG" -U "$CROLE" -d "$DB" -w -X -q -At -c 'SELECT 1' 2>&1)" && die "$CROLE logged in over TCP ($DBNET)"
grep -qi 'password' <<<"$out" || die "$CROLE over TCP ($DBNET) was not refused for a missing password: ${out:0:120}"
say "database: $APPROLE limit $LIMIT_NEW; $CROLE created (no password, limit 1; SELECT, DELETE, UPDATE (id) on public.nfc_tap_handoffs only); socket login ok, TCP refused (loopback and $DBNET)"

# --- 2. app.env ------------------------------------------------------------------------------------------------------
STEP=2
if [ "$FP" = new ]; then
  python3 - "$ENVF" <<'PY'
import base64, os, secrets, sys
p = sys.argv[1]
raw = secrets.token_bytes(32)
v = base64.urlsafe_b64encode(raw).decode().rstrip("=")   # 43 characters, canonical
assert len(v) == 43 and base64.urlsafe_b64decode(v + "=") == raw
data = open(p, "rb").read()
fd = os.open(p, os.O_WRONLY | os.O_APPEND | os.O_NOFOLLOW)
try:
    os.write(fd, (b"" if data.endswith(b"\n") or not data else b"\n") + b"NFC_TAP_FINGERPRINT_SECRET=" + v.encode() + b"\n")
    os.fsync(fd)
finally:
    os.close(fd)
PY
fi
{ [ "$(grep -c '^NFC_TAP_FINGERPRINT_SECRET=' "$ENVF")" = 1 ] && grep -qE '^NFC_TAP_FINGERPRINT_SECRET=[A-Za-z0-9_-]{43}$' "$ENVF"; } || die "app.env's NFC_TAP_FINGERPRINT_SECRET is not one 43-character value"
! grep -q '^NFC_TAP_ENABLED=' "$ENVF" || die "NFC_TAP_ENABLED appeared in app.env"
[ "$(stat -c '%U %a' "$ENVF")" = "root 600" ] || die "app.env is no longer root 0600"
say "app.env: NFC_TAP_FINGERPRINT_SECRET $([ "$FP" = new ] && echo generated || echo kept) (value not printed); it reaches the app at the next deploy"

# --- 3. backup and alert scripts (the alert handler before the unit that relies on it) ------------------------------
STEP=3
install -m 700 -o root -g root "$SRC/preview-db-backup.sh" "$BACKUP_BIN"
install -m 700 -o root -g root "$SRC/preview-db-backup-alert.sh" "$ALERT_BIN"
{ [ "$(sha "$BACKUP_BIN")" = "${PIN[preview-db-backup.sh]}" ] && [ "$(sha "$ALERT_BIN")" = "${PIN[preview-db-backup-alert.sh]}" ]; } || die "an installed script is not the reviewed file"
{ bash -n "$BACKUP_BIN" && bash -n "$ALERT_BIN"; } || die "an installed script does not parse"
grep -qF 'production-nfc-handoff-cleanup' "$ALERT_BIN" || die "the installed alert script does not accept $SVC"
say "backups: dumps exclude public.nfc_tap_handoffs rows; the restore check asserts the restored table is empty (next nightly run 04:35 KST, restore check Sunday 05:10 KST); the alert script accepts $SVC"

# --- 4. the cleanup: SQL, unit, timer; its first run (the only deleting step) last ------------------------------------
STEP=4
install -d -m 755 -o root -g root "$(dirname "$SQLDST")"
cat "$SRC/nfc-handoff-cleanup.sql" "$SRC/nfc-handoff-stale-check.sql" >"$RUN/cleanup.sql"
install -m 644 -o root -g root "$RUN/cleanup.sql" "$SQLDST"
install -m 644 -o root -g root "$SRC/$SVC" "/etc/systemd/system/$SVC"
install -m 644 -o root -g root "$SRC/$TMR" "/etc/systemd/system/$TMR"
systemctl daemon-reload
[ "$(systemctl show -p LoadState --value "$SVC") $(systemctl show -p LoadState --value "$TMR")" = "loaded loaded" ] || die "the cleanup units do not load"
[ "$(systemctl show -p OnFailure --value "$SVC")" = "preview-db-backup-alert@$SVC.service" ] || die "the cleanup unit's failure alert is not wired"
FIRST_DELETE=1
systemctl start "$SVC" || die "the first cleanup run failed (journalctl -u $SVC)"
[ "$(systemctl show -p Result --value "$SVC")" = success ] || die "the first cleanup run did not succeed"
systemctl enable --now "$TMR" >/dev/null 2>&1 || die "the cleanup timer could not be enabled"
[ "$(systemctl is-enabled "$TMR") $(systemctl show -p ActiveState --value "$TMR")" = "enabled active" ] || die "the cleanup timer is not enabled and active"
say "cleanup: $SVC ran once (success); $TMR enabled, once a minute"

trap - ERR EXIT
say "PASS: role limit $LIMIT_NEW; $CROLE (no password, limit 1, handoff table only, socket only); NFC_TAP_FINGERPRINT_SECRET in app.env (flag absent; next deploy carries it); backups exclude handoff rows; cleanup timer once a minute with alert. Backups of every replaced file: $RUN"
