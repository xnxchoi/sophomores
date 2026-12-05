#!/bin/bash
# Installer F: repoint the Polygon key job from the preview database to production (coordinator's go, msg_dd11d73e86e9).
# There is one grant signer. Its nonce lock and nonce floor live in ONE database (src/lib/commerce/keys/worker.ts), so
# preview and production can't both run a tick: production takes the key job and preview stops granting.
# kj-guard, the units, the timer, the fence, the signer and RPC files and the alert mailer stay exactly as installed;
# this changes three files only: guard.conf DBNET, config/key-job.env and config/queue-read.env.
#
#   sudo bash 20261206-key-job-production.sh --check     read only: production role login, tables, env inputs,
#                                                        production intent counts, preview drain, signer POL
#   sudo bash 20261206-key-job-production.sh --apply     backup, timer off, preview drain, read role on production,
#                                                        swap the three files, production receipt. Timer LEFT DISABLED.
#   sudo bash 20261206-key-job-production.sh --go-live   only on the coordinator's go: receipt again, then the timer
#
# Never prints an env value, password or URL. Receipt lines (intent UUIDs and states, no personal data) stay in the
# root-only run folder; the console gets counts.
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul
MODE="${1:-}"
KJ=/var/lib/sophomores-key-grant
GUARD=/usr/local/sbin/kj-guard
CONF="$KJ/config/guard.conf"; KEYJOB="$KJ/config/key-job.env"; QREAD="$KJ/config/queue-read.env"
SCHED="$KJ/config/scheduled.env"; LIVEPERMIT="$KJ/config/live.env"
PROD_ENV=/etc/sophomores/production/app.env
PROD_KJ_PW=/var/lib/sophomores-ops/production-20261205/secrets/key-job.pw   # installer B
PG=sophomores-production-pg; DB=sophomores_production; KJROLE=sophomores_production_key_job; READROLE=sophomores_key_grant_read
PROD_DBNET=sophomores-production-db
PG_IMAGE=sha256:a026aff735540e5492c2ac4a782edd7dffa9b3b816dbda710d63b7a84f2c9b82
GRANTER=0x2CDb060E373F0EFE93BefFD1478cdE739cBc5336
# The Edition I pins (src/lib/commerce/keys/unlock/edition-i.ts; install-key-job.sh PUBLIC_ENV). Public, never secrets.
PINS="MEMBER_WALLET_CHAIN_ID=137
MEMBER_WALLET_OWNER_ADDRESS=0xe2f6f26929a4f27cd39aa24a850dbf285ab81fc7
MEMBER_WALLET_LOCK_ADDRESS=0xcc95180d590365d88f8aad870c264d127b221506
UNLOCK_SHARED_TICKET_EVENT_ID=c3a51e07-5d2b-4f6e-9a41-7e0b2d6f0003
KEY_GRANT_POLYGON_EVENT_LOCKS=0xef6414927acb08f4d5a35cc9e5de07b9f3255060"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"   # deployment/ops of the reviewed checkout
SHA_READ_ROLE=ee323f612f3834ca9581b57dad4a28270adf174a01dce29d3da71a2f1be81fb3
BASE=/var/lib/sophomores-ops/key-job-production-20261206
R="$BASE/run-$(date -u +%Y%m%dT%H%M%SZ)-${MODE#--}"
TIMER_OFF_BY_US=0; SWAPPED=0

say() { echo "key-job-production: $*" | tee -a "$R/receipt.txt"; }
die() { say "FAIL: $*"; exit 1; }
d() { timeout -k 5 "${DT:-60}" docker "$@"; }
sha() { sha256sum -- "$1" | cut -d' ' -f1; }
owner_mode() { stat -c '%u:%g %a' "$1" 2>/dev/null || echo missing; }
# One value from an env file, never printed; refuses what node --env-file would read differently (as install-key-job.sh).
env_value() {
  local v; v="$(sed -nE "s/^$2=(.*)$/\1/p" "$1" | tail -1)"
  [ -n "$v" ] || die "$1 has no $2"
  [[ "$v" =~ ^[^[:space:]\"\'\`#]([^#]*[^[:space:]#])?$ ]] || die "$1 $2 is quoted or has spaces or #"
  printf '%s' "$v"
}
# Production psql as the container's superuser (local trust). Read-only sessions unless PGOPT is set to "".
sq() { d exec -i -e PGOPTIONS="${PGOPT--c default_transaction_read_only=on}" "$PG" sh -c 'exec psql -U "$POSTGRES_USER" -q -X -v ON_ERROR_STOP=1 -At -F "|" -d "$0"' "$DB"; }
# Writes stdin to <path> as <uid:gid> <mode> atomically (temp in the same folder, fsync, rename).
put() {
  local path="$1" owner="$2" mode="$3" tmp
  tmp="$(mktemp "$(dirname "$path")/.kjf.XXXXXX")"
  cat >"$tmp"; chown "$owner" "$tmp"; chmod "$mode" "$tmp"; sync "$tmp"; mv -f "$tmp" "$path"; sync "$(dirname "$path")"
}

case "$MODE" in --check|--apply|--go-live) ;; *) echo "usage: $0 --check | --apply | --go-live"; exit 2 ;; esac
[ "$(id -u)" = 0 ] || { echo "key-job-production: FAIL: run as root"; exit 1; }
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then echo "key-job-production: FAIL: certbot window (02:30-03:30 KST)"; exit 1; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then echo "key-job-production: FAIL: backup window (04:10-04:50 KST)"; exit 1; fi
install -d -m 700 "$BASE"
exec 4>"$BASE/lock"; flock -n 4 || { echo "key-job-production: FAIL: another run holds the lock"; exit 1; }
mkdir -m 700 "$R"; : >"$R/receipt.txt"

recipe() {
  cat <<EOF | tee -a "$R/receipt.txt"
--- RECOVERY (root, one shell)
LIVE OFF, always safe:   systemctl disable --now key-grant-tick.timer; rm -f $SCHED; systemctl stop key-grant-tick.service
                         $GUARD prove-dead tick; $GUARD prove-dead first-run   (each must print "dead")
BACK TO PREVIEW, only when production has NOTHING in flight:
  1. $GUARD receipt $GRANTER > /root/kj-prod-receipt.txt   (receipt "complete", and no line with state submitted or
     ambiguous or "signerInFlight":true). Anything in flight: STOP, keep LIVE off and stay pointed at production, so
     production's sends still reconcile once LIVE is back on; escalate to Hardy/Courtney.
  2. install -o 0 -g 0 -m 600 $R/backup/guard.conf $CONF
     install -o 1000 -g 1000 -m 400 $R/backup/key-job.env $KEYJOB
     install -o 1000 -g 1000 -m 400 $R/backup/queue-read.env $QREAD
  3. $GUARD receipt $GRANTER   (preview, complete), then printf 'KEY_GRANT_POLYGON_LIVE=1\n' to $SCHED (1000:1000 0400)
     if it was removed, and systemctl enable --now key-grant-tick.timer
FENCE: kj-guard unfence restarts Docker, which now interrupts PRODUCTION too: owner approval first.
The production read role $READROLE is harmless if left (SELECT only, read-only sessions).
EOF
}
on_exit() {
  local rc=$?
  trap - EXIT
  rm -rf -- "$R/new" "$R/tmp" 2>/dev/null || true
  if [ "$rc" != 0 ] && [ "$TIMER_OFF_BY_US" = 1 ]; then
    say "stopped with the tick timer DISABLED (nothing grants). Files swapped: $([ "$SWAPPED" = 1 ] && echo yes || echo no)."
    recipe
  fi
  exit "$rc"
}
trap on_exit EXIT
mkdir -m 700 "$R/new" "$R/tmp"

# --- receipt parsing ------------------------------------------------------------------------------------------------
# parse_receipt <file>: prints "complete intents inflight owed cancels notok byState"; exit 1 unless complete.
parse_receipt() {
  python3 - "$1" <<'PY'
import json, sys
lines = [l for l in open(sys.argv[1], encoding="utf-8").read().splitlines() if l.strip()]
summary, rows = None, []
for l in lines:
    try: o = json.loads(l)
    except ValueError: continue
    if isinstance(o, dict) and "receipt" in o: summary = o
    elif isinstance(o, dict) and "intent" in o: rows.append(o)
if not summary or summary.get("receipt") != "complete" or summary.get("intents") != len(rows): print("incomplete"); sys.exit(1)
inflight = sum(1 for r in rows if r.get("state") in ("submitted", "ambiguous") or r.get("signerInFlight") is True)
owed = sum(1 for r in rows if r.get("state") in ("awaiting_wallet", "pending", "failed_retryable"))
cancels = sum(1 for r in rows if r.get("cancelRequested") is True)
notok = sum(1 for r in rows if r.get("target") != "ok")
by = ",".join("%s=%s" % kv for kv in sorted((summary.get("byState") or {}).items())) or "none"
print("complete %d %d %d %d %d %s" % (len(rows), inflight, owed, cancels, notok, by))
PY
}
receipt_now() { # receipt_now <label>: kj-guard's own receipt against whatever guard.conf points at
  local out="$R/receipt-$1.jsonl" res
  "$GUARD" receipt "$GRANTER" >"$out" 2>"$R/receipt-$1.err" || true
  res="$(parse_receipt "$out")" || { say "$1 receipt: INCOMPLETE (it proves nothing; lines in $out)"; return 1; }
  read -r _ RC_INTENTS RC_INFLIGHT RC_OWED RC_CANCELS RC_NOTOK RC_BY <<<"$res"
  say "$1 receipt: complete; $RC_INTENTS intents ($RC_BY); in flight $RC_INFLIGHT; owed $RC_OWED; refund cancels requested $RC_CANCELS; target not ok $RC_NOTOK"
}

# --- signer POL (public address, read through the tick's own checked RPC loader; never the URL) ---------------------
pol_check() {
  local image="$1" owed="$2" cap res kjnet
  cap="$(env_value "$KEYJOB" KEY_GRANT_POLYGON_MAX_COST_WEI)"
  [[ "$cap" =~ ^[1-9][0-9]{0,18}$ ]] || die "the fee cap in key-job.env is not a wei integer"
  cat >"$R/tmp/kj-pol-balance.ts" <<'TS'
import { createPublicClient } from "viem";
import { polygon } from "viem/chains";
import { loadPolygonRpcUrl, polygonRpcTransport, RpcFileError } from "../src/lib/commerce/keys/unlock/rpc-check";
const address = process.argv[2] as `0x${string}`;
void (async () => { try {
  const client = createPublicClient({ chain: polygon, transport: polygonRpcTransport(await loadPolygonRpcUrl()) });
  const [chainId, latest, pending] = await Promise.all([client.getChainId(),
    client.getBalance({ address, blockTag: "latest" }), client.getBalance({ address, blockTag: "pending" })]);
  process.stdout.write(JSON.stringify({ outcome: chainId === 137 ? "ok" : "chain_mismatch", latest: String(latest), pending: String(pending) }) + "\n");
} catch (error) {
  process.stdout.write(JSON.stringify({ outcome: error instanceof RpcFileError ? error.code : "rpc_unavailable" }) + "\n");
  process.exitCode = 1;
} })();
TS
  chmod 444 "$R/tmp/kj-pol-balance.ts"; chmod 711 "$R" "$R/tmp"
  kjnet="$(sed -nE 's/^KJNET=(.*)$/\1/p' "$CONF")"
  res="$(DT=90 d run --rm --pull=never --init --log-driver none --read-only --tmpfs /tmp:size=64m --cap-drop ALL \
    --security-opt no-new-privileges --user 1000:1000 --memory 512m --memory-swap 512m --pids-limit 64 --network "$kjnet" \
    -v "$KJ/rpc/polygon-rpc.env:/home/node/.config/sphmrs/polygon-rpc.env:ro" \
    -v "$R/tmp/kj-pol-balance.ts:/app/scripts/kj-pol-balance.ts:ro" \
    "$image" node --import tsx scripts/kj-pol-balance.ts "$GRANTER" 2>/dev/null | tail -1)" || true
  chmod 700 "$R"
  python3 - "$res" "$cap" "$owed" <<'PY' | tee -a "$R/receipt.txt"
import json, sys
try: o = json.loads(sys.argv[1])
except ValueError: o = {"outcome": "no_answer"}
cap, owed = int(sys.argv[2]), int(sys.argv[3])
if o.get("outcome") != "ok":
    print("key-job-production: signer POL: UNREAD (%s); the tick's own preflight still refuses with insufficient_pol" % o.get("outcome")); sys.exit(0)
low = min(int(o["latest"]), int(o["pending"]))
print("key-job-production: signer POL %.4f (lower of confirmed/pending); fee cap %.4f POL per grant; covers %d grants even at the cap; owed now %d -> %s"
      % (low / 1e18, cap / 1e18, low // cap, owed, "covered at the cap" if low // cap >= owed else "NOT covered at the cap (a typical grant is ~0.08 POL; decide before go-live)"))
PY
}

# --- shared read-only checks ---------------------------------------------------------------------------------------
IMAGE=""; CUR_DBNET=""; PROD_OWED=0
checks() {
  local f out line
  [ -x "$GUARD" ] || die "kj-guard is not installed"
  for f in "$CONF:0:0 600" "$KEYJOB:1000:1000 400" "$QREAD:1000:1000 400" "$KJ/rpc/polygon-rpc.env:1000:1000 600" \
           "$KJ/signer/polygon-key-granter.env:1000:1000 600"; do
    { [ -f "${f%%:*}" ] && [ ! -L "${f%%:*}" ] && [ "$(owner_mode "${f%%:*}")" = "${f#*:}" ]; } || die "${f%%:*} is missing, a link or not ${f#*:}"
  done
  [ ! -e "$LIVEPERMIT" ] || die "a first-run permit (live.env) exists"
  ! systemctl is-active -q key-grant-first-run.service || die "key-grant-first-run.service is active"
  out="$(ls -A "$KJ/fence")" || die "cannot list the fence folder"
  [ -z "$out" ] || die "a fence marker exists: release it first (owner approval)"
  out="$(nft list tables)" || die "cannot list nft tables"
  ! grep -q key_grant_fence_ <<<"$out" || die "a fence table exists"
  IMAGE="$(sed -nE 's/^IMAGE=(sha256:[0-9a-f]{64})$/\1/p' "$CONF")"; [ -n "$IMAGE" ] || die "guard.conf has no IMAGE"
  d image inspect "$IMAGE" >/dev/null 2>&1 || die "the runner image in guard.conf is not on this host"
  CUR_DBNET="$(sed -nE 's/^DBNET=(.*)$/\1/p' "$CONF")"
  say "now: guard.conf DBNET=$CUR_DBNET; timer $(systemctl is-enabled key-grant-tick.timer 2>/dev/null || true)/$(systemctl is-active key-grant-tick.timer 2>/dev/null || true); scheduled.env $([ -f "$SCHED" ] && echo present || echo absent)"
  [ "$(sed -nE 's/^UNLOCK_LIVE_GRANTER_ADDRESS=(.*)$/\1/p' "$KJ/signer/polygon-key-granter.env" | tr 'A-F' 'a-f')" = "$(printf '%s' "$GRANTER" | tr 'A-F' 'a-f')" ] ||
    die "the signer file is not the pinned granter"
  # Production inputs.
  { [ -f "$PROD_ENV" ] && [ "$(owner_mode "$PROD_ENV")" = "0:0 600" ]; } || die "production app.env is missing or not root 0600"
  { [ -f "$PROD_KJ_PW" ] && [ "$(owner_mode "$PROD_KJ_PW")" = "0:0 600" ]; } || die "installer B's key-job password file is missing or not root 0600"
  grep -qxE '[0-9a-f]{48}' "$PROD_KJ_PW" || die "the key-job password file is not B's 48-hex shape"
  env_value "$PROD_ENV" PAYLOAD_SECRET >/dev/null; env_value "$PROD_ENV" BETTER_AUTH_SECRET >/dev/null
  if [ "$CUR_DBNET" != "$PROD_DBNET" ]; then
    [ "$(env_value "$PROD_ENV" PAYLOAD_SECRET)" != "$(env_value "$KEYJOB" PAYLOAD_SECRET)" ] ||
      die "production's PAYLOAD_SECRET equals the current (preview) key job's: production app.env is not production's own"
  fi
  while IFS= read -r line; do
    [ "$(env_value "$PROD_ENV" "${line%%=*}")" = "${line#*=}" ] || die "production app.env ${line%%=*} differs from the Edition I pin"
    [ "$(env_value "$KEYJOB" "${line%%=*}")" = "${line#*=}" ] || die "the current key-job.env ${line%%=*} differs from the Edition I pin"
  done <<<"$PINS"
  d network inspect "$PROD_DBNET" >/dev/null 2>&1 || die "network $PROD_DBNET is missing"
  [ "$(d container inspect -f '{{.State.Running}}' "$PG" 2>/dev/null)" = true ] || die "$PG is not running"
  # The key-job role logs in over TCP from the production DB network, as the tick will (B verified only the app role).
  printf 'PGPASSWORD=%s\n' "$(cat "$PROD_KJ_PW")" >"$R/tmp/pg.env"
  out="$(DT=60 d run --rm --pull=never --log-driver none --read-only --cap-drop ALL --security-opt no-new-privileges \
    --user 65534:65534 -e HOME=/tmp --tmpfs /tmp:size=8m --memory 128m --network "$PROD_DBNET" --env-file "$R/tmp/pg.env" \
    --entrypoint psql "$PG_IMAGE" -h "$PG" -U "$KJROLE" -d "$DB" -q -X -At -F '|' -v ON_ERROR_STOP=1 -c \
    "select current_user, (select rolconnlimit from pg_roles where rolname = current_user), to_regclass('public.commerce_key_grant_intents') is not null, has_table_privilege('commerce_key_grant_intents', 'UPDATE'), pg_try_advisory_lock(hashtext('kj-installer-f-check')), pg_advisory_unlock(hashtext('kj-installer-f-check'))" 2>/dev/null)" || out=""
  rm -f "$R/tmp/pg.env"
  [ "$out" = "$KJROLE|4|t|t|t|t" ] || die "the production key-job role did not log in with the expected rights (got: ${out:-no answer})"
  say "production: $KJROLE logs in over TCP on $PROD_DBNET; connection limit 4; intents table present and writable; advisory lock ok"
  out="$(printf "select count(*) from pg_roles where rolname = '%s';\n" "$READROLE" | sq)" || die "cannot read production roles"
  say "production: read role $READROLE $([ "$out" = 1 ] && echo exists || echo 'absent (created by --apply)')"
  out="$(printf "select coalesce(string_agg(state || '=' || n, ',' order by state), 'none') from (select state, count(*) n from commerce_key_grant_intents group by state) s;\n" | sq)" ||
    die "cannot count production intents"
  PROD_OWED="$(printf "select count(*) from commerce_key_grant_intents where state in ('awaiting_wallet','pending','failed_retryable');\n" | sq)" ||
    die "cannot count production owed intents"
  say "production intents by state (superuser, read-only session): $out; owed $PROD_OWED"
  [ "$(sha "$SRC/key-grant-read-role.sql")" = "$SHA_READ_ROLE" ] || die "key-grant-read-role.sql is not the reviewed file"
}

checks

if [ "$MODE" = --check ]; then
  if [ "$CUR_DBNET" = "$PROD_DBNET" ]; then say "already pointed at production; the preview drain check is not applicable"
  else
    receipt_now preview || die "the preview receipt is incomplete"
    if [ "$RC_INFLIGHT" = 0 ]; then say "preview drain: nothing in flight now (--apply checks again with the timer off)"
    else say "preview drain: $RC_INFLIGHT in flight now; --apply backs off unless they settle first"; fi
  fi
  pol_check "$IMAGE" "$PROD_OWED"
  say "RESULT: check done, nothing changed. Next: --apply (the timer stays disabled after it)."
  exit 0
fi

if [ "$MODE" = --apply ]; then
  [ "$CUR_DBNET" != "$PROD_DBNET" ] || die "guard.conf already points at production; nothing to apply (use --go-live)"
  # 1. backup, fsynced
  mkdir -m 700 "$R/backup"
  cp -p "$CONF" "$KEYJOB" "$QREAD" "$R/backup/"
  [ ! -f "$SCHED" ] || cp -p "$SCHED" "$R/backup/"
  ( cd "$R/backup" && sha256sum -- * >SHA256SUMS ); sync "$R/backup"/* "$R/backup"
  say "backup: $(ls "$R/backup" | grep -vc SHA256SUMS) files in $R/backup (sha256 in SHA256SUMS)"
  # 2. timer off, ticks proven dead
  WAS_ENABLED=0; ! systemctl is-enabled -q key-grant-tick.timer || WAS_ENABLED=1
  TIMER_OFF_BY_US=1
  systemctl disable --now key-grant-tick.timer >/dev/null 2>&1 || die "cannot disable key-grant-tick.timer"
  for _ in $(seq 1 60); do systemctl is-active -q key-grant-tick.service || break; sleep 2; done
  ! systemctl is-active -q key-grant-tick.service || die "a tick is still running after 120 s"
  { "$GUARD" prove-dead tick && "$GUARD" prove-dead first-run; } >"$R/prove-dead.out" 2>&1 ||
    die "prove-dead did not pass (output in $R/prove-dead.out)"
  say "timer disabled (was $([ "$WAS_ENABLED" = 1 ] && echo enabled || echo disabled)); no tick or first-run container"
  # 3. preview drain, with the timer off
  drained=0
  if receipt_now preview-drain && [ "$RC_INFLIGHT" = 0 ]; then drained=1; fi
  if [ "$drained" = 0 ]; then
    if [ "$WAS_ENABLED" = 1 ]; then systemctl enable --now key-grant-tick.timer >/dev/null 2>&1 && TIMER_OFF_BY_US=0; fi
    say "BACKED OFF: preview has work in flight (or no complete receipt); timer now $(systemctl is-enabled key-grant-tick.timer 2>/dev/null || true). Nothing swapped. Retry later."
    exit 1
  fi
  say "preview drain: nothing in flight ($RC_OWED owed preview intents stay unsent: test orders on a retiring host)"
  # 4. read role on production (ops SQL: a Postgres role is not Payload data), fresh password into queue-read.env only
  RPW="$(od -An -N24 -tx1 /dev/urandom | tr -d ' \n')"
  { printf '\\set db %s\n\\set pw %s\n' "$DB" "$RPW"; cat "$SRC/key-grant-read-role.sql"; } | PGOPT="" sq >/dev/null ||
    die "cannot create the read role on production"
  say "production: read role $READROLE set (SELECT only, read-only sessions, new password)"
  # 5. the three files, built from production's values, then swapped
  PSEC="$(env_value "$PROD_ENV" PAYLOAD_SECRET)"; ASEC="$(env_value "$PROD_ENV" BETTER_AUTH_SECRET)"
  CAP="$(env_value "$KEYJOB" KEY_GRANT_POLYGON_MAX_COST_WEI)"
  { printf 'DATABASE_URI=postgresql://%s:%s@%s:5432/%s\nPAYLOAD_SECRET=%s\nBETTER_AUTH_SECRET=%s\n' \
      "$KJROLE" "$(cat "$PROD_KJ_PW")" "$PG" "$DB" "$PSEC" "$ASEC"
    printf '%s\n' "$PINS"; printf 'KEY_GRANT_POLYGON_MAX_COST_WEI=%s\n' "$CAP"; } >"$R/new/key-job.env"
  printf 'DATABASE_URI=postgresql://%s:%s@%s:5432/%s\nPAYLOAD_SECRET=%s\nBETTER_AUTH_SECRET=%s\nKEY_GRANT_POLYGON_EVENT_LOCKS=%s\n' \
    "$READROLE" "$RPW" "$PG" "$DB" "$PSEC" "$ASEC" 0xef6414927acb08f4d5a35cc9e5de07b9f3255060 >"$R/new/queue-read.env"
  unset RPW PSEC ASEC
  sed -E "s/^DBNET=.*/DBNET=$PROD_DBNET/" "$CONF" >"$R/new/guard.conf"
  [ "$(grep -c "^DBNET=$PROD_DBNET\$" "$R/new/guard.conf")" = 1 ] || die "guard.conf rewrite did not produce one DBNET line"
  [ "$(diff "$CONF" "$R/new/guard.conf" | grep -c '^[<>]' || true)" = 2 ] || die "guard.conf rewrite changed more than DBNET"
  SWAPPED=1
  put "$KEYJOB" 1000:1000 400 <"$R/new/key-job.env"
  put "$QREAD" 1000:1000 400 <"$R/new/queue-read.env"
  put "$CONF" 0:0 600 <"$R/new/guard.conf"
  say "swapped: guard.conf DBNET=$PROD_DBNET; key-job.env ($KJROLE on $PG, production secrets, pins, fee cap kept); queue-read.env ($READROLE)"
  # 6. production receipt through kj-guard itself (proves the new queue-read.env and guard.conf pass its checks)
  receipt_now production || die "the production receipt is incomplete"
  pol_check "$IMAGE" "$RC_OWED"
  TIMER_OFF_BY_US=0   # stopping with the timer off is the intended end state from here
  say "RESULT: repointed to production. Tick timer DISABLED; scheduled.env $([ -f "$SCHED" ] && echo 'kept' || echo absent)."
  say "Next, only on the coordinator's go after reading the counts above: sudo bash $0 --go-live"
  recipe
  exit 0
fi

# --go-live
[ "$CUR_DBNET" = "$PROD_DBNET" ] || die "guard.conf does not point at production: run --apply first"
grep -q "@$PG:5432/$DB\$" "$KEYJOB" || die "key-job.env does not point at production"
! systemctl is-enabled -q key-grant-tick.timer || die "the tick timer is already enabled"
receipt_now production || die "the production receipt is incomplete"
pol_check "$IMAGE" "$RC_OWED"
if [ -f "$SCHED" ]; then
  { [ "$(owner_mode "$SCHED")" = "1000:1000 400" ] && [ "$(cat "$SCHED")" = "KEY_GRANT_POLYGON_LIVE=1" ]; } ||
    die "scheduled.env is not exactly KEY_GRANT_POLYGON_LIVE=1 at 1000:1000 0400"
else
  printf 'KEY_GRANT_POLYGON_LIVE=1\n' | put "$SCHED" 1000:1000 400; say "wrote scheduled.env (LIVE=1)"
fi
START="$(date '+%Y-%m-%d %H:%M:%S')"
systemctl enable --now key-grant-tick.timer >/dev/null 2>&1 || die "cannot enable key-grant-tick.timer"
say "LIVE: key-grant-tick.timer enabled at $START KST (one tick a minute, production database). Waiting 150 s for the first ticks."
sleep 150
journalctl -u key-grant-tick.service --since "$START" -o cat --no-pager 2>/dev/null |
  grep -E '^\{"(outcome|event|guard)"' | tail -6 | tee -a "$R/receipt.txt" || true
say "Watch: journalctl -u key-grant-tick.service -f -o cat | grep -E '^\\{\"(outcome|event)\"'  (want outcome ran, overCap [], no key_grant_parked)"
recipe
