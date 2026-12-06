#!/bin/bash
# deployment/ops/one-shot/20261206-nfc-batch-check.sh: the rollback function, run from the installer's own text against
# stubs (no root, no systemd). A rollback that cannot confirm the timer and service are off keeps the new alert handler and
# says ROLLBACK INCOMPLETE; a failed or unknown systemd query is never read as off or idle.
# Bash only. Run it as:  bash tests/nfc/edge/nfc-batch-install-rollback.test.sh
set -u
INSTALLER="$(cd "$(dirname "$0")/../../.." && pwd)/deployment/ops/one-shot/20261206-nfc-batch-check.sh"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
pass=0; fail=0

# The rollback block, copied from the installer (up to the finish line), with the variables it needs.
sed -n '/^RB_FAIL=""/,/^finish() /p' "$INSTALLER" | sed '$d' > "$T/undo.sh"
[ -s "$T/undo.sh" ] || { echo "BAD  could not extract undo from the installer"; exit 1; }

# run_case <name> <want: ok|incomplete> <text, or -> [keep]
#   keep: the new handler must still be in place afterwards (the rollback did not restore the old one)
run_case() {
  local name="$1" want="$2" text="$3" keep="${4:-}" out rc
  rm -rf "$T/run"; mkdir -p "$T/run"; echo orig > "$T/run/alert.orig"; echo new > "$T/alert"; echo "receipt" > "$T/run/receipt.txt"
  out="$(
    RUN="$T/run"; RECEIPT="$T/run/receipt.txt"; ALERT_BIN="$T/alert"; SVC=svc.service; TMR=tmr.timer; CHECK_DST="$T/check.sh"
    ALERT_INST="preview-db-backup-alert@$SVC.service"; ALERT_POLL_SECONDS=0; ALERT_WAIT_TRIES=2
    sha() { sha256sum < "$1" | cut -d' ' -f1; }
    say() { echo "$*"; }
    systemctl() {
      [ "${STUB_QUERY_FAIL:-0}" = 1 ] && case "$1" in is-active|is-enabled|list-jobs|show) return 1 ;; esac
      case "$1" in
        is-active)
          case "$2" in
            "$TMR") echo "${STUB_TIMER_ACTIVE:-inactive}" ;;
            "$SVC") echo "${STUB_SVC_ACTIVE:-inactive}" ;;
            *) echo "inactive" ;;
          esac ;;
        is-enabled) if [ "${STUB_ENABLED:-0}" = 1 ]; then echo enabled; return 1; else echo disabled; return 1; fi ;;
        show) echo "${STUB_ALERT_STATE:-inactive}" ;;
        list-jobs) return 0 ;;
        daemon-reload) [ "${STUB_RELOAD_FAIL:-0}" = 1 ] && return 1 || return 0 ;;
        *) return 0 ;;
      esac
    }
    install() { [ "${STUB_INSTALL_FAIL:-0}" = 1 ] && return 1; cp "${@: -2:1}" "${@: -1}"; }
    . "$T/undo.sh"
    undo; echo "RC=$?"
  )"
  rc="$(sed -n 's/^RC=//p' <<<"$out")"
  if [ "$keep" = keep ] && [ "$(cat "$T/alert")" != new ]; then
    fail=$((fail+1)); echo "BAD  $name: the old handler was restored although the rollback is not confirmed"; return
  fi
  if [ "$want" = incomplete ] && ! grep -qE '1\) systemctl disable --now tmr\.timer; then confirm.*2\) systemctl stop svc\.service; then confirm.*3\) confirm the alert is quiet.*4\) only then: install -m 700' <<<"$out"; then
    fail=$((fail+1)); echo "BAD  $name: the recovery steps are not in the required order"; return
  fi
  if [ "$want" = ok ]; then
    if [ "$rc" = 0 ] && grep -q "undo done" <<<"$out" && ! grep -q "ROLLBACK INCOMPLETE" <<<"$out"; then pass=$((pass+1)); echo "ok   $name"
    else fail=$((fail+1)); echo "BAD  $name: rc $rc: $out"; fi
  else
    if [ "$rc" != 0 ] && grep -q "ROLLBACK INCOMPLETE" <<<"$out" && grep -q "$text" <<<"$out"; then pass=$((pass+1)); echo "ok   $name"
    else fail=$((fail+1)); echo "BAD  $name: rc $rc: $out"; fi
  fi
}

run_case "clean rollback restores the old handler and reports done" ok -
STUB_ENABLED=1 run_case "a timer that stays enabled keeps the new handler" incomplete "still enabled" keep
STUB_TIMER_ACTIVE=active run_case "a timer that stays active keeps the new handler" incomplete "still active" keep
STUB_SVC_ACTIVE=active run_case "a service that cannot be stopped keeps the new handler" incomplete "still running" keep
STUB_QUERY_FAIL=1 run_case "failed systemd queries keep the new handler" incomplete "could not be confirmed" keep
STUB_ALERT_STATE=activating run_case "a queued or running alert keeps the old handler out" incomplete "not confirmed idle" keep
STUB_INSTALL_FAIL=1 run_case "a failed alert restore is reported as incomplete" incomplete "alert handler not restored"
STUB_RELOAD_FAIL=1 run_case "a failed daemon-reload is reported as incomplete" incomplete "daemon-reload failed"
echo "pass $pass"; echo "fail $fail"
[ "$fail" = 0 ]
