#!/usr/bin/env bash
# sophomores-preview-db-backup backup [DB]         nightly dump of a database (run by its systemd timer)
# sophomores-preview-db-backup restore-check [DB]  restore the newest dump into a scratch database, compare, drop it
#
# DB is sophomores_preview (the default, as before), sophomores_review, or sophomores_production (5 Dec 2026: its own
# container, sophomores-production-pg; units production-db-backup.* and production-db-restore-check.*). Installed on the VPS as
# /usr/local/sbin/sophomores-preview-db-backup (root 0700). Units: preview-db-backup.{service,timer} (nightly) and
# preview-db-restore-check.{service,timer} (weekly) for sophomores_preview; preview-db-review-backup.{service,timer} and
# preview-db-review-restore-check.{service,timer} for sophomores_review. Both databases share one folder, one lock, the
# same off-host outbox; retention and the newest-kept rule apply per database name.
#
# The preview database `sophomores_preview` lives in the container `sophomores-review-pg` (PostgreSQL 16). The dump is
# taken inside that container (its own pg_dump, the same major version as the server) in custom format and streamed to
# the host. Dumps are root 0600 in a root 0700 folder, named sophomores_preview-<UTC time>.dump, each with a .sha256.
# A dump is kept only after pg_restore can read its whole table of contents. Dumps older than 14 days are removed
# after each successful backup, and the newest 14 are always kept, so a run of failed nights never empties the folder.
#
# restore-check restores the newest dump into the fixed scratch database sophomores_preview_restore_check in the same
# container. It passes when pg_restore exits 0, the restored database has every table the dump lists, and its latest
# applied Payload migration equals the live database's, and (where the table exists) it holds no NFC tap handoff rows:
# dumps exclude that table's data (6 Dec 2026, NFC enablement). The scratch database is dropped afterwards, pass or fail.
#
# Off-host copy: each kept dump is also encrypted with age to the owner's backup recipient
# (/etc/sophomores/preview-backup-recipients.txt, public keys only) into /var/backups/sophomores-preview-outbox (root:deploy
# 0750, files root:deploy 0640: deploy can read and pull them but cannot write there, so nothing in the path is
# deploy-controlled), where the owner's Mac pulls it (deployment/ops/pull-preview-backups.sh, daily). The ciphertext is
# written in a root-only staging folder and moved in only when complete. Only ciphertext leaves the box.
# A dump that cannot be encrypted fails the run, so the failure alert fires; the plaintext dump is still kept here.
set -Eeuo pipefail
umask 077
PATH=/usr/sbin:/usr/bin:/sbin:/bin

MODE="${1:-}"
case "$MODE" in backup|restore-check) ;; *) echo "usage: sophomores-preview-db-backup backup|restore-check [sophomores_preview|sophomores_review|sophomores_production]" >&2; exit 2 ;; esac
# The database is the second argument. The preview database when none is given, as the existing units expect.
DB="${2:-sophomores_preview}"
# Each database lives in one container; the preview and review databases share the first.
case "$DB" in
  sophomores_preview|sophomores_review) PG_CONTAINER=sophomores-review-pg ;;
  sophomores_production) PG_CONTAINER=sophomores-production-pg ;;
  *) echo "unknown database: $DB" >&2; exit 2 ;;
esac
[ "$(id -u)" = 0 ] || { echo "root required" >&2; exit 2; }

SCRATCH="${DB}_restore_check"
DIR=/var/backups/sophomores-preview
KEEP_DAYS=14
KEEP_MIN=14
RECIPIENTS=/etc/sophomores/preview-backup-recipients.txt
OUTBOX=/var/backups/sophomores-preview-outbox
STAGE="$DIR/.stage"

say() { echo "preview-db-backup: $*"; }
die() { say "FAIL: $*"; exit 1; }
d() { timeout --kill-after=10 "${DOCKER_TIMEOUT:-300}" docker "$@"; }
# psql inside the container as its superuser (local socket); $1 database, then psql arguments.
q() { local db="$1"; shift; d exec -i "$PG_CONTAINER" sh -c 'exec psql -U "$POSTGRES_USER" -X -v ON_ERROR_STOP=1 -At -d "$0" "$@"' "$db" "$@"; }

install -d -m 700 -o root -g root "$DIR"
exec 9>"$DIR/.lock"
flock -n 9 || die "another backup or restore check is running"
[ "$(d inspect -f '{{.State.Running}}' "$PG_CONTAINER" 2>/dev/null)" = true ] || die "$PG_CONTAINER is not running"

newest() { find "$DIR" -maxdepth 1 -type f -name "$DB-*.dump" -printf '%f\n' | sort | tail -1; }

backup() {
  local stamp tmp final entries list ntab
  stamp="$(date -u +%Y%m%dT%H%M%SZ)"
  final="$DIR/$DB-$stamp.dump"
  tmp="$DIR/.partial-$stamp.dump"
  [ ! -e "$final" ] || die "$final already exists"
  trap 'rm -f -- "$tmp"' EXIT
  # NFC tap handoffs are short-lived browser handoffs (NFC-HANDOFF.md, "Expiry and backups"): their rows are never
  # backed up; the table's definition is.
  d exec "$PG_CONTAINER" sh -c 'exec pg_dump -U "$POSTGRES_USER" -d "$0" -Fc -Z 6 --exclude-table-data=public.nfc_tap_handoffs' "$DB" >"$tmp" || die "pg_dump failed"
  [ -s "$tmp" ] || die "pg_dump wrote nothing"
  # The dump must be readable as a whole: pg_restore lists its table of contents from the bytes on the host.
  # A here-string, not a pipe: grep -c exits 1 on zero matches and would read as a failed pg_restore under pipefail.
  list="$(d exec -i "$PG_CONTAINER" pg_restore --list <"$tmp")" || die "pg_restore cannot read the dump"
  entries="$(grep -c ' TABLE DATA ' <<<"$list" || true)"
  ! grep -q ' TABLE DATA public nfc_tap_handoffs ' <<<"$list" || die "the dump carries NFC handoff rows"
  if [ "$entries" = 0 ]; then
    # Only the PRODUCTION database, and only while it really has no user tables, may produce an empty dump (the first
    # production release backs up a database nothing has migrated yet). Everything else with no table data is a failure.
    [ "$DB" = sophomores_production ] || die "the dump lists no table data"
    ntab="$(q "$DB" -c "SELECT count(*) FROM information_schema.tables WHERE table_schema NOT IN ('pg_catalog','information_schema')")" || die "cannot count tables"
    [ "$ntab" = 0 ] || die "the dump lists no table data"
    say "the production database has no tables yet: an empty dump is kept"
  fi
  sync -- "$tmp" || die "sync failed"
  mv -T -- "$tmp" "$final"
  trap - EXIT
  (cd "$DIR" && sha256sum -- "${final##*/}" >"${final##*/}.sha256")
  sync -- "$DIR"
  say "PASS: $final ($(stat -c %s "$final") bytes, $entries tables with data)"
  prune "$DIR" dump
  outbox "$final"
}

# The encrypted copy for the owner's Mac. age refuses a recipients file it cannot parse.
outbox() {
  local src="$1" name work enc
  [ -f "$RECIPIENTS" ] && [ ! -L "$RECIPIENTS" ] || die "no recipients file $RECIPIENTS: no off-host copy"
  install -d -m 750 -o root -g deploy "$OUTBOX"
  [ -d "$OUTBOX" ] && [ ! -L "$OUTBOX" ] && [ "$(stat -c '%U:%G %a' "$OUTBOX")" = "root:deploy 750" ] || die "$OUTBOX is not root:deploy 0750"
  install -d -m 700 -o root -g root "$STAGE"
  name="${src##*/}.age"
  [ ! -e "$OUTBOX/$name" ] || die "$OUTBOX/$name already exists"
  work="$(mktemp -d "$STAGE/outbox.XXXXXXXX")"; enc="$work/$name"
  trap 'rm -f -- "$enc"; rmdir -- "$work" 2>/dev/null || true' EXIT
  age -R "$RECIPIENTS" -o "$enc" "$src" || die "age could not encrypt $src"
  [ -s "$enc" ] && [ "$(head -c 21 "$enc")" = "age-encryption.org/v1" ] || die "age wrote no valid header for $src"
  chown root:deploy "$enc"; chmod 640 "$enc"
  sync -- "$enc" || die "sync failed"
  mv -T -- "$enc" "$OUTBOX/$name"
  rmdir -- "$work"; trap - EXIT
  sync -- "$OUTBOX"
  say "PASS: encrypted copy $OUTBOX/$name ($(stat -c %s "$OUTBOX/$name") bytes) for the off-host pull"
  prune "$OUTBOX" dump.age
}

# $1 one of the two fixed folders, $2 dump|dump.age. Older than KEEP_DAYS, but never one of the newest KEEP_MIN.
# Only files this script names are touched.
prune() {
  local where="$1" ext="$2" f keep old=0
  case "$where|$ext" in "$DIR|dump" | "$OUTBOX|dump.age") ;; *) die "prune: unexpected $where $ext" ;; esac
  keep="$(find "$where" -maxdepth 1 -type f -name "$DB-*.$ext" -printf '%f\n' | sort | tail -n "$KEEP_MIN")"
  while IFS= read -r f; do
    [ -n "$f" ] || continue
    grep -qxF -- "$f" <<<"$keep" && continue
    rm -f -- "$where/$f" "$where/$f.sha256"
    old=$((old + 1))
  done < <(find "$where" -maxdepth 1 -type f -name "$DB-*.$ext" -mtime +$((KEEP_DAYS - 1)) -printf '%f\n')
  say "$where: kept $(find "$where" -maxdepth 1 -type f -name "$DB-*.$ext" | wc -l); removed $old older than $KEEP_DAYS days"
}

drop_scratch() { q postgres -c "DROP DATABASE IF EXISTS $SCRATCH WITH (FORCE)" >/dev/null; }

restore_check() {
  local f listed restored live_mig restored_mig tlist
  f="$(newest)"; [ -n "$f" ] || die "no dump in $DIR"
  (cd "$DIR" && sha256sum -c --quiet -- "$f.sha256") || die "$f does not match its .sha256"
  # The listing is captured first and its failure is a failure: only a successful listing with no tables can be "empty".
  tlist="$(d exec -i "$PG_CONTAINER" pg_restore --list <"$DIR/$f")" || die "pg_restore cannot list $f"
  if ! grep -q ' TABLE ' <<<"$tlist"; then
    [ "$DB" = sophomores_production ] || die "$f lists no tables"
    say "PASS: $f is the dump of the empty production database (no tables); nothing to compare yet"; return 0
  fi
  trap 'drop_scratch || say "WARNING: could not drop $SCRATCH"' EXIT
  drop_scratch
  q postgres -c "CREATE DATABASE $SCRATCH" >/dev/null
  d exec -i "$PG_CONTAINER" sh -c 'exec pg_restore -U "$POSTGRES_USER" -d "$0" --exit-on-error --no-owner --no-privileges' "$SCRATCH" <"$DIR/$f" \
    || die "pg_restore of $f failed"
  listed="$(d exec -i "$PG_CONTAINER" pg_restore --list <"$DIR/$f" | grep -c ' TABLE public ')"
  restored="$(q "$SCRATCH" -c "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'")"
  [ "$listed" = "$restored" ] || die "the dump lists $listed tables, the restore has $restored"
  live_mig="$(q "$DB" -c "SELECT name FROM payload_migrations ORDER BY name DESC LIMIT 1")"
  restored_mig="$(q "$SCRATCH" -c "SELECT name FROM payload_migrations ORDER BY name DESC LIMIT 1")"
  [ -n "$restored_mig" ] && [ "$restored_mig" = "$live_mig" ] || die "latest migration: restored '$restored_mig', live '$live_mig'"
  # NFC handoff rows are never in a dump: where the table exists, the restore must hold none.
  # Each query's own status is checked: a failed query is a failure, never "no table" or "no rows".
  local has_handoffs handoff_rows
  has_handoffs="$(q "$SCRATCH" -c "SELECT to_regclass('public.nfc_tap_handoffs') IS NOT NULL")" || die "cannot check the restore for the NFC handoff table"
  case "$has_handoffs" in
    t) handoff_rows="$(q "$SCRATCH" -c "SELECT count(*) FROM public.nfc_tap_handoffs")" || die "cannot count NFC handoff rows in the restore"
       [ "$handoff_rows" = 0 ] || die "the restore holds NFC handoff rows" ;;
    f) ;;
    *) die "unexpected answer checking the restore for the NFC handoff table" ;;
  esac
  say "PASS: $f restored into $SCRATCH: $restored tables, latest migration $restored_mig (same as live); scratch dropped"
}

case "$MODE" in
  backup) backup ;;
  restore-check) restore_check ;;
esac
