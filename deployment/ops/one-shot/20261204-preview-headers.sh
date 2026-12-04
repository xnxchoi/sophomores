#!/bin/bash
# Install the preview nginx conf with the header fixes (hardening/preview-headers-20261204, head 769182664).
# Run as root on the VPS: sudo bash 20261204-preview-headers.sh <path to the reviewed fixed file>. Fails closed, the same
# shape as 20261204-realip-drop.sh:
#   - before the write, any failed check aborts with the live file untouched;
#   - the live file is opened ONCE (fd 7, read-write, no truncation) after its identity is checked; the write and the
#     restore go through that descriptor (ftruncate, write, fsync); the pathname is never reopened for writing;
#   - host (descriptor and pathname inode, descriptor sha256) and container (inode and sha256 inside nginx) must agree
#     before the reload and again after it;
#   - after the reload, the public checks run; any failure restores the baseline bytes into the same inode, runs
#     nginx -t, reloads, and exits non-zero.
# Output: PASS/FAIL lines, also written to the run's receipt.
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul

H=/var/lib/sophomores-ops/preview-vps-20261015/sophomores-preview.conf   # host side of the single-file bind mount
C=/etc/nginx/sites-enabled/sophomores-preview.conf                       # container side
BASE_SHA=d12104476de576d6354009f9d53b596771c1d934b5e71fdcad25295ebb7477bf # live candidate v3 (7bdf79c95), read 4 Dec 02:16 UTC
NEW_SHA=e63c4bf5d9b56613bad05a14df5ea0a1726208677c10bbfed2b85b9e4fe95a43 # the fixed file (f6349b183 + 769182664)
OPS=/var/lib/sophomores-ops/preview-headers-20261204
RUN="$OPS/$(date -u +%Y%m%dT%H%M%SZ)"
ORIG="$RUN/sophomores-preview.conf.orig"; RECEIPT="$RUN/receipt.txt"
WRITTEN=0

say() { echo "preview-headers: $*" | tee -a "$RECEIPT" 2>/dev/null || echo "preview-headers: $*"; }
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

# --- preconditions: nothing is written until all pass ----------------------------------------------------------
[ "$(id -u)" = 0 ] || { echo "preview-headers: FAIL: run as root"; exit 1; }
[ -n "${1:-}" ] && [ -f "$1" ] || { echo "preview-headers: FAIL: give the reviewed fixed file as the argument"; exit 1; }
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then echo "preview-headers: FAIL: certbot window (02:30-03:30 KST)"; exit 1; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then echo "preview-headers: FAIL: backup window (04:10-04:50 KST)"; exit 1; fi
[ ! -e /var/lib/sophomores-deploy/preview/state.json ] || { echo "preview-headers: FAIL: a preview deploy is unresolved"; exit 1; }
[ "$(sha "$1")" = "$NEW_SHA" ] || { echo "preview-headers: FAIL: the file given is not the reviewed fixed file"; exit 1; }
install -d -m 700 "$OPS"
mkdir -m 700 "$RUN" || { echo "preview-headers: FAIL: run folder $RUN exists"; exit 1; }
say "run $RUN; TZ=$TZ; baseline $BASE_SHA; target $NEW_SHA"
exec 8>/run/lock/sophomores-preview.lock 9>/run/lock/hideaway-nginx-tls.lock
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
say "key-grant timer after the change: $(systemctl is-active key-grant-tick.timer 2>&1)"
trap - ERR EXIT
say "PASS: preview conf is $NEW_SHA in inode $INO_H (host) / $INO_C (container); nginx -t ok; reloaded; public checks pass"
