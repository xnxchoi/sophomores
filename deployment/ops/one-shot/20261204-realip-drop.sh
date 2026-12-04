#!/bin/bash
# Part 1: drop the http-scope Cloudflare real-IP trust (production.conf:25) and the Hideaway XFF append (:136).
# Run as root on the VPS: sudo bash part1-realip.sh. Fails closed:
#   - before the write, any failed check aborts with the live file untouched;
#   - after the write, any failed check (identity, nginx -t, reload, smoke) restores the baseline bytes into the same
#     inode, runs nginx -t and reloads, then exits non-zero.
#   - the live file is opened ONCE (fd 7, read-write, no truncation) after its identity is checked. Every write and
#     the restore go through that descriptor (ftruncate + write + fsync); the pathname is never reopened for writing.
#   - before the reload, and again before RESTORED is printed, both sides are verified: host (the descriptor's inode,
#     the pathname's inode, the descriptor's sha256) and container (stat inode and sha256 inside nginx). A mismatch
#     prints FAILED, never RESTORED.
# Each run keeps its own baseline in a new timestamped folder (mkdir fails if it exists, so a rerun never overwrites a
# baseline). Output: PASS/FAIL lines plus the receipt; the receipt also stays in the run folder.
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul

H=/home/deploy/thehideaway/nginx/sites-enabled/production.conf     # host side of the single-file bind mount
C=/etc/nginx/sites-enabled/production.conf                          # container side
BASE_SHA=79f280f996e1aed80886dfb1a21b51436827262b4078d6099fc11e0e5fbd439d   # the reviewed live file, 4 Dec 09:45 KST
OPS=/var/lib/sophomores-ops/realip-20261204                         # outside /etc/nginx and outside sites-enabled
RUN="$OPS/$(date -u +%Y%m%dT%H%M%SZ)"
ORIG="$RUN/production.conf.orig"; NEW="$RUN/production.conf.new"; RECEIPT="$RUN/receipt.txt"
WRITTEN=0

say() { echo "realip: $*" | tee -a "$RECEIPT" 2>/dev/null || echo "realip: $*"; }
die() { say "FAIL: $*"; exit 1; }
sha() { sha256sum < "$1" | cut -d' ' -f1; }
nx() { timeout 30 docker exec nginx "$@"; }
nxi() { timeout 30 docker exec -i nginx "$@"; }

# Replace the pinned file's contents through fd 7: truncate, write all, fsync. Never opens the pathname.
fd_write() {
  python3 -c 'import os,sys
data = open(sys.argv[1], "rb").read()
os.ftruncate(7, 0); os.lseek(7, 0, os.SEEK_SET)
view = memoryview(data)
while view:
    view = view[os.write(7, view):]
os.fsync(7)' "$1"
}
# sha256 of the pinned file, read through fd 7.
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
# Both sides hold exactly these bytes, in the original inodes: the descriptor's inode, the pathname's inode, the
# descriptor's bytes; the container's mounted inode and its bytes, read inside nginx.
both_sides_are() {
  local want="$1"
  [ "$(fd_ino)" = "$INO_H" ] || { say "host descriptor inode is not $INO_H"; return 1; }
  [ "$(stat -c %i "$H")" = "$INO_H" ] || { say "host pathname no longer resolves to inode $INO_H"; return 1; }
  [ "$(fd_sha)" = "$want" ] || { say "host bytes are not $want"; return 1; }
  [ "$(nx stat -c %i "$C")" = "$INO_C" ] || { say "container mounted inode is not $INO_C"; return 1; }
  [ "$(nx sha256sum "$C" | cut -d' ' -f1)" = "$want" ] || { say "container bytes are not $want"; return 1; }
}

# Restore the baseline into the same inode, check it and reload. Only after the live file was written.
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
      say "FAILED: then check the inode and sha256 on host and in nginx, nginx -t, reload"
    fi
  fi
  exit "$rc"
}

# A spoofed request through the public path; prints the address nginx logged for it.
probe_logged_addr() {
  local ua="hardy-realip-probe-$1-$$-$RANDOM" line
  curl -s -o /dev/null --max-time 10 -A "$ua" -H "CF-Connecting-IP: 203.0.113.77" -H "X-Forwarded-For: 198.51.100.9" \
    https://preview.sophomores.co/api/health || return 1
  sleep 1
  line="$(tail -n 2000 /home/deploy/thehideaway/nginx/logs/access.log | grep -F "$ua" | tail -1)"
  [ -n "$line" ] || return 1
  echo "$line" >> "$RECEIPT"
  echo "${line%% *}"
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

# --- preconditions: nothing is written until all pass ----------------------------------------------------------
[ "$(id -u)" = 0 ] || { echo "realip: FAIL: run as root"; exit 1; }
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then echo "realip: FAIL: certbot window (02:30-03:30 KST)"; exit 1; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then echo "realip: FAIL: backup window (04:10-04:50 KST)"; exit 1; fi
[ ! -e /var/lib/sophomores-deploy/preview/state.json ] || { echo "realip: FAIL: a preview deploy is unresolved"; exit 1; }
install -d -m 700 "$OPS"
mkdir -m 700 "$RUN" || { echo "realip: FAIL: run folder $RUN exists"; exit 1; }
exec 8>/run/lock/sophomores-preview.lock 9>/run/lock/hideaway-nginx-tls.lock
flock -w 60 8 || die "preview lock busy"
flock -w 60 9 || die "TLS lock busy"
{ [ -f "$H" ] && [ ! -L "$H" ]; } || die "$H is not a regular file"
[ "$(sha "$H")" = "$BASE_SHA" ] || die "the live file is not the reviewed baseline; nothing written"
INO_H="$(stat -c %i "$H")"
exec 7<>"$H"                                                          # the one open of the live file (no truncation)
[ "$(fd_ino)" = "$INO_H" ] || die "the opened file is not inode $INO_H"
[ "$(fd_sha)" = "$BASE_SHA" ] || die "the opened file is not the reviewed baseline"
INO_C="$(nx stat -c %i "$C")" || die "cannot read the container's inode"
nxi cmp -s "$C" - < "$H" || die "host and container copies differ"
cp -p "$H" "$ORIG"
[ "$(sha "$ORIG")" = "$BASE_SHA" ] || die "baseline copy does not match"
python3 - "$ORIG" "$NEW" <<'PY' || die "the edit could not be built"
import sys
s = open(sys.argv[1]).read()
a = "include /etc/nginx/cloudflare.conf;\n"
b = "# include /etc/nginx/cloudflare.conf;  # dropped 4 Dec 2026: no vhost is behind Cloudflare (VPS-OPS.md)\n"
c = "proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;"
d = "proxy_set_header X-Forwarded-For   $remote_addr;"
if s.count(a) != 1 or s.count(c) != 1:
    sys.exit("unexpected baseline")
open(sys.argv[2], "w").write(s.replace(a, b).replace(c, d))
PY
[ "$(diff "$ORIG" "$NEW" | grep -E '^[0-9]' | tr '\n' ' ' || true)" = "25c25 136c136 " ] || die "the edit is not exactly lines 25 and 136"
smoke || die "smoke fails before any change; nothing written"
BEFORE="$(probe_logged_addr before)" || die "baseline probe not found in the access log"
{ echo "baseline sha $BASE_SHA inode host $INO_H container $INO_C"; echo "probe before: logged $BEFORE"; } >> "$RECEIPT"
{ [ "$BEFORE" != 203.0.113.77 ] && [ "$BEFORE" != 198.51.100.9 ]; } || die "baseline probe logged a spoofed address"

# --- change: from here every failure restores -------------------------------------------------------------------
trap restore ERR EXIT
WRITTEN=1
NEW_SHA="$(sha "$NEW")"
fd_write "$NEW" || die "write through the pinned descriptor failed"   # same inode by construction, never sed -i / mv
both_sides_are "$NEW_SHA" || die "host or container does not hold the new bytes in the original inodes"
nx nginx -t >/dev/null 2>&1 || die "nginx -t failed"
both_sides_are "$NEW_SHA" || die "host or container changed before the reload"
nx nginx -s reload || die "reload failed"
sleep 2
EFFECTIVE="$(nx nginx -T 2>/dev/null)" || die "nginx -T failed"
if grep -qE '^[^#]*(real_ip_header|set_real_ip_from)' <<<"$EFFECTIVE"; then die "a real-ip directive is still active"; fi
if grep -qE '^[[:space:]]*proxy_set_header X-Forwarded-For[[:space:]]+\$proxy_add_x_forwarded_for;' <<<"$EFFECTIVE"; then
  die "an XFF append is still active"
fi
smoke || die "smoke failed after reload"
AFTER="$(probe_logged_addr after)" || die "after-probe not found in the access log"
echo "probe after: logged $AFTER" >> "$RECEIPT"
[ "$AFTER" = "$BEFORE" ] || die "nginx logged a different address after the change ($AFTER, was $BEFORE)"

trap - ERR EXIT
say "PASS: real-ip trust and XFF append removed; inode $INO_H kept; smoke ok; logged address $AFTER before and after"
say "receipt: $RECEIPT; rollback: $ORIG"
