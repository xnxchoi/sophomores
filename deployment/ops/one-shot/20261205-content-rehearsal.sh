#!/bin/bash
# Throwaway rehearsal of the content copy (installer F). Nothing here touches production or changes preview:
#   throwaway internal network + throwaway PostgreSQL (data in tmpfs, no volume) -> migrate it with the image's own payload
#   CLI, as deploy-release does -> EXPORT from the real preview DB (read-only, preview media read-only) -> stage the
#   manifest's files -> IMPORT dry run, APPLY, and a SECOND APPLY IN A FRESH PROCESS -> compare per-table row counts and the
#   uploaded filenames between the two applies -> remove every container, network and data file it made.
# The receipt keeps COUNTS and FILENAMES only. Run as root on the VPS:
#   sudo bash 20261205-content-rehearsal.sh ghcr.io/xnxchoi/sophomores-key-grant@sha256:<64 hex>
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul
IMAGE="${1:-}"
PG_IMAGE=sha256:a026aff735540e5492c2ac4a782edd7dffa9b3b816dbda710d63b7a84f2c9b82   # preview's and production's database image
PREVIEW_ENV=/etc/sophomores/preview/app.env
PREVIEW_MEDIA=/etc/sophomores/preview/media
PREVIEW_NET=sophomores-review-db
PREVIEW_TARGET=sophomores-review-pg:5432/sophomores_preview
ID="$(date -u +%H%M%S)-$$"
NET="rehearsal-net-$ID"; PGC="rehearsal-pg-$ID"; DBN=sophomores_rehearsal; DBU=rehearsal_app
BASE=/var/lib/sophomores-ops/content-rehearsal-20261205
R="$BASE/run-$(date -u +%Y%m%dT%H%M%SZ)"; WORK="$R/work"; STAGE="$R/staging"; DEST="$R/dest"; RECEIPT="$R/receipt.txt"
# Same non-secret keys installer E carries; the secrets are generated fresh below and are never preview's.
ENV_KEYS="MEMBER_WALLET_CHAIN_ID MEMBER_WALLET_OWNER_ADDRESS MEMBER_WALLET_LOCK_ADDRESS UNLOCK_SHARED_TICKET_EVENT_ID KEY_GRANT_POLYGON_EVENT_LOCKS"
READY=0
say() { if [ "$READY" = 1 ]; then echo "rehearsal: $*" | tee -a "$RECEIPT"; else echo "rehearsal: $*"; fi; }
die() { say "FAIL: $*"; exit 1; }
d() { timeout "${DTIMEOUT:-120}" docker "$@"; }
sha() { sha256sum -- "$1" | cut -d' ' -f1; }
# Lines the script prints are limited to fixed-shape status words; everything else stays in the raw files (root only).
ALLOW='^(export|import|globals|collections|media|hostnames|dry run|applied|created|updated|skipped|rows|fail|error)[A-Za-z0-9 :=,_./()-]{0,200}$'

[ "$(id -u)" = 0 ] || die "run as root"
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then die "certbot window (02:30-03:30)"; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then die "backup window (04:10-04:50)"; fi
[[ "$IMAGE" =~ ^ghcr\.io/[a-z0-9._/-]+@sha256:[0-9a-f]{64}$ ]] || die "the image must be ghcr.io/...@sha256:<64 hex>"
install -d -m 700 "$BASE"
exec 4>"$BASE/lock"; flock -n 4 || die "another rehearsal holds the lock"
mkdir -m 700 "$R"; install -d -m 700 -o 1000 -g 1000 "$WORK" "$STAGE" "$DEST"; mkdir -m 700 "$R/env"; : > "$RECEIPT"; READY=1

cleanup() {
  local rc=$?
  trap - EXIT
  d rm -f "$PGC" >/dev/null 2>&1 || true
  d network rm "$NET" >/dev/null 2>&1 || true
  if [ -n "${R:-}" ] && [ -d "$R" ]; then rm -rf -- "$R/env" "$WORK" "$STAGE" "$DEST" 2>/dev/null || true; fi
  say "cleanup: throwaway container and network removed; env files, exported content, staged media and uploads deleted; receipt, counts and raw outputs kept in $R (root only)"
  exit "$rc"
}
trap cleanup EXIT

# --- image, database image, preview inputs ---------------------------------------------------------------------
d image inspect "$IMAGE" >/dev/null 2>&1 || die "the image is not on this host: pull it first with the release token"
REL="$(d image inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$IMAGE")"
[[ "$REL" =~ ^[0-9a-f]{40}$ ]] || die "the image has no 40-hex release label"
d run --rm --entrypoint test "$IMAGE" -f scripts/copy-content.ts || die "the image does not carry scripts/copy-content.ts"
d image inspect "$PG_IMAGE" >/dev/null 2>&1 || die "the pinned PostgreSQL image is not on this host"
{ [ -f "$PREVIEW_ENV" ] && [ "$(stat -c '%U %a' "$PREVIEW_ENV")" = "root 600" ]; } || die "preview's app.env is missing or not root 0600"
[ -d "$PREVIEW_MEDIA" ] || die "the preview media folder is missing"
say "image release ${REL:0:12}; run folder $R"

# --- throwaway PostgreSQL ---------------------------------------------------------------------------------------
SUPER_PW="$(openssl rand -hex 16)"; APP_PW="$(openssl rand -hex 16)"
printf 'POSTGRES_PASSWORD=%s\n' "$SUPER_PW" > "$R/env/pg.env"
d network create --internal --driver bridge --label co.sophomores.rehearsal=1 "$NET" >/dev/null
d run -d --name "$PGC" --network "$NET" --label co.sophomores.rehearsal=1 --memory 256m --memory-swap 256m --shm-size 64m --pids-limit 100 \
  --read-only --tmpfs /tmp --tmpfs /run/postgresql --tmpfs /var/lib/postgresql/data:rw,size=512m \
  --cap-drop ALL --cap-add CHOWN --cap-add DAC_OVERRIDE --cap-add FOWNER --cap-add SETGID --cap-add SETUID --security-opt no-new-privileges \
  -e POSTGRES_USER=rehearsal_super -e POSTGRES_DB=postgres -e "POSTGRES_INITDB_ARGS=--auth-host=scram-sha-256 --auth-local=trust" --env-file "$R/env/pg.env" \
  "$PG_IMAGE" -c password_encryption=scram-sha-256 -c max_connections=30 -c shared_buffers=32MB >/dev/null
rm -f "$R/env/pg.env"
ok=0
for n in $(seq 1 60); do
  if d exec "$PGC" pg_isready -U rehearsal_super -d postgres >/dev/null 2>&1; then ok=1; break; fi
  sleep 2
done
[ "$ok" = 1 ] || die "the throwaway PostgreSQL did not become ready"
pq() { d exec -i "$PGC" psql -U rehearsal_super -q -X -v ON_ERROR_STOP=1 -At -F '|' -d "${1:-postgres}"; }
printf "create role %s login password '%s';\n" "$DBU" "$APP_PW" | pq postgres >/dev/null || die "cannot create the throwaway role"
printf 'create database %s owner %s;\n' "$DBN" "$DBU" | pq postgres >/dev/null || die "cannot create the throwaway database"
say "throwaway PostgreSQL up on an internal network (data in tmpfs)"

# --- env files (names only ever printed) ------------------------------------------------------------------------
python3 - "$PREVIEW_ENV" "$R/env/rehearsal.env" "$R/env/migrate.env" "$ENV_KEYS" "$DBU" "$APP_PW" "$PGC" "$DBN" <<'PY' || die "cannot build the rehearsal env files"
import os, re, secrets, sys
src, out, mig, keys, user, pw, host, db = sys.argv[1:]
keys = keys.split(); vals = {}
for line in open(src, encoding="utf-8").read().split("\n"):
    m = re.match(r"^([A-Za-z_][A-Za-z0-9_]*)=(.*)$", line)
    if m and m.group(1) in keys:
        if m.group(1) in vals: sys.exit("duplicate key in preview env")
        vals[m.group(1)] = m.group(2)
vals.update({"DATABASE_URI": "postgresql://%s:%s@%s:5432/%s" % (user, pw, host, db), "PAYLOAD_SECRET": secrets.token_hex(32),
             "BETTER_AUTH_SECRET": secrets.token_hex(32), "NEXT_PUBLIC_SERVER_URL": "https://rehearsal.invalid",
             "MEMBER_AUTH_ORIGIN": "https://rehearsal.invalid", "SHOP_HOST": "shop.rehearsal.invalid", "KEY_GRANT_POLYGON_LIVE": "0"})
for path, ks in ((out, sorted(vals)), (mig, ["DATABASE_URI", "PAYLOAD_SECRET"])):
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w") as f: f.write("".join("%s=%s\n" % (k, vals[k]) for k in ks))
PY
unset SUPER_PW APP_PW

# --- migrate, as deploy-release does ------------------------------------------------------------------------------
say "migrate: payload migrate on the throwaway database"
DTIMEOUT=900 d run --rm --log-driver none --network "$NET" --env-file "$R/env/migrate.env" -e PAYLOAD_CONFIG_PATH=./src/payload.config.ts \
  -e NODE_OPTIONS="--no-deprecation --max-old-space-size=768" --memory 1g "$IMAGE" \
  node --import tsx ./node_modules/payload/bin.js --disable-transpile migrate >"$R/raw-migrate.out" 2>&1 || { tail -5 "$R/raw-migrate.out" | cut -c1-160; die "migrate failed (raw output in $R/raw-migrate.out)"; }
say "migrate: done ($(grep -c . "$R/raw-migrate.out" || true) output lines in $R/raw-migrate.out)"

# --- one script run ---------------------------------------------------------------------------------------------
# run_copy <label> <network> <env file> [extra docker args...] -- <script args...>
run_copy() {
  local label="$1" net="$2" envf="$3" rc=0 out="$R/raw-$1.out" total allowed; shift 3
  local rx=(); while [ "$1" != "--" ]; do rx+=("$1"); shift; done; shift
  DTIMEOUT=1800 d run --rm --name "rehearsal-$label-$ID" --network "$net" --user 1000:1000 --read-only --cap-drop ALL --security-opt no-new-privileges \
    --memory 768m --memory-swap 768m --pids-limit 128 --tmpfs /tmp:rw,nosuid,nodev,size=64m -v "$WORK:/work" "${rx[@]}" --env-file "$envf" \
    -e NODE_OPTIONS="--no-deprecation --max-old-space-size=640" \
    --entrypoint node "$IMAGE" --import tsx scripts/copy-content.ts "$@" >"$out" 2>&1 || rc=$?
  say "[$label] exit $rc"
  grep -E "$ALLOW" "$out" | head -40 | tee -a "$RECEIPT" || true
  total="$(grep -c '' "$out" || true)"; allowed="$(grep -cE "$ALLOW" "$out" || true)"
  say "[$label] $((total - allowed)) other output lines withheld (in $out)"
  return "$rc"
}
counts() { # per-table row counts of the throwaway database, "table|rows"
  printf "select table_name, (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %%I', table_name), false, true, '')))[1]::text from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by 1;\n" | pq "$DBN"
}

# --- export from the REAL preview database, read-only ------------------------------------------------------------
python3 - "$PREVIEW_ENV" "$R/env/preview.env" "$PREVIEW_TARGET" <<'PY' || die "cannot build the preview env (endpoint or URI shape)"
import os, re, sys
src, dst, expect = sys.argv[1:]
keep = ("DATABASE_URI PAYLOAD_SECRET BETTER_AUTH_SECRET NEXT_PUBLIC_SERVER_URL MEMBER_AUTH_ORIGIN SHOP_HOST MEMBER_WALLET_CHAIN_ID MEMBER_WALLET_OWNER_ADDRESS MEMBER_WALLET_LOCK_ADDRESS UNLOCK_SHARED_TICKET_EVENT_ID KEY_GRANT_POLYGON_EVENT_LOCKS").split()
v = {}
for line in open(src, encoding="utf-8").read().split("\n"):
    m = re.match(r"^([A-Za-z_][A-Za-z0-9_]*)=(.*)$", line)
    if m and m.group(1) in keep:
        if m.group(1) in v: sys.exit("duplicate key")
        v[m.group(1)] = m.group(2)
m = re.fullmatch(r"postgres(?:ql)?://[^:@/?#\s]+:[^@/?#\s]*@([A-Za-z0-9.-]+):([0-9]{1,5})/([A-Za-z0-9_]+)", v.get("DATABASE_URI", ""))
if not m or "%s:%s/%s" % m.groups() != expect: sys.exit("DATABASE_URI is not the strict preview endpoint")
v["KEY_GRANT_POLYGON_LIVE"] = "0"
fd = os.open(dst, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
with os.fdopen(fd, "w") as f: f.write("".join("%s=%s\n" % (k, v[k]) for k in sorted(v)))
PY
say "export: from the real preview database, read-only (preview media mounted read-only)"
run_copy export "$PREVIEW_NET" "$R/env/preview.env" -v "$PREVIEW_MEDIA:/staging/media:ro" -e MEDIA_SOURCE_DIR=/staging/media -- export --out /work/content.json || die "export failed"
{ [ -s "$WORK/content.json" ] && [ -f "$WORK/media-manifest.txt" ]; } || die "export wrote no content.json or manifest"
n=0
while IFS= read -r f || [ -n "$f" ]; do
  [ -n "$f" ] || continue
  [[ "$f" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || die "an unsafe filename in the manifest"
  { [ -f "$PREVIEW_MEDIA/$f" ] && [ ! -L "$PREVIEW_MEDIA/$f" ]; } || die "a manifest file is missing or a link"
  cp -- "$PREVIEW_MEDIA/$f" "$STAGE/$f"; chown 1000:1000 "$STAGE/$f"; chmod 400 "$STAGE/$f"
  [ "$(sha "$PREVIEW_MEDIA/$f")" = "$(sha "$STAGE/$f")" ] || die "sha256 differs after staging a media file"
  n=$((n + 1))
done < "$WORK/media-manifest.txt"
say "media: $n files staged read-only"

# --- import: dry run, apply, SECOND apply in a fresh process --------------------------------------------------
IMPX=(-v "$STAGE:/staging/media:ro" -e MEDIA_SOURCE_DIR=/staging/media -v "$DEST:/app/media")
say "tables with rows before any import (migrations only): $(counts | grep -v '|0$' | cut -d'|' -f1 | tr '\n' ' ')"
run_copy dryrun "$NET" "$R/env/rehearsal.env" "${IMPX[@]}" -- import --in /work/content.json --expect-db "$DBN" || die "dry run failed"
say "tables with rows after the dry run: $(counts | grep -v '|0$' | cut -d'|' -f1 | tr '\n' ' ')"
rc1=0; run_copy apply1 "$NET" "$R/env/rehearsal.env" "${IMPX[@]}" -- import --in /work/content.json --expect-db "$DBN" --apply || rc1=$?
counts > "$R/counts-1.txt" || true; ( cd "$DEST" && find . -type f | sort ) > "$R/files-1.txt"
say "after apply 1 (exit $rc1): $(wc -l < "$R/counts-1.txt" | tr -d ' ') tables, $(wc -l < "$R/files-1.txt" | tr -d ' ') uploaded files"
rc2=0; run_copy apply2 "$NET" "$R/env/rehearsal.env" "${IMPX[@]}" -- import --in /work/content.json --expect-db "$DBN" --apply || rc2=$?
counts > "$R/counts-2.txt" || true; ( cd "$DEST" && find . -type f | sort ) > "$R/files-2.txt"
say "after apply 2 (exit $rc2): $(wc -l < "$R/counts-2.txt" | tr -d ' ') tables, $(wc -l < "$R/files-2.txt" | tr -d ' ') uploaded files"
{ echo "--- row counts after apply 1 (non-zero tables)"; grep -v '|0$' "$R/counts-1.txt" || true
  echo "--- row count DIFFERENCES apply 1 -> apply 2 (empty = identical)"; diff "$R/counts-1.txt" "$R/counts-2.txt" || true
  echo "--- uploaded filenames after apply 1"; cat "$R/files-1.txt"
  echo "--- filename DIFFERENCES apply 1 -> apply 2 (empty = identical)"; diff "$R/files-1.txt" "$R/files-2.txt" || true; } | tee -a "$RECEIPT"
if [ "$rc1" = 0 ] && [ "$rc2" = 0 ] && diff -q "$R/counts-1.txt" "$R/counts-2.txt" >/dev/null && diff -q "$R/files-1.txt" "$R/files-2.txt" >/dev/null; then
  say "RESULT: the second apply in a fresh process succeeded and changed nothing (counts and filenames identical)"
else
  say "RESULT: NOT CLEAN: apply 1 exit $rc1, apply 2 exit $rc2, or the counts/filenames differ; see the sections above and $R/raw-*.out"
  exit 1
fi
