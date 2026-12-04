#!/bin/bash
# Part 2 (2a + 2b): reserve nginx's address on the dedicated nginx<->app network and record it in nginx's Compose file.
#   2a: recreate sophomores-review-ingress (idle: nginx is its only member, nothing routes over it) with an --ip-range
#       that excludes 172.29.13.2, and reconnect nginx with --ip 172.29.13.2.
#   2b: add that network and address to /var/lib/sophomores-ops/shop-https-20261202/live.json, so a Compose recreate
#       keeps them. Nothing is recreated by this script.
# The pin is STAGING ONLY: it fixes which address nginx uses on that bridge. It is not authentication, and it sets no
# app trust. The app stays where it is, and TRUSTED_PROXY_PEER_ADDRESS stays unset (see PROPOSAL.md, 2c).
#
# Run as root on the VPS: sudo bash part2-pin.sh. Fails closed:
#   - before any change, a failed check aborts with nothing touched;
#   - after the first change, any failure restores BOTH baselines (the network as it was: same name, bridge, subnet,
#     gateway, label, no range, nginx attached with a dynamic address; and live.json's exact bytes), then exits non-zero.
# Each run keeps its baselines in a new timestamped folder; a rerun never overwrites one.
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul

NET=sophomores-review-ingress; BR=br-sph-ing13; SUB=172.29.13.0/24; GW=172.29.13.1; RANGE=172.29.13.128/25
PIN=172.29.13.2; LABEL=co.sophomores.release=review-update-5a7e4598
COMPOSE=/var/lib/sophomores-ops/shop-https-20261202/live.json
COMPOSE_SHA=d7cf74a222b91080827741f8774680f4a8ad55035d83dbb89f61efc6aa5dcf0b   # reviewed, 4 Dec 09:50 KST
OPS=/var/lib/sophomores-ops/pin-20261204
RUN="$OPS/$(date -u +%Y%m%dT%H%M%SZ)"
RECEIPT="$RUN/receipt.txt"
CHANGED=0

say() { echo "pin: $*" | tee -a "$RECEIPT" 2>/dev/null || echo "pin: $*"; }
die() { say "FAIL: $*"; exit 1; }
sha() { sha256sum < "$1" | cut -d' ' -f1; }
d() { timeout 60 docker "$@"; }
members() { d network inspect -f '{{range $id, $c := .Containers}}{{$c.Name}} {{end}}' "$NET" | xargs -n1 | sort | xargs; }
# JSON, not Go templates: Docker 29 renders an unset IPRange as "invalid Prefix" and an unset IPv4Address as "invalid IP".
nginx_ip() {
  d inspect nginx | python3 -c 'import json,sys; e=json.load(sys.stdin)[0]["NetworkSettings"]["Networks"].get(sys.argv[1]) or {}
print("%s|%s" % (e.get("IPAddress",""), (e.get("IPAMConfig") or {}).get("IPv4Address","")))' "$NET"
}
# "internal bridge subnet gateway [range]" for the network.
net_desc() {
  d network inspect "$NET" | python3 -c 'import json,sys; n=json.load(sys.stdin)[0]
print(" ".join([str(n["Internal"]).lower(), n["Options"].get("com.docker.network.bridge.name","")] + ["%s %s [%s]" % (c.get("Subnet",""), c.get("Gateway",""), c.get("IPRange","")) for c in n["IPAM"]["Config"]]))'
}
code() { curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$1"; }
smoke() {
  [ "$(code https://preview.sophomores.co/)" = 401 ] &&
  [ "$(code https://preview.sophomores.co/ar/)" = 303 ] &&
  [ "$(code https://preview.sophomores.co/api/health)" = 200 ] &&
  [ "$(code https://preview.sophomores.co/api/health/ready)" = 200 ] &&
  [ "$(code https://hideawayseoul.com/)" = 503 ] &&
  [ "$(code https://sophomores.co/)" = 404 ]
}

# The restored state equals the captured baseline: network name, driver, internal, bridge name, subnet, gateway, no
# ip-range, labels (exactly); members exactly {nginx}; nginx attached with a dynamic address (no fixed IPv4).
# Prints the differences; returns non-zero on any.
matches_baseline() {
  d network inspect "$NET" > "$RUN/network.restored.json" || { say "cannot read $NET after restore"; return 1; }
  d inspect nginx > "$RUN/nginx.restored.json" || { say "cannot read nginx after restore"; return 1; }
  python3 - "$RUN/network.before.json" "$RUN/network.restored.json" "$RUN/nginx.restored.json" "$NET" <<'PY'
import json, sys
before, after, ngx, net = sys.argv[1:]
b = json.load(open(before))[0]; a = json.load(open(after))[0]; n = json.load(open(ngx))[0]
def shape(x):
    return {
        "name": x["Name"], "driver": x["Driver"], "internal": x["Internal"],
        "bridge": x["Options"].get("com.docker.network.bridge.name"),
        "ipam": sorted((c.get("Subnet"), c.get("Gateway"), c.get("IPRange", "")) for c in x["IPAM"]["Config"]),
        "labels": x.get("Labels") or {},
        "members": sorted(c["Name"] for c in (x.get("Containers") or {}).values()),
    }
sb, sa = shape(b), shape(a)
bad = [f"{k}: baseline {sb[k]!r}, now {sa[k]!r}" for k in sb if sb[k] != sa[k]]
if sb["members"] != ["nginx"]: bad.append(f"baseline members were {sb['members']!r}")
if any(r for _, _, r in sa["ipam"]): bad.append("an ip-range is still set")
e = (n["NetworkSettings"]["Networks"] or {}).get(net)
if not e: bad.append("nginx is not attached")
elif (e.get("IPAMConfig") or {}).get("IPv4Address"): bad.append(f"nginx has a fixed IPv4 {e['IPAMConfig']['IPv4Address']}")
for line in bad: print("pin: MISMATCH " + line)
sys.exit(1 if bad else 0)
PY
}

# Both baselines back. Refuses to remove the network if anything but nginx joined it.
restore() {
  local rc=$? ok=1
  trap - ERR EXIT
  if [ "$CHANGED" = 1 ]; then
    say "restoring both baselines (exit $rc)"
    if d network inspect "$NET" >/dev/null 2>&1; then
      case "$(members)" in ""|nginx) ;; *) say "FAIL: $NET has members besides nginx; network NOT restored"; ok=0 ;; esac
      if [ "$ok" = 1 ] && [ "$(members)" = nginx ]; then d network disconnect "$NET" nginx || ok=0; fi
      if [ "$ok" = 1 ]; then d network rm "$NET" >/dev/null || ok=0; fi
    fi
    if [ "$ok" = 1 ]; then
      # Recreated from the captured baseline: its driver and exactly its labels (no pinned label, no range).
      local driver labels=()
      driver="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))[0]["Driver"])' "$RUN/network.before.json")" || ok=0
      mapfile -t labels < <(python3 -c 'import json,sys
for k, v in sorted((json.load(open(sys.argv[1]))[0].get("Labels") or {}).items()): print("--label=%s=%s" % (k, v))' \
        "$RUN/network.before.json") || ok=0
      if [ "$ok" = 1 ] && d network create --driver "$driver" --internal -o com.docker.network.bridge.name="$BR" \
        --subnet "$SUB" --gateway "$GW" "${labels[@]}" "$NET" >/dev/null && d network connect "$NET" nginx; then :; else ok=0; fi
    fi
    if cat "$RUN/live.json.orig" > "$COMPOSE" && [ "$(sha "$COMPOSE")" = "$COMPOSE_SHA" ]; then :; else ok=0; fi
    if [ "$ok" = 1 ] && matches_baseline && [ "$(sha "$COMPOSE")" = "$COMPOSE_SHA" ] && smoke; then
      say "RESTORED: $NET matches the captured baseline (driver, subnet, gateway, no range, labels, members {nginx}, nginx dynamic at $(nginx_ip)); live.json baseline bytes; smoke ok"
    else
      say "FAILED: RESTORE DID NOT COMPLETE OR DOES NOT MATCH THE BASELINE. Network baseline: $RUN/network.before.json"
      say "FAILED: (now: $RUN/network.restored.json); live.json baseline: $RUN/live.json.orig"
    fi
  fi
  exit "$rc"
}

# --- preconditions: nothing changes until all pass --------------------------------------------------------------
[ "$(id -u)" = 0 ] || { echo "pin: FAIL: run as root"; exit 1; }
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then echo "pin: FAIL: certbot window (02:30-03:30 KST)"; exit 1; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then echo "pin: FAIL: backup window (04:10-04:50 KST)"; exit 1; fi
[ ! -e /var/lib/sophomores-deploy/preview/state.json ] || { echo "pin: FAIL: a preview deploy is unresolved"; exit 1; }
install -d -m 700 "$OPS"
mkdir -m 700 "$RUN" || { echo "pin: FAIL: run folder $RUN exists"; exit 1; }
exec 8>/run/lock/sophomores-preview.lock 9>/run/lock/hideaway-nginx-tls.lock
flock -w 60 8 || die "preview lock busy"
flock -w 60 9 || die "TLS lock busy"

d network inspect "$NET" > "$RUN/network.before.json" || die "cannot read $NET"
[ "$(members)" = nginx ] || die "$NET members are not exactly {nginx}: $(members)"
[ "$(net_desc)" = "true $BR $SUB $GW []" ] || die "$NET is not the reviewed baseline (internal, $BR, $SUB, $GW, no range)"
[ "$(d network inspect -f '{{index .Labels "co.sophomores.release"}}' "$NET")" = "${LABEL#*=}" ] || die "$NET label differs"
echo "nginx before: $(nginx_ip)" >> "$RECEIPT"
# The original attachment must be dynamic (no fixed IPv4): that is what the restore recreates.
ATTACH="$(nginx_ip)"
[ -n "${ATTACH%%|*}" ] && [ -z "${ATTACH#*|}" ] || die "nginx's attachment to $NET is not dynamic ($ATTACH); nothing changed"
{ [ -f "$COMPOSE" ] && [ ! -L "$COMPOSE" ]; } || die "$COMPOSE is not a regular file"
[ "$(sha "$COMPOSE")" = "$COMPOSE_SHA" ] || die "live.json is not the reviewed baseline"
cp -p "$COMPOSE" "$RUN/live.json.orig"
[ "$(sha "$RUN/live.json.orig")" = "$COMPOSE_SHA" ] || die "live.json copy does not match"
python3 - "$RUN/live.json.orig" "$RUN/live.json.new" "$NET" "$PIN" <<'PY' || die "the live.json edit could not be built"
import json, sys
src, dst, net, pin = sys.argv[1:]
raw = open(src).read(); d = json.loads(raw)
if json.dumps(d, indent=2) + "\n" != raw: sys.exit("live.json does not round-trip byte for byte")
if "reviewingress" in d["networks"] or "reviewingress" in d["services"]["nginx"]["networks"]: sys.exit("already present")
d["networks"]["reviewingress"] = {"external": True, "name": net}
d["services"]["nginx"]["networks"]["reviewingress"] = {"ipv4_address": pin}
open(dst, "w").write(json.dumps(d, indent=2) + "\n")
PY
smoke || die "smoke fails before any change; nothing touched"

# --- change: from here every failure restores both baselines ----------------------------------------------------
trap restore ERR EXIT
CHANGED=1
d network disconnect "$NET" nginx
d network rm "$NET" >/dev/null
d network create --driver bridge --internal -o com.docker.network.bridge.name="$BR" --subnet "$SUB" --gateway "$GW" \
  --ip-range "$RANGE" --label "$LABEL" --label "co.sophomores.pinned=nginx-$PIN" "$NET" >/dev/null
d network connect --ip "$PIN" "$NET" nginx
cat "$RUN/live.json.new" > "$COMPOSE"
[ "$(sha "$COMPOSE")" = "$(sha "$RUN/live.json.new")" ] || die "live.json bytes are not the new file"
timeout 60 docker compose -p theestate -f "$COMPOSE" config -q || die "compose rejects the new live.json"

[ "$(nginx_ip)" = "$PIN|$PIN" ] || die "nginx is not pinned at $PIN on $NET: $(nginx_ip)"
[ "$(members)" = nginx ] || die "$NET members are not exactly {nginx}"
[ "$(net_desc)" = "true $BR $SUB $GW [$RANGE]" ] || die "$NET is not internal $BR $SUB $GW [$RANGE]: $(net_desc)"
timeout 15 docker exec nginx ip route | grep -qE "^172\.29\.13\.0/24 .* src $PIN( |$)" || die "nginx has no route on $SUB from $PIN"
smoke || die "smoke failed after the change"

trap - ERR EXIT
{ echo "nginx after: $(nginx_ip)"; echo "network after: $(net_desc)"; } >> "$RECEIPT"
say "PASS: nginx pinned at $PIN on $NET (range $RANGE); live.json records it; smoke ok"
say "STAGING ONLY: not authentication; the app is not on $NET and has no trust setting (PROPOSAL.md 2c)"
say "receipt: $RECEIPT; baselines: $RUN/network.before.json, $RUN/live.json.orig"
