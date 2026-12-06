# Toss live cutover

Operator: Courtney runs the installer. The owner supplies the keys and is the only
person who authorizes and makes the real card payment. This is an attended
configuration change, not a deployment of new application code. Budget about
an hour; the installer gives the owner 30 minutes after the swap for the smoke.

## Before the window

- Confirm Toss approved the shop, CARD and the widget for the intended live
  merchant/MID. Retrieve both widget keys from that same merchant's live
  dashboard. The installer checks mode and the `live_gck_` / `live_gsk_`
  key shapes; their strings cannot prove they belong to each other.
- Identify the cheapest already-approved, in-stock, refundable Book only
  purchase, including delivery. Confirm the exact KRW total and the merchant's
  actual card minimum in Toss. The smoke is one real charge at the lowest
  eligible checkout total, not an invented price or a discount. Do not use a
  personalised edition, event bundle, or bank transfer. If no qualifying order
  exists, arrange one with the owner before cutting over.
- Have a signed-in owner buyer account with valid checkout details, the owner's
  own card, and a separate authorized staff session ready in the Vault. Verify
  the owner and dedicated Toss reviewer can each sign in on the public shop.
  Privately identify their two distinct Payload member UUIDs, not their emails
  or authentication subjects. Follow the [Toss review path](../docs/qa/auth-payment-nfc/toss-review-path.md)
  for account setup. Do not pass reviewer login credentials to the installer. Check the
  live webhook destination is the configured production Toss endpoint. Note
  pending TEST attempts: the exact-key fence does not move them to LIVE. Check
  that the reviewed release containing the restricted checkout gate is
  already serving with TEST credentials. Deploy that release separately first;
  the installer will not change the running image or accept a candidate that
  cannot prove its gate. Do not combine this with migrations,
  a release deploy, or a key-job change. The re-check timer stays off until its
  separate preview proof and cutover instruction.
- Stage this file and both files named `20261206-toss-live-*` from the reviewed
  commit. Under the same production deploy lock, the VPS operator installs the
  reviewed `deployment/ops/deploy-swap.sh` and `deployment/ops/deploy-release.sh`
  as root-owned mode 0755 in `/usr/local/sbin`, keeping their prior copies.
  `sophomores-deploy-recover` must still link to the swap. Keep the staged
  source root-controlled. Neither application container is changed by staging.

## Check and switch

Run from the reviewed, root-controlled checkout. Before collecting keys, verify
sudo I/O logging is off: no active `log_input`, `log_output`, `log_stdin`, `log_stdout`,
`log_stderr`, `log_ttyin`, `log_ttyout`, or `iolog*`
settings in `/etc/sudoers` or `/etc/sudoers.d`, and no such option or command
tag in the operator's effective `sudo -ll` policy. This check validates sudoers
with `visudo -c`, searches those files, and checks effective policy. If it
fails, do not enter either key.

```sh
sudo bash deployment/ops/one-shot/20261206-toss-live-cutover.sh --check
```

In the same attended terminal and as the same user, authenticate sudo first
(`sudo -v`); don't proceed if the sudo policy has changed. In Bash, read
the two keys without echo into a subshell; don't paste them into the command,
an environment file, an argument, a recording, or chat. Do not use sudo's
stdin-password mode:

```bash
(
  set +x
  read -rsp 'Verified owner member UUID: ' owner </dev/tty; printf '\n' >/dev/tty
  read -rsp 'Verified Toss reviewer member UUID: ' reviewer </dev/tty; printf '\n' >/dev/tty
  read -rsp 'Toss live widget client key: ' client </dev/tty; printf '\n' >/dev/tty
  read -rsp 'Toss live widget secret key: ' secret </dev/tty; printf '\n' >/dev/tty
  printf '%s\n' "$owner" "$reviewer" "$client" "$secret" |
    sudo -n bash deployment/ops/one-shot/20261206-toss-live-cutover.sh --apply
)
```

The installer locks against other deploys, backs up TEST to a root-only run
directory and atomically stages mode, two keys, and the temporary two-member
allowlist. Deploy swap uses
the exact running image digest, stages and checks the new container, and keeps
the original TEST container under `-toss-test`, without replacing the
pre-cutover `-previous` container. The installer checks the running credentials
against the staged file without returning their values. It never calls Toss.
The signed-in owner and dedicated Toss reviewer can start or resume checkout
during the smoke; other buyers see purchasing is not open. The reviewer may
inspect the window without entering card details. Only the owner makes the
real smoke payment. Do not announce sales until the gate opens
after acceptance.

## Owner-only smoke

1. On `https://shop.sophomores.co/shop/editions`, buy one unit of the approved
   refundable edition identified above. Compare the quoted total including
   delivery with the Toss widget total before pressing Pay. Use CARD and the
   owner's own card. Do not pay twice if the result is unclear.
2. In the site receipt and Toss live dashboard, verify a single settled charge
   and one matching order, both for the exact total. Give the operator a
   redacted confirmation, not card details, keys, or a payment URL.
3. Without packing or shipping, find that exact order in Vault and use
   **Refund in full** once, with a reason identifying the cutover smoke.
   Verify Toss shows the entire amount cancelled with zero balance and that
   the order shows **Refunded** after authenticated reconciliation. Do not
   substitute a partial refund, a pending refund, or the initial POST receipt.
4. Stop starting attempts. List every Toss LIVE attempt from the internal
   payment/transaction ledger created or active since the swap started,
   including pending, processing, refunded, cancelled, failed, and unmatched
   attempts. Cross-check payment/order IDs, amounts and statuses against all
   LIVE payments, authorisations and in-flight entries in the Toss console
   for that window. A ledger-only attempt still needs an explicit disposition;
   a console-only payment or unknown state is not a pass. Include the owner's
   fully refunded payment and every attempt from the reviewer account, even
   one that only reached the card window. Do not accept while anything is in
   flight, or if any attempt belongs to an account outside the allowlist.
   Keep the reconciliation private; record the result, not customer details.
5. Only then does Courtney enter `PASS`. The installer records acceptance,
   opens checkout, and verifies the app reports the gate open. A rejection,
   timeout, or failed check before acceptance restores TEST. After acceptance,
   complete the accepted transition rather than reversing it.

## Failure and recovery

If the SSH session or host dies mid-cutover, leave other deploys alone and run:

```sh
sudo bash deployment/ops/one-shot/20261206-toss-live-cutover.sh --undo
```

The installer restores the original env byte-for-byte and uses the deploy
journal to restore the exact original container. It verifies the old container
and its TEST keys. If the journal already records owner acceptance, undo only
finishes opening checkout and cleaning up its journal. If the marker is gone
and only an accepted journal remains, use `sudo sophomores-deploy-recover production`
to finish cleanup. If rollback cannot be verified,
leave the marker in place, escalate to Courtney, and do not start another deploy.
Do not delete the backup or journal to force progress.

Restoring TEST does **not** cancel any real charge. Reconcile every LIVE payment
and in-flight attempt from the window against the ledger and Toss console as in
step 4, even if the cutover is rejected. If capture or refund was
ambiguous, retain the order reference privately and have the owner reconcile it
in the Toss LIVE dashboard. The TEST app cannot reconcile a live-key attempt;
do not rebind it, issue another charge, or assume a refund was made. This also
applies to any other live order placed during the window. Once accepted, a
later return to TEST is a separate attended change, not `--undo`.
