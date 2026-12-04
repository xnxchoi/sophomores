import assert from "node:assert/strict";
import test from "node:test";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { CookieJar } from "jsdom";
import { buildConfig, createPayloadRequest, getPayload, handleEndpoints, meOperation, type Where } from "payload";
import { betterAuthPlugin } from "payload-auth/better-auth";
import { customerAccess } from "@/lib/auth/access";
import { sharedAuthCookieOptions } from "@/lib/auth/shop-host";
import { commerceOwnerRead } from "@/lib/commerce/access";
import { Admins } from "@/payload/collections/admins";
import { staffCmsLoginPlugin } from "@/payload/admin/staff-login-plugin";

test("a dual-role account uses its canonical customer session on both cart hosts and keeps its CMS identity", async (t) => {
  const origin = "https://preview.sophomores.co";
  const shop = "https://shop.preview.sophomores.co";
  const cartID = crypto.randomUUID();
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
  const ctx = await auth.$context;
  const signIn = async (email: string) => {
    const signedIn = await auth.api.signUpEmail({
      body: { email, password: crypto.randomUUID(), name: "Fixture" },
      asResponse: true,
    });
    assert.equal(signedIn.status, 200);
    const jar = new CookieJar();
    for (const cookie of signedIn.headers.getSetCookie()) await jar.setCookie(cookie, origin);
    const user = (await ctx.internalAdapter.findUserByEmail(email))!.user;
    await ctx.internalAdapter.updateUser(user.id, { emailVerified: true });
    return { user, jar };
  };
  const { user: account, jar } = await signIn("staff-fixture@sophomores.co");
  const { user: customer, jar: customerJar } = await signIn("customer@example.invalid");
  const { user: staffOnly, jar: staffOnlyJar } = await signIn("staff-only@sophomores.co");
  const headers = async (host: string, cookies = jar) => new Headers({ cookie: await cookies.getCookieString(host) });

  const config = buildConfig({
    secret, telemetry: false, typescript: { autoGenerate: false }, admin: { user: "admins" },
    db: postgresAdapter({ pool: {}, push: false, idType: "uuid" }),
    collections: [
      Admins,
      { slug: "users", auth: { disableLocalStrategy: true }, access: customerAccess, fields: [] },
      { slug: "carts", access: { read: commerceOwnerRead }, fields: [{ name: "customer", type: "relationship", relationTo: "users" }] },
    ],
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
    if (args.id === staffOnly.id) return null; // This staff fixture has no customer record.
    if (args.id === customer.id) return { id: customer.id };
    assert.equal(args.id, account.id, "the cookie, not query or cart ID, chooses the account");
    if (args.overrideAccess === false) {
      assert.equal(args.req?.user?.id, account.id);
      return { id: account.id, cart: { docs: [cartID] } };
    }
    return { id: account.id };
  });
  const count = t.mock.method(payload.db, "count", async ({ collection, req }: Parameters<typeof payload.db.count>[0]) => {
    assert.equal(collection, "carts");
    assert.equal(req?.user?.collection, "admins");
    assert.equal(req.user?.id, admin.id);
    return { totalDocs: 3 };
  });
  const customerCart = { id: crypto.randomUUID(), customer: customer.id };
  const foreignCart = { id: cartID, customer: account.id };
  const equals = (where: Where | undefined, field: string): unknown => {
    if (!where) return undefined;
    const direct = where[field];
    if (direct && "equals" in direct) return direct.equals;
    return where.and?.map(part => equals(part, field)).find(value => value !== undefined);
  };
  const findCart = t.mock.method(payload.db, "findOne", async ({ collection, req, where }: Parameters<typeof payload.db.findOne>[0]) => {
    assert.equal(collection, "carts");
    assert.equal(req?.user?.collection, "users");
    assert.equal(req.user?.id, customer.id);
    assert.equal(equals(where, "customer"), customer.id, "Payload combines the ownership filter with the UUID");
    const id = equals(where, "id");
    assert.ok(id === customerCart.id || id === foreignCart.id);
    return [customerCart, foreignCart].find(cart => cart.id === id && cart.customer === equals(where, "customer")) ?? null;
  });
  const read = async (host: string, path: string, method = "GET", includeCookie = true) =>
    createPayloadRequest({ config, request: new Request(host + path, { method, headers: includeCookie ? await headers(host) : undefined }) });

  for (const host of [origin, shop]) {
    assert.ok((await headers(host)).has("cookie"));
    const req = await read(host, "/api/users/me?depth=0&select[id]=true&select[cart]=true");
    assert.equal(req.user?.collection, "users");
    const answer = await meOperation({ collection: payload.collections.users!, req, depth: 0, select: { id: true, cart: true } });
    assert.deepEqual(answer.user && "cart" in answer.user ? answer.user.cart : null, { docs: [cartID] });
    for (const [path, method] of [[`/api/carts/${cartID}`, "GET"], [`/api/carts/${cartID}/`, "PATCH"],
      ["/api/carts", "POST"], [`/api/carts/${cartID}/remove-item`, "POST"]] as const) {
      assert.equal((await read(host, path, method)).user?.id, account.id);
    }
    assert.equal((await read(host, "/api/users/me", "GET", false)).user, null);
    for (const path of ["/vault", "/api/admins/me", "/api/carts", `/api/carts/${cartID}/access`, "/api/carts/versions"]) {
      assert.equal((await read(host, path)).user?.collection, "admins", path);
    }
    const cartCount = await handleEndpoints({ config, request: new Request(host + "/api/carts/count", { headers: await headers(host) }) });
    assert.equal(cartCount.status, 200);
    assert.deepEqual(await cartCount.json(), { totalDocs: 3 });

    const dispatchCartRead = async (id: string, cookies: CookieJar) =>
      handleEndpoints({ config, request: new Request(`${host}/api/carts/${id}?depth=0`, { headers: await headers(host, cookies) }) });
    const staffRead = await dispatchCartRead(foreignCart.id, staffOnlyJar);
    assert.equal(staffRead.status, 403);
    const own = await dispatchCartRead(customerCart.id, customerJar);
    assert.equal(own.status, 200);
    assert.equal((await own.json()).id, customerCart.id);
    const other = await dispatchCartRead(foreignCart.id, customerJar);
    assert.equal(other.status, 404);
    assert.doesNotMatch(await other.text(), new RegExp(foreignCart.customer));
  }
  assert.equal(count.mock.callCount(), 2, "Payload dispatched the count endpoint once per host");
  assert.equal(findCart.mock.callCount(), 4, "staff-only requests never reach storage");
  const isolated = await jar.getCookieString("https://sophomores.co");
  assert.equal(isolated, "", "the preview cookie does not escape to the production apex");
  delete process.env.PREVIEW_RUNTIME;
  process.env.REVIEW_OWNER_EMAIL = account.email;
  assert.equal((await read(origin, "/api/users/me")).user?.collection, "admins", "the restricted review copy keeps staff-only precedence");
});
