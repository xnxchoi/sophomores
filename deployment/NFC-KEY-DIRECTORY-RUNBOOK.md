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
  edits (steps 3 and 4) and the config restores below are not under that lock.
- Courtney names the release digests, and the previous known-good pair, before the window starts.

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
- No state file is unresolved: `test ! -e /var/lib/sophomores-deploy/production/state.json`.

## Values to fill in (none are in the repository)

| Placeholder | Source |
| --- | --- |
| `<APP_GID>` | `docker exec sophomores-production-app id -g` (numeric; expected `1000`) |
| `<HOST_KEY_DIR>` | the host directory for keys, chosen by the owner. Not shared, not world-readable |
| `<NEW_APP_DIGEST>`, `<NEW_MIGRATE_DIGEST>` | the release's images, named by Courtney. Form: `ghcr.io/xnxchoi/sophomores@sha256:<64 hex>` and `ghcr.io/xnxchoi/sophomores-key-grant@sha256:<64 hex>` |
| `<PREV_APP_DIGEST>`, `<PREV_MIGRATE_DIGEST>` | the previous known-good pair, named by Courtney from the previous release's record. Recorded in the baseline in step 1 |
| `<NEW_RELEASE>` | the commit SHA (the release label) of the new pair |

## Steps

1. **Baseline, before any change.** Copy the live files and check the copies against the originals. Record the
   known-good pair, and check that it is one release: both images carry the same release label, and it matches the
   running container. Do not go on unless every check passes.

   ```sh
   B=/var/lib/sophomores-ops/nfc-key-dir-$(date -u +%Y%m%dT%H%M%SZ); install -d -m 700 "$B"
   cp -p /etc/sophomores/production/run.args /etc/sophomores/production/app.env "$B"/
   cmp /etc/sophomores/production/run.args "$B"/run.args && cmp /etc/sophomores/production/app.env "$B"/app.env
   (cd "$B" && sha256sum run.args app.env > baseline.sha256)
   printf '%s\n%s\n' '<PREV_APP_DIGEST>' '<PREV_MIGRATE_DIGEST>' > "$B"/pair.txt
   docker pull "<PREV_APP_DIGEST>" >/dev/null && docker pull "<PREV_MIGRATE_DIGEST>" >/dev/null
   PREV_APP_REL="$(docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "<PREV_APP_DIGEST>")"
   PREV_MIG_REL="$(docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "<PREV_MIGRATE_DIGEST>")"
   LIVE_REL="$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' sophomores-production-app)"
   printf '%s\n' "$PREV_APP_REL" > "$B"/prev-release.txt
   echo "prev app $PREV_APP_REL, prev migrate $PREV_MIG_REL, live $LIVE_REL"
   [[ "$PREV_APP_REL" =~ ^[0-9a-f]{40}$ ] && [ "$PREV_APP_REL" = "$PREV_MIG_REL" ] && [ "$PREV_APP_REL" = "$LIVE_REL" ] || { echo "baseline pair does not match the live release: STOP"; exit 1; }
   ```

   The release labels must be equal, which is the check at `deploy-release.sh` ("same release"). The full cosign
   provenance check of each digest runs inside `sophomores-deploy-release` itself. This runbook cannot run it, so
   Courtney confirms the pair passes it in the release plan before the window opens.

2. **Create the directory.** No container is affected. It must exist before the release: the container will not
   start if the bind source is missing.

   ```sh
   install -d -o root -g <APP_GID> -m 0750 <HOST_KEY_DIR>
   stat -c '%u:%g %a' <HOST_KEY_DIR>        # expect: 0:<APP_GID> 750
   ```

3. **Stage and install the new run arguments.** The staged file is checked before it replaces the live one.

   ```sh
   mkdir -m 700 "$B/new"; cp -p "$B"/run.args "$B"/new/run.args
   printf '%s\n' '--mount=type=bind,src=<HOST_KEY_DIR>,dst=/run/nfc-keys,readonly' >> "$B"/new/run.args
   diff "$B"/run.args "$B"/new/run.args        # expect exactly one added line
   cp -p "$B"/new/run.args /etc/sophomores/production/run.args    # -p keeps the live file's mode and owner
   ```

4. **Stage and install the new app environment.** Same method.

   ```sh
   cp -p "$B"/app.env "$B"/new/app.env
   printf '%s\n' 'NFC_TAP_KEY_FILE=/run/nfc-keys/keys.json' >> "$B"/new/app.env
   diff "$B"/app.env "$B"/new/app.env           # expect exactly one added line; NFC_TAP_ENABLED stays 0
   cp -p "$B"/new/app.env /etc/sophomores/production/app.env
   ```

5. **Release.** Courtney runs the documented release with the new pair. It migrates, then swaps, and the release picks up
   steps 3 and 4 because it reads both files.

   ```sh
   sudo /usr/local/sbin/sophomores-deploy-release production <NEW_APP_DIGEST> <NEW_MIGRATE_DIGEST> refs/heads/main
   ```

   Read the output, which is step names and PASS or FAIL, and go to the matching case below.

   - **PASS:** go to step 6.
   - **FAIL, "rolled back; the previous container serves again":** the swap confirmed the previous container. Go to
     "Restore the config, no second swap" below.
   - **FAIL, "rolled back, but the previous container is not confirmed serving":** go to "Recover first" below.
   - **FAIL, any other message:** stop. Do not run the release again. Ask Courtney.

6. **Check.** One block. Each test must succeed; a failed inspection stops the block, it does not print anything.

   ```sh
   set -e
   m="$(docker inspect -f '{{range .Mounts}}{{.Destination}} rw={{.RW}}{{"\n"}}{{end}}' sophomores-production-app)"
   printf '%s\n' "$m" | grep -qx '/run/nfc-keys rw=false'
   docker exec sophomores-production-app sh -c 'test -d /run/nfc-keys && test -x /run/nfc-keys && test ! -e /run/nfc-keys/keys.json && echo CHECK-OK' | grep -qx CHECK-OK
   stat -c '%u:%g %a' <HOST_KEY_DIR> | grep -qx '0:<APP_GID> 750'
   test ! -e /var/lib/sophomores-deploy/production/state.json
   v="$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' sophomores-production-app)"
   [ "$v" = "<NEW_RELEASE>" ]
   curl -fsS https://sophomores.co/api/health >/dev/null
   echo ALL-OK
   ```

   Expect `ALL-OK`. Then close the window and tell Courtney.

## Restore the config, no second swap

Use this when the release reported a confirmed rollback. The previous container is serving, and it was started with the
old run arguments, so the old config only has to be back on disk for the next swap.

```sh
set -e
(cd "$B" && sha256sum -c baseline.sha256)        # verify the saved files before replacing anything
cp -p "$B"/run.args /etc/sophomores/production/run.args
cp -p "$B"/app.env /etc/sophomores/production/app.env
cmp /etc/sophomores/production/run.args "$B"/run.args && cmp /etc/sophomores/production/app.env "$B"/app.env
m="$(docker inspect -f '{{range .Mounts}}{{.Destination}}{{"\n"}}{{end}}' sophomores-production-app)"
! printf '%s\n' "$m" | grep -qx '/run/nfc-keys'   # the serving container has no key mount
test ! -e /var/lib/sophomores-deploy/production/state.json
[ "$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' sophomores-production-app)" = "$(cat "$B"/prev-release.txt)" ]
curl -fsS https://sophomores.co/api/health >/dev/null && echo RESTORED-OK
```

## Recover first

Use this when the swap could not confirm the restore. Recover and verify before touching the config.

```sh
sudo /usr/local/sbin/sophomores-deploy-recover production
test ! -e /var/lib/sophomores-deploy/production/state.json && echo STATE-CLEAR
[ "$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' sophomores-production-app)" = "$(cat "$B"/prev-release.txt)" ]
curl -fsS https://sophomores.co/api/health >/dev/null && echo HEALTH-OK
```

Only when `STATE-CLEAR` and `HEALTH-OK` both print, run "Restore the config, no second swap". If anything fails, stop the
window and call Courtney. Do not redeploy from here.

## Undo after a successful release

The change is live. Undo is a config restore plus a release back to the previous pair, through the same documented path.

1. Restore the config as in "Restore the config, no second swap", but do not require the previous release label yet.
2. Release back to the previous pair. The release runs its own provenance check and refuses a pair that fails it.

   ```sh
   sudo /usr/local/sbin/sophomores-deploy-release production "$(sed -n 1p "$B"/pair.txt)" "$(sed -n 2p "$B"/pair.txt)" refs/heads/main
   ```

   A migration already applied stays applied. The VPS-OPS.md rule holds: the previous app serves on the migrated database
   only when the migrations are additive. Check that before the undo.

3. Check that the mount is gone, the release is the previous one, and state and health are clear, as in "Restore the
   config, no second swap". Then `rmdir <HOST_KEY_DIR>` only if it is empty. If a key file is present, stop and ask the
   owner.

## Checks before any key import

- Step 6 printed `ALL-OK` in this window, with the mount at `rw=false`.
- `NFC_TAP_ENABLED=0`, or the owner's go is recorded.
- The registry environment has `PAYLOAD_SECRET`, copied by the owner from the production app's secret store.

## Not verified here

- The app's uid and gid (`<APP_GID>` is read from the running container).
- Whether the GHCR packages are public, which decides whether the release needs a read token on stdin (VPS-OPS.md).
- The cosign provenance check of each digest, which runs inside the release and is confirmed by Courtney before the window.
