#!/usr/bin/env bash
# sophomores-deploy-swap <preview|production> <ghcr.io/...@sha256:...> [--lock-held]   (optional GHCR read token on stdin)
#   --lock-held: for an installer already holding the target lock (see below).
#   --lock-held --refresh-env: production Toss cutover; stage the exact running image under the new env.
# sophomores-deploy-recover <preview|production>                           (the same file, installed under both names)
#
# Installed on the VPS as /usr/local/sbin/sophomores-deploy-swap (root 0755), with /usr/local/sbin/sophomores-deploy-recover
# a symlink to it; run by the deploy user (swap) or an operator (recover) via sudo. Two targets (owner, 29 Nov): preview
# (preview.sophomores.co, internal) and production (sophomores.co, public). Each reads its own root-only
# /etc/sophomores/<target>/deploy.conf; nothing here is a default, so it refuses to run until the sealed launch spec has
# filled that file. The same image digest is promoted preview -> production. The swap runs no migrations: migrate the
# target's database first (deployment/VPS-OPS.md, "Deploy: migrate, then swap").
#
# Swap: start the new image next to the live container, check it (2xx from /api/health naming its release, then 200
# from /api/health/ready: the database answers and every migration the image ships is applied), move the
# app alias over, then PASS only when the name and alias read back on the new container alone and the public path
# (nginx) reaches the new release. Any failure or trappable interruption restores the previous container and alias.
#
# Durable state: before every step the swap writes /var/lib/sophomores-deploy/<target>/state.json (root 0600: step,
# previous and candidate container ids, alias, image, releases). An interruption no trap can catch (SIGKILL, a lost
# host) leaves it behind; `sophomores-deploy-recover <target>` then restores the previous container, or finishes a
# swap that had already passed, and is safe to run again. A new swap refuses while a state file is unresolved.
#
# Bootstrap: a target's first pipeline deploy has no pipeline-built live container. With BOOTSTRAP=1 in the conf the
# swap runs without one (an existing <name> container, if any, is kept stopped as <name>-previous); after a PASS the
# conf flips to BOOTSTRAP=0. Without BOOTSTRAP=1 a missing live container is refused.
#
# Output to the caller is step names and PASS/FAIL only. Command output, including container logs, stays on the VPS in
# /var/log/sophomores-deploy/<target>/.
set -Eeuo pipefail
umask 077

MODE=swap
[ "$(basename "$0")" = "sophomores-deploy-recover" ] && MODE=recover

TARGET="${1:-}"
case "$TARGET" in preview|production) ;; *) echo "deploy-swap: FAIL: target must be preview or production" >&2; exit 1 ;; esac
CONF="/etc/sophomores/$TARGET/deploy.conf"
LOG_DIR="/var/log/sophomores-deploy/$TARGET"
STATE_DIR="/var/lib/sophomores-deploy/$TARGET"
STATE="$STATE_DIR/state.json"
HEALTH_PATH=/api/health
READY_PATH=/api/health/ready
exec 3>&1
say() { echo "deploy-swap: $*" >&3; }
die() { say "FAIL: $*"; exit 1; }

[ "$(stat -c '%U %a' "$CONF" 2>/dev/null)" = "root 600" ] || die "config missing or unsafe (root 0600 required)"
# shellcheck disable=SC1090
. "$CONF"
for key in APP_NAME APP_NETWORK APP_ALIAS ENV_FILE RUN_ARGS_FILE INGRESS_HEALTH_URL IMAGE_REPO; do
  [ -n "${!key:-}" ] || die "$key is not set in the config"
done
[ "$(stat -c '%U %a' "$ENV_FILE" 2>/dev/null)" = "root 600" ] || die "env file missing or not root 0600"
[ -f "$RUN_ARGS_FILE" ] || die "run args file missing"
# The only image this target runs: IMAGE_REPO (e.g. ghcr.io/xnxchoi/sophomores), a plain ghcr.io repository path.
[[ "$IMAGE_REPO" =~ ^ghcr\.io/[a-z0-9._-]+(/[a-z0-9._-]+)+$ ]] || die "IMAGE_REPO must be a ghcr.io repository path"
BOOTSTRAP="${BOOTSTRAP:-0}"

install -d -m 700 /var/log/sophomores-deploy "$LOG_DIR" /var/lib/sophomores-deploy "$STATE_DIR"
# --lock-held (swap only, third argument): sophomores-deploy-release already holds this target's lock for its whole
# migrate-then-swap run, so the swap does not take it again. The swap still checks that something holds the lock, so
# this mode cannot run against an idle target.
LOCK_HELD=0
REFRESH_ENV=0
ACCEPT_ENV=0
if { [ "$MODE" = swap ] && [ "${3:-}" = "--lock-held" ]; } ||
   { [ "$MODE" = recover ] && [ "${2:-}" = "--lock-held" ]; }; then
  LOCK_HELD=1
elif [ -n "${3:-}" ]; then
  die "unknown argument: $3"
fi
if [ "$MODE" = swap ]; then
  [ "$#" -le 4 ] || die "too many arguments"
  case "${4:-}" in
    "") ;;
    --refresh-env) [ "$TARGET:$LOCK_HELD:$BOOTSTRAP" = production:1:0 ] || die "env refresh requires locked production"; REFRESH_ENV=1 ;;
    *) die "unknown swap option" ;;
  esac
else
  [ "$#" -le 3 ] || die "too many arguments"
  [ -z "${2:-}" ] || [ "$LOCK_HELD" = 1 ] || die "unknown recovery option"
  case "${3:-}" in
    "") ;;
    --accept-env) [ "$TARGET:$LOCK_HELD" = production:1 ] || die "env acceptance requires locked production"; ACCEPT_ENV=1 ;;
    *) die "unknown recovery option" ;;
  esac
fi
if [ "$LOCK_HELD" = 1 ]; then
  # Ownership, not a probe: fd 9 must be this target's lock file, inherited from the release, and must hold the lock.
  # A lock attempt on a fresh descriptor proves nothing about who holds it, so none is made here.
  [ -e /proc/self/fd/9 ] && [ "$(readlink /proc/self/fd/9 2>/dev/null)" = "$STATE_DIR/lock" ] \
    || die "--lock-held: fd 9 is not $TARGET's lock; refusing"
  flock -n 9 || die "--lock-held: fd 9 does not hold $TARGET's lock; refusing"
else
  # One swap or recovery per target at a time.
  exec 9>"$STATE_DIR/lock"
  flock -n 9 || die "another deploy or recovery for $TARGET is running"
fi
if [ -e "$STATE_DIR/toss-cutover-pending" ]; then
  [ "$LOCK_HELD" = 1 ] && { [ "$MODE" = recover ] || [ "$REFRESH_ENV" = 1 ]; } ||
    die "use the Toss cutover installer to finish or undo the pending refresh"
else
  [ "$REFRESH_ENV:$ACCEPT_ENV" = 0:0 ] || die "no pending Toss cutover"
fi

LOG="$LOG_DIR/$(date -u +%Y%m%dT%H%M%SZ)-$MODE.log"
exec >>"$LOG" 2>&1

NEXT="$APP_NAME-next"
PREVIOUS="$APP_NAME-previous"
if [ "$REFRESH_ENV" = 1 ]; then PREVIOUS="$APP_NAME-toss-test"; fi
IMAGE=""
OLD_ID=""
CAND_ID=""
NEW_RELEASE=""
OLD_RELEASE=""
STEP="start"
# Every docker call is bounded; a hung daemon fails the step instead of holding the deploy open.
d() { timeout --kill-after=10 "${DOCKER_TIMEOUT:-120}" docker "$@"; }
exists() { d container inspect "$1" >/dev/null 2>&1; }
# Docker drops a container's log when the container is removed, so keep it first: one root-only file per removal under
# the target's app folder, kept 14 days. A failed archive is reported and the removal goes on: logs never block a deploy.
archive_logs() {
  local dir file
  dir="/var/log/sophomores-deploy/$TARGET/app"
  file="$dir/$(date -u +%Y%m%dT%H%M%SZ)-$2-${1:0:12}.log"
  # Always returns 0: under set -e and the rollback trap an archive failure must never fail or roll back a swap. docker logs
  # gets its own 15 s cap and only the last 20 MB is kept, so a slow or huge log cannot delay recovery or fill the disk.
  # pipefail (set above) makes a timed-out docker logs fail the subshell, so its partial file is removed.
  if ! (umask 077 && install -d -m 700 "$dir" \
        && timeout --kill-after=5 15 docker logs "$1" 2>&1 | tail -c 20971520 > "$file"); then
    rm -f "$file" 2>/dev/null || true
    say "WARNING: could not archive $2 logs before removal; removal goes on"
    return 0
  fi
  find "$dir" -type f -name '*.log' -mtime +14 -delete 2>/dev/null || true
  say "archived $2 logs to $dir (14 days)"
  return 0
}
aliases_of() { d container inspect -f "{{with index .NetworkSettings.Networks \"$APP_NETWORK\"}}{{.Aliases}}{{end}}" "$1"; }
on_network() { [ -n "$(d container inspect -f "{{with index .NetworkSettings.Networks \"$APP_NETWORK\"}}x{{end}}" "$1" 2>/dev/null)" ]; }

# --- state file ----------------------------------------------------------------------------------------------------
# One "key": "value" pair per line. Every value is checked against a plain charset first, so the file never needs
# escaping and reads back with sed alone (no jq or python on the host).
STATE_KEYS="step image previous candidate new_release previous_release name network alias bootstrap"
state_value() {
  case "$1" in
    step) echo "$STEP" ;; image) echo "$IMAGE" ;; previous) echo "$OLD_ID" ;; candidate) echo "$CAND_ID" ;;
    new_release) echo "$NEW_RELEASE" ;; previous_release) echo "$OLD_RELEASE" ;; name) echo "$APP_NAME" ;;
    network) echo "$APP_NETWORK" ;; alias) echo "$APP_ALIAS" ;; bootstrap) echo "$BOOTSTRAP" ;;
  esac
}
write_state() {
  local tmp="$STATE.tmp" key value sep="" body="{"
  for key in $STATE_KEYS; do
    value="$(state_value "$key")"
    [[ "$value" =~ ^[A-Za-z0-9\ ._:/@()-]*$ ]] || { echo "state value for $key has unexpected characters"; return 1; }
    body+="$sep"$'\n'"  \"$key\": \"$value\""; sep=","
  done
  body+=$'\n'"}"
  printf '%s\n' "$body" > "$tmp"
  chmod 600 "$tmp"
  sync "$tmp"
  mv -f "$tmp" "$STATE"
  sync "$STATE_DIR"
}
read_key() { sed -n "s/^  \"$1\": \"\(.*\)\",\{0,1\}$/\1/p" "$STATE"; }
clear_state() { rm -f "$STATE"; sync "$STATE_DIR"; }
step() { STEP="$1"; write_state; echo "== $1"; say "$1"; }

# --- checks --------------------------------------------------------------------------------------------------------
# Read back what the swap set: the live name and the app alias on the network both belong to exactly this container.
serving() {
  local id="$1" name aliases holders
  id="$(d container inspect -f '{{.Id}}' "$id")" || return 1
  name="$(d container inspect -f '{{.Name}}' "$id" | sed 's#^/##')" || return 1
  [ "$name" = "$APP_NAME" ] || return 1
  aliases="$(aliases_of "$id")" || return 1
  [[ " ${aliases//[\[\]]/ } " == *" $APP_ALIAS "* ]] || return 1
  # No other container on the network answers to the alias. A failed inventory read is a FAIL, never "no other holder".
  holders="$(d network inspect -f '{{range $cid, $c := .Containers}}{{$cid}} {{end}}' "$APP_NETWORK")" || return 1
  [[ " $holders " == *" $id "* ]] || return 1
  local other other_aliases
  for other in $holders; do
    [ "$other" = "$id" ] && continue
    other_aliases="$(aliases_of "$other")" || return 1
    [[ " ${other_aliases//[\[\]]/ } " == *" $APP_ALIAS "* ]] && return 1
  done
  return 0
}

# The public path: nginx on this host, through to the app, must answer 2xx and name the expected release
# (INGRESS_HEALTH_URL, e.g. the target's https://<host>/api/health; INGRESS_CURL_OPTS may pin it to this host).
through_ingress() {
  local release="$1" tries=15 body code
  while [ "$tries" -gt 0 ]; do
    body="$(timeout 15 curl -s --max-time 10 -w '\n%{http_code}' ${INGRESS_CURL_OPTS:-} "$INGRESS_HEALTH_URL" || true)"
    code="${body##*$'\n'}"
    [[ "$code" =~ ^2[0-9][0-9]$ ]] && [[ "${body%$'\n'*}" == *"\"release\":\"$release\""* ]] && return 0
    tries=$((tries - 1)); sleep 2
  done
  return 1
}

# 2xx from the container itself, and its /api/health names the release this container should run.
healthy() {
  local id="$1" release="$2" tries=30
  [ -n "$release" ] || return 1
  while [ "$tries" -gt 0 ]; do
    if timeout 15 docker exec -e EXPECT="$release" "$id" node -e \
      "fetch('http://127.0.0.1:3000$HEALTH_PATH').then(async r=>{const b=await r.json().catch(()=>null);process.exit(r.status>=200&&r.status<300&&b&&b.release===process.env.EXPECT?0:1)},()=>process.exit(1))"; then
      return 0
    fi
    tries=$((tries - 1)); sleep 2
  done
  return 1
}

# Readiness, the candidate only: 200 from /api/health/ready with ok, naming the release this container should run.
# The route answers only {ok, release}; why it is not ready is in the candidate's own log (docker logs), which the
# swap log keeps. The previous container is restored on liveness alone, as before.
ready() {
  local id="$1" release="$2" tries=15
  [ -n "$release" ] || return 1
  while [ "$tries" -gt 0 ]; do
    if timeout 15 docker exec -e EXPECT="$release" "$id" node -e \
      "fetch('http://127.0.0.1:3000$READY_PATH').then(async r=>{const b=await r.json().catch(()=>null);if(r.status!==200)console.log(JSON.stringify(b));process.exit(r.status===200&&b&&b.ok===true&&b.release===process.env.EXPECT?0:1)},()=>process.exit(1))"; then
      return 0
    fi
    tries=$((tries - 1)); sleep 2
  done
  return 1
}

# One probe of a container's route, through the hard-kill wrapper d() and a per-call budget. Prints "STATUS ok|- rel|-":
# the HTTP status, whether the body says ok, and whether its release is the expected one; "skipped" when the budget is
# too small to probe. The budget (seconds, $4) is what remains of the caller's deadline. The docker exec limit is the
# budget less 10 s, so d()'s kill-after grace ends the call within the budget; the in-container fetch aborts before that.
probe_route() { # $1 container, $2 route, $3 expected release, $4 remaining budget in seconds
  local out limit=$(( $4 - 10 ))
  if [ "$limit" -lt 5 ]; then printf '%s\n' "skipped - -"; return 0; fi
  out="$(DOCKER_TIMEOUT="$limit" d exec -e EXPECT="$3" -e PROBE_MS="$(( (limit - 2) * 1000 ))" "$1" node -e \
    "const ms=Number(process.env.PROBE_MS);fetch('http://127.0.0.1:3000$2',{signal:AbortSignal.timeout(ms)}).then(async r=>{const b=await r.json().catch(()=>null);console.log(r.status+' '+(b&&b.ok===true?'ok':'-')+' '+(b&&b.release===process.env.EXPECT?'rel':'-'));process.exit(0)},()=>{console.log('unreachable - -');process.exit(0)})" 2>/dev/null)" || out="unreachable - -"
  printf '%s\n' "$out"
}

# Rollback target, checked before the candidate's final readiness check: the previous container must still be ready for
# its own release. A previous release without the readiness route (404) falls back to one liveness probe, inside a 30 s
# deadline; the fallback is logged by the caller. Prints ready | liveness-only | none | not-ready.
previous_readiness() {
  local id="$1" release="$2" deadline=$((SECONDS + 30)) status ok rel
  [ -n "$id" ] || { echo none; return 0; }
  read -r status ok rel <<<"$(probe_route "$id" "$READY_PATH" "$release" "$((deadline - SECONDS))")"
  if [ "$status" = 200 ] && [ "$ok" = ok ] && [ "$rel" = rel ]; then echo ready; return 0; fi
  if [ "$status" = 404 ]; then
    read -r status ok rel <<<"$(probe_route "$id" "$HEALTH_PATH" "$release" "$((deadline - SECONDS))")"
    if [ "$status" -ge 200 ] 2>/dev/null && [ "$status" -lt 300 ] && [ "$rel" = rel ]; then echo liveness-only; else echo not-ready; fi
    return 0
  fi
  echo not-ready
}

# Only after a PASS on a bootstrap run: the conf stops allowing a deploy without a live container.
end_bootstrap() {
  [ "$BOOTSTRAP" = 1 ] || return 0
  local tmp="$CONF.tmp"
  sed 's/^BOOTSTRAP=1[[:space:]]*$/BOOTSTRAP=0/' "$CONF" > "$tmp"
  chown root:root "$tmp"; chmod 600 "$tmp"
  mv -f "$tmp" "$CONF"
  if grep -Eq '^[[:space:]]*BOOTSTRAP=' "$CONF" && ! grep -Eq '^BOOTSTRAP=0$' "$CONF"; then
    BOOT_NOTE="; WARNING: BOOTSTRAP is still on in $CONF, set it to BOOTSTRAP=0 by hand"
  fi
  echo "conf: BOOTSTRAP flipped${BOOT_NOTE:-}"
}
BOOT_NOTE=""

# --- restore -------------------------------------------------------------------------------------------------------
# Idempotent: remove the candidate, give the previous container its name and alias back, start it, and confirm it
# serves. Every action checks the current state first, so it is safe at any point, twice, and from recovery after a
# SIGKILL. Returns 0 only when the previous container is confirmed serving (or, on a bootstrap run with no previous
# container, once the candidate is gone).
restore_previous() {
  set +e
  trap - ERR INT TERM HUP
  echo "== restore (from: $STEP)"
  if [ -n "$CAND_ID" ] && exists "$CAND_ID"; then
    # Its last log lines stay in this root-only swap log (why it was not healthy or not ready), then it goes.
    echo "-- candidate log (last 80 lines)"; d logs --tail 80 "$CAND_ID" 2>&1 | cut -c1-500; echo "-- end candidate log"
    archive_logs "$CAND_ID" rollback-candidate || say "WARNING: rollback-candidate archive failed; removal goes on"
    d rm -f "$CAND_ID" >/dev/null || return 1
  fi
  # Killed between create and the id being recorded: the candidate is still under its -next name.
  if exists "$NEXT" && [ "$(d container inspect -f '{{.Id}}' "$NEXT")" != "$OLD_ID" ] \
    && [ "$(d container inspect -f '{{index .Config.Labels "co.sophomores.image"}}' "$NEXT")" = "$IMAGE" ]; then
    archive_logs "$NEXT" next || say "WARNING: next archive failed; removal goes on"
    d rm -f "$NEXT" >/dev/null || return 1
  fi
  if [ -z "$OLD_ID" ]; then
    echo "no previous container (bootstrap); candidate removed"
    return 0
  fi
  exists "$OLD_ID" || { echo "previous container $OLD_ID is gone"; return 1; }
  local name aliases
  name="$(d container inspect -f '{{.Name}}' "$OLD_ID" | sed 's#^/##')" || return 1
  if [ "$name" != "$APP_NAME" ]; then
    if exists "$APP_NAME" && [ "$(d container inspect -f '{{.Id}}' "$APP_NAME")" != "$OLD_ID" ]; then
      echo "$APP_NAME is held by another container"; return 1
    fi
    d rename "$OLD_ID" "$APP_NAME" || return 1
  fi
  aliases="$(aliases_of "$OLD_ID")" || return 1
  if [[ " ${aliases//[\[\]]/ } " != *" $APP_ALIAS "* ]]; then
    on_network "$OLD_ID" && d network disconnect "$APP_NETWORK" "$OLD_ID" >/dev/null 2>&1
    d network connect --alias "$APP_ALIAS" "$APP_NETWORK" "$OLD_ID" || return 1
  fi
  d start "$OLD_ID" >/dev/null || return 1
  if [ -n "$OLD_RELEASE" ]; then
    healthy "$OLD_ID" "$OLD_RELEASE" && serving "$OLD_ID" && through_ingress "$OLD_RELEASE"
  else
    # A pre-pipeline container (bootstrap) has no release label to check; confirm it runs and holds name and alias.
    sleep 5
    [ "$(d container inspect -f '{{.State.Running}}' "$OLD_ID")" = true ] && serving "$OLD_ID"
  fi
}

# The swap's own failure path. The state file is cleared only once the previous container is confirmed serving.
restore() {
  local failed="$STEP"
  if restore_previous; then
    clear_state
    say "FAIL at '$failed': rolled back; the previous container serves again"
  else
    STEP="restore unconfirmed (after: $failed)"; write_state
    say "FAIL at '$failed': rolled back, but the previous container is not confirmed serving; run sophomores-deploy-recover $TARGET and check the VPS now"
  fi
  exit 1
}

# --- recover -------------------------------------------------------------------------------------------------------
if [ "$MODE" = recover ]; then
  echo "recover $TARGET"
  if [ ! -e "$STATE" ]; then
    [ "$ACCEPT_ENV" = 0 ] || die "no env refresh to accept"
    say "PASS ($TARGET): no unresolved deploy; nothing to recover"
    exit 0
  fi
  STEP="$(read_key step)"; IMAGE="$(read_key image)"; OLD_ID="$(read_key previous)"; CAND_ID="$(read_key candidate)"
  NEW_RELEASE="$(read_key new_release)"; OLD_RELEASE="$(read_key previous_release)"
  [ -n "$STEP" ] || die "state file unreadable; inspect $STATE by hand"
  # The state must describe this conf; a mismatch is for a person to look at.
  [ "$(read_key name)" = "$APP_NAME" ] && [ "$(read_key network)" = "$APP_NETWORK" ] && [ "$(read_key alias)" = "$APP_ALIAS" ] \
    || die "state file was written for a different conf; inspect $STATE by hand"
  echo "state: step '$STEP' previous '${OLD_ID:-none}' candidate '${CAND_ID:-none}'"
  if [ "$ACCEPT_ENV" = 1 ]; then
    [ "$STEP" = "env pending" ] && [ -n "$CAND_ID" ] && [ "$NEW_RELEASE" = "$OLD_RELEASE" ] &&
      serving "$CAND_ID" && ready "$CAND_ID" "$NEW_RELEASE" && through_ingress "$NEW_RELEASE" ||
      die "env refresh is not ready for acceptance"
    # The installer clears its pending marker after this durable decision.
    STEP="env accepted"; write_state
    say "PASS ($TARGET): env refresh accepted"
    exit 0
  fi
  if [ "$STEP" = "done" ] || [ "$STEP" = "env accepted" ]; then
    # Every check had passed; only the bookkeeping after it was cut short.
    BOOTSTRAP="$(read_key bootstrap)"
    end_bootstrap
    clear_state
    say "PASS ($TARGET): the swap had already passed; finished${BOOT_NOTE}"
    exit 0
  fi
  if restore_previous; then
    clear_state
    if [ -n "$OLD_ID" ]; then say "PASS ($TARGET): recovered from '$STEP'; the previous container serves again"
    else say "PASS ($TARGET): recovered from '$STEP'; candidate removed; nothing pipeline-built was live before"; fi
    exit 0
  fi
  say "FAIL ($TARGET): could not confirm the previous container serving after '$STEP'; the state file is kept; check the VPS now"
  exit 1
fi

# --- swap ----------------------------------------------------------------------------------------------------------
IMAGE="${2:-}"
# Exactly this target's repository at a digest: the swap reads this target's env file, so no other image may run with it.
[[ "$IMAGE" =~ ^(.+)@sha256:[0-9a-f]{64}$ ]] && [ "${BASH_REMATCH[1]}" = "$IMAGE_REPO" ] \
  || die "image must be $IMAGE_REPO@sha256:<64 hex>"
echo "target $TARGET image $IMAGE bootstrap $BOOTSTRAP"

# Before the candidate exists, a failure leaves the live container untouched.
trap 'say "FAIL at $STEP; live container untouched"' ERR

say "preflight"
[ -e "$STATE" ] && die "an earlier deploy is unresolved ($STATE); run sophomores-deploy-recover $TARGET first"
exists "$NEXT" && die "$NEXT already exists; inspect it on the VPS before deploying again"
if exists "$APP_NAME"; then
  OLD_ID="$(d container inspect -f '{{.Id}}' "$APP_NAME")"
elif [ "$BOOTSTRAP" != 1 ]; then
  die "live container $APP_NAME not found; set BOOTSTRAP=1 in the conf for this target's first pipeline deploy"
fi

if [ "$REFRESH_ENV" = 1 ]; then
  refresh_image_id="$(d image inspect -f '{{.Id}}' "$IMAGE")" || die "local refresh image unavailable"
  [ -n "$OLD_ID" ] &&
    [[ "$refresh_image_id" =~ ^sha256:[a-f0-9]{64}$ ]] &&
    [ "$(d container inspect -f '{{.Image}}' "$OLD_ID")" = "$refresh_image_id" ] &&
    [ "$(d container inspect -f '{{index .Config.Labels "co.sophomores.image"}}' "$OLD_ID")" = "$IMAGE" ] ||
    die "env refresh must use the exact running image digest"
  ! exists "$PREVIOUS" || die "the retained Toss TEST container already exists"
else
  say "pull"
  IFS= read -r -t 10 registry_read || registry_read=""
  export DOCKER_CONFIG; DOCKER_CONFIG="$(mktemp -d)"
  trap 'rm -rf "$DOCKER_CONFIG"' EXIT
  # An explicit empty GHCR auth entry disables host credential-helper discovery.
  printf '%s\n' '{"auths":{"ghcr.io":{}}}' > "$DOCKER_CONFIG/config.json"
  if [ -n "${registry_read:-}" ]; then
    printf '%s' "$registry_read" | d login ghcr.io -u token --password-stdin
  fi
  unset registry_read
  DOCKER_TIMEOUT=600 d pull --quiet "$IMAGE" || die "pull failed"
fi

# One extra docker-run argument per line (mounts, limits, user, security options), exactly as the sealed spec gives them.
mapfile -t EXTRA < <(grep -vE '^\s*(#|$)' "$RUN_ARGS_FILE")
if [ "$REFRESH_ENV" = 1 ]; then
  EXTRA+=(--mount "type=bind,src=$STATE_DIR/toss-cutover-gate,dst=/run/sophomores-toss-cutover,readonly")
fi

# The release each container must report: the image label set at build (RELEASE_ID).
NEW_RELEASE="$(d image inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$IMAGE")"
[[ "$NEW_RELEASE" =~ ^[0-9a-f]{40}$ ]] || die "image has no release label"
if [ -n "$OLD_ID" ]; then
  OLD_RELEASE="$(d container inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$OLD_ID")" || OLD_RELEASE=""
  [[ "$OLD_RELEASE" =~ ^[0-9a-f]{40}$ ]] || OLD_RELEASE=""
  # Outside bootstrap the live container must be a pipeline build, or rollback could not be confirmed.
  [ -n "$OLD_RELEASE" ] || [ "$BOOTSTRAP" = 1 ] || die "$APP_NAME has no release label; set BOOTSTRAP=1 for this cutover"
fi
# Normal releases use distinct release labels. Env refresh instead verifies the exact image and container identity.
if [ "$REFRESH_ENV" = 0 ]; then
  [ "$NEW_RELEASE" != "$OLD_RELEASE" ] || die "$APP_NAME already runs release $NEW_RELEASE"
fi

# From here on, any failure or trappable interruption restores the previous container and alias; a SIGKILL leaves the
# state file for sophomores-deploy-recover.
trap restore ERR INT TERM HUP

step "start candidate"
CAND_ID="$(d create --name "$NEXT" --network "$APP_NETWORK" --env-file "$ENV_FILE" --restart unless-stopped \
  --label "co.sophomores.image=$IMAGE" "${EXTRA[@]}" "$IMAGE")"
write_state
d start "$CAND_ID"

step "check candidate"
healthy "$CAND_ID" "$NEW_RELEASE" || { STEP="check candidate (not 2xx with the new release)"; restore; }
if [ "$REFRESH_ENV" = 1 ]; then
  grep '^TOSS_LIVE_CUTOVER_MEMBER_IDS=' "$ENV_FILE" | DOCKER_TIMEOUT=15 d exec -i "$CAND_ID" node -e "
    const expected='TOSS_LIVE_CUTOVER_MEMBER_IDS='+process.env.TOSS_LIVE_CUTOVER_MEMBER_IDS;
    if(require('node:fs').readFileSync(0,'utf8').trimEnd()!==expected) process.exit(1);
    fetch('http://127.0.0.1:3000$HEALTH_PATH').then(async r => {
      process.exit(r.ok && (await r.json()).cutoverRestricted === true ? 0 : 1)
    }, () => process.exit(1))
  " || { STEP="check candidate (restricted checkout not confirmed)"; restore; }
fi
step "check rollback target"
rollback="$(previous_readiness "$OLD_ID" "$OLD_RELEASE")"
case "$rollback" in
  ready|none) say "rollback target: $rollback" ;;
  liveness-only) say "rollback target: liveness-only (release $OLD_RELEASE has no $READY_PATH, 404); fallback logged" ;;
  not-ready) say "WARNING: rollback target is not ready for $OLD_RELEASE (see its log); switching anyway, the candidate already passed its own checks" ;;
esac

ready "$CAND_ID" "$NEW_RELEASE" || { STEP="check candidate (not ready: database unreachable or migrations differ; see the log)"; restore; }
# Member sign-in depends on app.env values the readiness route does not read: production answered 503 to every member from
# go-live (5 Dec) until PHONE_VERIFICATION_MODE was added, and every /sign-in load still got a 503 from
# DELETE /api/member/identify with phone verification disabled (6 Dec). Two signed-out calls, asked the way the ingress and
# the browser ask them: over loopback, with the canonical Host, X-Forwarded-Host and X-Forwarded-Proto https, which the
# app's origin check needs (src/lib/phone-verification/server/local-request.ts), and for the DELETE the page's own Origin:
#   GET /api/member/status must answer 200;
#   DELETE /api/member/identify must not answer 5xx (signed out, a 4xx refusal is the expected answer).
# Only where the target is public (PREVIEW_AUTH_MODE=public): behind the preview gate a signed-out call is refused by
# design. A release without a route (404) is logged and not checked.
member_probe() { # $1 container, $2 canonical host, $3 method, $4 path -> the status, or "unreachable"
  local out
  out="$(DOCKER_TIMEOUT=40 d exec -e PROBE_HOST="$2" -e PROBE_METHOD="$3" -e PROBE_PATH="$4" "$1" node -e "const h=require('node:http');let done=false;const say=v=>{if(!done){done=true;console.log(v)}};const host=process.env.PROBE_HOST,method=process.env.PROBE_METHOD;const headers={host,'x-forwarded-host':host,'x-forwarded-proto':'https'};if(method!=='GET'){headers.origin='https://'+host;headers['content-length']='0'}const r=h.request({host:'127.0.0.1',port:3000,method,path:process.env.PROBE_PATH,headers,timeout:25000},s=>{say(String(s.statusCode));s.resume()});r.on('timeout',()=>{say('unreachable');r.destroy()});r.on('error',()=>say('unreachable'));r.end()" 2>/dev/null)" || out=unreachable
  out="${out%%$'\n'*}"; [[ "$out" =~ ^[0-9]{3}$ ]] || out=unreachable
  printf '%s\n' "$out"
}
if [ "$(sed -nE 's/^PREVIEW_AUTH_MODE=(.*)$/\1/p' "$ENV_FILE" | tail -1)" = public ]; then
  member_origin="$(sed -nE 's/^MEMBER_AUTH_ORIGIN=(.*)$/\1/p' "$ENV_FILE" | tail -1)"
  [[ "$member_origin" =~ ^https://([a-z0-9.-]+)$ ]] || { STEP="check candidate (MEMBER_AUTH_ORIGIN is not an https origin; the member routes can't be checked)"; restore; }
  member_host="${BASH_REMATCH[1]}"
  member_status="$(member_probe "$CAND_ID" "$member_host" GET /api/member/status)"
  case "$member_status" in
    200) say "member status: 200 as $member_host" ;;
    404) say "member status: /api/member/status absent in release $NEW_RELEASE (404); not checked" ;;
    *) STEP="check candidate (signed-out GET /api/member/status as $member_host answered $member_status, not 200; see the candidate's log)"; restore ;;
  esac
  member_identify="$(member_probe "$CAND_ID" "$member_host" DELETE /api/member/identify)"
  case "$member_identify" in
    404) say "member identify: /api/member/identify absent in release $NEW_RELEASE (404); not checked" ;;
    [1-4][0-9][0-9]) say "member identify: signed-out DELETE answered $member_identify as $member_host (not 5xx)" ;;
    *) STEP="check candidate (signed-out DELETE /api/member/identify as $member_host answered $member_identify, a server failure; see the candidate's log)"; restore ;;
  esac
else
  say "member routes: not checked (the target is behind the preview gate)"
fi

step "switch"
d network disconnect "$APP_NETWORK" "$CAND_ID"
d network connect --alias "$APP_ALIAS" "$APP_NETWORK" "$CAND_ID"
if [ -n "$OLD_ID" ]; then
  if on_network "$OLD_ID"; then d network disconnect "$APP_NETWORK" "$OLD_ID"; fi
  d stop "$OLD_ID"
  if exists "$PREVIOUS" && [ "$(d container inspect -f '{{.Id}}' "$PREVIOUS")" != "$OLD_ID" ]; then archive_logs "$PREVIOUS" previous || say "WARNING: previous archive failed; removal goes on"; d rm -f "$PREVIOUS"; fi
  d rename "$OLD_ID" "$PREVIOUS"
fi
d rename "$CAND_ID" "$APP_NAME"

step "check after switch"
healthy "$CAND_ID" "$NEW_RELEASE" || { STEP="check after switch (not 2xx with the new release)"; restore; }
serving "$CAND_ID" || { STEP="check after switch (name or alias not on the new container)"; restore; }
through_ingress "$NEW_RELEASE" || { STEP="check after switch (ingress not 2xx with the new release)"; restore; }

trap - ERR INT TERM HUP
if [ "$REFRESH_ENV" = 1 ]; then
  STEP="env pending"; write_state
  say "Production env refresh is serving; awaiting operator smoke result"
  exit 0
fi
STEP="done"; write_state
end_bootstrap
clear_state
say "PASS ($TARGET): $APP_NAME runs the new image${OLD_ID:+; $PREVIOUS is kept stopped for rollback}${BOOT_NOTE}"
