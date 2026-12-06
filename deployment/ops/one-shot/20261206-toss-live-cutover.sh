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
GATE="$STATE/toss-cutover-gate"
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

sudo_io_off() {
  local matches policy rc=0
  [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != root ] || return 1
  LC_ALL=C visudo -c >/dev/null 2>&1 || return 1
  matches="$(grep -Eir '^[[:blank:]]*[^#[:blank:]].*(log_input|log_output|iolog)' /etc/sudoers /etc/sudoers.d)" || rc=$?
  [ "$rc" = 1 ] && [ -z "$matches" ] || return 1
  policy="$(LC_ALL=C sudo -n -ll -U "$SUDO_USER" 2>&1)" || return 1
  ! grep -Eiq 'log_input|log_output|iolog' <<<"$policy"
}

finish_accepted() {
  local run="$1" stage="$1/accepted.env"
  # The env acceptance journal is durable. Only this path publishes the read-only mount's receipt.
  [ -d "$GATE" ] && [ ! -L "$GATE" ] && running_keys_match || return 1
  rm -f -- "$stage" || return 1
  python3 "$SRC/20261206-toss-live-env.py" accept "$ENV" > "$stage" || return 1
  install_env "$stage" && rm -f -- "$stage" || return 1
  install -m 644 /dev/null "$GATE/.accepted" && sync "$GATE/.accepted" &&
    mv -fT -- "$GATE/.accepted" "$GATE/accepted" && sync "$GATE" || return 1
  d exec "$APP" node -e '
    fetch("http://127.0.0.1:3000/api/health").then(async r => {
      process.exit(r.ok && (await r.json()).cutoverRestricted === false ? 0 : 1);
    }, () => process.exit(1));
  ' && rm -f -- "$PENDING" && sync "$STATE" && "$RECOVER" production --lock-held </dev/null || return 1
}

preflight() {
  local image_id
  [ ! -e "$PENDING" ] && [ ! -e "$STATE/state.json" ] && [ ! -e "$GATE" ] && [ ! -L "$GATE" ] ||
    die "earlier cutover or deploy unresolved"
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
    finish_accepted "$run" || return 1
    say "Resumed cleanup for an already accepted live cutover."
    return 0
  fi
  python3 "$SRC/20261206-toss-live-env.py" check "$run/test.env" || return 1
  install_env "$run/test.env" && cmp -s "$ENV" "$run/test.env" || return 1
  "$RECOVER" production --lock-held </dev/null || return 1
  [ "$(d inspect -f '{{.Id}} {{.State.Running}}' "$APP")" = "$old true" ] && running_keys_match || return 1
  if [ -d "$GATE" ]; then rmdir -- "$GATE" || return 1; fi
  rm -f -- "$run/live.env" || return 1
  rm -f -- "$PENDING" && sync "$STATE" || return 1
  say "Restored the original TEST container and env."
}

[ "$(id -u)" = 0 ] || die "run as root"
[ "$#" -le 2 ] || die "use --check, --apply <operator-member-uuid> or --undo"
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
  --check)
    [ "$#" -le 1 ] || die "invalid check arguments"
    sudo_io_off || die "sudo input/output logging could not be ruled out"
    preflight
    say "CHECK PASS; no settings changed"
    exit ;;
  --undo)
    [ "$#" = 1 ] || die "invalid undo arguments"
    root_file "$PENDING" 600 || die "no pending cutover"
    restore_test || die "rollback not confirmed; keep the journal and escalate"
    exit ;;
  --apply) ;;
  *) die "use --check, --apply or --undo" ;;
esac

[ "$#" = 2 ] && [[ "$2" =~ ^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$ ]] || die "provide the operator's member UUID"
sudo_io_off || die "sudo input/output logging could not be ruled out"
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
    restore_test || say "FAIL: recovery not confirmed; rerun --undo before any other deploy"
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
install -d -m 755 "$GATE"
sync "$GATE" "$STATE"
timeout 60 python3 "$SRC/20261206-toss-live-env.py" stage "$ENV" "$2" > "$stage" || die "live widget input rejected"
install_env "$stage"
rm -f -- "$stage"; stage=""
"$SWAP" production "$IMAGE" --lock-held --refresh-env </dev/null
running_keys_match || die "running credential verification failed"
say "Owner: complete the card payment and full refund in TOSS-LIVE-CUTOVER.md."
say "Enter PASS only after both are confirmed and all window payments/attempts are reconciled, or anything else to restore TEST (30-minute limit)."
IFS= read -r -t 1800 result <&8 && [ "$result" = PASS ] || die "smoke not accepted"
running_keys_match || die "running credential verification failed at acceptance"
"$RECOVER" production --lock-held --accept-env </dev/null
finish_accepted "$RUN" || die "acceptance was recorded; rerun --undo to finish opening checkout"
trap - EXIT INT HUP TERM
say "LIVE accepted. The payment re-check timer was not changed."
