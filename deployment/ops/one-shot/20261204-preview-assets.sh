#!/bin/bash
# Install the preview nginx conf with the gated static-file caching (src/proxy.ts assetCacheControl; the map and static
# location in deployment/ops/sophomores-preview.conf). Run as root on the VPS: sudo bash 20261204-preview-assets.sh <path
# to the reviewed file>. Same fail-closed shape as 20261204-preview-headers.sh: the live file is opened once, every check
# before the write aborts untouched, and any failure after the write restores the baseline into the same inode.
# The app's own header change is not needed for this step: nginx sends the policy on 200/304 and hides the app's value.
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul

H=/var/lib/sophomores-ops/preview-vps-20261015/sophomores-preview.conf   # host side of the single-file bind mount
C=/etc/nginx/sites-enabled/sophomores-preview.conf                       # container side
BASE_SHA=e63c4bf5d9b56613bad05a14df5ea0a1726208677c10bbfed2b85b9e4fe95a43 # live conf, = main 4644b1b2f (read by Hardy 4 Dec)
NEW_SHA=9251ae34ef2e69365014b8234889a1256c464702543791a5919ecdd38a491166 # the file with the asset map and static location (this branch)
OPS=/var/lib/sophomores-ops/preview-assets-20261204
RUN="$OPS/$(date -u +%Y%m%dT%H%M%SZ)"
ORIG="$RUN/sophomores-preview.conf.orig"; RECEIPT="$RUN/receipt.txt"
WRITTEN=0

say() { echo "preview-assets: $*" | tee -a "$RECEIPT" 2>/dev/null || echo "preview-assets: $*"; }
die() { say "FAIL: $*"; exit 1; }
sha() { sha256sum < "$1" | cut -d' ' -f1; }
nx() { timeout 30 docker exec nginx "$@"; }
nxi() { timeout 30 docker exec -i nginx "$@"; }

fd_write() {
  python3 -c 'import os,sys
data = open(sys.argv[1], "rb").read()
os.ftruncate(7, 0); os.lseek(7, 0, os.SEEK_SET)
view = memoryview(data)
while view:
    view = view[os.write(7, view):]
os.fsync(7)' "$1"
}
fd_sha() {
  python3 -c 'import os,hashlib
os.lseek(7, 0, os.SEEK_SET); h = hashlib.sha256()
while True:
    b = os.read(7, 1 << 16)
    if not b: break
    h.update(b)
print(h.hexdigest())'
}
fd_ino() { python3 -c 'import os; print(os.fstat(7).st_ino)'; }
both_sides_are() {
  local want="$1"
  [ "$(fd_ino)" = "$INO_H" ] || { say "host descriptor inode is not $INO_H"; return 1; }
  [ "$(stat -c %i "$H")" = "$INO_H" ] || { say "host pathname no longer resolves to inode $INO_H"; return 1; }
  [ "$(fd_sha)" = "$want" ] || { say "host bytes are not $want"; return 1; }
  [ "$(nx stat -c %i "$C")" = "$INO_C" ] || { say "container mounted inode is not $INO_C"; return 1; }
  [ "$(nx sha256sum "$C" | cut -d' ' -f1)" = "$want" ] || { say "container bytes are not $want"; return 1; }
}

restore() {
  local rc=$?
  trap - ERR EXIT
  if [ "$WRITTEN" = 1 ]; then
    say "restoring the baseline through the pinned descriptor (exit $rc)"
    if fd_write "$ORIG" && both_sides_are "$BASE_SHA" && nx nginx -t >/dev/null 2>&1 && nx nginx -s reload \
      && both_sides_are "$BASE_SHA"; then
      say "RESTORED: baseline bytes back in inode $INO_H (host) / $INO_C (container), nginx -t ok, reloaded"
    else
      say "FAILED: RESTORE DID NOT COMPLETE OR COULD NOT BE VERIFIED. Restore $ORIG into $H by hand (cat, never mv),"
      say "FAILED: then check inode and sha256 on host and in nginx, nginx -t, reload"
    fi
  fi
  exit "$rc"
}

code() { curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$1"; }
smoke() {
  [ "$(code https://preview.sophomores.co/)" = 401 ] &&
  [ "$(code https://preview.sophomores.co/ar/)" = 303 ] &&
  [ "$(code https://preview.sophomores.co/api/health)" = 200 ] &&
  [ "$(code https://preview.sophomores.co/api/health/ready)" = 200 ] &&
  [ "$(code https://hideawayseoul.com/)" = 503 ] &&
  [ "$(code https://lostinseoul.com/lostinseoul)" = 503 ] &&
  [ "$(code https://sophomores.co/)" = 404 ] &&
  [ "$(code https://shop.sophomores.co/)" = 404 ]
}
# No site-wide CSP on the ACME 404, both port-80 redirects, the internal verifier's public 404, and /ar/.
headers_ok() {
  local u csp
  for u in http://preview.sophomores.co/.well-known/acme-challenge/hardy-probe http://preview.sophomores.co/ \
           http://shop.preview.sophomores.co/ https://preview.sophomores.co/api/session/verify https://preview.sophomores.co/ar/; do
    csp="$(curl -s -o /dev/null -D - --max-time 10 "$u" | tr -d '\r' | grep -i '^content-security-policy' || true)"
    say "headers $u csp: ${csp:-none}"
    [ -z "$csp" ] || return 1
  done
}

# A static file without a session: the gate answers 401 and nginx sends exactly one Cache-Control, private, no-store.
asset_ok() {
  local resp status cc count
  resp="$(curl -s -D - -o /dev/null --max-time 10 https://preview.sophomores.co/_next/static/chunks/hardy-probe.js | tr -d '\r')"
  status="$(printf '%s\n' "$resp" | head -n 1 | awk '{print $2}')"
  cc="$(printf '%s\n' "$resp" | grep -i '^cache-control:' | sed 's/^[^:]*: *//' || true)"
  count="$(printf '%s\n' "$resp" | grep -ci '^cache-control:' || true)"
  say "gated static: status ${status:-none}, cache-control ${cc:-none} (count ${count:-0})"
  [ "$status" = 401 ] && [ "${count:-0}" = 1 ] && [ "$cc" = "private, no-store" ]
}

# --- preconditions: nothing is written until all pass ----------------------------------------------------------
[ "$(id -u)" = 0 ] || { echo "preview-assets: FAIL: run as root"; exit 1; }
[ -n "${1:-}" ] && [ -f "$1" ] || { echo "preview-assets: FAIL: give the reviewed fixed file as the argument"; exit 1; }
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then echo "preview-assets: FAIL: certbot window (02:30-03:30 KST)"; exit 1; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then echo "preview-assets: FAIL: backup window (04:10-04:50 KST)"; exit 1; fi
[ ! -e /var/lib/sophomores-deploy/preview/state.json ] || { echo "preview-assets: FAIL: a preview deploy is unresolved"; exit 1; }
[ "$(sha "$1")" = "$NEW_SHA" ] || { echo "preview-assets: FAIL: the file given is not the reviewed fixed file"; exit 1; }
install -d -m 700 "$OPS"
mkdir -m 700 "$RUN" || { echo "preview-assets: FAIL: run folder $RUN exists"; exit 1; }
say "run $RUN; TZ=$TZ; baseline $BASE_SHA; target $NEW_SHA"
exec 6>/var/lib/sophomores-deploy/preview/lock 8>/run/lock/sophomores-preview.lock 9>/run/lock/hideaway-nginx-tls.lock
flock -w 60 6 || die "preview deploy lock busy"
[ ! -e /var/lib/sophomores-deploy/preview/state.json ] || die "a preview deploy is unresolved (state.json present)"
flock -w 60 8 || die "preview lock busy"
flock -w 60 9 || die "TLS lock busy"
{ [ -f "$H" ] && [ ! -L "$H" ]; } || die "$H is not a regular file"
[ "$(sha "$H")" = "$BASE_SHA" ] || die "the live file is not the baseline; nothing written"
INO_H="$(stat -c %i "$H")"
exec 7<>"$H"
[ "$(fd_ino)" = "$INO_H" ] || die "the opened file is not inode $INO_H"
[ "$(fd_sha)" = "$BASE_SHA" ] || die "the opened file is not the baseline"
INO_C="$(nx stat -c %i "$C")" || die "cannot read the container's inode"
nxi cmp -s "$C" - < "$H" || die "host and container copies differ"
cp -p "$H" "$ORIG"
[ "$(sha "$ORIG")" = "$BASE_SHA" ] || die "baseline copy does not match"
say "preconditions pass; key-grant timer: $(systemctl is-active key-grant-tick.timer 2>&1)"
nx nginx -t >/dev/null 2>&1 || die "baseline nginx -t fails; nothing written"
say "baseline: $(nx nginx -t 2>&1 | tail -1)"
[ "$(code https://preview.sophomores.co/api/health/ready)" = 200 ] || die "readiness is not 200 before the change; nothing written"

# --- the write: from here on, any failure restores the baseline ------------------------------------------------
trap restore ERR EXIT
WRITTEN=1
fd_write "$1"
both_sides_are "$NEW_SHA" || die "after the write, host or container bytes differ from the target"
nx nginx -t >/dev/null 2>&1 || die "nginx -t fails with the new file"
nx nginx -s reload || die "reload failed"
both_sides_are "$NEW_SHA" || die "after the reload, host or container bytes differ from the target"
sleep 2
smoke || die "public smoke fails after the change"
headers_ok || die "public header check fails after the change"
asset_ok || die "gated static check fails after the change"
say "key-grant timer after the change: $(systemctl is-active key-grant-tick.timer 2>&1)"
trap - ERR EXIT
say "PASS: preview conf is $NEW_SHA in inode $INO_H (host) / $INO_C (container); nginx -t ok; reloaded; public checks pass"
