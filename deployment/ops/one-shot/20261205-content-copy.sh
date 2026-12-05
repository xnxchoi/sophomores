#!/bin/bash
# Host-side runner for scripts/copy-content.ts (installer E; contract agreed with the code lane, PR #30 tip 8e746fd63):
# preview content -> fresh production database. The script (Payload Local API, one database per run) is the code lane's; this
# wrapper supplies what the host owns: one-off containers, env files built host-side from the target's app.env, the work
# folder, the locks, the media files and their sha256 check. Order, each step its own invocation:
#   export <image@sha256:>        preview DB read-only; writes content.json + media-manifest.txt; preview media mounted read-only
#   media                         copies exactly the manifest's files into a separate STAGING folder (sha256 verified), mounted
#                                 read-only as the importer's input. Production media is only the upload DESTINATION: files
#                                 pre-placed there would make Payload's filename allocator rename the uploads
#   import <image@sha256:>        DRY RUN on the production DB (--expect-db sophomores_production); records content+image+DB identity
#   import-apply <image@sha256:>  writes (--apply --as-email <admin>); only for the identical content, image, DB and manifest of the dry run
# Every step that touches production takes the production deploy lock and requires sophomores-production-app to be stopped
# (a visitor would see a half-filled catalogue). Production media is mounted WRITABLE during import (the importer writes the
# uploads); the staging folder and preview media only ever read-only. The super admin's email for --as-email is production's own
# PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL (production app.env); it is never printed or logged.
# Output to the terminal is an ALLOWLIST of the script's count lines; everything else stays in $WORKROOT/last-run.out (root only).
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
STAGE_MEDIA="$WORKROOT/media-staging"   # INPUT files for the importer, mounted read-only; never the upload destination
PROD_APP=sophomores-production-app
PROD_PG=sophomores-production-pg
PROD_DB=sophomores_production
PROD_LOCK=/var/lib/sophomores-deploy/production/lock
ENV_KEYS="DATABASE_URI PAYLOAD_SECRET BETTER_AUTH_SECRET NEXT_PUBLIC_SERVER_URL MEMBER_AUTH_ORIGIN SHOP_HOST MEMBER_WALLET_CHAIN_ID MEMBER_WALLET_OWNER_ADDRESS MEMBER_WALLET_LOCK_ADDRESS UNLOCK_SHARED_TICKET_EVENT_ID KEY_GRANT_POLYGON_EVENT_LOCKS"
say() { echo "content-copy: $*"; }
die() { say "FAIL: $*"; exit 1; }
d() { timeout "${DTIMEOUT:-60}" docker "$@"; }
sha() { sha256sum -- "$1" | cut -d' ' -f1; }
case "$MODE" in export|media|import|import-apply) ;; *) die "usage: export|import|import-apply <image@sha256:...> | media" ;; esac
[ "$(id -u)" = 0 ] || die "run as root"
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then die "certbot window (02:30-03:30 KST)"; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then die "backup window (04:10-04:50 KST)"; fi
install -d -m 700 "$WORKROOT"; install -d -m 700 -o 1000 -g 1000 "$WORK"
exec 4>"$WORKROOT/lock"; flock -n 4 || die "another content-copy run holds the lock"

# $1 source app.env, $2 destination (fresh 0600 file), $3 the only database endpoint this run may use (host:port/name).
# The DATABASE_URI that lands in the file must be a strict canonical URI: no query, fragment or parameters (node-postgres
# lets query parameters override host and port), and its endpoint must equal $3. Prints nothing.
build_env() {
  python3 - "$1" "$2" "$ENV_KEYS" "$3" <<'PY'
import os, re, sys
src, dst, keys, expect = sys.argv[1], sys.argv[2], sys.argv[3].split(), sys.argv[4]
vals = {}
for line in open(src, encoding="utf-8").read().split("\n"):
    m = re.match(r"^([A-Za-z_][A-Za-z0-9_]*)=(.*)$", line)
    if m and m.group(1) in keys:
        if m.group(1) in vals: sys.exit("duplicate key " + m.group(1))
        vals[m.group(1)] = m.group(2)
for k in ("DATABASE_URI", "PAYLOAD_SECRET", "BETTER_AUTH_SECRET"):
    if not vals.get(k): sys.exit("missing " + k)
m = re.fullmatch(r"postgres(?:ql)?://[^:@/?#\s]+:[^@/?#\s]*@([A-Za-z0-9.-]+):([0-9]{1,5})/([A-Za-z0-9_]+)", vals["DATABASE_URI"])
if not m: sys.exit("DATABASE_URI is not the strict form postgresql://user:password@host:port/database (no query or fragment)")
if "%s:%s/%s" % m.groups() != expect: sys.exit("DATABASE_URI does not point at the pinned endpoint")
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
# Production steps: lock, an AUTHORITATIVE statement that the app is not running, the DB container running.
production_guard() {
  local out
  exec 6>"$PROD_LOCK"; flock -w 60 6 || die "the production deploy lock is busy"
  out="$(d ps --filter status=running --format '{{.Names}}')" || die "cannot list running containers (docker failed): not treating that as 'app stopped'"
  if grep -Fxq -- "$PROD_APP" <<<"$out"; then die "$PROD_APP is running: stop it first (a visitor would see a half-filled catalogue)"; fi
  grep -Fxq -- "$PROD_PG" <<<"$out" || die "$PROD_PG is not running"
}
# One container run; $1 network, $2 env source, then the script's arguments. RUNX holds extra docker args (mounts, MEDIA_DIR).
RUNX=(); EXPECT_TARGET=
run_script() {
  local net="$1" src="$2" envf out="$WORKROOT/last-run.out" rc=0 kept; shift 2
  envf="$(mktemp "$WORKROOT/env.XXXXXX")"; rm -f -- "$envf"
  build_env "$src" "$envf" "$EXPECT_TARGET" || die "could not build the env file from $src (endpoint or URI shape)"
  DTIMEOUT=1800 d run --rm --name "content-copy-$MODE" --network "$net" --user 1000:1000 --read-only --cap-drop ALL \
    --security-opt no-new-privileges --memory 768m --memory-swap 768m --pids-limit 128 --tmpfs /tmp:rw,nosuid,nodev,size=64m \
    -v "$WORK:/work" "${RUNX[@]}" --env-file "$envf" --entrypoint node "$IMAGE" --import tsx scripts/copy-content.ts "$@" >"$out" 2>&1 || rc=$?
  rm -f -- "$envf"; chmod 600 "$out"
  # Only count lines of the script's own report reach the terminal; everything else stays in the root-only file.
  kept="$(grep -E '^(export|import|globals|collections|media|hostnames|dry run|applied|created|updated|skipped|rows)[A-Za-z0-9 :=,_./()-]{0,160}$' "$out" | head -40 || true)"
  [ -z "$kept" ] || printf '%s\n' "$kept"
  say "container exit $rc; $(( $(wc -l < "$out") - $(printf '%s' "$kept" | grep -c . || true) )) other lines withheld (in $out, root only)"
  return "$rc"
}

case "$MODE" in
  export)
    check_image
    [ ! -e "$WORK/content.json" ] || die "$WORK/content.json already exists; move it aside first"
    RUNX=(-v "$PREVIEW_MEDIA:/app/media:ro" -e MEDIA_DIR=/app/media); EXPECT_TARGET=sophomores-review-pg:5432/sophomores_preview
    run_script sophomores-review-db "$PREVIEW_ENV" export --out /work/content.json || die "export failed"
    { [ -s "$WORK/content.json" ] && [ -f "$WORK/media-manifest.txt" ]; } || die "export wrote no content.json or manifest"
    { sha "$WORK/content.json"; sha "$WORK/media-manifest.txt"; } > "$WORKROOT/exported.sha"
    say "exported: content.json $(sed -n 1p "$WORKROOT/exported.sha" | cut -c1-16), manifest $(sed -n 2p "$WORKROOT/exported.sha" | cut -c1-16), $(wc -l < "$WORK/media-manifest.txt" | tr -d ' ') files listed" ;;
  media)
    production_guard
    [ -f "$WORK/media-manifest.txt" ] && [ "$(sed -n 1p "$WORKROOT/exported.sha" 2>/dev/null)" = "$(sha "$WORK/content.json")" ] \
      && [ "$(sed -n 2p "$WORKROOT/exported.sha")" = "$(sha "$WORK/media-manifest.txt")" ] || die "content.json or the manifest is not what the export wrote"
    install -d -m 700 -o 1000 -g 1000 "$STAGE_MEDIA"
    n=0; skipped=0
    while IFS= read -r f || [ -n "$f" ]; do
      [[ "$f" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || die "an unsafe filename in the manifest"
      { [ -f "$PREVIEW_MEDIA/$f" ] && [ ! -L "$PREVIEW_MEDIA/$f" ]; } || die "a manifest file is missing or a link in preview media"
      [ ! -e "$PROD_MEDIA/$f" ] || [ -s "$WORKROOT/applied.ident" ] || die "a manifest filename already exists in production media (it would be renamed on upload)"
      if [ -e "$STAGE_MEDIA/$f" ]; then [ "$(sha "$PREVIEW_MEDIA/$f")" = "$(sha "$STAGE_MEDIA/$f")" ] || die "a different file already exists in the staging folder"; skipped=$((skipped + 1)); continue; fi
      cp -- "$PREVIEW_MEDIA/$f" "$STAGE_MEDIA/$f.tmp" && chown 1000:1000 "$STAGE_MEDIA/$f.tmp" && chmod 400 "$STAGE_MEDIA/$f.tmp" && sync -- "$STAGE_MEDIA/$f.tmp" && mv -- "$STAGE_MEDIA/$f.tmp" "$STAGE_MEDIA/$f"
      [ "$(sha "$PREVIEW_MEDIA/$f")" = "$(sha "$STAGE_MEDIA/$f")" ] || { rm -f -- "$STAGE_MEDIA/$f"; die "sha256 differs after copying a media file; removed it"; }
      n=$((n + 1))
    done < "$WORK/media-manifest.txt"
    sha "$WORK/media-manifest.txt" > "$WORKROOT/media.done"
    say "media: $n staged and verified by sha256, $skipped already identical; manifest $(cut -c1-16 "$WORKROOT/media.done") is in place" ;;
  import|import-apply)
    check_image
    production_guard
    [ "$(sed -n 1p "$WORKROOT/exported.sha" 2>/dev/null)" = "$(sha "$WORK/content.json" 2>/dev/null)" ] || die "content.json is not the file the export wrote"
    [ "$(sed -n 2p "$WORKROOT/exported.sha")" = "$(cat "$WORKROOT/media.done" 2>/dev/null)" ] || die "the media step has not run for this export's manifest"
    # The endpoint the container will actually connect to (host:port/database, no user or password) must be production's.
    target="$(python3 - "$PROD_ENV" <<'PY'
import re, sys
from urllib.parse import urlsplit
line = [l for l in open(sys.argv[1], encoding="utf-8").read().split("\n") if l.startswith("DATABASE_URI=")]
if len(line) != 1: sys.exit("DATABASE_URI is missing or repeated")
u = urlsplit(line[0][len("DATABASE_URI="):])
if u.scheme not in ("postgres", "postgresql") or not u.hostname or not u.path[1:]: sys.exit("DATABASE_URI is not a postgres URL")
if u.query or u.fragment or ";" in u.path: sys.exit("DATABASE_URI carries a query, fragment or parameters")
print("%s:%s/%s" % (u.hostname, u.port or 5432, u.path[1:]))
PY
)" || die "cannot read the database target from $PROD_ENV"
    [ "$target" = "$PROD_PG:5432/$PROD_DB" ] || die "DATABASE_URI does not point at the pinned production endpoint"
    pg_id="$(d inspect -f '{{.Id}}' "$PROD_PG")" || die "cannot read the production DB container"
    if [ ! -s "$WORKROOT/applied.ident" ]; then
      while IFS= read -r f || [ -n "$f" ]; do [ ! -e "$PROD_MEDIA/$f" ] || die "a manifest filename already exists in production media before the first import"; done < "$WORK/media-manifest.txt"
    fi
    ident="$(sed -n 1p "$WORKROOT/exported.sha")|$IMAGE|$pg_id|$target"
    # Input files read-only from staging (MEDIA_SOURCE_DIR), the upload destination writable (MEDIA_DIR): never the same folder.
    RUNX=(-v "$STAGE_MEDIA:/staging/media:ro" -e MEDIA_SOURCE_DIR=/staging/media -v "$PROD_MEDIA:/app/media" -e MEDIA_DIR=/app/media); EXPECT_TARGET="$PROD_PG:5432/$PROD_DB"
    if [ "$MODE" = import ]; then
      run_script sophomores-production-db "$PROD_ENV" import --in /work/content.json --expect-db "$PROD_DB" || die "dry run failed"
      printf '%s' "$ident" > "$WORKROOT/dryrun.ident"; say "DRY RUN done; bound to this content, image and database container; nothing was written"
    else
      [ "$(cat "$WORKROOT/dryrun.ident" 2>/dev/null)" = "$ident" ] || die "no dry run for this exact content, image and database container: run import first"
      # The same address the production app bootstraps its super admin from (the coordinator's decision): read from the
      # production app.env, never printed. The admin row must already exist (provisioned before this step).
      admin="$(sed -n 's/^PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL=\(.*\)$/\1/p' "$PROD_ENV")"
      [ -n "$admin" ] && [ "$(grep -c '^PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL=' "$PROD_ENV")" = 1 ] || die "$PROD_ENV has no single PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL"
      run_script sophomores-production-db "$PROD_ENV" import --in /work/content.json --expect-db "$PROD_DB" --as-email "$admin" --apply || die "import failed (re-running is safe: documents are updated in place by id)"
      printf '%s' "$ident" > "$WORKROOT/applied.ident"; say "IMPORT APPLIED; the app can be started"
    fi ;;
esac
