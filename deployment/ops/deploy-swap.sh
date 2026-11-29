#!/usr/bin/env bash
# sophomores-deploy-swap <preview|production> <ghcr.io/...@sha256:...>   (GHCR read token on stdin)
#
# Installed on the VPS as /usr/local/sbin/sophomores-deploy-swap (root 0755), run by the deploy user via sudo -n.
# Starts the new image next to the live container, checks GET /api/health for a 2xx, moves the app alias over, checks
# again, and restores the previous container and alias on ANY failure or interruption from then on.
# Two targets (owner, 29 Nov): preview (preview.sophomores.co, internal) and production (sophomores.co, public). Each
# reads its own root-only /etc/sophomores/<target>/deploy.conf; nothing here is a default, so it refuses to run until
# the sealed launch spec has filled that file. The same image digest is promoted preview -> production. No migrations.
# Output to the caller (GitHub Actions) is step names and pass/fail only. Command output, including container logs,
# stays on the VPS in /var/log/sophomores-deploy/. A SIGKILL cannot be trapped: the log names the step it reached.
set -Eeuo pipefail
umask 077

TARGET="${1:-}"
case "$TARGET" in preview|production) ;; *) echo "deploy-swap: FAIL: target must be preview or production" >&2; exit 1 ;; esac
CONF="/etc/sophomores/$TARGET/deploy.conf"
LOG_DIR="/var/log/sophomores-deploy/$TARGET"
HEALTH_PATH=/api/health
exec 3>&1
say() { echo "deploy-swap: $*" >&3; }
die() { say "FAIL: $*"; exit 1; }

[ "$(stat -c '%U %a' "$CONF" 2>/dev/null)" = "root 600" ] || die "config missing or unsafe (root 0600 required)"
# shellcheck disable=SC1090
. "$CONF"
for key in APP_NAME APP_NETWORK APP_ALIAS ENV_FILE RUN_ARGS_FILE INGRESS_HEALTH_URL; do
  [ -n "${!key:-}" ] || die "$key is not set in the config"
done
[ "$(stat -c '%U %a' "$ENV_FILE" 2>/dev/null)" = "root 600" ] || die "env file missing or not root 0600"
[ -f "$RUN_ARGS_FILE" ] || die "run args file missing"

IMAGE="${2:-}"
[[ "$IMAGE" =~ ^ghcr\.io/[a-z0-9._/-]+@sha256:[0-9a-f]{64}$ ]] || die "image must be a ghcr.io digest reference"

install -d -m 700 /var/log/sophomores-deploy "$LOG_DIR"
LOG="$LOG_DIR/$(date -u +%Y%m%dT%H%M%SZ).log"
exec >>"$LOG" 2>&1
echo "target $TARGET image $IMAGE"

NEXT="$APP_NAME-next"
PREVIOUS="$APP_NAME-previous"
OLD_ID=""
CAND_ID=""
STEP="start"
# Every docker call is bounded; a hung daemon fails the step instead of holding the deploy open.
d() { timeout --kill-after=10 "${DOCKER_TIMEOUT:-120}" docker "$@"; }
exists() { d container inspect "$1" >/dev/null 2>&1; }
step() { STEP="$1"; echo "== $1"; say "$1"; }

# Idempotent: remove the candidate, give the previous container its name and alias back, and start it.
# Each action checks the current state first, so it is safe at any point and safe to run twice.
restore() {
  set +e
  trap - ERR INT TERM HUP
  echo "== restore (failed at: $STEP)"
  [ -n "$CAND_ID" ] && d rm -f "$CAND_ID"
  if [ -n "$OLD_ID" ] && d container inspect "$OLD_ID" >/dev/null 2>&1; then
    name="$(d container inspect -f '{{.Name}}' "$OLD_ID" | sed 's#^/##')"
    [ "$name" != "$APP_NAME" ] && d rename "$OLD_ID" "$APP_NAME"
    aliases="$(d container inspect -f "{{with index .NetworkSettings.Networks \"$APP_NETWORK\"}}{{.Aliases}}{{end}}" "$OLD_ID")"
    if [[ " ${aliases//[\[\]]/ } " != *" $APP_ALIAS "* ]]; then
      d network disconnect "$APP_NETWORK" "$OLD_ID" >/dev/null 2>&1
      d network connect --alias "$APP_ALIAS" "$APP_NETWORK" "$OLD_ID"
    fi
    d start "$OLD_ID"
    if [ -n "${OLD_RELEASE:-}" ] && healthy "$OLD_ID" "$OLD_RELEASE" && serving "$OLD_ID" && through_ingress "$OLD_RELEASE"; then say "FAIL at '$STEP': rolled back; the previous container serves through the ingress again"
    else say "FAIL at '$STEP': rolled back, but the previous container is not confirmed serving; check the VPS now"; fi
  else
    say "FAIL at '$STEP': no previous container to restore; check the VPS log"
  fi
  exit 1
}

# Read back what the swap set: the live name and the app alias on the network both belong to exactly this container.
serving() {
  local id="$1" name aliases holders
  id="$(d container inspect -f '{{.Id}}' "$id")" || return 1
  name="$(d container inspect -f '{{.Name}}' "$id" | sed 's#^/##')"
  [ "$name" = "$APP_NAME" ] || return 1
  aliases="$(d container inspect -f "{{with index .NetworkSettings.Networks \"$APP_NETWORK\"}}{{.Aliases}}{{end}}" "$id")"
  [[ " ${aliases//[\[\]]/ } " == *" $APP_ALIAS "* ]] || return 1
  # No other container on the network answers to the alias.
  # A failed inventory read is a FAIL, never "no other holder".
  holders="$(d network inspect -f '{{range $cid, $c := .Containers}}{{$cid}} {{end}}' "$APP_NETWORK")" || return 1
  [[ " $holders " == *" $id "* ]] || return 1
  local other other_aliases
  for other in $holders; do
    [ "$other" = "$id" ] && continue
    other_aliases="$(d container inspect -f "{{with index .NetworkSettings.Networks \"$APP_NETWORK\"}}{{.Aliases}}{{end}}" "$other")" || return 1
    [[ " ${other_aliases//[\[\]]/ } " == *" $APP_ALIAS "* ]] && return 1
  done
  return 0
}

# The public path: nginx on this host, through to the app, must answer 2xx (INGRESS_HEALTH_URL, e.g. the target's
# https://<host>/api/health, resolved to this host by the conf's curl options if needed).
through_ingress() {
  local release="$1" tries=15 body code
  while [ "$tries" -gt 0 ]; do
    body="$(timeout 15 curl -s --max-time 10 -w '\n%{http_code}' ${INGRESS_CURL_OPTS:-} "$INGRESS_HEALTH_URL" || true)"
    code="${body##*$'\n'}"
    # The public path must reach the expected build, not just any 2xx.
    [[ "$code" =~ ^2[0-9][0-9]$ ]] && [[ "${body%$'\n'*}" == *"\"release\":\"$release\""* ]] && return 0
    tries=$((tries - 1)); sleep 2
  done
  return 1
}

# 2xx from the container itself, and its /api/health names the release this container should run.
healthy() {
  local id="$1" release="$2" tries=30
  while [ "$tries" -gt 0 ]; do
    if timeout 15 docker exec -e EXPECT="$release" "$id" node -e \
      "fetch('http://127.0.0.1:3000$HEALTH_PATH').then(async r=>{const b=await r.json().catch(()=>null);process.exit(r.status>=200&&r.status<300&&b&&b.release===process.env.EXPECT?0:1)},()=>process.exit(1))"; then
      return 0
    fi
    tries=$((tries - 1)); sleep 2
  done
  return 1
}

# Before the candidate exists, a failure leaves the live container untouched.
trap 'say "FAIL at $STEP; live container untouched"' ERR

step "preflight"
exists "$NEXT" && die "$NEXT already exists; inspect it on the VPS before deploying again"
exists "$APP_NAME" || die "live container $APP_NAME not found; the first cutover is manual"
OLD_ID="$(d container inspect -f '{{.Id}}' "$APP_NAME")"

step "pull"
IFS= read -r -t 10 registry_read || true
[ -n "${registry_read:-}" ] || die "no registry token on stdin"
export DOCKER_CONFIG; DOCKER_CONFIG="$(mktemp -d)"
trap 'rm -rf "$DOCKER_CONFIG"' EXIT
printf '%s' "$registry_read" | d login ghcr.io -u token --password-stdin
unset registry_read
DOCKER_TIMEOUT=600 d pull --quiet "$IMAGE" || die "pull failed"
d logout ghcr.io

# One extra docker-run argument per line (mounts, limits, user, security options), exactly as the sealed spec gives them.
mapfile -t EXTRA < <(grep -vE '^\s*(#|$)' "$RUN_ARGS_FILE")

# The release each container must report: the image label set at build (RELEASE_ID).
NEW_RELEASE="$(d image inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$IMAGE")"
[[ "$NEW_RELEASE" =~ ^[0-9a-f]{40}$ ]] || die "image has no release label"
OLD_RELEASE="$(d container inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$OLD_ID")" || OLD_RELEASE=""
# With the same release on both sides the checks could not tell the candidate from the old container.
[ "$NEW_RELEASE" != "$OLD_RELEASE" ] || die "$APP_NAME already runs release $NEW_RELEASE"

# From here on, any failure or interruption restores the previous container and alias.
trap restore ERR INT TERM HUP

step "start candidate"
CAND_ID="$(d create --name "$NEXT" --network "$APP_NETWORK" --env-file "$ENV_FILE" --restart unless-stopped \
  --label "co.sophomores.image=$IMAGE" "${EXTRA[@]}" "$IMAGE")"
d start "$CAND_ID"

step "check candidate"
healthy "$CAND_ID" "$NEW_RELEASE" || { STEP="check candidate (not 2xx with the new release)"; restore; }

step "switch"
d network disconnect "$APP_NETWORK" "$CAND_ID"
d network connect --alias "$APP_ALIAS" "$APP_NETWORK" "$CAND_ID"
d network disconnect "$APP_NETWORK" "$OLD_ID"
d stop "$OLD_ID"
if exists "$PREVIOUS"; then d rm -f "$PREVIOUS"; fi
d rename "$OLD_ID" "$PREVIOUS"
d rename "$CAND_ID" "$APP_NAME"

step "check after switch"
healthy "$CAND_ID" "$NEW_RELEASE" || { STEP="check after switch (not 2xx with the new release)"; restore; }
serving "$CAND_ID" || { STEP="check after switch (name or alias not on the new container)"; restore; }
through_ingress "$NEW_RELEASE" || { STEP="check after switch (ingress not 2xx with the new release)"; restore; }

trap - ERR INT TERM HUP
say "PASS ($TARGET): $APP_NAME runs the new image; $PREVIOUS is kept stopped for rollback"
