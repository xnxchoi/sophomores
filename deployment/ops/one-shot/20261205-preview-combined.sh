#!/bin/bash
# Combined preview install, one window: (1) cache headers for gated static files, (2) production Better Auth cookies
# dropped at the preview ingress (njs), (3) report-only CSP on checkout and shop, (4) app log archive in deploy-swap.
# Run as root on the VPS, only on Courtney's go and after the Review-A/Review-B passes named in the branch:
#   sudo bash 20261205-preview-combined.sh <reviewed sophomores-preview.conf> <reviewed preview-cookies.js> <reviewed deploy-swap.sh>
#
# Shape (the same fail-closed pattern as 20261204-preview-assets.sh and 20261204-headers-csp.sh):
#   1. preflight: nothing is written until every check passes (windows, deploy and key-grant state, locks, file hashes,
#      live conf and container copy equal the baseline, the live compose service describes the running nginx (mounts and
#      networks), the image is pinned, js module present, readiness);
#   2. stage: new host files under this run's folder only (new paths; never a path that is already mounted); candidate
#      compose = live compose + two ro file mounts; every compose call runs with $RUN/pin.json, which pins nginx to the
#      captured image id. The live compose and the live conf are not touched;
#   3. prevalidate: `docker compose config -q` on the candidate, and `nginx -t` of the NEW conf in a one-off container
#      with the candidate mounts (nginx's pinned ipv4_address is dropped from the one-off copy only);
#   4. recreate nginx with the candidate compose (still the baseline conf), pinned to the image id; checks the mounts;
#   5. write the new conf into the live inode through one descriptor, nginx -t, reload; checks host and container bytes;
#   6. smoke per class (public, cache, cookie, proxy Cookie on every proxy location, CSP);
#   7. install the swap script (log archive) with a backup and a hash check; swap smoke.
# Any failure after the first write restores the captured bytes (conf in the same inode, live compose), recreates nginx
# pinned to the same image id, verifies the restored conf and image and baseline HTTP, and exits non-zero.
# Receipt: $RUN/receipt.txt.
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul

H=/var/lib/sophomores-ops/preview-vps-20261015/sophomores-preview.conf   # host side of the single-file bind mount
C=/etc/nginx/sites-enabled/sophomores-preview.conf                       # container side
PROJ=/var/lib/sophomores-ops/shop-https-20261202                          # compose project directory (nginx, project theestate)
LIVE_JSON="$PROJ/live.json"
MOUNTS=/var/lib/sophomores-ops/preview-nginx-20261205                     # run folders, created by this run
SWAP_DEST=/usr/local/sbin/sophomores-deploy-swap
NJS_C=/etc/nginx/njs/preview-cookies.js
MAIN_C=/etc/nginx/nginx.conf

# Baselines and targets (sha256 of the reviewed files).
BASE_SHA=9251ae34ef2e69365014b8234889a1256c464702543791a5919ecdd38a491166 # live conf after the cache install = origin/main deployment/ops/sophomores-preview.conf
NEW_SHA=c53ce595826fb80683df4303e22718e9d8034532d858ca0cc777f80452c500cb   # the combined conf (this branch)
NJS_SHA=3bcce532f79d8a68cd39557761cbacb47ca94a8223ef43591422a8d8176e8ba1   # deployment/ops/nginx/preview-cookies.js
SWAP_NEW_SHA=3fa199d8a514901acfb0d192384c9924887613ac47d47f714367bbb62f6610c4 # deployment/ops/deploy-swap.sh (this branch)
# Read on the VPS before the window: sha256sum /usr/local/sbin/sophomores-deploy-swap. The script refuses to run while
# this placeholder is unchanged, so the swap file is never replaced without a known starting point.
SWAP_BASE_SHA=68a3445c60ab41ec4a85f62da17c7629b1fbb52ecf4273ff313844a97c6b5482

RUN="$MOUNTS/run-$(date -u +%Y%m%dT%H%M%SZ)"
ORIG="$RUN/sophomores-preview.conf.orig"; RECEIPT="$RUN/receipt.txt"
LIVE_ORIG="$RUN/live.json.orig"; PIN_FILE="$RUN/pin.txt"; PIN_OVERRIDE="$RUN/pin.json"; SWAP_ORIG="$RUN/deploy-swap.orig"
NJS_STAGE="$RUN/njs/preview-cookies.js"; MAIN_STAGE="$RUN/nginx.conf"
CONF_WRITTEN=0; RECREATED=0; SWAP_WRITTEN=0; PIN_ID=""; INO_H=""; INO_C=""

say() { echo "preview-combined: $*" | tee -a "$RECEIPT" 2>/dev/null || echo "preview-combined: $*"; }
die() { say "FAIL: $*"; exit 1; }
sha() { sha256sum < "$1" | cut -d' ' -f1; }
nx() { timeout 30 docker exec nginx "$@"; }
nxi() { timeout 30 docker exec -i nginx "$@"; }
dc() { timeout 300 docker compose --project-directory "$PROJ" -p theestate -f "$@"; }
code() { curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$1"; }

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

# Host descriptor, host path and container copy of the conf all agree on $1 (sha) before a reload and after it.
conf_is() {
  local want="$1"
  [ "$(fd_ino)" = "$INO_H" ] || { say "host descriptor inode is not $INO_H"; return 1; }
  [ "$(stat -c %i "$H")" = "$INO_H" ] || { say "host pathname no longer resolves to inode $INO_H"; return 1; }
  [ "$(fd_sha)" = "$want" ] || { say "host bytes are not $want"; return 1; }
  [ "$(nx stat -c %i "$C")" = "$INO_C" ] || { say "container mounted inode is not $INO_C"; return 1; }
  [ "$(nx sha256sum "$C" | cut -d' ' -f1)" = "$want" ] || { say "container bytes are not $want"; return 1; }
}

# Compose candidate helper (python edits the JSON compose file; no text sed on it).
# $1 output file, $2 mode (live|oneoff), $3 conf file for the one-off copy (ignored in live mode).
# live: the two new ro mounts. oneoff: the same, but the conf mount points at $3 and nginx's pinned
# ipv4_address is removed, so the one-off copy cannot collide with the running container.
# The image pin is not in this file: every compose call also passes $PIN_OVERRIDE.
build_candidate() {
  python3 - "$LIVE_JSON" "$1" "$2" "$NJS_STAGE" "$MAIN_STAGE" "${3:-}" <<'PY'
import json, sys
src, dst, mode, njs, mainconf, oneoff_conf = sys.argv[1:7]
d = json.load(open(src))
svc = d["services"]["nginx"]
conf_target = "/etc/nginx/sites-enabled/sophomores-preview.conf"
vols = []
for v in svc.get("volumes", []):
    if isinstance(v, str):
        parts = v.split(":")
        target = parts[1] if len(parts) > 1 else parts[0]
    else:
        target = v.get("target")
    if target in ("/etc/nginx/njs/preview-cookies.js", "/etc/nginx/nginx.conf"):
        continue
    if mode == "oneoff" and target == conf_target:
        v = f"{oneoff_conf}:{target}:ro"
    vols.append(v)
vols.append(f"{njs}:/etc/nginx/njs/preview-cookies.js:ro")
vols.append(f"{mainconf}:/etc/nginx/nginx.conf:ro")
svc["volumes"] = vols
if mode == "oneoff":
    nets = svc.get("networks", {})
    if isinstance(nets, dict):
        for n in nets.values():
            if isinstance(n, dict):
                n.pop("ipv4_address", None)
json.dump(d, open(dst, "w"), indent=2)
PY
}

# Live compose service against the running container, before any write. Refuses on any mismatch of: the compose mounts
# (type, source, target, read-only) against the running nginx's mounts (both ways, tmpfs ignored, so an extra runtime
# bind or volume refuses); the conf mount being the host conf path; the networks by real name; the static ingress IP
# of each network against the container's address on it; the compose service's network list against the container's.
live_matches_running() {
  dc "$LIVE_JSON" config --format json > "$RUN/live.normalized.json" 2>"$RUN/live.normalized.err" || return 1
  docker inspect nginx > "$RUN/inspect.json" || return 1
  python3 - "$RUN/live.normalized.json" "$RUN/inspect.json" "$H" "$C" <<'PY'
import json, os, sys
cfg = json.load(open(sys.argv[1])); ins = json.load(open(sys.argv[2]))[0]
host_conf, cont_conf = sys.argv[3], sys.argv[4]
svc = cfg["services"]["nginx"]
ok = True
def bad(msg):
    global ok
    print("MISMATCH " + msg); ok = False
# mounts, both directions
want = {}
for v in svc.get("volumes", []):
    typ = v.get("type", "volume")
    src = os.path.realpath(v["source"]) if typ == "bind" else v.get("source")
    want[v["target"]] = (typ, src, bool(v.get("read_only", False)))
have = {}
for m in ins.get("Mounts", []):
    typ = m.get("Type")
    if typ == "tmpfs":
        continue
    src = os.path.realpath(m["Source"]) if typ == "bind" else m.get("Name")
    have[m["Destination"]] = (typ, src, not m.get("RW", True))
for tgt in sorted(set(want) | set(have)):
    if tgt not in have:
        bad("compose mount missing at runtime: " + tgt)
    elif tgt not in want:
        bad("extra runtime mount not in compose: " + tgt)
    elif want[tgt] != have[tgt]:
        bad("mount differs at " + tgt + ": compose %s runtime %s" % (want[tgt], have[tgt]))
conf = want.get(cont_conf)
if not conf or conf[0] != "bind" or conf[1] != os.path.realpath(host_conf):
    bad("the compose conf mount is not the host conf bind")
# networks: real names, static IPs, membership
top = cfg.get("networks", {})
nets = svc.get("networks", {})
items = nets.items() if isinstance(nets, dict) else [(k, {}) for k in nets]
compose_nets = {}
for key, cfgnet in items:
    name = top.get(key, {}).get("name", key)
    compose_nets[name] = (cfgnet or {}).get("ipv4_address")
running = ins.get("NetworkSettings", {}).get("Networks", {})
if set(compose_nets) != set(running):
    bad("networks: compose %s running %s" % (sorted(compose_nets), sorted(running)))
INGRESS = "sophomores-review-ingress"
INGRESS_PIN = "172.29.13.2"  # pin-nginx-ingress.sh; read live: nginx holds this address on the ingress network
if INGRESS not in compose_nets or compose_nets[INGRESS] != INGRESS_PIN:
    bad("compose must declare %s with pin %s" % (INGRESS, INGRESS_PIN))
if INGRESS not in running or running[INGRESS].get("IPAddress") != INGRESS_PIN:
    bad("the running nginx must hold %s on %s" % (INGRESS_PIN, INGRESS))
for name, ip in compose_nets.items():
    # the ingress network must carry the configured pin (pin-nginx-ingress.sh sets it), and the container must hold
    # exactly that address on it; other networks have no established pins, so an address is compared only where one is
    # declared. Membership parity is checked above on every network.
    if name == INGRESS and not ip:
        bad("no configured ipv4_address (pin) in compose for " + INGRESS); continue
    if name not in running:
        continue
    if ip and running[name].get("IPAddress") != ip:
        bad("static IP on %s: compose pin %s running %s" % (name, ip, running[name].get("IPAddress")))
sys.exit(0 if ok else 1)
PY
}

# Every proxy_pass location of the preview conf (only that file's section of nginx -T, not every vhost) sends exactly the
# filtered Cookie variable, and an explicit empty Cookie only on the /ar location. Full-line comments are dropped first.
proxy_cookie_ok() {
  local dump
  dump="$(nx nginx -T 2>/dev/null)" || return 1
  printf '%s\n' "$dump" | python3 -c '
import re, sys
target = sys.argv[1]
text = sys.stdin.read()
parts = re.split(r"^# configuration file (.+):$", text, flags=re.M)
section = None
for i in range(1, len(parts), 2):
    if parts[i] == target:
        section = parts[i + 1]
if section is None:
    print("no nginx -T section for " + target); sys.exit(1)
section = re.sub(r"^\s*#.*$", "", section, flags=re.M)
n = 0; bad = []
for m in re.finditer(r"\blocation\b[^{;]*\{", section):
    depth = 1; i = m.end()
    while i < len(section) and depth:
        if section[i] == "{": depth += 1
        elif section[i] == "}": depth -= 1
        i += 1
    body = section[m.end():i - 1]
    if "proxy_pass" not in body:
        continue
    n += 1
    head = m.group(0).strip()
    values = re.findall(r"^\s*proxy_set_header\s+Cookie\s+(.+?);\s*$", body, re.M)
    if len(values) != 1:
        bad.append("%d Cookie headers: %s" % (len(values), head[:90])); continue
    v = values[0].strip()
    if re.search(r"\s/ar(?:[\s(|$]|$)", " " + head + " ") or head.startswith("location ~ ^/ar"):
        if v != chr(34) * 2:
            bad.append("/ar Cookie is not an explicit empty: %s" % head[:90])
    elif v != "$sophomores_preview_cookie":
        bad.append("Cookie is not the filtered variable (%s): %s" % (v[:40], head[:90]))
print("proxy locations %d, bad %d" % (n, len(bad)))
for b in bad:
    print("  BAD: " + b)
sys.exit(1 if (bad or n == 0) else 0)
' "$C"
}

# --- preconditions: nothing is written until all pass ----------------------------------------------------------
[ "$(id -u)" = 0 ] || { echo "preview-combined: FAIL: run as root"; exit 1; }
[ -f "${1:-}" ] && [ -f "${2:-}" ] && [ -f "${3:-}" ] || { echo "preview-combined: FAIL: give the three reviewed files: conf, njs, deploy-swap.sh"; exit 1; }
[ "$NEW_SHA" != __NEW_CONF_SHA__ ] && [ "$NJS_SHA" != __NJS_SHA__ ] && [ "$SWAP_NEW_SHA" != __SWAP_SHA__ ] ||
  { echo "preview-combined: FAIL: the target hashes are still placeholders; fill them from the reviewed commit"; exit 1; }
[ "$SWAP_BASE_SHA" != __READ_ON_VPS__ ] || { echo "preview-combined: FAIL: set SWAP_BASE_SHA to the live swap sha read on the VPS"; exit 1; }
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then echo "preview-combined: FAIL: certbot window (02:30-03:30 KST)"; exit 1; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then echo "preview-combined: FAIL: backup window (04:10-04:50 KST)"; exit 1; fi
[ ! -e /var/lib/sophomores-deploy/preview/state.json ] || { echo "preview-combined: FAIL: a preview deploy is unresolved"; exit 1; }
[ "$(sha "$1")" = "$NEW_SHA" ] || { echo "preview-combined: FAIL: conf is not the reviewed combined file"; exit 1; }
[ "$(sha "$2")" = "$NJS_SHA" ] || { echo "preview-combined: FAIL: njs file is not the reviewed file"; exit 1; }
[ "$(sha "$3")" = "$SWAP_NEW_SHA" ] || { echo "preview-combined: FAIL: deploy-swap is not the reviewed file"; exit 1; }
install -d -m 700 "$MOUNTS"
mkdir -m 700 "$RUN" || { echo "preview-combined: FAIL: run folder $RUN exists"; exit 1; }
install -d -m 755 "$RUN/njs"
say "run $RUN; TZ=$TZ; conf $BASE_SHA -> $NEW_SHA; njs $NJS_SHA; swap $SWAP_BASE_SHA -> $SWAP_NEW_SHA"
exec 6>/var/lib/sophomores-deploy/preview/lock 8>/run/lock/sophomores-preview.lock 9>/run/lock/hideaway-nginx-tls.lock
flock -w 60 6 || die "preview deploy lock busy"
flock -w 60 8 || die "preview lock busy"
flock -w 60 9 || die "TLS lock busy"
[ ! -e /var/lib/sophomores-deploy/preview/state.json ] || die "a preview deploy is unresolved (state.json present after the lock)"
say "key-grant-tick.timer: $(systemctl is-active key-grant-tick.timer 2>&1 || true)"
if systemctl list-units --state=activating --plain --no-legend 'key-grant*' | grep -q .; then die "a key-grant unit is activating"; fi

# host conf and container copy, both the baseline
{ [ -f "$H" ] && [ ! -L "$H" ]; } || die "$H is not a regular file"
[ "$(sha "$H")" = "$BASE_SHA" ] || die "the live conf is not the baseline; nothing written"
INO_H="$(stat -c %i "$H")"
exec 7<>"$H"
[ "$(fd_ino)" = "$INO_H" ] || die "the opened conf is not inode $INO_H"
[ "$(fd_sha)" = "$BASE_SHA" ] || die "the opened conf is not the baseline"
INO_C="$(nx stat -c %i "$C")" || die "cannot read the container's conf inode"
nxi cmp -s "$C" - < "$H" || die "host and container conf differ"
cp -p "$H" "$ORIG"
[ "$(sha "$ORIG")" = "$BASE_SHA" ] || die "baseline copy does not match"

# swap script: the live copy must be the known starting point
[ -f "$SWAP_DEST" ] || die "$SWAP_DEST is missing"
[ "$(sha "$SWAP_DEST")" = "$SWAP_BASE_SHA" ] || die "the live swap script is not $SWAP_BASE_SHA; nothing written"
cp -p "$SWAP_DEST" "$SWAP_ORIG"

# live compose and the running container: the pin and the describing compose must match before anything is staged
[ -f "$LIVE_JSON" ] || die "$LIVE_JSON missing"
cp -p "$LIVE_JSON" "$LIVE_ORIG"
PIN_ID="$(docker inspect -f '{{.Image}}' nginx)" || die "cannot read the running image id"
[ -n "$PIN_ID" ] || die "empty image id"
printf '%s\n' "$PIN_ID" > "$PIN_FILE"
printf '{"services":{"nginx":{"image":"%s"}}}\n' "$PIN_ID" > "$PIN_OVERRIDE"
live_matches_running || die "live.json does not describe the running nginx service (mounts or networks); nothing written"
say "live compose matches the running nginx (mounts, networks); pin $PIN_ID"
nx nginx -t >/dev/null 2>&1 || die "baseline nginx -t fails; nothing written"
say "baseline: $(nx nginx -t 2>&1 | tail -1); image $PIN_ID"
nx test -f /usr/lib/nginx/modules/ngx_http_js_module.so || die "the running image has no ngx_http_js_module.so"
[ "$(code https://preview.sophomores.co/api/health/ready)" = 200 ] || die "readiness is not 200 before the change; nothing written"

# --- stage: new files in this run only, candidate compose, prevalidation ----------------------------------------
install -m 644 "$2" "$NJS_STAGE"
nx cat /etc/nginx/nginx.conf > "$RUN/nginx.conf.stock"
if grep -q '^load_module modules/ngx_http_js_module.so;' "$RUN/nginx.conf.stock"; then
  cp "$RUN/nginx.conf.stock" "$MAIN_STAGE"
else
  { echo "load_module modules/ngx_http_js_module.so;"; cat "$RUN/nginx.conf.stock"; } > "$MAIN_STAGE"
fi
chmod 644 "$MAIN_STAGE"
cp "$1" "$RUN/sophomores-preview.conf.new"
[ "$(sha "$RUN/sophomores-preview.conf.new")" = "$NEW_SHA" ] || die "staged conf copy does not match"
build_candidate "$RUN/live.candidate.json" live "" || die "cannot build the candidate compose"
build_candidate "$RUN/live.oneoff.json" oneoff "$RUN/sophomores-preview.conf.new" || die "cannot build the one-off compose"
say "staged: candidate compose $(sha "$RUN/live.candidate.json" | cut -c1-12), nginx.conf $(sha "$MAIN_STAGE" | cut -c1-12), njs $(sha "$NJS_STAGE" | cut -c1-12)"
dc "$RUN/live.candidate.json" -f "$PIN_OVERRIDE" config -q >/dev/null 2>&1 || die "candidate compose fails docker compose config"
dc "$RUN/live.oneoff.json" -f "$PIN_OVERRIDE" run --rm --no-deps -T nginx nginx -t >"$RUN/prevalidate.txt" 2>&1 || die "one-off nginx -t of the new conf fails (see $RUN/prevalidate.txt)"
say "prevalidate: $(tail -1 "$RUN/prevalidate.txt")"

# --- restore: one rollback for every step after the first change ------------------------------------------------
restore() {
  local rc=$?
  trap - ERR EXIT
  set +e
  if [ "$CONF_WRITTEN" = 1 ]; then
    say "restoring the baseline conf through the pinned descriptor (exit $rc)"
    fd_write "$ORIG" && conf_is "$BASE_SHA" && nx nginx -t >/dev/null 2>&1 && nx nginx -s reload && conf_is "$BASE_SHA" \
      && say "RESTORED conf to $BASE_SHA in inode $INO_H" || say "FAILED: conf restore not verified; restore $ORIG into $H with cat (never mv)"
  fi
  if [ "$RECREATED" = 1 ]; then
    say "restoring the captured compose file and recreating nginx from image id $PIN_ID (exit $rc)"
    if ! cat "$LIVE_ORIG" > "$LIVE_JSON"; then
      say "FAILED: could not write the captured live.json back; restore $LIVE_ORIG to $LIVE_JSON with cat (never mv), then recreate nginx pinned to $PIN_ID"
    elif ! dc "$LIVE_JSON" -f "$PIN_OVERRIDE" up -d --no-deps --pull never nginx >>"$RECEIPT" 2>&1; then
      say "FAILED: recreate on the captured compose and pin $PIN_ID did not complete (see receipt)"
    elif [ "$(docker inspect -f '{{.Image}}' nginx)" != "$PIN_ID" ]; then
      say "FAILED: restored nginx is not on image $PIN_ID"
    elif [ "$(nx sha256sum "$C" 2>/dev/null | cut -d' ' -f1)" != "$BASE_SHA" ]; then
      say "FAILED: restored container conf is not $BASE_SHA"
    elif ! nx nginx -t >/dev/null 2>&1; then
      say "FAILED: nginx -t fails after the restore"
    elif [ "$(code https://preview.sophomores.co/)" != 401 ] || [ "$(code https://preview.sophomores.co/api/health/ready)" != 200 ]; then
      say "FAILED: baseline HTTP after the restore is not 401 (gate) and 200 (readiness)"
    else
      say "RESTORED compose, image $PIN_ID, baseline conf $BASE_SHA, nginx -t ok, baseline HTTP ok"
    fi
  fi
  if [ "$SWAP_WRITTEN" = 1 ]; then
    install -m 0755 -o root -g root "$SWAP_ORIG" "$SWAP_DEST.restore" && mv -f "$SWAP_DEST.restore" "$SWAP_DEST" \
      && [ "$(sha "$SWAP_DEST")" = "$SWAP_BASE_SHA" ] && say "RESTORED $SWAP_DEST to $SWAP_BASE_SHA" \
      || say "FAILED: swap restore not verified; copy $SWAP_ORIG to $SWAP_DEST"
  fi
  exit "$rc"
}
trap restore ERR EXIT

# --- recreate nginx with the new mounts (conf still the baseline) -----------------------------------------------
RECREATED=1
cat "$RUN/live.candidate.json" > "$LIVE_JSON"
dc "$LIVE_JSON" -f "$PIN_OVERRIDE" up -d --no-deps --pull never nginx >/dev/null 2>&1 || die "nginx recreate failed"
[ "$(docker inspect -f '{{.Image}}' nginx)" = "$PIN_ID" ] || die "recreated nginx is not on the pinned image"
nx test -f "$NJS_C" || die "njs file is not mounted in the container"
[ "$(nx sha256sum "$NJS_C" | cut -d' ' -f1)" = "$NJS_SHA" ] || die "container njs bytes are not $NJS_SHA"
[ "$(nx sha256sum "$MAIN_C" | cut -d' ' -f1)" = "$(sha "$MAIN_STAGE")" ] || die "container nginx.conf is not the staged file"
nx nginx -t >/dev/null 2>&1 || die "nginx -t fails after recreate with the baseline conf"
[ "$(nx sha256sum "$C" | cut -d' ' -f1)" = "$BASE_SHA" ] || die "container conf is not the baseline after recreate"
INO_C="$(nx stat -c %i "$C")"
say "recreated nginx on $PIN_ID with the new mounts; baseline conf still in place"

# --- write the new conf into the same inode, reload -------------------------------------------------------------
exec 7<>"$H"
[ "$(fd_ino)" = "$INO_H" ] || die "the opened conf is no longer inode $INO_H"
CONF_WRITTEN=1
fd_write "$RUN/sophomores-preview.conf.new"
conf_is "$NEW_SHA" || die "after the write, host or container bytes differ from the target"
nx nginx -t >/dev/null 2>&1 || die "nginx -t fails with the new conf"
nx nginx -s reload || die "reload failed"
conf_is "$NEW_SHA" || die "after the reload, host or container bytes differ from the target"
sleep 2

# --- smoke per class ----------------------------------------------------------------------------------------------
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
# Cache class: a gated static file, no session. The gate answers 401; nginx sends exactly one Cache-Control, private, no-store.
cache_ok() {
  local resp status cc count
  resp="$(curl -s -D - -o /dev/null --max-time 10 https://preview.sophomores.co/_next/static/chunks/hardy-probe.js | tr -d '\r')"
  status="$(printf '%s\n' "$resp" | head -n 1 | awk '{print $2}')"
  cc="$(printf '%s\n' "$resp" | grep -i '^cache-control:' | sed 's/^[^:]*: *//' || true)"
  count="$(printf '%s\n' "$resp" | grep -ci '^cache-control:' || true)"
  say "cache class: gated static status ${status:-none}, cache-control ${cc:-none} (count ${count:-0})"
  [ "$status" = 401 ] && [ "${count:-0}" = 1 ] && [ "$cc" = "private, no-store" ]
}
# Cookie class: the js module load and the new js_set are in the running config, and the mounted file is the reviewed file.
# The filter's behaviour is covered by the local njs matrix before the window; the public edge cannot show a forwarded cookie.
cookie_ok() {
  local dump
  dump="$(nx nginx -T 2>/dev/null)"
  say "cookie class: js_set lines $(printf '%s\n' "$dump" | grep -c 'js_set \$sophomores_preview_cookie'), load_module lines $(printf '%s\n' "$dump" | grep -c '^load_module modules/ngx_http_js_module.so;')"
  printf '%s\n' "$dump" | grep -q '^load_module modules/ngx_http_js_module.so;' &&
  printf '%s\n' "$dump" | grep -q 'js_set \$sophomores_preview_cookie previewCookies.previewCookies;'
}
# CSP class: report-only on the checkout and shop paths, and no enforced CSP on the preview paths checked.
csp_ok() {
  local ro shop api enforced
  ro="$(curl -s -o /dev/null -D - --max-time 10 https://preview.sophomores.co/shop | tr -d '\r' | grep -i '^content-security-policy-report-only' || true)"
  shop="$(curl -s -o /dev/null -D - --max-time 10 https://shop.preview.sophomores.co/ | tr -d '\r' | grep -i '^content-security-policy-report-only' || true)"
  api="$(curl -s -o /dev/null -D - --max-time 10 https://preview.sophomores.co/api/health | tr -d '\r' | grep -i '^content-security-policy' || true)"
  say "csp class: /shop ${ro:-none}; shop host ${shop:-none}; api ${api:-none}"
  enforced="$(for u in https://preview.sophomores.co/ https://preview.sophomores.co/shop https://shop.preview.sophomores.co/; do curl -s -o /dev/null -D - --max-time 10 "$u" | tr -d '\r' | grep -i '^content-security-policy:' || true; done)"
  [ -z "$enforced" ] && [ -n "$ro" ] && [ -n "$shop" ] && [ -z "$api" ]
}
smoke || die "public smoke fails after the change"
cache_ok || die "cache class smoke fails"
cookie_ok || die "cookie class smoke fails"
proxy_cookie_ok || die "proxy Cookie smoke fails: a proxy_pass location does not send the filtered Cookie header"
csp_ok || die "CSP class smoke fails"
# Post-install cookie probe: one synthetic request per preview host and class, each carrying a fake production session
# cookie with a unique marker. The ingress must drop it before the app. The app does not log cookies and no echo route
# exists, so this is absence of the marker in the running app's logs since the probe started. A weak check, not proof.
# Fails (never reports zero) when a request gets no HTTP status, the expected count is short, or docker logs fails.
cookie_probe_ok() {
  local mark t0 app total=0 answered=0 status hits url
  mark="hardy-probe-$(head -c8 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  app="$(docker ps --format '{{.Names}}' | grep -E '^sophomores-review-[0-9a-f]{8}$' || true)"
  [ "$(printf '%s\n' "$app" | grep -c .)" = 1 ] || { say "cookie probe: expected exactly one running app container, found ${app:-none}"; return 1; }
  t0="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  for url in https://preview.sophomores.co/ https://preview.sophomores.co/_next/static/chunks/hardy-probe.js \
             https://preview.sophomores.co/api/health https://preview.sophomores.co/shop \
             https://shop.preview.sophomores.co/ https://shop.preview.sophomores.co/shop; do
    total=$((total + 1))
    status="$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 -H "Cookie: __Secure-better-auth-sophomores-co.session_token=$mark" "$url" || true)"
    case "$status" in [1-5][0-9][0-9]) answered=$((answered + 1)) ;; *) say "cookie probe: no HTTP status for $url (got '${status:-empty}')" ;; esac
  done
  [ "$answered" = "$total" ] || { say "cookie probe: $answered of $total requests answered; the probe fails"; return 1; }
  timeout 30 docker logs --since "$t0" "$app" > "$RUN/probe.log" 2>&1 || { say "cookie probe: docker logs failed for $app; the probe fails"; return 1; }
  hits="$(grep -c "$mark" "$RUN/probe.log" || true)"
  say "cookie probe: $answered of $total requests answered by $app since $t0; marker seen in app logs: ${hits:-0}"
  [ "${hits:-0}" = 0 ]
}
cookie_probe_ok || die "post-install cookie probe failed: the marker reached the app logs, or the app container is not unique"
say "key-grant-tick.timer after the change: $(systemctl is-active key-grant-tick.timer 2>&1 || true)"

# --- log archive class: the swap script ---------------------------------------------------------------------------
install -m 0755 -o root -g root "$3" "$SWAP_DEST.new"
SWAP_WRITTEN=1
mv -f "$SWAP_DEST.new" "$SWAP_DEST"
[ "$(sha "$SWAP_DEST")" = "$SWAP_NEW_SHA" ] || die "swap script bytes differ after install"
bash -n "$SWAP_DEST" || die "swap script does not parse"
say "log archive class: $SWAP_DEST is $SWAP_NEW_SHA"

trap - ERR EXIT
say "PASS: conf $NEW_SHA in inode $INO_H (container $INO_C); compose on image $PIN_ID with njs and nginx.conf mounts; swap $SWAP_NEW_SHA; all class smokes pass"
