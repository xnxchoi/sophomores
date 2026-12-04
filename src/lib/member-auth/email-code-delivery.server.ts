import { AsyncLocalStorage } from "node:async_hooks";
import { logAuthFailure } from "../auth/failure-log";
import { memberJson } from "./http";

type Delivery = { outcome: "not-attempted" | "accepted" | "failed" };
const delivery = new AsyncLocalStorage<Delivery>();

/**
 * Better Auth 1.7.16 catches delivery exceptions and acknowledges the send anyway.
 * Keep the SDK's OTP generation, storage and rate limit, but require delivery
 * acknowledgement before returning success to the browser.
 */
export async function withEmailCodeDelivery(handle: () => Promise<Response>): Promise<Response> {
  const receipt: Delivery = { outcome: "not-attempted" };
  return delivery.run(receipt, async () => {
    const response = await handle();
    if (!response.ok || receipt.outcome === "accepted") return response;
    if (receipt.outcome === "failed") return memberJson(502, {
      code: "EMAIL_CODE_DELIVERY_FAILED", message: "We could not send the email.",
    });
    // An account can disappear between discovery and Send. Do not acknowledge an unsent code.
    return memberJson(409, { code: "EMAIL_CODE_NOT_SENT", message: "No sign-in code was sent." });
  });
}

export async function sendTrackedEmailCode(send: () => Promise<void>): Promise<void> {
  const receipt = delivery.getStore();
  if (!receipt) return send();
  try {
    await send();
    receipt.outcome = "accepted";
  } catch (error) {
    receipt.outcome = "failed";
    logAuthFailure("Sign-in code delivery failed.", error);
  }
}

type VaultDelivery = { outcome: "pending" | "sent" | "refused-not-staff" | "bootstrap-failed" | "transport-failed" };
const vaultDelivery = new AsyncLocalStorage<VaultDelivery>();

export function isVaultEmailSend(): boolean {
  return vaultDelivery.getStore() !== undefined;
}

export function markVaultEmailRefused(reason: "refused-not-staff" | "bootstrap-failed"): void {
  const receipt = vaultDelivery.getStore();
  if (receipt) receipt.outcome = reason;
}

export async function sendVaultEmail(send: () => Promise<void>): Promise<void> {
  const receipt = vaultDelivery.getStore();
  if (!receipt) return send();
  try {
    await send();
    receipt.outcome = "sent";
  } catch {
    receipt.outcome = "transport-failed";
  }
}

export async function withVaultEmailDelivery(handle: () => Promise<Response>): Promise<Response> {
  const receipt: VaultDelivery = { outcome: "pending" };
  return vaultDelivery.run(receipt, async () => {
    const response = await handle();
    const outcome = receipt.outcome === "pending"
      ? response.status === 403 ? "refused-origin-or-policy"
        : response.status === 429 ? "rate-limited"
          : response.ok || response.status === 409 ? "not-attempted" : "request-failed"
      : receipt.outcome;
    const correlationId = crypto.randomUUID();
    const log = outcome === "sent" ? console.info : console.warn;
    log("Vault sign-in email.", { outcome, correlationId });
    if (outcome === "sent" && response.ok) {
      return memberJson(200, { delivered: true });
    }
    if (response.status === 429) return response;
    const failure = memberJson(502, { code: "VAULT_EMAIL_UNCONFIRMED", message: "Sign-in email delivery could not be confirmed." });
    failure.headers.set("X-Correlation-Id", correlationId);
    return failure;
  });
}
