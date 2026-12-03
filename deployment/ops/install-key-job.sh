#!/usr/bin/env bash
# install-key-job.sh: installs the Polygon key job on the preview VPS (deployment/KEY-GRANTS.md, "On the preview VPS"
# and "Preview go-live"). Root. Idempotent: every step checks what is there and only writes what differs.
#
#   install-key-job.sh --status
#   install-key-job.sh [--dry-run] --repo-dir <clean checkout> --release <full SHA> --app-env <preview app.env> \
#       --image ghcr.io/<owner>/sophomores-key-grant@sha256:<64 hex> (from the build-key-grant-image workflow) \
#       --db-network <docker network the app reaches its DB on> [--signer-file <path>] [--rpc-file <path>] \
#       [--max-cost-wei <wei>] [--alert-to <address>] [--mail-network <docker network with SMTP egress>] \
#       [--read-role --db-container <name> --db-superuser <role>] [--go-live]
#
# What it never does: restart Docker, edit /etc/docker/daemon.json, print a file's contents, a secret or an env value,
# or broadcast anything. The Docker drop-in (docker.service.d/key-grant-fence.conf) only adds Wants=/After= ordering
# for the next Docker start; `systemctl daemon-reload` does not restart docker.service, so The Hideaway and the preview
# keep running. Creating the key job's egress network is a normal `docker network create`, also without a restart.
# The runner image is built on GitHub (build-key-grant-image.yml) and pulled here by digest: this 3 GiB host also runs
# The Hideaway, and a `pnpm install` inside `docker build` could OOM it. --build-here (instead of --image) builds on the
# host anyway; use it only on a host with the memory for it.
#
# Without --go-live the tick timer stays disabled and KJ/config/scheduled.env is absent, so nothing can grant.
# --go-live writes scheduled.env (KEY_GRANT_POLYGON_LIVE=1) and enables key-grant-tick.timer, after every check passes.
set -euo pipefail
umask 077

KJ=/var/lib/sophomores-key-grant
UNIT_DIR=/etc/systemd/system
GUARD=/usr/local/sbin/kj-guard
TICK_UID=1000 ALERT_GID=2001 MAIL_UID=2002
KJNET=sophomores-key-grant-egress BRIDGE=kjegress0
KJ_SUBNET=172.31.250.0/24 KJ_RANGE=172.31.250.0/25 KJ_GW=172.31.250.1
PROBE_ADDR=172.31.250.250/24 PROBE_TARGET=1.1.1.1 TICK_MEMORY=768m
IMAGE_REPO=sophomores-key-grant
# Public pins (src/lib/commerce/keys/unlock/edition-i.ts); never secrets.
PUBLIC_ENV="MEMBER_WALLET_CHAIN_ID=137
MEMBER_WALLET_OWNER_ADDRESS=0xe2f6f26929a4f27cd39aa24a850dbf285ab81fc7
MEMBER_WALLET_LOCK_ADDRESS=0xcc95180d590365d88f8aad870c264d127b221506
UNLOCK_SHARED_TICKET_EVENT_ID=c3a51e07-5d2b-4f6e-9a41-7e0b2d6f0003
KEY_GRANT_POLYGON_EVENT_LOCKS=0xef6414927acb08f4d5a35cc9e5de07b9f3255060"
GRANTER=0x2CDb060E373F0EFE93BefFD1478cdE739cBc5336
UNITS="key-grant-tick.service key-grant-tick.timer key-grant-first-run.service key-grant-tick-failed.service
key-grant-alert-mail.service key-grant-alert-mail.timer key-grant-fence-restore.service key-grant-fence-probe.service
key-grant-fence-sweep.service key-grant-fence-sweep.path key-grant-fence-sweep.timer"

DRY=0 GO_LIVE=0 READ_ROLE=0 STATUS=0
REPO="" RELEASE="" APP_ENV="" DBNET="" SIGNER_FILE="" RPC_FILE="" MAX_COST="" ALERT_TO="" MAILNET=bridge
DB_CONTAINER="" DB_SUPERUSER="" IMAGE_REF="" BUILD_HERE=0

say() { printf '%s\n' "$*"; }
die() { printf 'refused: %s\n' "$*" >&2; exit 1; }
act() { # act <description> <command...>: prints the action; runs it unless --dry-run
  local what="$1"; shift
  if [ "$DRY" = 1 ]; then say "would: $what"; else say "do: $what"; "$@"; fi
}

while [ $# -gt 0 ]; do
  case "$1" in
    --status) STATUS=1 ;;
    --dry-run) DRY=1 ;;
    --go-live) GO_LIVE=1 ;;
    --read-role) READ_ROLE=1 ;;
    --repo-dir) REPO="${2:?}"; shift ;;
    --release) RELEASE="${2:?}"; shift ;;
    --image) IMAGE_REF="${2:?}"; shift ;;
    --build-here) BUILD_HERE=1 ;;
    --app-env) APP_ENV="${2:?}"; shift ;;
    --db-network) DBNET="${2:?}"; shift ;;
    --mail-network) MAILNET="${2:?}"; shift ;;
    --signer-file) SIGNER_FILE="${2:?}"; shift ;;
    --rpc-file) RPC_FILE="${2:?}"; shift ;;
    --max-cost-wei) MAX_COST="${2:?}"; shift ;;
    --alert-to) ALERT_TO="${2:?}"; shift ;;
    --db-container) DB_CONTAINER="${2:?}"; shift ;;
    --db-superuser) DB_SUPERUSER="${2:?}"; shift ;;
    *) die "unknown argument $1" ;;
  esac
  shift
done
[ "$(id -u)" = 0 ] || die "run as root"

owner_mode() { stat -c '%u:%g %a' "$1" 2>/dev/null || echo missing; }

# ---- status -------------------------------------------------------------------------------------------------------
status() {
  local f u id conf_image
  say "kj-guard: $([ -x "$GUARD" ] && echo "installed $(sha256sum "$GUARD" | cut -c1-12)" || echo missing)"
  for f in rpc/polygon-rpc.env signer/polygon-key-granter.env config/guard.conf config/key-job.env config/queue-read.env \
    config/scheduled.env config/live.env mail/alert-mail.env; do say "file $f: $(owner_mode "$KJ/$f")"; done
  for f in alerts/spool alerts/mailer fence; do say "dir $f: $(owner_mode "$KJ/$f")"; done
  say "fence markers: $(find "$KJ/fence" -maxdepth 1 -type f 2>/dev/null | grep -cE '/[0-9a-f]{16}$' || true)"
  say "fence tables: $(nft list tables 2>/dev/null | grep -c 'key_grant_fence_' || true)"
  say "docker drop-in: $([ -f "$UNIT_DIR/docker.service.d/key-grant-fence.conf" ] && echo installed || echo missing)"
  for u in $UNITS; do
    [ -f "$UNIT_DIR/$u" ] || { say "unit $u: missing"; continue; }
    say "unit $u: $(systemctl is-enabled "$u" 2>/dev/null || true) $(systemctl is-active "$u" 2>/dev/null || true)"
  done
  say "network $KJNET: $(docker network inspect -f '{{index .Options "com.docker.network.bridge.name"}}' "$KJNET" 2>/dev/null || echo missing)"
  conf_image="$(sed -nE 's/^IMAGE=(.*)$/\1/p' "$KJ/config/guard.conf" 2>/dev/null || true)"
  id="$( [ -n "$conf_image" ] && docker image inspect -f '{{.Id}}' "$conf_image" 2>/dev/null || true)"
  say "guard.conf IMAGE: ${conf_image:-unset} ($([ -n "$id" ] && echo loaded || echo not loaded))"
  say "runner images: $(docker image ls --digests --format '{{.Repository}}@{{.Digest}}' 2>/dev/null | grep sophomores-key-grant | tr '\n' ' ')"
  say "scheduled live: $([ -f "$KJ/config/scheduled.env" ] && echo on || echo off)"
  say "users: tick uid $TICK_UID $(getent passwd $TICK_UID | cut -d: -f1 || echo none), alerts gid $ALERT_GID $(getent group $ALERT_GID | cut -d: -f1 || echo none), mail uid $MAIL_UID $(getent passwd $MAIL_UID | cut -d: -f1 || echo none)"
}
if [ "$STATUS" = 1 ]; then status; exit 0; fi

# ---- inputs -------------------------------------------------------------------------------------------------------
[ -d "$REPO/.git" ] || [ -f "$REPO/.git" ] || die "--repo-dir must be a git checkout"
[[ "$RELEASE" =~ ^[0-9a-f]{40}$ ]] || die "--release must be a full commit SHA"
git -C "$REPO" cat-file -e "$RELEASE^{commit}" 2>/dev/null || die "release not in --repo-dir"
[ -f "$APP_ENV" ] || die "--app-env missing"
if [ "$BUILD_HERE" = 1 ]; then [ -z "$IMAGE_REF" ] || die "--image and --build-here are exclusive"
else [[ "$IMAGE_REF" =~ ^[a-z0-9][a-z0-9._/-]*@sha256:[0-9a-f]{64}$ ]] || die "--image must be <repo>@sha256:<64 hex>"; fi
[[ "$DBNET" =~ ^[a-z0-9][a-z0-9_.-]{0,62}$ ]] || die "--db-network invalid"
[[ "$MAILNET" =~ ^[a-z0-9][a-z0-9_.-]{0,62}$ ]] || die "--mail-network invalid"
docker network inspect "$DBNET" >/dev/null 2>&1 || die "--db-network does not exist"
[ -z "$MAX_COST" ] || [[ "$MAX_COST" =~ ^[1-9][0-9]{0,30}$ ]] || die "--max-cost-wei invalid"
[ "$GO_LIVE" = 0 ] || [ -n "$MAX_COST" ] || [ -f "$KJ/config/key-job.env" ] || die "--go-live needs --max-cost-wei"
# Never change the guard, its config or the image under a running key job: a run whose image or config changes
# mid-flight cannot be proven quiescent, and the guard fences (3 Dec, 00:40: an install landed 10 s into a tick).
# Pause the timer and wait for any tick or first run to end; the timer comes back at the end of a successful install.
TIMER_WAS_ACTIVE=0
if [ "$DRY" = 0 ]; then
  if systemctl is-active -q key-grant-tick.timer 2>/dev/null; then TIMER_WAS_ACTIVE=1; act "pause key-grant-tick.timer for the install" systemctl stop key-grant-tick.timer; fi
  for _ in $(seq 1 60); do
    systemctl is-active -q key-grant-tick.service key-grant-first-run.service 2>/dev/null || break
    sleep 2
  done
  ! systemctl is-active -q key-grant-tick.service key-grant-first-run.service 2>/dev/null ||
    die "a key job is still running after 120 s; the timer is paused. Check it, then rerun the install"
fi
release_file() { git -C "$REPO" show "$RELEASE:$1"; }
# put_release <repo path> <dest> <uid:gid> <mode>: the release's exact bytes; refuses a path the release lacks.
put_release() {
  local tmp; tmp="$(mktemp)"
  release_file "$1" >"$tmp" 2>/dev/null || { rm -f "$tmp"; die "release has no $1"; }
  put "$2" "$3" "$4" <"$tmp"; rm -f "$tmp"
}

# One value from the app env, unquoted, never printed. Refuses values node --env-file would read differently.
app_value() {
  local v
  v="$(sed -nE "s/^$1=(.*)$/\1/p" "$APP_ENV" | tail -1)"
  [ -n "$v" ] || die "app env has no $1"
  [[ "$v" =~ ^[^[:space:]\"\'\`#]([^#]*[^[:space:]#])?$ ]] || die "app env $1 is quoted or has spaces or #; unquote it first"
  printf '%s' "$v"
}

# Writes stdin to <path> at <owner> <mode> only if the content differs (compared by hash, never shown).
put() {
  local path="$1" owner="$2" mode="$3" tmp
  tmp="$(mktemp)"; cat >"$tmp"
  if [ -f "$path" ] && cmp -s "$tmp" "$path" && [ "$(owner_mode "$path")" = "${owner} ${mode}" ]; then
    say "ok: $path"; rm -f "$tmp"; return
  fi
  if [ "$DRY" = 1 ]; then say "would: write $path ($owner $mode)"; rm -f "$tmp"; return; fi
  say "do: write $path ($owner $mode)"
  install -o "${owner%%:*}" -g "${owner##*:}" -m "$mode" "$tmp" "$path"; rm -f "$tmp"
}
ensure_dir() { # ensure_dir <path> <uid:gid> <mode>
  [ ! -L "$1" ] || die "$1 is a symlink"
  if [ -d "$1" ] && [ "$(owner_mode "$1")" = "$2 $3" ]; then say "ok: $1/"; return; fi
  act "dir $1 ($2 $3)" sh -c 'mkdir -p "$1" && chown "$2" "$1" && chmod "$3" "$1"' _ "$1" "$2" "$3"
}

# Read once at top level: a missing or unsafe value stops the script here (set -e), never writes an empty value.
DB_URI="$(app_value DATABASE_URI)"; APP_PAYLOAD_SECRET="$(app_value PAYLOAD_SECRET)"; APP_AUTH_SECRET="$(app_value BETTER_AUTH_SECRET)"
if [ -n "$ALERT_TO" ]; then
  SMTP_HOST="$(app_value MEMBER_AUTH_SMTP_HOST)"; SMTP_PORT="$(app_value MEMBER_AUTH_SMTP_PORT)"
  SMTP_USER="$(app_value MEMBER_AUTH_SMTP_USERNAME)"; SMTP_PASS="$(app_value MEMBER_AUTH_SMTP_PASSWORD)"
  SMTP_FROM="$(app_value MEMBER_AUTH_SMTP_FROM)"
fi

# ---- users and directories ----------------------------------------------------------------------------------------
# The tick runs as the image's node user (uid 1000); on this host uid 1000 may be an existing login, which then owns
# the two owner files. That is the design (deployment/KEY-GRANTS.md); the files are still only mounted read-only.
if ! getent group "$ALERT_GID" >/dev/null; then act "group kjalerts ($ALERT_GID)" groupadd -g "$ALERT_GID" kjalerts
elif [ "$(getent group "$ALERT_GID" | cut -d: -f1)" != kjalerts ]; then die "gid $ALERT_GID belongs to another group"; fi
if ! getent passwd "$MAIL_UID" >/dev/null; then
  act "group kjmail ($MAIL_UID)" groupadd -g "$MAIL_UID" kjmail
  act "user kjmail ($MAIL_UID, no login)" useradd -r -u "$MAIL_UID" -g "$MAIL_UID" -G "$ALERT_GID" -s /usr/sbin/nologin -M kjmail
elif [ "$(getent passwd "$MAIL_UID" | cut -d: -f1)" != kjmail ]; then die "uid $MAIL_UID belongs to another user"; fi

ensure_dir "$KJ" 0:0 700
ensure_dir "$KJ/rpc" "$TICK_UID:$TICK_UID" 700
ensure_dir "$KJ/signer" "$TICK_UID:$TICK_UID" 700
ensure_dir "$KJ/config" 0:0 700
ensure_dir "$KJ/mail" 0:0 700
ensure_dir "$KJ/alerts" 0:0 755
ensure_dir "$KJ/alerts/spool" "$TICK_UID:$ALERT_GID" 2770
ensure_dir "$KJ/alerts/mailer" "$MAIL_UID:$ALERT_GID" 700
ensure_dir "$KJ/fence" 0:0 700

# ---- owner files (copied, never shown) ----------------------------------------------------------------------------
copy_owner_file() { # copy_owner_file <source> <dest> <required key>
  [ -f "$1" ] && [ ! -L "$1" ] || die "$1 is missing or a symlink"
  grep -q "^$3=" "$1" || die "$1 has no $3"
  put "$2" "$TICK_UID:$TICK_UID" 600 <"$1"
}
[ -z "$SIGNER_FILE" ] || copy_owner_file "$SIGNER_FILE" "$KJ/signer/polygon-key-granter.env" UNLOCK_LIVE_GRANTER_PRIVATE_KEY
[ -z "$RPC_FILE" ] || copy_owner_file "$RPC_FILE" "$KJ/rpc/polygon-rpc.env" KEY_GRANT_POLYGON_RPC_URL
[ -f "$KJ/signer/polygon-key-granter.env" ] || [ "$DRY" = 1 ] || die "no signer file yet: pass --signer-file"
[ -f "$KJ/rpc/polygon-rpc.env" ] || [ "$DRY" = 1 ] || die "no RPC file yet: pass --rpc-file"
if [ -f "$KJ/signer/polygon-key-granter.env" ]; then
  [ "$(sed -nE 's/^UNLOCK_LIVE_GRANTER_ADDRESS=(.*)$/\1/p' "$KJ/signer/polygon-key-granter.env" | tr 'A-F' 'a-f')" = \
    "$(printf '%s' "$GRANTER" | tr 'A-F' 'a-f')" ] || die "signer file is not the pinned granter"
fi

# ---- env files ----------------------------------------------------------------------------------------------------
if [ -z "$MAX_COST" ] && [ -f "$KJ/config/key-job.env" ]; then
  MAX_COST="$(sed -nE 's/^KEY_GRANT_POLYGON_MAX_COST_WEI=(.*)$/\1/p' "$KJ/config/key-job.env")"
fi
{
  printf 'DATABASE_URI=%s\nPAYLOAD_SECRET=%s\nBETTER_AUTH_SECRET=%s\n' \
    "$DB_URI" "$APP_PAYLOAD_SECRET" "$APP_AUTH_SECRET"
  printf '%s\n' "$PUBLIC_ENV"
  [ -z "$MAX_COST" ] || printf 'KEY_GRANT_POLYGON_MAX_COST_WEI=%s\n' "$MAX_COST"
} | put "$KJ/config/key-job.env" "$TICK_UID:$TICK_UID" 400

if [ -n "$ALERT_TO" ]; then
  [[ "$ALERT_TO" =~ ^[^[:space:]@\"\'#]+@[^[:space:]@\"\'#]+$ ]] || die "--alert-to invalid"
  {
    printf 'MEMBER_AUTH_MAIL_MODE=smtp\nMEMBER_AUTH_SMTP_HOST=%s\nMEMBER_AUTH_SMTP_PORT=%s\nMEMBER_AUTH_SMTP_USERNAME=%s\n' \
      "$SMTP_HOST" "$SMTP_PORT" "$SMTP_USER"
    printf 'MEMBER_AUTH_SMTP_PASSWORD=%s\nMEMBER_AUTH_SMTP_FROM=%s\nKEY_GRANT_ALERT_TO=%s\n' "$SMTP_PASS" "$SMTP_FROM" "$ALERT_TO"
  } | put "$KJ/mail/alert-mail.env" "$MAIL_UID:$MAIL_UID" 400
else
  say "skip: alert mail (no --alert-to); fence and over-cap alerts stay in the spool and the journal"
fi

# ---- read-only receipt role (optional; only kj-guard receipt / first runs need it) --------------------------------
# A Postgres role is not Payload data: no Payload API creates roles or grants, so this is ops SQL
# (deployment/ops/key-grant-read-role.sql), run through the DB container's own psql. The password is random, goes in
# over stdin and only into queue-read.env.
if [ "$READ_ROLE" = 1 ]; then
  [ -n "$DB_CONTAINER" ] && [[ "$DB_SUPERUSER" =~ ^[a-z_][a-z0-9_]{0,62}$ ]] || die "--read-role needs --db-container and --db-superuser"
  [[ "$DB_URI" =~ ^(postgres(ql)?://)[^@/]+@([^/?]+)/([A-Za-z0-9_]+)(\?.*)?$ ]] || die "DATABASE_URI shape not recognised"
  scheme="${BASH_REMATCH[1]}" hostport="${BASH_REMATCH[3]}" dbname="${BASH_REMATCH[4]}" query="${BASH_REMATCH[5]}"
  sql="$(mktemp)"; release_file deployment/ops/key-grant-read-role.sql >"$sql" || die "release has no key-grant-read-role.sql"
  pw=""
  [ -f "$KJ/config/queue-read.env" ] || pw="$(od -An -N24 -tx1 /dev/urandom | tr -d ' \n')"
  if [ "$DRY" = 1 ]; then
    say "would: role sophomores_key_grant_read (SELECT only, read-only sessions) in $dbname$([ -n "$pw" ] && echo ', new password')"
  else
    # Re-run after migrations too: it grants SELECT on tables added since (the password is kept unless queue-read.env is gone).
    say "do: role sophomores_key_grant_read (SELECT only) in $dbname$([ -n "$pw" ] && echo ', new password')"
    { printf '\\set db %s\n' "$dbname"; [ -z "$pw" ] || printf '\\set pw %s\n' "$pw"; cat "$sql"; } |
      docker exec -i "$DB_CONTAINER" psql -q -X -v ON_ERROR_STOP=1 -U "$DB_SUPERUSER" -d "$dbname" >/dev/null
    if [ -n "$pw" ]; then
      printf 'DATABASE_URI=%ssophomores_key_grant_read:%s@%s/%s%s\nPAYLOAD_SECRET=%s\nBETTER_AUTH_SECRET=%s\nKEY_GRANT_POLYGON_EVENT_LOCKS=%s\n' \
        "$scheme" "$pw" "$hostport" "$dbname" "$query" "$APP_PAYLOAD_SECRET" "$APP_AUTH_SECRET" \
        0xef6414927acb08f4d5a35cc9e5de07b9f3255060 | put "$KJ/config/queue-read.env" "$TICK_UID:$TICK_UID" 400
    fi
  fi
  rm -f "$sql"; unset pw
fi

# ---- guard and units, from the release (exact bytes) ---------------------------------------------------------------
put_release deployment/ops/kj-guard.sh "$GUARD" 0:0 700
for u in $UNITS; do put_release "deployment/ops/$u" "$UNIT_DIR/$u" 0:0 644; done
ensure_dir "$UNIT_DIR/docker.service.d" 0:0 755
put_release deployment/ops/docker.service.d/key-grant-fence.conf "$UNIT_DIR/docker.service.d/key-grant-fence.conf" 0:0 644
act "systemctl daemon-reload (no service restarts)" systemctl daemon-reload

# ---- egress network -----------------------------------------------------------------------------------------------
if docker network inspect "$KJNET" >/dev/null 2>&1; then
  [ "$(docker network inspect -f '{{index .Options "com.docker.network.bridge.name"}}' "$KJNET")" = "$BRIDGE" ] ||
    die "$KJNET exists with another bridge name"
  say "ok: network $KJNET"
else
  act "docker network $KJNET (bridge $BRIDGE, $KJ_SUBNET)" docker network create --driver bridge \
    -o com.docker.network.bridge.name="$BRIDGE" --subnet "$KJ_SUBNET" --ip-range "$KJ_RANGE" --gateway "$KJ_GW" "$KJNET"
fi

# ---- runner image -------------------------------------------------------------------------------------------------
if [ "$BUILD_HERE" = 0 ]; then
  if docker image inspect "$IMAGE_REF" >/dev/null 2>&1; then say "ok: image $IMAGE_REF present"
  else act "pull $IMAGE_REF" sh -c 'docker pull -q "$1" >/dev/null' _ "$IMAGE_REF"; fi
  if [ "$DRY" = 0 ]; then
    # Pulled by digest, so the content is the digest's; check the record and the platform before trusting it.
    docker image inspect -f '{{range .RepoDigests}}{{println .}}{{end}}' "$IMAGE_REF" | grep -qxF "$IMAGE_REF" ||
      die "pulled image does not carry digest ${IMAGE_REF##*@}"
    [ "$(docker image inspect -f '{{.Os}}/{{.Architecture}}' "$IMAGE_REF")" = linux/amd64 ] || die "image is not linux/amd64"
  fi
  IMAGE_ID="$(docker image inspect -f '{{.Id}}' "$IMAGE_REF" 2>/dev/null || echo "sha256:$(printf '0%.0s' {1..64})")"
else
  TAG="$IMAGE_REPO:$RELEASE"
  if docker image inspect "$TAG" >/dev/null 2>&1; then say "ok: image $TAG"
  elif [ "$DRY" = 1 ]; then say "would: build $TAG on this host from $RELEASE (--build-here: pnpm install inside)"
  else
    say "do: build $TAG on this host from $RELEASE (--build-here: pnpm install inside; several minutes)"
    git -C "$REPO" archive --format=tar "$RELEASE" |
      docker build --platform linux/amd64 -f deployment/Dockerfile.key-grant -t "$TAG" - >/dev/null
  fi
  IMAGE_ID="$(docker image inspect -f '{{.Id}}' "$TAG" 2>/dev/null || echo "sha256:$(printf '0%.0s' {1..64})")"
fi
say "image config ID for guard.conf: $IMAGE_ID"

# ---- guard.conf ---------------------------------------------------------------------------------------------------
# FENCE_LIST_SHA: this host's nft listing of a fence table, made in a throwaway network namespace so no table ever
# appears in the host's ruleset (one there would read as a fence and refuse admission).
fence_sha() {
  local ns="kjsha$$" sha
  ip netns add "$ns"
  {
    printf 'add table inet key_grant_fence_@\n' | sed 's/@/0000000000000000/'
    printf 'table inet key_grant_fence_0000000000000000 {\n\tchain forward {\n\t\ttype filter hook forward priority -200; policy accept;\n\t\tiifname "%s" counter drop\n\t}\n\tchain input {\n\t\ttype filter hook input priority -200; policy accept;\n\t\tiifname "%s" counter drop\n\t}\n}\n' "$BRIDGE" "$BRIDGE"
  } | ip netns exec "$ns" nft -f -
  sha="$(ip netns exec "$ns" nft -s list table inet key_grant_fence_0000000000000000 | sed 's/key_grant_fence_0000000000000000/key_grant_fence_@/' | sha256sum | cut -c1-64)"
  ip netns del "$ns"
  printf '%s' "$sha"
}
if [ "$DRY" = 1 ]; then FENCE_SHA="$(printf '0%.0s' {1..64})"; say "would: measure FENCE_LIST_SHA in a throwaway netns"
else FENCE_SHA="$(fence_sha)"; fi
printf 'IMAGE=%s\nDBNET=%s\nKJNET=%s\nMAILNET=%s\nBRIDGE=%s\nTICK_MEMORY=%s\nPROBE_ADDR=%s\nPROBE_GW=%s\nPROBE_TARGET=%s\nFENCE_LIST_SHA=%s\n' \
  "$IMAGE_ID" "$DBNET" "$KJNET" "$MAILNET" "$BRIDGE" "$TICK_MEMORY" "$PROBE_ADDR" "$KJ_GW" "$PROBE_TARGET" "$FENCE_SHA" |
  put "$KJ/config/guard.conf" 0:0 600

# ---- always-on fence units (no-ops while there is no fence marker) -------------------------------------------------
for u in key-grant-fence-restore.service key-grant-fence-sweep.path key-grant-fence-sweep.timer; do
  systemctl is-enabled -q "$u" 2>/dev/null && { say "ok: $u enabled"; continue; }
  act "enable $u" systemctl enable --now "$u"
done
if [ -f "$KJ/mail/alert-mail.env" ] || { [ "$DRY" = 1 ] && [ -n "$ALERT_TO" ]; }; then
  systemctl is-enabled -q key-grant-alert-mail.timer 2>/dev/null && say "ok: key-grant-alert-mail.timer enabled" ||
    act "enable key-grant-alert-mail.timer" systemctl enable --now key-grant-alert-mail.timer
fi

# ---- RPC check on this server (read only; prints the host and block numbers, never the URL's path) -----------------
if [ "$DRY" = 1 ]; then say "would: run scripts/key-grant-rpc-check.ts in the runner image on $KJNET"
else
  say "do: rpc check"
  docker run --rm --pull=never --init --read-only --tmpfs /tmp:size=64m --cap-drop ALL --security-opt no-new-privileges \
    --user "$TICK_UID:$TICK_UID" --memory 512m --network "$KJNET" \
    -v "$KJ/rpc/polygon-rpc.env:/home/node/.config/sphmrs/polygon-rpc.env:ro" \
    "$IMAGE_ID" node --import tsx scripts/key-grant-rpc-check.ts || die "rpc check failed (its line above names the code)"
fi

# ---- go-live ------------------------------------------------------------------------------------------------------
if [ "$GO_LIVE" = 1 ]; then
  grep -q '^KEY_GRANT_POLYGON_MAX_COST_WEI=' "$KJ/config/key-job.env" 2>/dev/null || [ "$DRY" = 1 ] || die "no fee cap in key-job.env"
  printf 'KEY_GRANT_POLYGON_LIVE=1\n' | put "$KJ/config/scheduled.env" "$TICK_UID:$TICK_UID" 400
  systemctl is-enabled -q key-grant-tick.timer 2>/dev/null && say "ok: key-grant-tick.timer enabled" ||
    act "enable key-grant-tick.timer (one tick a minute)" systemctl enable --now key-grant-tick.timer
else
  say "live: off (no --go-live). The tick timer stays disabled; scheduled.env is $([ -f "$KJ/config/scheduled.env" ] && echo present || echo absent)."
fi
if [ "$TIMER_WAS_ACTIVE" = 1 ] && systemctl is-enabled -q key-grant-tick.timer 2>/dev/null; then
  act "resume key-grant-tick.timer" systemctl start key-grant-tick.timer
fi
say "done$([ "$DRY" = 1 ] && echo ' (dry run: nothing changed)')"
