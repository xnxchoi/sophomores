# NFC key directory: production runbook (item a)

Status: written, not run. Nothing here runs until the owner's go and Courtney's release. The owner runs every VPS step.

## What this does

- Creates the root-owned key directory that the app reads through (no container change).
- Adds one read-only mount line to the production run arguments, and `NFC_TAP_KEY_FILE` to the app environment.
- Puts both in production through the next real release, `sophomores-deploy-release` (VPS-OPS.md, "Deploy: migrate, then swap").
  A swap to the same image is refused, so no same-image recreate is used.
- Does not import keys, does not set `NFC_TAP_ENABLED`, and does not copy any secret value.

## One change window

Steps 1 to 6 and the undo are one coordinated production change window.

- **No other deploy, swap or recovery may run during the window.** The release takes the target lock, but the config
  copies (steps 3 and 4, and the restores) are not under that lock.
- Courtney names the release digests, and the previous known-good pair, before the window opens.

## Where things live (verified on main)

| What | Where | Read by |
| --- | --- | --- |
| Target config | `/etc/sophomores/production/deploy.conf` | `deploy-swap.sh` |
| Run arguments | `/etc/sophomores/production/run.args` (`RUN_ARGS_FILE`) | `deploy-swap.sh`: each line that is not blank or a `#` comment is one docker-run argument |
| App environment | `/etc/sophomores/production/app.env` (`ENV_FILE`) | the app container, read when the container is created. Holds `NFC_TAP_ENABLED`, `NFC_TAP_FINGERPRINT_SECRET`, `NFC_TAP_KEY_FILE` |
| Registry environment | the owner's `registry.env` for the ops container, owner `1000:1000`, mode `0400` | the registry process only. Never `app.env` |

## Preconditions

- The production deploy of main with the NFC scripts is live, and Courtney has confirmed it.
- The owner's go for this window. `NFC_TAP_ENABLED` stays `0`.
- No state file is unresolved (checked in step 1).

## Values to fill in (none are in the repository)

| Placeholder | Source |
| --- | --- |
| `<APP_GID>` | `docker exec sophomores-production-app id -g` (numeric; expected `1000`) |
| `<HOST_KEY_DIR>` | the host directory for keys, chosen by the owner. Not shared, not world-readable |
| `<NEW_APP_DIGEST>`, `<NEW_MIGRATE_DIGEST>` | the release's images, named by Courtney. Form: `ghcr.io/xnxchoi/sophomores@sha256:<64 hex>` and `ghcr.io/xnxchoi/sophomores-key-grant@sha256:<64 hex>` |
| `<PREV_APP_DIGEST>`, `<PREV_MIGRATE_DIGEST>` | the previous known-good pair, named by Courtney from the previous release's record. Written to the baseline in step 1 |
| `<NEW_RELEASE>` | the release label (commit SHA) of the new pair |

Each block below is a subshell with `set -eo pipefail`. A failed command stops the block, and the block prints its own
`...-OK` marker only when every check in it has passed. Paste blocks one at a time. Continue only after the marker
you expect.

## Steps

1. **Baseline, before any change.** Save the live files, check the copies against the originals, check that the state
   file is clear, and record the known-good pair. Every check must pass.

   ```sh
   # In the caller's shell, not in a subshell: every later block reads BACKUP_DIR from here.
   umask 077
   BACKUP_DIR=/var/lib/sophomores-ops/nfc-key-dir-$(date -u +%Y%m%dT%H%M%SZ)
   # mkdir without -p: it fails if the folder already exists, so nothing is ever copied into an existing backup.
   mkdir "$BACKUP_DIR" && (
     set -eo pipefail
     case "${BACKUP_DIR:-}" in /var/lib/sophomores-ops/nfc-key-dir-*) ;; *) echo "BACKUP_DIR is not a backup folder: STOP"; exit 1 ;; esac
     test -d "$BACKUP_DIR"
     cp -p /etc/sophomores/production/run.args /etc/sophomores/production/app.env "$BACKUP_DIR"/
     cmp /etc/sophomores/production/run.args "$BACKUP_DIR"/run.args
     cmp /etc/sophomores/production/app.env "$BACKUP_DIR"/app.env
     (cd "$BACKUP_DIR" && sha256sum run.args app.env > baseline.sha256)
     test ! -e /var/lib/sophomores-deploy/production/state.json
     printf '%s\n%s\n' '<PREV_APP_DIGEST>' '<PREV_MIGRATE_DIGEST>' > "$BACKUP_DIR"/pair.txt
     docker pull '<PREV_APP_DIGEST>' >/dev/null
     docker pull '<PREV_MIGRATE_DIGEST>' >/dev/null
     APP_REL="$(docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' '<PREV_APP_DIGEST>')"
     MIG_REL="$(docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' '<PREV_MIGRATE_DIGEST>')"
     LIVE_REL="$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' sophomores-production-app)"
     [[ "$APP_REL" =~ ^[0-9a-f]{40}$ ]]
     [ "$APP_REL" = "$MIG_REL" ]
     [ "$APP_REL" = "$LIVE_REL" ]
     printf '%s\n' "$APP_REL" > "$BACKUP_DIR"/prev-release.txt
     echo "BASELINE-OK $BACKUP_DIR"
   ) || echo "BACKUP-STOP: $BACKUP_DIR was not created as a new folder, or a copy failed. Nothing further is run; pick a new folder and start again."
   ```

   The two labels must be equal, which is the "same release" check in `deploy-release.sh`. The cosign provenance of
   each digest runs inside `sophomores-deploy-release`, and this runbook cannot run it. Courtney confirms the pair
   passes it in the release plan before the window opens.

2. **Create the directory.** No container is affected. It must exist before the release, because the container will not
   start if the bind source is missing.

   ```sh
   install -d -o root -g <APP_GID> -m 0750 <HOST_KEY_DIR>
   stat -c '%u:%g %a' <HOST_KEY_DIR>        # expect: 0:<APP_GID> 750
   ```

3. **Stage and install the new run arguments.** The staged file is checked before it replaces the live one.

   ```sh
   (
     set -eo pipefail
     case "${BACKUP_DIR:-}" in /var/lib/sophomores-ops/nfc-key-dir-*) ;; *) echo "BACKUP_DIR is not a backup folder: STOP"; exit 1 ;; esac
     test -d "$BACKUP_DIR"
     test -f "$BACKUP_DIR"/pair.txt
     test -f "$BACKUP_DIR"/prev-release.txt
     test -f "$BACKUP_DIR"/baseline.sha256
     test -f "$BACKUP_DIR"/run.args
     test -f "$BACKUP_DIR"/app.env
     mkdir -m 700 "$BACKUP_DIR/new"; cp -p "$BACKUP_DIR"/run.args "$BACKUP_DIR"/new/run.args
     printf '%s\n' '--mount=type=bind,src=<HOST_KEY_DIR>,dst=/run/nfc-keys,readonly' >> "$BACKUP_DIR"/new/run.args
     test "$(diff "$BACKUP_DIR"/run.args "$BACKUP_DIR"/new/run.args | grep -c '^>')" = 1
     test "$(diff "$BACKUP_DIR"/run.args "$BACKUP_DIR"/new/run.args | grep -c '^<')" = 0
     cp -p "$BACKUP_DIR"/new/run.args /etc/sophomores/production/run.args
     echo RUN-ARGS-STAGED
   )
   ```

4. **Stage and install the new app environment.**

   ```sh
   (
     set -eo pipefail
     case "${BACKUP_DIR:-}" in /var/lib/sophomores-ops/nfc-key-dir-*) ;; *) echo "BACKUP_DIR is not a backup folder: STOP"; exit 1 ;; esac
     test -d "$BACKUP_DIR"
     test -f "$BACKUP_DIR"/pair.txt
     test -f "$BACKUP_DIR"/prev-release.txt
     test -f "$BACKUP_DIR"/baseline.sha256
     test -f "$BACKUP_DIR"/run.args
     test -f "$BACKUP_DIR"/app.env
     cp -p "$BACKUP_DIR"/app.env "$BACKUP_DIR"/new/app.env
     printf '%s\n' 'NFC_TAP_KEY_FILE=/run/nfc-keys/keys.json' >> "$BACKUP_DIR"/new/app.env
     test "$(diff "$BACKUP_DIR"/app.env "$BACKUP_DIR"/new/app.env | grep -c '^>')" = 1
     test "$(diff "$BACKUP_DIR"/app.env "$BACKUP_DIR"/new/app.env | grep -c '^<')" = 0
     cp -p "$BACKUP_DIR"/new/app.env /etc/sophomores/production/app.env
     echo APP-ENV-STAGED
   )
   ```

5. **Release.** Courtney runs the documented release with the new pair. It migrates, then swaps, and the swap reads both
   files that steps 3 and 4 changed. Read its output: step names and PASS or FAIL.

   ```sh
   sudo /usr/local/sbin/sophomores-deploy-release production <NEW_APP_DIGEST> <NEW_MIGRATE_DIGEST> refs/heads/main
   ```

   - **PASS:** go to step 6.
   - **FAIL, "rolled back; the previous container serves again":** the swap confirmed the previous container. Go to
     "Confirmed rollback" below.
   - **FAIL, "rolled back, but the previous container is not confirmed serving":** go to "Unconfirmed rollback" below.
   - **FAIL, any other message:** stop. Do not run the release again. Ask Courtney.

6. **Check the new release.** The block stops at the first failing check, and prints `NEW-CHECK-OK` only if all pass.

   ```sh
   (
     set -eo pipefail
     m="$(docker inspect -f '{{range .Mounts}}{{.Destination}} rw={{.RW}}{{"\n"}}{{end}}' sophomores-production-app)"
     printf '%s\n' "$m" | grep -qx '/run/nfc-keys rw=false'
     docker exec sophomores-production-app sh -c 'test -d /run/nfc-keys && test -x /run/nfc-keys && test ! -e /run/nfc-keys/keys.json && echo CHECK-OK' | grep -qx CHECK-OK
     stat -c '%u:%g %a' <HOST_KEY_DIR> | grep -qx '0:<APP_GID> 750'
     test ! -e /var/lib/sophomores-deploy/production/state.json
     r="$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' sophomores-production-app)"
     [ "$r" = '<NEW_RELEASE>' ]
     curl -fsS https://sophomores.co/api/health >/dev/null
     echo NEW-CHECK-OK
   )
   ```

   Then close the window and tell Courtney.

## Confirmed rollback

The swap confirmed the previous container, which was started with the old run arguments. Only the old config must go back on disk.

1. **Copy the baseline back.** It verifies the saved files before it replaces anything. It does not check the running container.

   ```sh
   (
     set -eo pipefail
     case "${BACKUP_DIR:-}" in /var/lib/sophomores-ops/nfc-key-dir-*) ;; *) echo "BACKUP_DIR is not a backup folder: STOP"; exit 1 ;; esac
     test -d "$BACKUP_DIR"
     test -f "$BACKUP_DIR"/pair.txt
     test -f "$BACKUP_DIR"/prev-release.txt
     test -f "$BACKUP_DIR"/baseline.sha256
     test -f "$BACKUP_DIR"/run.args
     test -f "$BACKUP_DIR"/app.env
     cd "$BACKUP_DIR"
     sha256sum -c baseline.sha256
     cp -p "$BACKUP_DIR"/run.args /etc/sophomores/production/run.args
     cp -p "$BACKUP_DIR"/app.env /etc/sophomores/production/app.env
     cmp /etc/sophomores/production/run.args "$BACKUP_DIR"/run.args
     cmp /etc/sophomores/production/app.env "$BACKUP_DIR"/app.env
     echo COPY-OK
   )
   ```

2. **Post-restore check.** The serving container must be the previous release, with no key mount.

   ```sh
   (
     set -eo pipefail
     case "${BACKUP_DIR:-}" in /var/lib/sophomores-ops/nfc-key-dir-*) ;; *) echo "BACKUP_DIR is not a backup folder: STOP"; exit 1 ;; esac
     test -d "$BACKUP_DIR"
     test -f "$BACKUP_DIR"/pair.txt
     test -f "$BACKUP_DIR"/prev-release.txt
     test -f "$BACKUP_DIR"/baseline.sha256
     test -f "$BACKUP_DIR"/run.args
     test -f "$BACKUP_DIR"/app.env
     m="$(docker inspect -f '{{range .Mounts}}{{.Destination}}{{"\n"}}{{end}}' sophomores-production-app)"
     if printf '%s\n' "$m" | grep -qx '/run/nfc-keys'; then echo "MOUNT-PRESENT: stop"; exit 1; fi
     r="$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' sophomores-production-app)"
     [ "$r" = "$(cat "$BACKUP_DIR"/prev-release.txt)" ] || { echo "RELEASE-MISMATCH: stop"; exit 1; }
     test ! -e /var/lib/sophomores-deploy/production/state.json || { echo "STATE-NOT-CLEAR: stop"; exit 1; }
     curl -fsS https://sophomores.co/api/health >/dev/null || { echo "HEALTH-FAIL: stop"; exit 1; }
     echo POST-CHECK-OK
   )
   ```

   Step 1 must print `COPY-OK`, and step 2 must print `POST-CHECK-OK`. Anything else: stop and call Courtney.

## Unconfirmed rollback

The swap could not confirm the restore. Recover and verify first, then copy the baseline back, then check.

```sh
(
  set -eo pipefail
  case "${BACKUP_DIR:-}" in /var/lib/sophomores-ops/nfc-key-dir-*) ;; *) echo "BACKUP_DIR is not a backup folder: STOP"; exit 1 ;; esac
  test -d "$BACKUP_DIR"
  test -f "$BACKUP_DIR"/pair.txt
  test -f "$BACKUP_DIR"/prev-release.txt
  test -f "$BACKUP_DIR"/baseline.sha256
  test -f "$BACKUP_DIR"/run.args
  test -f "$BACKUP_DIR"/app.env
  sudo /usr/local/sbin/sophomores-deploy-recover production
  test ! -e /var/lib/sophomores-deploy/production/state.json
  r="$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' sophomores-production-app)"
  [ "$r" = "$(cat "$BACKUP_DIR"/prev-release.txt)" ]
  curl -fsS https://sophomores.co/api/health >/dev/null
  echo RECOVER-OK
)
```

Only after `RECOVER-OK`, run the copy-back block and then the post-restore check from "Confirmed rollback". Each must print its own
marker. If `RECOVER-OK` does not print, stop the window and call Courtney. Do not redeploy from here.

## Undo after a successful release

The change is live, and the mount is present in the running container. The order matters:

1. **Copy the baseline back** (the copy-back block from "Confirmed rollback", step 1). It prints `COPY-OK`. It does not check the running container, because the mount is still present at this point, and that is expected.

2. **Release back to the previous pair.** First validate `BACKUP_DIR` and read the pair. The release runs its own provenance check and refuses a pair that fails it. Read the output: it must print PASS.

   ```sh
   (
     set -eo pipefail
     case "${BACKUP_DIR:-}" in /var/lib/sophomores-ops/nfc-key-dir-*) ;; *) echo "BACKUP_DIR is not a backup folder: STOP"; exit 1 ;; esac
     test -d "$BACKUP_DIR"
     test -f "$BACKUP_DIR"/pair.txt
     test -f "$BACKUP_DIR"/prev-release.txt
     test -f "$BACKUP_DIR"/baseline.sha256
     test -f "$BACKUP_DIR"/run.args
     test -f "$BACKUP_DIR"/app.env
     test "$(wc -l < "$BACKUP_DIR"/pair.txt)" = 2
   ) && PREV_APP="$(sed -n 1p "$BACKUP_DIR"/pair.txt)" && PREV_MIG="$(sed -n 2p "$BACKUP_DIR"/pair.txt)" \
     && sudo /usr/local/sbin/sophomores-deploy-release production "$PREV_APP" "$PREV_MIG" refs/heads/main
   ```

   The release runs only if the validation passes: the `&&` chain stops at the first failure, so nothing is released.

   A migration already applied stays applied. The VPS-OPS.md rule holds: the previous app serves on the migrated database
   only when the migrations are additive. Check that before the undo.

3. **Post-restore check**, the same block as in "Confirmed rollback". It runs only after the release has printed PASS, and it
   must print `POST-CHECK-OK`.

4. Then `rmdir <HOST_KEY_DIR>` only if it is empty. If a key file is present, stop and ask the owner.

## Checks before any key import

- Step 6 printed `NEW-CHECK-OK` in this window, with the mount at `rw=false`.
- `NFC_TAP_ENABLED=0`, or the owner's go is recorded.
- The registry environment has `PAYLOAD_SECRET`, copied by the owner from the production app's secret store.

## Not verified here

- The app's uid and gid (`<APP_GID>` is read from the running container).
- Whether the GHCR packages are public, which decides whether the release needs a read token on stdin (VPS-OPS.md).
- The cosign provenance of each digest, which runs inside the release and is confirmed by Courtney before the window.
