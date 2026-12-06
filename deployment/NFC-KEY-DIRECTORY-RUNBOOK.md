# NFC key directory: production runbook (item a)

Status: written, not run. The owner runs every VPS step. This repository runs nothing here.

## What this does

- Creates the root-owned key directory that the app reads through.
- Adds one read-only mount line to the production run arguments.
- Recreates the production app container through the supported swap, `sophomores-deploy-swap`. Nothing is replaced by hand.
- Does not import keys, does not set `NFC_TAP_ENABLED`, and does not copy any secret value.

## Where things live (verified on main)

| What | Where | Read by |
| --- | --- | --- |
| Target config | `/etc/sophomores/production/deploy.conf` (`CONF_DIR` in `one-shot/20261205-production-stack.sh`) | `deploy-swap.sh` |
| Run arguments | `/etc/sophomores/production/run.args` (`RUN_ARGS_FILE` in deploy.conf) | `deploy-swap.sh`: every line that is not blank or a `#` comment is one docker-run argument |
| App environment | `/etc/sophomores/production/app.env` (`ENV_FILE` in deploy.conf) | the app container. Holds `NFC_TAP_ENABLED`, `NFC_TAP_FINGERPRINT_SECRET`, `NFC_TAP_KEY_FILE` |
| Registry environment | the owner's `registry.env` for the ops container, owner `1000:1000`, mode `0400` | the registry process only. Holds `DATABASE_URI` for `sophomores_nfc_registry`, `PAYLOAD_SECRET`, and the NFC names it uses. Never `app.env` |

Environment is read when a container is created, so `app.env` changes also need the swap in step 5.

## Preconditions

- The production deploy of main with the NFC scripts is live, and Courtney has confirmed it.
- You have the owner's go for this step.
- `NFC_TAP_ENABLED` stays `0`.

## Values to fill in (none are in the repository)

| Placeholder | How to get it on the VPS |
| --- | --- |
| `<APP_GID>` | `docker exec sophomores-production-app id -g` (numeric; expected `1000`) |
| `<IMAGE>` | the running image's digest: `docker inspect -f '{{index .RepoDigests 0}}' "$(docker inspect -f '{{.Image}}' sophomores-production-app)"`; it has the form `ghcr.io/xnxchoi/sophomores@sha256:<64 hex>` |
| `<HOST_KEY_DIR>` | the host directory for keys, chosen by the owner. Not shared, not world-readable |
| `<GHCR_READ_TOKEN_FILE>` | the GHCR read token the swap takes on stdin. Use `/dev/null` only if the image is public |

## Steps

1. **Baseline, before any change.** Save the run arguments, the app environment and the running container.

   ```sh
   B=/var/lib/sophomores-ops/nfc-key-dir-$(date -u +%Y%m%dT%H%M%SZ); install -d -m 700 "$B"
   cp -p /etc/sophomores/production/run.args /etc/sophomores/production/app.env "$B"/
   sha256sum /etc/sophomores/production/run.args /etc/sophomores/production/app.env > "$B"/baseline.sha256
   docker inspect -f '{{.Id}} {{.Image}}' sophomores-production-app > "$B"/container.txt
   ```

2. **Create the directory.** Root owns it; the app's group can enter it; only root adds files.

   ```sh
   install -d -o root -g <APP_GID> -m 0750 <HOST_KEY_DIR>
   stat -c '%u:%g %a %n' <HOST_KEY_DIR>        # expect: 0:<APP_GID> 750 <HOST_KEY_DIR>
   ```

3. **Add one line to `run.args`.** It is a single argument, read-only:

   ```
   --mount=type=bind,src=<HOST_KEY_DIR>,dst=/run/nfc-keys,readonly
   ```

   Check: `diff "$B"/run.args /etc/sophomores/production/run.args` shows exactly one added line, and nothing else changed.

4. **Add one line to `app.env`:** `NFC_TAP_KEY_FILE=/run/nfc-keys/keys.json`. Leave `NFC_TAP_ENABLED=0` and every other line as they are.

5. **Recreate through the supported swap.** It takes the production lock itself, reads `run.args` and `app.env`, starts the new container beside the live one, checks it (health and readiness), moves the app alias, and restores the previous container if anything fails.

   ```sh
   sudo /usr/local/sbin/sophomores-deploy-swap production <IMAGE> < <GHCR_READ_TOKEN_FILE>
   ```

   Its output is step names and PASS or FAIL only. If it reports FAIL, the swap has already restored the previous container. If it is interrupted, run `sudo /usr/local/sbin/sophomores-deploy-recover production` before anything else.

6. **Check.** One chain of checks; any failed test makes the whole command fail.

   ```sh
   docker inspect -f '{{range .Mounts}}{{.Destination}} rw={{.RW}}{{"\n"}}{{end}}' sophomores-production-app | grep -qx '/run/nfc-keys rw=false' \
   && docker exec sophomores-production-app sh -c 'test -d /run/nfc-keys && test -x /run/nfc-keys && test ! -e /run/nfc-keys/keys.json && echo CHECK-OK' | grep -qx CHECK-OK \
   && stat -c '%u:%g %a' <HOST_KEY_DIR> | grep -qx '0:<APP_GID> 750' && echo ALL-OK
   ```

   Expect `ALL-OK`. The mount must be read-only, the app must enter the directory, and no key file may exist yet.

## Undo (owner-run, supported path)

1. Restore the saved files and check them against the baseline:

   ```sh
   cp -p "$B"/run.args /etc/sophomores/production/run.args
   cp -p "$B"/app.env /etc/sophomores/production/app.env
   (cd /etc/sophomores/production && sha256sum -c "$B"/baseline.sha256)
   ```

2. Recreate with the same digest through the same swap:
   `sudo /usr/local/sbin/sophomores-deploy-swap production <IMAGE> < <GHCR_READ_TOKEN_FILE>`.
   Then check that `/run/nfc-keys` is no longer in the container's mounts.
3. Remove `<HOST_KEY_DIR>` with `rmdir` only if it is empty. If a key file is present, stop and ask the owner.

## Checks before any key import

- The mount reads `rw=false`, the directory is `0:<APP_GID> 750`, and the app can enter it (step 6 passes as `ALL-OK`).
- `NFC_TAP_ENABLED=0`, or the owner's go is recorded.
- The registry environment has `PAYLOAD_SECRET`, copied by the owner from the production app's secret store. Nothing else from `app.env` is copied into it.

## Not verified here

- The app's uid and gid (documented as 1000:1000; the `<APP_GID>` check confirms it).
- Whether the GHCR image is public, which decides the token step.
- The owner's choice of `<HOST_KEY_DIR>` and that it is on a local disk.
