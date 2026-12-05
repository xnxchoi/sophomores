#!/bin/bash
# Connection budget for the preview database (installer A). ONLINE ONLY: no Postgres restart, no container recreate.
#
# Why: the app role sophomores_preview has CONNECTION LIMIT 12, but a swap runs two app containers at once (the node-pg
# default pool is 10 each), migrate runs on the same role, and the key-grant tick uses that role too. The tick lost the
# race ("too many connections for role sophomores_preview"). max_connections (30, set on the container's command line,
# which beats ALTER SYSTEM) is not touched here; raising it means recreating the DB container, a later change.
#
# Changes, in this order:
#   1. ALTER ROLE sophomores_preview CONNECTION LIMIT 12 -> 22   (two apps at pool 10 plus migrate)
#   2. CREATE ROLE sophomores_key_job LOGIN CONNECTION LIMIT 4 IN ROLE sophomores_preview. The password is random (hex)
#      and reaches Postgres only as a SCRAM-SHA-256 verifier computed on the host: no password in any SQL, log or argv.
#      Same rights as the app role by membership; proven by comparing privileges object by object.
#   3. Replace KJ/config/key-job.env ATOMICALLY (temp file in the same folder, same owner and mode, fsync, rename) with
#      the same file but a DATABASE_URI for the new role, under the key-job guard's lock, with no key-job container and
#      no tick unit active. A full copy of the original is kept first.
#   4. Require the next newly started tick to complete: Result=success, exit 0, outcome "ran" (not "off" or "busy"), and
#      the new role seen connected during that run. A failed run rolls back at once.
# Budget: 22 + 4 = 26 of max_connections 30 minus superuser_reserved 3 = 27 usable.
#
# Rollback is state-based, not stage-based, and survives a kill: before any change a durable state file and a PENDING
# marker are written in the run folder. Rollback looks at the real file (its sha256: still the original, or the new
# one; anything else it refuses to guess), restores the original atomically from the full copy, then drops the role and
# puts the limit back. If this script is killed or the host loses power, run:
#     sudo bash 20261205-db-roles.sh --recover /var/lib/sophomores-ops/db-roles-20261205/<run folder>
#
# Run as root on the VPS:  sudo bash 20261205-db-roles.sh --check   (read-only: every precondition, no change, no lock)
#                          sudo bash 20261205-db-roles.sh           (apply)
# Output is step names and fixed codes. Passwords, URIs and env values are never printed or logged.
#
# Files kept in the run folder (root 0700, files 0600), owner: the VPS lane and the coordinator:
#   receipt.txt, state          (no secrets)
#   key-job.env.orig            full copy of the original key-job.env (the same secrets as the live file)
# Retention: delete the whole run folder once the change has run clean for a day (rm -r on that folder, after the
# receipt is copied into VPS-STATE). The new password is never written to the run folder.
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul

PG=sophomores-review-pg
DB=sophomores_preview
APP=sophomores_preview
KJ=sophomores_key_job
APP_OLD=12; APP_NEW=22; KJ_LIMIT=4
MAXCONN_EXPECT=30
KJ_ROOT=/var/lib/sophomores-key-grant
KJ_ENV="$KJ_ROOT/config/key-job.env"
GUARD_LOCK=/run/key-grant/guard.lock
DEPLOY_LOCK=/var/lib/sophomores-deploy/preview/lock
STATE_JSON=/var/lib/sophomores-deploy/preview/state.json
OPS=/var/lib/sophomores-ops/db-roles-20261205
TICK_UNITS="key-grant-tick.service key-grant-first-run.service"
MODE=apply; RECOVER_DIR=
case "${1:-}" in
  "") ;;
  --check) MODE=check ;;
  --recover) MODE=recover; RECOVER_DIR="${2:-}" ;;
  *) echo "db-roles: FAIL: only --check or --recover <run folder> are accepted"; exit 1 ;;
esac
if [ "$MODE" = recover ]; then
  case "$RECOVER_DIR" in "$OPS"/2*Z) ;; *) echo "db-roles: FAIL: the run folder must be $OPS/<UTC time>"; exit 1 ;; esac
  RUN="$RECOVER_DIR"
else
  RUN="$OPS/$(date -u +%Y%m%dT%H%M%SZ)"
fi
RECEIPT="$RUN/receipt.txt"
ENV_SHA_BEFORE=; ENV_SHA_NEW=; ROLES_DONE=0; SWAP_BEGUN=0; RUNID="${RUN##*/}"
SAMPLER_PID=

say() { if [ -d "$RUN" ]; then echo "db-roles: $*" | tee -a "$RECEIPT"; else echo "db-roles: $*"; fi; }
die() { say "FAIL: $*"; exit 1; }
d() { timeout 60 docker "$@"; }
# psql inside the container as its superuser over the local socket; $1 database, SQL on stdin.
sq() { local db="$1"; shift; d exec -i "$PG" sh -c 'exec psql -U "$POSTGRES_USER" -q -X -v ON_ERROR_STOP=1 -At -F "|" -d "$0"' "$db" "$@"; }
q() { printf '%s\n' "$2" | sq "$1"; }

# --- state file (durable before any change) -----------------------------------------------------------------------
save_state() {
  local tmp="$RUN/state.tmp"
  printf 'ENV_SHA_BEFORE=%s\nENV_SHA_NEW=%s\nROLES_DONE=%s\nSWAP_BEGUN=%s\n' "$ENV_SHA_BEFORE" "$ENV_SHA_NEW" "$ROLES_DONE" "$SWAP_BEGUN" > "$tmp"
  sync -- "$tmp"; mv -T -- "$tmp" "$RUN/state"; sync -- "$RUN"
}
load_state() {
  local k v
  [ -f "$RUN/state" ] || die "no state file in $RUN"
  while IFS== read -r k v; do
    case "$k" in
      ENV_SHA_BEFORE) ENV_SHA_BEFORE="$v" ;; ENV_SHA_NEW) ENV_SHA_NEW="$v" ;;
      ROLES_DONE) ROLES_DONE="$v" ;; SWAP_BEGUN) SWAP_BEGUN="$v" ;;
    esac
  done < "$RUN/state"
}
file_sha() { sha256sum -- "$1" | cut -d' ' -f1; }

# --- atomic file replacement: temp file in the target's folder, the target's owner and mode, fsync, rename -----------
# $1 file whose bytes become the target's bytes. Refuses a target that is not 1000:1000 0400 regular, non-link.
atomic_put() {
  python3 - "$KJ_ENV" "$1" <<'PY'
import os, sys, stat
target, src = sys.argv[1:]
st = os.lstat(target)
if not stat.S_ISREG(st.st_mode) or (st.st_uid, st.st_gid, stat.S_IMODE(st.st_mode)) != (1000, 1000, 0o400): sys.exit("target is not a regular 1000:1000 0400 file")
data = open(src, "rb").read()
d = os.path.dirname(target)
tmp = os.path.join(d, ".key-job.env.tmp.%d" % os.getpid())
fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o400)
try:
    os.fchown(fd, 1000, 1000); os.fchmod(fd, 0o400)
    view = memoryview(data)
    while len(view):                       # os.write may write less than asked: write every byte
        view = view[os.write(fd, view):]
    os.fsync(fd)
except BaseException:
    os.close(fd); os.unlink(tmp); raise
os.close(fd)
with open(tmp, "rb") as f:                 # the staged file must be exactly the bytes asked for, before it is published
    if f.read() != data:
        os.unlink(tmp); sys.exit("the staged file differs from its source")
os.rename(tmp, target)
dfd = os.open(d, os.O_RDONLY | os.O_DIRECTORY)
try: os.fsync(dfd)
finally: os.close(dfd)
PY
}
# The original file with only its DATABASE_URI line replaced by the line in $1 (a file); written to $2.
build_new_env() {
  python3 - "$RUN/key-job.env.orig" "$1" "$2" <<'PY'
import os, sys
orig, newline, out = sys.argv[1:]
data = open(orig, "rb").read(); new = open(newline, "rb").read().rstrip(b"\n")
lines = data.split(b"\n")
hits = [i for i, l in enumerate(lines) if l.startswith(b"DATABASE_URI=")]
if len(hits) != 1: sys.exit("expected exactly one DATABASE_URI line")
if not new.startswith(b"DATABASE_URI=") or any(c in new for c in b"\"'` #\r\t"): sys.exit("the new line is not a plain KEY=value")
lines[hits[0]] = new
fd = os.open(out, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
with os.fdopen(fd, "wb") as f: f.write(b"\n".join(lines))
PY
}
# SCRAM-SHA-256 verifier for the password on stdin (what PostgreSQL stores): no password ever reaches SQL.
scram_verifier() {
  python3 -c '
import sys, os, hmac, hashlib, base64
pw = sys.stdin.buffer.read().rstrip(b"\n"); salt = os.urandom(16); it = 4096
sp = hashlib.pbkdf2_hmac("sha256", pw, salt, it)
ck = hmac.new(sp, b"Client Key", "sha256").digest(); sk = hmac.new(sp, b"Server Key", "sha256").digest()
b = lambda x: base64.b64encode(x).decode()
print("SCRAM-SHA-256$%d:%s$%s:%s" % (it, b(salt), b(hashlib.sha256(ck).digest()), b(sk)))'
}

# --- fail-closed observations ----------------------------------------------------------------------------------
# Each reads with an explicit status check: a failed Docker, nft, systemctl or ls call is a refusal, never "empty/idle".
assert_quiet() {
  local out st u tables fence
  out="$(d ps -aq --filter label=co.sophomores.key-job)" || die "cannot list key-job containers (docker failed)"
  [ -z "$out" ] || die "a key-job container exists right now; retry between ticks"
  for u in $TICK_UNITS; do
    st="$(systemctl show "$u" -p ActiveState --value)" || die "cannot read the state of $u"
    case "$st" in inactive|failed) ;; *) die "$u is '$st'; retry between ticks" ;; esac
  done
  [ -d "$KJ_ROOT/fence" ] || die "$KJ_ROOT/fence is missing"
  fence="$(ls -A "$KJ_ROOT/fence")" || die "cannot list the fence folder"
  [ -z "$fence" ] || die "a key-grant fence generation exists"
  tables="$(nft list tables)" || die "nft failed: cannot prove there is no fence table"
  if grep -q key_grant_fence <<<"$tables"; then die "a key-grant fence table is installed"; fi
}

pre_checks() {
  [ "$(d inspect -f '{{.State.Running}}' "$PG")" = true ] || die "$PG is not running"
  local maxc resv usable hba n
  maxc="$(q postgres "show max_connections")" || die "cannot read max_connections"
  resv="$(q postgres "show superuser_reserved_connections")" || die "cannot read superuser_reserved_connections"
  [ "$maxc" = "$MAXCONN_EXPECT" ] || die "max_connections is $maxc, not the reviewed $MAXCONN_EXPECT"
  usable=$((maxc - resv))
  [ $((APP_NEW + KJ_LIMIT)) -le "$usable" ] || die "$APP_NEW + $KJ_LIMIT exceeds the $usable usable connections"
  n="$(q postgres "select rolconnlimit from pg_roles where rolname='$APP' and rolcanlogin and not rolsuper")" || die "cannot read $APP"
  [ "$n" = "$APP_OLD" ] || die "$APP is not the reviewed baseline (login, not superuser, limit $APP_OLD)"
  n="$(q postgres "select count(*) from pg_roles where rolname='$KJ'")" || die "cannot read roles"
  [ "$n" = 0 ] || die "$KJ already exists; nothing changed"
  # Settings that would apply to these roles or this database (key-grant-read-role.sql sets one for its own role: fine).
  n="$(q postgres "select count(*) from pg_db_role_setting s left join pg_roles r on r.oid=s.setrole left join pg_database d on d.oid=s.setdatabase where r.rolname in ('$APP','$KJ') or d.datname='$DB' or (s.setrole=0 and s.setdatabase=0)")" || die "cannot read role settings"
  [ "$n" = 0 ] || die "settings exist for $APP, $KJ, $DB or all roles"
  # pg_hba: the image default (scram over the network for every user). A rule naming a role would not cover the new one.
  hba="$(d exec "$PG" sh -c 'grep -v -E "^\s*(#|$)" "$PGDATA/pg_hba.conf"')" || die "cannot read pg_hba.conf"
  grep -qx 'host all all all scram-sha-256' <<<"$hba" || die "pg_hba has no catch-all scram rule"
  if grep -q sophomores <<<"$hba"; then die "pg_hba names a sophomores role"; fi
  # Every relation outside the system schemas is owned by the app role, and no default privileges exist.
  n="$(q "$DB" "select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname not in ('pg_catalog','information_schema','pg_toast') and pg_get_userbyid(c.relowner) <> '$APP'")" || die "cannot read relation owners"
  [ "$n" = 0 ] || die "a relation is not owned by $APP"
  n="$(q "$DB" "select count(*) from pg_default_acl")" || die "cannot read default privileges"
  [ "$n" = 0 ] || die "default privileges exist"
  # key-job.env: the file the guard validates (1000:1000 0400), one DATABASE_URI line in the reviewed shape.
  { [ -f "$KJ_ENV" ] && [ ! -L "$KJ_ENV" ]; } || die "key-job.env is not a regular file"
  [ "$(stat -c '%u:%g %a' "$KJ_ENV")" = "1000:1000 400" ] || die "key-job.env is not 1000:1000 0400"
  n="$(grep -c '^DATABASE_URI=' "$KJ_ENV" || true)"
  [ "$n" = 1 ] || die "key-job.env does not have exactly one DATABASE_URI"
  grep -qxE "DATABASE_URI=postgresql://$APP:[A-Za-z0-9_.~-]+@$PG:5432/$DB" "$KJ_ENV" || die "key-job.env DATABASE_URI is not the reviewed shape"
  assert_quiet
}

# --- locks ------------------------------------------------------------------------------------------------------
# The key-job guard's admission lock (fd 7). The guard holds it from container create to just before start, and every
# admission takes it, so while we hold it nothing new can be created.
guard_lock() {
  mkdir -p -m 0700 "$(dirname "$GUARD_LOCK")"
  exec 7>"$GUARD_LOCK"
  flock -w 20 7 || { exec 7>&-; return 1; }
}
guard_unlock() { exec 7>&-; }

# --- rollback: by the real file's sha256, not by a remembered stage ---------------------------------------------------
rollback() {
  local ok=1 cur n
  if [ "$SWAP_BEGUN" = 1 ]; then
    if guard_lock; then
      cur="$(file_sha "$KJ_ENV")" || cur=unreadable
      if [ "$cur" = "$ENV_SHA_BEFORE" ]; then :
      elif [ -n "$ENV_SHA_NEW" ] && [ "$cur" = "$ENV_SHA_NEW" ] && [ -f "$RUN/key-job.env.orig" ] && [ "$(file_sha "$RUN/key-job.env.orig")" = "$ENV_SHA_BEFORE" ]; then
        atomic_put "$RUN/key-job.env.orig" || ok=0
      else
        say "the key-job.env on disk is neither the original nor the file this run wrote; not touching it"; ok=0
      fi
      guard_unlock
    else
      say "could not take the guard lock to restore key-job.env"; ok=0
    fi
    [ "$ok" = 1 ] && { [ "$(file_sha "$KJ_ENV")" = "$ENV_SHA_BEFORE" ] || ok=0; }
  fi
  if [ "$ok" = 1 ] && [ "$ROLES_DONE" = 1 ]; then
    # A tick that started on the new role may still hold a session; wait for it before dropping the role.
    for n in $(seq 1 60); do
      [ "$(q postgres "select count(*) from pg_stat_activity where usename='$KJ'" 2>/dev/null || echo 1)" = 0 ] && break
      sleep 2
    done
    # Only the role THIS run created: it carries this run's id as a comment, written in the same transaction as the create,
    # so the commit and the proof of ownership are one step. A role without it (another installer's, or none) is left alone.
    # Role comments are SHARED-catalog comments: shobj_description, not obj_description (which reads pg_description).
    cmt="$(q postgres "select coalesce(shobj_description(oid,'pg_authid'),'') from pg_roles where rolname='$KJ'" 2>/dev/null)" || cmt=err
    have="$(q postgres "select count(*) from pg_roles where rolname='$KJ'" 2>/dev/null)" || have=err
    lim="$(q postgres "select rolconnlimit from pg_roles where rolname='$APP'" 2>/dev/null)" || lim=err
    if [ "$cmt" = err ] || [ "$have" = err ] || [ "$lim" = err ]; then say "cannot read the role state; PENDING stays"; ok=0
    elif [ "$have" = 0 ]; then
      # The create never committed, so the limit must still be the baseline; anything else is somebody else's change.
      [ "$lim" = "$APP_OLD" ] || { say "$KJ is absent but $APP's limit is $lim, not $APP_OLD; not touching it; PENDING stays"; ok=0; }
    elif [ "$cmt" = "db-roles-$RUNID" ]; then
      q postgres "begin; drop role $KJ; alter role $APP connection limit $APP_OLD; commit;" >/dev/null 2>&1 || ok=0
      [ "$(q postgres "select rolconnlimit from pg_roles where rolname='$APP'" 2>/dev/null)" = "$APP_OLD" ] || ok=0
      [ "$(q postgres "select count(*) from pg_roles where rolname='$KJ'" 2>/dev/null)" = 0 ] || ok=0
    else say "$KJ exists but was not created by this run; leaving it and the limit; PENDING stays for a person to look at"; ok=0; fi
  fi
  [ "$ok" = 1 ]
}
stop_sampler() { if [ -n "$SAMPLER_PID" ]; then kill "$SAMPLER_PID" 2>/dev/null || true; wait "$SAMPLER_PID" 2>/dev/null || true; SAMPLER_PID=; fi; }
on_exit() {
  local rc=$?
  trap - ERR EXIT
  stop_sampler
  rm -f -- "$RUN/line.tmp" "$RUN/key-job.env.new"   # the new URI exists only in the live file once it is renamed in
  if [ -e "$RUN/PENDING" ]; then
    say "restoring the baseline (exit $rc)"
    if rollback; then rm -f -- "$RUN/PENDING"; sync -- "$RUN"; say "RESTORED: $APP limit $APP_OLD, $KJ absent, key-job.env byte-identical to before"
    else say "FAILED: THE RESTORE DID NOT COMPLETE. Run: sudo bash $0 --recover $RUN   (state: $RUN/state; original file: $RUN/key-job.env.orig)"; fi
  fi
  exit "$rc"
}

# --- recover mode --------------------------------------------------------------------------------------------------
if [ "$MODE" = recover ]; then
  [ "$(id -u)" = 0 ] || { echo "db-roles: FAIL: run as root"; exit 1; }
  [ -d "$RUN" ] || { echo "db-roles: no such run folder"; exit 1; }
  exec 6>"$DEPLOY_LOCK"; flock -w 60 6 || die "preview deploy lock busy"
  # Only now is PENDING meaningful: an apply that held the lock has finished (and cleared it) or died (and left it).
  [ -e "$RUN/PENDING" ] || { echo "db-roles: nothing pending in $RUN"; exit 0; }
  load_state
  if rollback; then rm -f -- "$RUN/PENDING"; sync -- "$RUN"; say "RECOVERED: baseline restored (limit $APP_OLD, $KJ absent, key-job.env byte-identical to before)"; exit 0; fi
  die "recovery did not complete; read $RUN/receipt.txt and $RUN/state"
fi

# --- preconditions ------------------------------------------------------------------------------------------------
[ "$(id -u)" = 0 ] || { echo "db-roles: FAIL: run as root"; exit 1; }
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then echo "db-roles: FAIL: certbot window (02:30-03:30 KST)"; exit 1; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then echo "db-roles: FAIL: backup window (04:10-04:50 KST)"; exit 1; fi
[ ! -e "$STATE_JSON" ] || { echo "db-roles: FAIL: a preview deploy is unresolved ($STATE_JSON)"; exit 1; }
pre_checks
if [ "$MODE" = check ]; then
  say "CHECK PASS: baseline matches (limit $APP_OLD, no $KJ, max_connections $MAXCONN_EXPECT, key-job.env shape, no fence, no key-job container, tick units idle); would set $APP=$APP_NEW and create $KJ=$KJ_LIMIT. Nothing changed."
  exit 0
fi
install -d -m 700 "$OPS"
mkdir -m 700 "$RUN" || { echo "db-roles: FAIL: run folder exists"; exit 1; }
sync -- "$OPS"

# The preview deploy lock keeps a swap or release from starting (they recreate the app on this role).
exec 6>"$DEPLOY_LOCK"
flock -w 60 6 || die "preview deploy lock busy"
[ ! -e "$STATE_JSON" ] || die "a preview deploy is unresolved"
for pend in "$OPS"/*/PENDING; do [ ! -e "$pend" ] || die "an earlier run is still pending ($pend): run --recover on it first"; done
pre_checks      # the mutable pins again, now that the deploy lock is held
cp -p -- "$KJ_ENV" "$RUN/key-job.env.orig"; chmod 600 "$RUN/key-job.env.orig"
ENV_SHA_BEFORE="$(file_sha "$KJ_ENV")"
sync -- "$RUN/key-job.env.orig"
[ "$(file_sha "$RUN/key-job.env.orig")" = "$ENV_SHA_BEFORE" ] || die "the backup copy does not match key-job.env"
echo "key-job.env sha256 before: $ENV_SHA_BEFORE" >> "$RECEIPT"
save_state; : > "$RUN/PENDING"; sync -- "$RUN"        # durable before the first change
trap on_exit ERR EXIT

# --- change 1 and 2: roles (one transaction, no password in the SQL) -------------------------------------------------
KJ_PW="$(openssl rand -hex 24)"
VERIFIER="$(printf '%s' "$KJ_PW" | scram_verifier)" || die "could not compute the SCRAM verifier"
ROLES_DONE=1; save_state
q postgres "begin;
alter role $APP connection limit $APP_NEW;
create role $KJ login nosuperuser nocreatedb nocreaterole noreplication connection limit $KJ_LIMIT in role $APP password '$VERIFIER';
comment on role $KJ is 'db-roles-$RUNID';
commit;" >/dev/null 2>&1 || die "the role change failed (E_ROLE_SQL)"
unset VERIFIER
[ "$(q postgres "select rolconnlimit from pg_roles where rolname='$APP'")" = "$APP_NEW" ] || die "$APP limit is not $APP_NEW"
[ "$(q postgres "select rolcanlogin::int::text||rolsuper::int::text||rolinherit::int::text||rolcreatedb::int::text||rolcreaterole::int::text||rolreplication::int::text||rolbypassrls::int::text||rolconnlimit::text from pg_roles where rolname='$KJ'")" = "1010000$KJ_LIMIT" ] || die "$KJ is not login, inherit, no other powers, limit $KJ_LIMIT"
[ "$(q postgres "select count(*) from pg_auth_members a join pg_roles r on r.oid=a.roleid join pg_roles m on m.oid=a.member where r.rolname='$APP' and m.rolname='$KJ' and a.inherit_option")" = 1 ] || die "$KJ does not inherit $APP"
say "roles: $APP limit $APP_NEW; $KJ created (limit $KJ_LIMIT, member of $APP, inherits)"

# --- proof: the new role has the app role's rights, object by object; and it logs in over TCP with its password --------
mism="$(q "$DB" "select
 (select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace cross join lateral (values ('SELECT'),('INSERT'),('UPDATE'),('DELETE')) p(priv)
   where n.nspname not in ('pg_catalog','information_schema','pg_toast') and c.relkind in ('r','p','v','m')
     and has_table_privilege('$APP', c.oid, p.priv) <> has_table_privilege('$KJ', c.oid, p.priv))
+(select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace cross join lateral (values ('USAGE'),('SELECT'),('UPDATE')) p(priv)
   where n.nspname not in ('pg_catalog','information_schema','pg_toast') and c.relkind='S'
     and has_sequence_privilege('$APP', c.oid, p.priv) <> has_sequence_privilege('$KJ', c.oid, p.priv))
+(select count(*) from pg_namespace n cross join lateral (values ('USAGE'),('CREATE')) p(priv)
   where n.nspname not in ('pg_catalog','information_schema','pg_toast')
     and has_schema_privilege('$APP', n.oid, p.priv) <> has_schema_privilege('$KJ', n.oid, p.priv))
+(case when has_database_privilege('$KJ','$DB','CONNECT') then 0 else 1 end)")" || die "the privilege comparison failed"
[ "$mism" = 0 ] || die "$KJ differs from $APP on $mism privilege(s)"
# The password reaches psql through the environment of the docker client (-e PGPASSWORD with no value), never argv.
tcp="$(printf 'select current_user, (select count(*) from payload_migrations)>0;\n' | PGPASSWORD="$KJ_PW" d exec -i -e PGPASSWORD "$PG" psql -h 127.0.0.1 -U "$KJ" -q -X -At -F '|' -d "$DB" -v ON_ERROR_STOP=1 2>/dev/null)" || die "$KJ cannot log in over TCP"
[ "$tcp" = "$KJ|t" ] || die "the TCP login did not return the expected row"
say "proof: 0 privilege differences (tables, sequences, schemas, connect); $KJ logs in over TCP and reads payload_migrations"

# --- change 3: key-job.env, atomically, under the guard's lock, with nothing admitted or running -----------------------
printf 'DATABASE_URI=postgresql://%s:%s@%s:5432/%s\n' "$KJ" "$KJ_PW" "$PG" "$DB" > "$RUN/line.tmp"
unset KJ_PW
build_new_env "$RUN/line.tmp" "$RUN/key-job.env.new" || die "could not build the new key-job.env"
rm -f -- "$RUN/line.tmp"
ENV_SHA_NEW="$(file_sha "$RUN/key-job.env.new")"
SWAP_BEGUN=1; save_state
guard_lock || die "the key-job guard lock is busy; nothing was changed (restoring the roles)"
# Everything that can change is checked again under the lock; then one rename.
assert_quiet
[ "$(file_sha "$KJ_ENV")" = "$ENV_SHA_BEFORE" ] || die "key-job.env changed since the backup; not touching it"
atomic_put "$RUN/key-job.env.new" || die "the atomic replace failed"
rm -f -- "$RUN/key-job.env.new"      # the new password lived only in this file and the live one
[ "$(file_sha "$KJ_ENV")" = "$ENV_SHA_NEW" ] || die "key-job.env is not the file this run built"
[ "$(stat -c '%u:%g %a' "$KJ_ENV")" = "1000:1000 400" ] || die "key-job.env owner or mode changed"
BASE_INV="$(systemctl show key-grant-tick.service -p InvocationID --value)" || die "cannot read the tick's invocation id"
guard_unlock
say "key-job.env: replaced atomically, DATABASE_URI now uses $KJ (same owner 1000:1000, mode 0400)"

# --- change 4: the next newly started tick must run, as the new role --------------------------------------------------
# A background sampler writes "<epoch>|<count>" for the new role's sessions every 0.1 s; the proof below uses only the
# samples that fall inside the proving invocation's own start and end.
SAMPLES="$RUN/sampler.out"
{ printf '\\pset tuples_only on\n'; printf "select extract(epoch from clock_timestamp())::bigint, count(*) from pg_stat_activity where usename='%s'\n\\\\watch i=0.1 c=4000\n" "$KJ"; } |
  timeout 450 docker exec -i "$PG" sh -c 'exec timeout 420 psql -U "$POSTGRES_USER" -q -X -At -d postgres' > "$SAMPLES" 2>/dev/null &
SAMPLER_PID=$!
tick_snap() { systemctl show key-grant-tick.service -p InvocationID -p ActiveState -p Result -p ExecMainStatus -p ExecMainStartTimestampMonotonic -p ExecMainExitTimestampMonotonic; }
# One snapshot into S_<name> variables (a single systemctl call: the values belong to one moment).
parse_snap() {
  local k v; S_InvocationID=; S_ActiveState=; S_Result=; S_ExecMainStatus=; S_ExecMainStartTimestampMonotonic=; S_ExecMainExitTimestampMonotonic=
  while IFS== read -r k v; do
    case "$k" in InvocationID|ActiveState|Result|ExecMainStatus|ExecMainStartTimestampMonotonic|ExecMainExitTimestampMonotonic) printf -v "S_$k" '%s' "$v" ;; esac
  done <<<"$1"
}
# What the tick printed: exactly its JSON result lines, parsed. ran = one "ran" and no failure; failure; other = only
# off/busy; none = no result line at all.
verdict_of() {
  python3 -c '
import sys, json
o = []
for line in sys.stdin.read().splitlines():
    try: v = json.loads(line)
    except ValueError: continue
    if isinstance(v, dict) and "outcome" in v: o.append(v["outcome"])
print("failure" if "failure" in o else "ran" if o == ["ran"] else "other" if o and all(x in ("off", "busy") for x in o) else "none")'
}
# The invocation's own window as epoch seconds: the main process's start and exit (Type=oneshot never reports "active"),
# plus 2 s either side. Refuses a zero or inverted pair.
window_of() {
  python3 -c '
import sys, time
a, b = int(sys.argv[1]), int(sys.argv[2])
if a <= 0 or b <= 0 or b < a: sys.exit("no valid start/exit timestamps for this invocation")
boot = time.time() - float(open("/proc/uptime").read().split()[0])
print(int(boot + a / 1e6) - 2, int(boot + b / 1e6) + 2)' "$1" "$2"
}
ran_unproven=0; skipped=0; proven=0; deadline=$(( $(date +%s) + 420 ))
while [ "$(date +%s)" -lt "$deadline" ]; do
  sleep 1
  snap1="$(tick_snap)" || die "cannot read the tick unit"
  parse_snap "$snap1"; inv="$S_InvocationID"
  [[ "$inv" =~ ^[0-9a-f]{32}$ ]] || continue            # no invocation recorded
  [ "$inv" != "$BASE_INV" ] || continue                  # not a new one
  case "$S_ActiveState" in inactive|failed) ;; *) continue ;; esac   # a new run still in progress
  sleep 2                                                # let the journal catch up with the finished run
  snap2="$(tick_snap)" || die "cannot read the tick unit"
  [ "$snap1" = "$snap2" ] || continue                    # the unit moved on (a newer run): look again from the top
  out="$(journalctl "_SYSTEMD_INVOCATION_ID=$inv" -o cat --no-pager)" || die "cannot read the journal of invocation $inv"
  BASE_INV="$inv"
  verdict="$(verdict_of <<<"$out")" || die "cannot parse the tick's result"
  res="$S_Result/$S_ExecMainStatus"
  if [ "$res" != success/0 ] || [ "$verdict" = failure ]; then die "tick $inv failed ($res, $verdict) after the change: rolling back"; fi
  if [ "$verdict" != ran ]; then skipped=$((skipped + 1)); [ "$skipped" -lt 4 ] || die "4 ticks completed without outcome ran (off, busy or no result line); cannot prove the new role works"; continue; fi
  read -r ws we <<<"$(window_of "$S_ExecMainStartTimestampMonotonic" "$S_ExecMainExitTimestampMonotonic")" || die "cannot compute the run's window"
  if awk -F'|' -v s="$ws" -v e="$we" '$2+0 > 0 && $1+0 >= s && $1+0 <= e { f=1 } END { exit f ? 0 : 1 }' "$SAMPLES"; then proven=1; break; fi
  ran_unproven=$((ran_unproven + 1)); [ "$ran_unproven" -lt 3 ] || die "3 ticks ran but $KJ was not seen connected during any of them; cannot prove the new role is in use"
done
stop_sampler
[ "$proven" = 1 ] || die "no proving tick within 7 minutes"
say "tick: invocation $inv completed (success/0), outcome ran, and $KJ was seen connected during the run"

rm -f -- "$RUN/PENDING"; sync -- "$RUN"; trap - ERR EXIT
{ echo "after: $(q postgres "select rolname||' limit '||rolconnlimit from pg_roles where rolname in ('$APP','$KJ') order by 1" | tr '\n' ' ')"
  echo "max_connections $MAXCONN_EXPECT; limits $APP_NEW + $KJ_LIMIT = $((APP_NEW + KJ_LIMIT)) of $((MAXCONN_EXPECT - 3)) usable"; } >> "$RECEIPT"
say "PASS: $APP limit $APP_NEW, $KJ limit $KJ_LIMIT (key job uses it); max_connections unchanged ($MAXCONN_EXPECT)"
say "receipt: $RECEIPT. The full original key-job.env is kept in $RUN (root only); delete the folder after a clean day."
