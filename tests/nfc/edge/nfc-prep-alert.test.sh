#!/bin/bash
# Item (a) undo: the restore of the old alert handler waits for any queued or running first-failure alert of the cleanup
# unit (deployment/ops/one-shot/20261206-nfc-prep.sh, alert_busy / alert_idle). A systemctl stub stands in for systemd.
#   bash tests/nfc/edge/nfc-prep-alert.test.sh deployment/ops/one-shot/20261206-nfc-prep.sh
set -u
F="$1"
SVC=production-nfc-handoff-cleanup.service
eval "$(sed -n '/^ALERT_INST=/,/^undo() {$/p' "$F" | sed '$d')"
STUB="$(mktemp -d)"; export JOBS_FILE="$STUB/jobs" STATE_FILE="$STUB/state" ALERT_INST
cat >"$STUB/systemctl" <<'SH'
#!/bin/bash
case "$1" in
  list-jobs) n=$(cat "$JOBS_FILE" 2>/dev/null || echo 0); if [ "$n" -gt 0 ]; then echo "$n  $ALERT_INST start waiting"; echo $((n-1)) > "$JOBS_FILE"; fi ;;
  show) cat "$STATE_FILE" 2>/dev/null || echo inactive ;;
esac
SH
chmod +x "$STUB/systemctl"; PATH="$STUB:$PATH"
export ALERT_WAIT_TRIES=5 ALERT_POLL_SECONDS=0
pass=0; fail=0
t() { local name="$1" want="$2" rc; shift 2; ( "$@" ) >/dev/null 2>&1; rc=$?
  if [ "$rc" = "$want" ]; then pass=$((pass + 1)); echo "ok   $name (rc $rc)"; else fail=$((fail + 1)); echo "BAD  $name: rc $rc, want $want"; fi; }
setup() { echo 0 >"$JOBS_FILE"; echo inactive >"$STATE_FILE"; }
setup; t "idle from the start" 0 alert_idle
setup; echo 3 >"$JOBS_FILE"; t "a queued job that finishes is waited for" 0 alert_idle
setup; echo 99 >"$JOBS_FILE"; t "a job that never clears is reported busy (bounded)" 1 alert_idle
setup; echo activating >"$STATE_FILE"; t "a running alert instance is busy" 1 alert_idle
setup; echo failed >"$STATE_FILE"; t "a finished (failed) alert instance is idle" 0 alert_idle
echo "nfc-prep-alert: $pass passed, $fail failed"; [ "$fail" = 0 ]
