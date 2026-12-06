# NFC key directory: production runbook (item a)

Status: written, not run. The owner runs every VPS step. This repository runs nothing here.

What this does: creates the root-owned key directory the app reads through, and checks that the app can reach it
before any key exists. It does not import keys, set `NFC_TAP_ENABLED`, or copy `PAYLOAD_SECRET`.

## Preconditions

- The production deploy of `main` that contains the NFC scripts is live. Courtney confirms the deployed key-grant
  digest. Do not use an older one.
- `PAYLOAD_SECRET` is in the registry environment file. The owner copies it from the production app's own secret
  store (see `NFC-ENABLEMENT.md`, "Env file").
- `NFC_TAP_ENABLED` stays `0` until the owner's go. Nothing here changes it.

## Values to fill in (none of these are in the repository)

| Placeholder | How to get it on the VPS |
| --- | --- |
| `<APP_CONTAINER>` | the running app container's name |
| `<APP_UID>`, `<APP_GID>` | `docker exec <APP_CONTAINER> id -u` and `docker exec <APP_CONTAINER> id -g` (expected 1000:1000) |
| `<HOST_KEY_DIR>` | the host directory for keys, chosen by the owner. Not a shared or world-readable path |

## Steps

1. Create the directory as root, group the app's gid, mode `0750`:

   ```sh
   install -d -o root -g <APP_GID> -m 0750 <HOST_KEY_DIR>
   ```

2. Check owner, group and mode:

   ```sh
   stat -c '%U:%G %a %n' <HOST_KEY_DIR>     # expect: root:<APP_GID> 750 <HOST_KEY_DIR>
   ```

3. Add the read-only mount to the app's run configuration (`-v <HOST_KEY_DIR>:/run/nfc-keys:ro`) and recreate the app
   container. This restarts the app, so schedule it. The app then sees the directory at `/run/nfc-keys`, and
   `NFC_TAP_KEY_FILE` is `/run/nfc-keys/keys.json`. Where the app's run configuration lives is for the owner to confirm;
   it is not in this repository.

4. Check the app can enter the directory, with no key file yet:

   ```sh
   docker exec <APP_CONTAINER> sh -c 'test -x /run/nfc-keys && echo enter-ok; test ! -e /run/nfc-keys/keys.json && echo no-key-file-yet'
   ```

   Expect `enter-ok` and `no-key-file-yet`. While no key file exists and `NFC_TAP_ENABLED` is `0`, nothing is served
   and nothing is written.

5. Leave `<HOST_KEY_DIR>` empty. Keys arrive only through the import job (`NFC-ENABLEMENT.md`, "Batches", step 1), which
   writes the file atomically with the app's owner and mode `0600`.

## Undo

- Remove the mount line from the app's run configuration and recreate the app container.
- `rmdir <HOST_KEY_DIR>` only if it is empty. If a key file is present, do not remove it here. Stop, and ask the owner.

## Checks before any key import

- The directory is `root:<APP_GID>` `750`, and the app can enter it (step 4).
- `NFC_TAP_ENABLED` is `0`, or the owner's go is recorded.
- The registry environment file has `PAYLOAD_SECRET`, and `NFC_TAP_KEY_FILE` points at `/run/nfc-keys/keys.json`.
