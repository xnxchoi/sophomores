import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { PayloadRequest } from 'payload'
import { commerceSnapshotHash } from '../../../src/lib/commerce/snapshot-hash'
import { createPendingEndpoint } from '../../../src/lib/commerce/payments/pending'
import { pendingPaidScope } from '../../../src/lib/commerce/payments/accounting'

const customerID = '91b6495b-479b-4306-98f1-83b729807aea'
const otherID = '91b6495b-479b-4306-98f1-83b729807aeb'
const productID = '91b6495b-479b-4306-98f1-83b729807aec'
const cartID = '91b6495b-479b-4306-98f1-83b729807aed'
const row = (id = '91b6495b-479b-4306-98f1-83b729807aee') => ({ id, customer: customerID, cart: cartID,
  amount: 12345, currency: 'KRW', status: 'pending', commerceReviewHold: false, commerceResolutionConflict: false, paymentMethod: 'toss',
  items: [{ product: productID, quantity: 1 }], toss: { paymentID: id.replaceAll('-', ''), snapshotHash: 'a'.repeat(64),
    prepareKey: 'private-attempt-key', snapshot: { orderName: 'PREVIEW Premium edition', shippingAddress: { addressLine1: 'private address' } } },
  customerEmail: 'private@example.com' })
function fixture(url = 'http://localhost:3000/api/payments/toss/pending', docs = [row()],
  ledger: { scope: string; state: unknown }[] = []) {
  let finds = 0
  let query: unknown
  const req = Object.assign(new Request(url, { headers: { 'sec-fetch-site': 'same-origin' } }), {
    user: { id: customerID, collection: 'users' }, payload: { find: async (input: { collection: string; where?: { scope?: { equals?: string } } }) => {
      finds++
      if (input.collection === 'commerce-reconciliations') {
        const matches = ledger.filter(record => record.scope === input.where?.scope?.equals)
        return { docs: matches, totalDocs: matches.length }
      }
      query = input
      return { docs }
    } },
  }) as unknown as PayloadRequest
  return { req, finds: () => finds, query: () => query }
}

test('a historical pending attempt remains visible as review-only, without exposing provider internals', async () => {
  const { toss, ...existing } = row()
  const legacy = { ...existing, paymentMethod: 'portone', portone: { ...toss, channelKey: 'private-old-channel' } }
  const f = fixture(undefined, [legacy as unknown as ReturnType<typeof row>])
  const result = await createPendingEndpoint(async () => customerID).handler(f.req)
  assert.equal(result.status, 200)
  const { attempts } = await result.json()
  assert.equal(attempts.length, 1)
  assert.equal(attempts[0].legacyProvider, true)
  assert.equal(attempts[0].reviewHold, true)
  assert.equal(attempts[0].paymentID, toss.paymentID)
  assert.equal(JSON.stringify(attempts).includes('private-old-channel'), false)
})

test('discovery returns every bounded own pending/processing/held attempt with an explicit non-PII projection', async () => {
  const paid = row()
  const second = { ...row('91b6495b-479b-4306-98f1-83b729807aef'), status: 'processing' }
  const held = { ...row('91b6495b-479b-4306-98f1-83b729807af0'), status: 'succeeded', commerceReviewHold: true }
  const foreign = { ...row('91b6495b-479b-4306-98f1-83b729807af1'), customer: otherID }
  const f = fixture(`http://localhost:3000/api/payments/toss/pending?productID=${productID}`, [paid, second, held, foreign], [
    { scope: pendingPaidScope(paid.id), state: {
      identity: { transactionID: paid.id, paymentID: paid.toss.paymentID, customerID, cartID, snapshotHash: paid.toss.snapshotHash, startedAt: 1 },
      eventID: 'private-proof', recordedAt: 2,
    } },
  ])
  const result = await createPendingEndpoint(async () => customerID).handler(f.req)
  assert.equal(result.status, 200)
  const data = await result.json()
  assert.equal(data.attempts.length, 3)
  assert.deepEqual(Object.keys(data.attempts[0]).sort(), ['transactionID', 'paymentID', 'cartID', 'productID', 'quantity', 'totalAmount', 'currency', 'status', 'reviewHold', 'resolutionConflict', 'orderName', 'refundTerms', 'paidPending'].sort())
  assert.equal(data.attempts[0].paidPending, true)
  assert.equal(data.attempts[1].paidPending, undefined)
  // Only the frozen order name leaves the snapshot; the address and keys stay private.
  assert.equal(data.attempts[0].orderName, 'PREVIEW Premium edition')
  // A snapshot that names no product the refund policy knows is not refundable; only the derived terms leave.
  assert.deepEqual(data.attempts[0].refundTerms, { kind: 'none', reason: 'not-refundable-product' })
  assert.equal(JSON.stringify(data).includes('private'), false)
  assert.equal(JSON.stringify(data).includes(otherID), false)
  assert.equal(data.attempts[2].reviewHold, true)
  assert.equal(JSON.stringify(f.query()).includes(customerID), true)
  // One membership allowance per account: discovery is never narrowed by product.
  assert.equal(JSON.stringify(f.query()).includes('items.product'), false)
  assert.equal(result.headers.get('cache-control'), 'private, no-store')
})

test('terminal held transactions remain history rather than unresolved checkout attempts', async () => {
  const terminal = ['failed', 'cancelled', 'refunded'].map((status) => ({ ...row(), status, commerceReviewHold: true }))
  const f = fixture(undefined, terminal)
  const result = await createPendingEndpoint(async () => customerID).handler(f.req)
  assert.equal(result.status, 200)
  assert.deepEqual((await result.json()).attempts, [])
})

test('terminal payment resolution conflicts stay discoverable until manual resolution', async () => {
  const f = fixture(undefined, [{ ...row(), status: 'failed', commerceReviewHold: true, commerceResolutionConflict: true }])
  const result = await createPendingEndpoint(async () => customerID).handler(f.req)
  assert.equal(result.status, 200)
  const data = await result.json()
  assert.equal(data.attempts.length, 1)
  assert.equal(data.attempts[0].resolutionConflict, true)
})

test('anonymous and mismatched canonical users cannot read the ledger', async () => {
  for (const canonical of [null, otherID]) {
    const f = fixture()
    const result = await createPendingEndpoint(async () => canonical).handler(f.req)
    assert.equal(result.status, 403)
    assert.equal(f.finds(), 0)
    assert.equal(JSON.stringify(await result.json()).includes('private'), false)
  }
})

test('unknown, duplicate, malformed and foreign lookup query input never reaches storage', async () => {
  for (const query of ['customerID=' + otherID, 'paymentID=abc', 'productID=bad', 'productID=',
    `productID=${productID}&productID=${productID}`, `productID=${productID}&secret=leak`]) {
    const f = fixture('http://localhost:3000/api/payments/toss/pending?' + query)
    assert.equal((await createPendingEndpoint(async () => customerID).handler(f.req)).status, 400)
    assert.equal(f.finds(), 0)
  }
})


test('fresh browser discovery retains an exact retired attempt with an authenticated Paid review case', async () => {
  const f = fixture()
  const terminal = { ...row(), status: 'failed' }
  const snapshot = { version: 1 as const, customerID, cartID, productID, releaseID: "membership" as const, accountLimit: 1, eventID: 'event', quantity: 1,
    currency: 'KRW' as const, unitAmount: terminal.amount, shippingAmount: 0, totalAmount: terminal.amount,
    orderName: 'Fixture', productVersion: 'v1', eventVersion: 'v1', shippingAddress: {
      country: 'KR' as const, recipientName: 'Fixture', phone: '01012345678', postalCode: '01234', addressLine1: 'private address',
    } }
  const snapshotHash = commerceSnapshotHash(snapshot)
  const caseScope = 'reconciliation-paid-review:' + terminal.id
  const ledger = { scope: caseScope, state: { identity: {
    transactionID: terminal.id, paymentID: terminal.toss.paymentID, customerID, cartID, snapshotHash, startedAt: 1,
  }, eventID: 'signed-event', reason: 'budget-stop', recordedAt: 2 } }
  const payload = f.req.payload
  payload.find = (async (args: Parameters<typeof payload.find>[0]) => {
    // Only the case list matches; this attempt has no verified-cancellation disposition.
    const docs = args.collection === 'commerce-reconciliations' ? JSON.stringify(args.where).includes('reconciliation-paid-review:') ? [ledger] : []
      : JSON.stringify(args.where).includes(terminal.id) ? [{ ...terminal, toss: { ...terminal.toss, prepareKey: 'a'.repeat(64), snapshot, snapshotHash, clientKey: 'test_gck_FAKEONLY001', paymentMode: 'test' } }] : []
    return { docs, totalDocs: docs.length }
  }) as typeof payload.find
  const result = await createPendingEndpoint(async () => customerID).handler(f.req)
  assert.equal(result.status, 200)
  const data = await result.json()
  assert.equal(data.attempts.length, 1)
  assert.equal(data.attempts[0].transactionID, terminal.id)
  assert.equal(data.attempts[0].reviewHold, true)
  assert.equal(data.attempts[0].status, 'failed')
  assert.equal(JSON.stringify(data).includes('signed-event'), false)
  assert.equal(JSON.stringify(data).includes('private address'), false)

  Object.defineProperty(f.req, 'url', { value: `http://localhost:3000/api/payments/toss/pending?productID=${otherID}` })
  const otherProduct = await createPendingEndpoint(async () => customerID).handler(f.req)
  assert.equal(otherProduct.status, 200)
  // One membership allowance per account: the case blocks every product, so it stays visible.
  assert.equal((await otherProduct.json()).attempts[0].transactionID, terminal.id)

  // A broken case-to-row binding is unavailable, never a clean empty ledger.
  ledger.state.identity.snapshotHash = 'b'.repeat(64)
  assert.equal((await createPendingEndpoint(async () => customerID).handler(f.req)).status, 503)
})

test('each attempt carries the refund terms of its frozen snapshot; a guest ticket reads its event once, open or closed', async () => {
  const eventID = '91b6495b-479b-4306-98f1-83b729807b00'
  const day = 24 * 60 * 60 * 1000
  const snapshotted = (id: string, snapshot: Record<string, unknown>) => { const value = row(id); return { ...value, toss: { ...value.toss, snapshot: { orderName: 'PREVIEW', ...snapshot } } } }
  const docs = [
    snapshotted('91b6495b-479b-4306-98f1-83b729807b01', { version: 3, kind: 'guest-ticket-v1', eventID }),
    snapshotted('91b6495b-479b-4306-98f1-83b729807b02', { version: 3, kind: 'guest-ticket-v1', eventID }),
    snapshotted('91b6495b-479b-4306-98f1-83b729807b03', { version: 2, eventID: null, editionEntitlements: { membershipSignet: false, freeLaunchTicket: false } }),
    snapshotted('91b6495b-479b-4306-98f1-83b729807b04', { version: 2, eventID, editionEntitlements: { membershipSignet: true, freeLaunchTicket: true } }),
  ]
  for (const [startsIn, expected] of [[4 * day, 'until'], [2 * day, 'closed']] as const) {
    const partIStartsAt = new Date(Date.now() + startsIn).toISOString()
    let eventReads = 0
    const req = Object.assign(new Request('http://localhost:3000/api/payments/toss/pending', { headers: { 'sec-fetch-site': 'same-origin' } }), {
      user: { id: customerID, collection: 'users' }, payload: {
        find: async (input: { collection: string }) => input.collection === 'commerce-reconciliations' ? { docs: [], totalDocs: 0 } : { docs },
        findByID: async (input: { collection: string; id: string; select?: unknown }) => {
          assert.equal(input.collection, 'commerce-events'); assert.equal(input.id, eventID); assert.deepEqual(input.select, { partIStartsAt: true })
          eventReads++
          return { id: eventID, partIStartsAt }
        } },
    }) as unknown as PayloadRequest
    const result = await createPendingEndpoint(async () => customerID).handler(req)
    assert.equal(result.status, 200)
    const terms = (await result.json()).attempts.map((attempt: { refundTerms: unknown }) => attempt.refundTerms)
    const cutoffAt = new Date(new Date(partIStartsAt).getTime() - 3 * day).toISOString()
    assert.deepEqual(terms, [{ kind: expected, cutoffAt }, { kind: expected, cutoffAt },
      { kind: 'refundable' }, { kind: 'none', reason: 'personalised-edition' }])
    assert.equal(eventReads, 1)
  }
})

test('current refund terms are re-derived from the clock and the event start: crossing the cutoff, or a moved start, changes them', async () => {
  const { currentRefundTerms, sameRefundTerms } = await import('../../../src/lib/commerce/payments/refund-terms')
  const eventID = '91b6495b-479b-4306-98f1-83b729807b10'
  const day = 24 * 60 * 60 * 1000
  let partIStartsAt = '2026-12-11T10:00:00.000Z'
  const req = { payload: { findByID: async () => ({ id: eventID, partIStartsAt }) } } as unknown as PayloadRequest
  const guest = { version: 3, kind: 'guest-ticket-v1', eventID }
  const cutoff = Date.parse(partIStartsAt) - 3 * day
  const shown = await currentRefundTerms(req, guest, cutoff - 1)
  assert.deepEqual(shown, { kind: 'until', cutoffAt: '2026-12-08T10:00:00.000Z' })
  assert.equal(sameRefundTerms(shown, await currentRefundTerms(req, guest, cutoff - 1)), true)
  // The cutoff passes while the page is open.
  const crossed = await currentRefundTerms(req, guest, cutoff)
  assert.deepEqual(crossed, { kind: 'closed', cutoffAt: '2026-12-08T10:00:00.000Z' })
  assert.equal(sameRefundTerms(shown, crossed), false)
  // The event start moves a day later.
  partIStartsAt = '2026-12-12T10:00:00.000Z'
  const moved = await currentRefundTerms(req, guest, cutoff - 1)
  assert.deepEqual(moved, { kind: 'until', cutoffAt: '2026-12-09T10:00:00.000Z' })
  assert.equal(sameRefundTerms(shown, moved), false)
  // Nothing shown is never the same as anything.
  assert.equal(sameRefundTerms(undefined, moved), false)
})
