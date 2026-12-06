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
ALERT_INST="preview-db-backup-alert@$SVC.service"
CLEANUP_TMR=production-nfc-handoff-cleanup.timer
OPS=/var/lib/sophomores-ops/nfc-batch-check-20261206
RUN="$OPS/run-$(date -u +%Y%m%dT%H%M%SZ)"; RECEIPT="$RUN/receipt.txt"
# The reviewed repo files, pinned whole.
declare -A PIN=(
  [preview-db-backup-alert.sh]=e711bf0c1849e0d22c6058da2737049466fac9bd518b687e2ab56e45d599a1ef
  [nfc-handoff-batch-check.sh]=56f99f7c015d6e321f2ca1365a9fca3f29d5b603cd28c382f65e3d7187f3c162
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
RB_FAIL=""
rb_fail() { RB_FAIL="$RB_FAIL $*;"; }
running() { case "$(systemctl is-active "$1" 2>/dev/null || true)" in active|activating|deactivating|reloading) return 0 ;; *) return 1 ;; esac; }
# The first-failure alert for the check runs the alert handler. Restoring the old handler while it is queued or running
# would send that alert through the old script, so the handler is restored only after the alert has finished (as #79 does).
alert_busy() {
  systemctl list-jobs --no-legend 2>/dev/null | grep -qF "$ALERT_INST" && return 0
  case "$(systemctl show -p ActiveState --value "$ALERT_INST" 2>/dev/null)" in activating|active|deactivating|reloading) return 0 ;; esac
  return 1
}
alert_idle() {
  local i=0 quiet=0
  while [ "$i" -lt "${ALERT_WAIT_TRIES:-120}" ]; do
    if alert_busy; then quiet=0; else quiet=$((quiet + 1)); [ "$quiet" -ge 2 ] && return 0; fi
    sleep "${ALERT_POLL_SECONDS:-2}"; i=$((i + 1))
  done
  return 1
}
# Rolls back what apply changed. Every step is checked; a failed step is named, and the rollback then says so.
undo() {
  say "undo: stopping the batch check, waiting for its alert, restoring the alert handler and removing its files"
  systemctl stop "$SVC" >/dev/null 2>&1 || true
  systemctl disable --now "$TMR" >/dev/null 2>&1 || true
  running "$SVC" && rb_fail "$SVC still running"
  running "$TMR" && rb_fail "$TMR still active"
  systemctl is-enabled "$TMR" >/dev/null 2>&1 && rb_fail "$TMR still enabled"
  if [ -f "$RUN/alert.orig" ]; then
    if alert_idle; then
      install -m 700 -o root -g root "$RUN/alert.orig" "$ALERT_BIN" 2>/dev/null || rb_fail "alert handler not restored"
      [ "$(sha "$ALERT_BIN" 2>/dev/null || echo missing)" = "$(sha "$RUN/alert.orig")" ] || rb_fail "restored alert handler does not match its backup"
    else
      rb_fail "the alert for $SVC is still queued or running after the wait, so the alert handler is NOT restored; restore it by hand once that alert finishes"
    fi
  else
    rb_fail "no backup of the alert handler"
  fi
  rm -f "/etc/systemd/system/$SVC" "/etc/systemd/system/$TMR" "$CHECK_DST" || rb_fail "could not remove the batch-check files"
  for f in "/etc/systemd/system/$SVC" "/etc/systemd/system/$TMR" "$CHECK_DST"; do [ ! -e "$f" ] || rb_fail "$f still present"; done
  systemctl daemon-reload || rb_fail "daemon-reload failed"
  systemctl reset-failed "$SVC" "$TMR" >/dev/null 2>&1 || true
  if [ -z "$RB_FAIL" ]; then
    say "undo done; the cleanup units and their alert are unchanged"
    return 0
  fi
  say "ROLLBACK INCOMPLETE:$RB_FAIL. Receipt: $RECEIPT. Recovery by hand: once the alert for $SVC has finished, install -m 700 -o root -g root $RUN/alert.orig $ALERT_BIN (its sha256 must be the backup's); systemctl disable --now $TMR; systemctl stop $SVC; remove /etc/systemd/system/$SVC, /etc/systemd/system/$TMR and $CHECK_DST; systemctl daemon-reload"
  return 1
}
# On a failed apply the rollback runs; a rollback that does not complete turns the exit into a failure.
finish() { local rc=$?; if [ "$rc" != 0 ] && [ "$APPLIED" = 1 ]; then undo || rc=1; fi; exit "$rc"; }
trap finish EXIT

[ "$(id -u)" = 0 ] || die "run as root"
for f in "${!PIN[@]}"; do
  [ -f "$SRC/$f" ] || die "missing repo file $f"
  [ "$(sha "$SRC/$f")" = "${PIN[$f]}" ] || die "the repo's $f is not the reviewed file"
done
systemctl is-enabled "$CLEANUP_TMR" >/dev/null 2>&1 || die "the cleanup timer is not enabled; install 20261206-nfc-prep.sh first"
# A repeat or half-finished install is refused before anything is changed: its files would be replaced, and a later
# rollback would remove the earlier install's unit and timer.
for d in "$CHECK_DST" "/etc/systemd/system/$SVC" "/etc/systemd/system/$TMR"; do
  [ ! -e "$d" ] && [ ! -L "$d" ] || die "$d already exists: the batch check is installed or half-installed; refused, nothing changed"
done
systemctl is-enabled "$TMR" >/dev/null 2>&1 && die "$TMR is already enabled; refused, nothing changed" || true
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
