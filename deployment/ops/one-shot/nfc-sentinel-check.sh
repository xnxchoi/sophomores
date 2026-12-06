#!/bin/bash
# NFC edge sentinel check (deployment/NFC-HANDOFF.md, "Before enabling"). Read only: it sends synthetic requests through the
# real edge and reads logs. Run it on the VPS with NFC_TAP_ENABLED still 0, after the NFC nginx rules are installed:
#   sudo bash nfc-sentinel-check.sh
# Never uses a real card. The sentinel is a fresh random uppercase-hex picc/cmac and a random card ref; the script prints
# counters only. Exit 0 = every case answered as expected and no log sink holds the sentinel; exit 1 otherwise.
#
# Cases: the canonical tap, confirm POST and confirmation documents on the apex (forwarded); every noncanonical spelling
# the classifier refuses; plain HTTP, www, shop and an unknown host; HEAD; a forwarded error (an unknown confirmation id).
# Refusals must be an empty 400 with Cache-Control no-store and no Location, and nothing may carry the sentinel.
# Sinks, all since the start of this run: every file under /var/log/nginx in the nginx container, the nginx and app
# containers' docker logs, and the journal.
# Raw order and case on the authenticated canonical path are proven separately in the app (the NFC lane's check): with
# NFC off the app answers without echoing the target. ECHO_UPSTREAM=1 checks it at the edge against an echoing upstream.
#
# Overrides, for a local test against a throwaway edge only: EDGE_HTTP_PORT, EDGE_HTTPS_PORT, EDGE_ADDR, NGINX_CONTAINER,
# APP_CONTAINER (empty skips the app's log), JOURNAL=0, ECHO_UPSTREAM=1 (the upstream answers raw=<request_uri>).
# EDGE_PREVIEW_HOST= (empty) skips the three preview-host cases (an edge without the preview site).
set -Eeuo pipefail
umask 077
HTTP_PORT="${EDGE_HTTP_PORT:-80}"; HTTPS_PORT="${EDGE_HTTPS_PORT:-443}"; ADDR="${EDGE_ADDR:-127.0.0.1}"
NGINX="${NGINX_CONTAINER-nginx}"; APP="${APP_CONTAINER-sophomores-production-app}"
JOURNAL="${JOURNAL:-1}"; ECHO_UPSTREAM="${ECHO_UPSTREAM:-0}"
APEX=sophomores.co; WWW=www.sophomores.co; SHOP=shop.sophomores.co; OTHER=nfc-sentinel.invalid
PREVIEW="${EDGE_PREVIEW_HOST-preview.sophomores.co}"; SPREVIEW=shop.preview.sophomores.co   # EDGE_PREVIEW_HOST= (empty) skips them
W="$(mktemp -d)"; trap 'rm -rf -- "$W"' EXIT
START_UTC="$(date -u +%Y-%m-%dT%H:%M:%SZ)"; START_LOCAL="$(date '+%Y-%m-%d %H:%M:%S')"
# The NFC log's line count now: only lines appended after it are counted (no clock comparison between host and container).
NFC_LOG=/var/log/nginx/sophomores-production-nfc.access.log
NFC_START=0
if [ -n "$NGINX" ]; then
  NFC_START="$(timeout 30 docker exec "$NGINX" sh -c "if [ -f $NFC_LOG ]; then wc -l < $NFC_LOG; else echo 0; fi" 2>/dev/null | tr -d ' ')" || NFC_START=""
  [[ "$NFC_START" =~ ^[0-9]+$ ]] || { echo "nfc-sentinel: FAIL: cannot read the NFC log's length before the run"; exit 1; }
fi
sleep 1

hex() { od -An -N"$1" -tx1 /dev/urandom | tr -d ' \n' | tr a-f A-F; }
PICC="$(hex 16)"; CMAC="$(hex 8)"
REF="Zs$(od -An -N64 -tx1 /dev/urandom | tr -d ' \n' | tr -dc 'a-z0-9' | head -c 19)A"   # 21 of [A-Za-z0-9_-], then [AQgw]
{ [ "${#REF}" = 22 ] && [ "${#PICC}" = 32 ] && [ "${#CMAC}" = 16 ]; } || { echo "nfc-sentinel: FAIL: could not make a sentinel"; exit 1; }
LPICC="$(printf '%s' "$PICC" | tr A-F a-f)"
TAP="/nfc/$REF?picc=$PICC&cmac=$CMAC"
SENT="$PICC|$LPICC|$CMAC|$REF"
# Confirmation documents use their own random id, as in the real flow (the tap's 303 names a server-made handoff id, not
# the card ref). A confirmation page shows its own id (Next's page data carries the route segment), so CID is checked in
# the log sinks only, never in the page; the card values (SENT) are checked everywhere.
CID="Zc$(od -An -N64 -tx1 /dev/urandom | tr -d ' \n' | tr -dc 'a-z0-9' | head -c 19)Q"
[ "${#CID}" = 22 ] || { echo "nfc-sentinel: FAIL: could not make a confirmation id"; exit 1; }
ALT="${CID%Q}w"   # an unknown confirmation id (the forwarded-error case)
SINKS="$SENT|$CID|$ALT"

pass=0; fail=0; run=0; fwd=0
ok() { pass=$((pass + 1)); }
bad() { fail=$((fail + 1)); echo "nfc-sentinel: FAIL case $1: $2"; }

# send <case> <scheme> <host> <method> <raw target> -> $W/<case>.h (headers), $W/<case>.b (body); prints the status
send() {
  local id="$1" scheme="$2" host="$3" method="$4" target="$5" port
  if [ "$scheme" = http ]; then port="$HTTP_PORT"; else port="$HTTPS_PORT"; fi
  local args=(-sk --max-time 15 --path-as-is --resolve "$host:$port:$ADDR" -o "$W/$id.b" -D "$W/$id.h" -w '%{http_code}'
    --request-target "$target" -H "Referer: https://referrer.invalid/$PICC")
  case "$method" in
    HEAD) args+=(-I) ;;
    POST) args+=(-H 'Content-Type: application/x-www-form-urlencoded' -H "Origin: https://$APEX" --data "confirmation=$REF") ;;
    RSC) args+=(-H 'RSC: 1') ;;   # a GET as the Next client router sends it
  esac
  curl "${args[@]}" "$scheme://$host:$port/" 2>/dev/null || echo 000
}
# no_echo <case> [own id]: no card value (SENT) and no confirmation id (CID, ALT) anywhere in the answer, except the one
# id a forwarded confirmation page legitimately shows: its own (document cases: CID; unknown-confirmation: ALT).
no_echo() {
  local pat="$SENT"
  [ "${2:-}" = "$CID" ] || pat="$pat|$CID"
  [ "${2:-}" = "$ALT" ] || pat="$pat|$ALT"
  ! grep -qiE "$pat" "$W/$1.h" "$W/$1.b" 2>/dev/null
}
# A refusal: an empty 400, no-store, no Location, no sentinel anywhere in the answer.
refused() {
  local id="$1" st; run=$((run + 1)); st="$(send "$@")"
  [ "$st" != 000 ] || { bad "$id" "transport failure: no answer"; return 0; }
  [ "$st" = 400 ] || { bad "$id" "status $st, want an empty 400"; return 0; }
  # HEAD: curl -I writes the headers where the body would go, and a HEAD answer has no body anyway.
  [ "$4" = HEAD ] || [ ! -s "$W/$id.b" ] || { bad "$id" "the 400 has a body"; return 0; }
  grep -qi '^cache-control:.*no-store' "$W/$id.h" || { bad "$id" "no Cache-Control no-store"; return 0; }
  ! grep -qi '^location:' "$W/$id.h" || { bad "$id" "a Location header"; return 0; }
  no_echo "$id" || { bad "$id" "a card value or confirmation id is in the answer"; return 0; }
  ok
}
# Forwarded to the app, with positive evidence it was the app that answered. With NFC_TAP_ENABLED=0 the app answers
# (src/app/(nfc)/nfc/[ref]/route.ts, src/lib/nfc/tap-entry.ts): a tap GET 303 to /nfc/confirm/unavailable; the confirm
# POST without a handoff cookie 303 to /nfc/confirm/stale; HEAD 405 with "Allow: GET, POST, OPTIONS"; a confirmation
# page: 200 HTML with Next's "Vary: rsc, next-router-state-tree, ..." (live, 6 Dec: also for an unknown id); nginx's own
# pages never carry that header. Its RSC fetch (header "RSC: 1"): "?_rsc" answers 200 text/x-component with the same Vary,
# and "?_rsc=<other>" a 307 back to "?_rsc" (live, 6 Dec; without the header the app answers 400). A 502/503/504 or anything else is a failure; no answer at all (000) is reported as
# a transport failure. Each forwarded case is also counted against the NFC log's upstream status below.
# With ECHO_UPSTREAM=1 (local test) the echoing upstream's body is the evidence instead.
forwarded() {
  local id="$1" method="$4" target="$5" st loc ct; run=$((run + 1)); fwd=$((fwd + 1)); st="$(send "$@")"
  [ "$st" != 000 ] || { bad "$id" "transport failure: no answer"; return 0; }
  if [ "$ECHO_UPSTREAM" = 1 ]; then
    { [ "$st" != 400 ] && [ "$st" != 000 ]; } || { bad "$id" "status $st, want it forwarded"; return 0; }
    if [ "$method" != HEAD ] && [ "$(cat "$W/$id.b")" != "raw=$target" ]; then bad "$id" "the upstream did not get the raw target byte for byte"; return 0; fi
    ! grep -qiE "$SENT" "$W/$id.h" || { bad "$id" "the sentinel is in a response header"; return 0; }
    ok; return 0
  fi
  loc="$(sed -nE 's/^[Ll]ocation: ([^[:cntrl:]]*).*$/\1/p' "$W/$id.h" | head -1)"
  ct="$(sed -nE 's/^[Cc]ontent-[Tt]ype: ([^[:cntrl:];]*).*$/\1/p' "$W/$id.h" | head -1)"
  case "$id:$method" in
    tap:GET)
      [ "$st" = 303 ] && [[ "$loc" =~ ^(https://sophomores\.co)?/nfc/confirm/unavailable$ ]] || { bad "$id" "status $st: not the app's 303 to /nfc/confirm/unavailable"; return 0; } ;;
    confirm-post:POST)
      [ "$st" = 303 ] && [[ "$loc" =~ ^(https://sophomores\.co)?/nfc/confirm/stale$ ]] || { bad "$id" "status $st: not the app's 303 to /nfc/confirm/stale"; return 0; } ;;
    document-rsc:RSC)
      [ "$st" = 200 ] && [ "$ct" = text/x-component ] && grep -qi '^vary:.*next-router-state-tree' "$W/$id.h" ||
        { bad "$id" "status $st ($ct): not the app's RSC answer"; return 0; } ;;
    document-rsc-hash:RSC)
      [ "$st" = 307 ] && [[ "$loc" =~ ^(https://sophomores\.co)?/nfc/confirm/$CID\?_rsc$ ]] ||
        { bad "$id" "status $st: not the app's 307 to ?_rsc"; return 0; } ;;
    *:HEAD)
      [ "$st" = 405 ] && grep -qi '^allow: GET, POST, OPTIONS' "$W/$id.h" || { bad "$id" "status $st: not the app's 405"; return 0; } ;;
    *)
      [ "$st" = 200 ] && [ "$ct" = text/html ] && grep -qi '^vary:.*next-router-state-tree' "$W/$id.h" ||
        { bad "$id" "status $st ($ct): not the app's page"; return 0; } ;;
  esac
  local own=""
  case "$id" in document|document-rsc|document-rsc-hash) own="$CID" ;; unknown-confirmation) own="$ALT" ;; esac
  no_echo "$id" "$own" || { bad "$id" "a card value or another confirmation id is in the answer"; return 0; }
  ok
}

# --- canonical, forwarded (apex only) ---------------------------------------------------------------------------------
forwarded tap https "$APEX" GET "$TAP"
forwarded tap-head https "$APEX" HEAD "$TAP"
forwarded confirm-post https "$APEX" POST "/nfc/$REF"
forwarded document https "$APEX" GET "/nfc/confirm/$CID"
forwarded document-rsc https "$APEX" RSC "/nfc/confirm/$CID?_rsc"
forwarded document-rsc-hash https "$APEX" RSC "/nfc/confirm/$CID?_rsc=a1b2c"
forwarded document-state https "$APEX" GET "/nfc/confirm/unavailable"
forwarded unknown-confirmation https "$APEX" GET "/nfc/confirm/$ALT"   # the forwarded-error case

# --- noncanonical spellings, refused at the apex ------------------------------------------------------------------------
n=0
for t in "/NFC/$REF?picc=$PICC&cmac=$CMAC" "/Nfc/$REF?picc=$PICC&cmac=$CMAC" "/%6efc/$REF?picc=$PICC&cmac=$CMAC" \
  "/%6Efc/$REF?picc=$PICC&cmac=$CMAC" "/%256efc/$REF?picc=$PICC&cmac=$CMAC" "//nfc/$REF?picc=$PICC&cmac=$CMAC" \
  "/./nfc/$REF?picc=$PICC&cmac=$CMAC" "/x/../nfc/$REF?picc=$PICC&cmac=$CMAC" "/%2e/nfc/$REF?picc=$PICC&cmac=$CMAC" \
  "/%2fnfc/$REF?picc=$PICC&cmac=$CMAC" "/%5cnfc/$REF?picc=$PICC&cmac=$CMAC" "/%252fnfc/$REF?picc=$PICC&cmac=$CMAC" \
  "/\\nfc/$REF?picc=$PICC&cmac=$CMAC" "/nfc%2f$REF?picc=$PICC&cmac=$CMAC" "/nfc/$REF/?picc=$PICC&cmac=$CMAC" \
  "/nfc/$REF?cmac=$CMAC&picc=$PICC" "/nfc/$REF?picc=$LPICC&cmac=$CMAC" "/nfc/$REF?picc=$PICC&cmac=$CMAC&x=1" \
  "/nfc/$REF;x?picc=$PICC&cmac=$CMAC" "/nfc/$REF.?picc=$PICC&cmac=$CMAC" "/nfc/${REF}x?picc=$PICC&cmac=$CMAC" \
  "/nfc?picc=$PICC&cmac=$CMAC" "/nfc" "/nfc/" "/nfc/confirm/$REF?x=$PICC" "/nfc/$REF?picc=$PICC%26cmac=$CMAC" \
  "/shop/../nfc/$REF?picc=$PICC&cmac=$CMAC" "/nfc/$REF?picc=$PICC&cmac=$CMAC#x"; do
  n=$((n + 1)); refused "noncanonical-$n" https "$APEX" GET "$t"
done
refused noncanonical-head https "$APEX" HEAD "/NFC/$REF?picc=$PICC&cmac=$CMAC"
refused noncanonical-post https "$APEX" POST "//nfc/$REF"

# --- the canonical tap anywhere but https://sophomores.co: refused, never redirected ------------------------------------
refused http-apex http "$APEX" GET "$TAP"
refused http-www http "$WWW" GET "$TAP"
refused http-shop http "$SHOP" GET "$TAP"
refused http-noncanonical http "$APEX" GET "//nfc/$REF?picc=$PICC&cmac=$CMAC"
refused http-head http "$APEX" HEAD "$TAP"
refused www https "$WWW" GET "$TAP"
refused www-head https "$WWW" HEAD "$TAP"
refused shop https "$SHOP" GET "$TAP"
refused shop-document https "$SHOP" GET "/nfc/confirm/$CID"
# The preview hosts (same edge, G2): every NFC class refused before their redirect or gate.
if [ -n "$PREVIEW" ]; then
  refused preview-https https "$PREVIEW" GET "$TAP"
  refused preview-http http "$PREVIEW" GET "$TAP"
  refused shop-preview-document https "$SPREVIEW" GET "/nfc/confirm/$CID"
fi
# An unknown host is answered by the default server, outside the production file: it must refuse (no success, no redirect)
# and must not echo the sentinel. Its logs are among the sinks below.
run=$((run + 1)); st="$(send other-host https "$OTHER" GET "$TAP")"
case "$st" in
  000) bad other-host "transport failure: no answer" ;;
  400|401|403|404|421|444|503) if no_echo other-host; then ok; else bad other-host "a card value or confirmation id is in the answer"; fi ;;
  *) bad other-host "status $st from the default server: not a refusal" ;;
esac

# --- early rejections: malformed requests carrying the sentinel, refused while parsing (before any location) ------------
early() { # early <case> <port 80|443> <raw request>: the connection must be refused with a 4xx (or closed), no sentinel back
  local id="$1" ans
  run=$((run + 1))
  if [ "$2" = 80 ]; then
    ans="$(printf '%b' "$3" | timeout 10 bash -c "exec 3<>/dev/tcp/$ADDR/$HTTP_PORT; cat >&3; cat <&3" 2>/dev/null | head -c 4096 || true)"
  else
    ans="$(printf '%b' "$3" | timeout 10 openssl s_client -quiet -connect "$ADDR:$HTTPS_PORT" -servername "$APEX" 2>/dev/null | head -c 4096 || true)"
  fi
  case "$ans" in "HTTP/1.1 4"*|"HTTP/1.1 505"*) ;; "") bad "$id" "transport failure: no answer"; return 0 ;; *) bad "$id" "not refused while parsing"; return 0 ;; esac
  if grep -qiE "$SENT" <<<"$ans"; then bad "$id" "the sentinel is in the answer"; return 0; fi
  ok
}
BIG="$(head -c 40000 /dev/zero | tr '\0' 'a')"
early early-bad-header-http 80 "GET $TAP HTTP/1.1\r\nHost: $APEX\r\nInvalid header line\r\nConnection: close\r\n\r\n"
early early-bad-header-https 443 "GET $TAP HTTP/1.1\r\nHost: $APEX\r\nInvalid header line\r\nConnection: close\r\n\r\n"
early early-huge-header-https 443 "GET $TAP HTTP/1.1\r\nHost: $APEX\r\nCookie: $BIG\r\nConnection: close\r\n\r\n"
early early-bad-version-https 443 "GET $TAP HTTP/9.9\r\nHost: $APEX\r\nConnection: close\r\n\r\n"

# --- sinks: each must be READ successfully before its zero counts -----------------------------------------------------
sleep 2
hits=0
# sink <label> <command...>: the reader's own exit status must be 0; its whole output goes to a file, then it is counted.
sink() {
  local label="$1" c; shift
  run=$((run + 1))
  if ! "$@" >"$W/sink-$label.out" 2>&1; then bad "sink-$label" "the sink could not be read (it proves nothing)"; return 0; fi
  local rc=0; c="$(grep -ciE "$SINKS" "$W/sink-$label.out")" || rc=$?
  # grep: 0 = hits, 1 = read and none; anything else, or a count that is not a number, proves nothing.
  { { [ "$rc" = 0 ] || [ "$rc" = 1 ]; } && [[ "$c" =~ ^[0-9]+$ ]]; } || { bad "sink-$label" "the scan failed (grep $rc)"; return 0; }
  echo "nfc-sentinel: sink $label: $c"
  hits=$((hits + c)); ok
}
if [ -n "$NGINX" ]; then
  # Regular files only: the image links access.log and error.log to the container's stdout/stderr (read via docker logs).
  sink nginx-files timeout 60 docker exec "$NGINX" find /var/log/nginx -type f -exec cat {} +
  sink nginx-docker-logs timeout 60 docker logs --since "$START_UTC" "$NGINX"
  # Corroboration: one NFC log line per forwarded case since the start, with a canonical class and an upstream status.
  run=$((run + 1))
  if timeout 60 docker exec "$NGINX" cat "$NFC_LOG" >"$W/nfc.log" 2>/dev/null; then
    # Lines appended since the start; a file shorter than at the start was rotated (copytruncate): then all of it counts.
    total="$(wc -l < "$W/nfc.log" | tr -d ' ')"; from=$((NFC_START + 1)); [ "$total" -ge "$NFC_START" ] || from=1
    c="$(tail -n "+$from" "$W/nfc.log" | awk '$2 == "nfc" && ($3 == "tap" || $3 == "confirm-post" || $3 == "document") && $NF ~ /^[0-9][0-9][0-9]$/' | wc -l | tr -d ' ')"
    echo "nfc-sentinel: NFC log lines appended since the start with an upstream status: $c (forwarded cases $fwd)"
    if [ "$c" -ge "$fwd" ]; then ok; else bad nfc-log "fewer upstream-answered NFC log lines ($c) than forwarded cases ($fwd)"; fi
  else bad nfc-log "the NFC log could not be read"; fi
fi
[ -z "$APP" ] || sink app-docker-logs timeout 60 docker logs --since "$START_UTC" "$APP"
[ "$JOURNAL" != 1 ] || sink journal journalctl --since "$START_LOCAL" -o cat --no-pager
echo "nfc-sentinel: cases run $run, passed $pass, failed $fail; sentinel hits in sinks $hits"
if [ "$fail" = 0 ] && [ "$pass" = "$run" ] && [ "$run" -gt 0 ] && [ "$hits" = 0 ]; then echo "nfc-sentinel: RESULT: PASS"; exit 0; fi
echo "nfc-sentinel: RESULT: FAIL"; exit 1
