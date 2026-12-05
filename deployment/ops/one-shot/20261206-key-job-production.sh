#!/bin/bash
# Installer F: repoint the Polygon key job from the preview database to production (coordinator's go, msg_dd11d73e86e9).
# There is one grant signer. Its nonce lock and nonce floor live in ONE database (src/lib/commerce/keys/worker.ts), so
# preview and production can't both run a tick: production takes the key job and preview stops granting.
# kj-guard, the units, the timer, the fence, the signer and RPC files and the alert mailer stay exactly as installed;
# this changes three files only: guard.conf DBNET, config/key-job.env and config/queue-read.env.
#
#   sudo bash 20261206-key-job-production.sh --check      read only: production role login, env inputs, both databases'
#                                                         nonce fences, the signer's chain nonces, the tick's preflight
#   sudo bash 20261206-key-job-production.sh --apply      recovery recipe first (fsynced), verified backup, timer off,
#                                                         units proven idle, guard.lock held, preview drained (database
#                                                         nonce fence empty AND chain pending = latest), read role on
#                                                         production, swap, production receipt. Timer LEFT DISABLED.
#   sudo bash 20261206-key-job-production.sh --go-live    only on the coordinator's go
#   sudo bash 20261206-key-job-production.sh --in-flight  read only: the fence and chain nonces for the database the key
#                                                         job points at now (the recovery recipe's first step)
#
# "In flight" is the worker's own nonce fence (worker.ts inFlightNonces): a grant submitted or ambiguous, or a granted
# row with a cancel sent (cancelTxHash) and not settled. Counted for every signer, read through a read-only session.
# Never prints an env value, password or URL. Receipt lines (intent UUIDs and states, no personal data) stay in the
# root-only run folder; the console gets counts.
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul
MODE="${1:-}"
KJ=/var/lib/sophomores-key-grant
GUARD=/usr/local/sbin/kj-guard
GUARD_LOCK=/run/key-grant/guard.lock   # kj-guard's admission lock (kj-guard.sh LOCK): run and reap take it
CONF="$KJ/config/guard.conf"; KEYJOB="$KJ/config/key-job.env"; QREAD="$KJ/config/queue-read.env"
SCHED="$KJ/config/scheduled.env"; LIVEPERMIT="$KJ/config/live.env"
PROD_ENV=/etc/sophomores/production/app.env
PROD_KJ_PW=/var/lib/sophomores-ops/production-20261205/secrets/key-job.pw   # installer B
PG=sophomores-production-pg; DB=sophomores_production; KJROLE=sophomores_production_key_job; READROLE=sophomores_key_grant_read
PROD_DBNET=sophomores-production-db
PREVIEW_PG=sophomores-review-pg; PREVIEW_DB=sophomores_preview; PREVIEW_DBNET=sophomores-review-db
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
APPLY_REF="$BASE/apply-backup.ref"   # the verified apply backup every later recovery uses
R="$BASE/run-$(date -u +%Y%m%dT%H%M%SZ)-${MODE#--}"
MUTATED=0; SWAPPED=0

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
# psql in a database container as its superuser (local trust). Read-only sessions unless PGOPT is set to "".
# Diagnostics go to a root-only file; callers print fixed text only.
sqin() { d exec -i -e PGOPTIONS="${PGOPT--c default_transaction_read_only=on}" "$1" sh -c 'exec psql -U "$POSTGRES_USER" -q -X -v ON_ERROR_STOP=1 -At -F "|" -d "$0"' "$2" 2>>"$R/psql.err"; }
sq() { sqin "$PG" "$DB"; }
# Writes stdin to <path> as <uid:gid> <mode> atomically (temp in the same folder, fsync, rename).
put() {
  local path="$1" owner="$2" mode="$3" tmp
  tmp="$(mktemp "$(dirname "$path")/.kjf.XXXXXX")"
  cat >"$tmp"; chown "$owner" "$tmp"; chmod "$mode" "$tmp"; sync "$tmp"; mv -f "$tmp" "$path"; sync "$(dirname "$path")"
}
scram_verifier() { # the password from stdin -> a SCRAM-SHA-256 verifier (as installer B): Postgres never sees the password
  python3 -c '
import sys, os, hmac, hashlib, base64
pw = sys.stdin.buffer.read().rstrip(b"\n"); salt = os.urandom(16); it = 4096
sp = hashlib.pbkdf2_hmac("sha256", pw, salt, it)
ck = hmac.new(sp, b"Client Key", "sha256").digest(); sk = hmac.new(sp, b"Server Key", "sha256").digest()
b = lambda x: base64.b64encode(x).decode()
print("SCRAM-SHA-256$%d:%s$%s:%s" % (it, b(salt), b(hashlib.sha256(ck).digest()), b(sk)))'
}

case "$MODE" in --check|--apply|--go-live|--in-flight) ;; *) echo "usage: $0 --check | --apply | --go-live | --in-flight"; exit 2 ;; esac
[ "$(id -u)" = 0 ] || { echo "key-job-production: FAIL: run as root"; exit 1; }
hm=$((10#$(date +%H%M)))
if [ "$hm" -ge 230 ] && [ "$hm" -lt 330 ]; then echo "key-job-production: FAIL: certbot window (02:30-03:30 KST)"; exit 1; fi
if [ "$hm" -ge 410 ] && [ "$hm" -lt 450 ]; then echo "key-job-production: FAIL: backup window (04:10-04:50 KST)"; exit 1; fi
install -d -m 700 "$BASE"
exec 4>"$BASE/lock"; flock -n 4 || { echo "key-job-production: FAIL: another run holds the lock"; exit 1; }
mkdir -m 700 "$R"; : >"$R/receipt.txt"

# --- the recovery recipe, bound to one verified backup; written and fsynced before the first change ------------------
write_recipe() { # write_recipe <verified backup dir>
  local b="$1"
  cat >"$R/RECOVERY.txt" <<EOF
--- RECOVERY (root, one shell). Backup of the preview files: $b (verify first: cd $b && sha256sum -c SHA256SUMS)
LIVE OFF, always safe:  systemctl disable --now key-grant-tick.timer; rm -f $SCHED
                        wait until: systemctl show -p ActiveState --value key-grant-tick.service key-grant-first-run.service
                        prints only inactive/failed; then $GUARD prove-dead tick; $GUARD prove-dead first-run (each "dead")
BACK TO PREVIEW, only when the database the key job points at has NOTHING in flight:
  1. sudo bash $SRC/one-shot/$(basename "$0") --in-flight
     It must print "in flight: none": BOTH databases' nonce fences 0 AND a verified chain read with pending nonce =
     latest. Anything else, including an unknown chain read: STOP, keep LIVE off and stay pointed where you are, so
     those sends still reconcile once LIVE is back on; escalate to Hardy/Courtney.
  2. Under kj-guard's admission lock, so no run admits on mixed files:
     flock -w 60 $GUARD_LOCK sh -c 'install -o 0 -g 0 -m 600 $b/guard.conf $CONF &&
       install -o 1000 -g 1000 -m 400 $b/key-job.env $KEYJOB &&
       if [ -f $b/queue-read.env ]; then install -o 1000 -g 1000 -m 400 $b/queue-read.env $QREAD; else rm -f $QREAD; fi'
  3. Only if $b/queue-read.env exists (preview had a read role): $GUARD receipt $GRANTER   (preview, "complete").
     Without it, run step 1 again (--in-flight) as the check.
  4. The original LIVE state: if $b/scheduled.env exists, install -o 1000 -g 1000 -m 400 $b/scheduled.env $SCHED
     (otherwise leave scheduled.env absent). $b/timer.state holds the timer's original "<enabled|disabled> <active|inactive>":
     if enabled: systemctl enable key-grant-tick.timer; if active: systemctl start key-grant-tick.timer
FENCE: kj-guard unfence restarts Docker, which now interrupts PRODUCTION too: owner approval first.
The production read role $READROLE is harmless if left (SELECT only, read-only sessions).
EOF
  sync "$R/RECOVERY.txt" "$R" "$BASE" "$(dirname "$BASE")"
  say "recovery recipe written and synced: $R/RECOVERY.txt"
}
on_exit() {
  local rc=$?
  trap - EXIT
  rm -rf -- "$R/new" "$R/tmp" 2>/dev/null || true
  if [ "$rc" != 0 ] && [ "$MUTATED" = 1 ] && [ "$SWAPPED" = 0 ] && [ -n "$TIMER_EN" ] && [ "$MODE" = --apply ]; then
    exec 9>&- 2>/dev/null || true   # never hold kj-guard's admission lock while the timer comes back
    if restore_timer; then say "stopped before the swap: nothing swapped; the timer is back to its original state ($TIMER_EN $TIMER_ACT)"; MUTATED=0
    else say "stopped before the swap: nothing swapped; the timer could NOT be restored to $TIMER_EN $TIMER_ACT: do it by hand"; fi
  fi
  if [ "$rc" != 0 ] && [ "$MUTATED" = 1 ]; then
    say "stopped after changes began; the tick timer is DISABLED (nothing grants). Files swapped: $([ "$SWAPPED" = 1 ] && echo yes || echo no)."
    [ ! -f "$R/RECOVERY.txt" ] || cat "$R/RECOVERY.txt"
  fi
  exit "$rc"
}
trap on_exit EXIT
mkdir -m 700 "$R/new" "$R/tmp"

# --- in-flight: the worker's nonce fence in one database, and the signer's chain nonces --------------------------------
fence_counts() { # fence_counts <pg container> <db> -> "grants cancels" (any signer)
  local out
  out="$(printf "select count(*) filter (where state in ('submitted','ambiguous')), count(*) filter (where state = 'granted' and cancel_tx_hash is not null) from commerce_key_grant_intents;\n" | sqin "$1" "$2")" ||
    die "cannot read the nonce fence in $2 (diagnostics in $R/psql.err)"
  [[ "$out" =~ ^([0-9]+)\|([0-9]+)$ ]] || die "the nonce fence read in $2 has an unexpected shape"
  printf '%s %s' "${BASH_REMATCH[1]}" "${BASH_REMATCH[2]}"
}
# The chain probe, through the tick's checked RPC loader (never the URL), in two separate parts:
# - chain reads, all a drain or a recovery needs: chain id 137 and the signer's latest and pending nonces (and balance);
# - the tick's own Edition I preflight (one likely-high grant's POL, lock versions, role hook, grant-only authority),
#   which only --go-live requires.
# The probe must exit 0 with chain "ok" and two non-negative integer nonces, or the nonces count as UNKNOWN.
CH_CHAIN=""; CH_PREFLIGHT=""; CH_NLATEST=""; CH_NPENDING=""; CH_BAL=""; CH_CAP=""
chain_probe() {
  local image="$1" cap res kjnet rc=0
  cap="$(env_value "$KEYJOB" KEY_GRANT_POLYGON_MAX_COST_WEI)"
  [[ "$cap" =~ ^[1-9][0-9]{0,18}$ ]] || die "the fee cap in key-job.env is not a wei integer"
  cat >"$R/tmp/kj-chain-probe.ts" <<'TS'
import { createPublicClient, type Transport } from "viem";
import { polygon } from "viem/chains";
import { loadPolygonRpcUrl, polygonRpcTransport, RpcFileError } from "../src/lib/commerce/keys/unlock/rpc-check";
import { editionIPreflight } from "../src/lib/commerce/keys/unlock/edition-i-preflight";
import { POLYGON_KEY_GRANTER } from "../src/lib/commerce/keys/unlock/polygon";
const out = (value: object) => process.stdout.write(JSON.stringify(value) + "\n");
void (async () => {
  let transport: Transport;
  try { transport = polygonRpcTransport(await loadPolygonRpcUrl()); }
  catch (error) { out({ chain: error instanceof RpcFileError ? error.code : "preflight_rpc_unavailable" }); process.exitCode = 1; return; }
  let reads: Record<string, unknown>;
  try {
    const client = createPublicClient({ chain: polygon, transport });
    const [chainId, nonceLatest, noncePending, balance] = await Promise.all([client.getChainId(),
      client.getTransactionCount({ address: POLYGON_KEY_GRANTER, blockTag: "latest" }),
      client.getTransactionCount({ address: POLYGON_KEY_GRANTER, blockTag: "pending" }),
      client.getBalance({ address: POLYGON_KEY_GRANTER, blockTag: "latest" })]);
    if (chainId !== 137) { out({ chain: "chain_mismatch" }); process.exitCode = 1; return; }
    reads = { chain: "ok", nonceLatest, noncePending, balance: String(balance) };
  } catch { out({ chain: "preflight_rpc_unavailable" }); process.exitCode = 1; return; }
  let preflight: string;
  try { preflight = (await editionIPreflight(transport, BigInt(process.argv[2] ?? "0"))) ?? "ok"; }
  catch { preflight = "preflight_rpc_unavailable"; }
  out({ ...reads, preflight });
})();
TS
  chmod 444 "$R/tmp/kj-chain-probe.ts"; chmod 711 "$R" "$R/tmp"
  kjnet="$(sed -nE 's/^KJNET=(.*)$/\1/p' "$CONF")"
  DT=120 d run --rm --pull=never --init --log-driver none --read-only --tmpfs /tmp:size=64m --cap-drop ALL \
    --security-opt no-new-privileges --user 1000:1000 --memory 512m --memory-swap 512m --pids-limit 64 --network "$kjnet" \
    -v "$KJ/rpc/polygon-rpc.env:/home/node/.config/sphmrs/polygon-rpc.env:ro" \
    -v "$R/tmp/kj-chain-probe.ts:/app/scripts/kj-chain-probe.ts:ro" \
    "$image" node --import tsx scripts/kj-chain-probe.ts "$cap" >"$R/tmp/probe.out" 2>/dev/null || rc=$?
  chmod 700 "$R"
  res="$(python3 - "$R/tmp/probe.out" "$rc" "$cap" <<'PY'
import json, re, sys
code = lambda v: v if isinstance(v, str) and re.fullmatch(r"[a-z_]{2,40}", v) else "no_answer"
nat = lambda v: isinstance(v, int) and not isinstance(v, bool) and v >= 0
lines = [l for l in open(sys.argv[1], encoding="utf-8").read().splitlines() if l.strip()]
try: o = json.loads(lines[-1]) if len(lines) == 1 else {}
except ValueError: o = {}
o = o if isinstance(o, dict) else {}
chain = code(o.get("chain"))
nl, np_, bal = o.get("nonceLatest"), o.get("noncePending"), o.get("balance")
if sys.argv[2] == "0" and chain == "ok" and nat(nl) and nat(np_) and isinstance(bal, str) and bal.isdigit():
    print("ok %d %d %.4f %.4f %s" % (nl, np_, int(bal) / 1e18, int(sys.argv[3]) / 1e18, code(o.get("preflight"))))
else:
    print("%s - - - - unknown" % (chain if chain != "ok" else "no_answer"))
PY
)"
  read -r CH_CHAIN CH_NLATEST CH_NPENDING CH_BAL CH_CAP CH_PREFLIGHT <<<"$res"
  if [ "$CH_CHAIN" = ok ]; then
    say "chain: verified read (chain 137); signer nonces latest $CH_NLATEST, pending $CH_NPENDING; POL $CH_BAL"
    if [ "$CH_PREFLIGHT" = ok ]; then say "chain: the tick's preflight passes (POL for one likely-high grant, locks, roles)"
    else say "chain: the tick's preflight refuses ($CH_PREFLIGHT); go-live needs it to pass"; fi
    [ -z "${RC_OWED:-}" ] || python3 -c 'import sys; b, c, o = float(sys.argv[1]), float(sys.argv[2]), int(sys.argv[3]); print("key-job-production: advisory only (not a gate, ADR-0026): %d owed; the balance covers %d grants even at the %.4f POL cap" % (o, int(b // c), c))' "$CH_BAL" "$CH_CAP" "$RC_OWED" | tee -a "$R/receipt.txt"
  else
    say "chain: NO verified read ($CH_CHAIN): chain id and nonces are UNKNOWN"
  fi
}
nonces_known() { [ "$CH_CHAIN" = ok ] && [[ "$CH_NLATEST" =~ ^[0-9]+$ ]] && [[ "$CH_NPENDING" =~ ^[0-9]+$ ]]; }
chain_quiet() { nonces_known && [ "$CH_NLATEST" = "$CH_NPENDING" ]; }

# --- the timer's original state (enabled AND active), read so it can be trusted, and restored exactly ------------------
TIMER_EN=""; TIMER_ACT=""
snapshot_timer() {
  TIMER_EN="$(systemctl is-enabled key-grant-tick.timer 2>/dev/null || true)"
  TIMER_ACT="$(systemctl show -p ActiveState --value key-grant-tick.timer 2>/dev/null || true)"
  case "$TIMER_EN $TIMER_ACT" in "enabled active"|"enabled inactive"|"disabled active"|"disabled inactive") ;;
    *) die "the timer's state can't be read as enabled/disabled and active/inactive; nothing changed" ;; esac
}
restore_timer() {
  local bad=0
  if [ "$TIMER_EN" = enabled ]; then systemctl enable key-grant-tick.timer >/dev/null 2>&1 || bad=1; fi
  if [ "$TIMER_ACT" = active ]; then systemctl start key-grant-tick.timer >/dev/null 2>&1 || bad=1; fi
  [ "$bad" = 0 ] && [ "$(systemctl is-enabled key-grant-tick.timer 2>/dev/null || true) $(systemctl show -p ActiveState --value key-grant-tick.timer 2>/dev/null || true)" = "$TIMER_EN $TIMER_ACT" ]
}

# --- the key job's effective database: one canonical DATABASE_URI, and a live login with it on guard.conf's DBNET -------
effective_db() {
  local uri net out
  [ "$(grep -c '^DATABASE_URI=' "$KEYJOB")" = 1 ] || die "key-job.env has no single DATABASE_URI"
  ! grep -qE '^PG[A-Z_]*=' "$KEYJOB" || die "key-job.env carries a libpq override (PG*)"
  uri="$(sed -nE 's/^DATABASE_URI=(.*)$/\1/p' "$KEYJOB")"
  [[ "$uri" =~ ^postgresql://${KJROLE}:([0-9a-f]{48})@${PG}:5432/${DB}$ ]] || die "key-job.env DATABASE_URI is not exactly the production key-job role on $PG:5432/$DB"
  printf 'PGHOST=%s\nPGPORT=5432\nPGUSER=%s\nPGDATABASE=%s\nPGPASSWORD=%s\n' "$PG" "$KJROLE" "$DB" "${BASH_REMATCH[1]}" >"$R/tmp/eff.env"
  net="$(sed -nE 's/^DBNET=(.*)$/\1/p' "$CONF")"
  out="$(DT=60 d run --rm --pull=never --log-driver none --read-only --cap-drop ALL --security-opt no-new-privileges \
    --user 65534:65534 -e HOME=/tmp --tmpfs /tmp:size=8m --memory 128m --network "$net" --env-file "$R/tmp/eff.env" \
    --entrypoint psql "$PG_IMAGE" -q -X -At -F '|' -v ON_ERROR_STOP=1 -c "select current_user, current_database(), inet_server_port()" 2>/dev/null)" || out=""
  rm -f "$R/tmp/eff.env"
  [ "$out" = "$KJROLE|$DB|5432" ] || die "the key job's own DATABASE_URI did not log in to $DB on $net as $KJROLE"
  say "effective database: key-job.env's single DATABASE_URI logs in on $net as $KJROLE to $DB"
}

# --- units truly idle (not only "not active": a oneshot run is "activating") -------------------------------------------
units_idle() {
  local u st cg out
  for u in key-grant-tick.service key-grant-first-run.service; do
    st="$(systemctl show -p ActiveState --value "$u" 2>/dev/null)" || return 1
    case "$st" in inactive|failed) ;; *) return 1 ;; esac
    cg="$(systemctl show -p ControlGroup --value "$u" 2>/dev/null)" || return 1
    if [ -n "$cg" ] && [ -s "/sys/fs/cgroup$cg/cgroup.procs" ]; then return 1; fi
  done
  st="$(systemctl show -p ActiveState --value key-grant-tick.timer 2>/dev/null)" || return 1
  [ "$st" = inactive ] || [ "$st" = failed ] || return 1
  out="$(d ps -a --no-trunc --format '{{.Names}}')" || return 1
  ! grep -qxE 'key-grant-(tick|first-run)' <<<"$out" || return 1
  "$GUARD" prove-dead tick >>"$R/prove-dead.out" 2>&1 && "$GUARD" prove-dead first-run >>"$R/prove-dead.out" 2>&1
}
hold_guard_lock() { # held on fd 9 until this script exits: no kj-guard run or reap can admit meanwhile
  mkdir -p -m 0700 "$(dirname "$GUARD_LOCK")" && exec 9>"$GUARD_LOCK" || die "cannot open kj-guard's admission lock"
  flock -w 60 9 || die "kj-guard's admission lock is busy after 60 s"
  say "holding kj-guard's admission lock ($GUARD_LOCK)"
}

# --- receipt (kept as a record: complete read, intent counts) ----------------------------------------------------------
parse_receipt() {
  python3 - "$1" <<'PY'
import json, sys
summary, rows = None, []
for l in open(sys.argv[1], encoding="utf-8").read().splitlines():
    try: o = json.loads(l)
    except ValueError: continue
    if isinstance(o, dict) and "receipt" in o: summary = o
    elif isinstance(o, dict) and "intent" in o: rows.append(o)
if not summary or summary.get("receipt") != "complete" or summary.get("intents") != len(rows): print("incomplete"); sys.exit(1)
owed = sum(1 for r in rows if r.get("state") in ("awaiting_wallet", "pending", "failed_retryable"))
notok = sum(1 for r in rows if r.get("target") != "ok")
by = ",".join("%s=%s" % kv for kv in sorted((summary.get("byState") or {}).items())) or "none"
print("complete %d %d %d %s" % (len(rows), owed, notok, by))
PY
}
receipt_now() { # receipt_now <label>: kj-guard's own receipt against whatever guard.conf points at
  local out="$R/receipt-$1.jsonl" res
  if [ "$1" = production ]; then
    { [ "$(sed -nE 's/^DBNET=(.*)$/\1/p' "$CONF")" = "$PROD_DBNET" ] && grep -qE "^DATABASE_URI=postgresql://$READROLE:[0-9a-f]+@$PG:5432/$DB\$" "$QREAD"; } ||
      { say "production receipt: guard.conf or queue-read.env does not point at production"; return 1; }
  fi
  "$GUARD" receipt "$GRANTER" >"$out" 2>"$R/receipt-$1.err" || true
  res="$(parse_receipt "$out")" || { say "$1 receipt: INCOMPLETE (it proves nothing; lines in $out)"; return 1; }
  read -r _ RC_INTENTS RC_OWED RC_NOTOK RC_BY <<<"$res"
  say "$1 receipt: complete; $RC_INTENTS intents ($RC_BY); owed $RC_OWED; target not ok $RC_NOTOK"
}

# --- shared read-only checks ---------------------------------------------------------------------------------------
IMAGE=""; CUR_DBNET=""; QREAD_PRESENT=0
checks() {
  local f out line
  [ -x "$GUARD" ] || die "kj-guard is not installed"
  # queue-read.env is optional before the swap: the installed preview key job has none (VPS, 6 Dec). The drain decision is
  # the database fence plus the chain; the receipt is a record taken only where a read role is installed.
  if [ -e "$QREAD" ] || [ -L "$QREAD" ]; then
    { [ -f "$QREAD" ] && [ ! -L "$QREAD" ] && [ "$(owner_mode "$QREAD")" = "1000:1000 400" ]; } || die "$QREAD is a link or not 1000:1000 400"
    QREAD_PRESENT=1
  else QREAD_PRESENT=0; fi
  for f in "$CONF:0:0 600" "$KEYJOB:1000:1000 400" "$KJ/rpc/polygon-rpc.env:1000:1000 600" \
           "$KJ/signer/polygon-key-granter.env:1000:1000 600"; do
    { [ -f "${f%%:*}" ] && [ ! -L "${f%%:*}" ] && [ "$(owner_mode "${f%%:*}")" = "${f#*:}" ]; } || die "${f%%:*} is missing, a link or not ${f#*:}"
  done
  [ ! -e "$LIVEPERMIT" ] && [ ! -L "$LIVEPERMIT" ] || die "a first-run permit (live.env) exists"
  out="$(ls -A "$KJ/fence")" || die "cannot list the fence folder"
  [ -z "$out" ] || die "a fence marker exists: release it first (owner approval)"
  out="$(nft list tables)" || die "cannot list nft tables"
  ! grep -q key_grant_fence_ <<<"$out" || die "a fence table exists"
  IMAGE="$(sed -nE 's/^IMAGE=(sha256:[0-9a-f]{64})$/\1/p' "$CONF")"; [ -n "$IMAGE" ] || die "guard.conf has no IMAGE"
  d image inspect "$IMAGE" >/dev/null 2>&1 || die "the runner image in guard.conf is not on this host"
  CUR_DBNET="$(sed -nE 's/^DBNET=(.*)$/\1/p' "$CONF")"
  case "$CUR_DBNET" in "$PREVIEW_DBNET"|"$PROD_DBNET") ;; *) die "guard.conf DBNET is neither preview's nor production's" ;; esac
  say "now: guard.conf DBNET=$CUR_DBNET; timer $(systemctl is-enabled key-grant-tick.timer 2>/dev/null || true)/$(systemctl show -p ActiveState --value key-grant-tick.timer 2>/dev/null || true); scheduled.env $([ -f "$SCHED" ] && echo present || echo absent)"
  [ "$(sed -nE 's/^UNLOCK_LIVE_GRANTER_ADDRESS=(.*)$/\1/p' "$KJ/signer/polygon-key-granter.env" | tr 'A-F' 'a-f')" = "$(printf '%s' "$GRANTER" | tr 'A-F' 'a-f')" ] ||
    die "the signer file is not the pinned granter"
  [ "$MODE" != --in-flight ] || return 0
  # Production inputs.
  { [ -f "$PROD_ENV" ] && [ "$(owner_mode "$PROD_ENV")" = "0:0 600" ]; } || die "production app.env is missing or not root 0600"
  { [ -f "$PROD_KJ_PW" ] && [ "$(owner_mode "$PROD_KJ_PW")" = "0:0 600" ]; } || die "installer B's key-job password file is missing or not root 0600"
  grep -qxE '[0-9a-f]{48}' "$PROD_KJ_PW" || die "the key-job password file is not B's 48-hex shape"
  env_value "$PROD_ENV" PAYLOAD_SECRET >/dev/null; env_value "$PROD_ENV" BETTER_AUTH_SECRET >/dev/null
  if [ "$CUR_DBNET" = "$PREVIEW_DBNET" ]; then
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
  [ "$out" = "$KJROLE|4|t|t|t|t" ] || die "the production key-job role did not log in with the expected rights"
  say "production: $KJROLE logs in over TCP on $PROD_DBNET; connection limit 4; intents table present and writable; advisory lock ok"
  out="$(printf "select count(*) from pg_roles where rolname = '%s';\n" "$READROLE" | sq)" || die "cannot read production roles"
  say "production: read role $READROLE $([ "$out" = 1 ] && echo exists || echo 'absent (created by --apply)')"
  out="$(printf "select coalesce(string_agg(state || '=' || n, ',' order by state), 'none') from (select state, count(*) n from commerce_key_grant_intents group by state) s;\n" | sq)" ||
    die "cannot count production intents"
  say "production intents by state (read-only session): $out"
  [ "$(sha "$SRC/key-grant-read-role.sql")" = "$SHA_READ_ROLE" ] || die "key-grant-read-role.sql is not the reviewed file"
}
report_fence() { # report_fence <label> <pg> <db>: sets FENCE_G FENCE_C
  read -r FENCE_G FENCE_C <<<"$(fence_counts "$2" "$3")"
  say "$1 nonce fence: grants submitted/ambiguous $FENCE_G; cancels sent and unsettled $FENCE_C"
}
verified_apply_backup() { # prints the apply backup dir after checking its sha256 list, or dies
  local b
  { [ -f "$APPLY_REF" ] && b="$(cat "$APPLY_REF")" && [ -d "$b" ]; } || die "no recorded apply backup ($APPLY_REF)"
  ( cd "$b" && sha256sum -c --quiet SHA256SUMS >/dev/null 2>&1 ) || die "the apply backup $b fails its sha256 check"
  for f in guard.conf key-job.env; do [ -f "$b/$f" ] || die "the apply backup lacks $f"; done
  printf '%s' "$b"
}

checks

if [ "$MODE" = --in-flight ]; then
  report_fence preview "$PREVIEW_PG" "$PREVIEW_DB"; PF="$FENCE_G/$FENCE_C"
  report_fence production "$PG" "$DB"; XF="$FENCE_G/$FENCE_C"
  chain_probe "$IMAGE"
  if [ "$PF" = 0/0 ] && [ "$XF" = 0/0 ] && chain_quiet; then say "in flight: none"; exit 0; fi
  say "in flight: YES or UNKNOWN (preview fence $PF, production fence $XF, chain $CH_CHAIN latest $CH_NLATEST pending $CH_NPENDING): do not repoint"; exit 1
fi

if [ "$MODE" = --check ]; then
  rc=0
  if [ "$CUR_DBNET" = "$PROD_DBNET" ]; then say "already pointed at production"; report_fence production "$PG" "$DB"
  else
    if [ "$QREAD_PRESENT" = 1 ]; then receipt_now preview || rc=1
    else say "preview receipt: skipped (no queue-read.env: no read role installed on preview); --apply creates production's"; fi
    report_fence preview "$PREVIEW_PG" "$PREVIEW_DB"
    report_fence "production (before any tick)" "$PG" "$DB"
  fi
  chain_probe "$IMAGE"
  chain_quiet || { say "chain: not quiet or unknown; --apply would back off"; rc=1; }
  [ "$CH_PREFLIGHT" = ok ] || { say "the tick's preflight does not pass; --go-live would refuse"; rc=1; }
  [ "$rc" = 0 ] && say "RESULT: check done, nothing changed. Next: --apply (the timer stays disabled after it)." ||
    say "RESULT: check found a blocker above; nothing changed."
  exit "$rc"
fi

if [ "$MODE" = --apply ]; then
  [ "$CUR_DBNET" = "$PREVIEW_DBNET" ] || die "guard.conf already points at production; nothing to apply (use --go-live)"
  report_fence "production (before any tick)" "$PG" "$DB"
  [ "$FENCE_G" = 0 ] && [ "$FENCE_C" = 0 ] || die "production already has a nonce fence entry; stop and escalate"
  # 1. backup, verified, fsynced; the recipe bound to it, written before any change; then recorded as THE apply backup
  snapshot_timer
  mkdir -m 700 "$R/backup"
  cp -p "$CONF" "$KEYJOB" "$R/backup/"
  [ "$QREAD_PRESENT" = 0 ] || cp -p "$QREAD" "$R/backup/"
  [ ! -L "$SCHED" ] || die "scheduled.env is a symlink"
  [ ! -f "$SCHED" ] || cp -p "$SCHED" "$R/backup/"
  echo "$TIMER_EN $TIMER_ACT" >"$R/backup/timer.state"
  ( cd "$R/backup" && sha256sum -- * >SHA256SUMS && sha256sum -c --quiet SHA256SUMS ) || die "the backup does not verify"
  for f in "$R/backup"/*; do sync "$f"; done; sync "$R/backup" "$R" "$BASE" "$(dirname "$BASE")"
  say "backup: $(ls "$R/backup" | grep -vc SHA256SUMS) files in $R/backup, verified (SHA256SUMS)"
  write_recipe "$R/backup"
  printf '%s\n' "$R/backup" >"$APPLY_REF.tmp"; sync "$APPLY_REF.tmp"; mv -f "$APPLY_REF.tmp" "$APPLY_REF"; sync "$BASE"
  # 2. timer off; units truly idle (ActiveState, cgroup, containers by name, prove-dead)
  MUTATED=1
  systemctl disable --now key-grant-tick.timer >/dev/null 2>&1 || die "cannot disable key-grant-tick.timer"
  idle=0; for _ in $(seq 1 90); do if units_idle; then idle=1; break; fi; sleep 2; done
  [ "$idle" = 1 ] || die "the key-job units are not idle after 180 s"
  # 3. kj-guard's admission lock, held to the end; idle again under it
  hold_guard_lock
  units_idle || die "a key-job unit started before the lock was taken"
  say "timer disabled (was $TIMER_EN $TIMER_ACT); units inactive, cgroups empty, no key-job container"
  # 4. preview drain: the receipt as a record, then the nonce fence and the chain
  drained=1
  RC_OWED=""
  if [ "$QREAD_PRESENT" = 1 ]; then receipt_now preview-drain || drained=0
  else say "preview receipt: skipped (no read role on preview); the drain is decided by the nonce fence and the chain"; fi
  report_fence preview "$PREVIEW_PG" "$PREVIEW_DB"
  { [ "$FENCE_G" = 0 ] && [ "$FENCE_C" = 0 ]; } || drained=0
  chain_probe "$IMAGE"
  chain_quiet || drained=0
  if [ "$drained" = 0 ]; then
    exec 9>&-   # release the admission lock before the timer can start a run
    if restore_timer; then MUTATED=0; say "timer restored to its original state ($TIMER_EN $TIMER_ACT)"
    else say "the timer could NOT be restored to $TIMER_EN $TIMER_ACT: do it by hand"; fi
    say "BACKED OFF: preview has work in flight, the chain read is unknown or not quiet, or the receipt is incomplete. Nothing swapped. Retry later."
    exit 1
  fi
  say "preview drain: nothing in flight (database fence empty; chain pending = latest); ${RC_OWED:-any} owed preview intents stay unsent"
  # 5. read role on production (ops SQL: a Postgres role is not Payload data) by SCRAM verifier; the password itself
  #    goes only into queue-read.env
  RPW="$(od -An -N24 -tx1 /dev/urandom | tr -d ' \n')"
  VER="$(printf '%s' "$RPW" | scram_verifier)"
  [[ "$VER" =~ ^SCRAM-SHA-256\$4096:[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+$ ]] || die "could not make the read role's verifier"
  { printf "\\\\set db %s\n\\\\set pw '%s'\n" "$DB" "$VER"; cat "$SRC/key-grant-read-role.sql"; } | PGOPT="" sq >/dev/null ||
    die "cannot create the read role on production (diagnostics, no password, in $R/psql.err)"
  unset VER
  say "production: read role $READROLE set (SELECT only, read-only sessions; new password set as a SCRAM verifier)"
  # 6. the three files, built from production's values, then swapped (still under the admission lock)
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
  units_idle || die "a key-job unit is not idle just before the swap"
  SWAPPED=1
  put "$KEYJOB" 1000:1000 400 <"$R/new/key-job.env"
  put "$QREAD" 1000:1000 400 <"$R/new/queue-read.env"
  put "$CONF" 0:0 600 <"$R/new/guard.conf"
  say "swapped: guard.conf DBNET=$PROD_DBNET; key-job.env ($KJROLE on $PG, production secrets, pins, fee cap kept); queue-read.env ($READROLE)"
  # 7. production receipt through kj-guard itself (proves the new queue-read.env and guard.conf pass its checks)
  receipt_now production || die "the production receipt is incomplete"
  effective_db
  MUTATED=0   # stopping with the timer off is the intended end state from here
  say "RESULT: repointed to production. Tick timer DISABLED; scheduled.env $([ -f "$SCHED" ] && echo 'kept' || echo absent)."
  say "Next, only on the coordinator's go after reading the counts above: sudo bash $0 --go-live"
  cat "$R/RECOVERY.txt"
  exit 0
fi

# --go-live
[ "$CUR_DBNET" = "$PROD_DBNET" ] || die "guard.conf does not point at production: run --apply first"
! systemctl is-enabled -q key-grant-tick.timer || die "the tick timer is already enabled"
B="$(verified_apply_backup)"
write_recipe "$B"
hold_guard_lock
units_idle || die "a key-job unit is not idle"
effective_db
receipt_now production || die "the production receipt is incomplete"
report_fence production "$PG" "$DB"
chain_probe "$IMAGE"
nonces_known || die "no verified chain read ($CH_CHAIN); LIVE stays off"
[ "$CH_PREFLIGHT" = ok ] || die "the tick's preflight does not pass ($CH_PREFLIGHT); LIVE stays off"
[ "$FENCE_G" = 0 ] && [ "$FENCE_C" = 0 ] || say "note: production already has $FENCE_G/$FENCE_C in its nonce fence (the tick reconciles them)"
[ "$CH_NLATEST" = "$CH_NPENDING" ] || die "the signer's chain nonces differ (latest $CH_NLATEST, pending $CH_NPENDING); LIVE stays off; escalate"
[ ! -L "$SCHED" ] || die "scheduled.env is a symlink (dangling or not)"
{ [ -f "$SCHED" ] || [ ! -e "$SCHED" ]; } || die "scheduled.env is not a regular file"
if [ -f "$SCHED" ]; then
  [ "$(owner_mode "$SCHED")" = "1000:1000 400" ] && cmp -s "$SCHED" <(printf 'KEY_GRANT_POLYGON_LIVE=1\n') ||
    die "scheduled.env is not exactly 'KEY_GRANT_POLYGON_LIVE=1\\n' at 1000:1000 0400"
else
  printf 'KEY_GRANT_POLYGON_LIVE=1\n' | put "$SCHED" 1000:1000 400; say "wrote scheduled.env (LIVE=1)"
fi
exec 9>&-   # the first tick needs the admission lock
START="$(date '+%Y-%m-%d %H:%M:%S')"
MUTATED=1
systemctl enable --now key-grant-tick.timer >/dev/null 2>&1 || die "cannot enable key-grant-tick.timer"
MUTATED=0
say "LIVE: key-grant-tick.timer enabled at $START KST (one tick a minute, production database). Waiting 150 s for the first ticks."
sleep 150
journalctl -u key-grant-tick.service --since "$START" -o cat --no-pager 2>/dev/null |
  grep -E '^\{"(outcome|event|guard)"' | tail -6 >"$R/first-ticks.txt" || true
cat "$R/first-ticks.txt" | tee -a "$R/receipt.txt"
RESULT="$(systemctl show -p Result --value key-grant-tick.service 2>/dev/null || true)"
if [ "$RESULT" != success ] || grep -qE '"outcome":"failure"|"guard":"[a-z-]+","event":"(fenced|lock_timeout|[a-z_]*refused)"' "$R/first-ticks.txt" ||
   ! grep -qE '"outcome":"(ran|busy)"' "$R/first-ticks.txt"; then
  say "FIRST TICKS: FAILED or not seen (unit result ${RESULT:-unknown}; lines above). LIVE is on; the recipe's LIVE OFF is always safe. Escalate."
  cat "$R/RECOVERY.txt"; exit 1
fi
say "first ticks: ran (unit result success)"
say "Watch: journalctl -u key-grant-tick.service -f -o cat | grep -E '^\\{\"(outcome|event)\"'  (want outcome ran, overCap [], no key_grant_parked)"
cat "$R/RECOVERY.txt"
