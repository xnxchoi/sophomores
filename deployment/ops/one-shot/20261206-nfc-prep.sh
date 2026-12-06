#!/bin/bash
# NFC enablement prep on production (item (a), without the key directory; deployment/NFC-ENABLEMENT.md, NFC-HANDOFF.md
# "Expiry and backups"). NFC_TAP_ENABLED stays ABSENT: turning taps on is the owner's go, not this installer.
#   1. app.env: NFC_TAP_FINGERPRINT_SECRET (32 random bytes, base64url, generated on the host once and never printed; an
#      existing well-formed value is kept). The only NFC names app.env may carry are NFC_TAP_ENABLED,
#      NFC_TAP_FINGERPRINT_SECRET and NFC_TAP_KEY_FILE; the key file and its mount come with the key-directory step.
#      app.env is read when a container is created: the value reaches the app at the next deploy.
#   2. Connection budget: ALTER ROLE sophomores_production CONNECTION LIMIT 22 -> 46 (online). Per app process the pools
#      add to 23 (Payload 10, nfc-read 3, nfc-write 4, member-auth 4, recovery 2); a swap runs two processes. 46 + key job
#      4 + cleanup 1 + read role 1 = 52 of the 57 usable (max_connections 60, 3 reserved).
#   3. Handoff cleanup: role sophomores_production_nfc_cleanup (login, CONNECTION LIMIT 1, NO password: only the
#      container's local socket reaches it), SELECT and DELETE on public.nfc_tap_handoffs plus UPDATE on its id column
#      only (Postgres requires an UPDATE privilege for the cleanup's FOR UPDATE SKIP LOCKED); the unit and timer
#      production-nfc-handoff-cleanup.{service,timer} run nfc-handoff-cleanup.sql + nfc-handoff-stale-check.sql once a
#      minute; a failure (including expired handoffs older than 5 minutes) mails the owner at most once an hour.
#   4. Backups: sophomores-preview-db-backup excludes the handoff rows from every dump and its restore check asserts the
#      restored table is empty; the alert script accepts the cleanup unit.
# One-shot: --check (read only) first. --apply copies and fsyncs everything it replaces BEFORE the first change and
# prints the manual recovery; any failure undoes every step it made and verifies.
#   sudo bash 20261206-nfc-prep.sh [--check]
#   sudo bash 20261206-nfc-prep.sh --apply
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"   # deployment/ops of the reviewed checkout
PG=sophomores-production-pg; DB=sophomores_production; APPROLE=sophomores_production
CROLE=sophomores_production_nfc_cleanup; LIMIT_OLD=22; LIMIT_NEW=46; KJROLE=sophomores_production_key_job
ENVF=/etc/sophomores/production/app.env
SQLDST=/usr/local/share/sophomores/nfc-handoff-cleanup.sql
SVC=production-nfc-handoff-cleanup.service; TMR=production-nfc-handoff-cleanup.timer
BACKUP_BIN=/usr/local/sbin/sophomores-preview-db-backup; BACKUP_BASE=173482c893769a088ced554aafee166816eb5cbc61a9739ead4b7069f3e952eb
ALERT_BIN=/usr/local/sbin/sophomores-preview-db-backup-alert; ALERT_BASE=dad7e0092faf8c23efb070ee5bbf6039d1606c11429c1a632e4631c7927d28c4
# The reviewed repo files, pinned whole.
declare -A PIN=(
  [preview-db-backup.sh]=6709232bf51e0f812f2fdbec8919817c9124b78fabee1b70e84a0409b62e3d53
  [preview-db-backup-alert.sh]=d990d90312d4325942213b8e9d65e0d54e41653c07584653eec3bb650526080f
  [nfc-handoff-cleanup.sql]=af886b7d8ef972ab36269d7b450966a5aae2670df83b4514171b0d82ce685056
  [nfc-handoff-stale-check.sql]=a58d287a25a1cc4e0cb2907395bc6f3c4984ba76389b965647cc3a166149e118
  [production-nfc-handoff-cleanup.service]=418c53073a9235e5f1606ddf509feb3c919e2fcda39edcaf0a316e7a21c3444c
  [production-nfc-handoff-cleanup.timer]=144edc1ea5312189c745ef75891c77565fc9253c7c0cc2cca3425574444f9693
)
OPS=/var/lib/sophomores-ops/nfc-prep-20261206
RUN="$OPS/run-$(date -u +%Y%m%dT%H%M%SZ)"; RECEIPT="$RUN/receipt.txt"
MODE=check
case "${1:-}" in ""|--check) ;; --apply) MODE=apply ;; *) echo "nfc-prep: FAIL: only --check or --apply"; exit 1 ;; esac
STEP=0   # set BEFORE each mutation: 1 db, 2 app.env, 3 cleanup files and units, 4 backup and alert scripts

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
undo() {
  local rc=$? ok=1
  trap - ERR EXIT
  if [ "$STEP" -gt 0 ]; then
    say "undoing every step made (exit $rc)"
    if [ "$STEP" -ge 4 ]; then
      { install -m 700 -o root -g root "$RUN/backup.orig" "$BACKUP_BIN" && [ "$(sha "$BACKUP_BIN")" = "$BACKUP_BASE" ]; } || ok=0
      { install -m 700 -o root -g root "$RUN/alert.orig" "$ALERT_BIN" && [ "$(sha "$ALERT_BIN")" = "$ALERT_BASE" ]; } || ok=0
    fi
    if [ "$STEP" -ge 3 ]; then
      systemctl disable --now "$TMR" >/dev/null 2>&1 || true
      rm -f -- "/etc/systemd/system/$SVC" "/etc/systemd/system/$TMR" "$SQLDST" || ok=0
      systemctl daemon-reload || ok=0
      systemctl reset-failed "$SVC" >/dev/null 2>&1 || true
    fi
    if [ "$STEP" -ge 2 ]; then { put_inode "$ENVF" "$RUN/app.env.orig" && cmp -s "$ENVF" "$RUN/app.env.orig"; } || ok=0; fi
    if [ "$STEP" -ge 1 ]; then
      q "$DB" "REVOKE ALL ON public.nfc_tap_handoffs FROM $CROLE; REVOKE ALL ON SCHEMA public FROM $CROLE; REVOKE ALL ON DATABASE $DB FROM $CROLE; DROP ROLE IF EXISTS $CROLE; ALTER ROLE $APPROLE CONNECTION LIMIT $LIMIT_OLD;" >/dev/null || ok=0
      { [ "$(q postgres "SELECT count(*) FROM pg_roles WHERE rolname = '$CROLE'")" = 0 ] && [ "$(q postgres "SELECT rolconnlimit FROM pg_roles WHERE rolname = '$APPROLE'")" = "$LIMIT_OLD" ]; } || ok=0
    fi
    if [ "$ok" = 1 ]; then say "UNDONE: role limit $LIMIT_OLD, cleanup role dropped, app.env, units and scripts as before"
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
# app.env: a root 0600 regular file; NFC names only from the allowlist; the flag absent.
{ [ -f "$ENVF" ] && [ ! -L "$ENVF" ] && [ "$(stat -c '%U %a' "$ENVF")" = "root 600" ]; } || die "$ENVF is not a root 0600 regular file"
bad="$(grep -oE '^NFC_[A-Za-z0-9_]*=' "$ENVF" | grep -vxE 'NFC_TAP_(ENABLED|FINGERPRINT_SECRET|KEY_FILE)=' || true)"
[ -z "$bad" ] || die "app.env carries an NFC name outside the allowlist: ${bad//=/}"
! grep -q '^NFC_TAP_ENABLED=' "$ENVF" || die "app.env already has NFC_TAP_ENABLED: enabling is the owner's go, not this installer"
case "$(grep -c '^NFC_TAP_FINGERPRINT_SECRET=' "$ENVF" || true)" in
  0) FP=new ;;
  1) grep -qE '^NFC_TAP_FINGERPRINT_SECRET=[A-Za-z0-9_-]{43}$' "$ENVF" || die "the existing NFC_TAP_FINGERPRINT_SECRET is not 43 base64url characters"; FP=keep ;;
  *) die "app.env has more than one NFC_TAP_FINGERPRINT_SECRET" ;;
esac
# Database.
[ "$(d inspect -f '{{.State.Running}}' "$PG")" = true ] || die "$PG is not running"
[ "$(q postgres "SHOW max_connections")|$(q postgres "SHOW superuser_reserved_connections")" = "60|3" ] || die "max_connections is not 60 with 3 reserved"
[ "$(q postgres "SELECT rolconnlimit FROM pg_roles WHERE rolname = '$APPROLE'")" = "$LIMIT_OLD" ] || die "$APPROLE's connection limit is not $LIMIT_OLD"
[ "$(q postgres "SELECT rolconnlimit FROM pg_roles WHERE rolname = '$KJROLE'")" = 4 ] || die "$KJROLE's connection limit is not 4"
[ "$(q postgres "SELECT count(*) FROM pg_roles WHERE rolname = '$CROLE'")" = 0 ] || die "$CROLE already exists"
[ "$(q "$DB" "SELECT to_regclass('public.nfc_tap_handoffs') IS NOT NULL")" = t ] || die "public.nfc_tap_handoffs does not exist"
[ "$(q "$DB" "SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'nfc_tap_handoffs' AND column_name IN ('id','expires_at')")" = 2 ] || die "nfc_tap_handoffs has no id and expires_at"
# The role has no password, so only the local socket may reach it: local trust, and every host rule needs a password.
hba="$(d exec "$PG" sh -c 'grep -vE "^[[:space:]]*(#|$)" "$PGDATA/pg_hba.conf"')" || die "cannot read pg_hba.conf"
grep -qE '^local[[:space:]]+all[[:space:]]+all[[:space:]]+trust$' <<<"$hba" || die "pg_hba.conf has no 'local all all trust'"
nopw="$(grep -E '^host' <<<"$hba" | grep -vE '[[:space:]](scram-sha-256|md5)$' || true)"
[ -z "$nopw" ] || die "a host rule in pg_hba.conf does not require a password"
say "app.env: NFC_TAP_FINGERPRINT_SECRET $([ "$FP" = new ] && echo 'will be generated' || echo 'present, kept'); NFC_TAP_ENABLED absent"
say "database: $APPROLE limit $LIMIT_OLD -> $LIMIT_NEW; budget $LIMIT_NEW + key job 4 + cleanup 1 + read 1 = 52 of 57 usable"
if [ "$MODE" = check ]; then say "CHECK PASS: repo files pinned, installed scripts are the reviewed ones, app.env allowlist clean and the flag absent, database and pg_hba as expected, no cleanup role/unit yet. Nothing changed."; exit 0; fi

# --- backups BEFORE the first change -------------------------------------------------------------------------------
cp -p "$ENVF" "$RUN/app.env.orig"; cp -p "$BACKUP_BIN" "$RUN/backup.orig"; cp -p "$ALERT_BIN" "$RUN/alert.orig"
sync -- "$RUN/app.env.orig" "$RUN/backup.orig" "$RUN/alert.orig"; sync -- "$RUN"
{ [ "$(sha "$RUN/backup.orig")" = "$BACKUP_BASE" ] && [ "$(sha "$RUN/alert.orig")" = "$ALERT_BASE" ] && cmp -s "$ENVF" "$RUN/app.env.orig"; } || die "a backup copy does not match"
{
  echo "MANUAL RECOVERY (if this run dies; root; all files are in $RUN):"
  echo "  1. install -m 700 $RUN/backup.orig $BACKUP_BIN; install -m 700 $RUN/alert.orig $ALERT_BIN"
  echo "  2. systemctl disable --now $TMR; rm -f /etc/systemd/system/$SVC /etc/systemd/system/$TMR $SQLDST; systemctl daemon-reload"
  echo "  3. cat $RUN/app.env.orig > $ENVF        # same inode"
  echo "  4. printf '%s\\n' 'REVOKE ALL ON public.nfc_tap_handoffs FROM $CROLE; REVOKE ALL ON SCHEMA public FROM $CROLE; REVOKE ALL ON DATABASE $DB FROM $CROLE; DROP ROLE IF EXISTS $CROLE; ALTER ROLE $APPROLE CONNECTION LIMIT $LIMIT_OLD;' | docker exec -i $PG sh -c 'psql -U \"\$POSTGRES_USER\" -d $DB -1 -v ON_ERROR_STOP=1'"
} | tee -a "$RECEIPT" >/dev/null
sync -- "$RECEIPT"; sed -n '1,5p' "$RECEIPT"
trap undo ERR EXIT

# --- 1. database (one transaction) -----------------------------------------------------------------------------------
STEP=1
q "$DB" "ALTER ROLE $APPROLE CONNECTION LIMIT $LIMIT_NEW;
CREATE ROLE $CROLE LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS CONNECTION LIMIT 1;
GRANT CONNECT ON DATABASE $DB TO $CROLE;
GRANT USAGE ON SCHEMA public TO $CROLE;
GRANT SELECT, DELETE ON public.nfc_tap_handoffs TO $CROLE;
GRANT UPDATE (id) ON public.nfc_tap_handoffs TO $CROLE;" >/dev/null || die "the database change failed"
[ "$(q postgres "SELECT rolconnlimit FROM pg_roles WHERE rolname = '$APPROLE'")" = "$LIMIT_NEW" ] || die "$APPROLE's limit is not $LIMIT_NEW"
[ "$(q postgres "SELECT rolpassword IS NULL, rolconnlimit FROM pg_authid WHERE rolname = '$CROLE'")" = "t|1" ] || die "$CROLE is not passwordless with limit 1"
[ "$(q "$DB" "SELECT has_table_privilege('$CROLE','public.nfc_tap_handoffs','SELECT'), has_table_privilege('$CROLE','public.nfc_tap_handoffs','DELETE'), has_table_privilege('$CROLE','public.nfc_tap_handoffs','INSERT'), has_column_privilege('$CROLE','public.nfc_tap_handoffs','expires_at','UPDATE')")" = "t|t|f|f" ] ||
  die "$CROLE's privileges on the handoff table are not SELECT, DELETE and UPDATE (id) only"
[ "$(q "$DB" "SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relkind IN ('r','p','v','m','S') AND n.nspname NOT IN ('pg_catalog','information_schema') AND NOT (n.nspname = 'public' AND c.relname = 'nfc_tap_handoffs') AND (has_table_privilege('$CROLE', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') OR has_any_column_privilege('$CROLE', c.oid, 'SELECT,INSERT,UPDATE,REFERENCES'))")" = 0 ] ||
  die "$CROLE can reach another relation"
say "database: $APPROLE limit $LIMIT_NEW; $CROLE created (no password, limit 1; SELECT, DELETE, UPDATE (id) on public.nfc_tap_handoffs only)"

# --- 2. app.env ------------------------------------------------------------------------------------------------------
STEP=2
if [ "$FP" = new ]; then
  python3 - "$ENVF" <<'PY'
import os, secrets, sys
p = sys.argv[1]
v = secrets.token_urlsafe(32)                       # 32 bytes -> 43 base64url characters, no padding
assert len(v) == 43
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

# --- 3. the cleanup: SQL, unit, timer; one run now ---------------------------------------------------------------------
STEP=3
install -d -m 755 -o root -g root "$(dirname "$SQLDST")"
cat "$SRC/nfc-handoff-cleanup.sql" "$SRC/nfc-handoff-stale-check.sql" >"$RUN/cleanup.sql"
install -m 644 -o root -g root "$RUN/cleanup.sql" "$SQLDST"
install -m 644 -o root -g root "$SRC/$SVC" "/etc/systemd/system/$SVC"
install -m 644 -o root -g root "$SRC/$TMR" "/etc/systemd/system/$TMR"
systemctl daemon-reload
systemctl start "$SVC" || die "the first cleanup run failed (journalctl -u $SVC)"
[ "$(systemctl show -p Result --value "$SVC")" = success ] || die "the first cleanup run did not succeed"
systemctl enable --now "$TMR" >/dev/null 2>&1 || die "the cleanup timer could not be enabled"
[ "$(systemctl is-enabled "$TMR") $(systemctl show -p ActiveState --value "$TMR")" = "enabled active" ] || die "the cleanup timer is not enabled and active"
say "cleanup: $SVC ran once (success); $TMR enabled, once a minute"

# --- 4. backup and alert scripts -------------------------------------------------------------------------------------
STEP=4
install -m 700 -o root -g root "$SRC/preview-db-backup.sh" "$BACKUP_BIN"
install -m 700 -o root -g root "$SRC/preview-db-backup-alert.sh" "$ALERT_BIN"
{ [ "$(sha "$BACKUP_BIN")" = "${PIN[preview-db-backup.sh]}" ] && [ "$(sha "$ALERT_BIN")" = "${PIN[preview-db-backup-alert.sh]}" ]; } || die "an installed script is not the reviewed file"
{ bash -n "$BACKUP_BIN" && bash -n "$ALERT_BIN"; } || die "an installed script does not parse"
say "backups: dumps exclude public.nfc_tap_handoffs rows; the restore check asserts the restored table is empty (next nightly run 04:35 KST, restore check Sunday 05:10 KST); the alert script accepts $SVC"

trap - ERR EXIT
say "PASS: role limit $LIMIT_NEW; $CROLE (no password, limit 1, handoff table only); NFC_TAP_FINGERPRINT_SECRET in app.env (flag absent; next deploy carries it); cleanup timer once a minute with alert; backups exclude handoff rows. Backups of every replaced file: $RUN"
