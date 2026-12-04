import { createLocalReq, type Payload } from 'payload'
import { z } from 'zod'
import { withCommerceWrite } from '../access'
import { createCommerce, findCommerce, inCommerceTransaction, updateCommerce } from '../_shared/transaction'
import { tossKeyFingerprint } from '../toss/config'
import { adapterConfig, type AdapterDependencies } from './adapter'
import { reconcileProviderPayment } from './endpoints'
import { paymentIdFromOrderId } from './payment-id'
import { reconciliationPolicy } from './policy'

export const paymentRecheckScope = 'reconciliation-payment-recheck'
export const paymentRecheckState = z.strictObject({ after: z.uuid().nullable() })
const batchSize = 12
const tickMs = 25_000

/** One bounded batch under the runner's cross-host lock, independently of the grant signer. */
export async function runPaymentRecheck(payload: Payload, deps: AdapterDependencies = {}, now = Date.now) {
  const req = await createLocalReq({}, payload)
  const config = adapterConfig(deps, req)
  const started = now()
  const previous = await findCommerce(req, 'commerce-reconciliations', 'scope', paymentRecheckScope)
  const after = previous ? paymentRecheckState.parse(previous.state).after : null
  const found = await payload.find({ collection: 'transactions', req, overrideAccess: true, depth: 0, limit: batchSize, sort: 'id',
    select: { createdAt: true }, where: { and: [
      { paymentMethod: { equals: 'toss' } }, { checkoutMethod: { equals: 'card' } },
      { 'toss.keyFingerprint': { equals: tossKeyFingerprint(config) } },
      { status: { in: ['pending', 'processing'] } }, { order: { exists: false } },
      { createdAt: { less_than_equal: new Date(started - reconciliationPolicy.escalationMs).toISOString() } },
      ...(after ? [{ id: { greater_than: after } }] : []),
    ] } })
  let cursor = after
  let checked = 0, deferred = 0, errors = 0
  for (const row of found.docs) {
    if (now() - started >= tickMs) break
    try {
      const response = await reconcileProviderPayment(await createLocalReq({}, payload), paymentIdFromOrderId(row.id), deps, undefined, true)
      // Only the shared transport ceiling stops the batch. A broken attempt must
      // not block the cursor and starve later attempts.
      if (response.status === 503 && (await response.json()).outcome === 'rate-stop') break
      if (!response.ok) deferred++
    } catch { errors++ }
    checked++
    cursor = row.id
  }
  const next = checked === found.docs.length && !found.hasNextPage ? null : cursor
  if (next !== after) {
    await inCommerceTransaction(req, () => withCommerceWrite(req, async () => {
      if (previous) await updateCommerce(req, 'commerce-reconciliations', previous.id, { state: { after: next } })
      else await createCommerce(req, 'commerce-reconciliations', { scope: paymentRecheckScope, state: { after: next } })
    }))
  }
  return { outcome: 'ran', checked, deferred, errors } as const
}
