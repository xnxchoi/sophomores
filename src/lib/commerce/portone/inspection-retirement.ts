import type { PayloadRequest } from 'payload'
import { findCommerce, relationshipID, type CommerceDocument } from '../_shared/transaction'
import { sameTicketTarget } from '../event-tickets'
import { optionalRelationshipID } from '../purchase-snapshot'
import { isPinnedSandboxChannel, reviewedTestChannel } from '../../tickets/portone/config'
import type { PortOneTransaction } from './adapter'

export const inspectionRetirementEvidence = (staffID: string) => `inspection-cutover:${staffID}`
export const hasInspectionRetirementEvidence = (value: unknown) =>
  typeof value === 'string' && /^inspection-cutover:[\w-]{1,128}$/.test(value)

export function isPinnedInspectionAttempt(row: PortOneTransaction) {
  const { storeID: storeId, channelKey, paymentMode } = row.portone
  return row.checkoutMethod === 'card' && (paymentMode === 'test' || paymentMode == null) &&
    ((storeId === reviewedTestChannel?.storeId && channelKey === reviewedTestChannel?.channelKey) ||
      isPinnedSandboxChannel({ storeId, channelKey }))
}

export function matchesInspectionReservation(row: PortOneTransaction, reservation: CommerceDocument): boolean {
  const snapshot = row.portone.snapshot
  return reservation.attemptID === row.id && reservation.snapshotHash === row.portone.snapshotHash &&
    relationshipID(reservation.customer) === snapshot.customerID &&
    relationshipID(reservation.product) === snapshot.productID && optionalRelationshipID(reservation.event) === snapshot.eventID &&
    reservation.releaseID === snapshot.releaseID && reservation.quantity === snapshot.quantity &&
    (snapshot.version === 3 ? sameTicketTarget(reservation.ticketTarget, snapshot.ticketTarget) : reservation.ticketTarget == null) &&
    Array.isArray(reservation.returnedUnits) && reservation.returnedUnits.length === 0
}

export async function hasInspectionOrderEvidence(req: PayloadRequest, transactionID: string): Promise<boolean> {
  const [orders, admissions, grants] = await Promise.all([
    req.payload.find({ collection: 'orders', req, overrideAccess: true, depth: 0, limit: 1, where: {
      or: [{ transactions: { equals: transactionID } }, { commerceAttemptID: { equals: transactionID } }],
    } }),
    req.payload.find({ collection: 'commerce-admissions', req, overrideAccess: true, depth: 0, limit: 1,
      where: { transaction: { equals: transactionID } } }),
    req.payload.find({ collection: 'commerce-key-grant-intents', req, overrideAccess: true, depth: 0, limit: 1,
      where: { payment: { equals: transactionID } } }),
  ])
  return [orders, admissions, grants].some(found => found.docs.length > 0 || found.totalDocs > 0)
}

/** The durable local disposition isn't a provider refund or inferred from a missing result. */
export async function isRetiredInspectionAttempt(req: PayloadRequest, row: PortOneTransaction,
  knownReservation?: CommerceDocument): Promise<boolean> {
  if (row.status !== 'cancelled' || row.order != null || row.checkoutMethod !== 'card' ||
    (row.portone.paymentMode !== 'test' && row.portone.paymentMode != null)) return false
  const reservation = knownReservation ?? await findCommerce(req, 'commerce-reservations', 'attemptID', row.id)
  return !!reservation && reservation.state === 'released' && reservation.order == null &&
    reservation.releaseReason === 'confirmed-cancel' && hasInspectionRetirementEvidence(reservation.providerEventID) &&
    matchesInspectionReservation(row, reservation) && !await hasInspectionOrderEvidence(req, row.id)
}
