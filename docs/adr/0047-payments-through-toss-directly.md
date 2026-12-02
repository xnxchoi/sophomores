# ADR-0047: Payments go through Toss Payments directly, not PortOne

**Date**: 2026-12-02
**Status**: accepted (owner, 2026-12-02). Supersedes the PortOne parts of ADR-0009, ADR-0011 and ADR-0023.
**Deciders**: owner

## Context

Checkout, settlement and refunds were built on PortOne, a payment gateway aggregator that sits in front of Korean
payment providers. Preview ran it in test mode, and the PortOne merchant application was still open. On 2 Dec the
owner, verbatim: "Oh, and we're not going to use portone, we're going with Toss Payments directly". He gave no further
reason; none is recorded here.

## Decision

We take payments through Toss Payments' own API and SDK, with no aggregator. The server confirms every payment with the
exact amount before an order settles. Refunds are Toss cancels, and the PortOne code and settings are removed.

## Alternatives Considered

### Keep PortOne in front of Toss
- **Pros**: already built; one adapter could later reach other providers.
- **Cons**: one more party, contract and webhook format between us and the money.
- **Why not**: the owner chose Toss directly (2 Dec).

## Consequences

### Positive
- One provider to integrate, test and reconcile against.
- The checkout rules carry over unchanged: one order per settlement even when it is reported twice, an exact-amount
  mismatch is refused, a resumed attempt reuses its order ID, and a refund cancels the dependent key once (ADR-0009).

### Negative
- The PortOne adapter, its tests and its preview settings are replaced, not reused.
- Switching provider later means a new integration, not a setting change.

### Risks
- Toss's webhook and confirm contracts differ from PortOne's. The mechanism lane checks them against Toss's current
  docs, not memory, and proves the checkout rules again on a local build before preview.
