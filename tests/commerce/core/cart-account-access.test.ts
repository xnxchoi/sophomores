import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { activeAccountSession, purchaseDecision } from "../../../src/lib/commerce/purchase-eligibility";
import type { Pool } from "pg";
import type { MemberPrincipal } from "../../../src/lib/member-auth/contracts";

// Wave 1, 29 Nov (Courtney msg_d902a597bf20): a signed-in account without a membership or phone binding (every new
// Google sign-up) was told to sign in and its cart was not saved. Keeping a cart now needs only the account's own fresh
// session; buying still needs the purchase decision, phone included where the site requires one.
const principal: MemberPrincipal = { userId: "user-1", sessionId: "session-1", emailVerified: true, email: "buyer@example.com",
  sessionCreatedAt: new Date(), name: "Buyer" };

function pool(rows: { eligible: boolean }[]) {
  const calls: unknown[][] = [];
  const fake = { query: async (_sql: string, params: unknown[]) => { calls.push(params); return { rows }; } };
  return Object.assign(fake as unknown as Pick<Pool, "query">, { calls });
}

test("keeping a cart rechecks the account's own fresh session without the phone requirement", async (t) => {
  const old = process.env.PURCHASE_REQUIRES_PHONE;
  process.env.PURCHASE_REQUIRES_PHONE = "true";
  t.after(() => { if (old === undefined) delete process.env.PURCHASE_REQUIRES_PHONE; else process.env.PURCHASE_REQUIRES_PHONE = old; });
  const open = pool([{ eligible: true }]);
  assert.equal(await activeAccountSession(principal, open), true);
  // The same canonical recheck as a purchase: this user, this session, this email; phone off and no policies.
  assert.deepEqual(open.calls, [["user-1", "session-1", "buyer@example.com", false, []]]);
});

test("a stale, suspended or foreign session keeps no cart", async () => {
  // The query joins the live session and excludes suspended accounts; any of those answers no row.
  assert.equal(await activeAccountSession(principal, pool([])), false);
  for (const refused of [{ ...principal, emailVerified: false }, { ...principal, email: "not-an-email" }, { ...principal, sessionId: undefined }, null]) {
    const unused = pool([{ eligible: true }]);
    assert.equal(await activeAccountSession(refused as MemberPrincipal | null, unused), false);
    assert.equal(unused.calls.length, 0, "no unverified principal reaches the database");
  }
});

test("buying still asks for the phone where the site requires it", async () => {
  const unbound = pool([{ eligible: false }]);
  const decision = await purchaseDecision(principal, unbound, { PURCHASE_REQUIRES_PHONE: "true", MEMBER_PHONE_POLICY_VERSIONS: "v1" });
  assert.notEqual(decision, "eligible");
  assert.equal(unbound.calls[0][3], true);
});

test("the cart's write hook and its item endpoints use the account check; payments keep the purchase check", () => {
  const source = readFileSync(new URL("../../../src/lib/commerce/ecommerce.ts", import.meta.url), "utf8");
  assert.match(source, /createSecureCart = \(authorizeMutation: \(req: PayloadRequest\) => Promise<string> = assertCommerceCartMutation\)/);
  assert.match(source, /secureCartEndpoint = \(endpoint: Endpoint\): Endpoint => secureCommerceEndpoint\(endpoint, assertCommerceCartMutation\)/);
  assert.match(source, /filter\(\(endpoint\) => !endpoint\.path\.includes\("merge"\)\)\.map\(secureCartEndpoint\)/);
  // Payment endpoints are wrapped by secureEndpoint, whose authorizer stays the purchase mutation.
  assert.match(source, /endpoint\.path\.startsWith\("\/payments\/"\) \? secureEndpoint\(endpoint\)/);
  assert.match(source, /const secureEndpoint = \(endpoint: Endpoint\): Endpoint => secureCommerceEndpoint\(endpoint\)/);
  assert.match(source, /secureCommerceEndpoint = \(endpoint: Endpoint, authorizeMutation: \(req: PayloadRequest\) => Promise<string> = assertCommerceBrowserMutation,\s*deps: AdapterDependencies = \{\}\)/);
  // Generic collection endpoints remain closed; the client uses the private member projection.
  assert.match(source, /access: \{ admin: deny, create: deny, read: deny, update: deny, delete: deny \}/);
  const checkout = readFileSync(new URL("../../../src/components/commerce/checkout.tsx", import.meta.url), "utf8");
  assert.match(checkout, /addressesSlug=\{NO_ADDRESS_BOOK_PATH as CollectionSlug\}/);
});

test("the plugin list is inert; owner-scoped addresses require the exact rendered principal", async () => {
  const { SAVED_ADDRESSES_PATH } = await import("../../../src/lib/commerce/contracts");
  const source = readFileSync(new URL("../../../src/lib/commerce/account-services.ts", import.meta.url), "utf8");
  assert.match(source, /accountService\(savedAddressPath, "get", readSavedAddresses\)/);
  assert.match(source, /docs: \[\], totalDocs: 0/);
  assert.match(source, /expected !== `users:/);
  assert.match(source, /"Cache-Control": "private, no-store"/);
  assert.equal(SAVED_ADDRESSES_PATH, "commerce/saved-addresses");
});
