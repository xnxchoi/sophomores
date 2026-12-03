import { z } from 'zod'
import { providerPaymentId } from '../payments/payment-id'

export const tossWindowRequestSchema = z.object({
  clientKey: z.string().regex(/^(test|live)_gck_[A-Za-z0-9_]{8,120}$/),
  customerKey: z.string().min(2).max(50),
  orderId: providerPaymentId,
  orderName: z.string().min(1).max(100),
  amount: z.object({ currency: z.literal('KRW'), value: z.int().positive() }),
  successUrl: z.url(),
  failUrl: z.url(),
  customerEmail: z.email().optional(),
  customerName: z.string().max(100).optional(),
  metadata: z.object({ customerID: z.string().min(1).max(128), transactionID: z.uuid() }),
})

export type TossWindowRequest = z.infer<typeof tossWindowRequestSchema>
type SdkRequest = Omit<TossWindowRequest, 'amount' | 'clientKey' | 'customerKey'>
type PaymentWindow = {
  on(event: 'paymentRequest', listener: (event: { paymentMethod: { method: string } }) => void): void
  on(event: 'cancel', listener: () => void): void
  destroy(): Promise<void>
}
export type TossWidget = {
  setAmount(amount: TossWindowRequest['amount']): Promise<void>
  renderPaymentWindow(options: { orderName: string }): Promise<PaymentWindow>
  requestPayment(options: SdkRequest): Promise<unknown>
}
export type TossFactory = (clientKey: string) => { widgets(options: { customerKey: string }): TossWidget }

export const tossPaymentKey = z.string().min(1).max(200).regex(/^[\x21-\x7e]+$/)

export function readTossReturn(search: string, savedOrderId: string) {
  const params = new URLSearchParams(search)
  const [result, orderId, paymentKey, amount] = ['result', 'orderId', 'paymentKey', 'amount'].map((key) => {
    const values = params.getAll(key)
    return values.length === 1 ? values[0] : undefined
  })
  if (result !== 'success' || orderId !== savedOrderId || !amount || !/^[1-9][0-9]{0,15}$/.test(amount)) return null
  const parsed = z.object({ paymentKey: tossPaymentKey, amount: z.int().positive() })
    .safeParse({ paymentKey, amount: Number(amount) })
  return parsed.success ? parsed.data : null
}

// The V2 SDK has separate render and paymentRequest phases, with an explicit cancel event.
// Adapt that lifecycle to the existing checkout lock; no installed library owns that lock.
export async function openTossWindow(widget: TossWidget, request: TossWindowRequest, signal: AbortSignal) {
  const { clientKey: _clientKey, customerKey: _customerKey, amount, ...sdkRequest } = request
  signal.throwIfAborted()
  await widget.setAmount(amount)
  signal.throwIfAborted()
  const paymentWindow = await widget.renderPaymentWindow({ orderName: sdkRequest.orderName })
  let abort = () => {}
  try {
    signal.throwIfAborted()
    return await new Promise<'requested' | 'cancelled'>((resolve, reject) => {
      let requesting = false
      abort = () => reject(signal.reason)
      signal.addEventListener('abort', abort, { once: true })
      paymentWindow.on('cancel', () => {
        requesting = true
        resolve('cancelled')
      })
      paymentWindow.on('paymentRequest', async ({ paymentMethod }) => {
        if (requesting || signal.aborted) return
        requesting = true
        if (paymentMethod.method !== 'CARD') {
          reject(new Error('Unexpected payment method'))
          return
        }
        try {
          await widget.requestPayment(sdkRequest)
          resolve('requested')
        } catch (error) { reject(error) }
      })
    })
  } finally {
    signal.removeEventListener('abort', abort)
    await paymentWindow.destroy()
  }
}
