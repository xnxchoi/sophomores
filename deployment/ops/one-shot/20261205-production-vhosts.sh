#!/bin/bash
# Production vhosts (installer C): sophomores.co, www.sophomores.co and shop.sophomores.co go from the 404 placeholder to
# the production app, with a per-host access log. Requires installer B (the sophomores-production network).
#   1. connect nginx to the sophomores-production network (a plain network connect: nginx is NOT recreated);
#   2. write the new sophomores-public.conf INTO THE SAME INODE (it is a single-file bind mount), nginx -t, reload;
#   3. record the network in nginx's compose file (live.json) so a later recreate keeps it;
#   4. a logrotate drop-in for the three per-host access logs.
# Fails closed: any failure after the first change restores all of it (conf bytes in the same inode, network
# disconnected, live.json bytes, logrotate file) and checks that preview and hideaway answer as before.
# Run as root: sudo bash 20261205-production-vhosts.sh [--check]
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONF=/var/lib/sophomores-ops/shop-https-20261202/sophomores-public.conf
BASE_SHA=f7be09e782034343e5251be95f847dbcae2b0d90c64c0c1d3bdc65df0790caa2     # the 2 Dec 404 placeholder, as read 5 Dec
NEW_SHA=5bb213fd7643ec7389aed2280c136fc80d4a57a07f2fd25934de152c4c970d73
COMPOSE=/var/lib/sophomores-ops/shop-https-20261202/live.json
COMPOSE_SHA=b002417857cdf4cce55d4fa6f56aa9d64926accd60fca0b911af53a32b63da13  # as read 5 Dec 17:00 KST
NET=sophomores-production
APP=sophomores-production-app
LOGROTATE=/etc/logrotate.d/sophomores-production-nginx
LOGDIR=/home/deploy/thehideaway/nginx/logs
OPS=/var/lib/sophomores-ops/production-vhosts-20261205
RUN="$OPS/run-$(date -u +%Y%m%dT%H%M%SZ)"
RECEIPT="$RUN/receipt.txt"
CHECK=0; [ "${1:-}" = --check ] && CHECK=1
STAGE=0   # 1 network connected, 2 conf written, 3 compose written, 4 logrotate written

say() { if [ -d "$RUN" ]; then echo "vhosts: $*" | tee -a "$RECEIPT"; else echo "vhosts: $*"; fi; }
die() { say "FAIL: $*"; exit 1; }
d() { timeout 60 docker "$@"; }
sha() { sha256sum < "$1" | cut -d' ' -f1; }
code() { curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$@"; }
# Baseline answers that must not change: preview, health, hideaway.
smoke_other() {
  [ "$(code https://preview.sophomores.co/)" = 401 ] &&
  [ "$(code https://preview.sophomores.co/ar/)" = 303 ] &&
  [ "$(code https://preview.sophomores.co/api/health)" = 200 ] &&
  [ "$(code https://preview.sophomores.co/api/health/ready)" = 200 ] &&
  [ "$(code https://hideawayseoul.com/)" = 503 ]
}
at() { code --resolve "$1:443:127.0.0.1" "https://$1$2"; }
# The certificate nginx serves for a name is the one on disk (the renewal hook's own check).
cert_ok() { # $1 name $2 lineage
  local want got
  want="$(openssl x509 -in "/etc/letsencrypt/live/$2/cert.pem" -noout -fingerprint -sha256)" || return 1
  got="$(timeout 5 openssl s_client -connect 127.0.0.1:443 -servername "$1" -verify_hostname "$1" -verify_return_error </dev/null 2>/dev/null | openssl x509 -noout -fingerprint -sha256)" || return 1
  [ "$got" = "$want" ]
}
# nginx's networks, captured first (grep -q on a pipe can SIGPIPE its writer under pipefail).
nginx_on() { local j; j="$(d inspect -f '{{json .NetworkSettings.Networks}}' nginx)" || return 2; grep -q "\"$1\"" <<<"$j"; }
nginx_ok() { timeout 20 docker exec nginx nginx -t >/dev/null 2>&1; }

# Write file $2 into file $1's SAME inode (a bind-mounted single file): open, truncate, write, fsync.
put_inode() {
  python3 - "$1" "$2" <<'PY'
import os, sys
dst, src = sys.argv[1:]
data = open(src, "rb").read(); st = os.stat(dst)
fd = os.open(dst, os.O_WRONLY | os.O_NOFOLLOW)
try:
    os.ftruncate(fd, 0)
    view = memoryview(data)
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
  if [ "$STAGE" -ge 1 ]; then
    say "restoring the baseline (exit $rc, stage $STAGE)"
    [ "$STAGE" -ge 4 ] && { rm -f -- "$LOGROTATE" || ok=0; }
    [ "$STAGE" -ge 3 ] && { cat "$RUN/live.json.orig" > "$COMPOSE" && [ "$(sha "$COMPOSE")" = "$COMPOSE_SHA" ] || ok=0; }
    if [ "$STAGE" -ge 2 ]; then put_inode "$CONF" "$RUN/conf.orig" && [ "$(sha "$CONF")" = "$BASE_SHA" ] || ok=0; fi
    if [ "$ok" = 1 ] && nginx_ok; then timeout 30 docker exec nginx nginx -s reload >/dev/null 2>&1 || ok=0; else ok=0; fi
    d network disconnect "$NET" nginx >/dev/null 2>&1 || { nginx_on "$NET" && ok=0; true; }
    sleep 2
    if [ "$ok" = 1 ] && [ "$(sha "$CONF")" = "$BASE_SHA" ] && smoke_other && [ "$(at sophomores.co /)" = 404 ]; then say "RESTORED: conf bytes in the same inode, nginx reloaded, network disconnected, live.json bytes; preview and hideaway answer as before"
    else say "FAILED: THE RESTORE DID NOT COMPLETE OR DOES NOT MATCH. Baselines: $RUN/conf.orig, $RUN/live.json.orig"; fi
  fi
  exit "$rc"
}

# --- preconditions ----------------------------------------------------------------------------------------------
[ "$(id -u)" = 0 ] || { echo "vhosts: FAIL: run as root"; exit 1; }
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then echo "vhosts: FAIL: certbot window (02:30-03:30 KST)"; exit 1; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then echo "vhosts: FAIL: backup window (04:10-04:50 KST)"; exit 1; fi
if [ "$CHECK" = 0 ]; then
  install -d -m 700 "$OPS"; mkdir -m 700 "$RUN" || { echo "vhosts: FAIL: run folder exists"; exit 1; }
  exec 8>/run/lock/sophomores-preview.lock 9>/run/lock/hideaway-nginx-tls.lock
  flock -w 60 8 || die "preview lock busy"
  flock -w 60 9 || die "TLS lock busy"
fi
[ "$(d inspect -f '{{.State.Running}}' nginx)" = true ] || die "nginx is not running"
{ [ -f "$CONF" ] && [ ! -L "$CONF" ]; } || die "$CONF is not a regular file"
[ "$(sha "$CONF")" = "$BASE_SHA" ] || die "sophomores-public.conf is not the reviewed baseline"
[ "$(sha "$SRC/nginx/sophomores-public.conf")" = "$NEW_SHA" ] || die "the repo's sophomores-public.conf is not the reviewed file"
[ "$(sha "$COMPOSE")" = "$COMPOSE_SHA" ] || die "live.json is not the reviewed baseline"
[ "$(d network inspect -f '{{.Internal}}' "$NET")" = true ] || die "$NET is missing or not internal (installer B first)"
if nginx_on "$NET"; then die "nginx is already on $NET"; fi
for f in "$LOGDIR"/sophomores-production-apex.access.log "$LOGDIR"/sophomores-production-www.access.log "$LOGDIR"/sophomores-production-shop.access.log "$LOGROTATE"; do [ ! -e "$f" ] || die "$f already exists"; done
[ -d "$LOGDIR" ] || die "$LOGDIR is missing"
# The access log format must not carry a query string (it can hold a sign-in token): no $request_uri, no $args, no referer.
fmt="$(grep '^log_format sophomores_prod ' "$SRC/nginx/sophomores-public.conf")" || die "the reviewed conf has no sophomores_prod log_format"
if grep -q -E 'request_uri|\$args|query_string|http_referer' <<<"$fmt"; then die "the access log format would record a query string or referer"; fi
nginx_ok || die "nginx -t fails before any change"
smoke_other || die "preview or hideaway do not answer as expected before the change; nothing touched"
[ "$(at sophomores.co /)" = 404 ] && [ "$(at shop.sophomores.co /)" = 404 ] || die "apex and shop do not answer 404 before the change"
cert_ok sophomores.co sophomores-wave1 && cert_ok www.sophomores.co sophomores-wave1 && cert_ok shop.sophomores.co shop.sophomores.co || die "a served certificate is not the one on disk"
python3 - "$COMPOSE" "$NET" <<'PY' || die "live.json cannot take the new network"
import json, sys
d = json.load(open(sys.argv[1]))
if "productionnet" in d["networks"] or "productionnet" in d["services"]["nginx"]["networks"]: sys.exit("already present")
PY
if [ "$CHECK" = 1 ]; then say "CHECK PASS: baselines match, $NET internal, nginx -t ok, preview/hideaway answer, certs match; would connect nginx to $NET, install the production vhosts, add the network to live.json and a logrotate drop-in. Nothing changed."; exit 0; fi

INO_BEFORE="$(stat -c %i "$CONF")"
cp -p "$CONF" "$RUN/conf.orig"; cp -p "$COMPOSE" "$RUN/live.json.orig"
[ "$(sha "$RUN/conf.orig")" = "$BASE_SHA" ] && [ "$(sha "$RUN/live.json.orig")" = "$COMPOSE_SHA" ] || die "baseline copies do not match"
python3 - "$RUN/live.json.orig" "$RUN/live.json.new" "$NET" <<'PY' || die "the live.json edit could not be built"
import json, sys
src, dst, net = sys.argv[1:]
d = json.load(open(src)); old = json.loads(json.dumps(d))
d["networks"]["productionnet"] = {"external": True, "name": net}
d["services"]["nginx"]["networks"]["productionnet"] = {}
# Only those two keys may differ.
chk = json.loads(json.dumps(d)); del chk["networks"]["productionnet"]; del chk["services"]["nginx"]["networks"]["productionnet"]
if chk != old: sys.exit("more than the two keys changed")
open(dst, "w").write(json.dumps(d, indent=2) + "\n")
PY
timeout 60 docker compose -p theestate -f "$RUN/live.json.new" config -q || die "compose rejects the new live.json"

# --- change: from here every failure restores the baseline ------------------------------------------------------
trap restore ERR EXIT
d network connect "$NET" nginx; STAGE=1
put_inode "$CONF" "$SRC/nginx/sophomores-public.conf"; STAGE=2
nginx_ok || die "nginx -t fails with the new vhosts"
timeout 30 docker exec nginx nginx -s reload || die "nginx reload failed"
sleep 2
cat "$RUN/live.json.new" > "$COMPOSE"; STAGE=3
timeout 60 docker compose -p theestate -f "$COMPOSE" config -q || die "compose rejects the installed live.json"
cat > "$LOGROTATE" <<'LR'
/home/deploy/thehideaway/nginx/logs/sophomores-production-*.access.log {
    daily
    rotate 30
    compress
    delaycompress
    missingok
    notifempty
    copytruncate
}
LR
chmod 644 "$LOGROTATE"; STAGE=4

# --- verify ----------------------------------------------------------------------------------------------------
[ "$(code --max-redirs 0 http://127.0.0.1/ -H 'Host: sophomores.co')" = 308 ] || die "port 80 does not answer 308 for sophomores.co"
[ "$(at www.sophomores.co /x?y=1)" = 301 ] || die "www does not answer 301"
[ "$(curl -s -o /dev/null -w '%{redirect_url}' --resolve www.sophomores.co:443:127.0.0.1 https://www.sophomores.co/x?y=1)" = "https://sophomores.co/x?y=1" ] || die "www does not redirect to the apex with its path and query"
if d inspect "$APP" >/dev/null 2>&1; then want=live; else want=down; fi
for h in sophomores.co shop.sophomores.co; do
  c="$(at "$h" /)"
  if [ "$want" = down ]; then [ "$c" = 502 ] || die "$h answers $c, not 502, while the app is not deployed yet"
  else [ "$c" -lt 500 ] || die "$h answers $c with the app running"; fi
done
cert_ok sophomores.co sophomores-wave1 && cert_ok www.sophomores.co sophomores-wave1 && cert_ok shop.sophomores.co shop.sophomores.co || die "a served certificate changed"
smoke_other || die "preview or hideaway changed after the change"
for n in apex www shop; do [ -s "$LOGDIR/sophomores-production-$n.access.log" ] || die "the $n access log is empty after a request"; done
nginx_on "$NET" || die "nginx is not on $NET"
[ "$(stat -c %i "$CONF")" = "$INO_BEFORE" ] || die "the vhost file changed inode"
trap - ERR EXIT
say "PASS: production vhosts live (apex/shop $want: $(at sophomores.co /) / $(at shop.sophomores.co /); www 301 to apex), nginx on $NET, per-host logs in $LOGDIR, logrotate drop-in, live.json updated; preview/hideaway unchanged"
say "receipt: $RECEIPT; baselines: $RUN/conf.orig, $RUN/live.json.orig"
