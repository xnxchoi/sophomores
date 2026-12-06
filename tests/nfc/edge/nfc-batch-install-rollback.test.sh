#!/bin/bash
# deployment/ops/one-shot/20261206-nfc-batch-check.sh: the rollback function, run from the installer's own text against
# stubs (no root, no systemd). A rollback that fails any step must say so and return nonzero.
# Bash only. Run it as:  bash tests/nfc/edge/nfc-batch-install-rollback.test.sh
set -u
INSTALLER="$(cd "$(dirname "$0")/../../.." && pwd)/deployment/ops/one-shot/20261206-nfc-batch-check.sh"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
pass=0; fail=0

# The rollback block, copied from the installer (no trap line), with the variables it needs.
sed -n '/^RB_FAIL=""/,/^finish() /p' "$INSTALLER" | sed '$d' > "$T/undo.sh"
[ -s "$T/undo.sh" ] || { echo "BAD  could not extract undo from the installer"; exit 1; }

run_case() { # run_case <name> <want: ok|incomplete> <expected text or -> ; env stubs set by the caller
  local name="$1" want="$2" text="$3" out rc
  rm -rf "$T/run"; mkdir -p "$T/run"; echo orig > "$T/run/alert.orig"; echo new > "$T/alert"; echo "receipt" > "$T/run/receipt.txt"
  out="$(
    RUN="$T/run"; RECEIPT="$T/run/receipt.txt"; ALERT_BIN="$T/alert"; SVC=svc.service; TMR=tmr.timer; CHECK_DST="$T/check.sh"
    ALERT_INST="preview-db-backup-alert@$SVC.service"; ALERT_POLL_SECONDS=0; ALERT_WAIT_TRIES=2
    sha() { sha256sum < "$1" | cut -d' ' -f1; }
    say() { echo "$*"; }
    systemctl() {
      case "$1" in
        is-active) if [ "$2" = "${TMR}" ]; then echo "${STUB_TIMER_ACTIVE:-inactive}"; else echo "inactive"; fi ;;
        show) echo "${STUB_ALERT_STATE:-inactive}" ;;
        list-jobs) return 0 ;;
        is-enabled) [ "${STUB_ENABLED:-0}" = 1 ] && return 0 || return 1 ;;
        daemon-reload) [ "${STUB_RELOAD_FAIL:-0}" = 1 ] && return 1 || return 0 ;;
        *) return 0 ;;
      esac
    }
    install() { [ "${STUB_INSTALL_FAIL:-0}" = 1 ] && return 1; cp "${@: -2:1}" "${@: -1}"; }
    . "$T/undo.sh"
    undo; echo "RC=$?"
  )"
  rc="$(sed -n 's/^RC=//p' <<<"$out")"
  if [ "$want" = incomplete ] && [ "$text" = "still queued or running" ]; then
    # the old handler must stay in place while the alert is busy
    [ "$(cat "$T/alert")" = new ] || { fail=$((fail+1)); echo "BAD  $name: the alert handler was restored while its alert was busy"; return; }
  fi
  if [ "$want" = ok ]; then
    if [ "$rc" = 0 ] && grep -q "undo done" <<<"$out" && ! grep -q "ROLLBACK INCOMPLETE" <<<"$out"; then pass=$((pass+1)); echo "ok   $name"
    else fail=$((fail+1)); echo "BAD  $name: rc $rc: $out"; fi
  else
    if [ "$rc" != 0 ] && grep -q "ROLLBACK INCOMPLETE" <<<"$out" && grep -q "$text" <<<"$out"; then pass=$((pass+1)); echo "ok   $name"
    else fail=$((fail+1)); echo "BAD  $name: rc $rc: $out"; fi
  fi
}

STUB_INSTALL_FAIL=0 run_case "clean rollback reports done" ok -
STUB_INSTALL_FAIL=1 run_case "a failed alert restore is reported as incomplete" incomplete "alert handler not restored"
STUB_TIMER_ACTIVE=active run_case "a timer still active is reported as incomplete" incomplete "still active"
STUB_ENABLED=1 run_case "a timer still enabled is reported as incomplete" incomplete "still enabled"
STUB_RELOAD_FAIL=1 run_case "a failed daemon-reload is reported as incomplete" incomplete "daemon-reload failed"
STUB_ALERT_STATE=activating run_case "a queued alert holds the old handler and says so" incomplete "still queued or running"
echo "pass $pass"; echo "fail $fail"
[ "$fail" = 0 ]
