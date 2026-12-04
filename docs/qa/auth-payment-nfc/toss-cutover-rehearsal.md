# Toss cutover: legacy payment disposition and rehearsal

This is a local proof procedure, not authority to enable Toss, contact a provider, migrate a shared database, or deploy.

## Preview and historical records

- The owner confirmed there are no real PortOne-paid orders. Toss startup and checkout no longer require a historical disposition attestation. Existing historical readers are unchanged; never send a PortOne identifier to Toss.
- Missing or invalid Toss settings leave the app running with checkout unavailable. A sandbox accepts only a TEST widget key pair, including Toss's published documentation keys, without a separate key pin. The genuine TEST response exercises local order settlement, receipt and matching-key refund, but does not represent real funds or authorize live order email or key issuance.
- A later cleanup can retire PortOne-only transaction parsers and receipt/result/pending branches, inspection retirement and cutover tooling, provider-specific schema columns and predecessor-only fixtures once their callers and stored data have been checked. Keep the order's frozen contract version and actual provider identity.

## Disposable proof

Run only at NORMAL kernel pressure and with at least 10 GiB guard headroom, from this worktree with no existing guard job. The harness starts a private Unix-socket PostgreSQL server, uses synthetic credentials, rejects external sockets in Node, and checks server ownership before migration. It does not use a shared database or bind a TCP port.

```sh
rtk proxy env TOSS_MIGRATION_REHEARSAL=synthetic-disposable python3 scripts/resource-guard.py --max-gib 4 --min-headroom-gib 10 --timeout 900 --log /tmp/sphmrs-toss-chain.log -- python3 tests/commerce/payments/toss-migration-rehearsal.py --registered
```

- The default invocation (without `--registered`) is **DDL smoke only** on a toy schema.
- The registered harness is drafted to run the repository's migration chain from the pinned predecessor, compare the prior application's receipt and transaction reads before and after upgrade and pre-write rollback, then use the candidate's reservation, reconciliation, settlement, receipt and replay paths with synthetic evidence. Its post-write check exercises only the original Toss migration's down, not the key-fingerprint migration's down. Keep the guarded receipt and cleanup evidence. It is not a browser walkthrough, an end-to-end provider check, a crash-recovery test or production rollback proof.
- Before a Toss write, the prerelease rollback may use the prior application with provider starts still disabled and keep the additive schema, or use reviewed down. The enum additions intentionally remain after down. After a Toss write, use a payment-preserving recovery plan; do not run down, reopen PortOne selling, or declare an image-only rollback safe. Obtain separate approval before any non-fixture action.

The checkout preflight holds reservation locks through the bounded Toss approval
POST (`f781a0bed`, `b35a0afaf`). The disposable rehearsal checks that the reserved
product lock stays held during approval, preflight contention sends no POST, and
a lost approval response releases the locks and can recover without a second
POST. It also checks that a disabled opt-in or changed ticket target detected in
preflight refuses approval. The locks do not span read-back or a deployment;
this does not prove behavior across a settings change during a process restart.

The guarded registered rehearsal passed on landed revision `d55c9a154`, including
the approval checks, bounded re-check, and expiry of verified stale card holds.
The run used synthetic evidence and a disposable database; it did not start the
timer or contact Toss.

## Pre-live checklist

The preview-only commerce seed publishes marked test policy text from the draft
with the seed date, enables the four publication approvals, sets KR shipping,
and fills the five Edition I products with a KRW 3,000 fee and “Ships 18 Dec”
dispatch. It uses the existing seller disclosure without changing seller facts.
For real sales, the owner approves the final Terms, Privacy and Refund policies,
actual shipping fee and dispatch, and the publication, product, fulfillment and
retention approvals. The preview seed is not run against production.

- Verify the actual Toss Quick Open merchant profile and MID, and obtain Toss's eligibility decision for the existing catalogue. Keep the owner-approved all-editions scope; FAQ examples such as advance payment and NFTs do not classify any edition or authorize hiding features.
- Exercise the key-fingerprint migration's down against a pinned attempt and verify that it refuses without changing the fingerprint or payment records. The registered rehearsal checks chronological ordering without assuming adjacency, but its post-write check exercises only the older Toss migration.
- The real preview payment journey has not been browser-tested. With the approved Toss TEST widget keys, run a controlled, no-real-charge browser checkout through the Toss card window and order result, then verify refund and replay. Account access for the reviewer is tracked separately in `task_440ccb4753be`. Capture the payment-path PPT from the verified journey, not a fixture or a mock.
- Keep LIVE keys disabled until the owner approves live readiness and execution separately. Only the authorized operator may use the approved LIVE key pair after those gates. Use an exact-main deployment artifact; branch verification is not release or deployment approval.
- Measure migration lock duration on a representative populated database before live use. Preview's small table is not a production bound: constraint validation and both non-concurrent index builds hold `ACCESS EXCLUSIVE` on `transactions` until commit.

## Payment re-check runner

A sibling tick uses the existing job runner image, not the key-grant tick or
its signer. The operator can schedule `node --import tsx scripts/payment-recheck-tick.ts`
every minute with the app's normal database and Toss settings after a separate
deployment approval. The command runs one bounded batch; it does not install a
timer. Stop the timer to roll back operation without reverting settled orders.

- The persisted cursor walks only unlinked pending or processing card attempts
  under the exact configured Toss key pair. A PostgreSQL session lock excludes
  overlapping ticks, and the existing reconciliation ledger meters provider reads.
- An attempt becomes due after the existing 30-minute escalation bound.
  The tick never sends an approval POST. Exact paid evidence uses the same
  finalizer as the webhook; exact failed evidence retires the attempt under
  the same ledger and reservation fences.
- After the existing 24-hour lifetime, two typed not-found reads can release
  a hold only when there is no evidence that ordinary approval work could have
  reached Toss. Generic errors, open authorization, foreign or contradictory
  evidence do not release stock. An unresolved approval stays held for review.
  See [Toss webhook states](https://docs.tosspayments.com/en/webhooks) and the
  [payment-by-order-ID contract](https://docs.tosspayments.com/guides/v2/get-started/llms-quick-reference).
- This adds no database schema or runtime attestation flag. The synthetic chain
  is not approval to run the timer against preview or production.
