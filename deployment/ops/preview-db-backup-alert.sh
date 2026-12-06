#!/usr/bin/env bash
# sophomores-preview-db-backup-alert <failed unit>
#
# OnFailure of the database backup and restore-check units and of production-nfc-handoff-cleanup.service (via
# preview-db-backup-alert@.service):
# one plain email to the owner through the key-grant alert mailbox (Zoho SMTP, owner 25 Nov: "email alerts via Zoho is
# fine"), at most once an hour per unit. It reads the mail settings from the key-grant job's env file without sourcing
# it, passes the password to curl through a 0600 netrc file in the unit's RuntimeDirectory (removed by systemd when the
# unit stops; never on a command line), and sends the failed unit's last journal lines, which are this repository's
# script output only. ALERT_TEST=1 sends the same mail marked as a test, and sets no hourly stamp.
set -Eeuo pipefail
umask 077
PATH=/usr/sbin:/usr/bin:/sbin:/bin

UNIT="${1:-}"
[[ "$UNIT" =~ ^((preview-db-(review-)?|production-db-)(backup|restore-check)|production-nfc-handoff-(cleanup|batch-check))\.service$ ]] || { echo "usage: sophomores-preview-db-backup-alert preview-db-backup.service|preview-db-restore-check.service|preview-db-review-backup.service|preview-db-review-restore-check.service|production-db-backup.service|production-db-restore-check.service|production-nfc-handoff-cleanup.service|production-nfc-handoff-batch-check.service" >&2; exit 2; }
[ "$(id -u)" = 0 ] || { echo "root required" >&2; exit 2; }

MAIL_ENV=/var/lib/sophomores-key-grant/mail/alert-mail.env
STATE=/var/lib/sophomores-preview-backup
WORK="${RUNTIME_DIRECTORY:-}"
[ -n "$WORK" ] && [ -d "$WORK" ] || { echo "RUNTIME_DIRECTORY missing (run through preview-db-backup-alert@.service)" >&2; exit 2; }

val() { sed -nE "s/^$1=(.*)$/\1/p" "$MAIL_ENV" | tail -1 | sed -E 's/^"(.*)"$/\1/'; }
[ -f "$MAIL_ENV" ] && [ ! -L "$MAIL_ENV" ] || { echo "mail settings $MAIL_ENV missing" >&2; exit 1; }
HOST="$(val MEMBER_AUTH_SMTP_HOST)"; PORT="$(val MEMBER_AUTH_SMTP_PORT)"; USER_="$(val MEMBER_AUTH_SMTP_USERNAME)"
PASS="$(val MEMBER_AUTH_SMTP_PASSWORD)"; FROM="$(val MEMBER_AUTH_SMTP_FROM)"; TO="$(val KEY_GRANT_ALERT_TO)"
for v in HOST PORT USER_ PASS FROM TO; do [ -n "${!v}" ] || { echo "mail setting $v is empty" >&2; exit 1; }; done
[[ "$HOST" =~ ^[A-Za-z0-9.-]+$ && "$PORT" =~ ^[0-9]+$ ]] || { echo "mail host or port malformed" >&2; exit 1; }
addr() { sed -nE 's/.*<([^<>[:space:]]+@[^<>[:space:]]+)>.*/\1/p; t; s/^([^<>[:space:]]+@[^<>[:space:]]+)$/\1/p' <<<"$1"; }
FROM_ADDR="$(addr "$FROM")"; TO_ADDR="$(addr "$TO")"
[ -n "$FROM_ADDR" ] && [ -n "$TO_ADDR" ] || { echo "mail from/to malformed" >&2; exit 1; }

# At most one mail an hour per unit; a repeat inside the hour is logged only.
install -d -m 700 -o root -g root "$STATE"
STAMP="$STATE/alert-${UNIT%.service}.stamp"
TEST="${ALERT_TEST:-0}"; TAG=""; [ "$TEST" = 1 ] && TAG="[test] "
if [ "$TEST" != 1 ] && [ -e "$STAMP" ] && [ $(( $(date +%s) - $(stat -c %Y "$STAMP") )) -lt 3600 ]; then
  echo "preview-db-backup-alert: $UNIT failed again within the hour; not mailed again"; exit 0
fi

case "$PORT" in 465) URL="smtps://$HOST:465"; TLS=() ;; *) URL="smtp://$HOST:$PORT"; TLS=(--ssl-reqd) ;; esac
printf 'machine %s login %s password %s\n' "$HOST" "$USER_" "$PASS" >"$WORK/netrc"
{
  printf 'From: %s\nTo: %s\nSubject: %s[preview VPS] %s failed on %s\nDate: %s\nContent-Type: text/plain; charset=utf-8\n\n' \
    "$FROM" "$TO" "$TAG" "$UNIT" "$(hostname)" "$(date -R)"
  [ "$TEST" != 1 ] || printf 'This is a test of the alert path, sent by hand. Nothing failed.\n\n'
  printf '%s failed at %s (KST %s).\n\n' "$UNIT" "$(date -u +%FT%TZ)" "$(TZ=Asia/Seoul date '+%F %H:%M')"
  case "$UNIT" in
    production-nfc-handoff-cleanup.service) printf 'What to do: deployment/NFC-HANDOFF.md, "Expiry and backups" (expired NFC handoffs are not being removed). Rerun with\n  sudo systemctl start %s\n\n' "$UNIT" ;;
    production-nfc-handoff-batch-check.service) printf 'What to do: the batch-limit check did not pass. The journal lines below end with its result: FAIL (the last three cleanup batches hit the 500-row limit; deployment/NFC-HANDOFF.md, "Expiry and backups") or UNKNOWN (the cleanup journal could not be read). Rerun with\n  sudo systemctl start %s\n\n' "$UNIT" ;;
    *) printf 'What to do: deployment/VPS-OPS.md, "Preview database backup". Rerun with\n  sudo systemctl start %s\n\n' "$UNIT" ;;
  esac
  printf 'Last journal lines:\n'
  journalctl -u "$UNIT" -n 15 --no-pager -o short-iso 2>&1 | cut -c1-300
} >"$WORK/mail.txt"
timeout 45 curl -sS --max-time 40 "${TLS[@]}" --netrc-file "$WORK/netrc" --url "$URL" \
  --mail-from "$FROM_ADDR" --mail-rcpt "$TO_ADDR" --upload-file "$WORK/mail.txt"
[ "$TEST" = 1 ] || touch "$STAMP"
echo "preview-db-backup-alert: mailed the owner about $UNIT"
