#!/bin/bash
# Production vhosts (installer C), TWO steps so the public hosts never show a 502:
#   (default)  STAGE: nginx joins the sophomores-production network; the vhosts become the STAGED file, which proxies ONLY
#              /api/health and /api/health/ready to the production app and answers 404 for everything else, exactly as the
#              2 Dec placeholder does (the release swap checks the app through this ingress). live.json records the network;
#              a logrotate drop-in covers the per-host access logs.
#   --open     OPEN: only when the app is running and ready through the staged ingress: the vhosts become the FULL file
#              (apex and shop proxied, www -> apex 301). Fails back to the STAGED file (404, never 502) if apex or shop do not
#              answer as an app.
# Requires installer B (the internal sophomores-production network). Written INTO THE SAME INODE (single-file bind mount);
# nginx -t, reload. Every file that is replaced is copied and fsynced BEFORE the first change, the intent is recorded
# before each mutation, and the receipt prints the exact manual recovery commands. Any failure restores and verifies.
#   sudo bash 20261205-production-vhosts.sh [--check]      stage
#   sudo bash 20261205-production-vhosts.sh --open         open
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONF=/var/lib/sophomores-ops/shop-https-20261202/sophomores-public.conf
PLACEHOLDER_SHA=f7be09e782034343e5251be95f847dbcae2b0d90c64c0c1d3bdc65df0790caa2     # the 2 Dec 404 placeholder
STAGED_SHA=027a277c027b19152be68bf12a951259d2d31575d4fc6a14c40c07ba5ae8749f
FULL_SHA=5bb213fd7643ec7389aed2280c136fc80d4a57a07f2fd25934de152c4c970d73
COMPOSE=/var/lib/sophomores-ops/shop-https-20261202/live.json
COMPOSE_SHA=b002417857cdf4cce55d4fa6f56aa9d64926accd60fca0b911af53a32b63da13  # as read 5 Dec 17:00 KST
NET=sophomores-production
APP=sophomores-production-app
LOGROTATE=/etc/logrotate.d/sophomores-production-nginx
LOGDIR=/home/deploy/thehideaway/nginx/logs
OPS=/var/lib/sophomores-ops/production-vhosts-20261205
RUN="$OPS/run-$(date -u +%Y%m%dT%H%M%SZ)"
RECEIPT="$RUN/receipt.txt"
MODE=stage
case "${1:-}" in "") ;; --check) MODE=check ;; --open) MODE=open ;; *) echo "vhosts: FAIL: only --check or --open are accepted"; exit 1 ;; esac
STAGE=0   # set BEFORE each mutation: 1 network connect, 2 conf write, 3 compose write, 4 logrotate write
FROM_SHA=; TARGET=; FROM_FILE=

say() { if [ -d "$RUN" ]; then echo "vhosts: $*" | tee -a "$RECEIPT"; else echo "vhosts: $*"; fi; }
die() { say "FAIL: $*"; exit 1; }
d() { timeout 60 docker "$@"; }
sha() { sha256sum < "$1" | cut -d' ' -f1; }
code() { curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$@"; }
at() { code --resolve "$1:443:127.0.0.1" "https://$1$2"; }
smoke_other() {
  [ "$(code https://preview.sophomores.co/)" = 401 ] &&
  [ "$(code https://preview.sophomores.co/ar/)" = 303 ] &&
  [ "$(code https://preview.sophomores.co/api/health)" = 200 ] &&
  [ "$(code https://preview.sophomores.co/api/health/ready)" = 200 ] &&
  [ "$(code https://hideawayseoul.com/)" = 503 ]
}
cert_ok() { local want got
  want="$(openssl x509 -in "/etc/letsencrypt/live/$2/cert.pem" -noout -fingerprint -sha256)" || return 1
  got="$(timeout 5 openssl s_client -connect 127.0.0.1:443 -servername "$1" -verify_hostname "$1" -verify_return_error </dev/null 2>/dev/null | openssl x509 -noout -fingerprint -sha256)" || return 1
  [ "$got" = "$want" ]; }
# nginx's networks: 0 on the network, 1 not on it, 2 the observation itself failed (never read as "not on it").
nginx_on() { local j; j="$(d inspect -f '{{json .NetworkSettings.Networks}}' nginx)" || return 2; grep -q "\"$1\"" <<<"$j"; }
nginx_ok() { timeout 20 docker exec nginx nginx -t >/dev/null 2>&1; }
app_running() { local o; o="$(d ps --filter status=running --format '{{.Names}}')" || return 2; grep -Fxq -- "$APP" <<<"$o"; }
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
  local rc=$? ok=1 n
  trap - ERR EXIT
  if [ "$STAGE" -ge 1 ]; then
    say "restoring the baseline (exit $rc, stage $STAGE)"
    [ "$STAGE" -ge 4 ] && { rm -f -- "$LOGROTATE" || ok=0; }
    [ "$STAGE" -ge 3 ] && { { cat "$RUN/live.json.orig" > "$COMPOSE" && [ "$(sha "$COMPOSE")" = "$COMPOSE_SHA" ]; } || ok=0; }
    [ "$STAGE" -ge 2 ] && { { put_inode "$CONF" "$RUN/conf.orig" && [ "$(sha "$CONF")" = "$FROM_SHA" ]; } || ok=0; }
    if [ "$ok" = 1 ] && nginx_ok && timeout 30 docker exec nginx nginx -s reload >/dev/null 2>&1; then :; else ok=0; fi
    if [ "$MODE" = stage ]; then
      d network disconnect "$NET" nginx >/dev/null 2>&1 || true
      n=0; nginx_on "$NET" || n=$?; [ "$n" = 1 ] || ok=0                  # must be proven off the network (2 = could not observe)
    fi
    sleep 2
    if [ "$ok" = 1 ] && [ "$(sha "$CONF")" = "$FROM_SHA" ] && smoke_other && [ "$(at sophomores.co /)" = 404 ]; then say "RESTORED: conf bytes back in the same inode, nginx reloaded, network state proven, live.json bytes; preview and hideaway answer as before, apex answers 404"
    else say "FAILED: THE RESTORE DID NOT COMPLETE. Recovery commands are in $RECEIPT"; fi
  fi
  exit "$rc"
}

# --- preconditions ----------------------------------------------------------------------------------------------
[ "$(id -u)" = 0 ] || { echo "vhosts: FAIL: run as root"; exit 1; }
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then echo "vhosts: FAIL: certbot window (02:30-03:30 KST)"; exit 1; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then echo "vhosts: FAIL: backup window (04:10-04:50 KST)"; exit 1; fi
if [ "$MODE" != check ]; then
  install -d -m 700 "$OPS"; mkdir -m 700 "$RUN" || { echo "vhosts: FAIL: run folder exists"; exit 1; }; sync -- "$OPS"
  exec 8>/run/lock/sophomores-preview.lock 9>/run/lock/hideaway-nginx-tls.lock
  flock -w 60 8 || die "preview lock busy"
  flock -w 60 9 || die "TLS lock busy"
fi
[ "$(d inspect -f '{{.State.Running}}' nginx)" = true ] || die "nginx is not running"
{ [ -f "$CONF" ] && [ ! -L "$CONF" ]; } || die "$CONF is not a regular file"
nginx_ok || die "nginx -t fails before any change"
smoke_other || die "preview or hideaway do not answer as expected before the change; nothing touched"
if [ "$MODE" = open ]; then
  FROM_SHA="$STAGED_SHA"; TARGET="$SRC/nginx/sophomores-public.c-baseline.conf"; WANT_SHA="$FULL_SHA"   # C's reviewed blob, kept apart from later edits
  [ "$(sha "$CONF")" = "$STAGED_SHA" ] || die "the vhost file is not the reviewed STAGED file: run the stage step first"
  [ "$(sha "$TARGET")" = "$FULL_SHA" ] || die "the repo's full vhost file is not the reviewed file"
  n=0; nginx_on "$NET" || n=$?; [ "$n" = 0 ] || die "nginx is not on $NET (observation code $n)"
  rc=0; app_running || rc=$?; [ "$rc" = 0 ] || die "$APP is not running (code $rc): deploy it first"
  # Production READY through the staged ingress, for both hosts, before anything is replaced.
  [ "$(at sophomores.co /api/health/ready)" = 200 ] || die "apex /api/health/ready is not 200 through the staged ingress"
  [ "$(at shop.sophomores.co /api/health/ready)" = 200 ] || die "shop /api/health/ready is not 200 through the staged ingress"
else
  FROM_SHA="$PLACEHOLDER_SHA"; TARGET="$SRC/nginx/sophomores-public-staged.conf"; WANT_SHA="$STAGED_SHA"
  [ "$(sha "$CONF")" = "$PLACEHOLDER_SHA" ] || die "sophomores-public.conf is not the reviewed placeholder baseline"
  [ "$(sha "$TARGET")" = "$STAGED_SHA" ] || die "the repo's staged vhost file is not the reviewed file"
  [ "$(sha "$COMPOSE")" = "$COMPOSE_SHA" ] || die "live.json is not the reviewed baseline"
  [ "$(d network inspect -f '{{.Internal}}' "$NET")" = true ] || die "$NET is missing or not internal (installer B first)"
  n=0; nginx_on "$NET" || n=$?; [ "$n" = 1 ] || die "nginx is already on $NET or the observation failed (code $n)"
  for f in "$LOGDIR"/sophomores-production-apex.access.log "$LOGDIR"/sophomores-production-www.access.log "$LOGDIR"/sophomores-production-shop.access.log "$LOGROTATE"; do [ ! -e "$f" ] || die "$f already exists"; done
  [ -d "$LOGDIR" ] || die "$LOGDIR is missing"
  [ "$(at sophomores.co /)" = 404 ] && [ "$(at shop.sophomores.co /)" = 404 ] || die "apex and shop do not answer 404 before the change"
  fmt="$(grep '^log_format sophomores_prod ' "$SRC/nginx/sophomores-public-staged.conf")" || die "the staged conf has no sophomores_prod log_format"
  if grep -q -E 'request_uri|\$args|query_string|http_referer' <<<"$fmt"; then die "the access log format would record a query string or referer"; fi
  python3 - "$COMPOSE" <<'PY' || die "live.json cannot take the new network"
import json, sys
d = json.load(open(sys.argv[1]))
if "productionnet" in d["networks"] or "productionnet" in d["services"]["nginx"]["networks"]: sys.exit("already present")
PY
fi
cert_ok sophomores.co sophomores-wave1 && cert_ok www.sophomores.co sophomores-wave1 && cert_ok shop.sophomores.co shop.sophomores.co || die "a served certificate is not the one on disk"
if [ "$MODE" = check ]; then say "CHECK PASS (stage): baselines match, $NET internal, nginx -t ok, preview/hideaway answer, certs match; would connect nginx to $NET, install the STAGED vhosts (health paths only, everything else 404), add the network to live.json and a logrotate drop-in. Nothing changed."; exit 0; fi

# --- every file that will be replaced is copied and fsynced BEFORE the first change -------------------------------------
INO_BEFORE="$(stat -c %i "$CONF")"
cp -p "$CONF" "$RUN/conf.orig"; cp -p "$COMPOSE" "$RUN/live.json.orig"
sync -- "$RUN/conf.orig" "$RUN/live.json.orig"; sync -- "$RUN"
[ "$(sha "$RUN/conf.orig")" = "$FROM_SHA" ] && [ "$(sha "$RUN/live.json.orig")" = "$(sha "$COMPOSE")" ] || die "baseline copies do not match"
if [ "$MODE" = stage ]; then
  python3 - "$RUN/live.json.orig" "$RUN/live.json.new" "$NET" <<'PY' || die "the live.json edit could not be built"
import json, sys
src, dst, net = sys.argv[1:]
d = json.load(open(src)); old = json.loads(json.dumps(d))
d["networks"]["productionnet"] = {"external": True, "name": net}
d["services"]["nginx"]["networks"]["productionnet"] = {}
chk = json.loads(json.dumps(d)); del chk["networks"]["productionnet"]; del chk["services"]["nginx"]["networks"]["productionnet"]
if chk != old: sys.exit("more than the two keys changed")
open(dst, "w").write(json.dumps(d, indent=2) + "\n")
PY
  timeout 60 docker compose -p theestate -f "$RUN/live.json.new" config -q || die "compose rejects the new live.json"
fi
{
  echo "MANUAL RECOVERY (if this run dies; run as root, in this order; all files are in $RUN):"
  echo "  1. cat $RUN/conf.orig > $CONF            # same inode: do NOT use cp -f/mv"
  echo "  2. docker exec nginx nginx -t && docker exec nginx nginx -s reload"
  [ "$MODE" = stage ] && { echo "  3. cat $RUN/live.json.orig > $COMPOSE"; echo "  4. docker network disconnect $NET nginx"; echo "  5. rm -f $LOGROTATE"; }
  echo "  verify: curl -s -o /dev/null -w '%{http_code}' --resolve sophomores.co:443:127.0.0.1 https://sophomores.co/   (404 expected after a stage recovery; the staged answer after an open recovery)"
} | tee -a "$RECEIPT" >/dev/null
sync -- "$RECEIPT"; sed -n '1,8p' "$RECEIPT"

# --- change: the intent is recorded before each mutation -------------------------------------------------------------
trap restore ERR EXIT
if [ "$MODE" = stage ]; then STAGE=1; d network connect "$NET" nginx; fi
STAGE=2; put_inode "$CONF" "$TARGET"
nginx_ok || die "nginx -t fails with the new vhosts"
timeout 30 docker exec nginx nginx -s reload || die "nginx reload failed"
sleep 2
if [ "$MODE" = stage ]; then
  STAGE=3; cat "$RUN/live.json.new" > "$COMPOSE"
  timeout 60 docker compose -p theestate -f "$COMPOSE" config -q || die "compose rejects the installed live.json"
  STAGE=4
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
  chmod 644 "$LOGROTATE"
fi

# --- verify ----------------------------------------------------------------------------------------------------
[ "$(sha "$CONF")" = "$WANT_SHA" ] || die "the installed vhost file is not the reviewed file"
[ "$(stat -c %i "$CONF")" = "$INO_BEFORE" ] || die "the vhost file changed inode"
if [ "$MODE" = stage ]; then
  [ "$(code --max-redirs 0 http://127.0.0.1/ -H 'Host: sophomores.co')" = 308 ] || die "port 80 does not answer 308 for sophomores.co"
  [ "$(at sophomores.co /)" = 404 ] && [ "$(at shop.sophomores.co /)" = 404 ] && [ "$(at www.sophomores.co /)" = 404 ] || die "staged hosts must answer 404 for everything but health"
  hc="$(at sophomores.co /api/health)"; rc=0; app_running || rc=$?; [ "$rc" != 2 ] || die "cannot list running containers"; if [ "$rc" = 0 ]; then [ "$hc" = 200 ] || die "the app is running but /api/health answers $hc"; else [ "$hc" = 502 ] || die "/api/health answers $hc, not 502, with the app absent"; fi
  nginx_on "$NET" || die "nginx is not on $NET"
else
  for h in sophomores.co shop.sophomores.co; do
    c="$(at "$h" /)"; case "$c" in 200|301|302|307|308) ;; *) die "$h answers $c, not an app response: back to the staged file" ;; esac
  done
  [ "$(at www.sophomores.co /x?y=1)" = 301 ] || die "www does not answer 301"
  [ "$(curl -s -o /dev/null -w '%{redirect_url}' --resolve www.sophomores.co:443:127.0.0.1 https://www.sophomores.co/x?y=1)" = "https://sophomores.co/x?y=1" ] || die "www does not redirect to the apex with its path and query"
fi
cert_ok sophomores.co sophomores-wave1 && cert_ok www.sophomores.co sophomores-wave1 && cert_ok shop.sophomores.co shop.sophomores.co || die "a served certificate changed"
smoke_other || die "preview or hideaway changed after the change"
for n in apex www shop; do [ -s "$LOGDIR/sophomores-production-$n.access.log" ] || die "the $n access log is empty after a request"; done
trap - ERR EXIT
if [ "$MODE" = stage ]; then say "PASS (stage): nginx on $NET; apex/shop/www answer 404 except /api/health (app: $([ "$rc" = 0 ] && echo running || echo absent)); per-host logs, logrotate, live.json done; preview/hideaway unchanged"
else say "PASS (open): apex/shop proxied to the app, www 301 to the apex; certificates, preview and hideaway unchanged; staged file kept in $RUN/conf.orig"; fi
say "receipt: $RECEIPT; baselines: $RUN/conf.orig, $RUN/live.json.orig"
