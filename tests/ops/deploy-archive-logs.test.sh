#!/bin/bash
# deployment/ops/deploy-swap.sh archive_logs, extracted and run against a stub docker: a normal archive; a failing docker logs
# (no partial file, a warning, return 0); a docker logs that outlives its 15 s cap (no partial file, return 0); and an oversized
# log (kept to the last 20 MB). Runs in a Linux container (GNU timeout, tail). Bash only.
#   docker run --rm -v "$PWD:/r:ro" --entrypoint bash postgres:16 /r/tests/ops/deploy-archive-logs.test.sh /r/deployment/ops/deploy-swap.sh
set -u
set -o pipefail   # deploy-swap.sh sets this globally (its line 30, "set -Eeuo pipefail"); the archive depends on it
SWAP="$1"
pass=0; fail=0
TARGET=testcase
say() { echo "$*"; }
d() { timeout --kill-after=10 "${DOCKER_TIMEOUT:-120}" docker "$@"; }
eval "$(sed -n '/^archive_logs() {$/,/^}$/p' "$SWAP")"
[ "$(type -t archive_logs)" = function ] || { echo "BAD  archive_logs not extracted"; exit 1; }
DIR="/var/log/sophomores-deploy/$TARGET/app"
T="$(mktemp -d)"; BIN="$T/bin"; mkdir -p "$BIN"; trap 'rm -rf "$T" "/var/log/sophomores-deploy/$TARGET"' EXIT
stubdocker() { printf '#!/bin/bash\n%s\n' "$1" > "$BIN/docker"; chmod +x "$BIN/docker"; }
expect() { # expect <name> <want-rc> <kept|none> <pattern in output, or ->
  local name="$1" want_rc="$2" want_state="$3" pat="$4" rc state out files
  rm -rf "/var/log/sophomores-deploy/$TARGET"
  out="$(PATH="$BIN:/usr/bin:/bin" archive_logs "cid123456789abc" swap 2>&1)"; rc=$?
  files="$(find "$DIR" -type f -name '*.log' 2>/dev/null | wc -l | tr -d ' ')"
  if [ "$files" -gt 0 ]; then state=kept; else state=none; fi
  if [ "$rc" = "$want_rc" ] && [ "$state" = "$want_state" ] && { [ "$pat" = - ] || grep -q "$pat" <<<"$out"; }; then
    pass=$((pass + 1)); echo "ok   $name (rc $rc, file $state)"
  else fail=$((fail + 1)); echo "BAD  $name: rc $rc, file $state, want rc $want_rc file $want_state"; sed 's/^/     /' <<<"$out" | head -5; fi
}
stubdocker 'echo "log line one"; echo "log line two"'
expect "normal archive keeps the log" 0 kept "archived swap logs"
stubdocker 'echo "partial"; exit 1'
expect "docker logs fails: no partial file, warned, return 0" 0 none "could not archive swap logs"
stubdocker 'sleep 30'
expect "docker logs outlives its 15 s cap: no partial file, return 0" 0 none "could not archive swap logs"
stubdocker 'head -c 25000000 /dev/zero | tr "\0" "x"'
rm -rf "/var/log/sophomores-deploy/$TARGET"
PATH="$BIN:/usr/bin:/bin" archive_logs "cid123456789abc" swap >/dev/null 2>&1
size="$(find "$DIR" -type f -name '*.log' -exec stat -c %s {} + 2>/dev/null | head -1)"
if [ -n "$size" ] && [ "$size" -le 20971520 ]; then pass=$((pass + 1)); echo "ok   oversized log kept to at most 20 MB ($size bytes)"
else fail=$((fail + 1)); echo "BAD  oversized log: size '${size:-none}'"; fi
echo "pass $pass"; echo "fail $fail"
[ "$fail" = 0 ]
