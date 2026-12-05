#!/bin/bash
# NFC edge rules on the production vhosts (NFC prep (b); deployment/NFC-HANDOFF.md "Public ingress contract").
# Replaces sophomores-public.conf (installer C's FULL file) with the reviewed NFC version, in the same inode (single-file
# bind mount); nginx -t; reload. NFC_TAP_ENABLED stays 0: this changes only what the edge forwards, refuses and logs.
#   - every request is classified on its RAW target ($request_uri) before routing;
#   - plain HTTP, www and shop refuse any NFC class with an empty no-store 400 BEFORE their redirects;
#   - the apex refuses noncanonical spellings the same way and forwards the canonical tap, confirm POST and confirmation
#     documents unchanged to the app;
#   - NFC requests are logged by class, method, status and timing only, in their own file, and never in the per-host logs;
#     the NFC location's error log records nothing below emerg (error lines carry the request line).
# The replaced file is copied and fsynced BEFORE the change, and the receipt prints the manual recovery. Any failure
# restores and verifies. After it passes, run nfc-sentinel-check.sh (still with NFC_TAP_ENABLED=0).
#   sudo bash 20261206-nfc-edge.sh [--check]     read only
#   sudo bash 20261206-nfc-edge.sh --apply
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"   # deployment/ops of the reviewed checkout
DOC="$SRC/../NFC-HANDOFF.md"
CONF=/var/lib/sophomores-ops/shop-https-20261202/sophomores-public.conf
BASE_SHA=5bb213fd7643ec7389aed2280c136fc80d4a57a07f2fd25934de152c4c970d73   # installer C's FULL file (live since 5 Dec)
NEW_SHA=5827dc0dc54e5d102fbd6bb42afc21866636294a4dd63e1931660747831e7a6b
APP=sophomores-production-app
LOGDIR=/home/deploy/thehideaway/nginx/logs
OPS=/var/lib/sophomores-ops/nfc-edge-20261206
RUN="$OPS/run-$(date -u +%Y%m%dT%H%M%SZ)"
RECEIPT="$RUN/receipt.txt"
MODE=check
case "${1:-}" in ""|--check) ;; --apply) MODE=apply ;; *) echo "nfc-edge: FAIL: only --check or --apply"; exit 1 ;; esac
CHANGED=0
START_UTC="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

say() { if [ -d "$RUN" ]; then echo "nfc-edge: $*" | tee -a "$RECEIPT"; else echo "nfc-edge: $*"; fi; }
die() { say "FAIL: $*"; exit 1; }
d() { timeout 60 docker "$@"; }
sha() { sha256sum < "$1" | cut -d' ' -f1; }
code() { curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$@"; }
at() { code --resolve "$1:443:127.0.0.1" "https://$1$2"; }
# raw <scheme> <host> <target>: "status bytes no-store(0/1) location(0/1)" for a raw request target
raw() {
  local port=443 out; [ "$1" = http ] && port=80
  out="$(curl -s --max-time 10 --path-as-is --resolve "$2:$port:127.0.0.1" -o "$RUN/raw.body" -D "$RUN/raw.head" -w '%{http_code}' \
    --request-target "$3" "$1://$2/")" || out=000
  printf '%s %s %s %s' "$out" "$(wc -c < "$RUN/raw.body" | tr -d ' ')" \
    "$(grep -qi '^cache-control:.*no-store' "$RUN/raw.head" && echo 1 || echo 0)" "$(grep -qi '^location:' "$RUN/raw.head" && echo 1 || echo 0)"
}
smoke_other() {
  [ "$(code https://preview.sophomores.co/)" = 401 ] &&
  [ "$(code https://preview.sophomores.co/api/health)" = 200 ] &&
  [ "$(code https://hideawayseoul.com/)" = 503 ]
}
smoke_prod() {
  local c
  for h in sophomores.co shop.sophomores.co; do
    c="$(at "$h" /)"; case "$c" in 200|301|302|307|308) ;; *) return 1 ;; esac
  done
  [ "$(at sophomores.co /api/health)" = 200 ] &&
  [ "$(curl -s -o /dev/null -w '%{redirect_url}' --resolve www.sophomores.co:443:127.0.0.1 https://www.sophomores.co/x?y=1)" = "https://sophomores.co/x?y=1" ] &&
  [ "$(code --max-redirs 0 http://127.0.0.1/x?y=1 -H 'Host: sophomores.co')" = 308 ]
}
nginx_ok() { timeout 20 docker exec nginx nginx -t >/dev/null 2>&1; }
put_inode() {
  python3 - "$1" "$2" <<'PY'
import os, sys
dst, src = sys.argv[1:]
data = open(src, "rb").read(); st = os.stat(dst)
fd = os.open(dst, os.O_WRONLY | os.O_NOFOLLOW)
try:
    os.ftruncate(fd, 0); view = memoryview(data)
    while len(view): view = view[os.write(fd, view):]
    os.fsync(fd)
finally:
    os.close(fd)
st2 = os.stat(dst)
if (st.st_ino, st.st_uid, st.st_mode) != (st2.st_ino, st2.st_uid, st2.st_mode) or open(dst, "rb").read() != data: sys.exit("not the same inode or the bytes differ")
PY
}
restore() {
  local rc=$? ok=1
  trap - ERR EXIT
  if [ "$CHANGED" = 1 ]; then
    say "restoring the baseline (exit $rc)"
    { put_inode "$CONF" "$RUN/conf.orig" && [ "$(sha "$CONF")" = "$BASE_SHA" ]; } || ok=0
    if [ "$ok" = 1 ] && nginx_ok && timeout 30 docker exec nginx nginx -s reload >/dev/null 2>&1; then :; else ok=0; fi
    sleep 2
    if [ "$ok" = 1 ] && smoke_prod && smoke_other; then say "RESTORED: baseline bytes in the same inode, nginx reloaded; production, preview and hideaway answer as before"
    else say "FAILED: THE RESTORE DID NOT COMPLETE. Recovery commands are in $RECEIPT"; fi
  fi
  exit "$rc"
}

# --- preconditions (read only) --------------------------------------------------------------------------------------
[ "$(id -u)" = 0 ] || { echo "nfc-edge: FAIL: run as root"; exit 1; }
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then echo "nfc-edge: FAIL: certbot window (02:30-03:30 KST)"; exit 1; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then echo "nfc-edge: FAIL: backup window (04:10-04:50 KST)"; exit 1; fi
install -d -m 700 "$OPS"; mkdir -m 700 "$RUN" || { echo "nfc-edge: FAIL: run folder exists"; exit 1; }; sync -- "$OPS"
if [ "$MODE" = apply ]; then
  exec 8>/run/lock/sophomores-preview.lock 9>/run/lock/hideaway-nginx-tls.lock
  flock -w 60 8 || die "preview lock busy"
  flock -w 60 9 || die "TLS lock busy"
fi
TARGET="$SRC/nginx/sophomores-public.conf"
[ "$(d inspect -f '{{.State.Running}}' nginx)" = true ] || die "nginx is not running"
{ [ -f "$CONF" ] && [ ! -L "$CONF" ]; } || die "$CONF is not a regular file"
[ "$(sha "$CONF")" = "$BASE_SHA" ] || die "the live vhost file is not installer C's reviewed FULL file"
[ "$(sha "$TARGET")" = "$NEW_SHA" ] || die "the repo's vhost file is not the reviewed NFC file"
nginx_ok || die "nginx -t fails before any change"
smoke_prod || die "production does not answer as expected before the change; nothing touched"
smoke_other || die "preview or hideaway do not answer as expected before the change; nothing touched"
# The noncanonical class is the doc's pattern (itself nfcSensitiveTarget, kept equal by tests/nfc/tap-entry.test.ts) with
# every "\\" doubled for nginx's quoted-string parser.
python3 - "$DOC" "$TARGET" <<'PY' || die "the conf's noncanonical pattern is not NFC-HANDOFF.md's (with \\\\ doubled for nginx)"
import sys
doc = [l.strip() for l in open(sys.argv[1], encoding="utf-8") if l.strip().startswith('"~*') and l.strip().endswith('" noncanonical;')]
conf = [l.strip() for l in open(sys.argv[2], encoding="utf-8") if l.strip().endswith('" noncanonical;')]
if len(doc) != 1 or len(conf) != 1 or conf[0] != doc[0].replace("\\\\", "\\\\\\\\"): sys.exit(1)
PY
# The NFC log format, compared whole with the reviewed one: class, method, status, bytes and timings, nothing else.
[ "$(grep -c '^log_format sophomores_prod_nfc ' "$TARGET")" = 1 ] &&
  grep -qxF "log_format sophomores_prod_nfc '\$time_iso8601 nfc \$sophomores_prod_nfc_class \$request_method \$status \$body_bytes_sent \$request_time \$upstream_status';" "$TARGET" ||
  die "the NFC log format is not the reviewed one"
# Error lines carry the request line. The NFC location and the redirect-only servers log to the NFC-safe sink at emerg;
# everything else (apex, shop, the default server, parse errors before a server is chosen) uses the container's global
# error_log, which must not be at info or debug: nginx logs pre-routing request failures at info.
gl="$(timeout 20 docker exec nginx nginx -T 2>/dev/null)" || die "nginx -T failed"
if grep -qE '^[[:space:]]*error_log[[:space:]].*[[:space:]](info|debug);' <<<"$gl"; then die "an error_log is at info or debug: pre-routing failures would record request lines"; fi
[ -d "$LOGDIR" ] || die "$LOGDIR is missing"
grep -q 'sophomores-production-\*\.access\.log' /etc/logrotate.d/sophomores-production-nginx 2>/dev/null || die "the production logrotate drop-in does not cover sophomores-production-*.access.log"
if [ "$MODE" = check ]; then say "CHECK PASS: baseline is installer C's file, repo file is the reviewed NFC file, nginx -t ok, production/preview/hideaway answer, doc pattern and log format checked. Nothing changed."; exit 0; fi

# --- the replaced file is copied and fsynced BEFORE the change ------------------------------------------------------
INO_BEFORE="$(stat -c %i "$CONF")"
cp -p "$CONF" "$RUN/conf.orig"; sync -- "$RUN/conf.orig"; sync -- "$RUN"
[ "$(sha "$RUN/conf.orig")" = "$BASE_SHA" ] || die "the baseline copy does not match"
{
  echo "MANUAL RECOVERY (if this run dies; root; all files are in $RUN):"
  echo "  1. cat $RUN/conf.orig > $CONF            # same inode: do NOT use cp -f/mv"
  echo "  2. docker exec nginx nginx -t && docker exec nginx nginx -s reload"
  echo "  verify: curl -s -o /dev/null -w '%{http_code}' --resolve sophomores.co:443:127.0.0.1 https://sophomores.co/api/health   (200)"
} | tee -a "$RECEIPT" >/dev/null
sync -- "$RECEIPT"; sed -n '1,4p' "$RECEIPT"

# --- change ----------------------------------------------------------------------------------------------------------
trap restore ERR EXIT
CHANGED=1; put_inode "$CONF" "$TARGET"
nginx_ok || die "nginx -t fails with the NFC vhosts"
timeout 30 docker exec nginx nginx -s reload || die "nginx reload failed"
sleep 2

# --- verify (synthetic values only; never a real card) --------------------------------------------------------------
[ "$(sha "$CONF")" = "$NEW_SHA" ] || die "the installed vhost file is not the reviewed file"
[ "$(stat -c %i "$CONF")" = "$INO_BEFORE" ] || die "the vhost file changed inode"
smoke_prod || die "production does not answer as before"
smoke_other || die "preview or hideaway changed"
T="/nfc/Zs0000000000000000000A?picc=00000000000000000000000000000000&cmac=0000000000000000"
[ "$(raw https sophomores.co "//nfc/Zs0000000000000000000A")" = "400 0 1 0" ] || die "a noncanonical apex target is not an empty no-store 400"
[ "$(raw https sophomores.co "/%6efc/Zs0000000000000000000A")" = "400 0 1 0" ] || die "an encoded apex target is not an empty no-store 400"
[ "$(raw https sophomores.co "/\\nfc/Zs0000000000000000000A")" = "400 0 1 0" ] || die "a backslash apex target is not an empty no-store 400"
[ "$(raw http sophomores.co "$T")" = "400 0 1 0" ] || die "a plain-HTTP tap is not an empty no-store 400"
[ "$(raw https www.sophomores.co "$T")" = "400 0 1 0" ] || die "a www tap is not an empty no-store 400"
[ "$(raw https shop.sophomores.co "$T")" = "400 0 1 0" ] || die "a shop tap is not an empty no-store 400"
# Positive evidence the tap reached the app: with NFC off it answers 303 to /nfc/confirm/unavailable (route.ts).
st="$(curl -s --max-time 10 --path-as-is --resolve sophomores.co:443:127.0.0.1 -o /dev/null -D "$RUN/tap.head" -w '%{http_code}' --request-target "$T" https://sophomores.co/)" || st=000
loc="$(sed -nE 's/^[Ll]ocation: ([^[:cntrl:]]*).*$/\1/p' "$RUN/tap.head" | head -1)"
[ "$st" = 303 ] && [[ "$loc" =~ ^(https://sophomores\.co)?/nfc/confirm/unavailable$ ]] || die "the canonical tap did not reach the app (status $st)"
# An early rejection (an invalid header line after an NFC request line) must not put the target in any sink either.
early="$(printf 'GET %s HTTP/1.1\r\nHost: sophomores.co\r\nInvalid header line\r\nConnection: close\r\n\r\n' "$T" |
  timeout 10 bash -c 'exec 3<>/dev/tcp/127.0.0.1/80; cat >&3; head -c 12 <&3' 2>/dev/null || true)"
case "$early" in "HTTP/1.1 4"*) ;; "") die "an invalid request got no answer (transport failure)" ;; *) die "an invalid request was not refused" ;; esac
[ -s "$LOGDIR/sophomores-production-nfc.access.log" ] || die "the NFC access log is empty after NFC requests"
# Every sink must be read successfully before "no hit" counts (grep: 0 hit, 1 read and clean, 2 unreadable).
rc=0; grep -qE 'Zs0000000000000000000A|00000000000000000000000000000000' "$LOGDIR"/sophomores-production-*.log || rc=$?
[ "$rc" = 1 ] || die "a synthetic NFC value reached a production log file, or one could not be read (grep $rc)"
timeout 60 docker logs --since "$START_UTC" nginx >"$RUN/nginx-docker.log" 2>&1 || die "nginx's own log could not be read"
rc=0; grep -qE 'Zs0000000000000000000A|00000000000000000000000000000000' "$RUN/nginx-docker.log" || rc=$?
[ "$rc" = 1 ] || die "a synthetic NFC value reached nginx's own log (grep $rc)"
rm -f "$RUN/nginx-docker.log"
trap - ERR EXIT
say "PASS: NFC edge rules live (same inode, nginx reloaded); refusals are empty no-store 400s; the canonical tap is forwarded; NFC values in no production log file; production, preview and hideaway unchanged"
say "next: sudo bash $SRC/one-shot/nfc-sentinel-check.sh (NFC_TAP_ENABLED stays 0). Baseline kept: $RUN/conf.orig"
