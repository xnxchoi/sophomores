# Toss cutover: legacy payment disposition and rehearsal

This is a local proof procedure, not authority to enable Toss, contact a provider, migrate a shared database, or deploy.

## Before enabling live payments

1. Stop new PortOne payment starts without treating an absent redirect as a failure. Under the prior application, inventory all legacy attempts with an open reservation, a linked awaiting-transfer order, any review/conflict, or an unacknowledged reconciliation action. Compare each candidate with its exact order, reservation and ledger tuple. Preserve the pending amount, ownership and links.
2. Use the prior approved workflow for local TEST inspection retirement only with the exact eligibility, unlinked reservation and durable evidence it requires. Do not retire a live attempt on a timeout, a generic not-found response, or a missing order. Keep linked transfers on the existing local transfer path: reconcile the bank receipt, let an unpaid transfer expire under its recorded terms, or hold a late/ambiguous receipt for staff review.
3. Before switching, identify every historical PortOne-funded order that can still be refunded, plus every pending refund, chargeback and unresolved live attempt. Complete or close cases under the prior approved workflow, or have the owner approve a named legacy operator with the original provider access, a separate runbook and an independently verified way to record the disposition locally. Do not treat retaining a prior image as equivalent to an operational refund path. Leave live off if any case has no safe owner or proven disposition. This candidate adds no legacy provider action.
4. Preserve an export and a reviewed disposition receipt (exact candidate, read timestamps, scoped counts, owner/reviewer, unresolved case references and owners). The separately approved deployment operator may set `TOSS_LEGACY_CUTOVER=reviewed` only from that receipt. The application blocks normal live configuration without it. This setting is an operator attestation, not a substitute for the inventory, merchant/catalogue acceptance or further release approval. Newly discovered legacy cases still retain local holds; never send them to Toss.

## Disposable proof

Run only at NORMAL kernel pressure and with at least 10 GiB guard headroom, from this worktree with no existing guard job. The harness starts a private Unix-socket PostgreSQL server, uses synthetic credentials, rejects external sockets in Node, and checks server ownership before migration. It does not use a shared database or bind a TCP port.

```sh
rtk proxy env TOSS_MIGRATION_REHEARSAL=synthetic-disposable python3 scripts/resource-guard.py --max-gib 4 --min-headroom-gib 10 --timeout 900 --log /tmp/sphmrs-toss-chain.log -- python3 tests/commerce/payments/toss-migration-rehearsal.py --registered
```

- The default invocation (without `--registered`) is **DDL smoke only** on a toy schema.
- The registered harness is drafted to run the repository's migration chain from the pinned predecessor, compare the prior application's receipt and transaction reads before and after upgrade and pre-write rollback, then use the candidate's reservation, reconciliation, settlement, receipt and replay paths with synthetic evidence. It checks down refusal after a durable Toss write. Keep the guarded receipt and cleanup evidence. It is not a browser walkthrough, an end-to-end provider check, a crash-recovery test or production rollback proof.
- Before a Toss write, the prerelease rollback may use the prior application with provider starts still disabled and keep the additive schema, or use reviewed down. The enum additions intentionally remain after down. After a Toss write, use a payment-preserving recovery plan; do not run down, reopen PortOne selling, or declare an image-only rollback safe. Obtain separate approval before any non-fixture action.

## Pre-live checklist

- Close the checkout approval race in `src/lib/commerce/payments/admission.ts`: the local reservation eligibility locks are released before the Toss approval POST. Prove the behavior if shared-event opt-in or the ticket target changes during that interval. The disposable rehearsal covers changes before preflight, not concurrent changes during approval.
- Verify the actual Toss Quick Open merchant profile and MID, and obtain Toss's eligibility decision for the existing catalogue. Keep the owner-approved all-editions scope; FAQ examples such as advance payment and NFTs do not classify any edition or authorize hiding features.
- Have the owner configure the approved Toss TEST widget key pair securely for the controlled, no-real-charge browser journey. Account access for the reviewer is tracked separately in `task_440ccb4753be`. Capture the payment-path PPT from the verified journey, not a fixture or a mock.
- Keep LIVE keys disabled until the owner approves live readiness, legacy disposition, and execution separately. Only the authorized operator may use the approved LIVE key pair after those gates. Use an exact-main deployment artifact; branch verification is not release or deployment approval.
- Measure migration lock duration on a representative populated database before live use. Preview's small table is not a production bound: constraint validation and both non-concurrent index builds hold `ACCESS EXCLUSIVE` on `transactions` until commit.
