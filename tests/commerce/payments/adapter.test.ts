import { tossKeyFingerprint } from '../../../src/lib/commerce/toss/config'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { PayloadRequest } from 'payload'
import { createTossAdapter, parseHistoricalPaymentTransaction, parsePaymentTransaction, paymentRequest, type PaymentTransaction } from '../../../src/lib/commerce/payments/adapter'
import { reconcileProviderPayment } from '../../../src/lib/commerce/payments/endpoints'
import { isFundedPayment } from '../../../src/lib/commerce/payment-funding'
import { commerceSnapshotHash } from '../../../src/lib/commerce/snapshot-hash'
import { inPaymentTransaction } from '../../../src/lib/commerce/_shared/transaction'
import { nativeTransactionFixture } from '../core/native-transaction-fixture'
import { installAccounting } from './admission-fixture'
import { runReconciliation, settleIfProviderPaid, withBrowserReturn } from '../../../src/lib/commerce/payments/admission'
import { tossWindowRequestSchema } from '../../../src/lib/commerce/toss/browser'

const transactionID = '91b6495b-479b-4306-98f1-83b729807aea'
const paymentID = transactionID.replaceAll('-', '')
const snapshot = { version: 1 as const, customerID: 'customer-1', cartID: 'cart-1',
  productID: 'product-1', releaseID: 'membership' as const, accountLimit: 1, eventID: 'event-1', quantity: 1,
  currency: 'KRW' as const, unitAmount: 45000, shippingAmount: 0, totalAmount: 45000,
  orderName: 'Physical product', productVersion: 'v1', eventVersion: 'v1',
  shippingAddress: { country: 'KR' as const, recipientName: 'Recipient', phone: '01012345678', postalCode: '01234', addressLine1: 'Address' } }
const config = { mode: "live" as const, origin: 'https://shop.example.invalid',
  clientKey: 'live_gck_FAKEONLY001', secretKey: 'live_gsk_FAKEONLY002', localTestCheckout: false }

test('cutover admits owner and reviewer and refuses another member at LIVE prepare before any ledger work', async () => {
  const previous = process.env.TOSS_LIVE_CUTOVER_MEMBER_IDS
  const reviewerID = "reviewer-1"
  process.env.TOSS_LIVE_CUTOVER_MEMBER_IDS = [snapshot.customerID, reviewerID].join(",")
  try {
    const adapter = createTossAdapter({ config })
    const start = async (id: string) => adapter.initiatePayment({
      req: { user: { id, collection: 'users' }, data: { attemptID: 'malformed-on-purpose' } },
    } as unknown as Parameters<typeof adapter.initiatePayment>[0])
    await assert.rejects(start('different-member'), { message: 'Purchasing is not open', status: 409 })
    // Both listed members reach normal attempt validation, not the cutover refusal.
    for (const id of [snapshot.customerID, reviewerID]) await assert.rejects(start(id), { name: 'ZodError' })
  } finally {
    if (previous === undefined) delete process.env.TOSS_LIVE_CUTOVER_MEMBER_IDS
    else process.env.TOSS_LIVE_CUTOVER_MEMBER_IDS = previous
  }
})

async function fixture(inventory = 1, settleWhileLocking = false, admitted = true) {
  let finalized = 0
  let providerCalls = 0
  const row: PaymentTransaction = { id: transactionID, checkoutMethod: 'card', status: 'pending', order: null, customer: snapshot.customerID, cart: snapshot.cartID,
    amount: snapshot.totalAmount, currency: 'KRW', paymentMethod: 'toss', items: [{ product: snapshot.productID, quantity: 1 }],
    commerceReviewHold: false, commerceResolutionConflict: false,
    toss: { paymentID, prepareKey: 'a'.repeat(64), snapshot: structuredClone(snapshot), snapshotHash: commerceSnapshotHash(snapshot),
      clientKey: config.clientKey, paymentMode: config.mode, keyFingerprint: tossKeyFingerprint(config) } }
  const req = { transactionID: 'real-db-session', user: { id: snapshot.customerID, collection: 'users' }, data: {},
    payload: { findByID: async ({ collection }: { collection: string }) => {
      if (collection !== 'products') return row
      if (settleWhileLocking) { row.status = 'succeeded'; row.order = '91b6495b-479b-4306-98f1-83b729807aeb' }
      return { id: snapshot.productID, inventory, reservedQuantity: 1 }
    },
      find: async ({ collection }: { collection: string }) => ({ docs: collection === 'orders' ? [] : collection === 'commerce-allowances'
        ? [{ id: 'allowance-1', customer: snapshot.customerID, releaseID: 'membership' }] : [{ id: 'reservation-1', attemptID: transactionID, customer: snapshot.customerID, product: snapshot.productID,
        event: snapshot.eventID, releaseID: snapshot.releaseID, quantity: snapshot.quantity,
        snapshotHash: commerceSnapshotHash(snapshot), state: 'reserved' }] }),
      db: { name: 'postgres', sessions: { 'real-db-session': { db: { execute: async () => undefined } } },
        findOne: async () => {
          if (settleWhileLocking) { row.status = 'succeeded'; row.order = '91b6495b-479b-4306-98f1-83b729807aeb' }
          return { id: snapshot.productID, inventory, reservedQuantity: 1 }
        } } } } as unknown as PayloadRequest
  const adapter = createTossAdapter({ config,
    getPayment: async () => { providerCalls++; return { id: paymentID,
      status: 'PAID', method: 'CARD', customer: { id: snapshot.customerID },
      currency: 'KRW', amount: { total: 45000, paid: 45000, cancelled: 0 }, disputes: [] } } })
  const native = await nativeTransactionFixture()
  native.adapter.findOne = req.payload.db.findOne
  req.payload.db = native.adapter as unknown as PayloadRequest['payload']['db']
  delete req.transactionID
  if (admitted) await installAccounting(req, { transactionID, paymentID, customerID: snapshot.customerID, cartID: snapshot.cartID, snapshotHash: row.toss.snapshotHash }, true)
  const confirmUnwrapped = async () => adapter.confirmOrder({ data: { transactionID, paymentID, cartID: snapshot.cartID }, req,
    finalizeOrder: async () => { finalized++; return { id: 'order-1' } } })
  const confirm = () => inPaymentTransaction(req, confirmUnwrapped)
  return { req, row, confirm, confirmUnwrapped, finalized: () => finalized, providerCalls: () => providerCalls }
}

test('exact paid evidence with a non-card or missing method never reaches finalization', async () => {
  for (const method of ['TRANSFER', undefined]) {
    const f = await fixture()
    const response = await settleIfProviderPaid(f.req, paymentID, async () => assert.fail('Not a card settlement'), {
      config,
      getPayment: async () => ({ id: paymentID, status: 'PAID', method, customer: { id: snapshot.customerID },
        currency: 'KRW', amount: { total: snapshot.totalAmount, paid: snapshot.totalAmount, cancelled: 0 }, disputes: [] }),
    })
    assert.equal(response.status, 409)
    assert.deepEqual(await response.json(), { outcome: 'integrity-stop' })
  }
})

test('local review, succeeded and terminal admission stops do not dispatch provider or finalizer work', async () => {
  for (const state of ['held', 'succeeded', 'cancelled'] as const) {
    const f = await fixture(1, false, false)
    if (state === 'held') f.row.commerceReviewHold = true
    else f.row.status = state
    const response = await runReconciliation(f.req, { transactionID, paymentID, cartID: snapshot.cartID }, 'confirm',
      async () => { throw new Error('Local stop must not execute') }, { config })
    assert.equal(response.status, 409)
    assert.equal(f.providerCalls(), 0)
    assert.equal(f.finalized(), 0)
  }
  const f = await fixture(1, false, false)
  await assert.rejects(runReconciliation(f.req, { transactionID: '91b6495b-479b-4306-98f1-83b729807aeb', paymentID }, 'confirm',
    async () => Response.json({}), { config }), /Attempt mismatch/)
})

test('a historical PortOne receipt remains readable, but its row can never enter the Toss webhook', async () => {
  const f = await fixture()
  const { toss, ...row } = f.row
  const { clientKey: _tossKey, ...evidence } = toss
  const historical = { ...row, status: 'succeeded', paymentMethod: 'portone',
    portone: { ...evidence, storeID: 'fixture-old-store', channelKey: 'fixture-old-channel' } }
  f.req.payload.findByID = (async () => historical) as unknown as typeof f.req.payload.findByID
  const original = structuredClone(historical)
  assert.equal(parseHistoricalPaymentTransaction(historical, paymentID).portone.channelKey, 'fixture-old-channel')
  assert.throws(() => parsePaymentTransaction(historical, paymentID))
  const order = { id: 'fixture-order', status: 'processing', paymentProvider: 'portone', paymentMethod: 'card',
    paymentMode: 'live', paymentChannel: 'fixture-old-channel' }
  assert.equal(isFundedPayment(order, historical), true)
  assert.equal(isFundedPayment({ ...order, paymentProvider: 'toss' }, historical), false)
  let providerReads = 0
  const ignored = await reconcileProviderPayment(f.req, paymentID, { config,
    getPayment: async () => { providerReads++; return {} },
  })
  assert.deepEqual(await ignored.json(), { outcome: 'ignored' })
  assert.equal(providerReads, 0)
  assert.deepEqual(historical, original)
})

test('unwrapped confirmation requires the private native owner before provider work or writes', async () => {
  const f = await fixture()
  await assert.rejects(f.confirmUnwrapped(), /native transaction owner/)
  const borrowed = await f.req.payload.db.beginTransaction()
  assert.ok(borrowed)
  f.req.transactionID = borrowed
  try { await assert.rejects(f.confirmUnwrapped(), /native transaction owner/) }
  finally { await f.req.payload.db.rollbackTransaction(borrowed); delete f.req.transactionID }
  assert.equal(f.providerCalls(), 0)
  assert.equal(f.finalized(), 0)
})

test('payment request preserves the SDK customer and immutable snapshot shape without provider work', async () => {
  const f = await fixture()
  const before = structuredClone(f.row)
  const request = tossWindowRequestSchema.parse(paymentRequest(config, f.row, { email: 'member@example.com', name: 'Member' }))
  const expected = { clientKey: config.clientKey, customerKey: request.customerKey, orderId: paymentID,
    orderName: snapshot.orderName, amount: { value: snapshot.totalAmount, currency: snapshot.currency },
    successUrl: 'https://shop.example.invalid/shop/payment?result=success',
    failUrl: 'https://shop.example.invalid/shop/payment?result=fail',
    customerEmail: 'member@example.com', customerName: 'Member', metadata: { customerID: snapshot.customerID, transactionID } }
  assert.notEqual(request.customerKey, snapshot.customerID)
  assert.notEqual(request.customerKey, transactionID)
  assert.deepEqual(paymentRequest(config, f.row, { email: 'member@example.com', name: 'Member' }), expected)
  for (const name of [undefined, null, '']) {
    const { customerName: _customerName, ...withoutName } = expected
    assert.deepEqual(paymentRequest(config, f.row, { email: 'member@example.com', name }), withoutName)
  }
  assert.deepEqual(f.row, before)
  assert.equal(f.providerCalls(), 0)
  assert.equal(f.finalized(), 0)
})

test('wrong browser amount never calls Toss confirm, reads provider proof or invokes finalization', async () => {
  const f = await fixture()
  const noProvider = async () => { throw new Error('Unexpected provider call') }
  const response = await withBrowserReturn(f.req, { paymentKey: 'opaque-1', amount: 45001 }, () =>
    settleIfProviderPaid(f.req, paymentID, noProvider, { config, confirmPayment: noProvider, getPayment: noProvider }))
  assert.equal(response.status, 409)
  assert.deepEqual(await response.json(), { outcome: 'amount-mismatch' })
})

test('exact return confirms the stored amount with an attempt-specific key, then requires authoritative proof', async () => {
  const f = await fixture()
  let confirmed = 0
  let read = 0
  const execute = async () => assert.fail('Unfound payment must not finalize')
  const response = await withBrowserReturn(f.req, { paymentKey: 'opaque-1', amount: snapshot.totalAmount }, () =>
    settleIfProviderPaid(f.req, paymentID, execute, { config, confirmPayment: async (input, key) => {
      assert.deepEqual(input, { paymentKey: 'opaque-1', orderId: paymentID, amount: snapshot.totalAmount })
      assert.equal(key, `confirm:${transactionID}`)
      confirmed++
      return { outcome: 'refused', code: 'ALREADY_PROCESSED_PAYMENT' }
    }, getPayment: async () => ++read === 1 ? { id: paymentID, status: 'IN_PROGRESS', method: 'CARD', paymentKey: 'opaque-1',
      customer: { id: snapshot.customerID }, currency: 'KRW', amount: { total: snapshot.totalAmount, paid: 0, cancelled: 0 } }
      : { type: 'PAYMENT_NOT_FOUND' } }))
  assert.equal(confirmed, 1)
  assert.equal(read, 2)
  assert.equal(response.status, 202)
  assert.deepEqual(await response.json(), { outcome: 'local-unresolved' })
})

test('the owner can resume an exact card authorization after losing the return URL', async () => {
  const f = await fixture()
  const authority = { id: paymentID, status: 'IN_PROGRESS', method: 'CARD', paymentKey: 'opaque-recovered',
    customer: { id: snapshot.customerID }, currency: 'KRW', amount: { total: snapshot.totalAmount, paid: 0, cancelled: 0 } }
  let reads = 0
  let approvals = 0
  const response = await settleIfProviderPaid(f.req, paymentID, async () => Response.json({ outcome: 'settled' }), {
    config,
    getPayment: async () => ++reads === 1 ? authority : {
      ...authority, status: 'PAID', amount: { ...authority.amount, paid: snapshot.totalAmount }, disputes: [],
    },
    confirmPayment: async (input, key) => {
      assert.deepEqual(input, { paymentKey: authority.paymentKey, orderId: paymentID, amount: snapshot.totalAmount })
      assert.equal(key, `confirm:${transactionID}`)
      approvals++
      return { outcome: 'refused', code: 'ALREADY_PROCESSED_PAYMENT' }
    },
  })
  assert.equal(approvals, 1)
  assert.equal(reads, 2)
  assert.deepEqual(await response.json(), { outcome: 'settled' })
})

test('payment request still rejects missing, empty, malformed and null email via Zod', async () => {
  const f = await fixture()
  for (const customer of [{}, { email: undefined }, { email: '' }, { email: 'not-an-email' }]) {
    assert.throws(() => paymentRequest(config, f.row, customer), { name: 'ZodError' })
  }
  // Exercise a runtime-invalid external value without asserting it is a typed customer.
  assert.throws(() => Reflect.apply(paymentRequest, undefined, [config, f.row, { email: null }]), { name: 'ZodError' })
  assert.equal(f.providerCalls(), 0)
  assert.equal(f.finalized(), 0)
})

test('sold-out own reservation still verifies provider and invokes plugin finalizer once', async () => {
  const f = await fixture()
  const result = await f.confirm()
  assert.equal(result.transactionID, transactionID)
  assert.equal(result.orderID, 'order-1')
  assert.equal(f.finalized(), 1)
  assert.equal(f.providerCalls(), 1)
})

test('corrupted inventory below its own reservation cannot be decremented below zero', async () => {
  const f = await fixture(0)
  await assert.rejects(f.confirm())
  assert.equal(f.finalized(), 0)
})

test('duplicate confirmation rereads settled status before applying the pending inventory guard', async () => {
  const f = await fixture(0, true)
  await f.confirm()
  assert.equal(f.finalized(), 1)
})

test('caller-owned, foreign, changed and processing attempts cannot settle', async () => {
  for (const mutate of [
    (f: Awaited<ReturnType<typeof fixture>>) => { f.req.transactionID = 'invented-session' },
    (f: Awaited<ReturnType<typeof fixture>>) => { f.req.user = { id: 'other' } as PayloadRequest['user'] },
    (f: Awaited<ReturnType<typeof fixture>>) => { f.row.status = 'processing' },
    (f: Awaited<ReturnType<typeof fixture>>) => { f.row.toss.snapshot.totalAmount = 1 },
    (f: Awaited<ReturnType<typeof fixture>>) => { f.row.items[0].quantity = 2 },
  ]) {
    const f = await fixture()
    mutate(f)
    await assert.rejects(f.confirm())
    assert.equal(f.finalized(), 0)
  }
})
