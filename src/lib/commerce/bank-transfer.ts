import { randomBytes } from 'node:crypto'
import { APIError, createLocalReq, type Payload, type PayloadRequest } from 'payload'
import { z } from 'zod'
import { isCmsSuperAdmin } from '../auth/access'
import { readBankTransferSettings } from '../../payload/globals/bank-transfer-settings'
import { withCommerceWrite } from './access'
import { counter, createCommerce, findCommerce, inPaymentTransaction, lockCommerce, readCommerce, relationshipID, requirePaymentTransaction, updateCommerce, type CommerceDocument } from './_shared/transaction'
import { lockReservationContext, releaseReservation, restoreExpiredTransferReservation } from './reservations'
import { purchaseSnapshotSchema, optionalRelationshipID } from './purchase-snapshot'
import { commerceSnapshotHash } from './snapshot-hash'
import type { PaymentTransaction } from './payments/adapter'
import { matchesFrozenEventTicket, sameTicketTarget } from './event-tickets'
import { eventAccountKey } from './event-account'
import { queueOrderMail } from './mail/queue'

type TransferEdit = 'deadline' | 'instructions'
const edits = new WeakMap<PayloadRequest, { orderID: string; change: TransferEdit }>()
export function transferEditFields(req: PayloadRequest, orderID: string) {
  const edit = edits.get(req)
  if (!edit || edit.orderID !== orderID) return []
  return edit.change === 'deadline' ? ['transferDeadline'] : ['transferBankName', 'transferHolder', 'transferAccountNumber']
}
async function editTransfer(req: PayloadRequest, orderID: string, change: TransferEdit, data: Record<string, unknown>) {
  edits.set(req, { orderID, change })
  try { return await withCommerceWrite(req, () => updateCommerce(req, 'orders', orderID, data)) }
  finally { edits.delete(req) }
}

export async function changeBankTransferDeadline(req: PayloadRequest, orderID: string, expected: string, deadline: string) {
  if (!isCmsSuperAdmin(req.user)) throw new APIError('Staff confirmation required', 403)
  return inPaymentTransaction(req, async () => {
    const first = await readCommerce(req, 'orders', z.uuid().parse(orderID))
    await lockReservationContext(req, z.uuid().parse(first.commerceAttemptID))
    const order = await readCommerce(req, 'orders', orderID)
    const proposed = Date.parse(z.iso.datetime({ offset: true }).parse(deadline))
    const current = Date.parse(String(order.transferDeadline))
    const now = Date.now()
    if (order.status !== 'awaiting-transfer' || !Number.isFinite(current) || current <= now || current !== Date.parse(expected) ||
      proposed <= now || proposed > now + 30 * 86_400_000) throw new APIError('Deadline changed or invalid', 409)
    return editTransfer(req, orderID, 'deadline', { transferDeadline: new Date(proposed).toISOString() })
  })
}

type TransferDecision = { orderID: string; status: 'cancelled' } | { orderID: string; status: 'held'; transactionID: string; receipt: true } |
  { orderID: string; status: 'processing' | 'held'; transactionID: string; restored: boolean }
const decisions = new WeakMap<PayloadRequest, TransferDecision>()
export function isTransferDecision(req: PayloadRequest, orderID: string, status: unknown) {
  const decision = decisions.get(req)
  return decision?.orderID === orderID && decision.status === status
}

export function isRestoredTransferSettlement(req: PayloadRequest, transactionID: string, order: unknown) {
  const decision = decisions.get(req)
  return decision?.status === 'processing' && 'restored' in decision && decision.restored && decision.transactionID === transactionID &&
    optionalRelationshipID(order) === decision.orderID
}

export const transferReceiptScope = (orderID: string) => 'bank-transfer-receipt:' + orderID
export const transferDispositionScope = (orderID: string) => 'bank-transfer-disposition:' + orderID
export const transferReceiptSchema = z.strictObject({
  orderID: z.uuid(), transactionID: z.uuid(), staffID: z.string().min(1).max(128), receivedAt: z.iso.datetime(),
  recordedAt: z.iso.datetime(), releaseEvidence: z.string().min(1).max(200).nullable(),
})
export const transferDispositionSchema = z.strictObject({
  orderID: z.uuid(), transactionID: z.uuid(),
  outcome: z.enum(['settled', 're-reserved', 'refund-required']),
})

export function isTransferReceiptDecision(req: PayloadRequest, receipt: z.infer<typeof transferReceiptSchema>) {
  const decision = decisions.get(req)
  return isCmsSuperAdmin(req.user) && String(req.user?.id) === receipt.staffID && decision?.status === 'held' &&
    'receipt' in decision && decision.orderID === receipt.orderID && decision.transactionID === receipt.transactionID
}

export function isTransferDispositionDecision(req: PayloadRequest, receipt: z.infer<typeof transferDispositionSchema>) {
  const decision = decisions.get(req)
  return isCmsSuperAdmin(req.user) && decision?.status !== 'cancelled' && decision?.orderID === receipt.orderID &&
    'restored' in decision && decision.transactionID === receipt.transactionID &&
    receipt.outcome === (decision.status === 'held' ? 'refund-required' : decision.restored ? 're-reserved' : 'settled')
}

/** Staff-only view for an attested order that is not yet settled. */
export async function readTransferDisposition(req: PayloadRequest, orderID: string, attemptID: string) {
  if (!isCmsSuperAdmin(req.user)) return undefined
  const saved = await findCommerce(req, 'commerce-reconciliations', 'scope', transferDispositionScope(orderID))
  if (!saved) return 'receipt-review'
  const disposition = transferDispositionSchema.parse(saved.state)
  if (disposition.orderID !== orderID || disposition.transactionID !== attemptID) {
    throw new Error('Held transfer disposition mismatch')
  }
  // A read may have fetched the old held document just before a settlement committed.
  return disposition.outcome === 'refund-required' ? disposition.outcome : 'receipt-review'
}

export async function placeAwaitingTransfer(req: PayloadRequest, row: PaymentTransaction,
  lockedSettings?: Awaited<ReturnType<typeof readBankTransferSettings>>) {
  await requirePaymentTransaction(req)
  const snapshot = row.toss.snapshot
  const direct = row.checkoutMethod === 'bank-transfer'
  if (req.user?.collection !== 'users' || String(req.user.id) !== snapshot.customerID || row.order || row.status !== 'pending'
    || (direct ? row.toss.paymentMode !== 'manual' : row.toss.paymentMode !== 'test')
    || row.commerceReviewHold || row.commerceResolutionConflict) throw new Error('Invalid transfer attempt')
  const { reservation } = await lockReservationContext(req, row.id)
  if (reservation.state !== 'reserved' || reservation.order != null || reservation.snapshotHash !== row.toss.snapshotHash
    || relationshipID(reservation.customer) !== snapshot.customerID || relationshipID(reservation.product) !== snapshot.productID
    || optionalRelationshipID(reservation.event) !== snapshot.eventID || reservation.quantity !== snapshot.quantity) throw new Error('Transfer hold mismatch')
  const settings = lockedSettings ?? await readBankTransferSettings(req.payload, req)
  if (direct && !settings.enabled) throw new APIError('Bank transfer unavailable', 409)
  return withCommerceWrite(req, async () => {
    const order = await createCommerce(req, 'orders', {
      commerceVersion: 'commerce-v1', commerceSnapshot: snapshot, commerceAttemptID: row.id, transactions: [row.id],
      customer: snapshot.customerID, amount: snapshot.totalAmount, currency: snapshot.currency, items: row.items,
      shippingAddress: snapshot.shippingAddress, status: 'awaiting-transfer',
      paymentProvider: direct ? 'bank-transfer' : 'toss',
      paymentMode: row.toss.paymentMode, paymentMethod: row.checkoutMethod, paymentChannel: row.toss.clientKey,
      transferReference: randomBytes(6).toString('hex').toUpperCase(),
      transferDeadline: new Date(Date.now() + settings.deadlineHours * 3_600_000).toISOString(),
      ...(settings.enabled ? { transferBankName: settings.bankName, transferHolder: settings.holder,
        transferAccountNumber: settings.accountNumber } : {}),
    })
    await updateCommerce(req, 'commerce-reservations', reservation.id, { order: order.id })
    await updateCommerce(req, 'transactions', row.id, { status: 'processing', order: order.id })
    // The buyer placed an order. Close this cart, but do not consume stock or settle the reservation.
    await updateCommerce(req, 'carts', snapshot.cartID, { purchasedAt: new Date().toISOString() })
    // A direct transfer order carries its account details: email them once the order commits.
    if (direct && settings.enabled) queueOrderMail(req, 'bank-transfer', order.id, snapshot.customerID)
    return { message: 'Awaiting transfer', outcome: 'awaiting-transfer' as const, transactionID: row.id, orderID: order.id }
  })
}

function assertTransferLedger(order: CommerceDocument, tx: CommerceDocument,
  { reservation, product }: Awaited<ReturnType<typeof lockReservationContext>>, receiptRecorded = false) {
  const snapshot = purchaseSnapshotSchema.parse(order.commerceSnapshot)
  const historical = tx.paymentMethod === 'portone'
  const source = z.object({ paymentMode: z.enum(['test','manual']), snapshot: purchaseSnapshotSchema,
    snapshotHash: z.string(), clientKey: z.string().optional(), channelKey: z.string().optional() })
    .parse(historical ? tx.portone : tx.toss)
  const channel = historical ? source.channelKey : source.clientKey
  const provider = order.paymentMethod === 'bank-transfer' ? 'bank-transfer' : tx.paymentMethod
  const placed = order.status === 'awaiting-transfer' || receiptRecorded && reservation.state === 'reserved'
  if (order.commerceVersion !== 'commerce-v1' || order.commerceAttemptID !== tx.id || reservation.attemptID !== tx.id ||
    !Array.isArray(order.transactions) || order.transactions.length !== 1 || relationshipID(order.transactions[0]) !== tx.id ||
    relationshipID(order.customer) !== snapshot.customerID || tx.status !== (placed ? 'processing' : 'cancelled') || relationshipID(tx.order) !== order.id ||
    relationshipID(tx.customer) !== snapshot.customerID || relationshipID(tx.cart) !== snapshot.cartID ||
    (!historical && tx.paymentMethod !== 'toss') || (order.paymentProvider != null ? order.paymentProvider !== provider : historical) ||
    tx.amount !== snapshot.totalAmount || order.amount !== tx.amount ||
    tx.currency !== snapshot.currency || order.currency !== tx.currency || tx.commerceResolutionConflict || tx.commerceReviewHold ||
    tx.checkoutMethod !== order.paymentMethod || !channel || channel !== order.paymentChannel || source.paymentMode !== order.paymentMode ||
    (order.paymentMethod === 'card' ? source.paymentMode !== 'test' : order.paymentMethod !== 'bank-transfer' || source.paymentMode !== 'manual') ||
    reservation.state !== (placed ? 'reserved' : 'released') || relationshipID(reservation.order) !== order.id ||
    source.snapshotHash !== commerceSnapshotHash(snapshot) || source.snapshotHash !== commerceSnapshotHash(source.snapshot) ||
    reservation.snapshotHash !== source.snapshotHash || reservation.releaseID !== snapshot.releaseID ||
    product.id !== snapshot.productID || relationshipID(reservation.customer) !== snapshot.customerID ||
    (snapshot.version === 3 ? !sameTicketTarget(reservation.ticketTarget, snapshot.ticketTarget) : reservation.ticketTarget != null) ||
    optionalRelationshipID(reservation.event) !== snapshot.eventID || reservation.quantity !== snapshot.quantity ||
    receiptRecorded !== (order.transferConfirmedAt != null && order.transferConfirmedBy != null) ||
    (!receiptRecorded && (order.transferConfirmedAt != null || order.transferConfirmedBy != null))) throw new Error('Transfer ledger mismatch')
  return snapshot
}

async function changeTransfer(req: PayloadRequest, first: CommerceDocument, action: 'cancel' | 'expire') {
  const attemptID = z.uuid().parse(first.commerceAttemptID)
  const context = await lockReservationContext(req, attemptID)
  const order = await readCommerce(req, 'orders', first.id)
  if (order.status !== 'awaiting-transfer') return order
  const due = Date.parse(String(order.transferDeadline))
  if (!Number.isFinite(due)) throw new Error('Transfer deadline unavailable')
  if (action === 'expire' && due > Date.now()) return order
  assertTransferLedger(order, await readCommerce(req, 'transactions', attemptID), context)

  decisions.set(req, { orderID: order.id, status: 'cancelled' })
  try {
    return await withCommerceWrite(req, async () => {
      await releaseReservation({ req, attemptID, verifiedReason: 'confirmed-cancel',
        providerEventID: `${action === 'expire' ? 'transfer-expired' : 'staff-cancelled'}:${order.id}` })
      await updateCommerce(req, 'transactions', attemptID, { status: 'cancelled' })
      return updateCommerce(req, 'orders', order.id, { status: 'cancelled' })
    })
  } finally { decisions.delete(req) }
}

async function attestBankReceipt(req: PayloadRequest, orderID: string, receivedAt: string, staffID: string) {
  const first = await readCommerce(req, 'orders', orderID)
  const attemptID = z.uuid().parse(first.commerceAttemptID)
  const context = await lockReservationContext(req, attemptID)
  const order = await readCommerce(req, 'orders', orderID)
  const previous = await findCommerce(req, 'commerce-reconciliations', 'scope', transferReceiptScope(order.id))
  if (previous) {
    const receipt = transferReceiptSchema.parse(previous.state)
    if (receipt.orderID !== order.id || receipt.transactionID !== attemptID ||
      receipt.receivedAt !== receivedAt || Date.parse(receipt.receivedAt) !== Date.parse(String(order.transferConfirmedAt)) ||
      receipt.staffID !== order.transferConfirmedBy) throw new APIError('Transfer receipt already recorded', 409, undefined, true)
    return receipt
  }
  if (order.status !== 'awaiting-transfer' && order.status !== 'cancelled') throw new APIError('Order does not accept a transfer receipt', 409, undefined, true)
  const now = Date.now()
  const placedAt = Date.parse(String(order.createdAt))
  // Order creation can include milliseconds; the bank receipt is entered to the second.
  if (!Number.isFinite(placedAt) || Date.parse(receivedAt) < Math.floor(placedAt / 1000) * 1000 ||
    Date.parse(receivedAt) > now) throw new APIError('Transfer receipt time does not match this order', 409, undefined, true)
  assertTransferLedger(order, await readCommerce(req, 'transactions', attemptID), context)
  const releaseEvidence = context.reservation.state === 'released' ? z.string().min(1).max(200).parse(context.reservation.providerEventID) : null
  const receipt = transferReceiptSchema.parse({ orderID, transactionID: attemptID, staffID, receivedAt,
    recordedAt: new Date(now).toISOString(), releaseEvidence })
  decisions.set(req, { orderID, status: 'held', transactionID: attemptID, receipt: true })
  try {
    // From this commit on, neither expiry nor Cancel may release this order as unpaid.
    await updateCommerce(req, 'orders', orderID, { status: 'held', transferConfirmedAt: receivedAt, transferConfirmedBy: staffID })
    await createCommerce(req, 'commerce-reconciliations', { scope: transferReceiptScope(orderID), state: receipt })
    return receipt
  } finally { decisions.delete(req) }
}

async function transferTicketAvailable(req: PayloadRequest, orderID: string,
  snapshot: ReturnType<typeof purchaseSnapshotSchema.parse>, event: CommerceDocument | null) {
  const ticket = snapshot.version === 3 ? snapshot.ticketTarget : snapshot.version === 2 ? snapshot.memberTicketTarget : undefined
  if (!ticket) return true
  const guest = snapshot.version === 3
  if (!event || !matchesFrozenEventTicket(event, guest ? 'guest' : 'member', snapshot.productID, ticket)) return false
  if (guest) return true
  const occupancyKey = eventAccountKey(event.id, snapshot.customerID)
  // Match the settlement hook: order benefits -> order admissions -> event account.
  await lockCommerce(req, [`order-benefits:${orderID}`])
  await lockCommerce(req, [`order-admissions:${orderID}`])
  await lockCommerce(req, [`event-account:${occupancyKey}`])
  return !await findCommerce(req, 'commerce-admissions', 'eventAccountKey', occupancyKey)
}

async function settleBankReceipt(req: PayloadRequest, receipt: z.infer<typeof transferReceiptSchema>) {
  const { orderID, transactionID: attemptID } = receipt
  const context = await lockReservationContext(req, attemptID)
  const order = await readCommerce(req, 'orders', orderID)
  const previous = await findCommerce(req, 'commerce-reconciliations', 'scope', transferDispositionScope(orderID))
  if (previous) {
    const disposition = transferDispositionSchema.parse(previous.state)
    if (disposition.orderID !== orderID || disposition.transactionID !== attemptID) throw new Error('Transfer disposition mismatch')
    return { status: disposition.outcome === 'refund-required' ? 'refund-required' : 'processing' } as const
  }
  if (order.status !== 'held' || Date.parse(String(order.transferConfirmedAt)) !== Date.parse(receipt.receivedAt) ||
    order.transferConfirmedBy !== receipt.staffID) throw new Error('Transfer receipt mismatch')
  const snapshot = assertTransferLedger(order, await readCommerce(req, 'transactions', attemptID), context, true)
  const stock = snapshot.version === 2
    ? await req.payload.findByID({ collection: 'variants', id: snapshot.variantID, req, depth: 0, overrideAccess: true, disableErrors: true }) as unknown as CommerceDocument | null
    : context.product
  const validStock = stock && (snapshot.version !== 2 || optionalRelationshipID(stock.product) === snapshot.productID) ? stock : null
  const released = context.reservation.state === 'released'
  if (released ? receipt.releaseEvidence !== context.reservation.providerEventID : receipt.releaseEvidence !== null) {
    throw new Error('Transfer release evidence changed')
  }
  const available = validStock && await transferTicketAvailable(req, orderID, snapshot, context.event)
  const restored = released && !!validStock && !!available && await restoreExpiredTransferReservation(req, orderID, snapshot, context, validStock)
  const canSettle = !!validStock && !!available && (restored || !released && counter(validStock.inventory) >= snapshot.quantity)
  if (!canSettle && !released) {
    await releaseReservation({ req, attemptID, verifiedReason: 'confirmed-cancel', providerEventID: `transfer-refund-required:${orderID}` })
    await updateCommerce(req, 'transactions', attemptID, { status: 'cancelled' })
  }
  decisions.set(req, { orderID, status: canSettle ? 'processing' : 'held', transactionID: attemptID, restored })
  try {
    if (canSettle && validStock) {
      await updateCommerce(req, 'orders', orderID, { status: 'processing' })
      // Only actual receipt consumes inventory and runs the existing settlement/grant hook.
      const updated = await req.payload.db.updateOne({ collection: snapshot.version === 2 ? 'variants' : 'products', id: validStock.id,
        data: { inventory: { $inc: -snapshot.quantity } }, req })
      if (!updated) throw new Error('Reserved stock unavailable')
      await updateCommerce(req, 'transactions', attemptID, { status: 'succeeded' })
    }
    await createCommerce(req, 'commerce-reconciliations', { scope: transferDispositionScope(orderID),
      state: transferDispositionSchema.parse({ orderID, transactionID: attemptID,
        outcome: canSettle ? (restored ? 're-reserved' : 'settled') : 'refund-required' }) })
    return { status: canSettle ? 'processing' : 'refund-required' } as const
  } finally { decisions.delete(req) }
}

export async function receiveBankTransfer(req: PayloadRequest, orderID: string, receivedAt: string) {
  if (!isCmsSuperAdmin(req.user) || !req.user) throw new APIError('Staff confirmation required', 403)
  const timestamp = new Date(z.iso.datetime({ offset: true }).parse(receivedAt)).toISOString()
  const staffID = String(req.user.id)
  const receipt = await inPaymentTransaction(req, () => withCommerceWrite(req, () => attestBankReceipt(req, z.uuid().parse(orderID), timestamp, staffID)))
  try {
    return await inPaymentTransaction(req, () => withCommerceWrite(req, () => settleBankReceipt(req, receipt)))
  } catch {
    // The wire receipt is already durable. Unknown settlement must neither cancel nor authorize a refund.
    req.payload.logger.error({ msg: 'Attested transfer settlement requires review', orderID })
    return { status: 'receipt-review' } as const
  }
}

export async function manageBankTransfer(req: PayloadRequest, orderID: string, action: 'cancel' | 'expire') {
  if (!isCmsSuperAdmin(req.user)) throw new APIError('Staff confirmation required', 403)
  return inPaymentTransaction(req, async () => {
    const first = await readCommerce(req, 'orders', z.uuid().parse(orderID))
    if (first.status !== 'awaiting-transfer') {
      if (first.transferReference && first.status === 'cancelled') return { status: 'cancelled' }
      throw new APIError('Order is not awaiting transfer', 409, undefined, true)
    }
    const current = await changeTransfer(req, first, action)
    if (current.status !== 'awaiting-transfer' && current.status !== 'cancelled') {
      // A staff receipt won the race; Cancel does not reinterpret it.
      throw new APIError('Order is not awaiting transfer', 409, undefined, true)
    }
    return { status: current.status }
  })
}

// No running Payload scheduler. Each overdue order releases in its own transaction; concurrent read/receive/cancel serialize.
const expiryCursors = new WeakMap<Payload, string>()
export async function sweepExpiredTransfers(req: PayloadRequest) {
  const cursor = expiryCursors.get(req.payload)
  const expired = { transferDeadline: { less_than_equal: new Date().toISOString() } }
  const found = await req.payload.find({ collection: 'orders', req, overrideAccess: true, depth: 0, limit: 32,
    sort: 'id', where: { and: [{ status: { equals: 'awaiting-transfer' } }, expired, ...(cursor ? [{ id: { greater_than: cursor } }] : [])] },
    select: { transferDeadline: true } })
  // A damaged or quarantined order remains held, but cannot starve later pages. Wrap after the tail.
  if (found.hasNextPage && found.docs.length) expiryCursors.set(req.payload, found.docs[found.docs.length - 1].id)
  else expiryCursors.delete(req.payload)
  for (const { id } of found.docs) {
    try {
      await inPaymentTransaction(req, async () => {
        const first = await readCommerce(req, 'orders', id)
        if (first.status === 'awaiting-transfer') await changeTransfer(req, first, 'expire')
      })
    } catch {
      // Keep questionable inventory held; a single quarantined order must not take down the whole storefront.
      req.payload.logger.error({ msg: 'Overdue transfer requires ledger review', orderID: id })
    }
  }
}

// Public offer reads can be the only way a buyer discovers a sold-out item. Coalesce concurrent reads (including
// the shop's parallel edition cards); never borrow the viewer's transaction, nor take locks while quoting inside one.
const expiryReads = new WeakMap<Payload, Promise<void>>()
export async function releaseDueBeforeAvailability(payload: Payload, req?: PayloadRequest) {
  if (await req?.transactionID) return
  const running = expiryReads.get(payload)
  if (running) return running
  const scan = createLocalReq({}, payload).then(sweepExpiredTransfers)
  expiryReads.set(payload, scan)
  try { await scan } finally { expiryReads.delete(payload) }
}

export async function expireOwnedTransfer(req: PayloadRequest, orderID: string) {
  try { return await readOwnedTransfer(req, orderID) }
  catch { throw new Error('Transfer details could not be read') }
}

async function ownedAwaitingTransfer(req: PayloadRequest, orderID: string) {
  if (req.user?.collection !== 'users' || !z.uuid().safeParse(orderID).success) return null
  const owner = String(req.user.id)
  const found = await req.payload.findByID({ collection: 'orders', id: orderID, req, overrideAccess: false, disableErrors: true, depth: 0,
    select: { customer: true, status: true, transferDeadline: true, commerceAttemptID: true } })
  if (found?.status !== 'awaiting-transfer' || found.customer !== owner ||
    req.user?.collection !== 'users' || String(req.user.id) !== owner) return null
  return { owner, first: found as unknown as CommerceDocument }
}

/** Payment recovery can release a due hold; it never reads or returns transfer instructions. */
export async function expireOwnedTransferHold(req: PayloadRequest, orderID: string): Promise<void> {
  try {
    const owned = await ownedAwaitingTransfer(req, orderID)
    if (owned && Date.parse(String(owned.first.transferDeadline)) <= Date.now()) {
      await inPaymentTransaction(req, () => changeTransfer(req, owned.first, 'expire'))
    }
  } catch { throw new Error('Transfer hold could not be checked') }
}

async function readOwnedTransfer(req: PayloadRequest, orderID: string) {
  const owned = await ownedAwaitingTransfer(req, orderID)
  if (!owned) return null
  const { owner, first } = owned
  return inPaymentTransaction(req, async () => {
    const attemptID = z.uuid().parse(first.commerceAttemptID)
    const context = await lockReservationContext(req, attemptID)
    const order = await changeTransfer(req, first, 'expire')
    const payable = () => order.status === 'awaiting-transfer' && order.customer === owner &&
      Date.parse(String(order.transferDeadline)) > Date.now() && req.user?.collection === 'users' && String(req.user.id) === owner
    if (!payable()) return null
    assertTransferLedger(order, await readCommerce(req, 'transactions', attemptID), context)
    // Only this private projection opts into the hidden field, after owner and payable status are checked under lock.
    const saved = await req.payload.findByID({ collection: 'orders', id: orderID, req, overrideAccess: true, showHiddenFields: true,
      depth: 0, select: { transferBankName: true, transferHolder: true, transferAccountNumber: true } })
    let details = { bankName: saved.transferBankName ?? '', holder: saved.transferHolder ?? '', accountNumber: saved.transferAccountNumber ?? '' }
    if (!details.accountNumber && order.paymentMode === 'test') {
      const settings = await readBankTransferSettings(req.payload, req)
      if (settings.enabled && payable()) {
        await editTransfer(req, orderID, 'instructions', { transferBankName: settings.bankName, transferHolder: settings.holder,
          transferAccountNumber: settings.accountNumber })
        details = { bankName: settings.bankName, holder: settings.holder, accountNumber: settings.accountNumber }
      }
    }
    return payable() ? { amount: counter(order.amount), reference: String(order.transferReference),
      deadline: String(order.transferDeadline), ...details } : null
  })
}
