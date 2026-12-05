#!/bin/bash
# Retire the preview site by redirect (installer D): preview.sophomores.co -> https://sophomores.co, shop.preview.sophomores.co
# -> https://shop.sophomores.co, same path and query, 302 first. The whole gated preview vhost is replaced; the preview app,
# its DB, the AR trial and the phone receiver keep running (stopping them is a separate decision). Written into the SAME
# INODE of the single-file bind mount; nginx -t, reload; any failure restores the original bytes and checks them.
#   sudo bash 20261205-preview-redirect.sh [--check]       apply (302)
#   sudo bash 20261205-preview-redirect.sh --permanent     302 -> 301, a day or more later (a 301 is cached by browsers)
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONF=/var/lib/sophomores-ops/preview-vps-20261015/sophomores-preview.conf
BASE_SHA=c53ce595826fb80683df4303e22718e9d8034532d858ca0cc777f80452c500cb     # c53ce595: cache headers, cookie strip, CSP report-only (the combined install)
NEW_SHA=b8b05075ad4cfc80d1c820d843f1ea8086676eb1bbc0bc86e52fa9d657013e13
OPS=/var/lib/sophomores-ops/preview-redirect-20261205
RUN="$OPS/run-$(date -u +%Y%m%dT%H%M%SZ)"; RECEIPT="$RUN/receipt.txt"
MODE=apply; case "${1:-}" in "") ;; --check) MODE=check ;; --permanent) MODE=permanent ;; *) echo "preview-redirect: FAIL: unknown argument"; exit 1 ;; esac
CHANGED=0
say() { if [ -d "$RUN" ]; then echo "preview-redirect: $*" | tee -a "$RECEIPT"; else echo "preview-redirect: $*"; fi; }
die() { say "FAIL: $*"; exit 1; }
d() { timeout 60 docker "$@"; }
sha() { sha256sum < "$1" | cut -d' ' -f1; }
code() { curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$@"; }
loc() { curl -s -o /dev/null -w '%{redirect_url}' --max-time 10 "$@"; }
nginx_ok() { timeout 20 docker exec nginx nginx -t >/dev/null 2>&1; }
cert_ok() { local want got
  want="$(openssl x509 -in "/etc/letsencrypt/live/$2/cert.pem" -noout -fingerprint -sha256)" || return 1
  got="$(timeout 5 openssl s_client -connect 127.0.0.1:443 -servername "$1" -verify_hostname "$1" -verify_return_error </dev/null 2>/dev/null | openssl x509 -noout -fingerprint -sha256)" || return 1
  [ "$got" = "$want" ]; }
# Production must answer as an app on BOTH hosts (ready, and the front page a 200 or a redirect) before the preview hosts
# are pointed at it, and again after: a redirect to a 404 or 502 site would be an outage, not a retirement.
prod_ok() {
  local h c
  [ "$(code --resolve sophomores.co:443:127.0.0.1 https://sophomores.co/api/health/ready)" = 200 ] || return 1
  [ "$(code --resolve shop.sophomores.co:443:127.0.0.1 https://shop.sophomores.co/api/health/ready)" = 200 ] || return 1
  for h in sophomores.co shop.sophomores.co; do
    c="$(code --resolve "$h:443:127.0.0.1" "https://$h/")"
    case "$c" in 200|301|302|307|308) ;; *) return 1 ;; esac
  done
}
# Unchanged by this installer: production hosts and hideaway.
others_ok() { prod_ok && [ "$(code https://hideawayseoul.com/)" = 503 ]; }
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
    say "restoring the original bytes (exit $rc)"
    put_inode "$CONF" "$RUN/conf.orig" && [ "$(sha "$CONF")" = "$FROM_SHA" ] || ok=0
    if [ "$ok" = 1 ] && nginx_ok && timeout 30 docker exec nginx nginx -s reload >/dev/null 2>&1; then :; else ok=0; fi
    sleep 2
    if [ "$ok" = 1 ] && [ "$(code https://preview.sophomores.co/)" = "$PREV0" ] && others_ok; then say "RESTORED: original bytes in the same inode, nginx reloaded, preview answers as before"
    else say "FAILED: THE RESTORE DID NOT COMPLETE. Original: $RUN/conf.orig (sha256 $FROM_SHA)"; fi
  fi
  exit "$rc"
}

[ "$(id -u)" = 0 ] || { echo "preview-redirect: FAIL: run as root"; exit 1; }
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then echo "preview-redirect: FAIL: certbot window (02:30-03:30 KST)"; exit 1; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then echo "preview-redirect: FAIL: backup window (04:10-04:50 KST)"; exit 1; fi
if [ "$MODE" != check ]; then
  install -d -m 700 "$OPS"; mkdir -m 700 "$RUN" || { echo "preview-redirect: FAIL: run folder exists"; exit 1; }; sync -- "$OPS"
  exec 8>/run/lock/sophomores-preview.lock 9>/run/lock/hideaway-nginx-tls.lock
  flock -w 60 8 || die "preview lock busy"; flock -w 60 9 || die "TLS lock busy"
fi
[ "$(d inspect -f '{{.State.Running}}' nginx)" = true ] || die "nginx is not running"
{ [ -f "$CONF" ] && [ ! -L "$CONF" ]; } || die "$CONF is not a regular file"
nginx_ok || die "nginx -t fails before any change"
cert_ok preview.sophomores.co preview.sophomores.co && cert_ok shop.preview.sophomores.co preview.sophomores.co || die "the preview certificate served is not the one on disk"
PREV0="$(code https://preview.sophomores.co/)"
prod_ok || die "production is not ready on both hosts (apex and shop /api/health/ready 200 and a normal front page): nothing touched"
[ "$(code https://hideawayseoul.com/)" = 503 ] || die "hideaway does not answer 503 before the change"

if [ "$MODE" = permanent ]; then
  FROM_SHA="$(sha "$CONF")"
  [ "$FROM_SHA" = "$NEW_SHA" ] || die "the installed vhost is not the reviewed 302 redirect file"
  [ "$(code https://preview.sophomores.co/x)" = 302 ] || die "preview does not answer 302 now"
  WANT=301; BUILD=permanent
else
  [ "$(sha "$CONF")" = "$BASE_SHA" ] || die "the preview vhost is not the reviewed baseline"
  [ "$(sha "$SRC/nginx/sophomores-preview-redirect.conf")" = "$NEW_SHA" ] || die "the repo's redirect conf is not the reviewed file"
  FROM_SHA="$BASE_SHA"; TARGET="$SRC/nginx/sophomores-preview-redirect.conf"; WANT=302; BUILD=repo
fi
if [ "$MODE" = check ]; then say "CHECK PASS: baseline matches, nginx -t ok, certs match, production ready on both hosts; would make preview.sophomores.co answer $WANT to sophomores.co and shop.preview to shop.sophomores.co. Nothing changed."; exit 0; fi
# --- the original is copied and fsynced BEFORE the first change (apply modes only; --check never gets here) ----------------
cp -p "$CONF" "$RUN/conf.orig"; sync -- "$RUN/conf.orig"; sync -- "$RUN"
[ "$(sha "$RUN/conf.orig")" = "$FROM_SHA" ] || die "the baseline copy does not match"
if [ "$BUILD" = permanent ]; then
  # The 301 file is derived from the INSTALLED, hash-verified 302 bytes, never from a checkout.
  sed -e 's#return 302 https://#return 301 https://#' "$RUN/conf.orig" > "$RUN/conf.permanent"
  [ "$(grep -c 'return 301 https://sophomores.co\|return 301 https://shop.sophomores.co' "$RUN/conf.permanent")" = 2 ] || die "the 301 file was not built as expected"
  [ "$(grep -c 'return 302' "$RUN/conf.permanent")" = 0 ] || die "a 302 is left in the 301 file"
  TARGET="$RUN/conf.permanent"
fi
{
  echo "MANUAL RECOVERY (if this run dies; as root; files in $RUN):"
  echo "  1. cat $RUN/conf.orig > $CONF          # same inode: never cp -f or mv"
  echo "  2. docker exec nginx nginx -t && docker exec nginx nginx -s reload"
  echo "  verify: curl -s -o /dev/null -w '%{http_code}' https://preview.sophomores.co/   (401 before D, 302/301 after)"
} | tee -a "$RECEIPT" >/dev/null
sync -- "$RECEIPT"; sed -n '1,5p' "$RECEIPT"
INO="$(stat -c %i "$CONF")"

trap restore ERR EXIT
CHANGED=1
put_inode "$CONF" "$TARGET"
nginx_ok || die "nginx -t fails with the redirect conf"
timeout 30 docker exec nginx nginx -s reload || die "nginx reload failed"
sleep 2
[ "$(code --resolve preview.sophomores.co:443:127.0.0.1 "https://preview.sophomores.co/a/b?c=1")" = "$WANT" ] || die "preview does not answer $WANT"
[ "$(loc --resolve preview.sophomores.co:443:127.0.0.1 "https://preview.sophomores.co/a/b?c=1")" = "https://sophomores.co/a/b?c=1" ] || die "preview redirects to the wrong place"
[ "$(code --resolve shop.preview.sophomores.co:443:127.0.0.1 "https://shop.preview.sophomores.co/p?q=2")" = "$WANT" ] || die "shop.preview does not answer $WANT"
[ "$(loc --resolve shop.preview.sophomores.co:443:127.0.0.1 "https://shop.preview.sophomores.co/p?q=2")" = "https://shop.sophomores.co/p?q=2" ] || die "shop.preview redirects to the wrong place"
[ "$(code http://127.0.0.1/.well-known/acme-challenge/none -H 'Host: preview.sophomores.co')" = 404 ] || die "the ACME challenge path on port 80 is not served (renewal would break)"
cert_ok preview.sophomores.co preview.sophomores.co && cert_ok shop.preview.sophomores.co preview.sophomores.co || die "the served preview certificate changed"
others_ok || die "production is not ready on both hosts after the change, or hideaway changed"
[ "$(stat -c %i "$CONF")" = "$INO" ] || die "the vhost file changed inode"
trap - ERR EXIT
say "PASS: preview.sophomores.co and shop.preview.sophomores.co answer $WANT to production (path and query kept); ACME path and certificates intact; production and hideaway unchanged; original kept in $RUN/conf.orig"
