#!/usr/bin/env bash
# Attended key-only cutover. Never source app.env or pass key values in arguments.
set +x
set -Eeuo pipefail
umask 077
ulimit -c 0
SRC="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
CONF=/etc/sophomores/production/deploy.conf
ENV=/etc/sophomores/production/app.env
STATE=/var/lib/sophomores-deploy/production
PENDING="$STATE/toss-cutover-pending"
OPS=/var/lib/sophomores-ops/toss-live-cutover
APP=sophomores-production-app
SWAP=/usr/local/sbin/sophomores-deploy-swap
RECOVER=/usr/local/sbin/sophomores-deploy-recover
RELEASE=/usr/local/sbin/sophomores-deploy-release

say() { printf 'toss-cutover: %s\n' "$*"; }
die() { say "FAIL: $*"; exit 1; }
d() { timeout --kill-after=5 30 docker "$@"; }
root_file() { [ -f "$1" ] && [ ! -L "$1" ] && [ "$(stat -c '%u %a' "$1")" = "0 $2" ]; }
state_step() { sed -n 's/^  "step": "\([^"]*\)",\{0,1\}$/\1/p' "$STATE/state.json"; }
install_env() (
  set -e
  # A fixed, lock-owned staging path also lets --undo remove it after a killed process.
  tmp="$ENV.toss-cutover.tmp"
  rm -f -- "$tmp" || exit 1
  (set -o noclobber; : > "$tmp") || exit 1
  trap 'rm -f -- "$tmp"' EXIT
  install -m 600 -o root -g root -- "$1" "$tmp" || exit 1
  sync "$tmp" || exit 1
  mv -fT -- "$tmp" "$ENV" || exit 1
  sync "${ENV%/*}"
)

running_keys_match() {
  grep -E '^TOSS_(PAYMENT_MODE|CLIENT_KEY|SECRET_KEY)=' "$ENV" | d exec -i "$APP" node -e '
    const env = require("node:fs").readFileSync(0, "utf8").split("\n");
    const names = ["TOSS_PAYMENT_MODE","TOSS_CLIENT_KEY","TOSS_SECRET_KEY"];
    process.exit(names.every(name => typeof process.env[name] === "string" &&
      env.includes(name+"="+process.env[name])) ? 0 : 1);
  ' >/dev/null 2>&1
}

preflight() {
  local image_id
  [ ! -e "$PENDING" ] && [ ! -e "$STATE/state.json" ] || die "earlier cutover or deploy unresolved"
  python3 "$SRC/20261206-toss-live-env.py" check "$ENV" || die "TEST baseline invalid"
  [ "$(d inspect -f '{{.State.Running}}' "$APP")" = true ] && running_keys_match || die "running TEST configuration does not match"
  OLD="$(d inspect -f '{{.Id}}' "$APP")"
  IMAGE="$(d inspect -f '{{index .Config.Labels "co.sophomores.image"}}' "$APP")"
  [[ "$OLD" =~ ^[a-f0-9]{64}$ && "$IMAGE" =~ ^ghcr\.io/xnxchoi/sophomores@sha256:[a-f0-9]{64}$ ]] || die "running image is not pinned"
  image_id="$(d image inspect -f '{{.Id}}' "$IMAGE")" || die "local image unavailable"
  [[ "$image_id" =~ ^sha256:[a-f0-9]{64}$ ]] &&
    [ "$(d inspect -f '{{.Image}}' "$APP")" = "$image_id" ] || die "local image differs"
}

restore_test() {
  local run old step
  run="$(cat "$PENDING")" || return 1
  [[ "${run%/*}" = "$OPS" && "${run##*/}" =~ ^run\.[A-Za-z0-9]{8}$ && -d "$run" && ! -L "$run" ]] || return 1
  root_file "$run/test.env" 600 && root_file "$run/container" 600 || return 1
  old="$(cat "$run/container")" || return 1
  [[ "$old" =~ ^[a-f0-9]{64}$ ]] || return 1
  if [ -e "$STATE/state.json" ]; then
    root_file "$STATE/state.json" 600 &&
      grep -qxF "  \"previous\": \"$old\"," "$STATE/state.json" || return 1
    step="$(state_step)" || return 1
    [ -n "$step" ] || return 1
  fi
  if [ "${step:-}" = "env accepted" ]; then
    # A crash after owner acceptance only needs bookkeeping; never undo an accepted payment window.
    running_keys_match && rm -f -- "$PENDING" && sync "$STATE" &&
      "$RECOVER" production --lock-held </dev/null || return 1
    say "Resumed cleanup for an already accepted live cutover."
    return 0
  fi
  python3 "$SRC/20261206-toss-live-env.py" check "$run/test.env" || return 1
  install_env "$run/test.env" && cmp -s "$ENV" "$run/test.env" || return 1
  "$RECOVER" production --lock-held </dev/null || return 1
  [ "$(d inspect -f '{{.Id}} {{.State.Running}}' "$APP")" = "$old true" ] && running_keys_match || return 1
  rm -f -- "$run/live.env" || return 1
  rm -f -- "$PENDING" && sync "$STATE" || return 1
  say "Restored the original TEST container and env."
}

[ "$(id -u)" = 0 ] || die "run as root"
[ "$#" -le 1 ] || die "use --check, --apply or --undo"
root_file "$ENV" 600 && root_file "$CONF" 600 && root_file "$SWAP" 755 && root_file "$RELEASE" 755 ||
  die "production files missing or unsafe"
[ "$(readlink -f -- "$RECOVER")" = "$SWAP" ] &&
  cmp -s "$SWAP" "$SRC/../deploy-swap.sh" && cmp -s "$RELEASE" "$SRC/../deploy-release.sh" ||
  die "install the reviewed deploy scripts before cutover"
for line in "ENV_FILE=$ENV" "APP_NAME=$APP" "APP_ALIAS=$APP" "APP_NETWORK=sophomores-production" "BOOTSTRAP=0"; do
  grep -qxF -- "$line" "$CONF" || die "production deploy configuration differs"
done
[ -f "$STATE/lock" ] && [ ! -L "$STATE/lock" ] || die "production deploy lock missing"
exec 9<>"$STATE/lock"
flock -n 9 || die "production deploy or cutover already running"
case "${1:---check}" in
  --check) preflight; say "CHECK PASS; no settings changed"; exit ;;
  --undo)
    root_file "$PENDING" 600 || die "no pending cutover"
    restore_test || die "rollback not confirmed; keep the journal and escalate"
    exit ;;
  --apply) ;;
  *) die "use --check, --apply or --undo" ;;
esac

preflight
[ ! -t 0 ] || die "pipe the client and secret on stdin; do not type them into the installer"
exec 8<>/dev/tty || die "apply requires an attended terminal for payment/refund smoke"
install -d -m 700 "$OPS"
RUN="$(mktemp -d "$OPS/run.XXXXXXXX")"
stage=""
finish() {
  rc=$?
  trap - EXIT
  trap '' INT HUP TERM
  [ -z "$stage" ] || rm -f -- "$stage"
  if [ -e "$PENDING" ]; then
    restore_test || say "FAIL: rollback not confirmed; rerun --undo before any other deploy"
    exit 1
  fi
  exit "$rc"
}
trap finish EXIT
trap 'exit 1' INT HUP TERM
install -m 600 -- "$ENV" "$RUN/test.env"
printf '%s\n' "$OLD" > "$RUN/container"
sync "$RUN/test.env" "$RUN/container" "$RUN" "$OPS"
printf '%s\n' "$RUN" > "$PENDING.tmp"
sync "$PENDING.tmp"
mv -fT -- "$PENDING.tmp" "$PENDING"
sync "$STATE"
stage="$RUN/live.env"
timeout 60 python3 "$SRC/20261206-toss-live-env.py" stage "$ENV" > "$stage" || die "live widget input rejected"
install_env "$stage"
rm -f -- "$stage"; stage=""
"$SWAP" production "$IMAGE" --lock-held --refresh-env </dev/null
running_keys_match || die "running credential verification failed"
say "Owner: complete the card payment and full refund in TOSS-LIVE-CUTOVER.md."
say "Enter PASS only after both are confirmed, or anything else to restore TEST (30-minute limit)."
IFS= read -r -t 1800 result <&8 && [ "$result" = PASS ] || die "smoke not accepted"
running_keys_match || die "running credential verification failed at acceptance"
"$RECOVER" production --lock-held --accept-env </dev/null
# Recovery can finish cleanup even if interrupted after the acceptance journal was committed.
# Clear the marker first: a subsequent ordinary recover can safely clear an accepted deploy journal.
rm -f -- "$PENDING"; sync "$STATE"
"$RECOVER" production --lock-held </dev/null
trap - EXIT INT HUP TERM
say "LIVE accepted. The payment re-check timer was not changed."
