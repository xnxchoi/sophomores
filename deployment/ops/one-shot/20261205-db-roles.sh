#!/bin/bash
# Connection budget for the preview database (installer A). ONLINE ONLY: no Postgres restart, no container recreate.
#
# Why: the app role sophomores_preview has CONNECTION LIMIT 12, but a swap runs two app containers at once (the node-pg
# default pool is 10 each), migrate runs on the same role, and the key-grant tick uses that role too. The tick lost the
# race ("too many connections for role sophomores_preview"). max_connections (30, set on the container's command line,
# which beats ALTER SYSTEM) is not touched here; raising it means recreating the DB container, a later change.
#
# Changes (all reversible, all in this order):
#   1. ALTER ROLE sophomores_preview CONNECTION LIMIT 12 -> 22   (two apps at pool 10 plus migrate)
#   2. CREATE ROLE sophomores_key_job LOGIN CONNECTION LIMIT 4 IN ROLE sophomores_preview, random password (hex, never
#      printed). Same table rights as the app role by membership; proven by comparing privileges object by object.
#   3. Rewrite the DATABASE_URI line of KJ/config/key-job.env in place (same inode, owner and mode) to the new role,
#      under the key-job guard's lock, with no key-job container present.
#   4. Wait for the next scheduled tick and require it to succeed.
# Budget: 22 + 4 = 26 of max_connections 30 minus superuser_reserved 3 = 27 usable.
#
# Any failure after the first change restores the baseline: the key-job.env line (byte-identical file), the role dropped,
# the app limit back to 12. The restore is verified and says plainly if it did not complete.
#
# Run as root on the VPS:  sudo bash 20261205-db-roles.sh --check   (read-only: every precondition, no change, no lock)
#                          sudo bash 20261205-db-roles.sh           (apply)
# Output is step names and fixed codes. Passwords, URIs and env values are never printed or logged.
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
STATE=/var/lib/sophomores-deploy/preview/state.json
OPS=/var/lib/sophomores-ops/db-roles-20261205
RUN="$OPS/$(date -u +%Y%m%dT%H%M%SZ)"
RECEIPT="$RUN/receipt.txt"
MODE=apply
case "${1:-}" in "") ;; --check) MODE=check ;; *) echo "db-roles: FAIL: only --check is accepted"; exit 1 ;; esac
STAGE=0   # 0 nothing changed, 1 roles changed, 2 key-job.env changed
ENV_SHA_BEFORE=

say() { if [ -d "$RUN" ]; then echo "db-roles: $*" | tee -a "$RECEIPT"; else echo "db-roles: $*"; fi; }
die() { say "FAIL: $*"; exit 1; }
d() { timeout 60 docker "$@"; }
# psql inside the container as its superuser over the local socket; $1 database, SQL on stdin.
sq() { local db="$1"; shift; d exec -i "$PG" sh -c 'exec psql -U "$POSTGRES_USER" -q -X -v ON_ERROR_STOP=1 -At -F "|" -d "$0"' "$db" "$@"; }
q() { printf '%s\n' "$2" | sq "$1"; }

# --- preconditions ------------------------------------------------------------------------------------------------
[ "$(id -u)" = 0 ] || { echo "db-roles: FAIL: run as root"; exit 1; }
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then echo "db-roles: FAIL: certbot window (02:30-03:30 KST)"; exit 1; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then echo "db-roles: FAIL: backup window (04:10-04:50 KST)"; exit 1; fi
[ ! -e "$STATE" ] || { echo "db-roles: FAIL: a preview deploy is unresolved ($STATE)"; exit 1; }
if [ "$MODE" = apply ]; then
  install -d -m 700 "$OPS"
  mkdir -m 700 "$RUN" || { echo "db-roles: FAIL: run folder exists"; exit 1; }
fi

pre_checks() {
  [ "$(d inspect -f '{{.State.Running}}' "$PG" 2>/dev/null)" = true ] || die "$PG is not running"
  local maxc resv usable hba tables
  maxc="$(q postgres "show max_connections")"; resv="$(q postgres "show superuser_reserved_connections")"
  [ "$maxc" = "$MAXCONN_EXPECT" ] || die "max_connections is $maxc, not the reviewed $MAXCONN_EXPECT"
  usable=$((maxc - resv))
  [ $((APP_NEW + KJ_LIMIT)) -le "$usable" ] || die "$APP_NEW + $KJ_LIMIT exceeds the $usable usable connections"
  [ "$(q postgres "select rolconnlimit from pg_roles where rolname='$APP' and rolcanlogin and not rolsuper")" = "$APP_OLD" ] ||
    die "$APP is not the reviewed baseline (login, not superuser, limit $APP_OLD)"
  [ "$(q postgres "select count(*) from pg_roles where rolname='$KJ'")" = 0 ] || die "$KJ already exists; nothing changed"
  [ "$(q postgres "select count(*) from pg_db_role_setting")" = 0 ] || die "per-role or per-database settings exist"
  # pg_hba: the image default (scram over the network for every user). A rule naming a role would not cover the new one.
  hba="$(d exec "$PG" sh -c 'grep -v -E "^\s*(#|$)" "$PGDATA/pg_hba.conf"')" || die "cannot read pg_hba.conf"
  grep -qx 'host all all all scram-sha-256' <<<"$hba" || die "pg_hba has no catch-all scram rule"
  if grep -q sophomores <<<"$hba"; then die "pg_hba names a sophomores role"; fi
  # Every relation outside the system schemas is owned by the app role, and no default privileges exist: membership
  # in the app role is then the whole privilege story (the object-by-object proof below checks it again after the change).
  [ "$(q "$DB" "select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname not in ('pg_catalog','information_schema','pg_toast') and pg_get_userbyid(c.relowner) <> '$APP'")" = 0 ] || die "a relation is not owned by $APP"
  [ "$(q "$DB" "select count(*) from pg_default_acl")" = 0 ] || die "default privileges exist"
  # key-job.env: the file the guard validates (1000:1000 0400), one DATABASE_URI line in the reviewed shape.
  { [ -f "$KJ_ENV" ] && [ ! -L "$KJ_ENV" ]; } || die "key-job.env is not a regular file"
  [ "$(stat -c '%u:%g %a' "$KJ_ENV")" = "1000:1000 400" ] || die "key-job.env is not 1000:1000 0400"
  [ "$(grep -c '^DATABASE_URI=' "$KJ_ENV")" = 1 ] || die "key-job.env does not have exactly one DATABASE_URI"
  grep -qxE "DATABASE_URI=postgresql://$APP:[A-Za-z0-9_.~-]+@$PG:5432/$DB" "$KJ_ENV" || die "key-job.env DATABASE_URI is not the reviewed shape"
  # No fence, no key-job container, units idle (re-checked under the guard's lock before the file changes).
  [ -z "$(ls -A "$KJ_ROOT/fence" 2>/dev/null)" ] || die "a key-grant fence generation exists"
  tables="$(nft list tables 2>/dev/null || true)"   # a here-string, not a pipe: grep -q under pipefail can SIGPIPE its writer
  if grep -q key_grant_fence <<<"$tables"; then die "a key-grant fence table is installed"; fi
  [ -z "$(d ps -aq --filter label=co.sophomores.key-job)" ] || die "a key-job container exists right now; retry between ticks"
}
pre_checks
if [ "$MODE" = check ]; then
  say "CHECK PASS: baseline matches (limit $APP_OLD, no $KJ, max_connections $MAXCONN_EXPECT, key-job.env shape); would set $APP=$APP_NEW and create $KJ=$KJ_LIMIT. Nothing changed."
  exit 0
fi

# The preview deploy lock keeps a swap or release from starting (they recreate the app on this role).
exec 6>"$DEPLOY_LOCK"
flock -w 60 6 || die "preview deploy lock busy"
[ ! -e "$STATE" ] || die "a preview deploy is unresolved"
ENV_SHA_BEFORE="$(sha256sum "$KJ_ENV" | cut -d' ' -f1)"
echo "key-job.env sha256 before: $ENV_SHA_BEFORE" >> "$RECEIPT"
grep '^DATABASE_URI=' "$KJ_ENV" > "$RUN/databaseuri.orig"   # holds the app role's password, as app.env does; root 0600 folder

# Replace the DATABASE_URI line in place: same inode, owner and mode, every other byte untouched. $1 old line file, $2 new line file.
swap_line() {
  python3 - "$KJ_ENV" "$1" "$2" <<'PY'
import os, sys
path, oldf, newf = sys.argv[1:]
old = open(oldf, "rb").read().rstrip(b"\n"); new = open(newf, "rb").read().rstrip(b"\n")
st = os.stat(path)
data = open(path, "rb").read()
lines = data.split(b"\n")
hits = [i for i, l in enumerate(lines) if l.startswith(b"DATABASE_URI=")]
if len(hits) != 1 or lines[hits[0]] != old: sys.exit("the DATABASE_URI line is not the expected one")
if not new.startswith(b"DATABASE_URI=") or any(c in new for c in b"\"'` #\r\t"): sys.exit("the new line is not a plain KEY=value")
lines[hits[0]] = new
out = b"\n".join(lines)
fd = os.open(path, os.O_WRONLY | os.O_NOFOLLOW)
try:
    os.ftruncate(fd, 0); os.write(fd, out); os.fsync(fd)
finally:
    os.close(fd)
st2 = os.stat(path)
if (st.st_ino, st.st_uid, st.st_gid, st.st_mode) != (st2.st_ino, st2.st_uid, st2.st_gid, st2.st_mode): sys.exit("inode, owner or mode changed")
PY
}

# Take the key-job guard's admission lock (fd 7), prove no key-job container or unit is active, then run "$@"; release.
# The guard holds this lock from container create to just before start, so nothing can be admitted while we hold it.
with_guard() {
  mkdir -p -m 0700 "$(dirname "$GUARD_LOCK")"
  exec 7>"$GUARD_LOCK"
  flock -w 20 7 || { exec 7>&-; return 1; }
  local rc=0
  if [ -n "$(d ps -aq --filter label=co.sophomores.key-job)" ] || systemctl is-active --quiet key-grant-tick.service key-grant-first-run.service; then
    say "a key-job container or unit is active; retry between ticks"; rc=1
  else
    "$@" || rc=$?
  fi
  exec 7>&-
  return "$rc"
}
# The restore only needs the lock: a tick already running has read its env, and no new container can be admitted.
with_guard_restore() {
  mkdir -p -m 0700 "$(dirname "$GUARD_LOCK")"; exec 7>"$GUARD_LOCK"
  flock -w 60 7 || { exec 7>&-; return 1; }
  local rc=0; "$@" || rc=$?; exec 7>&-; return "$rc"
}

restore() {
  local rc=$? ok=1 n
  trap - ERR EXIT
  if [ "$STAGE" -ge 1 ]; then
    say "restoring the baseline (exit $rc, stage $STAGE)"
    if [ "$STAGE" -ge 2 ]; then
      with_guard_restore swap_line "$RUN/databaseuri.new" "$RUN/databaseuri.orig" || ok=0
      [ "$(sha256sum "$KJ_ENV" | cut -d' ' -f1)" = "$ENV_SHA_BEFORE" ] || ok=0
    fi
    if [ "$ok" = 1 ]; then
      # A tick that started on the new line may still hold a session; wait for it before dropping the role.
      for n in $(seq 1 60); do
        [ "$(q postgres "select count(*) from pg_stat_activity where usename='$KJ'" 2>/dev/null || echo 1)" = 0 ] && break
        sleep 2
      done
      q postgres "begin; drop role if exists $KJ; alter role $APP connection limit $APP_OLD; commit;" >/dev/null 2>&1 || ok=0
    fi
    if [ "$ok" = 1 ] && [ "$(q postgres "select rolconnlimit from pg_roles where rolname='$APP'" 2>/dev/null)" = "$APP_OLD" ] &&
       [ "$(q postgres "select count(*) from pg_roles where rolname='$KJ'" 2>/dev/null)" = 0 ]; then
      say "RESTORED: $APP limit $APP_OLD, $KJ absent, key-job.env byte-identical to before"
    else
      say "FAILED: THE RESTORE DID NOT COMPLETE. Original DATABASE_URI line: $RUN/databaseuri.orig (root only); sha256 of key-job.env before: $ENV_SHA_BEFORE"
    fi
  fi
  exit "$rc"
}
trap restore ERR EXIT

# --- change 1 and 2: roles (one transaction) ----------------------------------------------------------------------
KJ_PW="$(openssl rand -hex 24)"
STAGE=1
q postgres "begin;
alter role $APP connection limit $APP_NEW;
create role $KJ login nosuperuser nocreatedb nocreaterole noreplication connection limit $KJ_LIMIT in role $APP password '$KJ_PW';
commit;" >/dev/null || die "the role change failed"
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
+(case when has_database_privilege('$KJ','$DB','CONNECT') then 0 else 1 end)")"
[ "$mism" = 0 ] || die "$KJ differs from $APP on $mism privilege(s)"
# The password reaches psql through the environment of the docker client (-e PGPASSWORD with no value), never argv.
tcp="$(printf 'select current_user, (select count(*) from payload_migrations)>0;\n' | PGPASSWORD="$KJ_PW" d exec -i -e PGPASSWORD "$PG" psql -h 127.0.0.1 -U "$KJ" -X -At -F '|' -d "$DB" -v ON_ERROR_STOP=1)" || die "$KJ cannot log in over TCP"
[ "$tcp" = "$KJ|t" ] || die "the TCP login did not return the expected row"
say "proof: 0 privilege differences (tables, sequences, schemas, connect); $KJ logs in over TCP and reads payload_migrations"

# --- change 3: key-job.env, under the guard's lock, with no key-job container ---------------------------------------
printf 'DATABASE_URI=postgresql://%s:%s@%s:5432/%s\n' "$KJ" "$KJ_PW" "$PG" "$DB" > "$RUN/databaseuri.new"
unset KJ_PW
STAGE=2
with_guard swap_line "$RUN/databaseuri.orig" "$RUN/databaseuri.new" || die "key-job.env was not changed (a tick or unit was active, or the line differed)"
[ "$(stat -c '%u:%g %a' "$KJ_ENV")" = "1000:1000 400" ] || die "key-job.env owner or mode changed"
say "key-job.env: DATABASE_URI now uses $KJ (same inode, 1000:1000 0400)"
T0="$(date +%s)"

# --- change 4: the next scheduled tick must succeed ---------------------------------------------------------------
# A tick counts only if its journal has lines since T0 and the unit is idle again with Result=success, status 0.
seen=0; ok_tick=0; res=none
for n in $(seq 1 240); do
  [ "$(q postgres "select count(*) from pg_stat_activity where usename='$KJ'")" != 0 ] && seen=1
  if [ "$(journalctl -u key-grant-tick.service --since "@$T0" -o cat --no-pager 2>/dev/null | wc -l)" -gt 0 ] &&
     [ "$(systemctl show key-grant-tick.service -p ActiveState --value)" = inactive ]; then
    res="$(systemctl show key-grant-tick.service -p Result --value)/$(systemctl show key-grant-tick.service -p ExecMainStatus --value)"
    [ "$res" = success/0 ] && ok_tick=1
    break
  fi
  sleep 1
done
[ "$ok_tick" = 1 ] || die "no successful tick after the change within 4 minutes (result: $res)"
say "tick: a scheduled tick ran after the change and succeeded; seen connected as $KJ while waiting: $([ "$seen" = 1 ] && echo yes || echo not-sampled)"

trap - ERR EXIT
{ echo "after: $(q postgres "select rolname||' limit '||rolconnlimit from pg_roles where rolname in ('$APP','$KJ') order by 1" | tr '\n' ' ')"
  echo "max_connections $MAXCONN_EXPECT; limits $APP_NEW + $KJ_LIMIT = $((APP_NEW + KJ_LIMIT)) of $((MAXCONN_EXPECT - 3)) usable"; } >> "$RECEIPT"
say "PASS: $APP limit $APP_NEW, $KJ limit $KJ_LIMIT (key job uses it); max_connections unchanged ($MAXCONN_EXPECT)"
say "receipt: $RECEIPT. Rollback inputs kept (root only): $RUN/databaseuri.orig. Next: Toss lane pins pool max 8 (app) and 3 (key job)"
