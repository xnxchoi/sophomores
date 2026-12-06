#!/bin/bash
# NFC handoff cleanup: fails when the last three cleanup batches each removed the full 500-row limit. deployment/NFC-HANDOFF.md
# ("Expiry and backups") asks for an alert when batches routinely hit the limit, and for capacity to be fixed before enablement.
# Read only: it reads the cleanup unit's journal, where each run prints one count (expired_handoffs_removed). Prints one line:
# PASS, FAIL or UNKNOWN, and exits 0 only on PASS. NFC_CLEANUP_LOG reads a file instead of the journal (tests only).
#   bash deployment/ops/nfc-handoff-batch-check.sh
set -u
LIMIT=500          # nfc-handoff-cleanup.sql: LIMIT 500
RUNS=3             # consecutive runs that must all hit the limit
UNIT=production-nfc-handoff-cleanup.service

if [ -n "${NFC_CLEANUP_LOG:-}" ]; then lines="$(cat -- "$NFC_CLEANUP_LOG" 2>/dev/null)"; rc=$?
else lines="$(journalctl -u "$UNIT" -n 200 -o cat --no-pager 2>/dev/null)"; rc=$?; fi
if [ "$rc" != 0 ]; then echo "UNKNOWN nfc-batch-limit: the cleanup journal could not be read"; exit 1; fi

counts="$(grep -E '^[0-9]+$' <<<"$lines" | tail -n "$RUNS")"
n="$(grep -c . <<<"$counts")"
if [ "${n:-0}" -lt "$RUNS" ]; then echo "PASS nfc-batch-limit: fewer than $RUNS cleanup runs recorded yet"; exit 0; fi
hits="$(awk -v limit="$LIMIT" '$1 >= limit { c++ } END { print c + 0 }' <<<"$counts")"
if [ "$hits" -eq "$RUNS" ]; then
  echo "FAIL nfc-batch-limit: the last $RUNS cleanup batches each removed at least $LIMIT rows (the limit); capacity needs fixing before enablement"
  exit 1
fi
echo "PASS nfc-batch-limit: fewer than $RUNS consecutive batches hit the $LIMIT-row limit (not all of the last $RUNS are at it)"
exit 0
