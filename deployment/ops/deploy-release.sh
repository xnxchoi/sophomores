#!/usr/bin/env bash
# sophomores-deploy-release <preview|production> <app image digest> <migrate image digest> <caller ref refs/heads/<branch>>   (optional GHCR read token on stdin)
#
# The one ordered deploy path for a target: back up its database, migrate it, then swap the app (deploy-swap.sh).
# Installed on the VPS as /usr/local/sbin/sophomores-deploy-release (root 0755). deploy-swap.sh never migrates; this
# script runs it only after the migration has PASSed. deployment/VPS-OPS.md, "Deploy: migrate, then swap".
#
# Order, fail-closed. Any failure stops the run, and the swap does not start:
#   1. take the target lock (the swap's own lock file, fd 9) and hold it until the run ends, through the swap; refuse
#      while a state file is unresolved;
#   2. pull both images (the app image exactly APP_IMAGE's repository, the migrate image exactly
#      MIGRATE_IMAGE_REPO@sha256:<64 hex>) and refuse unless both carry the same release label
#      (org.opencontainers.image.version, a 40-hex commit SHA). The label is a consistency check, not provenance:
#      the deploy workflow checks the migrate digest against a key-grant build receipt before it calls this script;
#   3. back up the target database with its systemd unit (BACKUP_UNIT), then prove a dump newer than the one before
#      the run exists in BACKUP_DIR and verifies against its .sha256;
#   4. migrate, in the migrate image, on MIGRATE_NETWORK, with a migration-only env (DATABASE_URI and PAYLOAD_SECRET
#      copied from the target's app env, nothing else), no stdin, bounded in time, container removed afterwards:
#      payload migrate:status, payload migrate, then a pending check that every migration file the image ships is
#      recorded in payload_migrations. Pending migrations after migrate refuse the run;
#   5. run deploy-swap.sh for the app image with --lock-held. It inherits fd 9 and checks that fd 9 is this target's
#      lock, so the lock is never released between migrate and swap. Its readiness gate rolls back an app whose
#      migrations are missing.
#
# Migrations must stay additive and compatible with the serving image: when the swap rolls back, the previous app keeps
# serving on the migrated database (VPS-OPS.md). Output to the caller is step names and PASS/FAIL only. Command output,
# with URLs and long hex redacted, stays on the VPS in /var/log/sophomores-deploy/<target>/<UTC>-release.log.
set -Eeuo pipefail
umask 077

TARGET="${1:-}"
APP_IMAGE="${2:-}"
MIGRATE_IMAGE="${3:-}"
# The caller's ref (the ref of the deploy run that dispatched this release): a branch, never a tag, PR or other ref.
# cosign pins its certificate ref claim to exactly this value. Production runs only from main.
CALLER_REF="${4:-}"
[[ "$CALLER_REF" =~ ^refs/heads/[A-Za-z0-9._/-]+$ ]] || { echo "deploy-release: FAIL: the 4th argument must be the caller branch, refs/heads/<branch>" >&2; exit 1; }
[ "$TARGET" != production ] || [ "$CALLER_REF" = refs/heads/main ] || { echo "deploy-release: FAIL: production releases come from refs/heads/main only" >&2; exit 1; }
case "$TARGET" in preview|production) ;; *) echo "deploy-release: FAIL: target must be preview or production" >&2; exit 1 ;; esac
CONF="/etc/sophomores/$TARGET/deploy.conf"
LOG_DIR="/var/log/sophomores-deploy/$TARGET"
STATE_DIR="/var/lib/sophomores-deploy/$TARGET"
STATE="$STATE_DIR/state.json"
SWAP=/usr/local/sbin/sophomores-deploy-swap
exec 3>&1
say() { echo "deploy-release: $*" >&3; }
die() { say "FAIL: $*"; exit 1; }

# The registry token, if any, arrives on stdin. It is handed on to the swap the same way, never on argv or in a log.
IFS= read -r -t 10 TOKEN || TOKEN=""

[ "$(stat -c '%U %a' "$CONF" 2>/dev/null)" = "root 600" ] || die "config missing or unsafe (root 0600 required)"
# shellcheck disable=SC1090
. "$CONF"
for key in APP_NAME APP_NETWORK APP_ALIAS ENV_FILE RUN_ARGS_FILE INGRESS_HEALTH_URL IMAGE_REPO \
  MIGRATE_IMAGE_REPO MIGRATE_NETWORK BACKUP_UNIT BACKUP_DIR BACKUP_GLOB; do
  [ -n "${!key:-}" ] || die "$key is not set in the config"
done
[ "$(stat -c '%U %a' "$ENV_FILE" 2>/dev/null)" = "root 600" ] || die "env file missing or not root 0600"
[[ "$IMAGE_REPO" =~ ^ghcr\.io/[a-z0-9._-]+(/[a-z0-9._-]+)+$ ]] || die "IMAGE_REPO must be a ghcr.io repository path"
[[ "$MIGRATE_IMAGE_REPO" =~ ^ghcr\.io/[a-z0-9._-]+(/[a-z0-9._-]+)+$ ]] || die "MIGRATE_IMAGE_REPO must be a ghcr.io repository path"

# Exactly the configured repositories at a digest. The sudoers entry passes any arguments, so this check is the only one.
if ! [[ "$APP_IMAGE" =~ ^(.+)@sha256:[0-9a-f]{64}$ ]] || [ "${BASH_REMATCH[1]}" != "$IMAGE_REPO" ]; then
  die "app image must be $IMAGE_REPO@sha256:<64 hex>"
fi
if ! [[ "$MIGRATE_IMAGE" =~ ^(.+)@sha256:[0-9a-f]{64}$ ]] || [ "${BASH_REMATCH[1]}" != "$MIGRATE_IMAGE_REPO" ]; then
  die "migrate image must be $MIGRATE_IMAGE_REPO@sha256:<64 hex>"
fi

install -d -m 700 /var/log/sophomores-deploy "$LOG_DIR" /var/lib/sophomores-deploy "$STATE_DIR"
# The same lock file as deploy-swap.sh. fd 9 stays open for the whole run, so the swap (a child) inherits it.
exec 9>"$STATE_DIR/lock"
flock -n 9 || die "another deploy or recovery for $TARGET is running"
[ ! -e "$STATE_DIR/toss-cutover-pending" ] || die "finish or undo the pending Toss cutover before a deploy"

LOG="$LOG_DIR/$(date -u +%Y%m%dT%H%M%SZ)-release.log"
exec >>"$LOG" 2>&1
echo "target $TARGET app $APP_IMAGE migrate $MIGRATE_IMAGE"

step() { echo "== $1"; say "$1"; }
d() { timeout --kill-after=10 "${DOCKER_TIMEOUT:-120}" docker "$@"; }
# Log redaction, applied to everything the migrate containers print before it reaches the log: the exact values of the
# two migration-env variables (the DB URI and the payload secret), then URLs and long hex. Nothing is written raw.
redact() {
  awk -v envf="$REDACT_FILE" 'BEGIN { while ((getline l < envf) > 0) sec[++n] = l; close(envf) }
    { for (k = 1; k <= n; k++) while ((p = index($0, sec[k])) > 0) $0 = substr($0, 1, p - 1) "<secret>" substr($0, p + length(sec[k])); print }' \
    | sed -E 's#[A-Za-z][A-Za-z0-9+.-]*://[^[:space:]]*#<url>#g; s#[0-9a-fA-F]{32,}#<hex>#g'
}
MIGRATE_CTR=""
DOCKER_CONFIG_DIR=""
MIGRATE_ENV=""
REDACT_FILE=""
cleanup() {
  [ -z "$MIGRATE_CTR" ] || d rm -f "$MIGRATE_CTR" >/dev/null 2>&1 || true
  [ -z "$DOCKER_CONFIG_DIR" ] || rm -rf "$DOCKER_CONFIG_DIR"
  [ -z "$MIGRATE_ENV" ] || rm -f "$MIGRATE_ENV"
  [ -z "$REDACT_FILE" ] || rm -f "$REDACT_FILE"
}
trap cleanup EXIT

step "preflight"
[ -e "$STATE" ] && die "an earlier deploy is unresolved ($STATE); run sophomores-deploy-recover $TARGET first"

# The migrate container gets only the two variables the payload config needs to load and connect. Nothing else from
# the app env goes into it: a migration does not need the app's other secrets.
MIGRATE_ENV="$(mktemp "$STATE_DIR/migrate-env.XXXXXX")"
if [ "$(grep -c '^DATABASE_URI=' "$ENV_FILE")" != 1 ] || [ "$(grep -c '^PAYLOAD_SECRET=' "$ENV_FILE")" != 1 ]; then
  die "the app env must define DATABASE_URI and PAYLOAD_SECRET, each exactly once"
fi
grep -E '^(DATABASE_URI|PAYLOAD_SECRET)=' "$ENV_FILE" > "$MIGRATE_ENV"

# The values the log must never show: the whole URI, the payload secret, and the DB user and password printed on their own.
REDACT_FILE="$(mktemp "$STATE_DIR/redact.XXXXXX")"
# Percent-decoding, so an encoded credential (%40 for @, say) is redacted in its plain form too.
urldecode() { local s="${1//+/ }"; printf '%b' "${s//%/\\x}"; }
db_uri="$(sed -n 's/^DATABASE_URI=//p' "$MIGRATE_ENV")"
pl_secret="$(sed -n 's/^PAYLOAD_SECRET=//p' "$MIGRATE_ENV")"
userinfo="${db_uri#*://}"; userinfo="${userinfo%%@*}"
db_user="${userinfo%%:*}"; db_pass=""
[[ "$userinfo" == *:* ]] && db_pass="${userinfo#*:}"
{
  printf '%s\n' "$db_uri" "$pl_secret" "$db_user" "$db_pass"
  printf '%s\n' "$(urldecode "$db_uri")" "$(urldecode "$db_user")" "$(urldecode "$db_pass")" "$(urldecode "$pl_secret")"
} | awk 'length($0) > 0 { print length($0) "\t" $0 }' | sort -u | sort -rn -k1,1 | cut -f2- > "$REDACT_FILE"
unset db_uri pl_secret userinfo db_user db_pass

step "pull images"
DOCKER_CONFIG_DIR="$(mktemp -d)"
export DOCKER_CONFIG="$DOCKER_CONFIG_DIR"
# An explicit empty GHCR auth entry disables host credential-helper discovery, as in deploy-swap.sh.
printf '%s\n' '{"auths":{"ghcr.io":{}}}' > "$DOCKER_CONFIG/config.json"
if [ -n "$TOKEN" ]; then
  printf '%s' "$TOKEN" | d login ghcr.io -u token --password-stdin || die "registry login failed"
fi
DOCKER_TIMEOUT=600 d pull --quiet "$APP_IMAGE" || die "pull of the app image failed; nothing migrated"
DOCKER_TIMEOUT=600 d pull --quiet "$MIGRATE_IMAGE" || die "pull of the migrate image failed; nothing migrated"

step "same release"
app_rev="$(d image inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$APP_IMAGE")" || app_rev=""
mig_rev="$(d image inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$MIGRATE_IMAGE")" || mig_rev=""
echo "release labels: app '$app_rev' migrate '$mig_rev'"
[[ "$app_rev" =~ ^[0-9a-f]{40}$ ]] || die "the app image has no release label; nothing migrated"
[[ "$mig_rev" =~ ^[0-9a-f]{40}$ ]] || die "the migrate image has no release label; nothing migrated"
[ "$app_rev" = "$mig_rev" ] || die "the migrate image is not from the app's release; nothing migrated"

# Provenance, checked on this host before anything is backed up or migrated: cosign verifies the keyless attestation
# of each digest (signed by this repository's build workflows, through GitHub's OIDC issuer), and the attested commit
# must equal the release label of that image. So each digest is a build of this commit, not any image in the repo.
COSIGN=/usr/local/bin/cosign
PREDICATE_TYPE=https://sophomores.co/attestations/release/v1
OIDC_ISSUER=https://token.actions.githubusercontent.com
# Two checks, both with cosign, both against the certificate (the GitHub OIDC claims in it), never the image label alone:
#   1. the signature: this repository, GitHub's issuer, and the identity regexp. Production: the build workflow on main only
#      (the ref is pinned, and the regexp anchors refs/heads/main). Preview: any branch of this repository, so preview
#      builds from a branch still deploy. Only then is the predicate's commit a signed claim; exactly one commit may be
#      signed for this digest, and the release label must be that commit.
#   2. the certificate: its source-commit claim must be that same commit (--certificate-github-workflow-sha).
# The workflow path is in the regexp too: build-image is reusable, so the path alone does not say who called it.
COSIGN_REPO_PIN=(--certificate-github-workflow-repository xnxchoi/sophomores)
GH_REPO=xnxchoi/sophomores
APP_IDENTITY='^https://github\.com/xnxchoi/sophomores/\.github/workflows/(build-image|deploy)\.yml@refs/heads/'
MIGRATE_IDENTITY='^https://github\.com/xnxchoi/sophomores/\.github/workflows/build-key-grant-image\.yml@refs/heads/'
if [ "$TARGET" = production ]; then
  APP_IDENTITY="${APP_IDENTITY}main\$"
  MIGRATE_IDENTITY="${MIGRATE_IDENTITY}main\$"
  REF_PIN=(--certificate-github-workflow-ref "$CALLER_REF")
else
  APP_IDENTITY="${APP_IDENTITY}[^@]+\$"
  MIGRATE_IDENTITY="${MIGRATE_IDENTITY}[^@]+\$"
  REF_PIN=(--certificate-github-workflow-ref "$CALLER_REF")
fi
verify_attested() { # $1 image@sha256 digest, $2 certificate identity regexp, $3 release label (the commit)
  # One verification, pinned to the label: cosign checks the certificate's own commit claim against the label, and its
  # output is the only source for the attested commit. Every attestation for this digest must carry a commit that equals
  # the label; one without a commit, or with another commit, is a refusal. No separate signed-commit guess is used.
  local ref="$1" ident="$2" label="$3" out
  [ -x "$COSIGN" ] || { echo "cosign is not installed at $COSIGN"; return 1; }
  out="$(timeout 180 "$COSIGN" verify-attestation --type "$PREDICATE_TYPE" --certificate-identity-regexp "$ident" \
    --certificate-oidc-issuer "$OIDC_ISSUER" "${COSIGN_REPO_PIN[@]}" "${REF_PIN[@]}" \
    --certificate-github-workflow-sha "$label" "$ref" 2>/dev/null)" || return 1
  printf '%s' "$out" | python3 -c '
import sys, json, base64
ref_hex, label = sys.argv[1], sys.argv[2]
text, dec = sys.stdin.read(), json.JSONDecoder()
found, i = 0, 0
while True:
    while i < len(text) and text[i].isspace(): i += 1
    if i >= len(text): break
    try:
        env, i = dec.raw_decode(text, i)
        st = json.loads(base64.b64decode(env["payload"]))
    except Exception:
        sys.exit(1)
    subjects = [x.get("digest", {}).get("sha256") for x in st.get("subject", [])]
    if ref_hex not in subjects: continue
    commit = st.get("predicate", {}).get("commit")
    if commit != label: sys.exit(1)
    found += 1
sys.exit(0 if found else 1)' "${ref##*@sha256:}" "$label"
}

newest_backup() { find "$BACKUP_DIR" -maxdepth 1 -type f -name "$BACKUP_GLOB" -printf '%f\n' | sort | tail -1; }

step "provenance"
verify_attested "$APP_IMAGE" "$APP_IDENTITY" "$app_rev" || die "the app image has no attestation for its commit; nothing migrated"
verify_attested "$MIGRATE_IMAGE" "$MIGRATE_IDENTITY" "$mig_rev" || die "the migrate image has no attestation for its commit; nothing migrated"

step "back up database"
before="$(newest_backup)"
systemctl start "$BACKUP_UNIT" || die "backup unit $BACKUP_UNIT failed; nothing migrated"
result="$(systemctl show -p Result --value "$BACKUP_UNIT")"
[ "$result" = success ] || die "backup unit result is '$result'; nothing migrated"
after="$(newest_backup)"
{ [ -n "$after" ] && [[ "$after" > "$before" ]]; } || die "the backup left no new dump in $BACKUP_DIR; nothing migrated"
( cd "$BACKUP_DIR" && sha256sum -c --quiet -- "$after.sha256" ) || die "the new dump does not verify; nothing migrated"

# One payload command in a fresh container: the migrate image's own node and payload CLI, the migration-only env, the
# database network, no stdin. Output is redacted. Removed afterwards whatever happened, and bounded by DOCKER_TIMEOUT.
payload() {
  local ctr rc=0
  ctr="sophomores-migrate-$TARGET-$(date -u +%Y%m%dT%H%M%SZ)-$$"
  MIGRATE_CTR="$ctr"
  d run --name "$ctr" --log-driver none --network "$MIGRATE_NETWORK" --env-file "$MIGRATE_ENV" \
    -e PAYLOAD_CONFIG_PATH=./src/payload.config.ts -e NODE_OPTIONS="--no-deprecation --max-old-space-size=768" \
    --memory 1g "$MIGRATE_IMAGE" node --import tsx ./node_modules/payload/bin.js --disable-transpile "$@" 2>&1 | redact || rc=$?
  d rm -f "$ctr" >/dev/null 2>&1 || true
  MIGRATE_CTR=""
  return "$rc"
}

# Every migration file the image ships (src/payload/migrations, the same names the readiness route compares) must be
# recorded in payload_migrations. It prints counts only, and exits non-zero when any is missing.
pending_check() {
  local ctr rc=0
  ctr="sophomores-pending-$TARGET-$(date -u +%Y%m%dT%H%M%SZ)-$$"
  MIGRATE_CTR="$ctr"
  d run --name "$ctr" --log-driver none --network "$MIGRATE_NETWORK" --env-file "$MIGRATE_ENV" --memory 512m "$MIGRATE_IMAGE" \
    node -e "const fs=require('fs');const {Client}=require('pg');const shipped=fs.readdirSync('src/payload/migrations').filter(f=>/^[0-9]{8}_[0-9]{6}.*\\.ts$/.test(f)).map(f=>f.replace(/\\.ts$/,''));(async()=>{const c=new Client({connectionString:process.env.DATABASE_URI});await c.connect();const r=await c.query('SELECT name FROM payload_migrations');await c.end();const applied=new Set(r.rows.map(x=>x.name));const missing=shipped.filter(n=>!applied.has(n));console.log('shipped '+shipped.length+' missing '+missing.length);process.exit(missing.length?1:0);})().catch(()=>{console.error('pending check could not read the database');process.exit(1);});" \
    2>&1 | redact || rc=$?
  d rm -f "$ctr" >/dev/null 2>&1 || true
  MIGRATE_CTR=""
  return "$rc"
}

step "migrate status"
DOCKER_TIMEOUT=600 payload migrate:status || die "migrate:status failed; the app was not swapped"
step "migrate"
DOCKER_TIMEOUT=600 payload migrate || die "migrate failed; the app was not swapped (see the log)"
step "pending migrations"
DOCKER_TIMEOUT=600 pending_check || die "migrations still pending after migrate; the app was not swapped"

# fd 9 (the lock) stays open: the swap inherits it, and --lock-held makes it check that fd 9 holds this target's lock.
step "swap"
if printf '%s\n' "$TOKEN" | "$SWAP" "$TARGET" "$APP_IMAGE" --lock-held 1>&3 2>&3; then
  say "PASS ($TARGET): migrated, then swapped to $APP_IMAGE"
else
  say "FAIL ($TARGET): migrated; the swap did not pass (it rolled back or stopped; see its log)"
  exit 1
fi
