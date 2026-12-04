import { tossKeyFingerprint } from '../../../src/lib/commerce/toss/config'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import type { Endpoint, PayloadRequest } from 'payload'
import { createAdapterEndpoints, isVerifiedCommerceWebhook, reconcileProviderPayment } from '../../../src/lib/commerce/payments/endpoints'
import { commerceSnapshotHash } from '../../../src/lib/commerce/snapshot-hash'
import { nativeTransactionFixture } from '../core/native-transaction-fixture'
import { installEndpointLedger } from './endpoint-ledger-fixture'
import { secureCommerceEndpoint } from '../../../src/lib/commerce/ecommerce'
import { attemptAccountingSchema, gateSchema, paidReviewScope, pendingPaidScope } from '../../../src/lib/commerce/payments/accounting'
import { createTossAdapter } from '../../../src/lib/commerce/payments/adapter'
import { paymentTransactionOutcome } from '../../../src/lib/commerce/_shared/transaction'
import { assertPurchaseWithoutPaidReview, PaymentReviewRequired } from '../../../src/lib/commerce/payments/review'

const transactionID = '91b6495b-479b-4306-98f1-83b729807aea'
const paymentID = transactionID.replaceAll('-', '')
const config = { mode: 'live' as const, origin: 'http://localhost:3000',
  clientKey: 'live_gck_FAKEONLY001', secretKey: 'live_gsk_FAKEONLY002', localTestCheckout: false }
const snapshot = { version: 1 as const, customerID: 'customer-1', cartID: 'cart-1', productID: 'product-1',
  releaseID: 'membership' as const, accountLimit: 1, eventID: 'event-1', quantity: 1, currency: 'KRW' as const, unitAmount: 100,
  shippingAmount: 0, totalAmount: 100, orderName: 'Physical product', productVersion: 'v1', eventVersion: 'v1',
  shippingAddress: { country: 'KR' as const, recipientName: 'Recipient', phone: '01012345678', postalCode: '01234', addressLine1: 'Address' } }

test('Paid webhook preserves four slots for a concurrent browser confirm', { timeout: 5000 }, async () => {
  const event = { eventType: 'PAYMENT_STATUS_CHANGED', data: { orderId: paymentID, status: 'CANCELED' } }
  let dispatched = 0
  let reads = 0
  let now = Date.now()
  const browserID = '91b6495b-479b-4306-98f1-83b729807aeb'
  const browserPaymentID = browserID.replaceAll('-', '')
  const browserSnapshot = { ...snapshot, customerID: 'other-buyer', cartID: '91b6495b-479b-4306-98f1-83b729807aec' }
  const paymentRow = (id: string) => {
    const saved = id === browserID ? browserSnapshot : snapshot
    return { id, createdAt: new Date(now).toISOString(), status: 'pending', customer: saved.customerID, cart: saved.cartID,
      amount: 100, currency: 'KRW', paymentMethod: 'toss', items: [{ product: saved.productID, quantity: 1 }],
      toss: { paymentID: id.replaceAll('-', ''), prepareKey: 'a'.repeat(64), snapshot: saved, snapshotHash: commerceSnapshotHash(saved),
        clientKey: config.clientKey, paymentMode: config.mode, keyFingerprint: tossKeyFingerprint(config) } }
  }
  const request = new Request('http://localhost:3000/api/payments/toss/webhooks', { method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(event) })
  const req = Object.assign(request, { user: null, data: undefined,
    payload: { find: async ({ collection, where }: { collection: string; where?: { attemptID?: { equals: string } } }) => {
      const id = where?.attemptID?.equals ?? transactionID
      const saved = id === browserID ? browserSnapshot : snapshot
      return { docs: collection === 'orders' ? [] : [collection === 'commerce-reservations'
        ? { id: 'reservation-1', attemptID: id, state: 'reserved', customer: saved.customerID, product: saved.productID,
          event: saved.eventID, releaseID: saved.releaseID, snapshotHash: commerceSnapshotHash(saved), quantity: 1 }
        : { id: 'allowance-1', customer: snapshot.customerID, releaseID: snapshot.releaseID }] }
    },
      db: { name: 'postgres', sessions: { 'webhook-db': { db: { execute: async () => undefined } } },
        findOne: async () => ({ id: snapshot.productID }), beginTransaction: async () => 'webhook-db',
        commitTransaction: async () => undefined, rollbackTransaction: async () => undefined },
      findByID: async ({ collection, id }: { collection: string; id: string }) => collection === 'users'
      ? { id: snapshot.customerID, email: 'member@example.com' }
      : paymentRow(id),
      config: { endpoints: [{ path: '/payments/toss/confirm-order', method: 'post', handler: async (same: PayloadRequest) => {
        dispatched++
        assert.equal(same === req, true)
        assert.equal(isVerifiedCommerceWebhook(same), true)
        assert.deepEqual(JSON.parse(await same.text!()), { transactionID, paymentID, cartID: snapshot.cartID })
        assert.equal(same.user?.id, snapshot.customerID)
        return Response.json({ orderID: 'order-1' })
      } }] } } }) as unknown as PayloadRequest
  const text = req.text
  const startedAt = now
  const native = await nativeTransactionFixture({ queryRows: (sql) => sql.includes('reconciliation_started')
    ? [{ reconciliation_started: String(startedAt) }]
    : sql.includes('reconciliation_locked') ? [{ reconciliation_locked: true }]
      : sql.includes('reconciliation_now') ? [{ reconciliation_now: String(now) }] : [] })
  native.adapter.findOne = req.payload.db.findOne
  req.payload.db = native.adapter as unknown as PayloadRequest['payload']['db']
  const ledger = installEndpointLedger(req)
  const gate = () => gateSchema.parse([...ledger.values()].find(row => row.scope === 'reconciliation-provider-global')?.state)
  let browserReads = 0
  const browserConfirm = secureCommerceEndpoint({ path: '/payments/toss/confirm-order', method: 'post', handler: () => assert.fail('Fixture does not settle') },
    async () => browserSnapshot.customerID, { config, getPayment: async ({ paymentId }) => {
      assert.equal(paymentId, browserPaymentID)
      assert.equal(gate().reservations[0]?.remaining, 4 - ++browserReads)
      return { id: browserPaymentID, status: 'IN_PROGRESS', currency: 'KRW', customer: { id: browserSnapshot.customerID },
        amount: { total: 100, paid: 0, cancelled: 0 }, disputes: [] }
    } })
  const endpoint = createAdapterEndpoints({ config,
    getPayment: async ({ paymentId }) => {
      assert.equal(paymentId, paymentID)
      reads++
      if (reads === 1) now += 1000
      if (reads === 2) {
        const active = attemptAccountingSchema.parse([...ledger.values()].find(row => row.scope === `reconciliation-attempt:${transactionID}`)?.state).active
        assert.equal(active?.notification, true)
        assert.equal(active?.remaining, 1, 'webhook still has follow-up work')
        assert.deepEqual(gate().reservations, [])
        const browser = Object.assign(new Request(config.origin + '/api/payments/toss/confirm-order', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ transactionID: browserID, paymentID: browserPaymentID, cartID: browserSnapshot.cartID }),
        }), { payload: req.payload, user: { id: browserSnapshot.customerID, collection: 'users' } }) as unknown as PayloadRequest
        const result = await browserConfirm.handler(browser)
        assert.equal(result.status, 202)
        assert.deepEqual(await result.json(), { outcome: 'local-unresolved' })
        assert.equal(browserReads, 2)
      }
      return { id: paymentID, status: 'PAID', method: 'CARD', customer: { id: snapshot.customerID },
        currency: 'KRW', amount: { total: 100, paid: 100, cancelled: 0 }, disputes: [] }
    } }).find((item) => item.path === '/webhooks')!
  const result = await endpoint.handler(req)
  assert.equal(result.status, 200, await result.clone().text())
  assert.equal(dispatched, 1)
  assert.equal(reads, 2)
  assert.equal(isVerifiedCommerceWebhook(req), false)
  assert.equal(req.user === null, true)
  assert.equal(req.data === undefined, true)
  assert.equal(req.text === text, true)
})

for (const rollbackUnknown of [false, true]) {
  test('official Paid confirmation handles a denied second debit with ' +
    (rollbackUnknown ? 'unknown rollback' : 'acknowledged rollback'), { timeout: 6000 }, async () => {
    const startedAt = Date.now()
    let now = startedAt
    let reads = 0
    const snapshotHash = commerceSnapshotHash(snapshot)
    const reservation = { attemptID: transactionID, snapshotHash, customer: snapshot.customerID, product: snapshot.productID,
      event: snapshot.eventID, releaseID: snapshot.releaseID, quantity: 1, state: 'reserved' }
    const row = { id: transactionID, status: 'pending', customer: snapshot.customerID, cart: snapshot.cartID,
      amount: 100, currency: 'KRW', paymentMethod: 'toss', items: [{ product: snapshot.productID, quantity: 1 }],
      toss: { paymentID, prepareKey: 'a'.repeat(64), snapshot, snapshotHash,
        clientKey: config.clientKey, paymentMode: config.mode, keyFingerprint: tossKeyFingerprint(config) } }
    const native = await nativeTransactionFixture({
      ...(rollbackUnknown ? { rollbackError: new Error('Synthetic missing rollback acknowledgement') } : {}),
      queryRows: sql => sql.includes('reconciliation_started') ? [{ reconciliation_started: String(startedAt) }]
        : sql.includes('reconciliation_locked') ? [{ reconciliation_locked: true }]
          : sql.includes('reconciliation_now') ? [{ reconciliation_now: String(now) }] : [],
    })
    const deps = { config, getPayment: async ({ paymentId }: { paymentId: string }) => {
      assert.equal(paymentId, paymentID)
      if (++reads === 1) now += 1000 // Route read debits the previous window. Freeze the next one after the first proof.
      return { id: paymentID, status: 'PAID', method: 'CARD', customer: { id: snapshot.customerID }, currency: 'KRW',
        amount: { total: 100, paid: 100, cancelled: 0 }, disputes: [] }
    } }
    const entry = createRequire(import.meta.url).resolve('@payloadcms/plugin-ecommerce')
    const { confirmOrderHandler } = await import(new URL('./endpoints/confirmOrder.js', pathToFileURL(entry)).href) as {
      confirmOrderHandler: (args: Record<string, unknown>) => Endpoint['handler']
    }
    const handler = confirmOrderHandler({ paymentMethod: createTossAdapter(deps), currenciesConfig: { defaultCurrency: 'KRW' } })
    const official = secureCommerceEndpoint({ path: '/payments/toss/confirm-order', method: 'post', handler },
      async () => assert.fail('Verified webhook cannot use browser authorization'), deps)
    const request = Object.assign(new Request(config.origin + '/api/payments/toss/webhooks', { method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ eventType: 'PAYMENT_STATUS_CHANGED', data: { orderId: paymentID } }),
    }), { user: null, context: {}, payload: { db: native.adapter, logger: native.req.payload.logger,
      find: async ({ collection }: { collection: string }) => collection === 'commerce-reservations'
        ? { docs: [reservation], totalDocs: 1 } : collection === 'transactions'
          ? { docs: [row], totalDocs: 1 } : { docs: [], totalDocs: 0 },
      findByID: async ({ collection }: { collection: string }) => collection === 'users'
        ? { id: snapshot.customerID, email: 'member@example.invalid' } : collection === 'carts' ? { id: snapshot.cartID } : row,
      config: { endpoints: [official] },
    } }) as unknown as PayloadRequest
    const ledger = installEndpointLedger(request)
    const endpoint = createAdapterEndpoints(deps).find(item => item.path === '/webhooks')!
    const result = await endpoint.handler(request)
    assert.equal(result.status, 503, await result.clone().text())
    assert.equal(reads, 2, 'no transport on denied in-transaction proof debit')
    const { active, last, ordinaryUsed } = attemptAccountingSchema.parse(
      [...ledger.values()].find(record => record.scope === `reconciliation-attempt:${transactionID}`)?.state)
    const reviewCase = [...ledger.values()].find(record => record.scope === paidReviewScope(transactionID))
    assert.equal(paymentTransactionOutcome(request), rollbackUnknown ? 'unknown' : 'rolled-back')
    assert.equal(ordinaryUsed, 1)
    if (rollbackUnknown) {
      assert.equal(active?.state, 'unknown')
      assert.ok(reviewCase)
    } else {
      assert.deepEqual(await result.json(), { outcome: 'rate-stop' })
      assert.equal(last?.outcome, 'completed')
      assert.equal(active, undefined)
      assert.equal(reviewCase, undefined)
      assert.ok([...ledger.values()].some(record => record.scope === pendingPaidScope(transactionID)))

      const buyer = { id: snapshot.customerID, collection: 'users' }
      const browser = () => Object.assign(new Request(config.origin + '/api/payments/toss/resume', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ transactionID, paymentID, cartID: snapshot.cartID }),
      }), { payload: request.payload, user: buyer }) as unknown as PayloadRequest
      const resume = createAdapterEndpoints({ config, getPayment: async () => assert.fail('Paid fence must stop Resume before lookup') },
        async () => buyer.id).find(item => item.path === '/resume')!
      assert.deepEqual(await (await resume.handler(browser())).json(), { outcome: 'review-required' })
      now += 3000
      let failureReads = 0
      const failed = await reconcileProviderPayment(browser(), paymentID, { config, getPayment: async () => {
        failureReads++
        return { id: paymentID, status: 'FAILED', currency: 'KRW', customer: { id: buyer.id },
          amount: { total: 100, paid: 0, cancelled: 0 }, disputes: [] }
      } }, undefined, true)
      assert.equal((await failed.json()).outcome, 'review-required')
      assert.equal(failureReads, 1, 'retirement must stop after the routing read')
      assert.equal(reservation.state, 'reserved')
      await assert.rejects(assertPurchaseWithoutPaidReview(browser(), snapshot), PaymentReviewRequired)
    }
  })
}

test('an invalid notification never receives the webhook capability', async () => {
  const req = Object.assign(new Request('http://localhost:3000/api/payments/toss/webhooks', { method: 'POST',
    headers: { 'content-type': 'application/json' }, body: '{}' }), { payload: {} }) as unknown as PayloadRequest
  const endpoint = createAdapterEndpoints({ config }).find((item) => item.path === '/webhooks')!
  assert.equal((await endpoint.handler(req)).status, 409)
  assert.equal(isVerifiedCommerceWebhook(req), false)
})

test('wrong origin and the retired webhook shape are refused before any Payload or provider access', async () => {
  const endpoint = createAdapterEndpoints({ config, getPayment: async () => assert.fail('Unexpected provider GET') })
    .find(item => item.path === '/webhooks')!
  const valid = { eventType: 'PAYMENT_STATUS_CHANGED', data: { orderId: paymentID } }
  for (const [origin, body] of [['http://127.0.0.1:9999', valid],
    [config.origin, { type: 'Transaction.Paid', data: { paymentId: paymentID } }]] as const) {
    let payloadAccess = 0
    const req = Object.assign(new Request(origin + '/api/payments/toss/webhooks', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    }), { payload: new Proxy({}, { get: () => { payloadAccess++; throw new Error('Unexpected Payload access') } }) }) as unknown as PayloadRequest
    assert.equal((await endpoint.handler(req)).status, 409)
    assert.equal(payloadAccess, 0)
  }
})

test('webhook accepts only its canonical host or the exact opted-in proxy listener', async (t) => {
  const origin = 'https://preview.example.com'
  const listener = 'https://0.0.0.0:3000'
  const endpoint = createAdapterEndpoints({ config: { ...config, origin },
    getPayment: async () => assert.fail('Unknown attempt must not read Toss') }).find(item => item.path === '/webhooks')!
  const request = async (target: string, headers: Record<string, string> = {}) => {
    const req = Object.assign(new Request(target + '/api/payments/toss/webhooks', { method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify({ eventType: 'PAYMENT_STATUS_CHANGED', data: { orderId: paymentID } }) }),
    { payload: { findByID: async () => null } }) as unknown as PayloadRequest
    return (await endpoint.handler(req)).status
  }
  const variable = 'TRUSTED_PROXY_LISTENER_ORIGIN'
  const oldValue = process.env[variable]
  t.after(() => { if (oldValue === undefined) delete process.env[variable]; else process.env[variable] = oldValue })
  delete process.env[variable]
  assert.equal(await request(origin, { host: 'preview.example.com' }), 200)
  assert.equal(await request(listener, { host: 'preview.example.com' }), 409)
  process.env[variable] = listener
  assert.equal(await request(listener, { host: 'preview.example.com', 'x-forwarded-host': 'preview.example.com' }), 200)
  assert.equal(await request(listener, { host: 'shop.preview.example.com', 'x-forwarded-host': 'preview.example.com' }), 409)
  assert.equal(await request(listener, { host: 'preview.example.com', 'x-forwarded-host': 'other.example.com' }), 409)
  assert.equal(await request('https://127.0.0.1:3000', { host: 'preview.example.com' }), 409)
})

test('webhook admits only two concurrent notifications and releases their slots', { timeout: 5000 }, async () => {
  const endpoint = createAdapterEndpoints({ config }).find(item => item.path === '/webhooks')!
  let waiting = 0
  let allWaiting!: () => void
  let release!: () => void
  const started = new Promise<void>(resolve => { allWaiting = resolve })
  const hold = new Promise<void>(resolve => { release = resolve })
  const request = () => endpoint.handler(Object.assign(new Request(config.origin + '/api/payments/toss/webhooks', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ eventType: 'PAYMENT_STATUS_CHANGED', data: { orderId: paymentID } }),
  }), { payload: { findByID: async () => { if (++waiting === 2) allWaiting(); await hold; return null } } }) as unknown as PayloadRequest)
  const first = request(), second = request()
  try {
    await started
    const busy = await request()
    assert.equal(busy.status, 503)
    assert.deepEqual(await busy.json(), { outcome: 'rate-stop' })
  } finally {
    release()
    await Promise.all([first, second])
  }
  assert.equal((await request()).status, 200)
})
