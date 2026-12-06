# NFC key directory: production runbook (item a)

Status: written, not run. Nothing here runs until the owner's go and Courtney's release. The owner runs every VPS step.

The steps are in one script, `deployment/ops/one-shot/nfc-key-dir.sh`, with five subcommands: `baseline`, `stage`,
`verify`, `undo` and `recover`. Each check lives in the script, so each check stops the run. The commands below only call it.
The stub test `tests/nfc/edge/nfc-key-dir.test.sh` runs every subcommand's failure paths; it does not touch the VPS.

## What this does

- Creates the root-owned key directory that the app reads through (no container change).
- Adds one read-only mount line to the production run arguments, and `NFC_TAP_KEY_FILE` to the app environment.
- Puts both in production through the next real release, `sophomores-deploy-release` (VPS-OPS.md, "Deploy: migrate, then swap").
  A swap to the same image is refused, so no same-image recreate is used.
- Does not import keys, does not set `NFC_TAP_ENABLED`, and does not copy any secret value.

## How to run it

- Run every command from the reviewed checkout, at the commit Courtney names, as root: `sudo bash deployment/ops/one-shot/nfc-key-dir.sh <subcommand> ...`.
- Run one command at a time. Read its last line before going on. Each subcommand ends with a marker (for example `BASELINE-OK`) only when every check in it passed.
  Any other ending is a stop. A failure prints `NFC-KEY-DIR FAIL: <reason>` and does not print a marker.
- Do not paste several commands into one block. The checks depend on each command stopping on its own failure.
- Set the backup folder once, in your shell. Every later command uses it. A folder is never reused: `baseline` creates it new, or refuses.

  ```sh
  BACKUP=/var/lib/sophomores-ops/nfc-key-dir-$(date -u +%Y%m%dT%H%M%SZ)
  ```

## What each subcommand checks

- `baseline`: copies the live run arguments and app environment into the new folder, checks the copies against the originals,
  records a checksum, checks that no deploy state file is present, and records the previous pair. It requires that the previous
  pair carries one release label and that it is the release running now. It changes nothing live.
- `stage`: builds both new files in the backup folder and checks each against the baseline: run arguments change by exactly one
  mount line, app environment by exactly one key file line. It pulls the new pair and requires one release label, equal to the
  release you name. It creates the key folder with owner `root`, group `<APP_GID>`, mode `750`. Only after all of this does it
  write the two live files. If a live write fails, it puts the baseline back before reporting. The running container is unchanged
  until the release.
- `verify new`: after the release, the container has the key mount read-only from the expected folder, sees an empty key folder,
  the folder is `0:<APP_GID> 750`, no state file is present, the new release runs, and the site answers.
- `verify prev`: the container has no key mount, the previous release runs, no state file is present, and the site answers.
- `undo`: puts the saved files back and checks them against the checksum. If the new release still runs, it releases the previous
  pair (the release runs its own provenance check). If the previous release already runs, it releases nothing. Then it runs
  `verify prev`, and removes the key folder only when it is empty.
- `recover`: runs `sophomores-deploy-recover production`, confirms the previous release serves and the site answers, puts the
  saved files back, and runs `verify prev`.

## Where things live (verified on main)

| What | Where | Read by |
| --- | --- | --- |
| Target config | `/etc/sophomores/production/deploy.conf` | `deploy-swap.sh` |
| Run arguments | `/etc/sophomores/production/run.args` (`RUN_ARGS_FILE`) | `deploy-swap.sh`: each line that is not blank or a `#` comment is one docker-run argument |
| App environment | `/etc/sophomores/production/app.env` (`ENV_FILE`) | the app container, read when the container is created. Holds `NFC_TAP_ENABLED`, `NFC_TAP_FINGERPRINT_SECRET`, `NFC_TAP_KEY_FILE` |
| Registry environment | the owner's `registry.env` for the ops container, owner `1000:1000`, mode `0400` | the registry process only. Never `app.env` |

## One change window

Steps 1 to 4 and the undo are one coordinated production change window.

- **No other deploy, swap or recovery may run during the window.** The release takes the target lock, but the config
  copies (stage, undo, recover) are not under that lock.
- Courtney names the release digests, and the previous known-good pair, before the window opens.

## Preconditions

- The production deploy of main with the NFC scripts is live, and Courtney has confirmed it.
- The owner's go for this window. `NFC_TAP_ENABLED` stays `0`.
- No state file is unresolved. `baseline` and `stage` check this.

## Values to fill in (none are in the repository)

| Placeholder | Source |
| --- | --- |
| `<APP_GID>` | `docker exec sophomores-production-app id -g` (numeric; expected `1000`) |
| `<HOST_KEY_DIR>` | the host directory for keys, chosen by the owner. Not shared, not world-readable. Use a plain path: letters, digits, `.`, `-`, `_` and `/` |
| `<NEW_APP_DIGEST>`, `<NEW_MIGRATE_DIGEST>` | the release's images, named by Courtney. Form: `ghcr.io/xnxchoi/sophomores@sha256:<64 hex>` and `ghcr.io/xnxchoi/sophomores-key-grant@sha256:<64 hex>` |
| `<PREV_APP_DIGEST>`, `<PREV_MIGRATE_DIGEST>` | the previous known-good pair, named by Courtney from the previous release's record |
| `<NEW_RELEASE>` | the release label (commit SHA) of the new pair |

## Steps

1. **Baseline, before any change.**

   ```sh
   sudo bash deployment/ops/one-shot/nfc-key-dir.sh baseline "$BACKUP" <PREV_APP_DIGEST> <PREV_MIGRATE_DIGEST>
   ```

   Expect the last line `BASELINE-OK`. Anything else: stop. Nothing live has changed.

2. **Stage the new files.** This creates the key folder and writes the new run arguments and app environment.

   ```sh
   sudo bash deployment/ops/one-shot/nfc-key-dir.sh stage "$BACKUP" <HOST_KEY_DIR> <APP_GID> <NEW_APP_DIGEST> <NEW_MIGRATE_DIGEST> <NEW_RELEASE>
   ```

   Expect `STAGE-OK`. The container still runs the previous release. If the last line is a failure that says the baseline was
   put back, nothing was released; read the reason and call Courtney.

3. **Release.** Courtney runs the documented release with the new pair. It migrates, then swaps, and the swap reads both files that
   step 2 changed. Read its output: step names and PASS or FAIL.

   ```sh
   sudo /usr/local/sbin/sophomores-deploy-release production <NEW_APP_DIGEST> <NEW_MIGRATE_DIGEST> refs/heads/main
   ```

   - **PASS:** go to step 4.
   - **FAIL, "rolled back; the previous container serves again":** the swap confirmed the previous container. Go to "Confirmed rollback".
   - **FAIL, "rolled back, but the previous container is not confirmed serving":** go to "Unconfirmed rollback".
   - **FAIL, any other message:** stop. Do not run the release again. Ask Courtney.

4. **Check the new release.**

   ```sh
   sudo bash deployment/ops/one-shot/nfc-key-dir.sh verify "$BACKUP" new
   ```

   Expect `NEW-CHECK-OK`. Then close the window and tell Courtney.

## Confirmed rollback

The swap confirmed the previous container, which was started with the old run arguments. Only the old files must go back on disk.

```sh
sudo bash deployment/ops/one-shot/nfc-key-dir.sh undo "$BACKUP"
```

Expect `UNDO-OK`. Undo finds the previous release already running, so it does not release again.

## Unconfirmed rollback

The swap could not confirm the restore. Recover first, then put the saved files back and check.

```sh
sudo bash deployment/ops/one-shot/nfc-key-dir.sh recover "$BACKUP"
```

Expect `RECOVER-OK`. If it does not print, stop the window and call Courtney. Do not redeploy from here.

## Undo after a successful release

The change is live, and the mount is present in the running container.

```sh
sudo bash deployment/ops/one-shot/nfc-key-dir.sh undo "$BACKUP"
```

Expect `UNDO-OK`. Undo puts the saved files back first. Then it releases the previous pair, which runs its own provenance check
and refuses a pair that fails it; the release must print PASS. Then it checks that the mount is gone and the previous release
serves, and removes the key folder only if it is empty.

- A migration already applied stays applied. The previous app serves on the migrated database only when the migrations are
  additive (VPS-OPS.md). Check that before the undo.
- If undo stops with "still has files", the rollback itself is done and the folder is kept. Stop and ask the owner.

## Checks before any key import

- `verify new` printed `NEW-CHECK-OK` in this window, with the mount at `rw=false`.
- `NFC_TAP_ENABLED=0`, or the owner's go is recorded.
- The registry environment has `PAYLOAD_SECRET`, copied by the owner from the production app's secret store.

## Not verified here

- The app's uid and gid (`<APP_GID>` is read from the running container).
- Whether the GHCR packages are public, which decides whether the release needs a read token on stdin (VPS-OPS.md).
- The cosign provenance of each digest, which runs inside the release and is confirmed by Courtney before the window.
- What `sophomores-deploy-recover` does to the run arguments it finds on disk. `recover` confirms the release and restores the saved
  files afterwards; the recovery itself is unchanged and is not re-checked here.
