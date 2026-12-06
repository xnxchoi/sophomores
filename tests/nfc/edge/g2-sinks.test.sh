#!/bin/bash
# G2 (deployment/ops/one-shot/20261206-nfc-edge-g2.sh) sinks(): a failed or partial inventory must FAIL, never read as
# "no hits" (Review-B r2, msg_a6cd744c8efb). Linux only (GNU grep -z); not part of the unit runner. Run:
#   docker run --rm --user 999 --network none -v "$PWD:/r:ro" --entrypoint bash postgres:16 \
#     /r/tests/nfc/edge/g2-sinks.test.sh /r/deployment/ops/one-shot/20261206-nfc-edge-g2.sh
# Runs in a Linux container (GNU grep -z). Usage: sinks-test.sh <installer>
set -u
eval "$(sed -n '/^sinks() {$/,/^}$/p' "$1")"
type sinks >/dev/null 2>&1 || { echo "TEST ERROR: sinks() not found"; exit 2; }
W="$(mktemp -d)"; RUN="$W/run"; mkdir -p "$RUN"
LOGDIR="$W/logs"; ACCESS="$LOGDIR/access.log"; NFCLOG="$LOGDIR/sophomores-production-nfc.access.log"
START_UTC=x; START_LOCAL=x; PAT='ZgSENTINEL'; RECEIPT="$W/receipt.txt"
setup() {
  rm -rf "$LOGDIR"; mkdir -p "$LOGDIR"; echo "GET /a" >"$ACCESS"; echo "nfc tap GET 400" >"$NFCLOG"; echo "x" >"$LOGDIR/error.log"
  PS_RC=0; PS_OUT=$'nginx\nsophomores-production-app\nholder'; LOGS_RC=0; LOGS_OUT="line"; J_RC=0; J_OUT="sudo: session opened"
  NOLOG=""; INSPECT_RC=0; GONE=""; PSA_OUT=""; PSA_RC=0; : >"$RECEIPT"
}
d() {
  case "$1" in
    ps) if [ "${2:-}" = -a ]; then printf '%s' "$PSA_OUT"; return "$PSA_RC"; fi; printf '%s\n' "$PS_OUT"; return "$PS_RC" ;;
    inspect) [ "${!#}" != "$GONE" ] || { echo "No such object"; return 1; }; [ "$INSPECT_RC" = 0 ] || return "$INSPECT_RC"; if [ "${!#}" = "$NOLOG" ]; then echo none; else echo json-file; fi ;;
    logs) [ "${!#}" != "$NOLOG" ] || { echo "configured logging driver does not support reading"; return 1; }; printf '%s\n' "$LOGS_OUT"; return "$LOGS_RC" ;;
  esac
}
journalctl() { [ -n "$J_OUT" ] && printf '%s\n' "$J_OUT"; return "$J_RC"; }
pass=0; fail=0
expect() { # expect <name> ok <count> | expect <name> fail <reason prefix>
  local name="$1" want="$2" arg="$3" out rc=0
  out="$(sinks "$PAT")" || rc=$?
  if [ "$want" = ok ]; then
    if [ "$rc" = 0 ] && [ "$out" = "$arg" ]; then pass=$((pass + 1)); echo "ok   $name -> $out"; else fail=$((fail + 1)); echo "BAD  $name: rc=$rc out=$out (want $arg)"; fi
  else
    if [ "$rc" != 0 ] && [[ "$out" == "$arg"* ]]; then pass=$((pass + 1)); echo "ok   $name -> FAIL ($out)"; else fail=$((fail + 1)); echo "BAD  $name: rc=$rc out=$out (want FAIL $arg)"; fi
  fi
}
setup; expect "clean" ok 0
setup; echo "GET /nfc/ZgSENTINEL" >>"$ACCESS"; LOGS_OUT="ZgSENTINEL"; J_OUT="ZgSENTINEL"; expect "hits in file, docker logs (3 containers) and journal" ok 5
setup; rm -rf "$LOGDIR"; expect "log dir listing fails" fail "unlisted:"
setup; rm -f "$NFCLOG"; expect "NFC log missing from the listing" fail "missing:"
setup; rm -f "$ACCESS"; expect "access.log missing from the listing" fail "missing:"
setup; chmod 000 "$LOGDIR/error.log"; if [ "$(id -u)" = 0 ]; then echo "skip unreadable file (root reads anything)"; else expect "unreadable log file" fail "unreadable:"; fi
setup; PS_RC=1; expect "docker ps fails" fail "unlisted:containers"
setup; PS_RC=1; PS_OUT=$'nginx\nsophomores-production-app'; expect "docker ps fails after a partial listing" fail "unlisted:containers"
setup; PS_OUT=$'sophomores-production-app\nholder'; expect "nginx missing from the container listing" fail "missing:container:nginx"
setup; PS_OUT=""; expect "empty container listing" fail "missing:container:"
setup; LOGS_RC=1; expect "docker logs fails" fail "unreadable:docker:"
setup; J_RC=1; expect "journal read fails" fail "unreadable:journal"
setup; J_OUT=""; expect "empty journal" fail "empty:journal"
setup; J_OUT="-- No entries --"; expect "journal says no entries" fail "empty:journal"
setup; NOLOG=holder; expect "a container with log driver none is skipped (not a sink)" ok 0
setup; NOLOG=holder; LOGS_OUT="ZgSENTINEL"; expect "hits still counted in the other containers when one has no log" ok 2
setup; NOLOG=holder; sinks "$PAT" >/dev/null 2>&1; if grep -q 'sink nolog:holder' "$RECEIPT"; then pass=$((pass + 1)); echo "ok   the skip is noted in the receipt"; else fail=$((fail + 1)); echo "BAD  no nolog note in the receipt"; fi
setup; NOLOG=nginx; expect "nginx with log driver none" fail "nolog-required:nginx"
setup; NOLOG=sophomores-production-app; expect "the production app with log driver none" fail "nolog-required:sophomores-production-app"
setup; INSPECT_RC=1; expect "a container's log driver cannot be read" fail "unreadable:driver:"
setup; GONE=holder; expect "a short-lived container ended between the listing and the read" ok 0
setup; GONE=holder; PSA_OUT="abc123"; expect "inspect fails but the container still exists" fail "unreadable:driver:holder"
setup; GONE=holder; PSA_RC=1; expect "inspect fails and the existence check fails too" fail "unreadable:driver:holder"
setup; GONE=nginx; expect "nginx cannot be inspected (required: never skipped)" fail "unreadable:driver:nginx"
rm -rf "$W"
echo "sinks-test: $pass passed, $fail failed"
[ "$fail" = 0 ]
