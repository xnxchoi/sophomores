#!/bin/bash
# Host-side runner for scripts/copy-content.ts (installer E): preview content -> fresh production database, then the media
# files. The script itself (Payload Local API, one database per run) is a code lane's; this wrapper only supplies what
# the host owns: the one-off containers, their env files (built host-side from the target's app.env, names only ever
# printed), the work folder, the locks, the media file copy and its sha256 check.
#   sudo bash 20261205-content-copy.sh export <image@sha256:...>         read-only on the preview DB; writes content.json and media-manifest.txt
#   sudo bash 20261205-content-copy.sh import <image@sha256:...>         DRY RUN on the production DB (the script's default)
#   sudo bash 20261205-content-copy.sh import-apply <image@sha256:...>   writes; needs a dry run of this exact content.json first
#   sudo bash 20261205-content-copy.sh media                             copies the files listed in the manifest, verified by sha256
# The image is the key-grant image (it carries scripts/ and tsx); it must contain scripts/copy-content.ts. Import refuses
# while sophomores-production-app is running (a visitor would see a half-filled catalogue) and holds the production deploy
# lock so no release runs meanwhile. Output is the script's counts and fixed codes: no value, no document text.
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul
MODE="${1:-}"; IMAGE="${2:-}"
WORKROOT=/var/lib/sophomores-ops/content-copy-20261205
WORK="$WORKROOT/work"            # mounted at /work in the container (uid 1000)
PREVIEW_ENV=/etc/sophomores/preview/app.env
PROD_ENV=/etc/sophomores/production/app.env
PREVIEW_MEDIA=/etc/sophomores/preview/media
PROD_MEDIA=/etc/sophomores/production/media
PROD_APP=sophomores-production-app
PROD_LOCK=/var/lib/sophomores-deploy/production/lock
# What the script's Payload config needs, taken from the target's app.env; the key-job set plus the origins. No payment, mail or sign-in keys.
ENV_KEYS="DATABASE_URI PAYLOAD_SECRET BETTER_AUTH_SECRET NEXT_PUBLIC_SERVER_URL MEMBER_AUTH_ORIGIN SHOP_HOST MEMBER_WALLET_CHAIN_ID MEMBER_WALLET_OWNER_ADDRESS MEMBER_WALLET_LOCK_ADDRESS UNLOCK_SHARED_TICKET_EVENT_ID KEY_GRANT_POLYGON_EVENT_LOCKS"
say() { echo "content-copy: $*"; }
die() { say "FAIL: $*"; exit 1; }
d() { timeout "${DTIMEOUT:-60}" docker "$@"; }
sha() { sha256sum -- "$1" | cut -d' ' -f1; }
case "$MODE" in export|import|import-apply|media) ;; *) die "usage: export|import|import-apply <image@sha256:...> | media" ;; esac
[ "$(id -u)" = 0 ] || die "run as root"
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then die "certbot window (02:30-03:30 KST)"; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then die "backup window (04:10-04:50 KST)"; fi
install -d -m 700 "$WORKROOT"; install -d -m 700 -o 1000 -g 1000 "$WORK"
exec 4>"$WORKROOT/lock"; flock -n 4 || die "another content-copy run holds the lock"

# Env file for one run: only ENV_KEYS, from the given app.env, mode 0600 in a fresh file; prints nothing.
build_env() { # $1 source app.env, $2 destination
  python3 - "$1" "$2" "$ENV_KEYS" <<'PY'
import os, re, sys
src, dst, keys = sys.argv[1], sys.argv[2], sys.argv[3].split()
vals = {}
for line in open(src, encoding="utf-8").read().split("\n"):
    m = re.match(r"^([A-Za-z_][A-Za-z0-9_]*)=(.*)$", line)
    if m and m.group(1) in keys:
        if m.group(1) in vals: sys.exit("duplicate key " + m.group(1))
        vals[m.group(1)] = m.group(2)
for k in ("DATABASE_URI", "PAYLOAD_SECRET", "BETTER_AUTH_SECRET"):
    if not vals.get(k): sys.exit("missing " + k)
vals["KEY_GRANT_POLYGON_LIVE"] = "0"
fd = os.open(dst, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
with os.fdopen(fd, "w") as f: f.write("".join("%s=%s\n" % (k, v) for k, v in sorted(vals.items())))
PY
}
check_image() {
  [[ "$IMAGE" =~ ^ghcr\.io/[a-z0-9._/-]+@sha256:[0-9a-f]{64}$ ]] || die "the image must be ghcr.io/...@sha256:<64 hex>"
  d image inspect "$IMAGE" >/dev/null 2>&1 || die "the image is not on this host: pull it first with the release token"
  [[ "$(d image inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$IMAGE")" =~ ^[0-9a-f]{40}$ ]] || die "the image has no 40-hex release label"
  d run --rm --entrypoint test "$IMAGE" -f scripts/copy-content.ts || die "the image does not carry scripts/copy-content.ts"
}
# One container run. $1 network, $2 env source, $3.. the script's arguments; extra docker args in RUNX.
run_script() {
  local net="$1" src="$2" envf; shift 2
  envf="$(mktemp "$WORKROOT/env.XXXXXX")"; rm -f -- "$envf"
  build_env "$src" "$envf" || die "could not build the env file from $src"
  local out="$WORKROOT/last-run.out" rc=0
  DTIMEOUT=1800 d run --rm --name "content-copy-$MODE" --network "$net" --user 1000:1000 --read-only --cap-drop ALL \
    --security-opt no-new-privileges --memory 768m --memory-swap 768m --pids-limit 128 --tmpfs /tmp:rw,nosuid,nodev,size=64m \
    -v "$WORK:/work" "${RUNX[@]}" --env-file "$envf" --entrypoint node "$IMAGE" --import tsx scripts/copy-content.ts "$@" >"$out" 2>&1 || rc=$?
  rm -f -- "$envf"; head -60 "$out"; return "$rc"
}
RUNX=()

case "$MODE" in
  export)
    check_image
    [ ! -e "$WORK/content.json" ] || die "$WORK/content.json already exists; move it aside first"
    RUNX=(-v "$PREVIEW_MEDIA:/app/media:ro" -e MEDIA_DIR=/app/media)
    run_script sophomores-review-db "$PREVIEW_ENV" export --out /work/content.json || die "export failed"
    { [ -s "$WORK/content.json" ] && [ -f "$WORK/media-manifest.txt" ]; } || die "export wrote no content.json or manifest"
    echo "$(sha "$WORK/content.json")" > "$WORKROOT/exported.sha"
    say "exported: content.json sha256 $(cut -c1-16 "$WORKROOT/exported.sha"), $(wc -l < "$WORK/media-manifest.txt" | tr -d ' ') media files in the manifest" ;;
  import|import-apply)
    check_image
    exec 6>"$PROD_LOCK"; flock -w 60 6 || die "the production deploy lock is busy"
    [ "$(d inspect -f '{{.State.Running}}' "$PROD_APP" 2>/dev/null || echo false)" != true ] || die "$PROD_APP is running: stop it first (a visitor would see a half-filled catalogue)"
    [ "$(d inspect -f '{{.State.Running}}' sophomores-production-pg)" = true ] || die "sophomores-production-pg is not running"
    [ -s "$WORK/content.json" ] && [ "$(sha "$WORK/content.json")" = "$(cat "$WORKROOT/exported.sha" 2>/dev/null)" ] || die "content.json is missing or is not the file the export wrote"
    if [ "$MODE" = import ]; then
      run_script sophomores-production-db "$PROD_ENV" import --in /work/content.json || die "dry run failed"
      sha "$WORK/content.json" > "$WORKROOT/dryrun.sha"; say "DRY RUN done for content.json $(cut -c1-16 "$WORKROOT/dryrun.sha"); nothing was written"
    else
      [ "$(sha "$WORK/content.json")" = "$(cat "$WORKROOT/dryrun.sha" 2>/dev/null)" ] || die "no dry run of this exact content.json: run import first"
      run_script sophomores-production-db "$PROD_ENV" import --in /work/content.json --apply || die "import failed (re-running is safe: documents are updated in place by id)"
      sha "$WORK/content.json" > "$WORKROOT/applied.sha"; say "IMPORT APPLIED for content.json $(cut -c1-16 "$WORKROOT/applied.sha")"
    fi ;;
  media)
    [ -f "$WORK/media-manifest.txt" ] || die "no media-manifest.txt: run export first"
    [ -s "$WORKROOT/applied.sha" ] || die "the import has not been applied; copy files after it"
    n=0; skipped=0; created=()
    while IFS= read -r f || [ -n "$f" ]; do
      [[ "$f" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || die "an unsafe filename in the manifest"
      [ -f "$PREVIEW_MEDIA/$f" ] && [ ! -L "$PREVIEW_MEDIA/$f" ] || die "a manifest file is missing or a link in preview media"
      if [ -e "$PROD_MEDIA/$f" ]; then [ "$(sha "$PREVIEW_MEDIA/$f")" = "$(sha "$PROD_MEDIA/$f")" ] || die "a different file already exists in production media"; skipped=$((skipped + 1)); continue; fi
      cp -p -- "$PREVIEW_MEDIA/$f" "$PROD_MEDIA/$f.tmp" && chown 1000:1000 "$PROD_MEDIA/$f.tmp" && sync -- "$PROD_MEDIA/$f.tmp" && mv -- "$PROD_MEDIA/$f.tmp" "$PROD_MEDIA/$f"
      [ "$(sha "$PREVIEW_MEDIA/$f")" = "$(sha "$PROD_MEDIA/$f")" ] || { rm -f -- "$PROD_MEDIA/$f"; die "sha256 differs after copying a media file; removed it"; }
      created+=("$f"); n=$((n + 1))
    done < "$WORK/media-manifest.txt"
    say "media: $n copied and verified by sha256, $skipped already identical in production" ;;
esac
