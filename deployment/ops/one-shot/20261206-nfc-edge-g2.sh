#!/bin/bash
# NFC edge G2 (follow-up to installer G, 20261206-nfc-edge.sh; the 6 Dec sentinel run found one log hit).
# Replaces two files in their own inodes (single-file bind mounts), then nginx -t and one reload:
#   - sophomores-public.conf (G's file, live since 6 Dec 15:36 KST) with G2's:
#       - an http-level access_log pair. Servers WITHOUT their own access_log (the retired Hideaway servers, including the
#         default_server for unknown hosts, and the preview servers) keep nginx's default for non-NFC requests
#         (access.log, combined) and log NFC-class targets class-only to the NFC log. Before, an NFC target sent to an
#         unknown host was logged with its full request line and referrer;
#       - .glb in the static-file cache lists (swr under /assets/);
#   - sophomores-preview.conf (c53ce595, the combined install) with G2's: both preview servers refuse every NFC class
#     with an empty no-store 400 before any location or redirect, like the production hosts (the port-80 redirect
#     reflected the raw target).
# Plus a logrotate drop-in for access.log (daily, 30 kept, the production drop-in's options); no rule covered it. Both it
# and the production drop-in (installer C's, never rotated: logrotate skips a group-writable folder without "su") carry
# "su root root": the log folder is deploy:deploy 0775 and the logs root:root 0644, so rotating as deploy cannot truncate
# them (proved with real rotations, 6 Dec), and deploy already has unrestricted sudo, so root adds no privilege.
# The effective access logging of the whole configuration is checked by nfc-log-check.py: before the change against the
# candidates, after it against the live nginx -T.
# Accepted residuals (coordinator, 6 Dec): the Hideaway servers' error_log (the global one) records a request line if
# their upstream fails, and their port-80 default server redirects to hideawayseoul.com with the target. Their file
# (production.conf) is not in this repository.
# NFC_TAP_ENABLED stays 0. Both replaced files are copied and fsynced BEFORE the change; the receipt prints the manual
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
PCONF=/var/lib/sophomores-ops/preview-vps-20261015/sophomores-preview.conf
PBASE_SHA=c53ce595826fb80683df4303e22718e9d8034532d858ca0cc777f80452c500cb  # the combined preview install (5 Dec)
PNEW_SHA=c8a5e591255a4752a8dcd77984d27f33afa55829cb7afc09b3403211f9f029c7
LOGDIR=/home/deploy/thehideaway/nginx/logs
NFCLOG="$LOGDIR/sophomores-production-nfc.access.log"
OPS=/var/lib/sophomores-ops/nfc-edge-g2-20261206
LOGROTATE=/etc/logrotate.d/sophomores-nginx-default
PRODLR=/etc/logrotate.d/sophomores-production-nginx
PRODLR_BASE=5eff6ebaf953f90ab6ac210af835610da71950553d9d4e124fef8e84a8449d08   # installer C's drop-in (no su)
ACCESS="$LOGDIR/access.log"   # /var/log/nginx/access.log in the container
RUN="$OPS/run-$(date -u +%Y%m%dT%H%M%SZ)"
RECEIPT="$RUN/receipt.txt"
MODE=check
case "${1:-}" in ""|--check) ;; --apply) MODE=apply ;; *) echo "nfc-edge-g2: FAIL: only --check or --apply"; exit 1 ;; esac
CHANGED=0
LR_MADE=0
PRODLR_MADE=0
START_UTC="$(date -u +%Y-%m-%dT%H:%M:%SZ)"; START_LOCAL="$(date '+%Y-%m-%d %H:%M:%S')"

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
# lr_check <file> <label>: logrotate -d must exit 0 AND print no "error" or "skipping" line (it exits 0 while skipping).
lr_check() {
  local out="$RUN/logrotate-debug-$2.txt"
  logrotate -d "$1" >"$out" 2>&1 || die "logrotate -d rejects the $2 drop-in ($out)"
  ! grep -qiE '(^|[^a-z])(error|skipping)' "$out" || die "logrotate -d reports an error or a skipped log for the $2 drop-in ($out)"
  grep -q '^considering log ' "$out" || die "logrotate -d considered no log for the $2 drop-in ($out)"
}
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
    { put_inode "$PCONF" "$RUN/preview.conf.orig" && [ "$(sha "$PCONF")" = "$PBASE_SHA" ]; } || ok=0
    if [ "$LR_MADE" = 1 ]; then rm -f -- "$LOGROTATE" || ok=0; fi
    if [ "$PRODLR_MADE" = 1 ]; then { install -m 644 -o root -g root "$RUN/prod-logrotate.orig" "$PRODLR" && [ "$(sha "$PRODLR")" = "$PRODLR_BASE" ]; } || ok=0; fi
    if [ "$ok" = 1 ] && nginx_ok && timeout 30 docker exec nginx nginx -s reload >/dev/null 2>&1; then :; else ok=0; fi
    sleep 2
    if [ "$ok" = 1 ] && smoke_prod && smoke_other; then say "RESTORED: both baselines in their inodes, drop-in removed, nginx reloaded; production, preview and hideaway answer as before"
    else say "FAILED: THE RESTORE DID NOT COMPLETE. Recovery commands are in $RECEIPT"; fi
  fi
  exit "$rc"
}
# sinks <pattern>: every place an NFC target could be written, read after the probes. Each read must succeed; prints the
# number of matching lines. Regular files under the nginx log folder, the docker logs of every running container since
# the start (nginx, the apps, the Hideaway holder that answers unknown hosts), and the journal since the start.
# Each inventory is listed into a file first and its exit status checked; an inventory missing a required member (the
# access and NFC logs; the nginx and production app containers) or an empty journal fails, so a failed or partial
# listing can never read as "no hits". A container with log driver "none" stores nothing and is skipped with a note
# (nolog:<name>); nginx and the production app must have readable logs.
sinks() {
  local pat="$1" total=0 c rc name f n drv gone
  find "$LOGDIR" -type f -print0 >"$RUN/sink-files.lst" || { echo "unlisted:$LOGDIR"; return 1; }
  for f in "$ACCESS" "$NFCLOG"; do grep -qzxF -- "$f" "$RUN/sink-files.lst" || { echo "missing:$f"; return 1; }; done
  n=0
  while IFS= read -r -d '' f; do
    rc=0; c="$(grep -cE -- "$pat" "$f")" || rc=$?
    { [ "$rc" = 0 ] || [ "$rc" = 1 ]; } || { echo "unreadable:$f"; return 1; }
    total=$((total + c)); n=$((n + 1))
  done <"$RUN/sink-files.lst"
  [ "$n" -ge 2 ] || { echo "empty:$LOGDIR"; return 1; }
  d ps --format '{{.Names}}' >"$RUN/sink-containers.lst" || { echo "unlisted:containers"; return 1; }
  for name in nginx sophomores-production-app; do grep -qxF -- "$name" "$RUN/sink-containers.lst" || { echo "missing:container:$name"; return 1; }; done
  while IFS= read -r name; do
    # A container whose log driver is "none" stores no log at all (docker logs cannot read it): not a sink. The driver
    # must itself be read; the required containers must have a readable log.
    if ! drv="$(d inspect -f '{{.HostConfig.LogConfig.Type}}' "$name")"; then
      # A short-lived container (the key-grant tick each minute, run with --rm) can end between the listing and here.
      # Only a container that provably no longer exists is skipped; a required one never is.
      case "$name" in nginx|sophomores-production-app) echo "unreadable:driver:$name"; return 1 ;; esac
      gone="$(d ps -a -q --filter "name=^${name}\$")" || { echo "unreadable:driver:$name"; return 1; }
      [ -z "$gone" ] || { echo "unreadable:driver:$name"; return 1; }
      echo "nfc-edge-g2: sink gone:$name (ended during the scan)" | tee -a "$RECEIPT" >&2
      continue
    fi
    if [ "$drv" = none ]; then
      case "$name" in nginx|sophomores-production-app) echo "nolog-required:$name"; return 1 ;; esac
      echo "nfc-edge-g2: sink nolog:$name (log driver none: stores nothing)" | tee -a "$RECEIPT" >&2
      continue
    fi
    if ! d logs --since "$START_UTC" "$name" >"$RUN/sink.log" 2>&1; then
      case "$name" in nginx|sophomores-production-app) echo "unreadable:docker:$name"; return 1 ;; esac
      gone="$(d ps -a -q --filter "name=^${name}\$")" || { echo "unreadable:docker:$name"; return 1; }
      [ -z "$gone" ] || { echo "unreadable:docker:$name"; return 1; }
      echo "nfc-edge-g2: sink gone:$name (ended during the scan)" | tee -a "$RECEIPT" >&2
      continue
    fi
    rc=0; c="$(grep -cE -- "$pat" "$RUN/sink.log")" || rc=$?
    { [ "$rc" = 0 ] || [ "$rc" = 1 ]; } || { echo "unreadable:docker:$name"; return 1; }
    total=$((total + c))
  done <"$RUN/sink-containers.lst"
  journalctl --since "$START_LOCAL" -o cat --no-pager >"$RUN/sink.log" 2>&1 || { echo "unreadable:journal"; return 1; }
  # This run itself writes to the journal (sudo, the key-grant timer each minute): nothing listed means nothing was read.
  { [ -s "$RUN/sink.log" ] && ! grep -qxF -- '-- No entries --' "$RUN/sink.log"; } || { echo "empty:journal"; return 1; }
  rc=0; c="$(grep -cE -- "$pat" "$RUN/sink.log")" || rc=$?
  { [ "$rc" = 0 ] || [ "$rc" = 1 ]; } || { echo "unreadable:journal"; return 1; }
  rm -f "$RUN/sink.log" "$RUN/sink-files.lst" "$RUN/sink-containers.lst"
  echo "$((total + c))"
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
PTARGET="$SRC/sophomores-preview.conf"
[ "$(d inspect -f '{{.State.Running}}' nginx)" = true ] || die "nginx is not running"
for f in "$CONF" "$PCONF"; do { [ -f "$f" ] && [ ! -L "$f" ]; } || die "$f is not a regular file"; done
[ "$(sha "$CONF")" = "$BASE_SHA" ] || die "the live vhost file is not installer G's reviewed file"
[ "$(sha "$TARGET")" = "$NEW_SHA" ] || die "the repo's vhost file is not the reviewed G2 file"
[ "$(sha "$PCONF")" = "$PBASE_SHA" ] || die "the live preview file is not the combined install's reviewed file"
[ "$(sha "$PTARGET")" = "$PNEW_SHA" ] || die "the repo's preview file is not the reviewed G2 file"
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
# everything else uses the container's global error_log, which must not be at info or debug.
timeout 20 docker exec nginx nginx -T >"$RUN/nginx-T.before" 2>/dev/null || die "nginx -T failed"
if grep -qE '^[[:space:]]*error_log[[:space:]].*[[:space:]](info|debug);' "$RUN/nginx-T.before"; then die "an error_log is at info or debug: pre-routing failures would record request lines"; fi
# The effective access logging as it will be: the live configuration with both candidates in place of their files.
python3 "$SRC/one-shot/nfc-log-check.py" "$RUN/nginx-T.before" \
  "/etc/nginx/sites-enabled/sophomores-public.conf=$TARGET" "/etc/nginx/sites-enabled/sophomores-preview.conf=$PTARGET" |
  tee -a "$RECEIPT" || die "the configuration after the change could still log an NFC target (above)"
[ -d "$LOGDIR" ] || die "$LOGDIR is missing"
{ [ -f "$PRODLR" ] && [ ! -L "$PRODLR" ] && [ "$(sha "$PRODLR")" = "$PRODLR_BASE" ]; } || die "the production logrotate drop-in is not installer C's reviewed file"
# logrotate: no rule may already name access.log (a duplicate entry stops logrotate for every rule).
{ [ -f "$ACCESS" ] && [ ! -L "$ACCESS" ]; } || die "$ACCESS is not a regular file"
[ ! -e "$LOGROTATE" ] || die "$LOGROTATE already exists"
if grep -rqsE '(^|[[:space:]/])access\.log([[:space:]{]|$)|nginx/logs/\*' /etc/logrotate.conf /etc/logrotate.d/; then die "a logrotate rule already names access.log"; fi
cat > "$RUN/logrotate.candidate" <<LR
$ACCESS {
    su root root
    daily
    rotate 30
    compress
    delaycompress
    missingok
    notifempty
    copytruncate
}
LR
lr_check "$RUN/logrotate.candidate" new
# The production drop-in, repaired: installer C's bytes with "su root root" as the stanza's first line.
sed '1a\    su root root' "$PRODLR" >"$RUN/prod-logrotate.candidate"
[ "$(sed -n '2p' "$RUN/prod-logrotate.candidate")" = "    su root root" ] && [ "$(grep -c . "$RUN/prod-logrotate.candidate")" = "$(( $(grep -c . "$PRODLR") + 1 ))" ] ||
  die "the repaired production drop-in was not built as expected"
lr_check "$RUN/prod-logrotate.candidate" production
# copytruncate copies the file before truncating it: room for a copy plus 1 GiB.
need=$(( $(stat -c %s "$ACCESS") / 1024 + 1048576 )); avail="$(df -Pk "$LOGDIR" | awk 'NR == 2 {print $4}')"
[ "$avail" -ge "$need" ] || die "not enough room under $LOGDIR for the first rotation (${avail} KiB free, need ${need})"
if [ "$MODE" = check ]; then say "CHECK PASS: baselines are G's vhost file and the combined preview file; repo files are the reviewed G2 files; nginx -t ok; production/preview/hideaway answer; doc pattern and NFC log format checked; the effective access logging after the change records no NFC target; both logrotate drop-ins (new, and the production one repaired) pass logrotate -d with no error or skip; nothing else names access.log. Nothing changed."; exit 0; fi

# --- the replaced files are copied and fsynced BEFORE the change ----------------------------------------------------
INO_BEFORE="$(stat -c %i "$CONF")"; PINO_BEFORE="$(stat -c %i "$PCONF")"
cp -p "$CONF" "$RUN/conf.orig"; cp -p "$PCONF" "$RUN/preview.conf.orig"; cp -p "$PRODLR" "$RUN/prod-logrotate.orig"
sync -- "$RUN/conf.orig" "$RUN/preview.conf.orig" "$RUN/prod-logrotate.orig"; sync -- "$RUN"
[ "$(sha "$RUN/prod-logrotate.orig")" = "$PRODLR_BASE" ] || die "the production drop-in copy does not match"
[ "$(sha "$RUN/conf.orig")" = "$BASE_SHA" ] && [ "$(sha "$RUN/preview.conf.orig")" = "$PBASE_SHA" ] || die "a baseline copy does not match"
{
  echo "MANUAL RECOVERY (if this run dies; root; all files are in $RUN):"
  echo "  1. cat $RUN/conf.orig > $CONF            # same inode: do NOT use cp -f/mv"
  echo "  2. cat $RUN/preview.conf.orig > $PCONF   # same inode"
  echo "  3. docker exec nginx nginx -t && docker exec nginx nginx -s reload"
  echo "  4. rm -f $LOGROTATE; install -m 644 $RUN/prod-logrotate.orig $PRODLR"
  echo "  verify: curl -s -o /dev/null -w '%{http_code}' --resolve sophomores.co:443:127.0.0.1 https://sophomores.co/api/health   (200)"
} | tee -a "$RECEIPT" >/dev/null
sync -- "$RECEIPT"; sed -n '1,6p' "$RECEIPT"

# --- change ----------------------------------------------------------------------------------------------------------
trap restore ERR EXIT
CHANGED=1; put_inode "$CONF" "$TARGET"; put_inode "$PCONF" "$PTARGET"
nginx_ok || die "nginx -t fails with the G2 files"
timeout 30 docker exec nginx nginx -s reload || die "nginx reload failed"
sleep 2
LR_MADE=1; install -m 644 -o root -g root "$RUN/logrotate.candidate" "$LOGROTATE"
PRODLR_MADE=1; install -m 644 -o root -g root "$RUN/prod-logrotate.candidate" "$PRODLR"

# --- verify (synthetic values only, fresh for this run; never a real card) -------------------------------------------
[ "$(sha "$CONF")" = "$NEW_SHA" ] && [ "$(sha "$PCONF")" = "$PNEW_SHA" ] || die "an installed file is not the reviewed file"
[ "$(stat -c %i "$CONF")" = "$INO_BEFORE" ] && [ "$(stat -c %i "$PCONF")" = "$PINO_BEFORE" ] || die "an installed file changed inode"
smoke_prod || die "production does not answer as before"
smoke_other || die "preview or hideaway changed"
timeout 20 docker exec nginx nginx -T >"$RUN/nginx-T.after" 2>/dev/null || die "nginx -T failed after the change"
python3 "$SRC/one-shot/nfc-log-check.py" "$RUN/nginx-T.after" | tee -a "$RECEIPT" || die "the live configuration could log an NFC target (above)"
hex() { od -An -N"$1" -tx1 /dev/urandom | tr -d ' \n' | tr a-f A-F; }
REF="Zg$(od -An -N64 -tx1 /dev/urandom | tr -d ' \n' | tr -dc 'a-z0-9' | head -c 19)A"; PICC="$(hex 16)"; CMAC="$(hex 8)"
{ [ "${#REF}" = 22 ] && [ "${#PICC}" = 32 ] && [ "${#CMAC}" = 16 ]; } || die "could not make synthetic values"
SENT="$REF|$PICC|$(printf '%s' "$PICC" | tr A-F a-f)|$CMAC"
T="/nfc/$REF?picc=$PICC&cmac=$CMAC"
[ "$(raw https sophomores.co "//nfc/$REF")" = "400 0 1 0" ] || die "a noncanonical apex target is not an empty no-store 400"
[ "$(raw https sophomores.co "/%6efc/$REF")" = "400 0 1 0" ] || die "an encoded apex target is not an empty no-store 400"
[ "$(raw https sophomores.co "/\\nfc/$REF")" = "400 0 1 0" ] || die "a backslash apex target is not an empty no-store 400"
[ "$(raw http sophomores.co "$T")" = "400 0 1 0" ] || die "a plain-HTTP tap is not an empty no-store 400"
[ "$(raw https www.sophomores.co "$T")" = "400 0 1 0" ] || die "a www tap is not an empty no-store 400"
[ "$(raw https shop.sophomores.co "$T")" = "400 0 1 0" ] || die "a shop tap is not an empty no-store 400"
[ "$(raw https preview.sophomores.co "$T")" = "400 0 1 0" ] || die "a preview tap is not an empty no-store 400"
[ "$(raw http preview.sophomores.co "$T")" = "400 0 1 0" ] || die "a plain-HTTP preview tap is not an empty no-store 400 (the redirect would reflect it)"
[ "$(raw https shop.preview.sophomores.co "/nfc/confirm/$REF")" = "400 0 1 0" ] || die "a shop.preview document is not an empty no-store 400"
# Positive evidence the tap reached the app: with NFC off it answers 303 to /nfc/confirm/unavailable (route.ts).
st="$(curl -s --max-time 10 --path-as-is --resolve sophomores.co:443:127.0.0.1 -o /dev/null -D "$RUN/tap.head" -w '%{http_code}' --request-target "$T" https://sophomores.co/)" || st=000
loc="$(sed -nE 's/^[Ll]ocation: ([^[:cntrl:]]*).*$/\1/p' "$RUN/tap.head" | head -1)"
[ "$st" = 303 ] && [[ "$loc" =~ ^(https://sophomores\.co)?/nfc/confirm/unavailable$ ]] || die "the canonical tap did not reach the app (status $st)"
# An early rejection (an invalid header line after an NFC request line) must be refused.
early="$(printf 'GET %s HTTP/1.1\r\nHost: sophomores.co\r\nInvalid header line\r\nConnection: close\r\n\r\n' "$T" |
  timeout 10 bash -c 'exec 3<>/dev/tcp/127.0.0.1/80; cat >&3; head -c 12 <&3' 2>/dev/null || true)"
case "$early" in "HTTP/1.1 4"*) ;; "") die "an invalid request got no answer (transport failure)" ;; *) die "an invalid request was not refused" ;; esac
# The gap G2 closes: an NFC target sent to an unknown host reaches the default server (the retired Hideaway site). It
# must be answered with a refusal (that server proxies to the holder, which answers 503), never a success or a redirect,
# and logged class-only. The probe uses its own method so its NFC log line is told apart from any concurrent request.
U=nfc-g2.invalid; P2="/g2-probe-$(basename "$RUN")"
n0="$(wc -l < "$NFCLOG")"
ust="$(curl -sk --max-time 10 --path-as-is --resolve "$U:443:127.0.0.1" -X NFCGTWOPROBE -o "$RUN/u.body" -D "$RUN/u.head" -w '%{http_code}' \
  --request-target "$T" "https://$U/")" || ust=000
case "$ust" in 400|401|403|404|405|421|444|501|503) ;; 000) die "the unknown-host probe got no answer (transport failure)" ;; *) die "the unknown-host probe was answered $ust, not refused" ;; esac
! grep -qi '^location:' "$RUN/u.head" || die "the unknown-host probe was redirected"
rc=0; grep -qiE -- "$SENT" "$RUN/u.head" "$RUN/u.body" || rc=$?
[ "$rc" = 1 ] || die "the unknown-host answer carries the synthetic value, or it could not be read (grep $rc)"
pst="$(code -k --resolve "$U:443:127.0.0.1" "https://$U$P2")"
sleep 2
tail -n "+$((n0 + 1))" "$NFCLOG" | grep -qE "^[^ ]+ nfc tap NFCGTWOPROBE $ust " || die "the unknown-host probe has no class-only line in the NFC log"
grep -qF "\"GET $P2 HTTP" "$ACCESS" || die "the default server's ordinary request (answered $pst) is no longer in access.log"
# Every sink, read after all of the cases above (the probe included).
hits="$(sinks "$SENT")" || die "a sink could not be read ($hits)"
[ "$hits" = 0 ] || die "a synthetic NFC value reached a log ($hits lines)"
rm -f "$RUN/u.body" "$RUN/u.head" "$RUN/raw.body" "$RUN/raw.head"
# .glb caching (the ride-along): a 200 .glb under /assets/ is swr-cached.
gh="$(curl -s -o /dev/null -D - --max-time 15 --resolve sophomores.co:443:127.0.0.1 https://sophomores.co/assets/three/book/book-rest.glb | tr -d '\r')"
grep -qi '^cache-control: public, max-age=86400, stale-while-revalidate=604800$' <<<"$gh" || die "the .glb is not swr-cached"
lr_check "$LOGROTATE" installed-new
lr_check "$PRODLR" installed-production
trap - ERR EXIT
say "PASS: G2 live (same inodes, nginx reloaded); refusals are empty no-store 400s on the production and preview hosts; the canonical tap is forwarded; an unknown-host NFC target is refused ($ust) and logged class-only; the default server's ordinary requests still reach access.log; no synthetic value in any nginx file, container log or the journal; the effective access logging records no NFC target; .glb swr-cached; $LOGROTATE installed and the production drop-in repaired (su root root; both pass logrotate -d with no error or skip)"
say "next: sudo bash $SRC/one-shot/nfc-sentinel-check.sh (NFC_TAP_ENABLED stays 0). Baselines kept: $RUN/conf.orig, $RUN/preview.conf.orig"
