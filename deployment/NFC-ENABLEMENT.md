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

- Regular file, not a symlink. Mode `0600`. Owned by the same user the app runs as
  (the code checks owner equals the app's user id). It sits in a root-owned directory
  that is mounted read-only into the app (Courtney, 6 Dec).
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

- One sealed bundle holds at most 20 cards. The owner's 50 chips are three bundles.
- On the host, `scripts/nfc-registry.ts keys --bundle <file> --key-file <path> --owner-uid <app uid>`
  adds the bundle's keys to the key file. It never changes a key that is already
  there, and it replaces the file atomically (0600 temp file, owner set, rename).
  It needs Node and the repo's dependencies: run it as a one-off container from the app
  image, as root, with the key directory mounted read-write and `--owner-uid` set to the
  app's uid.
- Mount the key **directory** into the app, not the file: the atomic rename makes a new
  file, which a single-file bind mount would never show.
- Registration (`scripts/nfc-registry.ts inventory`) then reads the same key file and
  refuses to write any row unless every key in the bundle is present and matches. A
  card row can never point at a key the app cannot read. Each card's counter starts at
  the station's verified readback, so a captured readback URL never passes as a tap.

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

## Hardy's list (order matters)

1. Add `NFC_TAP_ENABLED`, `NFC_TAP_FINGERPRINT_SECRET` and `NFC_TAP_KEY_FILE` to the
   production `app.env` allowlist. Do not add `NFC_TAP_KEY_*` names.
2. Create the key file's directory, owned by root, and mount it read-only into the
   app. The file inside is owned by the app user, mode `0600`, and is written only by
   the `keys` command above, never by hand.
3. Apply the `/nfc` raw-target rules and the log-redaction rules from
   [NFC-HANDOFF.md](NFC-HANDOFF.md) on the real edge. Run the synthetic sentinel corpus
   there. Do not use a real card for this.
4. Enable only after the owner's go. Nothing in this document enables it.

## Decided (Courtney, 6 Dec)

- The key file is owned by the app user, mode `0600`, in a root-owned directory mounted
  read-only into the app.
- 20 cards per bundle; the owner's 50 chips are three bundles.
