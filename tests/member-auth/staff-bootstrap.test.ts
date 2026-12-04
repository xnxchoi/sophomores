import assert from "node:assert/strict";
import test from "node:test";
import { ensureStaffAuthUser } from "../../src/lib/auth/staff-bootstrap.server";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { withVaultEmailDelivery } from "@/lib/member-auth/email-code-delivery.server";
import { createBetterAuthPlugins } from "@/lib/auth/options";
import { normalizeMemberEmailEntryRequest } from "@/lib/member-auth/email-entry";
import { createPayloadAuthBefore } from "@/lib/member-auth/payload-policy";

// Courtney, 29 Nov: on a fresh database no staff address could get a sign-in code (disableSignUp, no user row).
function adapter(existing: string[] = []) {
  const users = new Set(existing);
  const created: string[] = [];
  return {
    created,
    findUserByEmail: async (email: string) => (users.has(email) ? { email } : null),
    createUser: async ({ email }: { email: string }) => { users.add(email); created.push(email); return { email }; }
  };
}
const staff = (address: string) => address.endsWith("@sophomores.co");

test("an unknown staff address gets an unverified user so its code can be sent; customers never do", async () => {
  const fresh = adapter();
  assert.equal(await ensureStaffAuthUser(fresh, " Owner@Sophomores.co ", staff), "created");
  assert.deepEqual(fresh.created, ["owner@sophomores.co"]);
  assert.equal(await ensureStaffAuthUser(fresh, "owner@sophomores.co", staff), "exists");
  for (const email of ["buyer@example.com", "someone@sophomores.co.evil.example", undefined, 42]) {
    assert.equal(await ensureStaffAuthUser(fresh, email, staff), "not-staff");
  }
  assert.deepEqual(fresh.created, ["owner@sophomores.co"], "no account is created for a non-staff address (sign-up stays social only)");
});

test("staff magic-link bootstrap runs only for bounded requests admitted by auth policy and rate limits", async () => {
  const origin = "https://sophomores.co";
  const endpoint = "/sign-in/magic-link";
  const database: Record<string, Record<string, unknown>[]> = { user: [], verification: [] };
  const delivered: string[] = [];
  const auth = betterAuth({
    baseURL: origin, secret: crypto.randomUUID(),
    database: memoryAdapter(database),
    plugins: createBetterAuthPlugins({ appURL: origin, mailer: async ({ email }) => {
      delivered.push(email);
    } }).filter(({ id }) => id === "magic-link"),
    hooks: { before: createPayloadAuthBefore(origin) },
    rateLimit: { enabled: true, customRules: { [endpoint]: { window: 60, max: 2 } } },
    logger: { disabled: true }, telemetry: { enabled: false },
  });
  const send = async (email: string, extra: Record<string, unknown> = {}, from = origin) => {
    const request = new Request(origin + "/api/auth" + endpoint, {
      method: "POST", headers: { origin: from, "Content-Type": "application/json" },
      body: JSON.stringify({ email, callbackURL: "/vault", ...extra }),
    });
    const normalized = await normalizeMemberEmailEntryRequest(request, 5000, origin, endpoint);
    return normalized instanceof Response ? normalized : auth.handler(normalized);
  };
  assert.equal((await send("staff@sophomores.co", {}, "https://elsewhere.example")).status, 403);
  assert.equal((await send("staff@sophomores.co", { name: "x".repeat(2048) })).status, 413);
  assert.equal((await send("staff@sophomores.co", { role: "admin" })).status, 403);
  assert.equal(database.user.length, 0);
  assert.equal(database.verification.length, 0);
  assert.equal((await send("staff@sophomores.co")).status, 200);
  assert.equal(database.user[0]?.emailVerified, false);
  assert.deepEqual(delivered, ["staff@sophomores.co"]);
  assert.equal((await send("other@sophomores.co")).status, 429);
  assert.equal(database.user.length, 1);
  assert.equal(database.verification.length, 1);
});

test("Vault sends on the first staff request and reports only acknowledged delivery on both preview hosts", async t => {
  const origin = "https://preview.sophomores.co";
  const shop = "https://shop.preview.sophomores.co";
  const info = t.mock.method(console, "info", (_label: string, _result: { outcome: string; correlationId: string }) => {});
  const warn = t.mock.method(console, "warn", (_label: string, _result: { outcome: string; correlationId: string }) => {});
  const before = { PREVIEW_RUNTIME: process.env.PREVIEW_RUNTIME, SHOP_HOST: process.env.SHOP_HOST,
    REVIEW_OWNER_EMAIL: process.env.REVIEW_OWNER_EMAIL };
  process.env.PREVIEW_RUNTIME = "sandbox";
  process.env.SHOP_HOST = new URL(shop).hostname;
  delete process.env.REVIEW_OWNER_EMAIL;
  t.after(() => {
    for (const [key, value] of Object.entries(before)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  const database: Record<string, Record<string, unknown>[]> = { user: [], verification: [] };
  let accepted = 0;
  const auth = betterAuth({
    baseURL: origin, trustedOrigins: [origin, shop], secret: crypto.randomUUID(),
    database: memoryAdapter(database),
    plugins: createBetterAuthPlugins({ appURL: origin, mailer: async ({ email }) => {
      if (email.startsWith("reject")) throw new Error("synthetic SMTP refusal");
      accepted++;
    } }).filter(({ id }) => id === "magic-link" || id === "email-otp"),
    hooks: { before: createPayloadAuthBefore(origin) },
    rateLimit: { enabled: true, max: 20, window: 60 },
    logger: { disabled: true }, telemetry: { enabled: false },
  });
  const send = (kind: "code" | "link", host: string, email: string, from = host) => withVaultEmailDelivery(async () => {
    const endpoint = kind === "code" ? "/email-otp/send-verification-otp" : "/sign-in/magic-link";
    const request = new Request(host + "/api/auth" + endpoint, {
      method: "POST", headers: { origin: from, "Content-Type": "application/json" },
      body: JSON.stringify(kind === "code" ? { email, type: "sign-in" } : { email, callbackURL: "/vault" }),
    });
    const normalized = await normalizeMemberEmailEntryRequest(request, 5000, origin, endpoint);
    return normalized instanceof Response ? normalized : auth.handler(normalized);
  });
  const address = "first-vault-fixture@sophomores.co";
  for (const [kind, host] of [["code", origin], ["link", shop]] as const) {
    const response = await send(kind, host, address);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { delivered: true });
  }
  assert.equal(database.user.length, 1);
  assert.equal(database.user[0].emailVerified, false);
  assert.equal(accepted, 2);

  const failures = [
    await send("code", shop, "external@fixture.invalid"),
    await send("code", shop, "reject-vault-fixture@sophomores.co"),
    await send("code", shop, address, origin),
  ];
  for (const response of failures) {
    assert.equal(response.status, 502);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.equal((await response.json()).code, "VAULT_EMAIL_NOT_SENT");
  }
  assert.equal(accepted, 2);
  assert.equal(database.user.length, 2);
  assert.equal(info.mock.callCount(), 2);
  assert.deepEqual(warn.mock.calls.map(({ arguments: [, result] }) => result.outcome), [
    "refused-not-staff", "transport-failed", "refused-origin-or-policy",
  ]);
  for (const { arguments: [label, result] } of [...info.mock.calls, ...warn.mock.calls]) {
    assert.equal(label, "Vault sign-in email.");
    assert.deepEqual(Object.keys(result).sort(), ["correlationId", "outcome"]);
  }
});
