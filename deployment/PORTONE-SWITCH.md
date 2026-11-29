# Switch card checkout from inspection to live

During inspection, a successful TEST card payment reserves the order; it is **not money received**. Keep the key-job timer off. Keep inspection orders: an order paid separately by wire is honoured through **Transfer received** in Payload. The switch does not promote or discard existing orders.

Before inviting buyers, the owner enters the bank, holder and account number under **Bank transfer settings** in Payload, sets the deadline (default: 48 hours), and enables transfers. Do not put banking details in environment files, logs or handoffs. Check the private order page for the amount, transfer reference and deadline.

After PortOne approves the production channel, the owner or authorised operator does the following **in order**:

1. Edit the six PortOne entries in `/etc/sophomores/production/app.env`: `PORTONE_PAYMENT_MODE=live`, `PORTONE_ORIGIN=https://sophomores.co`, `PORTONE_STORE_ID`, `PORTONE_CHANNEL_KEY`, `PORTONE_API_SECRET` and `PORTONE_WEBHOOK_SECRET`. Use the production store's LIVE channel and matching credentials; do not relabel a TEST channel or change the separately pinned sandbox identities. Preserve the existing file permissions. Do not print its contents.
2. **Recreate the application container** from the deployed image and its existing service definition, with `--env-file /etc/sophomores/production/app.env`. A restart reuses the old container environment. Check the app's health and the private live-channel preflight (`scripts/check-native-live-portone.ts`); structural success does not prove a payment. Keep the scheduler off.
3. In the live PortOne console, register the signed V2 webhook at `https://sophomores.co/api/payments/portone/webhooks`. Verify that delivery uses the live webhook secret. Old TEST-channel callbacks cannot settle live payments. Do not create a charge merely to verify configuration.
4. **Only then enable the key-job scheduler**, following the queue review, signer, budget and first-run procedure in [KEY-GRANTS.md](KEY-GRANTS.md). Unreceived transfers have no grant entitlement. Staff confirmation records a wire; it never changes the original card channel.

No migration, source edit or rebuild is required **at switch time**. The transfer-enabled release and its initial schema must already be installed. If the live credentials, webhook or job preflight cannot be verified, leave the scheduler off; do not use test credentials labelled live. Reconcile in-flight live attempts before changing channels again.
