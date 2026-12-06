#!/bin/bash
# deployment/ops/one-shot/nfc-key-dir.sh: every subcommand's failure paths, run through the executable entry point against
# stubs (no root, no VPS, no Docker). A failing path must exit non-zero, name its reason on stderr, and print no success
# marker. A passing path must end on its marker. The NFC_KEY_DIR_TEST_* seams are honoured only in this fixture run
# (NFC_KEY_DIR_FIXTURE=1, non-root), and the refusal cases check that every other run with a seam set is refused.
# Bash only, non-root. Run it as:  bash tests/nfc/edge/nfc-key-dir.test.sh
set -u
[ "$(/usr/bin/id -u)" != 0 ] || { echo "BAD  run this test as a non-root user"; exit 1; }
SCRIPT="$(cd "$(dirname "$0")/../../.." && pwd)/deployment/ops/one-shot/nfc-key-dir.sh"
T="$(mktemp -d)"; trap 'chmod -R u+w "$T" 2>/dev/null; rm -rf "$T"' EXIT
pass=0; fail=0
[ -s "$SCRIPT" ] || { echo "BAD  could not find $SCRIPT"; exit 1; }

REL_OLD=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
REL_NEW=bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
REL_BAD=cccccccccccccccccccccccccccccccccccccccc
PREV_APP='ghcr.io/xnxchoi/sophomores@sha256:prev-app'
PREV_MIG='ghcr.io/xnxchoi/sophomores-key-grant@sha256:prev-mig'
NEW_APP='ghcr.io/xnxchoi/sophomores@sha256:new-app'
NEW_MIG='ghcr.io/xnxchoi/sophomores-key-grant@sha256:new-mig'
MARKERS='^(BASELINE|STAGE|NEW-CHECK|POST-CHECK|UNDO|RECOVER)-OK$'

mkdir -p "$T/bin" "$T/ops"
cat > "$T/bin/docker" <<'EOF'
#!/bin/bash
# Stub docker: pulls, labels, mounts and the in-container check follow the STUB_* variables and $LIVE_REL_FILE.
case "$1" in
  pull) [ "${STUB_PULL_FAIL:-0}" = 1 ] && exit 1; exit 0 ;;
  image)
    case "$*" in *key-grant*) echo "${STUB_MIG_REL:-$STUB_REL}" ;; *) echo "${STUB_APP_REL:-$STUB_REL}" ;; esac ;;
  inspect)
    case "$*" in
      *'.RW'*) printf '%b' "${STUB_MOUNTS:-}" ;;
      *Mounts*) printf '%b' "${STUB_MOUNTS:-}" | sed 's/ rw=.*//' ;;
      *) cat "$LIVE_REL_FILE" ;;
    esac ;;
  exec) [ "${STUB_EXEC_FAIL:-0}" = 1 ] && exit 1; echo CHECK-OK ;;
  *) exit 1 ;;
esac
EOF
cat > "$T/bin/curl" <<'EOF'
#!/bin/bash
[ "${STUB_CURL_FAIL:-0}" = 1 ] && exit 1
exit 0
EOF
cat > "$T/bin/release" <<'EOF'
#!/bin/bash
# Stub release: records its arguments. On success the running release becomes STUB_RELEASE_TO.
echo "$*" >> "$RELEASE_LOG"
[ "${STUB_RELEASE_RC:-0}" = 0 ] || exit 1
echo "${STUB_RELEASE_TO:-$STUB_REL}" > "$LIVE_REL_FILE"
EOF
cat > "$T/bin/recover" <<'EOF'
#!/bin/bash
# Stub recover: on success the running release becomes STUB_RECOVER_TO and the deploy state file is cleared.
[ "${STUB_RECOVER_RC:-0}" = 0 ] || exit 1
echo "${STUB_RECOVER_TO:-$STUB_REL}" > "$LIVE_REL_FILE"
rm -f "$NFC_KEY_DIR_TEST_STATE_FILE"
EOF
cat > "$T/bin/install" <<'EOF'
#!/bin/bash
# Stub install: only the key-folder form the script uses (install -d ... <dir>). Creates the folder; ownership is not changed.
mkdir -p "${@: -1}"
EOF
cat > "$T/bin/stat" <<'EOF'
#!/bin/bash
# Stub stat: only the owner, group and mode form the script uses on the key folder.
echo "${STUB_STAT:-0:1000 750}"
EOF
cat > "$T/bin/id" <<'EOF'
#!/bin/bash
# Stub id: "id -u" reports STUB_UID when set, to simulate root. Anything else goes to the real id.
if [ "${1:-}" = -u ]; then echo "${STUB_UID:-$(/usr/bin/id -u)}"; else /usr/bin/id "$@"; fi
EOF
chmod +x "$T/bin/"*

export PATH="$T/bin:$PATH" LIVE_REL_FILE="$T/live-rel" RELEASE_LOG="$T/release.log" NFC_KEY_DIR_FIXTURE=1
export NFC_KEY_DIR_TEST_LIVE_DIR="$T/live" NFC_KEY_DIR_TEST_STATE_FILE="$T/state.json"
export NFC_KEY_DIR_TEST_BACKUP_ROOT="$T/ops" NFC_KEY_DIR_TEST_RELEASE_BIN="$T/bin/release" NFC_KEY_DIR_TEST_RECOVER_BIN="$T/bin/recover"

# The stub defaults. reset_stubs puts them back after every case.
reset_stubs() {
  unset STUB_PULL_FAIL STUB_APP_REL STUB_MIG_REL STUB_MOUNTS STUB_CURL_FAIL STUB_EXEC_FAIL STUB_RELEASE_RC STUB_RECOVER_RC STUB_STAT STUB_UID
  export STUB_REL=$REL_OLD STUB_RELEASE_TO=$REL_OLD STUB_RECOVER_TO=$REL_OLD
}
reset_stubs

# check <name> <ok:MARKER | fail:REASON> <subcommand and arguments...>: runs the entry point as a child process.
check() {
  local name="$1" want="$2" out rc=0 reason marker
  shift 2
  out="$(bash "$SCRIPT" "$@" 2>&1)" || rc=$?
  case "$want" in
    ok:*)
      marker="${want#ok:}"
      if [ "$rc" = 0 ] && [ "$(tail -n 1 <<<"$out")" = "$marker" ]; then
        pass=$((pass+1)); echo "ok   $name"
      else
        fail=$((fail+1)); echo "BAD  $name: rc $rc: $out"
      fi ;;
    fail:*)
      reason="${want#fail:}"
      if [ "$rc" != 0 ] && [[ "$out" == *"NFC-KEY-DIR FAIL"*"$reason"* ]] && ! grep -qE "$MARKERS" <<<"$out"; then
        pass=$((pass+1)); echo "ok   $name"
      else
        fail=$((fail+1)); echo "BAD  $name: rc $rc: $out"
      fi ;;
  esac
  reset_stubs
}

# refuse <name> <reason> <env assignments...> -- <subcommand and arguments...>: the entry point refuses before any operation.
refuse() {
  local name="$1" reason="$2" out rc=0 envargs=()
  shift 2
  while [ "$1" != -- ]; do envargs+=("$1"); shift; done
  shift
  out="$(env "${envargs[@]}" bash "$SCRIPT" "$@" 2>&1)" || rc=$?
  if [ "$rc" != 0 ] && [[ "$out" == *"NFC-KEY-DIR FAIL"*"$reason"* ]] && ! grep -qE "$MARKERS" <<<"$out"; then
    pass=$((pass+1)); echo "ok   $name"
  else
    fail=$((fail+1)); echo "BAD  $name: rc $rc: $out"
  fi
  reset_stubs
}

ok_if() { # ok_if <name> <command...>: a plain condition the scenario must meet
  local name="$1"; shift
  if "$@"; then pass=$((pass+1)); echo "ok   $name"; else fail=$((fail+1)); echo "BAD  $name"; fi
}

# The live files as they were before the change, with no unresolved state and the old release running.
new_live() {
  chmod -R u+w "$T" 2>/dev/null
  rm -rf "$T/live" "$T/keys" "$T/state.json" "$T/elsewhere"
  rm -rf "$T/ops"; mkdir -p "$T/live" "$T/ops"
  printf '%s\n' '--name sophomores-production-app' '--env-file /etc/sophomores/production/app.env' > "$T/live/run.args"
  printf '%s\n' 'NFC_TAP_ENABLED=0' > "$T/live/app.env"
  echo "$REL_OLD" > "$LIVE_REL_FILE"
  : > "$RELEASE_LOG"
}

baseline_ok() { # $1 name of the backup folder
  new_live
  check "baseline saves the live files ($1)" "ok:BASELINE-OK" baseline "$T/ops/nfc-key-dir-$1" "$PREV_APP" "$PREV_MIG"
}

stage_ok() { # $1 name of the backup folder: a baseline, then the stage for the new pair
  baseline_ok "$1"
  export STUB_REL=$REL_NEW
  check "stage writes the staged files ($1)" "ok:STAGE-OK" stage "$T/ops/nfc-key-dir-$1" "$T/keys" 1000 "$NEW_APP" "$NEW_MIG" "$REL_NEW"
}

same_as_baseline() { # $1 backup folder: the live files are the saved copies
  cmp -s "$T/live/run.args" "$1/run.args" && cmp -s "$T/live/app.env" "$1/app.env"
}

# --- the entry point refuses every test seam outside a non-root fixture run, before any operation ---
new_live
refuse "seams set without the fixture flag are refused" "test seams are set outside a fixture run" \
  -u NFC_KEY_DIR_FIXTURE -- baseline "$T/ops/nfc-key-dir-refused" "$PREV_APP" "$PREV_MIG"
ok_if "a refused run created no backup folder" test ! -e "$T/ops/nfc-key-dir-refused"
refuse "the fixture flag set to 0 is refused" "test seams are set outside a fixture run" \
  NFC_KEY_DIR_FIXTURE=0 -- baseline "$T/ops/nfc-key-dir-refused" "$PREV_APP" "$PREV_MIG"
refuse "an empty seam, set but blank, is refused" "test seams are set outside a fixture run" \
  -u NFC_KEY_DIR_FIXTURE NFC_KEY_DIR_TEST_PROBE= -- baseline "$T/ops/nfc-key-dir-refused" "$PREV_APP" "$PREV_MIG"
refuse "a root run with the fixture flag is refused" "test seams are for a non-root fixture run" \
  STUB_UID=0 -- baseline "$T/ops/nfc-key-dir-refused" "$PREV_APP" "$PREV_MIG"
ok_if "no refused run created a backup folder" test ! -e "$T/ops/nfc-key-dir-refused"

# --- baseline ---
new_live; mkdir -p "$T/ops/nfc-key-dir-taken"
check "baseline refuses a folder that already exists" "fail:could not create" baseline "$T/ops/nfc-key-dir-taken" "$PREV_APP" "$PREV_MIG"
check "baseline refuses a folder outside the ops root" "fail:must be" baseline "$T/elsewhere/nfc-key-dir-x" "$PREV_APP" "$PREV_MIG"
new_live; export STUB_PULL_FAIL=1
check "baseline stops when the previous images cannot be pulled" "fail:could not pull" baseline "$T/ops/nfc-key-dir-pull" "$PREV_APP" "$PREV_MIG"
new_live; export STUB_MIG_REL=$REL_BAD
check "baseline refuses a previous pair whose labels differ" "fail:different release labels" baseline "$T/ops/nfc-key-dir-labels" "$PREV_APP" "$PREV_MIG"
new_live; echo "$REL_BAD" > "$LIVE_REL_FILE"
check "baseline refuses a previous pair that is not the release running" "fail:is not the release running now" baseline "$T/ops/nfc-key-dir-running" "$PREV_APP" "$PREV_MIG"
new_live; touch "$T/state.json"
check "baseline refuses while the deploy state file is present" "fail:state file is present" baseline "$T/ops/nfc-key-dir-state" "$PREV_APP" "$PREV_MIG"
baseline_ok ok-baseline
ok_if "baseline wrote the previous release and the checksums" test -s "$T/ops/nfc-key-dir-ok-baseline/prev-release.txt" -a -s "$T/ops/nfc-key-dir-ok-baseline/baseline.sha256"

# --- stage ---
baseline_ok s-pull; export STUB_PULL_FAIL=1; export STUB_REL=$REL_NEW
check "stage stops when the new images cannot be pulled" "fail:could not pull" stage "$T/ops/nfc-key-dir-s-pull" "$T/keys" 1000 "$NEW_APP" "$NEW_MIG" "$REL_NEW"
ok_if "a stage that stopped before the live write leaves the live files unchanged" same_as_baseline "$T/ops/nfc-key-dir-s-pull"
baseline_ok s-named; export STUB_REL=$REL_NEW
check "stage refuses a new pair whose label is not the release named" "fail:is not the release named" stage "$T/ops/nfc-key-dir-s-named" "$T/keys" 1000 "$NEW_APP" "$NEW_MIG" "$REL_BAD"
baseline_ok s-stat; export STUB_REL=$REL_NEW STUB_STAT="0:0 755"
check "stage refuses a key folder with the wrong owner or mode" "fail:expected 0:1000 750" stage "$T/ops/nfc-key-dir-s-stat" "$T/keys" 1000 "$NEW_APP" "$NEW_MIG" "$REL_NEW"
ok_if "a stage that stopped before the live write leaves the live files unchanged" same_as_baseline "$T/ops/nfc-key-dir-s-stat"
new_live; printf '%s' '--name sophomores-production-app' > "$T/live/run.args"
check "baseline of a run.args with no final newline" "ok:BASELINE-OK" baseline "$T/ops/nfc-key-dir-s-nonl" "$PREV_APP" "$PREV_MIG"
export STUB_REL=$REL_NEW
check "stage refuses run arguments that would change beyond the mount line" "fail:more than the one mount line" stage "$T/ops/nfc-key-dir-s-nonl" "$T/keys" 1000 "$NEW_APP" "$NEW_MIG" "$REL_NEW"
baseline_ok s-state; touch "$T/state.json"; export STUB_REL=$REL_NEW
check "stage refuses while the deploy state file is present" "fail:state file is present" stage "$T/ops/nfc-key-dir-s-state" "$T/keys" 1000 "$NEW_APP" "$NEW_MIG" "$REL_NEW"
ok_if "a stage that stopped before the live write leaves the live files unchanged" same_as_baseline "$T/ops/nfc-key-dir-s-state"
baseline_ok s-drift; echo "drift" >> "$T/live/run.args"; export STUB_REL=$REL_NEW
check "stage refuses when the live run arguments changed after the baseline" "fail:changed since the baseline" stage "$T/ops/nfc-key-dir-s-drift" "$T/keys" 1000 "$NEW_APP" "$NEW_MIG" "$REL_NEW"
ok_if "the drifted live file was left as it was" grep -qx drift "$T/live/run.args"
baseline_ok s-running; echo "$REL_NEW" > "$LIVE_REL_FILE"; export STUB_REL=$REL_NEW
check "stage refuses when the running release is not the baseline's" "fail:is not the previous release" stage "$T/ops/nfc-key-dir-s-running" "$T/keys" 1000 "$NEW_APP" "$NEW_MIG" "$REL_NEW"
ok_if "no key mount was written to the live run arguments" test "$(grep -c 'dst=/run/nfc-keys' "$T/live/run.args" || true)" = 0
baseline_ok s-sums; echo "tampered" >> "$T/ops/nfc-key-dir-s-sums/run.args"; export STUB_REL=$REL_NEW
check "stage refuses a backup whose checksums no longer match" "fail:fail their checksums" stage "$T/ops/nfc-key-dir-s-sums" "$T/keys" 1000 "$NEW_APP" "$NEW_MIG" "$REL_NEW"
baseline_ok s-dir; chmod 400 "$T/live/run.args"; export STUB_REL=$REL_NEW
check "stage puts the baseline back when a live write fails" "fail:putting the baseline back also failed" stage "$T/ops/nfc-key-dir-s-dir" "$T/keys" 1000 "$NEW_APP" "$NEW_MIG" "$REL_NEW"
chmod u+w "$T/live/run.args"
stage_ok s1
ok_if "stage added the read-only key mount to the live run arguments" grep -q "^--mount=type=bind,src=$T/keys,dst=/run/nfc-keys,readonly\$" "$T/live/run.args"
ok_if "stage added the key file line to the live app environment" grep -qx 'NFC_TAP_KEY_FILE=/run/nfc-keys/keys.json' "$T/live/app.env"

# --- verify new (after the release) ---
echo "$REL_NEW" > "$LIVE_REL_FILE"
export STUB_MOUNTS="/run/nfc-keys rw=false src=$T/keys\n/data rw=true src=/var/lib/data"
check "verify new passes on the staged release" "ok:NEW-CHECK-OK" verify "$T/ops/nfc-key-dir-s1" new
export STUB_MOUNTS="/run/nfc-keys rw=true src=$T/keys"
check "verify new refuses a writable key mount" "fail:missing, writable or from another folder" verify "$T/ops/nfc-key-dir-s1" new
export STUB_MOUNTS="/run/nfc-keys rw=false src=/somewhere/else"
check "verify new refuses a key mount from another folder" "fail:missing, writable or from another folder" verify "$T/ops/nfc-key-dir-s1" new
export STUB_MOUNTS="/run/nfc-keys rw=false src=${T//./X}/keys"
check "verify new compares the mount source literally, not as a pattern" "fail:missing, writable or from another folder" verify "$T/ops/nfc-key-dir-s1" new
export STUB_MOUNTS="/run/nfc-keys rw=false src=$T/keys"; export STUB_EXEC_FAIL=1
check "verify new refuses when the container cannot see the key folder" "fail:cannot see an empty key folder" verify "$T/ops/nfc-key-dir-s1" new
export STUB_MOUNTS="/run/nfc-keys rw=false src=$T/keys"; export STUB_CURL_FAIL=1
check "verify new refuses when the health check fails" "fail:health check" verify "$T/ops/nfc-key-dir-s1" new
export STUB_MOUNTS="/run/nfc-keys rw=false src=$T/keys"
echo "$REL_OLD" > "$LIVE_REL_FILE"
check "verify new refuses when the old release is still running" "fail:is not the release staged" verify "$T/ops/nfc-key-dir-s1" new
echo "$REL_NEW" > "$LIVE_REL_FILE"; touch "$T/state.json"; export STUB_MOUNTS="/run/nfc-keys rw=false src=$T/keys"
check "verify new refuses while the deploy state file is present" "fail:state file is present" verify "$T/ops/nfc-key-dir-s1" new
rm -f "$T/state.json"

# --- verify prev (after a rollback or recovery) ---
echo "$REL_OLD" > "$LIVE_REL_FILE"; export STUB_MOUNTS="/data rw=true src=/var/lib/data"
check "verify prev passes on the previous release with no key mount" "ok:POST-CHECK-OK" verify "$T/ops/nfc-key-dir-s1" prev
export STUB_MOUNTS="/run/nfc-keys rw=false src=$T/keys"
check "verify prev refuses while the key mount is still present" "fail:still in the running container" verify "$T/ops/nfc-key-dir-s1" prev
export STUB_MOUNTS="/data rw=true src=/var/lib/data"; echo "$REL_NEW" > "$LIVE_REL_FILE"
check "verify prev refuses when the new release still runs" "fail:is not the previous release" verify "$T/ops/nfc-key-dir-s1" prev

# --- undo ---
stage_ok u-ok; echo "$REL_NEW" > "$LIVE_REL_FILE"; export STUB_RELEASE_TO=$REL_OLD
check "undo releases the previous pair, restores the files and removes the empty key folder" "ok:UNDO-OK" undo "$T/ops/nfc-key-dir-u-ok"
ok_if "undo released exactly the previous pair" grep -qx "production $PREV_APP $PREV_MIG refs/heads/main" "$RELEASE_LOG"
ok_if "undo left the live files as the baseline" same_as_baseline "$T/ops/nfc-key-dir-u-ok"
ok_if "undo removed the empty key folder" test ! -e "$T/keys"
stage_ok u-already; echo "$REL_OLD" > "$LIVE_REL_FILE"
check "undo after a confirmed rollback releases nothing" "ok:UNDO-OK" undo "$T/ops/nfc-key-dir-u-already"
ok_if "undo after a confirmed rollback ran no release" test ! -s "$RELEASE_LOG"
stage_ok u-state; touch "$T/state.json"; echo "$REL_NEW" > "$LIVE_REL_FILE"
check "undo refuses while the deploy state file is present, before touching config" "fail:state file is present" undo "$T/ops/nfc-key-dir-u-state"
ok_if "the staged config was left in place" grep -q 'dst=/run/nfc-keys' "$T/live/run.args"
rm -f "$T/state.json"
stage_ok u-other; echo "$REL_BAD" > "$LIVE_REL_FILE"
check "undo refuses an unrelated running release, with config untouched" "fail:neither the previous release" undo "$T/ops/nfc-key-dir-u-other"
ok_if "the staged config was left in place" grep -q 'dst=/run/nfc-keys' "$T/live/run.args"
ok_if "no release was run" test ! -s "$RELEASE_LOG"
stage_ok u-badlabel; echo "not-a-label" > "$T/ops/nfc-key-dir-u-badlabel/prev-release.txt"; echo "$REL_OLD" > "$LIVE_REL_FILE"
check "undo refuses a recorded previous release that is not a valid label" "fail:not a valid release label" undo "$T/ops/nfc-key-dir-u-badlabel"
stage_ok u-release; echo "$REL_NEW" > "$LIVE_REL_FILE"; export STUB_RELEASE_RC=1
check "undo stops when the release back does not pass" "fail:did not pass" undo "$T/ops/nfc-key-dir-u-release"
stage_ok u-keys; echo "$REL_OLD" > "$LIVE_REL_FILE"; touch "$T/keys/keys.json"
check "undo keeps a key folder that still has files" "fail:still has files" undo "$T/ops/nfc-key-dir-u-keys"
stage_ok u-tamper; echo "tampered" >> "$T/ops/nfc-key-dir-u-tamper/run.args"; echo "$REL_OLD" > "$LIVE_REL_FILE"
check "undo refuses a backup whose checksums no longer match" "fail:could not be put back" undo "$T/ops/nfc-key-dir-u-tamper"
stage_ok u-curl; echo "$REL_OLD" > "$LIVE_REL_FILE"; export STUB_CURL_FAIL=1
check "undo stops when the health check fails" "fail:health check" undo "$T/ops/nfc-key-dir-u-curl"
stage_ok u-mount; echo "$REL_OLD" > "$LIVE_REL_FILE"; export STUB_MOUNTS="/run/nfc-keys rw=false src=$T/keys"
check "undo stops when the key mount is still in the container" "fail:still in the running container" undo "$T/ops/nfc-key-dir-u-mount"

# --- recover ---
baseline_ok r-ok; echo "$REL_NEW" > "$LIVE_REL_FILE"; touch "$T/state.json"; export STUB_RECOVER_TO=$REL_OLD
check "recover confirms the previous release and restores the files" "ok:RECOVER-OK" recover "$T/ops/nfc-key-dir-r-ok"
ok_if "recover left the live files as the baseline" same_as_baseline "$T/ops/nfc-key-dir-r-ok"
baseline_ok r-fail; export STUB_RECOVER_RC=1
check "recover stops when the deploy recovery does not pass" "fail:did not pass" recover "$T/ops/nfc-key-dir-r-fail"
baseline_ok r-release; export STUB_RECOVER_TO=$REL_NEW
check "recover stops when the new release still serves after recovery" "fail:is not the previous release" recover "$T/ops/nfc-key-dir-r-release"
ok_if "a recover that stopped left the live files unchanged" same_as_baseline "$T/ops/nfc-key-dir-r-release"

echo "pass $pass"; echo "fail $fail"
[ "$fail" = 0 ]
