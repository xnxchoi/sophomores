#!/bin/bash
# The off-host copy of the preview database dumps, on the owner's Mac. Run by the LaunchAgent
# co.sophomores.preview-backup-pull (deployment/ops/co.sophomores.preview-backup-pull.plist): daily at 10:00, at login,
# and again after a sleep that missed it.
#
# Fetches each age-encrypted dump from the VPS outbox (/var/backups/sophomores-preview-outbox, ciphertext only, readable
# by deploy) that is not here yet into ~/Backups/Sophomores-preview/.incoming, and promotes it into
# ~/Backups/Sophomores-preview (0700, files 0600) only after the whole file has been decrypted with the owner's identity:
# age authenticates every chunk and the end of the stream, so a truncated or altered file fails; the plaintext must read
# as a complete PostgreSQL custom-format dump: pg_restore reads the whole archive, every data block included, into
# /dev/null, and what it leaves unread is drained, so age always reaches and authenticates the end of the stream. Both
# exit statuses must be 0. The plaintext only passes through a pipe; it is never written to disk. A file that fails to
# fetch, verify or be promoted is dropped from .incoming, so the next run fetches and checks it again, and the run exits
# non-zero. pg_restore is required (Homebrew libpq). Keeps 60 days here.
set -uo pipefail
umask 077
PATH=/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin:/opt/homebrew/opt/libpq/bin

HOST=hideawayseoul.com
REMOTE=/var/backups/sophomores-preview-outbox
DEST="$HOME/Backups/Sophomores-preview"
INCOMING="$DEST/.incoming"
IDENTITY="$HOME/.config/sophomores-backup/identities/hideaway-20261011.agekey"
KEEP_DAYS=60
NAME_RE='^sophomores_preview-[0-9]{8}T[0-9]{6}Z\.dump\.age$'

mkdir -p "$INCOMING"; chmod 700 "$DEST" "$INCOMING"
exec >>"$DEST/pull.log" 2>&1
echo "== $(date '+%F %T %Z')"
[ -f "$IDENTITY" ] || { echo "FAIL: identity $IDENTITY missing"; exit 1; }
command -v pg_restore >/dev/null 2>&1 || { echo "FAIL: pg_restore not found (brew install libpq): cannot verify dumps"; exit 1; }
SSH=(ssh -o BatchMode=yes -o ConnectTimeout=20)

# The whole file decrypts and authenticates, and the plaintext is a complete pg_dump.
verify() {
  local f="$1" rc
  age -d -i "$IDENTITY" -- "$f" | { pg_restore -f /dev/null; r=$?; cat >/dev/null; exit "$r"; }
  rc=("${PIPESTATUS[@]}")
  [ "${rc[0]}" = 0 ] && [ "${rc[1]}" = 0 ]
}

# Into place without overwriting, and only counted when it is there and gone from .incoming.
promote() {
  local name="$1"
  chmod 600 "$INCOMING/$name" || return 1
  [ ! -e "$DEST/$name" ] || return 1
  mv -n -- "$INCOMING/$name" "$DEST/$name" || return 1
  [ -f "$DEST/$name" ] && [ ! -e "$INCOMING/$name" ]
}

remote="$("${SSH[@]}" "$HOST" "ls -1 $REMOTE")" || { echo "FAIL: cannot list $HOST:$REMOTE"; exit 1; }
new=0; failed=0
while IFS= read -r name; do
  [[ "$name" =~ $NAME_RE ]] || continue
  [ -e "$DEST/$name" ] && continue
  rm -f -- "$INCOMING/$name"
  if ! rsync -t -e "${SSH[*]}" "$HOST:$REMOTE/$name" "$INCOMING/"; then
    failed=$((failed + 1)); echo "FAIL fetch $name"; rm -f -- "$INCOMING/$name"; continue
  fi
  if ! chmod 600 "$INCOMING/$name"; then
    failed=$((failed + 1)); echo "FAIL chmod $name; will retry"; rm -f -- "$INCOMING/$name"; continue
  fi
  if verify "$INCOMING/$name"; then
    if promote "$name"; then
      new=$((new + 1)); echo "ok $name"
    else
      failed=$((failed + 1)); echo "FAIL promote $name; will retry"; rm -f -- "$INCOMING/$name"
    fi
  else
    failed=$((failed + 1)); echo "FAIL verify $name: not a complete authenticated age file of a pg_dump; will retry"
    rm -f -- "$INCOMING/$name"
  fi
done <<<"$remote"

find "$DEST" -maxdepth 1 -type f -name 'sophomores_preview-*.dump.age' -mtime +"$KEEP_DAYS" -print -delete
echo "pulled $new new, failed $failed; holding $(find "$DEST" -maxdepth 1 -type f -name 'sophomores_preview-*.dump.age' | wc -l | tr -d ' ')"
[ "$failed" = 0 ]
