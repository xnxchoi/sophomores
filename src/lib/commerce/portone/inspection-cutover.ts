import { APIError, type Endpoint, type PayloadRequest } from 'payload'
import { z } from 'zod'
import { isCmsSuperAdmin } from '../../auth/access'
import { loadPortOneConfig } from '../../tickets/portone/config'
import { paymentIdFromOrderId } from '../../tickets/portone/payment-id'
import { assertCommerceBrowserAuthority, withCommerceWrite } from '../access'
import { inPaymentTransaction, lockCommerce, relationshipID, updateCommerce } from '../_shared/transaction'
import { readCommerceJSON } from '../_shared/request-body'
import { lockReservationContext, releaseReservation } from '../reservations'
import { paidReviewCustomerLock } from './accounting'
import { readPortOneTransaction } from './adapter'
import { hasInspectionOrderEvidence, hasInspectionRetirementEvidence, inspectionRetirementEvidence, isPinnedInspectionAttempt, matchesInspectionReservation } from './inspection-retirement'
import { nativeProductionCheckoutState } from './native-live'

async function retirePreOrderTestAttempt(req: PayloadRequest, first: Awaited<ReturnType<typeof readPortOneTransaction>>, staff: PayloadRequest['user'], evidenceID: string) {
  const { id, portone: { paymentID } } = first
  return inPaymentTransaction(req, async () => {
    await lockCommerce(req, [paidReviewCustomerLock(first.portone.snapshot.customerID)])
    await lockCommerce(req, [`cart:${first.portone.snapshot.cartID}`])
    const { reservation } = await lockReservationContext(req, id)
    const row = await readPortOneTransaction(req, paymentID)
    if (req.user !== staff || !isCmsSuperAdmin(req.user) || !isPinnedInspectionAttempt(row) ||
      row.portone.snapshotHash !== first.portone.snapshotHash) throw new Error('Attempt authority changed')
    if (row.order != null) {
      if (reservation.order == null || relationshipID(row.order) !== relationshipID(reservation.order) ||
        !matchesInspectionReservation(row, reservation)) throw new Error('Order linkage requires review')
      return 'linked' as const
    }
    if (!['pending', 'processing'].includes(row.status)) return 'terminal' as const
    if (reservation.state !== 'reserved' || reservation.order != null ||
      !matchesInspectionReservation(row, reservation) || await hasInspectionOrderEvidence(req, id)) {
      throw new Error('Unlinked TEST attempt requires review')
    }
    // Inspection cannot take card funds. Record the local cancellation, not a fictional provider event.
    return withCommerceWrite(req, async () => {
      if (req.user !== staff || !isCmsSuperAdmin(req.user)) throw new Error('Staff principal changed')
      await releaseReservation({ req, attemptID: id, verifiedReason: 'confirmed-cancel', providerEventID: evidenceID })
      await updateCommerce(req, 'transactions', id, { status: 'cancelled' })
      if (req.user !== staff || !isCmsSuperAdmin(req.user)) throw new Error('Staff principal changed')
      return 'retired' as const
    })
  })
}

const inputSchema = z.strictObject({ after: z.uuid().optional() })
const reply = (status: number, body: unknown) => Response.json(body, { status,
  headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } })

/** Bounded operator-led cutover, not a browser/cart flow and never a PortOne API call. */
export const inspectionCutoverEndpoint: Endpoint = {
  path: '/commerce/portone/inspection-cutover', method: 'post', handler: async req => {
    try {
      const staff = req.user
      if (!isCmsSuperAdmin(staff) || !staff) return reply(403, { outcome: 'forbidden' })
      const config = loadPortOneConfig()
      if (!config || config.origin !== 'https://sophomores.co' || nativeProductionCheckoutState(config) !== 'live') {
        return reply(409, { outcome: 'live-runtime-required' })
      }
      assertCommerceBrowserAuthority(req, config.origin, 'mutation')
      const parsed = inputSchema.safeParse(await readCommerceJSON(req))
      if (!parsed.success) return reply(400, { outcome: 'invalid-request' })
      const evidenceID = inspectionRetirementEvidence(String(staff.id))
      if (req.user !== staff || !hasInspectionRetirementEvidence(evidenceID)) return reply(403, { outcome: 'forbidden' })
      const found = await req.payload.find({ collection: 'transactions', req, overrideAccess: true, depth: 0, limit: 16,
        sort: 'id', where: { and: [
          { status: { in: ['pending', 'processing'] } }, { paymentMethod: { equals: 'portone' } },
          { or: [{ 'portone.paymentMode': { equals: 'test' } }, { 'portone.paymentMode': { exists: false } }] },
          ...(parsed.data.after ? [{ id: { greater_than: parsed.data.after } }] : []),
        ] } })
      const retired: string[] = []
      const linked: string[] = []
      const review: string[] = []
      for (const { id } of found.docs) {
        if (req.user !== staff) throw new APIError('Staff principal changed', 403)
        try {
          const row = await readPortOneTransaction(req, paymentIdFromOrderId(id))
          if (!isPinnedInspectionAttempt(row)) {
            if (row.portone.paymentMode == null && row.portone.storeID === config.storeId && row.portone.channelKey === config.channelKey) continue
            review.push(id)
            continue
          }
          const result = await retirePreOrderTestAttempt(req, row, staff, evidenceID)
          if (result === 'retired') retired.push(id)
          if (result === 'linked') linked.push(id)
        } catch {
          review.push(id)
        }
      }
      if (req.user !== staff) return reply(403, { outcome: 'forbidden' })
      return reply(200, { retired, linked, review, next: found.hasNextPage ? found.docs.at(-1)?.id : null })
    } catch (error) {
      return reply(error instanceof APIError ? error.status : error instanceof SyntaxError ? 400 : 503, { outcome: 'unavailable' })
    }
  },
}
