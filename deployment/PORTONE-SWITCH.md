# Switch card checkout from inspection to live

During inspection, a successful TEST card payment reserves the order; it is **not money received**. Keep the key-job timer off. Keep inspection orders: an order paid separately by wire is honoured through **Transfer received** in Payload. The switch does not promote or discard existing orders.

Before inviting buyers, the owner enters the bank, holder and account number under **Bank transfer settings** in Payload, sets the deadline (default: 48 hours), and enables transfers. Do not put banking details in environment files, logs or handoffs. Check the private order page for the amount, transfer reference and deadline.

After PortOne approves the production channel, the owner or authorised operator does the following **in order**:

1. **Pause new inspection starts at ingress** (POST `/api/payments/portone/initiate` and `/resume` under the same payment prefix). Let in-flight TEST confirmations finish; check the inspection console and keep any linked bank-transfer orders. Do not count a TEST authorization as money. Finish or stop the old inspection runtime and its handlers before running local retirement; keep the start routes paused.
2. Edit the six PortOne entries in `/etc/sophomores/production/app.env`: `PORTONE_PAYMENT_MODE=live`, `PORTONE_ORIGIN=https://sophomores.co`, `PORTONE_STORE_ID`, `PORTONE_CHANNEL_KEY`, `PORTONE_API_SECRET` and `PORTONE_WEBHOOK_SECRET`. Use the production store's LIVE channel and matching credentials; do not relabel a TEST channel or change the separately pinned sandbox identities. Preserve the existing file permissions. Do not print its contents.
3. **Recreate the application container** from the deployed image and its existing service definition, with `--env-file /etc/sophomores/production/app.env`. A restart reuses the old container environment. Check the app's health and the private live-channel preflight (`scripts/check-native-live-portone.ts`); structural success does not prove a payment. Keep the scheduler off.
4. **Account for remaining inspection holds.** While signed in to `https://sophomores.co/vault` as a CMS super admin, POST JSON `{}` to `/api/commerce/portone/inspection-cutover` using that same-origin browser session. Review the returned `retired`, `linked`, and `review` attempt IDs; if `next` is non-null, repeat with JSON `{"after":"<next>"}` until `next` is null. The operation only cancels pinned, unlinked TEST holds and releases their stock and capacity; it does not contact PortOne or touch linked orders. Each retirement saves `inspection-cutover:<staff id>` on the reservation release. Investigate every ID under `review` before opening checkout; a non-200 or interrupted request is not proof of a clean pass. The pass may safely be repeated from `{}`.
5. In the live PortOne console, register the signed V2 webhook at `https://sophomores.co/api/payments/portone/webhooks`. Verify that delivery uses the live webhook secret. Old TEST-channel callbacks cannot settle live payments. Do not create a charge merely to verify configuration. Reopen checkout ingress only after the hold pass and webhook check.
6. **Only then enable the key-job scheduler**, following the queue review, signer, budget and first-run procedure in [KEY-GRANTS.md](KEY-GRANTS.md). Unreceived transfers have no grant entitlement. Staff confirmation records a wire; it never changes the original card channel.

For step 4, run this in DevTools on the signed-in Vault page. Keep the receipt private; it contains order-attempt IDs, not payment credentials.

```js
await fetch('/api/commerce/portone/inspection-cutover', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({}), // Supply { after: '<next>' } on following pages.
  cache: 'no-store',
}).then(async response => ({ status: response.status, ...await response.json() }))
```

No migration, source edit or rebuild is required **at switch time**. The transfer-enabled release and its initial schema must already be installed. If the live credentials, webhook or job preflight cannot be verified, leave the scheduler off; do not use test credentials labelled live. Reconcile in-flight live attempts before changing channels again.
