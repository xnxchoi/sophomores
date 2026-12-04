import assert from "node:assert/strict";
import test from "node:test";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { CookieJar } from "jsdom";
import { buildConfig, createPayloadRequest, getPayload, meOperation } from "payload";
import { betterAuthPlugin } from "payload-auth/better-auth";
import { customerAccess } from "@/lib/auth/access";
import { sharedAuthCookieOptions } from "@/lib/auth/shop-host";
import { Admins } from "@/payload/collections/admins";
import { staffCmsLoginPlugin } from "@/payload/admin/staff-login-plugin";

test("a dual-role account uses its canonical customer session on both cart hosts and keeps its CMS identity", async (t) => {
  const origin = "https://preview.sophomores.co";
  const shop = "https://shop.preview.sophomores.co";
  const env = { NEXT_PUBLIC_SERVER_URL: origin, PREVIEW_RUNTIME: "sandbox", REVIEW_OWNER_EMAIL: undefined };
  for (const [key, value] of Object.entries(env)) {
    const previous = process.env[key];
    t.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key] = previous; });
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
  const advanced = { useSecureCookies: true, ...sharedAuthCookieOptions(origin, { SHOP_HOST: new URL(shop).host }) };
  const secret = crypto.randomUUID();
  const auth = betterAuth({
    baseURL: origin, advanced, secret, emailAndPassword: { enabled: true }, telemetry: { enabled: false },
    database: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
  });
  const signedIn = await auth.api.signUpEmail({
    body: { email: "staff-fixture@sophomores.co", password: crypto.randomUUID(), name: "Fixture" },
    asResponse: true,
  });
  assert.equal(signedIn.status, 200);
  const jar = new CookieJar();
  for (const cookie of signedIn.headers.getSetCookie()) await jar.setCookie(cookie, origin);
  const headers = async (host: string) => new Headers({ cookie: await jar.getCookieString(host) });
  const ctx = await auth.$context;
  const account = (await ctx.internalAdapter.findUserByEmail("staff-fixture@sophomores.co"))!.user;
  await ctx.internalAdapter.updateUser(account.id, { emailVerified: true });

  const config = buildConfig({
    secret, telemetry: false, typescript: { autoGenerate: false }, admin: { user: "admins" },
    db: postgresAdapter({ pool: {}, push: false }),
    collections: [Admins, { slug: "users", auth: { disableLocalStrategy: true }, access: customerAccess, fields: [] }],
    plugins: [betterAuthPlugin({ betterAuthOptions: { baseURL: origin, secret, advanced }, users: { slug: "users" } }), staffCmsLoginPlugin],
  });
  const payload = await getPayload({ config, disableDBConnect: true, disableOnInit: true, cron: true });
  Object.defineProperty(payload, "betterAuth", { value: auth });
  t.after(() => payload.destroy());
  assert.deepEqual(payload.authStrategies.slice(0, 2).map(({ name }) => name), ["staff-better-auth", "better-auth"]);
  const admin = { id: "staff-admin", role: "admin" };
  t.mock.method(payload, "find", async ({ collection }: { collection: string }) => {
    assert.equal(collection, "admins");
    return { docs: [admin] };
  });
  t.mock.method(payload, "findByID", async (args: { collection: string; id: string; overrideAccess?: boolean; req?: { user?: { id: string } } }) => {
    assert.equal(args.collection, "users");
    assert.equal(args.id, account.id, "the cookie, not query or cart ID, chooses the account");
    if (args.overrideAccess === false) {
      assert.equal(args.req?.user?.id, account.id);
      return { id: account.id, cart: { docs: ["own-open-cart"] } };
    }
    return { id: account.id };
  });
  const read = async (host: string, path: string, method = "GET", includeCookie = true) =>
    createPayloadRequest({ config, request: new Request(host + path, { method, headers: includeCookie ? await headers(host) : undefined }) });

  for (const host of [origin, shop]) {
    assert.ok((await headers(host)).has("cookie"));
    const req = await read(host, "/api/users/me?depth=0&select[id]=true&select[cart]=true");
    assert.equal(req.user?.collection, "users");
    const answer = await meOperation({ collection: payload.collections.users!, req, depth: 0, select: { id: true, cart: true } });
    assert.deepEqual(answer.user && "cart" in answer.user ? answer.user.cart : null, { docs: ["own-open-cart"] });
    for (const [path, method] of [["/api/carts/own-open-cart", "GET"], ["/api/carts/own-open-cart/", "PATCH"],
      ["/api/carts", "POST"], ["/api/carts/own-open-cart/remove-item", "POST"]] as const) {
      assert.equal((await read(host, path, method)).user?.id, account.id);
    }
    assert.equal((await read(host, "/api/users/me", "GET", false)).user, null);
    for (const path of ["/vault", "/api/admins/me", "/api/carts", "/api/carts/own-open-cart/access"]) {
      assert.equal((await read(host, path)).user?.collection, "admins", path);
    }
  }
  const isolated = await jar.getCookieString("https://sophomores.co");
  assert.equal(isolated, "", "the preview cookie does not escape to the production apex");
  delete process.env.PREVIEW_RUNTIME;
  process.env.REVIEW_OWNER_EMAIL = account.email;
  assert.equal((await read(origin, "/api/users/me")).user?.collection, "admins", "the restricted review copy keeps staff-only precedence");
});
