import { nativeLiveChannelDiagnostic } from '../src/lib/commerce/payments/native-live'

// Run in the server environment only. Does not contact PortOne, authenticate, or disclose secrets.
const result = nativeLiveChannelDiagnostic(process.env)
console.info(result)
if (result !== 'Live PortOne server settings are structurally valid.') process.exitCode = 1
