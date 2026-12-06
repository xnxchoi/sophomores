# NFC key directory: production runbook (item a)

Status: written, not run. Nothing here runs until the owner's go and Courtney's release. The owner runs every VPS step.

## What this does

- Creates the root-owned key directory that the app reads through (no container change).
- Adds one read-only mount line to the production run arguments, and `NFC_TAP_KEY_FILE` to the app environment.
- Puts both in production through the next real release. The documented path is
  `sophomores-deploy-release` (VPS-OPS.md, "Deploy: migrate, then swap"). A swap to the same image is refused, so no
  same-image recreate is used.
- Does not import keys, does not set `NFC_TAP_ENABLED`, and does not copy any secret value.

## One change window

All of this is one coordinated production change window, from the baseline (step 1) to the checks (step 6), or to the end of an undo.

- **No other deploy, swap or recovery may run during the window.** The release takes the target lock, but the config
  edits in steps 3 and 4, and the restore in the undo, are not under that lock. The window is what keeps them safe.
- Courtney names the release image digests before the window starts.

## Where things live (verified on main)

| What | Where | Read by |
| --- | --- | --- |
| Target config | `/etc/sophomores/production/deploy.conf` | `deploy-swap.sh` |
| Run arguments | `/etc/sophomores/production/run.args` (`RUN_ARGS_FILE`) | `deploy-swap.sh`: each line that is not blank or a `#` comment is one docker-run argument |
| App environment | `/etc/sophomores/production/app.env` (`ENV_FILE`) | the app container, read when the container is created. Holds `NFC_TAP_ENABLED`, `NFC_TAP_FINGERPRINT_SECRET`, `NFC_TAP_KEY_FILE` |
| Registry environment | the owner's `registry.env` for the ops container, owner `1000:1000`, mode `0400` | the registry process only. Never `app.env` |

## Preconditions

- The production deploy of main with the NFC scripts is live, and Courtney has confirmed it.
- The owner's go for this window, and `NFC_TAP_ENABLED` stays `0`.
- No state file is unresolved: `test ! -e /var/lib/sophomores-deploy/production/state.json`.

## Values to fill in (none are in the repository)

| Placeholder | How to get it on the VPS |
| --- | --- |
| `<APP_GID>` | `docker exec sophomores-production-app id -g` (numeric; expected `1000`) |
| `<HOST_KEY_DIR>` | the host directory for keys, chosen by the owner. Not shared, not world-readable |
| `<APP_DIGEST>`, `<MIGRATE_DIGEST>` | the release's images, named by Courtney. Form: `ghcr.io/xnxchoi/sophomores@sha256:<64 hex>` and `ghcr.io/xnxchoi/sophomores-key-grant@sha256:<64 hex>` |
| `<PREVIOUS_APP_DIGEST>`, `<PREVIOUS_MIGRATE_DIGEST>` | the digests of the release live before the window, from the baseline. Used only for undo |

## Steps

1. **Baseline, before any change.** Copy the live files, check the copies against the originals, and record the
   running container. Do not go on unless the check passes.

   ```sh
   B=/var/lib/sophomores-ops/nfc-key-dir-$(date -u +%Y%m%dT%H%M%SZ); install -d -m 700 "$B"
   cp -p /etc/sophomores/production/run.args /etc/sophomores/production/app.env "$B"/
   cmp /etc/sophomores/production/run.args "$B"/run.args && cmp /etc/sophomores/production/app.env "$B"/app.env
   (cd "$B" && sha256sum run.args app.env > baseline.sha256)
   docker inspect -f '{{.Id}} {{index .Config.Labels "org.opencontainers.image.version"}}' sophomores-production-app > "$B"/container.txt
   ```

2. **Create the directory.** No container is affected.

   ```sh
   install -d -o root -g <APP_GID> -m 0750 <HOST_KEY_DIR>
   stat -c '%u:%g %a' <HOST_KEY_DIR>        # expect: 0:<APP_GID> 750
   ```

   It must exist before the release: the container will not start if the bind source is missing.

3. **Stage the new run arguments.** Work in the baseline folder, and install over the live file only after the staged
   file is checked.

   ```sh
   mkdir -m 700 "$B/new"; cp -p "$B"/run.args "$B"/new/run.args
   printf '%s\n' '--mount=type=bind,src=<HOST_KEY_DIR>,dst=/run/nfc-keys,readonly' >> "$B"/new/run.args
   diff "$B"/run.args "$B"/new/run.args        # expect exactly one added line
   install -m 644 -o root -g root "$B"/new/run.args /etc/sophomores/production/run.args
   ```

   The line is one argument. It is read-only and ends in `readonly`, as the swap's own mount does.

4. **Stage the new app environment.** Same method.

   ```sh
   cp -p "$B"/app.env "$B"/new/app.env
   printf '%s\n' 'NFC_TAP_KEY_FILE=/run/nfc-keys/keys.json' >> "$B"/new/app.env
   diff "$B"/app.env "$B"/new/app.env           # expect exactly one added line; NFC_TAP_ENABLED stays 0
   install -m 600 -o root -g root "$B"/new/app.env /etc/sophomores/production/app.env
   ```

5. **Release.** Courtney runs the documented release with the new digests. It migrates first and then swaps; the
   release picks up steps 3 and 4 because it reads both files.

   ```sh
   sudo /usr/local/sbin/sophomores-deploy-release production \
     <APP_DIGEST> <MIGRATE_DIGEST> refs/heads/main
   ```

   Its output is step names and PASS or FAIL. Check the outcome:
   - **PASS:** the live release label is the new one. Go to step 6.
   - **FAIL, "rolled back; the previous container serves again":** go to "If the swap cannot confirm the restore" below.
   - **FAIL, anything else:** stop. Do not run the release again. Ask Courtney.

6. **Check.** One chain; any failed test fails the whole check.

   ```sh
   docker inspect -f '{{range .Mounts}}{{.Destination}} rw={{.RW}}{{"\n"}}{{end}}' sophomores-production-app | grep -qx '/run/nfc-keys rw=false' \
   && docker exec sophomores-production-app sh -c 'test -d /run/nfc-keys && test -x /run/nfc-keys && test ! -e /run/nfc-keys/keys.json && echo CHECK-OK' | grep -qx CHECK-OK \
   && stat -c '%u:%g %a' <HOST_KEY_DIR> | grep -qx '0:<APP_GID> 750' \
   && test ! -e /var/lib/sophomores-deploy/production/state.json \
   && curl -fsS https://sophomores.co/api/health >/dev/null && echo ALL-OK
   ```

   Expect `ALL-OK`. Then close the window and tell Courtney.

## If the swap cannot confirm the restore

When the swap prints "rolled back, but the previous container is not confirmed serving", the previous container may not be
serving. Run, in this order:

```sh
sudo /usr/local/sbin/sophomores-deploy-recover production
test ! -e /var/lib/sophomores-deploy/production/state.json && echo STATE-CLEAR
docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' sophomores-production-app
curl -fsS https://sophomores.co/api/health
```

The release label must equal the one in `"$B"/container.txt`, the health check must pass, and `STATE-CLEAR` must print.
If any of these fails, stop the window and call Courtney. Do not redeploy from here.

## Undo (owner-run, supported path)

Undo is a config rollback plus a release back to the previous verified digest. It is not a container replacement.

1. **Verify the saved files before replacing anything.** `sha256sum -c` checks the baseline copies. Only then stage them.

   ```sh
   (cd "$B" && sha256sum -c baseline.sha256)  || { echo "baseline does not verify: stop"; exit 1; }
   install -m 644 -o root -g root "$B"/run.args /etc/sophomores/production/run.args
   install -m 600 -o root -g root "$B"/app.env /etc/sophomores/production/app.env
   cmp /etc/sophomores/production/run.args "$B"/run.args && cmp /etc/sophomores/production/app.env "$B"/app.env
   ```

2. **Release back to the previous digests**, the ones in the baseline, through the same documented path:

   ```sh
   sudo /usr/local/sbin/sophomores-deploy-release production \
     <PREVIOUS_APP_DIGEST> <PREVIOUS_MIGRATE_DIGEST> refs/heads/main
   ```

   A migration already applied stays applied. The rule in VPS-OPS.md holds: the previous app serves on the migrated
   database only when the migrations are additive. Check that before the undo.

3. **Check.** The mount is gone, the release label is the previous one, `STATE-CLEAR` prints, and the health check passes:

   ```sh
   docker inspect -f '{{range .Mounts}}{{.Destination}}{{"\n"}}{{end}}' sophomores-production-app | grep -qx '/run/nfc-keys' && echo STILL-MOUNTED || echo NO-MOUNT
   docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' sophomores-production-app
   ```

4. Remove `<HOST_KEY_DIR>` with `rmdir` only if it is empty. If a key file is present, stop and ask the owner.

## Checks before any key import

- Step 6 printed `ALL-OK` in this window, and the mount reads `rw=false`.
- `NFC_TAP_ENABLED=0`, or the owner's go is recorded.
- The registry environment has `PAYLOAD_SECRET`, copied by the owner from the production app's secret store.

## Not verified here

- The app's uid and gid (the `<APP_GID>` value is read from the running container).
- Whether the GHCR packages are public, which decides whether the release needs a read token on stdin (see VPS-OPS.md).
- Which digest VPS-OPS treats as "kept for rollback" at the time of the window; the baseline records what was live.
