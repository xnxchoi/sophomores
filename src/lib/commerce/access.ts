import { APIError, type Access, type FieldAccess, type Payload, type PayloadRequest } from "payload";
import { activeAccountSession, purchaseEligible } from "./purchase-eligibility";
import { isCmsSuperAdmin } from "../auth/access";
import { getPayloadMemberRuntime } from "../member-auth/payload-runtime";
import { configuredRequestOrigin } from "../phone-verification/server/local-request";

// This capability lives outside serializable req.context/body. Only server code
// holding this module can enter it; generic REST and CMS writes cannot forge it.
const writeScopes = new WeakMap<PayloadRequest, number>();
export const commerceServerWrite = (req: PayloadRequest): boolean => (writeScopes.get(req) ?? 0) > 0;
export async function withCommerceWrite<T>(req: PayloadRequest, work: () => Promise<T>): Promise<T> {
  writeScopes.set(req, (writeScopes.get(req) ?? 0) + 1);
  try { return await work(); }
  finally {
    const remaining = (writeScopes.get(req) ?? 1) - 1;
    if (remaining) writeScopes.set(req, remaining); else writeScopes.delete(req);
  }
}

export const commerceAdmin = (({ req }) => isCmsSuperAdmin(req.user)) satisfies Access;
export const commerceAdminField: FieldAccess = ({ req }) => isCmsSuperAdmin(req.user);
export const commerceServerField: FieldAccess = ({ req }) => commerceServerWrite(req);
/**
 * Create rule for a member's own payment attempt (S0c #52). Only server code inside
 * withCommerceWrite on this same request satisfies it (a REST or GraphQL client cannot set
 * that scope), and only for the signed-in member's own customer id. Every field stays
 * server-owned (immutableFields).
 */
export const commerceAttemptCreate: Access = ({ req, data }) =>
  commerceServerWrite(req) && req.user?.collection === "users"
  && typeof (data as { customer?: unknown } | undefined)?.customer === "string"
  && (data as { customer: string }).customer === String(req.user.id);
export const commerceOwnerRead: Access = ({ req }) => {
  if (isCmsSuperAdmin(req.user)) return true;
  return req.user?.collection === "users" ? { customer: { equals: req.user.id } } : false;
};

/** Shopper reads use the registered users strategy, even if the session also opens the staff CMS. */
export async function authenticateCommerceMember(payload: Payload, headers: Headers) {
  const auth = payload.collections.users?.config.auth;
  if (!auth) return null;
  const strategy = auth.strategies.find(({ name }) => name === "better-auth");
  if (!strategy) return null;
  const { user } = await strategy.authenticate({ payload, headers, canSetHeaders: false, strategyName: strategy.name });
  return user?.collection === "users" ? user : null;
}

/** Fresh canonical Better Auth proof AND authoritative membership, never role/body claims. */
export async function eligibleCommerceCustomer(request: Request | PayloadRequest): Promise<string | null> {
  const runtime = getPayloadMemberRuntime();
  if (!runtime || !request.url) return null;
  // The canonical session adapter consumes only URL/headers. PayloadRequest is
  // a partial Request type; project those capabilities onto a real Request
  // instead of claiming its optional fetch properties satisfy the native API.
  const principal = await runtime.toMemberPrincipal(new Request(request.url, { headers: request.headers }));
  return principal && await purchaseEligible(principal, runtime.pool) ? principal.userId : null;
}

/**
 * The signed-in account a cart belongs to (Wave 1, 29 Nov: new sign-ups without a membership or phone could not keep a
 * cart). A fresh canonical session for a verified, unsuspended account; membership and phone stay with checkout.
 */
/** The member runtime parts a cart check reads; the real-PostgreSQL proof supplies its own, everything else the default. */
export type CartAccountRuntime = Pick<NonNullable<ReturnType<typeof getPayloadMemberRuntime>>, "pool" | "toMemberPrincipal"> & { config: { origin: string } };

export async function signedInCommerceAccount(request: Request | PayloadRequest,
  runtime: CartAccountRuntime | null = getPayloadMemberRuntime()): Promise<string | null> {
  if (!runtime || !request.url) return null;
  const principal = await runtime.toMemberPrincipal(new Request(request.url, { headers: request.headers }));
  return principal && await activeAccountSession(principal, runtime.pool) ? principal.userId : null;
}

// No installed general-purpose shared ingress limiter exists. This bounded
// process-local guard is not distributed protection; public activation still
// requires the approved shared/ingress rate-limit gate.
const rates = new Map<string, { count: number; expires: number }>();
function rateCommerceCustomer(customerID: string): void {
  const now = Date.now();
  for (const [key, value] of rates) if (value.expires <= now) rates.delete(key);
  const previous = rates.get(customerID);
  if (!previous && rates.size >= 1024) throw new APIError("Commerce unavailable", 503);
  if (previous && previous.count >= 30) throw new APIError("Please wait before trying again", 429);
  rates.set(customerID, { count: (previous?.count ?? 0) + 1, expires: previous?.expires ?? now + 60_000 });
}

/**
 * Same-origin commerce policy; read-only GET discovery does not require Origin. The request may address the configured
 * origin or the shop host (SHOP_HOST), and a supplied Origin must name that same host. Returns the origin it addressed.
 */
export function assertCommerceBrowserAuthority(req: Request | PayloadRequest, origin: string, mode: "read" | "mutation"): string {
  if (!req.url) throw new APIError("Commerce request rejected", 403);
  const url = new URL(req.url);
  const suppliedOrigin = req.headers.get("origin");
  const fetchSite = req.headers.get("sec-fetch-site");
  const own = configuredRequestOrigin(new Request(url, { headers: req.headers }), origin);
  if (!own
    || (suppliedOrigin !== null && suppliedOrigin !== own)
    || (mode === "mutation" && (suppliedOrigin !== own || url.search))
    || (mode === "read" && (req.method !== "GET" || (fetchSite !== null && !["same-origin", "none"].includes(fetchSite))))
    || fetchSite === "cross-site" || req.headers.has("rsc")) {
    throw new APIError("Commerce request rejected", 403);
  }
  return own;
}

export async function assertCommerceBrowserMutation(req: PayloadRequest): Promise<string> {
  const runtime = getPayloadMemberRuntime();
  if (!runtime) throw new APIError("Commerce unavailable", 503);
  assertCommerceBrowserAuthority(req, runtime.config.origin, "mutation");
  const customerID = await eligibleCommerceCustomer(req);
  if (!customerID || req.user?.collection !== "users" || String(req.user.id) !== customerID) throw new APIError("Verified membership required", 403);
  rateCommerceCustomer(customerID);
  return customerID;
}

/** Cart writes only: the same origin, session and rate guards as a purchase mutation, for the signed-in account itself. */
export async function assertCommerceCartMutation(req: PayloadRequest,
  runtime: CartAccountRuntime | null = getPayloadMemberRuntime()): Promise<string> {
  if (!runtime) throw new APIError("Commerce unavailable", 503);
  assertCommerceBrowserAuthority(req, runtime.config.origin, "mutation");
  const customerID = await signedInCommerceAccount(req, runtime);
  if (!customerID || req.user?.collection !== "users" || String(req.user.id) !== customerID) throw new APIError("Signed-in account required", 403);
  rateCommerceCustomer(customerID);
  return customerID;
}

/** Discovery reads only the account's ledger; it never depends on PG configuration. */
export async function assertCommerceBrowserRead(req: PayloadRequest): Promise<string> {
  const runtime = getPayloadMemberRuntime();
  if (!runtime) throw new APIError("Commerce unavailable", 503);
  assertCommerceBrowserAuthority(req, runtime.config.origin, "read");
  const customerID = await eligibleCommerceCustomer(req);
  if (!customerID || req.user?.collection !== "users" || String(req.user.id) !== customerID) throw new APIError("Verified membership required", 403);
  rateCommerceCustomer(customerID);
  return customerID;
}
