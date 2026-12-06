# NFC enablement: names, formats and order (for the VPS lane)

Status: prepared, not enabled. Production NFC stays off until the owner gives the go
after a dry-run review and until the sentinel and edge checks in
[NFC-HANDOFF.md](NFC-HANDOFF.md) pass against the real edge. Nothing here adds a
secret value. Values are generated and held by the offline station and the ops host
(see the custody summary below).

## App environment (the allowlist gets exactly these three names)

| Name | Format | Notes |
| --- | --- | --- |
| `NFC_TAP_ENABLED` | `1` | Off unless set to exactly `1`. |
| `NFC_TAP_FINGERPRINT_SECRET` | 43 characters of base64url (32 bytes) | Generated once and kept stable. Changing it breaks every stored fingerprint. |
| `NFC_TAP_KEY_FILE` | absolute path, for example `/var/lib/sphmrs/nfc/keys.json` | Points at the root-only key file below. No per-card environment entries. |

No other `NFC_*` name is needed. The verifier does not read per-card keys from the
environment: a `NFC_TAP_KEY_*` entry is ignored, and the key file is the only source.

## The key file (`NFC_TAP_KEY_FILE`)

- Layout (Courtney, 6 Dec; corrected for traversal in review round 2):
  - key **directory** `root:<app gid>`, mode `0750`: the app can enter it, only root adds files;
  - key **file** owned by the app user, mode `0600`, `NFC_TAP_KEY_FILE` points at it.
  A `0700` root-owned directory would stop the non-root app from reaching the file. The
  directory, not the file, is mounted read-only into the app at the same path the
  registry uses (see Batches). The code checks the file's owner equals the app's uid.
- Read on every tap, so a replaced file takes effect without an app restart. Replace
  it atomically (write a new file, then rename) so a tap never reads half a file.
- Contents, with no other top-level keys:

```json
{
  "format": "sph-nfc-key-file/v1",
  "keys": {
    "KEY_<CARD>_META": "<32 lowercase hex characters>",
    "KEY_<CARD>_FILE": "<32 lowercase hex characters>"
  }
}
```

- Key names match `^KEY_[A-Z0-9_]{1,80}$`. Each card has two names, and they differ.
- A problem with the file fails closed: the tap page reports unavailable, and the log
  records one fixed category per change (`key-file-missing`, `key-file-not-regular`,
  `key-file-mode`, `key-file-owner`, `key-file-malformed`). The log never includes the
  path, the contents or a key.

## Batches

- One sealed bundle holds at most 10 cards. The owner's 50 chips are five bundles.
- The phone clears its plaintext batch only after ops confirms the import of that exact
  sealed file. The app clears by the revision it sealed; a batch that changed since is
  refused and kept.
- Both steps run as one-off containers from the **ops runner image**: the key-job runner
  image (`deployment/Dockerfile.key-grant`, built by `build-key-grant-image`, pulled by
  digest), which now also carries the NFC scripts. The app image has no scripts or tsx.
  The flags follow `deployment/ops/kj-guard.sh`. Confirm the app's ids first with
  `docker exec <app container> id -u` and `id -g` (the node image's user is 1000:1000).
- **1. Keys** (root, key directory read-write, no network). Adds the bundle's keys, never
  changes a key already there, leaves the file alone when nothing is new, and otherwise
  replaces it atomically. A lock file in the directory serialises importers; if one is
  left behind (`lock-busy`), remove `.nfc-key-import.lock` only when no import is running.
  Root needs `CHOWN` (hand the file to the app user) and `DAC_READ_SEARCH` (read the
  app-owned `0600` file); nothing else.

```sh
docker run --rm -it --pull=never --init --read-only --tmpfs /tmp:size=64m --network none \
  --cap-drop ALL --cap-add CHOWN --cap-add DAC_READ_SEARCH --security-opt no-new-privileges --user 0:0 \
  -v <host key dir>:/run/nfc-keys -v <bundle file>:/run/in/bundle.sealed:ro \
  "$OPS_IMAGE" node --import tsx scripts/nfc-key-import.ts --bundle /run/in/bundle.sealed \
  --key-file /run/nfc-keys/keys.json --app-uid <app uid> --app-gid <app gid>
```

- **2. Inventory** (the app's uid, key directory read-only at the app's own path). It reads
  `NFC_TAP_KEY_FILE` from its env file (the app's exact value) and refuses unless it runs
  as `--app-uid`, so a layout the app can't read fails here, before any row. It refuses
  to write any row unless every key in the bundle is present and matches. Each card's
  counter starts at the station's verified readback, so a captured readback URL never
  passes as a tap.
  - **Writer identity.** Registration writes card, epoch and audit rows, so it cannot use the read-only
    `sophomores_key_grant_read` role. It uses `sophomores_nfc_registry`: LOGIN, CONNECTION LIMIT 1, with only the
    grants in `deployment/ops/nfc-registry-role.sql` (read users/admins and the NFC tables; write the NFC tables;
    column-level UPDATE on `users.id` for the row locks; no DELETE, TRUNCATE or DDL). The verifier is set on the
    host, never in SQL. Hardy runs the SQL once, as the owner, after the migrations.
  - **Env file.** `registry.env` holds `DATABASE_URI` for that role, `NFC_TAP_FINGERPRINT_SECRET`,
    `NFC_TAP_KEY_FILE` and `PAYLOAD_SECRET`. `PAYLOAD_SECRET` (at least 32 characters) must be the production
    app's own `PAYLOAD_SECRET`, copied from the same secret store; the registry refuses to boot without it.
    Owner `1000:1000` (the app uid), mode `0400`, mounted read-only, loaded in-process with `node --env-file`.
    Never `docker --env-file`, and never shared with the key job.
  - **Pool.** The registry process's pool is `max: 1`, matching the role's CONNECTION LIMIT 1. Every write runs in
    one transaction on `req`; a query made outside `req` while a transaction holds the only client would wait
    forever. `tests/nfc/registry.db.test.ts` must show that parallel calls complete.
  - **Proof.** `tests/nfc/registry.db.test.ts` runs stock, bind and revoke as this role on a disposable Postgres
    (owner for setup only) and passes. It does not yet prove the documented `docker run` command with a
    production-equivalent `registry.env`; that run is a separate step on a non-production database.

```sh
docker run --rm -it --pull=never --init --read-only --tmpfs /tmp:size=64m --network "$DBNET" \
  --cap-drop ALL --security-opt no-new-privileges --user <app uid>:<app gid> \
  -v <host key dir>:/run/nfc-keys:ro -v <bundle file>:/run/in/bundle.sealed:ro -v <registry env>:/run/nfc/registry.env:ro \
  "$OPS_IMAGE" node --env-file=/run/nfc/registry.env --import tsx scripts/nfc-registry.ts inventory \
  --bundle /run/in/bundle.sealed --app-uid <app uid> --actor <super admin id>
```

- `bind` and `revoke` use the same container as inventory, without the key directory.
  They run as a super admin through the same binding code the app uses.
- Every failure prints one fixed code (for example `nfc-registry refused: key-missing`),
  never a ref, key, fingerprint or bundle text.

## Custody summary (target design)

This is the design the station is being built to. No root, bundle or key file exists
yet, and none of it has run on a real card.

- Setup roots are generated on the iPhone station and stay on that device, in a
  Keychain item that is not synchronised. One sealed backup goes offline. Setup roots
  never reach the server, the repository, a chat, a log or a file the server reads.
- The bundle is sealed with AES-256-GCM, with a key from PBKDF2-HMAC-SHA256 (600,000
  iterations). Its passphrase is held by the owner. Decryption fails closed.
- The fingerprint secret never goes to the station. Registration runs on the ops
  host, where it is already loaded.

- A setup key is created only on a phone with no setup history. If the key is missing
  but history exists, the app refuses to create one, because a new key would orphan every
  card set up with the old one. The owner restores it from the sealed setup-key backup.
- A replacement phone has no journal (the custody folder is excluded from backups), so
  it reads as a first phone and offers both Create and Restore. It must restore from the
  sealed backup. A restore is refused when the backup's setup root does not match the
  journal's roots on that phone.
- The journal, batch and history are excluded from device backups. Every custody read
  that fails throws; an unreadable journal or batch is never treated as empty.
- The sealed batch leaves the phone by the share sheet (AirDrop to the Mac). Nothing else
  leaves the phone.

## Hardy's list (order matters)

1. Add `NFC_TAP_ENABLED`, `NFC_TAP_FINGERPRINT_SECRET` and `NFC_TAP_KEY_FILE` to the
   production `app.env` allowlist. Do not add `NFC_TAP_KEY_*` names.
2. Create the key directory with `install -d -o root -g <app gid> -m 0750 <host key dir>`
   and mount the directory read-only into the app, so that `NFC_TAP_KEY_FILE` is
   `/run/nfc-keys/keys.json` inside it. The file is written only by step 1 of Batches,
   never by hand.
3. Apply the `/nfc` raw-target rules and the log-redaction rules from
   [NFC-HANDOFF.md](NFC-HANDOFF.md) on the real edge. Run the synthetic sentinel corpus
   there. Do not use a real card for this.
4. Enable only after the owner's go. Nothing in this document enables it.

## Decided (Courtney, 6 Dec)

- The key file is owned by the app user, mode `0600`, in a root-owned directory mounted
  read-only into the app. Review round 2 adds: the directory's group is the app's gid
  and its mode `0750`, so the app can reach the file.
- 10 cards per bundle (cap approved by the owner, 6 Dec); the owner's 50 chips are five
  bundles. The phone batch is cleared only after ops confirms the import.
