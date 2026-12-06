#!/bin/bash
# deployment/ops/nfc-handoff-batch-check.sh against fixture logs (NFC_CLEANUP_LOG): the last three cleanup counts decide.
# Bash only, no Docker. Run it as:  bash tests/nfc/edge/nfc-batch-check.test.sh
set -u
CHECK="$(cd "$(dirname "$0")/../../.." && pwd)/deployment/ops/nfc-handoff-batch-check.sh"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
pass=0; fail=0
# case <want PASS|FAIL|UNKNOWN> <name> <log file>: the output must start with the wanted word, and the exit must be 0 only for PASS
case_log() {
  local want="$1" name="$2" log="$3" out rc
  out="$(NFC_CLEANUP_LOG="$log" bash "$CHECK" 2>&1)"; rc=$?
  if grep -q "^$want " <<<"$out" && { if [ "$want" = PASS ]; then [ "$rc" = 0 ]; else [ "$rc" != 0 ]; fi; }; then
    pass=$((pass + 1)); echo "ok   $name: $out"
  else fail=$((fail + 1)); echo "BAD  $name: exit $rc: $out"; fi
}
log() { # log <name> <printf format>: writes the fixture and returns its path
  printf '%b' "$2" >"$T/$1"; echo "$T/$1"
}
case_log FAIL "three runs at the limit" "$(log a '0\n500\n500\n500\n')"
case_log FAIL "limit hit in the newest three, with journal noise between" "$(log b 'BEGIN\n12\nERROR ignored line\n500\n500\n500\nCOMMIT\n')"
case_log FAIL "counts above the limit are hits" "$(log c '900\n700\n501\n')"
case_log PASS "two of the last three at the limit" "$(log d '500\n500\n12\n')"
case_log PASS "a run under the limit breaks the streak" "$(log e '500\n12\n500\n500\n')"
case_log PASS "fewer than three runs recorded" "$(log f '500\n500\n')"
case_log PASS "no runs recorded" "$(log g '')"
case_log UNKNOWN "journal cannot be read" "$T/does-not-exist"
echo "pass $pass"; echo "fail $fail"
[ "$fail" = 0 ]
