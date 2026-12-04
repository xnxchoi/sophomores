// Opt-in fixture driver; launched only by the guarded disposable PostgreSQL supervisor.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { Socket } from 'node:net'
import { randomUUID } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { promisify } from 'node:util'
import type { Endpoint } from 'payload'

const [phase, root] = process.argv.slice(2)
assert.match(root ?? '', /^\/(?:private\/)?tmp\/toss-db-[A-Za-z0-9_]+$/)
assert.equal(process.env.TOSS_MIGRATION_REHEARSAL, 'synthetic-disposable')
const socket = resolve(root, 's', '.s.PGSQL.58329')
const uri = new URL(process.env.DATABASE_URI!)
assert.equal(uri.hostname, '127.0.0.1')
assert.equal(uri.username, 'toss_fixture_owner')
assert.equal(uri.pathname, '/toss_chain')
const timeoutOverrides = [['lock_timeout', '0'], ['statement_timeout', '0'], ['idle_in_transaction_session_timeout', '0']]
assert.deepEqual([...uri.searchParams], [['host', resolve(root, 's')], ['port', '58329'],
  ...(phase === 'recheck-cli' ? timeoutOverrides : [])])
assert.equal(process.env.PAYLOAD_SECRET, 'isolated-toss-migration-proof-not-a-real-secret')
assert.ok(['legacy-baseline', 'upgrade', 'legacy-upgraded', 'down', 'legacy-rolledback', 'settle', 'recheck-cli'].includes(phase))
const connect = Socket.prototype.connect
Socket.prototype.connect = function (this: Socket, ...args: Parameters<Socket['connect']>) {
  const input = args[0] as unknown
  const first = Array.isArray(input) ? input[0] : input
  const path = typeof first === 'string' ? first : typeof first === 'object' && first !== null ? Reflect.get(first, 'path') : null
  if (path !== socket) throw new Error('Only the owned Unix socket is permitted')
  return Reflect.apply(connect, this, args)
} as Socket['connect']
globalThis.fetch = async () => { throw new Error('External transport forbidden') }

if (phase === 'recheck-cli') {
  const [, , , , orderId, customerID, amount, behavior] = process.argv
  if (behavior === 'paid') {
    // The .ts runner uses tsx's CommonJS graph, not the .mts fixture's ESM graph.
    const { default: SMTPConnection } = createRequire(import.meta.url)('nodemailer/lib/smtp-connection') as
      typeof import('nodemailer/lib/smtp-connection')
    const { Client } = await import('pg')
    SMTPConnection.prototype.connect = callback => callback?.()
    SMTPConnection.prototype.login = (_auth, callback) => callback(null, true)
    SMTPConnection.prototype.close = () => {}
    SMTPConnection.prototype.send = (envelope, _message, callback) => {
      void (async () => {
        await delay(1000)
        const client = new Client({ connectionString: uri.href })
        await client.connect()
        try {
          const { rows } = await client.query("SELECT pg_try_advisory_lock(hashtext('sphmrs:payment-recheck:v1')) AS ok")
          assert.equal(rows[0].ok, false, 'Settlement mail must finish under the runner lock')
          console.log('fixture mail accepted under runner lock')
          assert.ok(Array.isArray(envelope.to))
          const accepted = envelope.to.map(value => {
            assert.equal(typeof value, 'string')
            return String(value)
          })
          callback(null, { accepted, rejected: [], envelopeTime: 0, messageTime: 1000, messageSize: 0, response: '250 fixture' })
        } finally { await client.end() }
      })().catch((error: Parameters<typeof callback>[0]) => callback(error, {} as Parameters<typeof callback>[1]))
    }
  }
  globalThis.fetch = async (input, init) => {
    assert.equal(String(input), `https://api.tosspayments.com/v1/payments/orders/${orderId}`)
    assert.equal(init?.method, 'GET')
    console.log('fixture GET')
    if (behavior === 'hang') return new Promise<Response>(() => {})
    return Response.json({ orderId, paymentKey: 'fixture-only', status: behavior === 'paid' ? 'DONE' : 'EXPIRED', method: 'CARD',
      currency: 'KRW', totalAmount: Number(amount), balanceAmount: Number(amount), metadata: { customerID } })
  }
  await import('../../../scripts/payment-recheck-tick')
} else await runRegisteredChain()

async function runRegisteredChain() {
const { createLocalReq, getPayload } = await import('payload')
const { default: config } = await import('../../../src/payload.config')
const { migrations } = await import('../../../src/payload/migrations')
const { seedAttempt } = await import('../core/payment-postgres-fixture')
const { readOrderDetail } = await import('../../../src/lib/commerce/receipt/http')
const payload = await getPayload({ config, key: randomUUID(), disableOnInit: true })
// Payload's generic migration interface does not expose the PostgreSQL argument type.
const registered = migrations as unknown as NonNullable<NonNullable<Parameters<typeof payload.db.migrate>[0]>['migrations']>
const state = resolve(root, 'legacy-fixture.json')
type Baseline = { user: Awaited<ReturnType<typeof seedAttempt>>['user']; orderID: string; transactionID: string;
  row: unknown; receipt: unknown; reservations: unknown; reconciliation: unknown; cartID: string;
  held: { user: Baseline["user"]; transactionID: string; cartID: string; records: unknown };
  transfer: { user: Awaited<ReturnType<typeof seedAttempt>>['user']; orderID: string; transactionID: string; cartID: string;
    before: unknown } }

const rowsFor = async (transactionID: string) => ({
  reservations: (await payload.find({ collection: 'commerce-reservations', depth: 0, where: { attemptID: { equals: transactionID } } })).docs,
  reconciliation: (await payload.find({ collection: 'commerce-reconciliations', depth: 0,
    where: { scope: { equals: `reconciliation-attempt:${transactionID}` } } })).docs,
})

async function localResult(user: Baseline['user'], transactionID: string, cartID: string) {
  const { createResultEndpoint } = await import('../../../src/lib/commerce/payments/result')
  const url = new URL('http://localhost:3000/api/payments/toss/result')
  url.search = new URLSearchParams({ transactionID, cartID, paymentID: transactionID.replaceAll('-', '') }).toString()
  const req = await createLocalReq({ req: { url: url.href, method: 'GET' }, user }, payload)
  const result = await createResultEndpoint(async () => String(user.id)).handler(req)
  assert.equal(result.status, 200)
  return result.json()
}

try {
  const target = await payload.db.pool.query("SELECT current_database() AS name, current_setting('data_directory') AS directory, inet_server_addr() IS NULL AS socket")
  assert.deepEqual(target.rows[0], { name: 'toss_chain', directory: resolve(root, 'data'), socket: true })
  if (phase === 'legacy-baseline') {
    assert.equal(migrations.some(entry => entry.name.endsWith('_toss_additive')), false)
    await payload.db.migrate({ migrations: registered })
    const fixture = await seedAttempt(payload)
    const held = await seedAttempt(payload)
    const { admitReconciliation, retainReconciliationRisk, endReconciliation } =
      await import('../../../src/lib/commerce/payments/accounting')
    const { commerceSnapshotHash } = await import('../../../src/lib/commerce/snapshot-hash')
    const req = await createLocalReq({ user: held.user }, payload)
    const paymentID = held.transactionID.replaceAll('-', '')
    const identity = { transactionID: held.transactionID, paymentID, customerID: held.customerID,
      cartID: held.cartID, snapshotHash: commerceSnapshotHash(held.snapshot), startedAt: Date.now() }
    assert.equal((await admitReconciliation(req, identity, 'confirm')).decision, 'started')
    await retainReconciliationRisk(req, { id: paymentID, storeId: 'fixture-store', status: 'PAID',
      channel: { key: 'fixture-channel', type: 'TEST' }, customer: { id: held.customerID }, currency: 'KRW',
      amount: { total: held.snapshot.totalAmount, paid: held.snapshot.totalAmount, cancelled: 0 }, disputes: [true] }, true)
    assert.equal(await endReconciliation(req, 'review'), 'review')

    const entry = createRequire(import.meta.url).resolve('@payloadcms/plugin-ecommerce')
    const { confirmOrderHandler } = await import(new URL('./endpoints/confirmOrder.js', pathToFileURL(entry)).href) as {
      confirmOrderHandler(args: Record<string, unknown>): Endpoint['handler']
    }
    const prior = await import('../../../src/lib/commerce/payments/adapter') as Record<string, unknown>
    const createPortOneAdapter = prior.createPortOneAdapter as (options: object) => unknown
    const input = { transactionID: fixture.transactionID, paymentID: fixture.transactionID.replaceAll('-', ''), cartID: fixture.cartID }
    const deps = { config: { mode: 'live', origin: 'http://localhost:3000', storeId: 'fixture-store', channelKey: 'fixture-channel',
      apiSecret: 'fixture-not-a-secret', webhookSecret: 'fixture-not-a-secret', localKpnTestCheckout: false },
      getPayment: async () => ({ id: input.paymentID, storeId: 'fixture-store', status: 'PAID',
        channel: { key: 'fixture-channel', type: 'LIVE' }, customer: { id: fixture.customerID }, currency: 'KRW',
        amount: { total: fixture.snapshot.totalAmount, paid: fixture.snapshot.totalAmount, cancelled: 0 }, disputes: [] }) }
    const handler = confirmOrderHandler({ paymentMethod: createPortOneAdapter(deps),
      currenciesConfig: { defaultCurrency: 'KRW', supportedCurrencies: [{ code: 'KRW', decimals: 0, label: 'Won', symbol: 'KRW' }] } })
    await payload.db.updateOne({ collection: 'transactions', id: fixture.transactionID, data: {
      checkoutMethod: 'card', portone: { paymentMode: 'live' },
    } as never })
    const buyer = await createLocalReq({ user: fixture.user }, payload)
    buyer.payloadAPI = 'REST'
    buyer.data = input
    const priorAdmission = await import('../../../src/lib/commerce/payments/admission')
    const { inPaymentEndpoint } = await import('../../../src/lib/commerce/_shared/transaction')
    const outcome = await priorAdmission.runReconciliation(buyer, input, 'confirm', () =>
      priorAdmission.settleIfProviderPaid(buyer, input.paymentID,
        () => inPaymentEndpoint(buyer, async (owned) => handler(owned)), deps as never), deps as never)
    assert.equal(outcome.status, 200)
    const { orderID } = await outcome.json()
    const fundedOrder = await payload.findByID({ collection: 'orders', id: orderID, depth: 0 })
    const fundedPayment = await payload.findByID({ collection: 'transactions', id: fixture.transactionID, depth: 0 })
    assert.equal(fundedOrder.paymentProvider, 'portone')
    assert.equal(fundedPayment.status, 'succeeded')
    assert.equal(fundedPayment.order, orderID)
    assert.equal((await localResult(fixture.user, fixture.transactionID, fixture.cartID)).outcome, 'confirmed')
    assert.equal((await localResult(held.user, held.transactionID, held.cartID)).outcome, 'review-required')
    const now = new Date().toISOString()
    const row = await payload.findByID({ collection: 'transactions', id: fixture.transactionID, depth: 0, overrideAccess: true })
    const receipt = await readOrderDetail({ payload, user: fixture.user }, orderID)
    assert.equal(receipt?.kind, 'receipt')
    const ledgers = await rowsFor(fixture.transactionID)
    assert.equal(ledgers.reservations.length, 1)
    assert.equal(ledgers.reconciliation.length, 1)
    const transfer = await seedAttempt(payload)
    const transferOrderID = randomUUID()
    const transferReservation = (await rowsFor(transfer.transactionID)).reservations[0]
    assert.ok(transferReservation)
    await payload.db.create({ collection: 'orders', customID: transferOrderID, data: {
      customer: transfer.customerID, commerceVersion: 'commerce-v1', commerceAttemptID: transfer.transactionID,
      commerceSnapshot: transfer.snapshot, transactions: [transfer.transactionID], amount: transfer.snapshot.totalAmount,
      currency: 'KRW', status: 'awaiting-transfer', paymentProvider: 'portone', paymentMethod: 'card', paymentMode: 'test',
      paymentChannel: 'fixture-channel', transferDeadline: new Date(Date.now() + 3_600_000).toISOString(),
      items: [{ id: randomUUID(), product: transfer.productID, quantity: 1 }], shippingAddress: transfer.snapshot.shippingAddress,
      createdAt: now, updatedAt: now,
    } })
    await payload.db.updateOne({ collection: 'transactions', id: transfer.transactionID, data: {
      order: transferOrderID, status: 'processing', checkoutMethod: 'card', portone: { paymentMode: 'test' },
    } as never })
    await payload.db.updateOne({ collection: 'commerce-reservations', id: transferReservation.id, data: { order: transferOrderID } })
    const before = await rowsFor(transfer.transactionID)
    await writeFile(state, JSON.stringify({ user: fixture.user, orderID, transactionID: fixture.transactionID, row, receipt, ...ledgers, cartID: fixture.cartID,
      held: { user: held.user, transactionID: held.transactionID, cartID: held.cartID, records: await rowsFor(held.transactionID) },
      transfer: { user: transfer.user, orderID: transferOrderID, transactionID: transfer.transactionID, cartID: transfer.cartID, before } }))
  } else {
    const baseline = JSON.parse(await readFile(state, 'utf8')) as Baseline
    const readLegacy = async () => {
      const document = await payload.findByID({ collection: 'transactions', id: baseline.transactionID, depth: 0, overrideAccess: true })
      const { toss: _newFields, ...historical } = document as typeof document & { toss?: unknown }
      assert.deepEqual(JSON.parse(JSON.stringify(historical)), baseline.row)
      const checkOrder = await payload.findByID({ collection: 'orders', id: baseline.orderID, depth: 0,
        select: { customer: true, amount: true, status: true, currency: true, transactions: true,
          commerceAttemptID: true, paymentProvider: true, paymentMode: true, paymentMethod: true, paymentChannel: true } })
      const checkPayment = await payload.findByID({ collection: 'transactions', id: baseline.transactionID, depth: 0,
        user: baseline.user, overrideAccess: false,
        select: { order: true, customer: true, status: true, amount: true, currency: true, paymentMethod: true, checkoutMethod: true,
          portone: { channelKey: true, paymentMode: true } } })
      assert.equal(checkOrder.commerceAttemptID, baseline.transactionID)
      assert.deepEqual(checkOrder.transactions, [baseline.transactionID])
      assert.equal(checkPayment.order, baseline.orderID)
      assert.equal(checkPayment.customer, checkOrder.customer)
      assert.equal(checkPayment.amount, checkOrder.amount)
      assert.equal(checkPayment.currency, checkOrder.currency)
      assert.equal(checkPayment.status, 'succeeded')
      assert.equal(checkOrder.paymentProvider, 'portone')
      assert.equal(checkPayment.portone?.channelKey, checkOrder.paymentChannel)
      assert.equal(checkPayment.portone?.paymentMode, checkOrder.paymentMode)
      assert.equal(checkPayment.checkoutMethod, checkOrder.paymentMethod)
      const { isFundedPayment } = await import('../../../src/lib/commerce/payment-funding')
      assert.equal(isFundedPayment({ ...checkOrder }, { ...checkPayment }), true)
      assert.deepEqual(JSON.parse(JSON.stringify(await readOrderDetail({ payload, user: baseline.user }, baseline.orderID))), baseline.receipt)
      assert.deepEqual(JSON.parse(JSON.stringify(await rowsFor(baseline.transactionID))),
        { reservations: baseline.reservations, reconciliation: baseline.reconciliation })
      assert.equal((await localResult(baseline.user, baseline.transactionID, baseline.cartID)).outcome, 'confirmed')
      assert.equal((await localResult(baseline.held.user, baseline.held.transactionID, baseline.held.cartID)).outcome, 'review-required')
      assert.deepEqual(JSON.parse(JSON.stringify(await rowsFor(baseline.held.transactionID))), baseline.held.records)
      if (phase !== 'settle') {
        assert.deepEqual(JSON.parse(JSON.stringify(await rowsFor(baseline.transfer.transactionID))), baseline.transfer.before)
        const order = await payload.findByID({ collection: 'orders', id: baseline.transfer.orderID, depth: 0 })
        assert.equal(order.status, 'awaiting-transfer')
      }
    }
    if (phase === 'down') {
      await readLegacy()
      await payload.db.migrateDown()
    } else if (phase === 'upgrade') {
      const names = migrations.map(entry => entry.name)
      const toss = names.indexOf('20261203_000100_toss_additive')
      const pin = names.indexOf('20261204_000100_toss_key_fingerprint')
      assert.ok(toss >= 0 && pin > toss)
      // Keep chronological order but isolate the fingerprint down from unrelated batch rollbacks.
      // The older Toss migration's isolated up/down is exercised by the SQL rehearsal.
      await payload.db.migrate({ migrations: registered.slice(0, pin) })
      await payload.db.migrate({ migrations: registered.slice(pin) })
      await readLegacy()
    } else if (phase === 'settle') {
      const { confirmation, initiateThroughEndpoint, publishFixtureCatalogue } = await import('../core/payment-postgres-fixture')
      const { editions, seedEvent, seedMember, seedNativeCart } = await import('../editions/native-settlement-fixture')
      const { readNativeCheckout } = await import('../../../src/lib/commerce/native-checkout-quote')
      const { closeReconciliationPool } = await import('../../../src/lib/commerce/payments/ledger-transaction')
      try {
        const { createResultEndpoint } = await import('../../../src/lib/commerce/payments/result')
        const transfer = baseline.transfer
        const readTransfer = async () => {
          const url = new URL('http://localhost:3000/api/payments/toss/result')
          url.search = new URLSearchParams({ transactionID: transfer.transactionID, cartID: transfer.cartID,
            paymentID: transfer.transactionID.replaceAll('-', '') }).toString()
          const req = await createLocalReq({ req: { url: url.href, method: 'GET' }, user: transfer.user }, payload)
          const response = await createResultEndpoint(async () => String(transfer.user.id)).handler(req)
          assert.equal(response.status, 200)
          return response.json()
        }
        assert.equal((await readTransfer()).orderID, transfer.orderID)
        // Fixture clock shift only; production expiry does the state and inventory writes.
        await payload.db.updateOne({ collection: 'orders', id: transfer.orderID,
          data: { transferDeadline: new Date(Date.now() - 5_000).toISOString() } })
        assert.deepEqual(await readTransfer(), { outcome: 'local-terminal', status: 'cancelled' })
        assert.equal((await rowsFor(transfer.transactionID)).reservations[0].state, 'released')
        await publishFixtureCatalogue(payload)
        const customer = await seedNativeCart(payload, await seedMember(payload), editions[0], null, 4, 3)
        const createdAt = new Date(Date.now() - 8 * 86_400_000).toISOString()
        await payload.db.updateOne({ collection: 'carts', id: customer.cartID, data: { createdAt } })
        const { withCommerceWrite } = await import('../../../src/lib/commerce/access')
        const proof = { mode: 'live' as const, origin: 'http://localhost:3000',
          clientKey: 'live_gck_FAKEONLY001', secretKey: 'live_gsk_FAKEONLY002', localTestCheckout: false }
        const shippingAddress = { country: 'KR', recipientName: 'Fixture',
          phone: '01012345678', postalCode: '12345', addressLine1: 'Fixture only' }
        const cartReq = await createLocalReq({ user: customer.user }, payload)
        const stale = await readNativeCheckout(cartReq)
        assert.equal(stale?.quote.quantity, 3)
        const cart = await payload.findByID({ collection: 'carts', id: customer.cartID, req: cartReq, overrideAccess: false, depth: 0,
          select: { items: true, subtotal: true, customer: true, status: true, createdAt: true, purchasedAt: true } })
        assert.equal(cart.createdAt, createdAt)
        assert.equal(cart.customer, customer.customerID)
        assert.equal(cart.status, 'active')
        assert.equal(cart.items?.length, 1)
        const readCartStatus = (select: { status: true } | { purchasedAt: false }) => payload.findByID({
          collection: 'carts', id: customer.cartID, req: cartReq, overrideAccess: false, depth: 0, select,
        })
        assert.equal((await readCartStatus({ status: true })).status, 'active')
        await withCommerceWrite(cartReq, () => payload.update({ collection: 'carts', id: customer.cartID,
          req: cartReq, data: { items: cart.items!.map(line => ({ ...line, quantity: 4 })) } }))
        const declined = await initiateThroughEndpoint(payload, customer.user, { cartID: customer.cartID,
          nativeQuote: stale!.quote, shippingAddress }, undefined, true, proof)
        assert.deepEqual(declined, { message: 'Native quote changed', outcome: 'native-quote-changed' })
        assert.equal((await payload.count({ collection: 'transactions', where: { cart: { equals: customer.cartID } } })).totalDocs, 0)
        assert.equal((await payload.count({ collection: 'commerce-reservations', where: { product: { equals: customer.productID } } })).totalDocs, 0)
        assert.equal((await payload.findByID({ collection: 'products', id: customer.productID })).reservedQuantity, 0)
        console.log('PASS: stale native quantity quote creates no payment request, attempt, or hold')
        const checkout = await readNativeCheckout(await createLocalReq({ user: customer.user }, payload))
        assert.ok(checkout, 'Synthetic published edition must be sale-eligible')
        assert.equal(checkout.quote.quantity, 4)
        assert.equal(checkout.quote.totalAmount, 4 * checkout.quote.unitAmount + checkout.quote.shippingAmount)
        const prepared = await initiateThroughEndpoint(payload, customer.user, { cartID: customer.cartID,
          nativeQuote: checkout.quote, shippingAddress }, undefined, true, proof) as
          { transactionID: ReturnType<typeof randomUUID>; paymentRequest: { amount: { value: number } } }
        const reservation = await payload.find({ collection: 'commerce-reservations', where: { attemptID: { equals: prepared.transactionID } } })
        assert.equal(reservation.docs.length, 1)
        assert.equal(reservation.docs[0].state, 'reserved')
        assert.equal(reservation.docs[0].quantity, 4)
        assert.equal(prepared.paymentRequest.amount.value, checkout.quote.totalAmount)
        const heldProduct = await payload.findByID({ collection: 'products', id: customer.productID })
        assert.equal(heldProduct.reservedQuantity, 4)
        const beforeStock = await payload.findByID({ collection: 'variants', id: customer.variantID })
        const confirm = await confirmation(payload, { ...customer, transactionID: prepared.transactionID },
          { providerConfig: proof, expectedAmount: prepared.paymentRequest.amount.value })
        const response = await confirm.runAdmitted()
        assert.equal(response.status, 200)
        const result = await response.json()
        assert.equal((await readOrderDetail({ payload, user: customer.user }, result.orderID))?.kind, 'receipt')
        assert.equal((await readCartStatus({ status: true })).status, 'purchased')
        assert.equal((await readCartStatus({ purchasedAt: false })).status, undefined)
        const replay = await confirm.runAdmitted()
        assert.equal((await replay.json()).orderID, result.orderID)
        const settled = await payload.findByID({ collection: 'commerce-reservations', id: reservation.docs[0].id, depth: 0 })
        assert.equal(settled.state, 'settled')
        assert.equal(settled.quantity, 4)
        const paidOrder = await payload.findByID({ collection: 'orders', id: result.orderID })
        assert.equal(paidOrder.items?.[0]?.quantity, 4)
        assert.equal(paidOrder.amount, checkout.quote.totalAmount)
        const afterStock = await payload.findByID({ collection: 'variants', id: customer.variantID })
        assert.equal(afterStock.inventory, Number(beforeStock.inventory) - 4)
        const releasedProduct = await payload.findByID({ collection: 'products', id: customer.productID })
        assert.equal(releasedProduct.reservedQuantity, 0)
        const { reconcileProviderPayment } = await import('../../../src/lib/commerce/payments/endpoints')
        const { runReconciliation, settleIfProviderPaid } = await import('../../../src/lib/commerce/payments/admission')
        const { inPaymentEndpoint, inPaymentTransaction, updateCommerce } = await import('../../../src/lib/commerce/_shared/transaction')
        const { releaseReservation } = await import('../../../src/lib/commerce/reservations')
        const { normalizeTossPayment } = await import('../../../src/lib/commerce/toss/api')
        // Move both persisted clocks together, as if this funded order had been
        // bought days ago; do not alter the sale or the reconciliation policy.
        await payload.db.pool.query("UPDATE transactions SET created_at=created_at-interval '3 days' WHERE id=$1", [prepared.transactionID])
        await payload.db.pool.query("UPDATE commerce_reconciliations SET state=jsonb_set(state, '{identity,startedAt}', to_jsonb((state#>>'{identity,startedAt}')::bigint-259200000), false) WHERE scope=$1",
          [`reconciliation-attempt:${prepared.transactionID}`])
        await delay(2200)
        const { requestOrderRefund } = await import('../../../src/lib/commerce/payments/refund')
        const { createAdapterEndpoints } = await import('../../../src/lib/commerce/payments/endpoints')
        const refundPaymentID = prepared.transactionID.replaceAll('-', '')
        const captured = { orderId: refundPaymentID, paymentKey: 'fixture-refund-key', status: 'DONE',
          method: 'CARD', currency: 'KRW', totalAmount: checkout.quote.totalAmount, balanceAmount: checkout.quote.totalAmount,
          metadata: { customerID: customer.customerID }, lastTransactionKey: 'capture-before-cancel' }
        const cancelled = normalizeTossPayment({ ...captured, status: 'CANCELED', balanceAmount: 0, lastTransactionKey: 'refund-after-capture',
          cancels: [{ cancelAmount: captured.totalAmount, cancelStatus: 'DONE' }] })
        const settledRead = normalizeTossPayment(captured)
        let cancelCalls = 0
        const staff = { collection: 'admins', id: randomUUID(), role: 'admin', _strategy: 'staff-better-auth' } as never
        const eventRequest = () => Object.assign(new Request('http://localhost:3000/api/payments/toss/webhooks', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ eventType: 'PAYMENT_STATUS_CHANGED', data: { orderId: refundPaymentID } }),
        }), { payload, user: null, context: {} }) as unknown as Parameters<Endpoint['handler']>[0]
        const notify = async (getPayment: () => Promise<unknown>) => createAdapterEndpoints({ config: proof, getPayment })
          .find(endpoint => endpoint.path === '/webhooks')!.handler(eventRequest())
        assert.equal((await (await notify(async () => settledRead)).json()).outcome, 'already-confirmed')
        const { attemptAccountingSchema } = await import('../../../src/lib/commerce/payments/accounting')
        const ledger = async (transactionID: string) => attemptAccountingSchema.parse(
          (await rowsFor(transactionID)).reconciliation[0]?.state)
        await delay(1100)
        // Force the cancellation to commit while another Paid notification's
        // provider read is open. The identical Toss capture must not reuse the old event.
        const paidAfterRefund = await notify(async () => {
          const refundReq = await createLocalReq({ user: staff }, payload)
          let refundReads = 0
          const refund = await requestOrderRefund({ req: refundReq, orderID: result.orderID, reason: 'Synthetic full refund',
            deps: { config: proof, getPayment: async () => {
              if (++refundReads === 1) return cancelled
              // The admitted read-back (the second GET) hits the real ledger deadline.
              return new Promise<never>(() => {})
            }, cancelPayment: async (input) => {
              assert.equal(input.amount, captured.totalAmount)
              assert.equal(input.idempotencyKey, `refund:${prepared.transactionID}`)
              cancelCalls++
              return { ok: true }
            } } })
          assert.equal(refund.outcome, 'requested')
          assert.equal(refundReads, 2)
          const unknown = await ledger(prepared.transactionID)
          assert.equal(unknown.active?.state, 'unknown')
          assert.notEqual((await payload.findByID({ collection: 'orders', id: result.orderID, depth: 0 })).status, 'refunded')
          const recovered = await notify(async () => cancelled)
          assert.equal((await recovered.json()).outcome, 'cancellation-verified')
          const resolved = await ledger(prepared.transactionID)
          assert.equal(resolved.active, undefined)
          assert.equal(resolved.generation, unknown.generation + 1)
          assert.equal(resolved.cancellationRecoveryUsed, 2)
          await delay(1100)
          assert.equal((await (await notify(async () => cancelled)).json()).outcome, 'already-cancelled')
          return settledRead
        })
        assert.equal(cancelCalls, 1)
        assert.equal((await payload.findByID({ collection: 'orders', id: result.orderID, depth: 0 })).status, 'refunded')
        assert.equal((await payload.findByID({ collection: 'transactions', id: prepared.transactionID, depth: 0 })).status, 'cancelled')
        assert.notEqual((await paidAfterRefund.json()).outcome, 'already-cancelled')
        assert.equal((await localResult(customer.user, prepared.transactionID, customer.cartID)).outcome, 'review-required')
        console.log('PASS: old funded refund with timed-out second GET; exact webhook closes once and Paid overlap remains contradictory')
        const ship = { country: 'KR' as const, recipientName: 'Fixture', phone: '01012345678',
          postalCode: '12345', addressLine1: 'Fixture only' }
        const prepare = async (member: typeof customer) => {
          const quote = await readNativeCheckout(await createLocalReq({ user: member.user }, payload))
          assert.ok(quote)
          const attempt = await initiateThroughEndpoint(payload, member.user, { cartID: member.cartID,
            nativeQuote: quote.quote, shippingAddress: ship }, undefined, true, proof) as
            { transactionID: ReturnType<typeof randomUUID>; paymentID: string }
          return { ...member, ...attempt, expectedAmount: quote.quote.totalAmount }
        }
        const providerState = (attempt: Awaited<ReturnType<typeof prepare>>, status: string, reversed = 0) => normalizeTossPayment({
          orderId: attempt.paymentID, paymentKey: 'fixture-card-recovery', status, method: 'CARD', currency: 'KRW',
          totalAmount: attempt.expectedAmount, balanceAmount: attempt.expectedAmount - reversed,
          metadata: { customerID: attempt.customerID }, lastTransactionKey: `fixture-${status}-${reversed}`,
          cancels: reversed ? [{ cancelAmount: reversed, cancelStatus: 'DONE' }] : [],
        })
        const { runPaymentRecheck } = await import('../../../src/lib/commerce/payments/recheck')
        const age = async (attempt: Awaited<ReturnType<typeof prepare>>) => {
          await payload.db.pool.query("UPDATE transactions SET created_at=created_at-interval '25 hours' WHERE id=$1", [attempt.transactionID])
        }
        const missing = await prepare(await seedNativeCart(payload, await seedMember(payload), editions[0], null))
        const failed = await prepare(await seedNativeCart(payload, await seedMember(payload), editions[0], null))
        const open = await prepare(await seedNativeCart(payload, await seedMember(payload), editions[0], null))
        // Run the production CLI in a separate socket-fenced process without injected adapter config.
        const recheckCLI = (behavior: 'return' | 'hang' | 'paid', attempt = failed, review = false) => {
          const runnerURL = new URL(uri)
          for (const [key, value] of timeoutOverrides) runnerURL.searchParams.set(key, value)
          return promisify(execFile)(process.execPath, [
            ...process.execArgv, process.argv[1], 'recheck-cli', root, attempt.paymentID, attempt.customerID,
            String(attempt.expectedAmount), behavior,
          ], { timeout: 35_000, env: { ...process.env, DATABASE_URI: runnerURL.href,
            TOSS_PAYMENT_MODE: proof.mode, TOSS_ORIGIN: proof.origin, TOSS_CLIENT_KEY: proof.clientKey, TOSS_SECRET_KEY: proof.secretKey,
            ...(review ? { REVIEW_OWNER_EMAIL: 'staff@example.invalid' } : {}),
            ...(behavior === 'paid' ? { MEMBER_AUTH_MAIL_MODE: 'smtp', MEMBER_AUTH_SMTP_HOST: 'smtp.zeptomail.com',
              MEMBER_AUTH_SMTP_PORT: '465', MEMBER_AUTH_SMTP_USERNAME: 'fixture', MEMBER_AUTH_SMTP_PASSWORD: 'fixture-only',
              MEMBER_AUTH_SMTP_FROM: 'staff@example.invalid' } : {}),
          } })
        }
        await age(failed)
        await assert.rejects(recheckCLI('return', failed, true), (error: { code: number; stdout: string; stderr: string }) =>
          error.code === 1 && !error.stdout.includes('fixture GET') && error.stderr.includes('payment-recheck-unavailable'))
        assert.equal((await rowsFor(failed.transactionID)).reconciliation.length, 0)
        assert.equal((await rowsFor(failed.transactionID)).reservations[0].state, 'reserved')
        const blocked = await payload.db.pool.connect()
        try {
          await blocked.query('BEGIN')
          await blocked.query('LOCK TABLE transactions IN ACCESS EXCLUSIVE MODE')
          const started = Date.now()
          await assert.rejects(recheckCLI('return'), (error: { code: number; stdout: string; stderr: string }) =>
            error.code === 1 && !error.stdout.includes('fixture GET') && error.stderr.includes('payment-recheck-unavailable'))
          assert.ok(Date.now() - started < 15_000, 'Candidate scan must stop on a DB lock, not the whole-tick deadline')
        } finally { try { await blocked.query('ROLLBACK') } finally { blocked.release() } }
        await assert.rejects(recheckCLI('hang'), (error: { code: number; stdout: string; stderr: string }) =>
          error.code === 1 && error.stdout.includes('fixture GET') && error.stderr.includes('payment-recheck-deadline'))
        assert.equal((await rowsFor(failed.transactionID)).reservations[0].state, 'reserved')
        const cli = await recheckCLI('return')
        assert.equal(cli.stdout.split('\n').filter(line => line === 'fixture GET').length, 2)
        assert.deepEqual(JSON.parse(cli.stdout.trim().split('\n').at(-1)!), { outcome: 'ran', checked: 1, deferred: 0, errors: 0 })
        assert.equal((await rowsFor(failed.transactionID)).reservations[0].state, 'released')
        console.log('PASS: payment re-check CLI refuses review, bounds blocked SQL, and releases its lock on deadline')
        const paidCLI = await prepare(await seedNativeCart(payload, await seedMember(payload), editions[0], null))
        await age(paidCLI)
        await delay(1100)
        const paidTick = await recheckCLI('paid', paidCLI)
        assert.equal(paidTick.stdout.split('\n').filter(line => line === 'fixture GET').length, 3)
        assert.deepEqual(JSON.parse(paidTick.stdout.trim().split('\n').at(-1)!), { outcome: 'ran', checked: 1, deferred: 0, errors: 0 })
        const paidRow = await payload.findByID({ collection: 'transactions', id: paidCLI.transactionID })
        assert.equal(paidRow.status, 'succeeded')
        const paidOrderID = typeof paidRow.order === 'object' ? paidRow.order?.id : paidRow.order
        assert.ok(paidOrderID)
        const delivered = await payload.find({ collection: 'commerce-reconciliations', where: {
          scope: { equals: `mail-delivery:order-confirmation:${paidOrderID}` },
        } })
        assert.deepEqual(delivered.docs.map(doc => (doc.state as { status: string }).status), ['sent'], paidTick.stderr.slice(0, 800))
        assert.equal(paidTick.stdout.split('\n').filter(line => line === 'fixture mail accepted under runner lock').length, 1)
        console.log('PASS: production re-check CLI settles Paid and records injected mail delivery before releasing the runner lock')
        for (const attempt of [missing, open]) await age(attempt)
        const routingReads = new Map<string, number>()
        const recheck = () => runPaymentRecheck(payload, { config: proof,
          confirmPayment: async () => assert.fail('A periodic re-check must never confirm a card'),
          getPayment: async ({ paymentId }) => {
            routingReads.set(paymentId, (routingReads.get(paymentId) ?? 0) + 1)
            if (paymentId === missing.paymentID) return { type: 'PAYMENT_NOT_FOUND' }
            if (paymentId === open.paymentID) return providerState(open, 'IN_PROGRESS')
            return { type: 'PAYMENT_NOT_FOUND' }
          },
        })
        await delay(1100)
        const sweep = await recheck()
        assert.equal(sweep.errors, 0)
        assert.equal(sweep.checked, 2)
        assert.equal((await payload.findByID({ collection: 'transactions', id: missing.transactionID })).status, 'failed')
        assert.equal((await rowsFor(missing.transactionID)).reservations[0].state, 'released')
        assert.equal(routingReads.get(missing.paymentID), 2)
        assert.equal((await rowsFor(open.transactionID)).reservations[0].state, 'reserved')
        await delay(1100)
        assert.equal((await recheck()).checked, 1)
        assert.equal(routingReads.get(missing.paymentID), 2)
        assert.equal(routingReads.get(open.paymentID), 2)
        console.log('PASS: periodic re-check releases verified stale card holds, not open authorizations')
        const webhook = (attempt: Awaited<ReturnType<typeof prepare>>, getPayment: () => Promise<unknown>,
          notification?: { status: string; lastTransactionKey: string }) =>
          createAdapterEndpoints({ config: proof, getPayment }).find(e => e.path === '/webhooks')!.handler(
            Object.assign(new Request('http://localhost:3000/api/payments/toss/webhooks', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ eventType: 'PAYMENT_STATUS_CHANGED', data: { orderId: attempt.paymentID, ...notification } }),
            }), { payload, user: null, context: {} }) as unknown as Parameters<Endpoint['handler']>[0])
        await delay(1100)
        const lost = await prepare(await seedNativeCart(payload, await seedMember(payload), editions[0], null))
        await payload.db.pool.query("UPDATE transactions SET created_at=created_at-interval '31 minutes' WHERE id=$1", [lost.transactionID])
        let captures = 0
        const lostProvider = {
          getPayment: async () => providerState(lost, captures ? 'DONE' : 'IN_PROGRESS'),
          confirmPayment: async () => {
            // Another connection models staff editing the reserved product.
            // Its lock must be unavailable while the approval is in flight.
            const contender = await payload.db.pool.query(
              'SELECT pg_try_advisory_xact_lock(hashtextextended($1, 0)) AS acquired', [`commerce:product:${lost.productID}`])
            assert.equal(contender.rows[0]?.acquired, false, 'Approval released the reserved product lock')
            captures++
            throw new Error('Fixture: captured, then response lost')
          },
        }
        const lostConfirm = await confirmation(payload, lost, { providerConfig: proof,
          expectedAmount: lost.expectedAmount, provider: lostProvider })
        const configuredConfirm = payload.config.endpoints?.find(endpoint => endpoint.path === '/payments/toss/confirm-order')
        assert.ok(configuredConfirm)
        const originalHandler = configuredConfirm.handler
        configuredConfirm.handler = async (req) => inPaymentEndpoint(req, async (owned) => lostConfirm.officialHandler(owned))
        try {
          assert.equal((await lostConfirm.runBrowser('fixture-card-recovery')).status, 503)
          const unknown = await ledger(lost.transactionID)
          assert.equal(unknown.active?.state, 'unknown')
          assert.equal(captures, 1)
          const after = await payload.db.pool.query(
            'SELECT pg_try_advisory_xact_lock(hashtextextended($1, 0)) AS acquired', [`commerce:product:${lost.productID}`])
          assert.equal(after.rows[0]?.acquired, true, 'Lost approval response left a product lock held')
          assert.equal((await (await lostConfirm.runBrowser('fixture-card-recovery')).json()).outcome, 'ownership-unknown')
          const mismatched = await webhook(lost, async () => ({ ...providerState(lost, 'DONE'), customer: { id: 'wrong' } }))
          assert.equal(mismatched.status, 409)
          assert.equal((await ledger(lost.transactionID)).active?.token, unknown.active?.token)
          await delay(1100)
          const recovered = await runPaymentRecheck(payload, { config: proof,
            confirmPayment: async () => assert.fail('Recovery must not approve twice'),
            getPayment: async ({ paymentId }) => paymentId === lost.paymentID ? lostProvider.getPayment() : providerState(open, 'IN_PROGRESS'),
          })
          assert.deepEqual(recovered, { outcome: 'ran', checked: 2, errors: 0, deferred: 0 })
          assert.equal(captures, 1)
          const recoveredRow = await payload.findByID({ collection: 'transactions', id: lost.transactionID, depth: 0 })
          assert.equal(recoveredRow.status, 'succeeded')
          assert.equal((await ledger(lost.transactionID)).paidRecoveryUsed, 2)
          assert.equal((await (await webhook(lost, lostProvider.getPayment)).json()).outcome, 'already-confirmed')
          console.log('PASS: periodic recovery settles the lost-response approval without confirming twice')
        } finally { configuredConfirm.handler = originalHandler }
        await delay(1100)
        const contended = await prepare(await seedNativeCart(payload, await seedMember(payload), editions[0], null))
        let contendedApprovals = 0
        const contendedConfirmation = await confirmation(payload, contended, { providerConfig: proof,
          expectedAmount: contended.expectedAmount, provider: {
            getPayment: async () => providerState(contended, 'IN_PROGRESS'),
            confirmPayment: async () => { contendedApprovals++; throw new Error('Unexpected approval') },
          } })
        const competingProduct = await payload.db.pool.connect()
        try {
          await competingProduct.query('BEGIN')
          await competingProduct.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`commerce:product:${contended.productID}`])
          const started = performance.now()
          const result = await contendedConfirmation.runBrowser('fixture-card-recovery')
          assert.ok(performance.now() - started < 8_000, 'Contended approval must not wait for the provider deadline')
          assert.equal(result.status, 409)
          assert.deepEqual(await result.json(), { outcome: 'review-required' })
          assert.equal(contendedApprovals, 0)
          const customerLock = await payload.db.pool.query(
            'SELECT pg_try_advisory_xact_lock(hashtextextended($1, 0)) AS acquired', [`commerce:paid-review-customer:${contended.customerID}`])
          assert.equal(customerLock.rows[0]?.acquired, true, 'Preflight refusal must release the customer lock')
          assert.equal((await ledger(contended.transactionID)).active, undefined)
          assert.equal((await rowsFor(contended.transactionID)).reservations[0].state, 'reserved')
        } finally {
          try { await competingProduct.query('ROLLBACK') } finally { competingProduct.release() }
        }
        console.log('PASS: contended product refuses approval before POST and releases the customer lock')
        await delay(1100)
        const partialEvent = await seedEvent(payload, 'Fixture partial-cancellation admissions')
        const partial = await prepare(await seedNativeCart(payload, await seedMember(payload), editions[1], partialEvent))
        const partialConfirm = await confirmation(payload, partial, { providerConfig: proof, expectedAmount: partial.expectedAmount })
        const partialResult = await partialConfirm.runAdmitted()
        assert.equal(partialResult.status, 200)
        const partialOrderID = (await partialResult.json()).orderID
        await payload.db.pool.query("UPDATE transactions SET created_at=created_at-interval '3 days' WHERE id=$1", [partial.transactionID])
        await payload.db.pool.query("UPDATE commerce_reconciliations SET state=jsonb_set(state, '{identity,startedAt}', to_jsonb((state#>>'{identity,startedAt}')::bigint-259200000), false) WHERE scope=$1",
          [`reconciliation-attempt:${partial.transactionID}`])
        await delay(2200)
        const partialNotice = (amount: number) => ({ status: 'PARTIAL_CANCELED', lastTransactionKey: `fixture-PARTIAL_CANCELED-${amount}` })
        const deliverPartial = (amount: number) => webhook(partial, async () => providerState(partial, 'PARTIAL_CANCELED', amount), partialNotice(amount))
        const first = await deliverPartial(1_000)
        assert.equal(first.status, 200)
        assert.equal((await first.json()).outcome, 'risk-reviewed')
        const beforeRepeat = await ledger(partial.transactionID)
        for (let duplicate = 0; duplicate < 5; duplicate++) {
          const replay = await webhook(partial, async () => assert.fail('Applied partial replay must not read Toss'), partialNotice(1_000))
          assert.equal(replay.status, 200)
          assert.equal((await replay.json()).outcome, 'already-reviewed')
        }
        assert.deepEqual(await ledger(partial.transactionID), beforeRepeat)
        const admissions = await payload.find({ collection: 'commerce-admissions', where: { order: { equals: partialOrderID } } })
        assert.equal(admissions.docs.length, 1)
        assert.equal(admissions.docs[0].benefitReview, true)
        assert.notEqual(admissions.docs[0].status, 'revoked')
        assert.equal((await payload.findByID({ collection: 'transactions', id: partial.transactionID })).status, 'succeeded')
        for (const amount of [2_000, 3_000]) {
          await delay(1100)
          const delivered = await deliverPartial(amount)
          assert.equal(delivered.status, 200)
          assert.equal((await delivered.json()).outcome, 'risk-reviewed')
        }
        await delay(1100)
        assert.equal((await ledger(partial.transactionID)).partialRecoveryUsed, 3)
        let reads = 0
        const refused = await webhook(partial, async () => providerState(partial, ++reads === 1 ? 'PARTIAL_CANCELED' : 'DONE',
          reads === 1 ? 4_000 : 0), partialNotice(4_000))
        assert.equal(refused.status, 409)
        assert.equal(reads, 2)
        assert.equal((await ledger(partial.transactionID)).partialRecoveryUsed, 3)
        await delay(1100)
        reads = 0
        const advanced = await webhook(partial, async () => providerState(partial, 'PARTIAL_CANCELED', ++reads === 1 ? 4_000 : 4_500),
          partialNotice(4_000))
        assert.equal(advanced.status, 200)
        assert.equal((await advanced.json()).outcome, 'risk-reviewed')
        assert.equal(reads, 2)
        const advancedReplay = await webhook(partial, async () => assert.fail('Actual applied proof must replay without a GET'), partialNotice(4_500))
        assert.equal((await advancedReplay.json()).outcome, 'already-reviewed')
        await delay(1100)
        reads = 0
        const routedOnly = await webhook(partial, async () => { reads++; return providerState(partial, 'PARTIAL_CANCELED', 4_500) }, partialNotice(4_000))
        assert.equal((await routedOnly.json()).outcome, 'already-reviewed')
        assert.equal(reads, 1, 'Routing-only key must not have its own receipt')
        await delay(1100)
        const capped = await deliverPartial(5_000)
        assert.equal(capped.status, 409)
        assert.equal((await capped.json()).outcome, 'budget-stop')
        const beforeFull = await ledger(partial.transactionID)
        assert.equal(beforeFull.partialRecoveryUsed, 4)
        assert.equal(beforeFull.cancellationRecoveryUsed, undefined)
        await delay(1100)
        const full = await webhook(partial, async () => providerState(partial, 'CANCELED', partial.expectedAmount))
        assert.equal(full.status, 200)
        assert.equal((await full.json()).outcome, 'cancellation-verified')
        assert.equal((await ledger(partial.transactionID)).cancellationRecoveryUsed, 1)
        assert.equal((await payload.findByID({ collection: 'orders', id: partialOrderID })).status, 'refunded')
        assert.equal((await payload.findByID({ collection: 'commerce-admissions', id: admissions.docs[0].id })).status, 'revoked')
        console.log('PASS: five partial replays use no GET, separate partial budget exhausts, and exact full cancellation refunds and revokes benefits')

        await delay(1100)
        const testChannel = { ...proof, mode: 'test' as const,
          clientKey: 'test_gck_docs_FAKEONLY01', secretKey: 'test_gsk_docs_FAKEONLY02' }
        process.env.PREVIEW_RUNTIME = 'sandbox'
        try {
          const buyer = await seedNativeCart(payload, await seedMember(payload), editions[0], null)
          const quote = await readNativeCheckout(await createLocalReq({ user: buyer.user }, payload))
          assert.ok(quote)
          const prepared = await initiateThroughEndpoint(payload, buyer.user, { cartID: buyer.cartID, nativeQuote: quote.quote,
            shippingAddress: ship }, undefined, true, testChannel) as { transactionID: ReturnType<typeof randomUUID>; paymentID: string }
          const { transactionID, paymentID } = prepared
          const attempt = { transactionID, paymentID }
          const { tossKeyFingerprint } = await import('../../../src/lib/commerce/toss/config')
          const pinned = await payload.findByID({ collection: 'transactions', id: transactionID, showHiddenFields: true })
          assert.equal(pinned.toss?.keyFingerprint, tossKeyFingerprint(testChannel))
          const visible = await payload.findByID({ collection: 'transactions', id: transactionID })
          assert.equal(visible.toss?.keyFingerprint, undefined)
          assert.equal(JSON.stringify(prepared).includes(pinned.toss!.keyFingerprint!), false)
          const wrongSecret = { ...testChannel, secretKey: 'test_gsk_docs_OTHERKEY02' }
          let wrongKeyDispatches = 0
          await assert.rejects(reconcileProviderPayment(await createLocalReq({}, payload), paymentID,
            { config: wrongSecret, getPayment: async () => { wrongKeyDispatches++; return null } }),
            /Toss payment key pair does not match the prepared attempt/)
          assert.equal(wrongKeyDispatches, 0)
          assert.equal((await rowsFor(transactionID)).reconciliation.length, 0)
          const sandboxAttempt = { ...buyer, ...attempt, expectedAmount: quote.quote.totalAmount }
          let reads = 0
          let approvals = 0
          const confirm = await confirmation(payload, sandboxAttempt, { providerConfig: testChannel,
            expectedAmount: sandboxAttempt.expectedAmount, provider: {
              getPayment: async () => { reads++; return providerState(sandboxAttempt, approvals ? 'DONE' : 'IN_PROGRESS') },
              confirmPayment: async (input) => {
                assert.equal(input.amount, sandboxAttempt.expectedAmount)
                approvals++
                return { outcome: 'confirmed', evidence: providerState(sandboxAttempt, 'DONE') }
              },
            } })
          for (const host of ['sophomores.co', 'www.sophomores.co', 'shop.sophomores.co']) {
            assert.equal((await confirm.runBrowser('fixture-card-recovery', `https://${host}`)).status, 503)
          }
          assert.equal(reads, 0)
          assert.equal(approvals, 0)
          assert.equal((await payload.findByID({ collection: 'transactions', id: transactionID })).status, 'pending')
          const response = await confirm.runBrowser('fixture-card-recovery')
          assert.equal(response.status, 200)
          const { orderID } = await response.json()
          assert.equal(approvals, 1)
          const order = await payload.findByID({ collection: 'orders', id: orderID })
          assert.equal(order.paymentMode, 'test')
          assert.equal(order.status, 'processing')
          assert.equal(order.transferReference ?? null, null)
          assert.equal((await localResult(buyer.user, attempt.transactionID, buyer.cartID)).outcome, 'confirmed')
          assert.equal((await readOrderDetail({ payload, user: buyer.user }, orderID))?.kind, 'receipt')
          const unmatched = await requestOrderRefund({ req: await createLocalReq({ user: staff }, payload), orderID,
            reason: 'Fixture only', deps: { config: { ...testChannel, clientKey: 'test_gck_docs_OTHERKEY01' },
              cancelPayment: async () => assert.fail('A different key must not cancel this order') } })
          assert.deepEqual(unmatched, { outcome: 'refused', reason: 'other-payment-channel' })
          const mismatchedSecret = await requestOrderRefund({ req: await createLocalReq({ user: staff }, payload), orderID,
            reason: 'Fixture only', deps: { config: wrongSecret, cancelPayment: async () => {
              wrongKeyDispatches++
              return { ok: true }
            } } })
          assert.deepEqual(mismatchedSecret, { outcome: 'refused', reason: 'other-payment-channel' })
          assert.equal(wrongKeyDispatches, 0)
          await delay(2200)
          let refunds = 0
          const refund = async () => requestOrderRefund({ req: await createLocalReq({ user: staff }, payload), orderID, reason: 'Fixture only',
            deps: { config: testChannel, getPayment: async () => providerState(sandboxAttempt, 'CANCELED', sandboxAttempt.expectedAmount),
              cancelPayment: async (input) => {
                assert.equal(input.amount, sandboxAttempt.expectedAmount)
                assert.equal(input.idempotencyKey, `refund:${attempt.transactionID}`)
                refunds++
                return { ok: true }
              } } })
          assert.deepEqual(await refund(), { outcome: 'refunded' })
          assert.deepEqual(await refund(), { outcome: 'refunded' })
          assert.equal(refunds, 1)
          const refunded = await payload.findByID({ collection: 'orders', id: orderID })
          assert.equal(refunded.status, 'refunded')
          assert.equal(refunded.commerceRefund?.source, 'admin')
          await delay(2200)
          const latePaid = await reconcileProviderPayment(await createLocalReq({}, payload), paymentID,
            { config: testChannel, getPayment: async () => providerState(sandboxAttempt, 'DONE') })
          assert.equal((await latePaid.json()).outcome, 'late-paid-quarantined')
          const conflicted = await payload.findByID({ collection: 'transactions', id: transactionID })
          assert.equal(conflicted.status, 'cancelled')
          assert.equal(conflicted.commerceResolutionConflict, true)
          const { paymentContradictionScope } = await import('../../../src/lib/commerce/payments/accounting')
          const contradictions = await payload.find({ collection: 'commerce-reconciliations', where: {
            scope: { equals: paymentContradictionScope(transactionID, 1) },
          } })
          assert.equal(contradictions.totalDocs, 1)
          const after = await payload.findByID({ collection: 'orders', id: orderID })
          assert.equal(after.status, 'refunded')
          assert.deepEqual(after.commerceRefund, refunded.commerceRefund)
          console.log('PASS: production host blocked before TEST I/O; exact key pair settles and refunds once; post-refund Paid quarantined')
        } finally { delete process.env.PREVIEW_RUNTIME }

        const { EDITION_I_EVENT_ID, POLYGON_EDITION_I_LOCK, POLYGON_MEMBER_SAFE_OWNER, POLYGON_SIGNET_LOCK } =
          await import('../../../src/lib/commerce/keys/unlock/edition-i')
        const ticketSwitch = 'UNLOCK_SHARED_TICKET_EVENT_ID'
        Object.assign(process.env, { [ticketSwitch]: EDITION_I_EVENT_ID, MEMBER_WALLET_CHAIN_ID: '137',
          MEMBER_WALLET_OWNER_ADDRESS: POLYGON_MEMBER_SAFE_OWNER, MEMBER_WALLET_LOCK_ADDRESS: POLYGON_SIGNET_LOCK })
        const at = Date.now()
        const ticket = { version: 1, mode: 'shared', chainID: 137, eventLock: POLYGON_EDITION_I_LOCK }
        await payload.db.create({ collection: 'commerce-events', customID: EDITION_I_EVENT_ID, data: {
          name: 'Fixture Edition I', publicationApproved: true, capacity: 10, transportCapacity: 10,
          reservedQuantity: 0, committedQuantity: 0, checkInAuthority: 'unlock-events', unlockTicketConfiguration: ticket,
          partIStartsAt: new Date(at + 3_600_000).toISOString(), partIEndsAt: new Date(at + 7_200_000).toISOString(),
          claimCutoffAt: new Date(at + 1_800_000).toISOString(), createdAt: new Date(at).toISOString(), updatedAt: new Date(at).toISOString(),
        } })
        const bundle = await prepare(await seedNativeCart(payload, await seedMember(payload), editions[1], EDITION_I_EVENT_ID))
        const bundleConfirm = await confirmation(payload, bundle, { providerConfig: proof, expectedAmount: bundle.expectedAmount,
          provider: { getPayment: async () => providerState(bundle, 'IN_PROGRESS'),
            confirmPayment: async () => assert.fail('Ineligible bundle must not reach Toss approval') } })
        await delay(1100) // Keep the prior partial-cancellation GETs out of the approval window.
        delete process.env[ticketSwitch]
        assert.equal((await (await bundleConfirm.runBrowser('fixture-card-recovery')).json()).outcome, 'review-required')
        process.env[ticketSwitch] = EDITION_I_EVENT_ID
        await payload.db.updateOne({ collection: 'commerce-events', id: EDITION_I_EVENT_ID,
          data: { unlockTicketConfiguration: { ...ticket, eventLock: '0x' + 'a'.repeat(40) } } })
        await delay(2200)
        assert.equal((await (await bundleConfirm.runBrowser('fixture-card-recovery')).json()).outcome, 'review-required')
        assert.equal((await payload.findByID({ collection: 'transactions', id: bundle.transactionID })).status, 'pending')
        delete process.env[ticketSwitch]
        delete process.env.MEMBER_WALLET_CHAIN_ID
        delete process.env.MEMBER_WALLET_OWNER_ADDRESS
        delete process.env.MEMBER_WALLET_LOCK_ADDRESS
        console.log('PASS: prepared Edition I bundle with disabled opt-in or changed target never reaches Toss approval')
        for (const scenario of ['late', 'backlink-paid', 'backlink-authorized']) {
          const late = scenario === 'late'
          const authorized = scenario === 'backlink-authorized'
          await delay(1100)
          const member = await seedNativeCart(payload, await seedMember(payload), editions[0], null)
          const quote = await readNativeCheckout(await createLocalReq({ user: member.user }, payload))
          assert.ok(quote)
          const attempt = await initiateThroughEndpoint(payload, member.user, { cartID: member.cartID, nativeQuote: quote.quote,
            shippingAddress: { country: 'KR', recipientName: 'Fixture', phone: '01012345678', postalCode: '12345',
              addressLine1: 'Fixture only' } }, undefined, true, proof) as { transactionID: string; paymentID: string }
          const input = { ...attempt, cartID: member.cartID }
          const request = await createLocalReq({ user: member.user }, payload)
          const deps = { config: proof, getPayment: async () => normalizeTossPayment({
            orderId: attempt.paymentID, paymentKey: 'fixture-card', status: authorized ? 'IN_PROGRESS' : 'DONE',
            method: '카드', currency: 'KRW',
            totalAmount: quote.quote.totalAmount, balanceAmount: quote.quote.totalAmount,
            lastTransactionKey: 'fixture-capture', metadata: { customerID: member.customerID },
          }), confirmPayment: async () => assert.fail('A quarantined authorization must not be charged') }
          if (late) {
            await inPaymentTransaction(request, () => withCommerceWrite(request, async () => {
              await releaseReservation({ req: request, attemptID: attempt.transactionID,
                verifiedReason: 'confirmed-cancel', providerEventID: 'fixture-local-release' })
              await updateCommerce(request, 'transactions', attempt.transactionID, { status: 'failed' })
            }))
            assert.equal((await (await reconcileProviderPayment(request, attempt.paymentID, deps)).json()).outcome, 'late-paid-quarantined')
          } else {
            const row = await payload.findByID({ collection: 'transactions', id: attempt.transactionID, depth: 0 })
            // Persist the unexpected order backlink without invoking the normal finalizer.
            await payload.db.create({ collection: 'orders', customID: randomUUID(), data: {
              customer: member.customerID, commerceVersion: 'commerce-v1', commerceAttemptID: attempt.transactionID,
              commerceSnapshot: row.toss?.snapshot, transactions: [attempt.transactionID], amount: quote.quote.totalAmount,
              currency: 'KRW', status: 'processing', paymentProvider: 'toss', paymentMode: 'live', paymentMethod: 'card',
              paymentChannel: proof.clientKey, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
            } })
            const result = await runReconciliation(request, input, 'confirm', () =>
              settleIfProviderPaid(request, attempt.paymentID, async () => assert.fail('Unexpected order must not finalize'), deps),
            deps, { widgetApproval: true })
            assert.equal((await result.json()).outcome, 'review-required')
          }
          const checked = await payload.findByID({ collection: 'transactions', id: attempt.transactionID, depth: 0 })
          assert.equal(checked.commerceReviewHold, !authorized)
          if (late) assert.equal(checked.commerceResolutionConflict, true)
        }
        await readLegacy()
      } finally { await closeReconciliationPool(payload) }
    } else await readLegacy()
  }
  console.log('PASS: registered Toss chain phase', phase)
} finally {
  const { closeReconciliationPool } = await import('../../../src/lib/commerce/payments/ledger-transaction')
  await closeReconciliationPool(payload)
  await payload.destroy()
  await payload.db.pool.end()
}
}
