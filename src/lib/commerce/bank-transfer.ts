import { randomBytes } from 'node:crypto'
import { APIError, createLocalReq, type Payload, type PayloadRequest } from 'payload'
import { z } from 'zod'
import { isCmsSuperAdmin } from '../auth/access'
import { readBankTransferSettings } from '../../payload/globals/bank-transfer-settings'
import { withCommerceWrite } from './access'
import { counter, createCommerce, inPaymentTransaction, readCommerce, relationshipID, requirePaymentTransaction, updateCommerce, type CommerceDocument } from './_shared/transaction'
import { lockReservationContext, releaseReservation } from './reservations'
import { purchaseSnapshotSchema, optionalRelationshipID } from './purchase-snapshot'
import { commerceSnapshotHash } from './snapshot-hash'
import type { PortOneTransaction } from './portone/adapter'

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

const decisions = new WeakMap<PayloadRequest, { orderID: string; status: 'processing' | 'cancelled' }>()
export function isTransferDecision(req: PayloadRequest, orderID: string, status: unknown) {
  const decision = decisions.get(req)
  return decision?.orderID === orderID && decision.status === status
}

export async function placeAwaitingTransfer(req: PayloadRequest, row: PortOneTransaction,
  lockedSettings?: Awaited<ReturnType<typeof readBankTransferSettings>>) {
  await requirePaymentTransaction(req)
  const snapshot = row.portone.snapshot
  const direct = row.checkoutMethod === 'bank-transfer'
  if (req.user?.collection !== 'users' || String(req.user.id) !== snapshot.customerID || row.order || row.status !== 'pending'
    || (direct ? row.portone.paymentMode !== 'manual' : row.portone.paymentMode !== 'test')
    || row.commerceReviewHold || row.commerceResolutionConflict) throw new Error('Invalid transfer attempt')
  const { reservation } = await lockReservationContext(req, row.id)
  if (reservation.state !== 'reserved' || reservation.order != null || reservation.snapshotHash !== row.portone.snapshotHash
    || relationshipID(reservation.customer) !== snapshot.customerID || relationshipID(reservation.product) !== snapshot.productID
    || optionalRelationshipID(reservation.event) !== snapshot.eventID || reservation.quantity !== snapshot.quantity) throw new Error('Transfer hold mismatch')
  const settings = lockedSettings ?? await readBankTransferSettings(req.payload, req)
  if (direct && !settings.enabled) throw new APIError('Bank transfer unavailable', 409)
  return withCommerceWrite(req, async () => {
    const order = await createCommerce(req, 'orders', {
      commerceVersion: 'commerce-v1', commerceSnapshot: snapshot, commerceAttemptID: row.id, transactions: [row.id],
      customer: snapshot.customerID, amount: snapshot.totalAmount, currency: snapshot.currency, items: row.items,
      shippingAddress: snapshot.shippingAddress, status: 'awaiting-transfer',
      paymentProvider: direct ? 'bank-transfer' : 'portone',
      paymentMode: row.portone.paymentMode, paymentMethod: row.checkoutMethod, paymentChannel: row.portone.channelKey,
      transferReference: randomBytes(6).toString('hex').toUpperCase(),
      transferDeadline: new Date(Date.now() + settings.deadlineHours * 3_600_000).toISOString(),
      ...(settings.enabled ? { transferBankName: settings.bankName, transferHolder: settings.holder,
        transferAccountNumber: settings.accountNumber } : {}),
    })
    await updateCommerce(req, 'commerce-reservations', reservation.id, { order: order.id })
    await updateCommerce(req, 'transactions', row.id, { status: 'processing', order: order.id })
    // The buyer placed an order. Close this cart, but do not consume stock or settle the reservation.
    await updateCommerce(req, 'carts', snapshot.cartID, { purchasedAt: new Date().toISOString() })
    return { message: 'Awaiting transfer', outcome: 'awaiting-transfer' as const, transactionID: row.id, orderID: order.id }
  })
}

async function changeTransfer(req: PayloadRequest, first: CommerceDocument, action: 'receive' | 'cancel' | 'expire') {
  const attemptID = z.uuid().parse(first.commerceAttemptID)
  const { reservation, product } = await lockReservationContext(req, attemptID)
  const order = await readCommerce(req, 'orders', first.id)
  if (order.status !== 'awaiting-transfer') return order
  const snapshot = purchaseSnapshotSchema.parse(order.commerceSnapshot)
  const tx = await readCommerce(req, 'transactions', attemptID)
  const source = z.object({ paymentMode: z.enum(['test','manual']), snapshotHash: z.string(), channelKey: z.string() }).parse(tx.portone)
  if (order.commerceVersion !== 'commerce-v1' || order.commerceAttemptID !== attemptID ||
    !Array.isArray(order.transactions) || order.transactions.length !== 1 || relationshipID(order.transactions[0]) !== tx.id ||
    relationshipID(order.customer) !== snapshot.customerID || tx.status !== 'processing' || relationshipID(tx.order) !== order.id ||
    relationshipID(tx.customer) !== snapshot.customerID || tx.amount !== snapshot.totalAmount || order.amount !== tx.amount ||
    tx.currency !== snapshot.currency || order.currency !== tx.currency || tx.commerceResolutionConflict || tx.commerceReviewHold ||
    tx.checkoutMethod !== order.paymentMethod || source.channelKey !== order.paymentChannel || source.paymentMode !== order.paymentMode ||
    (order.paymentMethod === 'card' ? source.paymentMode !== 'test' : order.paymentMethod !== 'bank-transfer' || source.paymentMode !== 'manual') ||
    reservation.state !== 'reserved' || relationshipID(reservation.order) !== order.id ||
    source.snapshotHash !== commerceSnapshotHash(snapshot) || reservation.snapshotHash !== source.snapshotHash ||
    product.id !== snapshot.productID || relationshipID(reservation.customer) !== snapshot.customerID ||
    optionalRelationshipID(reservation.event) !== snapshot.eventID || reservation.quantity !== snapshot.quantity) throw new Error('Transfer ledger mismatch')
  const due = Date.parse(String(order.transferDeadline))
  if (!Number.isFinite(due)) throw new Error('Transfer deadline unavailable')
  const expired = due <= Date.now()
  if (action === 'expire' && !expired) return order
  const received = action === 'receive' && !expired
  const status = received ? 'processing' : 'cancelled'
  decisions.set(req, { orderID: order.id, status })
  try {
    return await withCommerceWrite(req, async () => {
      if (!received) {
        await releaseReservation({ req, attemptID, verifiedReason: 'confirmed-cancel', providerEventID: `${expired ? 'transfer-expired' : 'staff-cancelled'}:${order.id}` })
        await updateCommerce(req, 'transactions', tx.id, { status: 'cancelled' })
        return updateCommerce(req, 'orders', order.id, { status })
      }
      if (!isCmsSuperAdmin(req.user) || !req.user) throw new Error('Staff confirmation required')
      const stock = snapshot.version === 2 ? await readCommerce(req, 'variants', snapshot.variantID) : product
      if (snapshot.version === 2 && optionalRelationshipID(stock.product) !== product.id || counter(stock.inventory) < snapshot.quantity) throw new Error('Reserved stock unavailable')
      const paid = await updateCommerce(req, 'orders', order.id, { status, transferConfirmedAt: new Date().toISOString(), transferConfirmedBy: String(req.user.id) })
      // Same atomic inventory primitive used by the ecommerce plugin finalizer. Only actual receipt consumes stock.
      const updated = await req.payload.db.updateOne({ collection: snapshot.version === 2 ? 'variants' : 'products', id: stock.id,
        data: { inventory: { $inc: -snapshot.quantity } }, req })
      if (!updated) throw new Error('Reserved stock unavailable')
      await updateCommerce(req, 'transactions', tx.id, { status: 'succeeded' }) // normal settlement + ticket grant hook
      return paid
    })
  } finally { decisions.delete(req) }
}

export async function manageBankTransfer(req: PayloadRequest, orderID: string, action: 'receive' | 'cancel' | 'expire') {
  if (!isCmsSuperAdmin(req.user)) throw new APIError('Staff confirmation required', 403)
  return inPaymentTransaction(req, async () => {
    const first = await readCommerce(req, 'orders', z.uuid().parse(orderID))
    if (first.status !== 'awaiting-transfer') {
      if (first.transferReference && (action === 'receive' && first.transferConfirmedAt && first.status === 'processing' ||
        first.status === 'cancelled')) return { status: String(first.status) }
      throw new APIError('Order is not awaiting transfer', 409)
    }
    const current = await changeTransfer(req, first, action)
    return { status: String(current.status) }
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

async function readOwnedTransfer(req: PayloadRequest, orderID: string) {
  if (req.user?.collection !== 'users' || !z.uuid().safeParse(orderID).success) return null
  const owner = String(req.user.id)
  const found = await req.payload.findByID({ collection: 'orders', id: orderID, req, overrideAccess: false, disableErrors: true, depth: 0 })
  if (!found || found.status !== 'awaiting-transfer' || relationshipID(found.customer) !== owner) return null
  const first = found as unknown as CommerceDocument
  const current = Date.parse(String(first.transferDeadline)) > Date.now() && first.transferAccountNumber ? first
    : await inPaymentTransaction(req, async () => {
      const order = await changeTransfer(req, first, 'expire')
      if (order.status !== 'awaiting-transfer' || order.paymentMode !== 'test' || order.transferAccountNumber) return order
      // Inspection may start before the owner fills in the global. Bind details once, never replace a previously issued account.
      const settings = await readBankTransferSettings(req.payload, req)
      if (!settings.enabled) return order
      return editTransfer(req, order.id, 'instructions', { transferBankName: settings.bankName, transferHolder: settings.holder, transferAccountNumber: settings.accountNumber })
    })
  if (current.status !== 'awaiting-transfer' || relationshipID(current.customer) !== owner ||
    req.user?.collection !== 'users' || String(req.user.id) !== owner) return null
  return { amount: counter(current.amount), reference: String(current.transferReference), deadline: String(current.transferDeadline),
    bankName: String(current.transferBankName ?? ''), holder: String(current.transferHolder ?? ''), accountNumber: String(current.transferAccountNumber ?? '') }
}
