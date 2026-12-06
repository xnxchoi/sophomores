#!/bin/bash
# deployment/ops/one-shot/nfc-key-dir.sh: the production key-directory change, one subcommand per step.
# deployment/NFC-KEY-DIRECTORY-RUNBOOK.md says when to run each one; the checks are here, so each check stops the run.
# Run as root, from the reviewed checkout, one subcommand at a time:
#   sudo bash nfc-key-dir.sh baseline <BACKUP_DIR> <PREV_APP_DIGEST> <PREV_MIGRATE_DIGEST>
#   sudo bash nfc-key-dir.sh stage    <BACKUP_DIR> <HOST_KEY_DIR> <APP_GID> <NEW_APP_DIGEST> <NEW_MIGRATE_DIGEST> <NEW_RELEASE>
#   sudo bash nfc-key-dir.sh verify   <BACKUP_DIR> new|prev
#   sudo bash nfc-key-dir.sh undo     <BACKUP_DIR>
#   sudo bash nfc-key-dir.sh recover  <BACKUP_DIR>
# A subcommand prints its marker (BASELINE-OK, STAGE-OK, NEW-CHECK-OK, POST-CHECK-OK, UNDO-OK, RECOVER-OK) as its last
# line, and only when every check in it has passed. A failed check prints "NFC-KEY-DIR FAIL: <reason>" on stderr, exits 1
# and prints no marker. Nothing here runs until the owner's go and Courtney's release.
set -Eeuo pipefail
umask 077

# The NFC_KEY_DIR_TEST_* names are seams for tests/nfc/edge/nfc-key-dir.test.sh. They are honoured only in a non-root
# fixture run (NFC_KEY_DIR_FIXTURE=1); the defaults are the VPS paths. main() refuses any other run that sets one.
LIVE_DIR="${NFC_KEY_DIR_TEST_LIVE_DIR:-/etc/sophomores/production}"
LIVE_RUN="$LIVE_DIR/run.args"
LIVE_ENV="$LIVE_DIR/app.env"
STATE_FILE="${NFC_KEY_DIR_TEST_STATE_FILE:-/var/lib/sophomores-deploy/production/state.json}"
BACKUP_ROOT="${NFC_KEY_DIR_TEST_BACKUP_ROOT:-/var/lib/sophomores-ops}"
RELEASE_BIN="${NFC_KEY_DIR_TEST_RELEASE_BIN:-/usr/local/sbin/sophomores-deploy-release}"
RECOVER_BIN="${NFC_KEY_DIR_TEST_RECOVER_BIN:-/usr/local/sbin/sophomores-deploy-recover}"
APP_CONTAINER=sophomores-production-app
HEALTH_URL=https://sophomores.co/api/health

warn() { echo "NFC-KEY-DIR FAIL: $*" >&2; }
fail() { warn "$@"; exit 1; }
say() { echo "nfc-key-dir: $*"; }

# A release label is a 40-character commit SHA. read_release prints the label recorded in a file, validated.
valid_release() { [[ "$1" =~ ^[0-9a-f]{40}$ ]]; }
read_release() {
  local rel
  rel="$(cat "$1")" || return 1
  valid_release "$rel" || return 1
  printf '%s\n' "$rel"
}

# The release label (a 40-character commit SHA) of an image digest. Prints it, or fails.
image_release() {
  local rel
  rel="$(docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$1")" \
    || fail "could not read the release label of $1"
  [[ "$rel" =~ ^[0-9a-f]{40}$ ]] || fail "$1 carries no release label"
  printf '%s\n' "$rel"
}

# The release label of the running app container. Prints it, or fails.
serving_release() {
  local rel
  rel="$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$APP_CONTAINER")" \
    || fail "could not read the running release"
  printf '%s\n' "$rel"
}

# Pulls both images of a pair and prints the one release label they share. The release refuses a pair whose labels differ.
pair_release() {
  local app_rel mig_rel
  docker pull "$1" >/dev/null || fail "could not pull $1"
  docker pull "$2" >/dev/null || fail "could not pull $2"
  app_rel="$(image_release "$1")" || fail "the app image of the pair has no usable release label"
  mig_rel="$(image_release "$2")" || fail "the migrate image of the pair has no usable release label"
  [ "$app_rel" = "$mig_rel" ] || fail "the app and migrate images carry different release labels"
  printf '%s\n' "$app_rel"
}

# No unresolved deploy or recovery: the deploy's state file must be absent.
state_clear() {
  [ ! -e "$STATE_FILE" ] || fail "the deploy state file is present ($STATE_FILE): an earlier deploy or recovery is unresolved; stop and call Courtney"
}

# Prints "<added lines> <removed lines>" for a diff of two files. Exit 1 from diff means the files differ, which is expected.
diff_counts() {
  local out rc=0
  out="$(diff "$1" "$2")" || rc=$?
  [ "$rc" -le 1 ] || return 1
  printf '%s\n' "$out" | awk '/^>/{a++} /^</{r++} END{print a+0, r+0}'
}

# A backup folder is one this change created under the ops root, with the files baseline wrote.
check_backup() {
  local dir="$1" f
  case "$dir" in
    "$BACKUP_ROOT"/nfc-key-dir-*) ;;
    *) fail "the backup folder must be $BACKUP_ROOT/nfc-key-dir-<name>, not $dir" ;;
  esac
  case "$dir" in *..*|*/) fail "the backup folder path must be plain: $dir" ;; esac
  [ -d "$dir" ] || fail "backup folder $dir does not exist: run baseline first"
  for f in run.args app.env baseline.sha256 pair.txt prev-release.txt; do
    [ -f "$dir/$f" ] || fail "backup folder $dir has no $f: run baseline first"
  done
}

# Puts the saved run arguments and app environment back on the live files, and checks them. Returns 1 with a warning
# when it cannot; the caller decides what to report.
copy_back() {
  local dir="$1"
  (cd "$dir" && sha256sum -c baseline.sha256 >/dev/null) || { warn "the saved copies in $dir fail their checksums"; return 1; }
  cp -p "$dir/run.args" "$LIVE_RUN" || { warn "could not put the run arguments back"; return 1; }
  cp -p "$dir/app.env" "$LIVE_ENV" || { warn "could not put the app environment back"; return 1; }
  cmp -s "$dir/run.args" "$LIVE_RUN" || { warn "the live run arguments do not match the saved copy"; return 1; }
  cmp -s "$dir/app.env" "$LIVE_ENV" || { warn "the live app environment does not match the saved copy"; return 1; }
  say "copy-back: the live files match the baseline"
}

# A live write has started. Put the baseline back before the failure is reported, so nothing is left half-changed.
restore_then_fail() {
  if copy_back "$1"; then
    fail "$2; the live files were put back from the baseline, and nothing was released"
  fi
  fail "$2; putting the baseline back also failed: copy $1/run.args and $1/app.env onto $LIVE_DIR by hand, then call Courtney"
}

# The state is clear, the running release is the previous one recorded in the backup, and the site answers.
prev_serving() {
  local prev live
  state_clear
  prev="$(cat "$1/prev-release.txt")" || fail "could not read the previous release in $1"
  live="$(serving_release)" || fail "could not read the running release"
  [ "$live" = "$prev" ] || fail "the running release ($live) is not the previous release ($prev)"
  curl -fsS "$HEALTH_URL" >/dev/null || fail "the health check at $HEALTH_URL failed"
}

# The key mount is gone from the running container, and the previous release serves.
prev_checks() {
  local mounts rc=0
  mounts="$(docker inspect -f '{{range .Mounts}}{{.Destination}}{{"\n"}}{{end}}' "$APP_CONTAINER")" \
    || fail "could not read the container's mounts"
  # grep exits 0 when the mount is found, 1 when it is not, and anything else when the check itself failed.
  grep -qxF -- '/run/nfc-keys' <<<"$mounts" || rc=$?
  case "$rc" in
    0) fail "the key mount is still in the running container" ;;
    1) ;;
    *) fail "could not check the container's mounts" ;;
  esac
  prev_serving "$1"
}

# baseline: saves the live files and records the previous pair. Changes nothing live.
baseline() {
  local dir="$1" prev_app="$2" prev_mig="$3" prev_rel live
  case "$dir" in "$BACKUP_ROOT"/nfc-key-dir-*) ;; *) fail "the backup folder must be $BACKUP_ROOT/nfc-key-dir-<name>, not $dir" ;; esac
  case "$dir" in *..*|*/) fail "the backup folder path must be plain: $dir" ;; esac
  mkdir "$dir" || fail "could not create $dir as a new folder (it may already exist): choose a new name"
  cp -p "$LIVE_RUN" "$LIVE_ENV" "$dir/" || fail "could not copy the live files into $dir"
  cmp -s "$LIVE_RUN" "$dir/run.args" || fail "the copy of run.args does not match the live file"
  cmp -s "$LIVE_ENV" "$dir/app.env" || fail "the copy of app.env does not match the live file"
  (cd "$dir" && sha256sum run.args app.env > baseline.sha256) || fail "could not write the checksums"
  state_clear
  printf '%s\n%s\n' "$prev_app" "$prev_mig" > "$dir/pair.txt" || fail "could not record the previous pair"
  prev_rel="$(pair_release "$prev_app" "$prev_mig")" || fail "the previous pair cannot be used"
  live="$(serving_release)" || fail "could not read the running release"
  [ "$prev_rel" = "$live" ] || fail "the previous pair ($prev_rel) is not the release running now ($live)"
  printf '%s\n' "$prev_rel" > "$dir/prev-release.txt" || fail "could not record the previous release"
  say "baseline saved in $dir; running release $prev_rel"
  echo BASELINE-OK
}

# Before the first live write: the saved copies are the ones baseline made, the live files still match them, and the
# previous release is still the one running. Anything else means the live files are not what baseline recorded: stop.
baseline_intact() {
  local prev live
  (cd "$1" && sha256sum -c baseline.sha256 >/dev/null) \
    || fail "the saved copies in $1 fail their checksums; stage stops before any live write"
  cmp -s "$1/run.args" "$LIVE_RUN" || fail "the live run arguments changed since the baseline; stage stops before any live write"
  cmp -s "$1/app.env" "$LIVE_ENV" || fail "the live app environment changed since the baseline; stage stops before any live write"
  prev="$(read_release "$1/prev-release.txt")" || fail "could not read the previous release in $1"
  live="$(serving_release)" || fail "could not read the running release"
  valid_release "$live" || fail "the running release has no valid release label"
  [ "$live" = "$prev" ] || fail "the running release ($live) is not the previous release ($prev); stage stops before any live write"
}

# stage: builds and checks both new files, then writes them to the live files. The container keeps running until the release.
stage() {
  local dir="$1" host="$2" gid="$3" new_app="$4" new_mig="$5" new_rel="$6" pair_rel counts st
  check_backup "$dir"
  mkdir -p "$dir/new" || fail "could not make $dir/new"
  chmod 700 "$dir/new" || fail "could not set the mode of $dir/new"
  printf '%s\n' "$host" > "$dir/new/host-key-dir.txt" || fail "could not record the key folder"
  printf '%s\n' "$gid" > "$dir/new/app-gid.txt" || fail "could not record the app group"
  pair_rel="$(pair_release "$new_app" "$new_mig")" || fail "the new pair cannot be used"
  [ "$pair_rel" = "$new_rel" ] || fail "the new pair's release label ($pair_rel) is not the release named ($new_rel)"
  printf '%s\n' "$new_rel" > "$dir/new/release.txt" || fail "could not record the new release"

  cp -p "$dir/run.args" "$dir/new/run.args" || fail "could not copy run.args into $dir/new"
  printf '%s\n' "--mount=type=bind,src=$host,dst=/run/nfc-keys,readonly" >> "$dir/new/run.args" \
    || fail "could not add the mount line to the new run arguments"
  counts="$(diff_counts "$dir/run.args" "$dir/new/run.args")" || fail "could not compare run.args with the baseline"
  [ "$counts" = "1 0" ] || fail "the new run arguments change more than the one mount line (added, removed: $counts)"

  cp -p "$dir/app.env" "$dir/new/app.env" || fail "could not copy app.env into $dir/new"
  printf '%s\n' 'NFC_TAP_KEY_FILE=/run/nfc-keys/keys.json' >> "$dir/new/app.env" \
    || fail "could not add the key file line to the new app environment"
  counts="$(diff_counts "$dir/app.env" "$dir/new/app.env")" || fail "could not compare app.env with the baseline"
  [ "$counts" = "1 0" ] || fail "the new app environment changes more than the one key file line (added, removed: $counts)"

  # The key folder must exist before the release: the container will not start without its bind source.
  install -d -o root -g "$gid" -m 0750 "$host" || fail "could not create $host"
  st="$(stat -c '%u:%g %a' "$host")" || fail "could not read $host"
  [ "$st" = "0:$gid 750" ] || fail "$host is $st, expected 0:$gid 750"

  baseline_intact "$dir"
  state_clear
  cp -p "$dir/new/run.args" "$LIVE_RUN" || restore_then_fail "$dir" "could not write the new run arguments"
  cp -p "$dir/new/app.env" "$LIVE_ENV" || restore_then_fail "$dir" "could not write the new app environment"
  cmp -s "$dir/new/run.args" "$LIVE_RUN" || restore_then_fail "$dir" "the live run arguments do not match the staged file"
  cmp -s "$dir/new/app.env" "$LIVE_ENV" || restore_then_fail "$dir" "the live app environment does not match the staged file"
  say "staged: the running container is unchanged until the release"
  echo STAGE-OK
}

# verify new: after the release, the container has the read-only key mount and the new release serves.
# verify prev: after a rollback or recovery, the container has no key mount and the previous release serves.
verify() {
  local dir="$1" which="$2" rel host gid live rw out st
  check_backup "$dir"
  case "$which" in
    new)
      rel="$(cat "$dir/new/release.txt")" || fail "stage has not run for $dir"
      host="$(cat "$dir/new/host-key-dir.txt")" || fail "stage has not recorded the key folder for $dir"
      gid="$(cat "$dir/new/app-gid.txt")" || fail "stage has not recorded the app group for $dir"
      rw="$(docker inspect -f '{{range .Mounts}}{{.Destination}} rw={{.RW}} src={{.Source}}{{"\n"}}{{end}}' "$APP_CONTAINER")" \
        || fail "could not read the container's mounts"
      grep -qxF -- "/run/nfc-keys rw=false src=$host" <<<"$rw" || fail "the key mount is missing, writable or from another folder"
      out="$(docker exec "$APP_CONTAINER" sh -c 'test -d /run/nfc-keys && test -x /run/nfc-keys && test ! -e /run/nfc-keys/keys.json && echo CHECK-OK')" \
        || fail "the container cannot see an empty key folder"
      grep -qx CHECK-OK <<<"$out" || fail "the container's key folder check did not pass"
      st="$(stat -c '%u:%g %a' "$host")" || fail "could not read $host"
      [ "$st" = "0:$gid 750" ] || fail "$host is $st, expected 0:$gid 750"
      state_clear
      live="$(serving_release)" || fail "could not read the running release"
      [ "$live" = "$rel" ] || fail "the running release ($live) is not the release staged ($rel)"
      curl -fsS "$HEALTH_URL" >/dev/null || fail "the health check at $HEALTH_URL failed"
      echo NEW-CHECK-OK ;;
    prev)
      prev_checks "$dir"
      echo POST-CHECK-OK ;;
    *) fail "verify takes new or prev, not: $which" ;;
  esac
}

# undo: before any config is touched, the deploy state must be clear and every label read must be a valid release. Then one of
# two things holds: the previous release already runs (a confirmed rollback: restore the files, release nothing), or the
# staged new release runs (restore the files, then release the previous pair). Any other running release stops the undo with
# the config untouched. The key folder is removed only when it is empty.
undo() {
  local dir="$1" prev_app prev_mig prev new="" live action host contents
  check_backup "$dir"
  state_clear
  prev_app="$(sed -n 1p "$dir/pair.txt")" || fail "could not read the previous app digest"
  prev_mig="$(sed -n 2p "$dir/pair.txt")" || fail "could not read the previous migrate digest"
  prev="$(read_release "$dir/prev-release.txt")" || fail "the previous release in $dir is not a valid release label"
  if [ -f "$dir/new/release.txt" ]; then
    new="$(read_release "$dir/new/release.txt")" || fail "the staged release in $dir is not a valid release label"
  fi
  live="$(serving_release)" || fail "could not read the running release"
  valid_release "$live" || fail "the running release has no valid release label"
  if [ "$live" = "$prev" ]; then
    action=none
  elif [ -n "$new" ] && [ "$live" = "$new" ]; then
    action=release
  else
    fail "the running release ($live) is neither the previous release ($prev) nor the staged release ($new); the config is untouched; call Courtney"
  fi
  copy_back "$dir" || fail "the baseline could not be put back; nothing was released"
  if [ "$action" = release ]; then
    "$RELEASE_BIN" production "$prev_app" "$prev_mig" refs/heads/main \
      || fail "the release back to the previous pair did not pass: read its step output and call Courtney; do not run it again"
  else
    say "the container already runs the previous release: no release needed"
  fi
  prev_checks "$dir"
  if [ -f "$dir/new/host-key-dir.txt" ]; then
    host="$(cat "$dir/new/host-key-dir.txt")" || fail "could not read the recorded key folder"
    if [ -d "$host" ]; then
      contents="$(ls -A "$host")" || fail "could not list $host"
      [ -z "$contents" ] || fail "the rollback is done, but $host still has files: the folder is kept; stop and ask the owner"
      rmdir "$host" || fail "could not remove the empty folder $host"
    fi
  fi
  echo UNDO-OK
}

# recover: after an unconfirmed rollback. Runs the deploy recovery, confirms the previous release serves, then puts the saved
# files back and runs the post-restore checks.
recover() {
  local dir="$1"
  check_backup "$dir"
  "$RECOVER_BIN" production || fail "sophomores-deploy-recover did not pass: do not redeploy; read its output and call Courtney"
  prev_serving "$dir"
  copy_back "$dir" || fail "the baseline could not be put back after recovery; call Courtney"
  prev_checks "$dir"
  echo RECOVER-OK
}

# Test seams (any NFC_KEY_DIR_TEST_* name, even one set empty) are honoured only in an explicit non-root fixture run
# (NFC_KEY_DIR_FIXTURE=1). Any other run that sets one refuses here, before any operation.
seams_set() { [ -n "$(compgen -v NFC_KEY_DIR_TEST_ || true)" ]; }

main() {
  local sub="${1:-}"
  if seams_set; then
    [ "${NFC_KEY_DIR_FIXTURE:-}" = 1 ] || fail "refused: NFC_KEY_DIR_TEST_* test seams are set outside a fixture run (NFC_KEY_DIR_FIXTURE=1)"
    [ "$(id -u)" != 0 ] || fail "refused: test seams are for a non-root fixture run, and this is root"
  else
    [ "$(id -u)" = 0 ] || fail "run as root: sudo bash nfc-key-dir.sh <subcommand> ..."
  fi
  [ $# -eq 0 ] || shift
  case "$sub" in
    baseline) [ $# -eq 3 ] || fail "usage: baseline <BACKUP_DIR> <PREV_APP_DIGEST> <PREV_MIGRATE_DIGEST>"; baseline "$@" ;;
    stage) [ $# -eq 6 ] || fail "usage: stage <BACKUP_DIR> <HOST_KEY_DIR> <APP_GID> <NEW_APP_DIGEST> <NEW_MIGRATE_DIGEST> <NEW_RELEASE>"; stage "$@" ;;
    verify) [ $# -eq 2 ] || fail "usage: verify <BACKUP_DIR> new|prev"; verify "$@" ;;
    undo) [ $# -eq 1 ] || fail "usage: undo <BACKUP_DIR>"; undo "$@" ;;
    recover) [ $# -eq 1 ] || fail "usage: recover <BACKUP_DIR>"; recover "$@" ;;
    *) fail "the subcommand must be one of: baseline stage verify undo recover" ;;
  esac
}

if [ "${BASH_SOURCE[0]}" = "$0" ]; then
  main "$@"
fi
