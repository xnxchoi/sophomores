#!/bin/bash
# 20261206-nfc-batch-check.sh: the NFC handoff batch-limit check (deployment/ops/nfc-handoff-batch-check.sh) on a timer every
# five minutes, and the alert handler that mails the owner when it fails (deployment/ops/preview-db-backup-alert.sh, which now
# names the batch-check unit). Owner decision, relayed by the coordinator (msg_cfa01cc53982): the alert change and the #79
# pin move in one PR with this wiring. Reads only; it replaces the alert handler and adds two unit files and one timer.
# It needs the #79 cleanup timer enabled first. Run by the coordinator, on the VPS, as root:
#   sudo bash 20261206-nfc-batch-check.sh --check
#   sudo bash 20261206-nfc-batch-check.sh --apply
set -Eeuo pipefail
umask 077
export TZ=Asia/Seoul

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"   # deployment/ops of the reviewed checkout
ALERT_BIN=/usr/local/sbin/sophomores-preview-db-backup-alert
CHECK_DST=/usr/local/share/sophomores/nfc-handoff-batch-check.sh
SVC=production-nfc-handoff-batch-check.service; TMR=production-nfc-handoff-batch-check.timer
CLEANUP_TMR=production-nfc-handoff-cleanup.timer
OPS=/var/lib/sophomores-ops/nfc-batch-check-20261206
RUN="$OPS/run-$(date -u +%Y%m%dT%H%M%SZ)"; RECEIPT="$RUN/receipt.txt"
# The reviewed repo files, pinned whole.
declare -A PIN=(
  [preview-db-backup-alert.sh]=399bb3681cf686e5bb77d62f6224edbbbce41c5fb760c8d1c483a47de64775be
  [nfc-handoff-batch-check.sh]=6807f66868134143e8774d9079b8ab2316827c011615b599307e2eabcf31b489
  [production-nfc-handoff-batch-check.service]=96e3dd4a1f81e94ef48e0847f1fb75fa08c703dee5e83bf3760010c6b84a8521
  [production-nfc-handoff-batch-check.timer]=22169c86dc22648cee19917b58ba59440bd90f0a3aea9db862fe615931ff962e
)
# The alert handler installed before this change: the #79 pin, or the base from before #79.
ALERT_BEFORE=(d990d90312d4325942213b8e9d65e0d54e41653c07584653eec3bb650526080f dad7e0092faf8c23efb070ee5bbf6039d1606c11429c1a632e4631c7927d28c4)
APPLIED=0
MODE=check
case "${1:-}" in ""|--check) ;; --apply) MODE=apply ;; *) echo "nfc-batch-check: FAIL: only --check or --apply"; exit 1 ;; esac

say() { if [ -d "$RUN" ]; then echo "nfc-batch-check: $*" | tee -a "$RECEIPT"; else echo "nfc-batch-check: $*"; fi; }
die() { say "FAIL: $*"; exit 1; }
sha() { sha256sum < "$1" | cut -d' ' -f1; }
undo() {
  say "undo: restoring the alert handler and removing the batch check"
  if [ -f "$RUN/alert.orig" ]; then install -m 700 -o root -g root "$RUN/alert.orig" "$ALERT_BIN" || say "undo: could not restore $ALERT_BIN"; fi
  systemctl disable --now "$TMR" >/dev/null 2>&1 || true
  rm -f "/etc/systemd/system/$SVC" "/etc/systemd/system/$TMR" "$CHECK_DST"
  systemctl daemon-reload || true
  say "undo done; the cleanup units and their alert are unchanged"
}
finish() { local rc=$?; if [ "$rc" != 0 ] && [ "$APPLIED" = 1 ]; then undo; fi; }
trap finish EXIT

[ "$(id -u)" = 0 ] || die "run as root"
for f in "${!PIN[@]}"; do
  [ -f "$SRC/$f" ] || die "missing repo file $f"
  [ "$(sha "$SRC/$f")" = "${PIN[$f]}" ] || die "the repo's $f is not the reviewed file"
done
systemctl is-enabled "$CLEANUP_TMR" >/dev/null 2>&1 || die "the cleanup timer is not enabled; install 20261206-nfc-prep.sh first"
cur="$(sha "$ALERT_BIN" 2>/dev/null || echo missing)"
ok=0; for b in "${ALERT_BEFORE[@]}" "${PIN[preview-db-backup-alert.sh]}"; do [ "$cur" = "$b" ] && ok=1; done
[ "$ok" = 1 ] || die "the installed alert handler is not a reviewed version ($cur)"

if [ "$MODE" = check ]; then
  say "CHECK PASS: repo files pinned; cleanup timer enabled; installed alert handler is a reviewed version"
  say "dry run of the check on the cleanup journal (read only):"
  bash "$SRC/nfc-handoff-batch-check.sh" || true
  exit 0
fi

install -d -m 700 "$OPS"; mkdir -m 700 "$RUN" || die "run folder exists"
say "apply: backing up the installed alert handler"
install -m 700 -o root -g root "$ALERT_BIN" "$RUN/alert.orig"
APPLIED=1
install -m 700 -o root -g root "$SRC/preview-db-backup-alert.sh" "$ALERT_BIN"
[ "$(sha "$ALERT_BIN")" = "${PIN[preview-db-backup-alert.sh]}" ] || die "the installed alert handler is not the reviewed file"
install -d -m 755 -o root -g root "$(dirname "$CHECK_DST")"
install -m 700 -o root -g root "$SRC/nfc-handoff-batch-check.sh" "$CHECK_DST"
[ "$(sha "$CHECK_DST")" = "${PIN[nfc-handoff-batch-check.sh]}" ] || die "the installed check is not the reviewed file"
install -m 644 -o root -g root "$SRC/$SVC" "/etc/systemd/system/$SVC"
install -m 644 -o root -g root "$SRC/$TMR" "/etc/systemd/system/$TMR"
[ "$(sha "/etc/systemd/system/$SVC")" = "${PIN[$SVC]}" ] || die "the installed service is not the reviewed file"
[ "$(sha "/etc/systemd/system/$TMR")" = "${PIN[$TMR]}" ] || die "the installed timer is not the reviewed file"
systemctl daemon-reload
systemctl enable --now "$TMR" >/dev/null
[ "$(systemctl is-active "$TMR")" = active ] || die "the batch-check timer is not active"
[ "$(systemctl show -p OnFailure --value "$SVC")" = "preview-db-backup-alert@$SVC.service" ] || die "the batch check's failure alert is not wired"
say "APPLIED: alert handler, check, service and timer installed; timer active; failure alert wired"
say "recovery if needed: systemctl disable --now $TMR; install -m 700 -o root -g root $RUN/alert.orig $ALERT_BIN; remove the two units and $CHECK_DST; systemctl daemon-reload"
