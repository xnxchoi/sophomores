#!/bin/bash
# Production stack (installer B). NO public change: no nginx change, no DNS, no app container. Everything created here is
# NEW, so rollback is "remove what this run created" (a durable list, resumable with --recover).
#
# Creates:
#   1. networks sophomores-production 172.29.20.0/24 (internal; nginx <-> app), sophomores-production-db 172.29.21.0/24
#      (internal), sophomores-production-egress 172.29.22.0/24 (outbound)
#   2. container sophomores-production-pg (the same pinned image as preview's DB, PostgreSQL 16.16): own volume, own
#      superuser password file, max_connections 60, memory 384m; roles sophomores_production (app, limit 22, owns the
#      database) and sophomores_production_key_job (limit 4, member of the app role). Passwords reach Postgres only as
#      SCRAM-SHA-256 verifiers computed on the host.
#   3. /etc/sophomores/production/{deploy.conf, run.args, app.env, media/} and the deploy lock/state/log folders.
#      app.env is assembled on the host from an ALLOWLIST of preview keys plus production values; no value is printed.
#   4. backups: sophomores-preview-db-backup (now knows sophomores_production) and its alert script, installed after a
#      per-run copy of what was there (kept in the run folder with its sha256), and the units production-db-backup /
#      production-db-restore-check (+ timers, enabled).
# Production runs on the Toss TEST keys copied from preview, with the preview gate off (PREVIEW_AUTH_MODE=public), and
# KEY_GRANT_POLYGON_LIVE=0. Phone verification, PortOne and preview-only settings are not copied.
#
#   sudo bash 20261205-production-stack.sh --check            read-only: every precondition, nothing changed
#   sudo bash 20261205-production-stack.sh                    apply
#   sudo bash 20261205-production-stack.sh --recover <run>    after a kill: remove what that run created
#   sudo bash 20261205-production-stack.sh --bootstrap-off    after the first production deploy PASSed: BOOTSTRAP=1 -> 0
# Output is step names and fixed codes. Passwords, env values and URIs are never printed.
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"          # deployment/ops of the reviewed checkout
OPS=/var/lib/sophomores-ops/production-20261205
SECRETS="$OPS/secrets"
CONF_DIR=/etc/sophomores/production
PREVIEW_ENV=/etc/sophomores/preview/app.env
PG=sophomores-production-pg
PG_IMAGE=sha256:a026aff735540e5492c2ac4a782edd7dffa9b3b816dbda710d63b7a84f2c9b82
VOL=sophomores-production-pgdata
DB=sophomores_production; APP=sophomores_production; KJ=sophomores_production_key_job; SUPER=production_super
APP_LIMIT=22; KJ_LIMIT=4; MAXCONN=60
NETS="sophomores-production:172.29.20.0/24:br-sph-prod:internal sophomores-production-db:172.29.21.0/24:br-sph-pdb:internal sophomores-production-egress:172.29.22.0/24:br-sph-pegr:external"
LABEL=co.sophomores.release=production-20261205
APP_CONTAINER=sophomores-production-app
BACKUP_BIN=/usr/local/sbin/sophomores-preview-db-backup
ALERT_BIN=/usr/local/sbin/sophomores-preview-db-backup-alert
UNITS="production-db-backup.service production-db-backup.timer production-db-restore-check.service production-db-restore-check.timer"
# Reviewed repo files (sha256), checked before anything is installed. Filled at the final commit.
SHA_BACKUP=173482c893769a088ced554aafee166816eb5cbc61a9739ead4b7069f3e952eb
SHA_ALERT=dad7e0092faf8c23efb070ee5bbf6039d1606c11429c1a632e4631c7927d28c4
SHA_UNIT_BACKUP_SERVICE=146ce68006c7074d0006dc6b55f0f0762222c78a62265707b01ab7377fe46d12
SHA_UNIT_BACKUP_TIMER=0452aba25b4259db29f931e04ffc8de801841ae7ff09cf71e00d2cec1cb6e98c
SHA_UNIT_RESTORE_SERVICE=034d3af8baa67886363c496ae57e38cb734142675ee30bec4917a8ab2a4af6d0
SHA_UNIT_RESTORE_TIMER=2b351f4ffdb929e1175e3b812440c1d12fc761e598380f178759a82536208bc0
# Preview keys copied into production's app.env (values never printed). TOSS_* four are required.
COPY_KEYS="GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET MEMBER_AUTH_APPLE_CLIENT_ID MEMBER_AUTH_APPLE_KEY_ID MEMBER_AUTH_APPLE_PRIVATE_KEY MEMBER_AUTH_APPLE_TEAM_ID MEMBER_AUTH_MAIL_MODE MEMBER_AUTH_MODE MEMBER_AUTH_SMTP_FROM MEMBER_AUTH_SMTP_HOST MEMBER_AUTH_SMTP_PASSWORD MEMBER_AUTH_SMTP_PORT MEMBER_AUTH_SMTP_USERNAME STAFF_EXTRA_EMAILS UNSPLASH_ACCESS_KEY APPLE_TEAM_ID APPLE_KEY_ID APPLE_PRIVATE_KEY MEMBER_WALLET_CHAIN_ID MEMBER_WALLET_OWNER_ADDRESS MEMBER_WALLET_LOCK_ADDRESS UNLOCK_SHARED_TICKET_EVENT_ID KEY_GRANT_POLYGON_EVENT_LOCKS UNLOCK_TICKET_EMAIL_ENABLED TOSS_CLIENT_KEY TOSS_SECRET_KEY TOSS_PAYMENT_MODE TOSS_SANDBOX_TEST_CLIENT_KEY"
REQUIRED_KEYS="TOSS_CLIENT_KEY TOSS_SECRET_KEY TOSS_PAYMENT_MODE TOSS_SANDBOX_TEST_CLIENT_KEY"
# The bootstrap super admin is NOT in preview's env (checked 5 Dec): a person puts it in this root-0600 file, one line
# PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL=<address>, before the run. Only its presence and shape are checked here.
OWNER_ENV=/var/lib/sophomores-ops/production-20261205/owner.env

MODE=apply; RECOVER_DIR=
case "${1:-}" in
  "") ;; --check) MODE=check ;; --bootstrap-off) MODE=bootstrap_off ;;
  --recover) MODE=recover; RECOVER_DIR="${2:-}" ;;
  *) echo "production-stack: FAIL: unknown argument"; exit 1 ;;
esac
if [ "$MODE" = recover ]; then
  case "$RECOVER_DIR" in "$OPS"/run-2*Z) ;; *) echo "production-stack: FAIL: the run folder must be $OPS/run-<UTC time>"; exit 1 ;; esac
  RUN="$RECOVER_DIR"
else
  RUN="$OPS/run-$(date -u +%Y%m%dT%H%M%SZ)"
fi
RECEIPT="$RUN/receipt.txt"; CREATED="$RUN/created"; RUNID="${RUN##*/}"
LOCKFILE=/run/lock/sophomores-production-stack.lock

say() { if [ -d "$RUN" ]; then echo "production-stack: $*" | tee -a "$RECEIPT"; else echo "production-stack: $*"; fi; }
die() { say "FAIL: $*"; exit 1; }
d() { timeout 120 docker "$@"; }
sq() { local db="$1"; shift; d exec -i "$PG" sh -c 'exec psql -U "$POSTGRES_USER" -q -X -v ON_ERROR_STOP=1 -At -F "|" -d "$0"' "$db" "$@"; }
q() { printf '%s\n' "$2" | sq "$1"; }
file_sha() { sha256sum -- "$1" | cut -d' ' -f1; }
# Durable record of one created thing ("kind path-or-name"), before it is created, so a kill cannot lose it.
record() { printf '%s\n' "$1" >> "$CREATED"; sync -- "$CREATED"; }
scram_verifier() {
  python3 -c '
import sys, os, hmac, hashlib, base64
pw = sys.stdin.buffer.read().rstrip(b"\n"); salt = os.urandom(16); it = 4096
sp = hashlib.pbkdf2_hmac("sha256", pw, salt, it)
ck = hmac.new(sp, b"Client Key", "sha256").digest(); sk = hmac.new(sp, b"Server Key", "sha256").digest()
b = lambda x: base64.b64encode(x).decode()
print("SCRAM-SHA-256$%d:%s$%s:%s" % (it, b(salt), b(hashlib.sha256(ck).digest()), b(sk)))'
}

# --- rollback: undo only what THIS run recorded, newest first, each step proven ----------------------------------------
# Docker objects carry the label co.sophomores.run=<run id>: an object without this run's id is never touched. Absence is
# proven by a successful LIST that is empty (a failed inspect proves nothing). Files are removed only if their content is
# what this run wrote; replaced root scripts go back from the per-run original (by sha256), atomically, and a script that
# is already original or was changed by someone else is never overwritten.
# Does KIND (network|volume|container) NAME exist? 0 yes, 1 no, 2 the listing itself failed. The whole listing is read and
# the name compared exactly in the shell (Docker's name filters are substring or regex and differ per object type).
exists() {
  local list
  case "$1" in
    network)   list="$(d network ls --format '{{.Name}}')" || return 2 ;;
    volume)    list="$(d volume ls --format '{{.Name}}')" || return 2 ;;
    container) list="$(d ps -a --format '{{.Names}}')" || return 2 ;;
    *) return 2 ;;
  esac
  grep -Fxq -- "$2" <<<"$list"
}
# The run id label: containers keep labels in .Config.Labels, networks and volumes in .Labels.
label_of() { case "$1" in container) d inspect -f '{{index .Config.Labels "co.sophomores.run"}}' "$2" ;; *) d "$1" inspect -f '{{index .Labels "co.sophomores.run"}}' "$2" ;; esac; }
rollback() {
  local ok=1 kind a1 a2 a3 cur ex
  [ -f "$CREATED" ] || return 0
  while read -r kind a1 a2 a3; do
    case "$kind" in
      network|volume|container)
        exists "$kind" "$a1"; ex=$?
        [ "$ex" != 2 ] || { say "cannot list ${kind}s (docker failed): not treating that as absence; PENDING stays"; ok=0; continue; }
        [ "$ex" = 0 ] || continue                                   # proven absent: nothing to undo
        cur="$(label_of "$kind" "$a1")" || { ok=0; continue; }
        [ "$cur" = "$RUNID" ] || { say "$kind $a1 exists but belongs to another run; not touching it"; ok=0; continue; }
        case "$kind" in container) d rm -f "$a1" >/dev/null 2>&1 || true ;; volume) d volume rm -f "$a1" >/dev/null 2>&1 || true ;; network) d network rm "$a1" >/dev/null 2>&1 || true ;; esac
        exists "$kind" "$a1"; ex=$?
        [ "$ex" = 1 ] || { say "$kind $a1 could not be proven removed"; ok=0; } ;;
      unit)   # unit <name> <sha256 of the file this run installed>
        if [ -e "/etc/systemd/system/$a1" ]; then
          if [ "$(file_sha "/etc/systemd/system/$a1")" = "$a2" ]; then systemctl disable --now "$a1" >/dev/null 2>&1 || true; rm -f -- "/etc/systemd/system/$a1" || ok=0
          else say "unit $a1 is not the file this run installed; not touching it"; ok=0; fi
        fi
        [ ! -e "/etc/systemd/system/$a1" ] || ok=0 ;;
      script) # script <path> <sha256 before> <sha256 this run installed>; the original is $RUN/orig/<name>
        cur="$(file_sha "$a1" 2>/dev/null || echo missing)"
        if [ "$cur" = "$a3" ]; then
          if [ -f "$RUN/orig/${a1##*/}" ] && [ "$(file_sha "$RUN/orig/${a1##*/}")" = "$a2" ]; then
            cp -p -- "$RUN/orig/${a1##*/}" "$a1.restore.$$" && sync -- "$a1.restore.$$" && mv -T -- "$a1.restore.$$" "$a1" || ok=0
            [ "$(file_sha "$a1" 2>/dev/null)" = "$a2" ] || ok=0
          else say "no verified original for $a1; PENDING stays"; ok=0; fi
        elif [ "$cur" = "$a2" ]; then :                                   # already the original: nothing to undo
        else say "$a1 is neither the original nor the file this run installed; not touching it"; ok=0; fi ;;
      dir)    # dir <path>: removed only while it still carries this run's marker
        if [ -e "$a1" ]; then
          if [ "$(cat "$a1/.production-stack-run" 2>/dev/null)" = "$RUNID" ]; then rm -r -- "$a1" || ok=0
          else say "$a1 exists without this run's marker; not touching it"; ok=0; fi
        fi ;;
    esac
  done < <(tac "$CREATED")
  systemctl daemon-reload >/dev/null 2>&1 || true
  [ "$ok" = 1 ]
}
on_exit() {
  local rc=$?
  trap - ERR EXIT
  if [ -e "$RUN/PENDING" ]; then
    say "removing what this run created (exit $rc)"
    if rollback; then rm -f -- "$RUN/PENDING"; say "RESTORED: everything this run created is removed"
    else say "FAILED: THE CLEANUP DID NOT COMPLETE. Run: sudo bash $0 --recover $RUN"; fi
  fi
  exit "$rc"
}

# --- simple modes ------------------------------------------------------------------------------------------------
[ "$(id -u)" = 0 ] || { echo "production-stack: FAIL: run as root"; exit 1; }
if [ "$MODE" = recover ]; then
  [ -d "$RUN" ] || { echo "production-stack: no such run folder"; exit 1; }
  exec 5>"$LOCKFILE"; flock -w 60 5 || die "another production-stack run holds the lock"
  # Only now is PENDING meaningful: an apply that held the lock has finished or died.
  [ -e "$RUN/PENDING" ] || { echo "production-stack: nothing pending in $RUN"; exit 0; }
  if rollback; then rm -f -- "$RUN/PENDING"; say "RECOVERED: everything that run created is removed"; exit 0; fi
  die "recovery did not complete; see $RUN/created"
fi
if [ "$MODE" = bootstrap_off ]; then
  c="$CONF_DIR/deploy.conf"
  [ "$(stat -c '%U %a' "$c")" = "root 600" ] || die "deploy.conf missing or not root 0600"
  [ "$(d inspect -f '{{.State.Running}}' "$APP_CONTAINER")" = true ] || die "$APP_CONTAINER is not running; BOOTSTRAP stays 1"
  [ "$(grep -c '^BOOTSTRAP=1$' "$c")" = 1 ] || die "BOOTSTRAP=1 is not set exactly once"
  python3 - "$c" <<'PY'
import os, sys
p = sys.argv[1]; data = open(p).read().replace("\nBOOTSTRAP=1\n", "\nBOOTSTRAP=0\n")
tmp = p + ".tmp"; fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
os.write(fd, data.encode()); os.fsync(fd); os.close(fd); os.rename(tmp, p)
PY
  [ "$(grep -c '^BOOTSTRAP=0$' "$c")" = 1 ] || die "BOOTSTRAP is not 0 after the change"
  echo "production-stack: BOOTSTRAP=0 set in $c"; exit 0
fi

# --- preconditions -------------------------------------------------------------------------------------------------
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then echo "production-stack: FAIL: certbot window (02:30-03:30 KST)"; exit 1; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then echo "production-stack: FAIL: backup window (04:10-04:50 KST)"; exit 1; fi
pre_checks() {
  local spec name subnet br kind out sum total avail f key n rc
  # Everything we create must be absent.
  for spec in $NETS; do name="${spec%%:*}"
    rc=0; exists network "$name" || rc=$?; [ "$rc" = 1 ] || die "network $name exists or cannot be listed (rc $rc)"; done
  rc=0; exists container "$PG" || rc=$?; [ "$rc" = 1 ] || die "container $PG exists or cannot be listed (rc $rc)"
  rc=0; exists container "$APP_CONTAINER" || rc=$?; [ "$rc" = 1 ] || die "container $APP_CONTAINER exists or cannot be listed (rc $rc)"
  rc=0; exists volume "$VOL" || rc=$?; [ "$rc" = 1 ] || die "volume $VOL exists or cannot be listed (rc $rc)"
  for f in "$CONF_DIR" "$SECRETS" /var/lib/sophomores-deploy/production /var/log/sophomores-deploy/production \
           /etc/systemd/system/production-db-backup.service /etc/systemd/system/production-db-backup.timer \
           /etc/systemd/system/production-db-restore-check.service /etc/systemd/system/production-db-restore-check.timer; do
    [ ! -e "$f" ] || die "$f already exists"; done
  # Subnets: none of ours overlap an existing Docker network or a host route.
  out="$(d network ls -q)" || die "cannot list networks"
  for n in $out; do
    subnet="$(d network inspect -f '{{range .IPAM.Config}}{{.Subnet}} {{end}}' "$n")" || die "cannot read network $n"
    if grep -q -E '172\.29\.(20|21|22)\.' <<<"$subnet"; then die "a Docker network already uses 172.29.20-22.x"; fi
  done
  out="$(ip -o route show)" || die "cannot read routes"
  if grep -q -E '172\.29\.(20|21|22)\.' <<<"$out"; then die "a host route already covers 172.29.20-22.x"; fi
  d image inspect "$PG_IMAGE" >/dev/null 2>&1 || die "the pinned Postgres image is not on this host"
  # Reviewed repo files.
  [ "$(file_sha "$SRC/preview-db-backup.sh")" = "$SHA_BACKUP" ] || die "preview-db-backup.sh is not the reviewed file"
  [ "$(file_sha "$SRC/preview-db-backup-alert.sh")" = "$SHA_ALERT" ] || die "preview-db-backup-alert.sh is not the reviewed file"
  [ "$(file_sha "$SRC/production-db-backup.service")" = "$SHA_UNIT_BACKUP_SERVICE" ] || die "production-db-backup.service is not the reviewed file"
  [ "$(file_sha "$SRC/production-db-backup.timer")" = "$SHA_UNIT_BACKUP_TIMER" ] || die "production-db-backup.timer is not the reviewed file"
  [ "$(file_sha "$SRC/production-db-restore-check.service")" = "$SHA_UNIT_RESTORE_SERVICE" ] || die "production-db-restore-check.service is not the reviewed file"
  [ "$(file_sha "$SRC/production-db-restore-check.timer")" = "$SHA_UNIT_RESTORE_TIMER" ] || die "production-db-restore-check.timer is not the reviewed file"
  { [ -x "$BACKUP_BIN" ] && [ -x "$ALERT_BIN" ]; } || die "the installed backup or alert script is missing"
  # Preview's env: the source of the copied keys. Names only are checked here.
  { [ -f "$PREVIEW_ENV" ] && [ ! -L "$PREVIEW_ENV" ] && [ "$(stat -c '%U %a' "$PREVIEW_ENV")" = "root 600" ]; } || die "$PREVIEW_ENV is not a root 0600 file"
  for key in $REQUIRED_KEYS; do grep -q "^$key=." "$PREVIEW_ENV" || die "preview's app.env has no $key"; done
  { [ -f "$OWNER_ENV" ] && [ ! -L "$OWNER_ENV" ] && [ "$(stat -c '%U %a' "$OWNER_ENV")" = "root 600" ]; } || die "$OWNER_ENV is missing or not a root 0600 file (one line: PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL=<address>)"
  [ "$(grep -c '' "$OWNER_ENV")" = 1 ] && grep -qE '^PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL=[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' "$OWNER_ENV" || die "$OWNER_ENV is not exactly one PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL=<address> line"
  grep -qx 'TOSS_PAYMENT_MODE=test' "$PREVIEW_ENV" || die "preview's TOSS_PAYMENT_MODE is not test; production would not run on test keys"
  # Host memory: the receipt line. Refuse if all container limits (running plus ours) pass 90 percent of RAM.
  sum=0; for n in $(d ps -q); do sum=$((sum + $(d inspect -f '{{.HostConfig.Memory}}' "$n"))); done
  sum=$((sum / 1048576 + 384 + 1024)); total=$(awk '/^MemTotal:/ {print int($2/1024)}' /proc/meminfo); avail=$(awk '/^MemAvailable:/ {print int($2/1024)}' /proc/meminfo)
  MEMLINE="memory: container limits $sum MiB after this (running + pg 384 + app 1024) of $total MiB RAM; available now $avail MiB; swap $(awk '/^SwapTotal:/ {print int($2/1024)}' /proc/meminfo) MiB"
  [ "$sum" -le $((total * 90 / 100)) ] || die "$MEMLINE: over 90 percent"
  [ "$avail" -ge 1500 ] || die "$MEMLINE: less than 1500 MiB available"
}
pre_checks
if [ "$MODE" = check ]; then
  say "CHECK PASS: nothing exists yet, subnets free, repo files and preview keys as reviewed. $MEMLINE. Nothing changed."
  exit 0
fi

# --- apply ----------------------------------------------------------------------------------------------------------
exec 5>"$LOCKFILE"; flock -w 60 5 || { echo "production-stack: FAIL: another production-stack run holds the lock"; exit 1; }
install -d -m 700 "$OPS"
for pend in "$OPS"/*/PENDING; do [ ! -e "$pend" ] || { echo "production-stack: FAIL: an earlier run is still pending ($pend): run --recover on it first"; exit 1; }; done
pre_checks        # again, now that the lock is held: a second installer that waited fails here, before any change
mkdir -m 700 "$RUN" || { echo "production-stack: FAIL: run folder exists"; exit 1; }
sync -- "$OPS"
: > "$CREATED"; : > "$RUN/PENDING"; sync -- "$RUN"
trap on_exit ERR EXIT
say "$MEMLINE"

# 1. networks
for spec in $NETS; do
  IFS=: read -r name subnet br kind <<<"$spec"
  gw="${subnet%.0/24}.1"
  record "network $name"
  d network create --driver bridge $([ "$kind" = internal ] && echo --internal) -o "com.docker.network.bridge.name=$br" \
    --subnet "$subnet" --gateway "$gw" --label "$LABEL" --label "co.sophomores.run=$RUNID" "$name" >/dev/null || die "cannot create network $name"
done
say "networks: sophomores-production, -db (internal), -egress"

# 2. database container
record "dir $SECRETS"; install -d -m 700 "$SECRETS"; printf "%s\n" "$RUNID" > "$SECRETS/.production-stack-run"
openssl rand -hex 32 > "$SECRETS/pg-super.pw"; chmod 600 "$SECRETS/pg-super.pw"
record "volume $VOL"; d volume create --label "$LABEL" --label "co.sophomores.run=$RUNID" "$VOL" >/dev/null
record "container $PG"
d run -d --name "$PG" --restart unless-stopped --network sophomores-production-db --label "$LABEL" --label "co.sophomores.run=$RUNID" \
  --memory 384m --memory-swap 384m --shm-size 64m --pids-limit 100 --read-only --tmpfs /tmp --tmpfs /run/postgresql \
  --cap-drop ALL --cap-add CHOWN --cap-add DAC_OVERRIDE --cap-add FOWNER --cap-add SETGID --cap-add SETUID \
  --security-opt no-new-privileges --log-driver json-file --log-opt max-size=10m --log-opt max-file=3 \
  -e "POSTGRES_USER=$SUPER" -e POSTGRES_DB=postgres -e POSTGRES_PASSWORD_FILE=/run/secrets/pg-super.pw \
  -e "POSTGRES_INITDB_ARGS=--auth-host=scram-sha-256 --auth-local=trust" \
  -v "$VOL:/var/lib/postgresql/data" -v "$SECRETS/pg-super.pw:/run/secrets/pg-super.pw:ro" \
  "$PG_IMAGE" -c password_encryption=scram-sha-256 -c "max_connections=$MAXCONN" -c shared_buffers=64MB >/dev/null || die "cannot start $PG"
for n in $(seq 1 60); do
  [ "$(d exec "$PG" sh -c 'pg_isready -U "$POSTGRES_USER" -d postgres >/dev/null 2>&1 && echo ready' 2>/dev/null || true)" = ready ] && break
  sleep 2
done
[ "$(q postgres "select 1" 2>/dev/null || true)" = 1 ] || die "$PG did not become ready in 2 minutes"
[ "$(q postgres "show max_connections")" = "$MAXCONN" ] || die "$PG max_connections is not $MAXCONN"

# 3. roles and database (verifiers only; passwords stay in shell variables, the env file and one 0600 file)
APP_PW="$(openssl rand -hex 24)"; KJ_PW="$(openssl rand -hex 24)"
APP_V="$(printf '%s' "$APP_PW" | scram_verifier)"; KJ_V="$(printf '%s' "$KJ_PW" | scram_verifier)"
q postgres "create role $APP login nosuperuser nocreatedb nocreaterole noreplication connection limit $APP_LIMIT password '$APP_V'" >/dev/null 2>&1 || die "cannot create $APP"
q postgres "create database $DB owner $APP" >/dev/null 2>&1 || die "cannot create $DB"
q postgres "revoke connect on database $DB from public" >/dev/null 2>&1 || die "cannot revoke public connect"
q postgres "create role $KJ login nosuperuser nocreatedb nocreaterole noreplication connection limit $KJ_LIMIT in role $APP password '$KJ_V'" >/dev/null 2>&1 || die "cannot create $KJ"
unset APP_V KJ_V
printf '%s' "$KJ_PW" > "$SECRETS/key-job.pw"; chmod 600 "$SECRETS/key-job.pw"; unset KJ_PW   # for the later key-job production target
[ "$(printf 'select current_user\n' | PGPASSWORD="$APP_PW" d exec -i -e PGPASSWORD "$PG" psql -h 127.0.0.1 -U "$APP" -q -X -At -d "$DB" 2>/dev/null)" = "$APP" ] || die "$APP cannot log in over TCP"
say "database: $PG up (max_connections $MAXCONN, 384m); $DB owned by $APP (limit $APP_LIMIT); $KJ (limit $KJ_LIMIT) created; app role logs in over TCP"

# 4. configuration
record "dir $CONF_DIR"; install -d -m 700 "$CONF_DIR"; printf "%s\n" "$RUNID" > "$CONF_DIR/.production-stack-run"
record "dir /var/lib/sophomores-deploy/production"; install -d -m 700 /var/lib/sophomores-deploy/production; printf "%s\n" "$RUNID" > /var/lib/sophomores-deploy/production/.production-stack-run
record "dir /var/log/sophomores-deploy/production"; install -d -m 700 /var/log/sophomores-deploy/production; printf "%s\n" "$RUNID" > /var/log/sophomores-deploy/production/.production-stack-run
install -d -m 750 -o 1000 -g 1000 "$CONF_DIR/media"
cat > "$CONF_DIR/deploy.conf" <<EOF
APP_NAME=$APP_CONTAINER
APP_NETWORK=sophomores-production
APP_ALIAS=$APP_CONTAINER
ENV_FILE=$CONF_DIR/app.env
RUN_ARGS_FILE=$CONF_DIR/run.args
BOOTSTRAP=1
INGRESS_HEALTH_URL=https://sophomores.co/api/health
IMAGE_REPO=ghcr.io/xnxchoi/sophomores
MIGRATE_IMAGE_REPO=ghcr.io/xnxchoi/sophomores-key-grant
MIGRATE_NETWORK=sophomores-production-db
BACKUP_UNIT=production-db-backup.service
BACKUP_DIR=/var/backups/sophomores-preview
BACKUP_GLOB=sophomores_production-*.dump
EOF
cat > "$CONF_DIR/run.args" <<EOF
--network=sophomores-production-db
--network=sophomores-production-egress
--read-only
--cap-drop=ALL
--security-opt=no-new-privileges
--memory=1g
--cpus=1
--pids-limit=160
--tmpfs=/tmp:rw,nosuid,nodev,size=64m
--tmpfs=/app/.next/cache:rw,nosuid,nodev,size=256m,uid=1000,gid=1000
--volume=$CONF_DIR/media:/app/media
EOF
chmod 600 "$CONF_DIR/deploy.conf" "$CONF_DIR/run.args"
# app.env: the allowlisted preview keys (file to file), then production's own values. Names only are reported.
APP_PW="$APP_PW" python3 - "$PREVIEW_ENV" "$CONF_DIR/app.env" "$COPY_KEYS" "$REQUIRED_KEYS" "$APP" "$PG" "$DB" "$OWNER_ENV" <<'PY' || die "could not assemble app.env"
import os, re, secrets, sys
src, dst, copy, required, app, pg, db, owner = sys.argv[1:]
copy, required = copy.split(), required.split()
pairs, seen = {}, {}
text = open(src, encoding="utf-8").read()
for n, line in enumerate(text.split("\n"), 1):
    if line == "" or line.startswith("#"): continue
    m = re.match(r"^([A-Za-z_][A-Za-z0-9_]*)=(.*)$", line)
    # docker --env-file reads exactly KEY=value lines (no quote processing, no continuation); anything else cannot
    # be what the preview container actually reads, so it is refused rather than guessed at.
    if not m: sys.exit("source line %d is not KEY=value (continuation, export, or stray text)" % n)
    seen[m.group(1)] = seen.get(m.group(1), 0) + 1
    pairs[m.group(1)] = m.group(2)
dups = sorted(k for k in copy if seen.get(k, 0) > 1)
if dups: sys.exit("duplicate keys in the source: " + ", ".join(dups))
out = {k: pairs[k] for k in copy if k in pairs and pairs[k] != ""}
for k in required:
    if k not in out: sys.exit("missing required key " + k)
bound = sorted(k for k, v in out.items() if "preview.sophomores.co" in v or "shop.preview." in v)
if bound: sys.exit("copied values are bound to the preview host: " + ", ".join(bound))
if out.get("TOSS_PAYMENT_MODE") != "test": sys.exit("not test mode")
origin = "https://sophomores.co"
out.update({
    "NEXT_PUBLIC_SERVER_URL": origin, "BETTER_AUTH_URL": origin, "NEXT_PUBLIC_BETTER_AUTH_URL": origin,
    "MEMBER_AUTH_ORIGIN": origin, "TOSS_ORIGIN": origin, "SHOP_HOST": "shop.sophomores.co",
    "PREVIEW_AUTH_MODE": "public", "KEY_GRANT_POLYGON_LIVE": "0",
    # Without it member sign-in answers 503 (production 5-6 Dec). "disabled" is the documented interim value
    # (deployment/PHONE-VERIFICATION.md); set here, never copied from preview.
    "PHONE_VERIFICATION_MODE": "disabled",
    "TRUSTED_PROXY_LISTENER_ORIGIN": "https://0.0.0.0:3000",   # pinned: the value preview uses, nginx-agnostic
    "DATABASE_URI": "postgresql://%s:%s@%s:5432/%s" % (app, os.environ["APP_PW"], pg, db),
    "PAYLOAD_SECRET": secrets.token_hex(32), "BETTER_AUTH_SECRET": secrets.token_hex(32),
})
om = re.match(r"^(PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL)=(.+)\n?$", open(owner, encoding="utf-8").read())
if not om: sys.exit("owner file is not the one expected line")
out[om.group(1)] = om.group(2).strip().lower()
for k, v in out.items():
    if "\n" in v or "\r" in v: sys.exit("a value spans lines: " + k)
fd = os.open(dst, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
with os.fdopen(fd, "wb") as f: f.write(("\n".join("%s=%s" % (k, out[k]) for k in sorted(out)) + "\n").encode())
print("copied %d keys; production values set; not copied: %s" % (len([k for k in copy if k in out]), ", ".join(k for k in copy if k not in out) or "none"))
PY
unset APP_PW
[ "$(stat -c '%U %a' "$CONF_DIR/app.env")" = "root 600" ] || die "app.env is not root 0600"
# Only the pinned PHONE_VERIFICATION_MODE=disabled line (set above) may carry a PHONE_VERIFICATION_ name.
grep -E '^(PREVIEW_AUTH_CONFIG|PREVIEW_RUNTIME|PORTONE_|PHONE_VERIFICATION_)' "$CONF_DIR/app.env" | grep -vxF 'PHONE_VERIFICATION_MODE=disabled' | grep -q . && die "a preview-only key reached production's app.env" || true
[ "$(grep -c '^PHONE_VERIFICATION_MODE=' "$CONF_DIR/app.env")" = 1 ] && grep -qxF 'PHONE_VERIFICATION_MODE=disabled' "$CONF_DIR/app.env" || die "app.env lacks exactly PHONE_VERIFICATION_MODE=disabled"
say "config: deploy.conf (BOOTSTRAP=1), run.args, app.env (root 0600; PREVIEW_AUTH_MODE=public, KEY_GRANT_POLYGON_LIVE=0, Toss test keys), media/"

# 5. backups: scripts (with .bak), units, timers
install -d -m 700 "$RUN/orig"
for pair in "$SRC/preview-db-backup.sh:$BACKUP_BIN:$SHA_BACKUP" "$SRC/preview-db-backup-alert.sh:$ALERT_BIN:$SHA_ALERT"; do
  IFS=: read -r s t newsha <<<"$pair"
  before="$(file_sha "$t")"
  cp -p -- "$t" "$RUN/orig/${t##*/}"; sync -- "$RUN/orig/${t##*/}"
  [ "$(file_sha "$RUN/orig/${t##*/}")" = "$before" ] || die "the copy of $t does not match it"
  record "script $t $before $newsha"
  install -m 0700 -o root -g root "$s" "$t.new.$$" && sync -- "$t.new.$$" && mv -T -- "$t.new.$$" "$t"
done
for u in $UNITS; do record "unit $u $(file_sha "$SRC/$u")"; install -m 0644 -o root -g root "$SRC/$u" "/etc/systemd/system/$u"; done
systemctl daemon-reload
for u in production-db-backup.timer production-db-restore-check.timer; do systemctl enable --now "$u" >/dev/null; done
[ "$(file_sha "$BACKUP_BIN")" = "$SHA_BACKUP" ] && [ "$(file_sha "$ALERT_BIN")" = "$SHA_ALERT" ] || die "an installed script is not the reviewed file"
[ "$(stat -c '%U %a' "$BACKUP_BIN")" = "root 700" ] && [ "$(stat -c '%U %a' "$ALERT_BIN")" = "root 700" ] || die "an installed script is not root 0700"
for u in $UNITS; do [ "$(systemctl show "$u" -p LoadState --value)" = loaded ] || die "$u did not load"; done
say "backups: script and alert installed (originals kept in the run folder), units loaded, timers enabled: next $(systemctl show production-db-backup.timer -p NextElapseUSecRealtime --value)"

rm -f -- "$RUN/PENDING"; sync -- "$RUN"; trap - ERR EXIT
say "PASS: production stack ready, no public change. Next: C (nginx), then the first production deploy (BOOTSTRAP=1)."
say "kept (root only): $SECRETS/pg-super.pw, $SECRETS/key-job.pw. Created list: $CREATED. Retention: this run folder holds no secrets."
