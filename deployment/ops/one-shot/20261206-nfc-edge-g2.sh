#!/bin/bash
# NFC edge G2 (follow-up to installer G, 20261206-nfc-edge.sh; the 6 Dec sentinel run found one log hit).
# Replaces sophomores-public.conf (G's file, live since 6 Dec 15:36 KST) with G2's, in the same inode; nginx -t; reload.
#   - http-level access_log pair: servers WITHOUT their own access_log (the retired Hideaway servers, including the
#     default_server for unknown hosts, and the preview servers) keep nginx's default for non-NFC requests (access.log,
#     combined) and log NFC-class targets class-only to the NFC log. Before, an NFC target sent to an unknown host was
#     logged with its full request line and referrer. Residual, accepted: their error_log still carries a request line if
#     their upstream fails.
#   - .glb joins the static-file cache lists (swr under /assets/).
#   - a logrotate drop-in for access.log (daily, 30 kept, the production drop-in's options); no rule covered it.
# NFC_TAP_ENABLED stays 0. The replaced file is copied and fsynced BEFORE the change; the receipt prints the manual
# recovery. Any failure restores and verifies. After it passes, run nfc-sentinel-check.sh once (still with the flag 0).
#   sudo bash 20261206-nfc-edge-g2.sh [--check]     read only
#   sudo bash 20261206-nfc-edge-g2.sh --apply
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"   # deployment/ops of the reviewed checkout
DOC="$SRC/../NFC-HANDOFF.md"
CONF=/var/lib/sophomores-ops/shop-https-20261202/sophomores-public.conf
BASE_SHA=5827dc0dc54e5d102fbd6bb42afc21866636294a4dd63e1931660747831e7a6b   # installer G's file (live since 6 Dec 15:36 KST)
NEW_SHA=17989dd416d44d162547031a04ef28c8282bf37fd36ed9d2339e340e3f0f3fc1
APP=sophomores-production-app
LOGDIR=/home/deploy/thehideaway/nginx/logs
OPS=/var/lib/sophomores-ops/nfc-edge-g2-20261206
LOGROTATE=/etc/logrotate.d/sophomores-nginx-default
ACCESS="$LOGDIR/access.log"   # /var/log/nginx/access.log in the container
RUN="$OPS/run-$(date -u +%Y%m%dT%H%M%SZ)"
RECEIPT="$RUN/receipt.txt"
MODE=check
case "${1:-}" in ""|--check) ;; --apply) MODE=apply ;; *) echo "nfc-edge-g2: FAIL: only --check or --apply"; exit 1 ;; esac
CHANGED=0
LR_MADE=0
START_UTC="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

say() { if [ -d "$RUN" ]; then echo "nfc-edge-g2: $*" | tee -a "$RECEIPT"; else echo "nfc-edge-g2: $*"; fi; }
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
    if [ "$LR_MADE" = 1 ]; then rm -f -- "$LOGROTATE" || ok=0; fi
    if [ "$ok" = 1 ] && nginx_ok && timeout 30 docker exec nginx nginx -s reload >/dev/null 2>&1; then :; else ok=0; fi
    sleep 2
    if [ "$ok" = 1 ] && smoke_prod && smoke_other; then say "RESTORED: baseline bytes in the same inode, nginx reloaded; production, preview and hideaway answer as before"
    else say "FAILED: THE RESTORE DID NOT COMPLETE. Recovery commands are in $RECEIPT"; fi
  fi
  exit "$rc"
}

# --- preconditions (read only) --------------------------------------------------------------------------------------
[ "$(id -u)" = 0 ] || { echo "nfc-edge-g2: FAIL: run as root"; exit 1; }
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then echo "nfc-edge-g2: FAIL: certbot window (02:30-03:30 KST)"; exit 1; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then echo "nfc-edge-g2: FAIL: backup window (04:10-04:50 KST)"; exit 1; fi
install -d -m 700 "$OPS"; mkdir -m 700 "$RUN" || { echo "nfc-edge-g2: FAIL: run folder exists"; exit 1; }; sync -- "$OPS"
if [ "$MODE" = apply ]; then
  exec 8>/run/lock/sophomores-preview.lock 9>/run/lock/hideaway-nginx-tls.lock
  flock -w 60 8 || die "preview lock busy"
  flock -w 60 9 || die "TLS lock busy"
fi
TARGET="$SRC/nginx/sophomores-public.conf"
[ "$(d inspect -f '{{.State.Running}}' nginx)" = true ] || die "nginx is not running"
{ [ -f "$CONF" ] && [ ! -L "$CONF" ]; } || die "$CONF is not a regular file"
[ "$(sha "$CONF")" = "$BASE_SHA" ] || die "the live vhost file is not installer G's reviewed file"
[ "$(sha "$TARGET")" = "$NEW_SHA" ] || die "the repo's vhost file is not the reviewed G2 file"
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
# The http-level pair must be the reviewed one, and nginx's own http block must not already carry an access_log (they would
# add up instead of being the default).
[ "$(grep -c '^access_log ' "$TARGET")" = 2 ] &&
  grep -qxF 'access_log /var/log/nginx/access.log combined if=$sophomores_prod_nfc_is_other;' "$TARGET" &&
  grep -qxF 'access_log /var/log/nginx/sophomores-production-nfc.access.log sophomores_prod_nfc if=$sophomores_prod_nfc_is_nfc;' "$TARGET" ||
  die "the http-level access_log pair is not the reviewed one"
grep -q '^# configuration file /etc/nginx/nginx.conf:' <<<"$gl" || die "nginx -T does not show nginx.conf"
awk '/^# configuration file /{f = ($4 == "/etc/nginx/nginx.conf:")} f && /^[[:space:]]*access_log[[:space:]]/{x = 1} END{exit x}' <<<"$gl" ||
  die "nginx.conf already has an access_log"
# logrotate: no rule may already name access.log (a duplicate entry stops logrotate for every rule).
{ [ -f "$ACCESS" ] && [ ! -L "$ACCESS" ]; } || die "$ACCESS is not a regular file"
[ ! -e "$LOGROTATE" ] || die "$LOGROTATE already exists"
if grep -rqsE '(^|[[:space:]/])access\.log([[:space:]{]|$)|nginx/logs/\*' /etc/logrotate.conf /etc/logrotate.d/; then die "a logrotate rule already names access.log"; fi
cat > "$RUN/logrotate.candidate" <<LR
$ACCESS {
    daily
    rotate 30
    compress
    delaycompress
    missingok
    notifempty
    copytruncate
}
LR
logrotate -d "$RUN/logrotate.candidate" >"$RUN/logrotate-debug.txt" 2>&1 || die "logrotate -d rejects the drop-in"
# copytruncate copies the file before truncating it: room for a copy plus 1 GiB.
need=$(( $(stat -c %s "$ACCESS") / 1024 + 1048576 )); avail="$(df -Pk "$LOGDIR" | awk 'NR == 2 {print $4}')"
[ "$avail" -ge "$need" ] || die "not enough room under $LOGDIR for the first rotation (${avail} KiB free, need ${need})"
if [ "$MODE" = check ]; then say "CHECK PASS: baseline is G's file, repo file is the reviewed G2 file, nginx -t ok, production/preview/hideaway answer, doc pattern, log formats and the http-level pair checked; the logrotate drop-in is valid and nothing else names access.log. Nothing changed."; exit 0; fi

# --- the replaced file is copied and fsynced BEFORE the change ------------------------------------------------------
INO_BEFORE="$(stat -c %i "$CONF")"
cp -p "$CONF" "$RUN/conf.orig"; sync -- "$RUN/conf.orig"; sync -- "$RUN"
[ "$(sha "$RUN/conf.orig")" = "$BASE_SHA" ] || die "the baseline copy does not match"
{
  echo "MANUAL RECOVERY (if this run dies; root; all files are in $RUN):"
  echo "  1. cat $RUN/conf.orig > $CONF            # same inode: do NOT use cp -f/mv"
  echo "  2. docker exec nginx nginx -t && docker exec nginx nginx -s reload"
  echo "  3. rm -f $LOGROTATE"
  echo "  verify: curl -s -o /dev/null -w '%{http_code}' --resolve sophomores.co:443:127.0.0.1 https://sophomores.co/api/health   (200)"
} | tee -a "$RECEIPT" >/dev/null
sync -- "$RECEIPT"; sed -n '1,4p' "$RECEIPT"

# --- change ----------------------------------------------------------------------------------------------------------
trap restore ERR EXIT
CHANGED=1; put_inode "$CONF" "$TARGET"
nginx_ok || die "nginx -t fails with the NFC vhosts"
timeout 30 docker exec nginx nginx -s reload || die "nginx reload failed"
sleep 2
LR_MADE=1; install -m 644 -o root -g root "$RUN/logrotate.candidate" "$LOGROTATE"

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
# The gap G2 closes: an NFC target sent to an unknown host (the default server) reaches only the NFC log, class only,
# while that server's other requests are still logged in access.log as before.
U=nfc-g2.invalid; R2=Zg2000000000000000000A; P2="/g2-probe-$(basename "$RUN")"
rc=0; grep -q "$R2" "$ACCESS" || rc=$?
[ "$rc" = 1 ] || die "access.log already holds G2's synthetic value, or it could not be read (grep $rc)"
n0="$(wc -l < "$LOGDIR/sophomores-production-nfc.access.log")"
curl -sk -o /dev/null --max-time 10 --path-as-is --resolve "$U:443:127.0.0.1" \
  --request-target "/nfc/$R2?picc=00000000000000000000000000000000&cmac=0000000000000000" "https://$U/" || true
curl -sk -o /dev/null --max-time 10 --resolve "$U:443:127.0.0.1" "https://$U$P2" || true
sleep 2
rc=0; grep -q "$R2" "$ACCESS" "$LOGDIR/error.log" || rc=$?
[ "$rc" = 1 ] || die "an unknown-host NFC target reached access.log or error.log, or they could not be read (grep $rc)"
grep -qF "\"GET $P2 HTTP" "$ACCESS" || die "the default server's ordinary request is no longer in access.log"
n1="$(wc -l < "$LOGDIR/sophomores-production-nfc.access.log")"
{ [ "$n1" -gt "$n0" ] && tail -n "+$((n0 + 1))" "$LOGDIR/sophomores-production-nfc.access.log" | grep -q ' nfc tap GET '; } ||
  die "the unknown-host NFC target did not reach the NFC log"
# .glb caching (the ride-along): a 200 .glb under /assets/ is swr-cached.
gh="$(curl -s -o /dev/null -D - --max-time 15 --resolve sophomores.co:443:127.0.0.1 https://sophomores.co/assets/three/book/book-rest.glb | tr -d '\r')"
grep -qi '^cache-control: public, max-age=86400, stale-while-revalidate=604800$' <<<"$gh" || die "the .glb is not swr-cached"
logrotate -d "$LOGROTATE" >/dev/null 2>&1 || die "logrotate -d rejects the installed drop-in"
trap - ERR EXIT
say "PASS: G2 live (same inode, nginx reloaded); refusals still empty no-store 400s; the canonical tap is forwarded; an unknown-host NFC target reaches only the NFC log; that server's ordinary requests still reach access.log; .glb swr-cached; logrotate drop-in $LOGROTATE installed; production, preview and hideaway unchanged"
say "next: sudo bash $SRC/one-shot/nfc-sentinel-check.sh (NFC_TAP_ENABLED stays 0). Baseline kept: $RUN/conf.orig"
