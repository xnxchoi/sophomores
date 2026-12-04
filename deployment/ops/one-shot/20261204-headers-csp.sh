#!/bin/bash
# Install the tightened shared headers.conf as a read-only single-file bind mount of the nginx service (compose project
# theestate), then recreate nginx. Run as root on the VPS, only after two PASS reviews and Courtney's go:
#   sudo bash 20261204-headers-csp.sh <staged headers.conf>
# Fail-closed order:
#   1. preconditions, nothing written: root, reviewed file (sha), certbot (02:30-03:30 KST) and backup (04:10-05:00 KST)
#      windows, no unresolved preview deploy, no key-grant unit activating, locks 8 (preview) and 9 (TLS) taken, live
#      compose sha equal to the captured copy, running headers.conf is the baseline, public status baseline matches;
#   2. the pre-change inventory of every retired-site response (status and CSP) is written to the run folder;
#   3. PREVALIDATE: render the candidate compose (the mount added) and run `compose config -q` and `nginx -t` in a one-off
#      container of the same service with the same mount. The one-off copy drops nginx's pinned ipv4_address so it
#      cannot collide with the running container; nothing running has changed yet;
#   4. install the candidate compose as the live file, recreate nginx from it, verify the container's headers.conf sha,
#      nginx -t, the status and CSP smoke, and the post-change inventory;
#   5. any failure after step 4 starts restores the captured compose file, recreates nginx from it, verifies the image id,
#      the baseline headers.conf in the container, nginx -t and the status smoke, and exits non-zero.
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul
PROJECT=theestate
LIVE=/var/lib/sophomores-ops/shop-https-20261202/live.json   # the active compose file (JSON) for project theestate
PDIR="$(dirname "$LIVE")"                                    # compose project directory: relative paths resolve here
STAGE=/var/lib/sophomores-ops/headers-20261204
SRC="${1:-}"
BASE_SHA=c9b88fa5c3621cbfec1a0c3d4d21d1aff33d60554208c5ab5b6fbc98a379abbf   # live headers.conf, 41 lines
NEW_SHA=bb137d8077028e828fdf351ba09a64c176e34a562017af0f04fbe29cfa965241    # repo deployment/ops/nginx/headers.conf, 43 lines
RESTRICTED="default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'"
RUN="$STAGE/run-$(date -u +%Y%m%dT%H%M%SZ)"
RECEIPT="$RUN/receipt.txt"
ARMED=0
IMG_ID=""
say() { echo "headers-csp: $*" | tee -a "$RECEIPT" 2>/dev/null || echo "headers-csp: $*"; }
die() { say "FAIL: $*"; exit 1; }
sha() { sha256sum < "$1" | cut -d' ' -f1; }
compose() { docker compose --project-directory "$PDIR" -p "$PROJECT" -f "$1" "${@:2}"; }
# Every nginx recreate and prevalidation runs with the pin override: the service's image is the captured image ID, so a
# moved tag can never be started. The override is $RUN/pin.json, written at capture; live.json itself is not changed.
pinned() { docker compose --project-directory "$PDIR" -p "$PROJECT" -f "$1" -f "$RUN/pin.json" "${@:2}"; }

restore() {
  local rc=$?
  trap - ERR EXIT
  if [ "$ARMED" = 1 ]; then
    say "restoring the captured compose file and recreating nginx from image id $IMG_ID (exit $rc)"
    if ! install -m 644 "$RUN/live.json.orig" "$LIVE"; then
      say "FAILED: could not write the captured live.json back; restore $RUN/live.json.orig to $LIVE by hand (cat, not mv)"
    elif [ "$(sha "$LIVE")" != "$PRE_SHA" ]; then
      say "FAILED: restored live.json sha $(sha "$LIVE") is not the recorded pre-change sha $PRE_SHA; NOT recreating nginx. Compare $RUN/live.json.orig with $LIVE and fix by hand, then recreate nginx pinned to $IMG_ID"
    elif pinned "$LIVE" up -d --no-deps --pull never nginx >>"$RECEIPT" 2>&1 \
       && sleep 3 \
       && [ "$(docker inspect nginx --format '{{.Image}}')" = "$IMG_ID" ] \
       && [ "$(docker exec nginx sha256sum /etc/nginx/headers.conf | cut -d' ' -f1)" = "$BASE_SHA" ] \
       && docker exec nginx nginx -t >/dev/null 2>&1 \
       && status_ok; then
      say "RESTORED: captured compose file (sha $PRE_SHA), image $IMG_ID, baseline headers.conf in the container, nginx -t ok, statuses ok"
    else
      say "FAILED: RESTORE DID NOT COMPLETE OR COULD NOT BE VERIFIED. Restore $RUN/live.json.orig to $LIVE (cat, not mv), then recreate nginx pinned to $IMG_ID and check the headers"
    fi
  fi
  exit "$rc"
}

code() { curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$1"; }
csp() { curl -s -o /dev/null -D - --max-time 10 "$1" | tr -d '\r' | grep -i '^content-security-policy' | sed 's/^[^:]*: //' || true; }

# Retired sites: the two 503 holders must answer 503 with the restricted policy; every retired-domain response must carry
# no wide policy (absent or exactly the restricted policy). The inventory of all of them is recorded before and after.
RETIRED_HTTPS="https://hideawayseoul.com/ https://www.hideawayseoul.com/ https://lostinseoul.com/lostinseoul https://www.lostinseoul.com/"
RETIRED_HTTP="http://hideawayseoul.com/ http://www.hideawayseoul.com/ http://lostinseoul.com/ http://www.lostinseoul.com/"
# Public host: its 308 redirect (port 80, http scope) and its two 404s (TLS servers with ssl.conf) inherit the shared set too.
PUBLIC_URLS="http://sophomores.co/ https://sophomores.co/ https://www.sophomores.co/ https://shop.sophomores.co/"

inventory() {
  local u out="$RUN/inventory.$1.txt"
  : > "$out"
  for u in $RETIRED_HTTPS $RETIRED_HTTP $PUBLIC_URLS; do
    printf '%s %s csp [%s]\n' "$u" "$(code "$u")" "$(csp "$u")" >> "$out"
  done
}

status_ok() {
  [ "$(code https://hideawayseoul.com/)" = 503 ] || return 1
  [ "$(code https://lostinseoul.com/lostinseoul)" = 503 ] || return 1
  [ "$(code https://preview.sophomores.co/)" = 401 ] || return 1
  [ "$(code https://preview.sophomores.co/ar/)" = 303 ] || return 1
  [ "$(code https://preview.sophomores.co/api/health)" = 200 ] || return 1
  [ "$(code https://preview.sophomores.co/api/health/ready)" = 200 ] || return 1
  [ "$(code https://sophomores.co/)" = 404 ] || return 1
  [ "$(code https://shop.sophomores.co/)" = 404 ] || return 1
  systemctl is-active --quiet key-grant-tick.timer || return 1
}

csp_ok() {
  local u c
  for u in https://hideawayseoul.com/ https://lostinseoul.com/lostinseoul; do
    c="$(csp "$u")"; [ "$c" = "$RESTRICTED" ] || { say "csp on $u is not the restricted policy: [$c]"; return 1; }
  done
  for u in $RETIRED_HTTPS $RETIRED_HTTP $PUBLIC_URLS; do
    c="$(csp "$u")"
    case "$c" in ""|"$RESTRICTED") ;; *) say "csp on $u is neither absent nor restricted: [$c]"; return 1 ;; esac
  done
  # Preview and public responses carry no site-wide CSP (preview declares its own set; the app owns CSP).
  for u in https://preview.sophomores.co/ https://preview.sophomores.co/api/session/verify https://preview.sophomores.co/ar/; do
    c="$(csp "$u")"; [ -z "$c" ] || { say "preview $u carries a CSP: [$c]"; return 1; }
  done
}

# --- preconditions: nothing is written until all pass ----------------------------------------------------------
[ "$(id -u)" = 0 ] || { echo "headers-csp: FAIL: run as root"; exit 1; }
[ -n "$SRC" ] && [ -f "$SRC" ] || { echo "headers-csp: FAIL: give the staged headers.conf as the argument"; exit 1; }
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then echo "headers-csp: FAIL: certbot window (02:30-03:30 KST)"; exit 1; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 500 ]; then echo "headers-csp: FAIL: backup window (04:10-05:00 KST)"; exit 1; fi
[ ! -e /var/lib/sophomores-deploy/preview/state.json ] || { echo "headers-csp: FAIL: a preview deploy is unresolved"; exit 1; }
[ "$(sha "$SRC")" = "$NEW_SHA" ] || { echo "headers-csp: FAIL: staged file is not the reviewed headers.conf"; exit 1; }
install -d -m 700 "$STAGE"
mkdir -m 700 "$RUN" || { echo "headers-csp: FAIL: run folder $RUN exists"; exit 1; }
exec 8>/run/lock/sophomores-preview.lock 9>/run/lock/hideaway-nginx-tls.lock
flock -w 60 8 || die "preview lock busy"
flock -w 60 9 || die "TLS lock busy"
say "run $RUN; TZ=$TZ; baseline $BASE_SHA; target $NEW_SHA"
if systemctl list-units --all --no-legend 'key-grant*' | grep -q ' activating '; then die "a key-grant unit is activating (mid tick); nothing written"; fi
[ -f "$LIVE" ] && [ ! -L "$LIVE" ] || die "$LIVE is not a regular file"
cp -p "$LIVE" "$RUN/live.json.orig"
[ "$(sha "$RUN/live.json.orig")" = "$(sha "$LIVE")" ] || die "the capture differs from the active compose file"
PRE_SHA="$(sha "$LIVE")"
IMG_ID="$(docker inspect nginx --format '{{.Image}}')" || die "cannot read the nginx image"
[[ "$IMG_ID" =~ ^sha256:[0-9a-f]{64}$ ]] || die "nginx's image is not an image id ($IMG_ID); nothing written"
printf '{"services":{"nginx":{"image":"%s"}}}\n' "$IMG_ID" > "$RUN/pin.json"
docker inspect nginx > "$RUN/inspect.before.json"
[ "$(docker exec nginx sha256sum /etc/nginx/headers.conf | cut -d' ' -f1)" = "$BASE_SHA" ] || die "the running headers.conf is not the baseline; nothing written"
say "captured compose $(sha "$LIVE"), image $IMG_ID"
status_ok || die "status baseline does not match before the change; nothing written"
inventory before
say "preconditions pass; inventory before recorded in $RUN/inventory.before.txt"

# --- candidate: the same compose with the mount, and a prevalidation copy without nginx's pinned address -------------
install -m 644 "$SRC" "$STAGE/headers.conf"
python3 - "$LIVE" "$RUN/live.candidate.json" "$RUN/prevalidate.json" "$STAGE/headers.conf" <<'PY' || die "the candidate compose could not be rendered"
import json, sys
src, cand, preval, mount = sys.argv[1:5]
doc = json.load(open(src))
svc = doc["services"]["nginx"]
vols = svc.setdefault("volumes", [])
assert not any(str(v).endswith(":/etc/nginx/headers.conf:ro") for v in vols), "mount already present"
vols.append(mount + ":/etc/nginx/headers.conf:ro")
json.dump(doc, open(cand, "w"), indent=2)
pre = json.loads(json.dumps(doc))
for net in (pre["services"]["nginx"].get("networks") or {}).values():
    if isinstance(net, dict):
        net.pop("ipv4_address", None)
json.dump(pre, open(preval, "w"), indent=2)
PY
pinned "$RUN/prevalidate.json" config -q >/dev/null 2>&1 || die "the candidate compose does not render"
pinned "$RUN/prevalidate.json" run --rm --no-deps --pull never -T nginx nginx -t >"$RUN/prevalidate.txt" 2>&1 \
  || die "nginx -t with the candidate mount fails (see $RUN/prevalidate.txt); nothing changed"
say "prevalidated: the candidate renders, and nginx -t passes with the candidate mount (pinned address dropped in the one-off copy only)"

# --- install, recreate, verify; from here on any failure restores the captured compose file ----------------------
ARMED=1
trap restore ERR EXIT
install -m 644 "$RUN/live.candidate.json" "$LIVE"
pinned "$LIVE" up -d --no-deps --pull never nginx >>"$RECEIPT" 2>&1 || die "recreate failed"
sleep 3
[ "$(docker inspect nginx --format '{{.Image}}')" = "$IMG_ID" ] || die "the recreated container is not image $IMG_ID"
[ "$(docker exec nginx sha256sum /etc/nginx/headers.conf | cut -d' ' -f1)" = "$NEW_SHA" ] || die "the container does not carry the new headers.conf"
docker exec nginx nginx -t >/dev/null 2>&1 || die "nginx -t fails in the recreated container"
status_ok || die "status smoke fails after the recreate"
csp_ok || die "csp smoke fails after the recreate"
inventory after
trap - ERR EXIT
ARMED=0
say "PASS: nginx recreated with the bind-mounted headers.conf $NEW_SHA; statuses and CSP pass; inventories in $RUN; rollback capture $RUN/live.json.orig"
