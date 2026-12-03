#!/bin/bash
# The off-host copy of the preview database dumps, on the owner's Mac. Run by the LaunchAgent
# co.sophomores.preview-backup-pull (deployment/ops/co.sophomores.preview-backup-pull.plist): daily at 10:00, at login,
# and again after a sleep that missed it.
#
# Pulls the age-encrypted dumps from the VPS outbox (deploy:~/backup-outbox, ciphertext only) into
# ~/Backups/Sophomores-preview (0700; files keep their 0600 from the VPS), never overwriting one it already has. Each new file must decrypt with
# the owner's identity to a PostgreSQL custom-format dump (its first bytes are "PGDMP"); one that does not is moved to
# rejected/. Keeps 60 days here. The plaintext is never written to disk.
set -euo pipefail
umask 077
PATH=/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin

HOST=hideawayseoul.com
DEST="$HOME/Backups/Sophomores-preview"
IDENTITY="$HOME/.config/sophomores-backup/identities/hideaway-20261011.agekey"
KEEP_DAYS=60
LOG="$DEST/pull.log"

mkdir -p "$DEST/rejected"; chmod 700 "$DEST" "$DEST/rejected"
exec >>"$LOG" 2>&1
echo "== $(date '+%F %T %Z')"
[ -f "$IDENTITY" ] || { echo "FAIL: identity $IDENTITY missing"; exit 1; }

before="$(find "$DEST" -maxdepth 1 -type f -name 'sophomores_preview-*.dump.age' | sort)"
rsync -a --ignore-existing -e "ssh -o BatchMode=yes -o ConnectTimeout=20" \
  --include='sophomores_preview-*.dump.age' --exclude='*' "$HOST:backup-outbox/" "$DEST/" \
  || { echo "FAIL: rsync from $HOST"; exit 1; }

new=0; bad=0
while IFS= read -r f; do
  [ -n "$f" ] || continue
  grep -qxF -- "$f" <<<"$before" && continue
  if [ "$(age -d -i "$IDENTITY" "$f" | head -c 5)" = PGDMP ]; then
    new=$((new + 1)); echo "ok ${f##*/}"
  else
    bad=$((bad + 1)); mv -- "$f" "$DEST/rejected/"; echo "REJECTED ${f##*/}: does not decrypt to a pg_dump"
  fi
done < <(find "$DEST" -maxdepth 1 -type f -name 'sophomores_preview-*.dump.age' | sort)

find "$DEST" -maxdepth 1 -type f -name 'sophomores_preview-*.dump.age' -mtime +"$KEEP_DAYS" -print -delete
echo "pulled $new new, rejected $bad; holding $(find "$DEST" -maxdepth 1 -type f -name 'sophomores_preview-*.dump.age' | wc -l | tr -d ' ')"
[ "$bad" = 0 ]
