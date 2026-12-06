import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import { proofTargets } from "../support/proof-ports.mjs";

// Disposable loopback container created for this proof only (see tests/support/database-proof.mjs).
const target = proofTargets.superAdmin;

test("two instances with different bootstrap addresses promote exactly one first super admin", {
  skip: process.env.SUPERADMIN_DATABASE_TESTS !== "1", timeout: 180_000,
}, async (t) => {
  const inspected = JSON.parse(execFileSync("docker", ["inspect", target.container], { encoding: "utf8", maxBuffer: 65536 }));
  const container = inspected[0];
  assert.equal(container.State.Running, true);
  assert.deepEqual(container.HostConfig.PortBindings, { "5432/tcp": [{ HostIp: "127.0.0.1", HostPort: String(target.port) }] });
  const volume = process.env.SPHMRS_PROOF_VOLUME || `${target.container}-data`;
  assert.equal(container.Mounts.some((mount: { Name?: string; Destination: string }) => mount.Name === volume && mount.Destination === "/var/lib/postgresql/data"), true);

  const { postgresAdapter } = await import("@payloadcms/db-postgres");
  const { buildConfig, createLocalReq, getPayload, initTransaction, killTransaction } = await import("payload");
  const { capturePayloadTestLifecycle } = await import("../support/payload-lifecycle");
  const { ensureFirstSuperAdmin } = await import("../../src/payload/seed/super-admin");
  const { Users } = await import("../../src/payload/collections/users");
  const { authenticateStaffSession } = await import("../../src/lib/auth/staff-strategy");
  // Widen the window between "no super admin yet" and the promotion, so an unserialised decision would double-promote.
  const widen = async () => { await delay(150); };
  const config = (push: boolean) => buildConfig({
    secret: randomUUID(), telemetry: false, admin: { user: "admins", disable: true }, typescript: { autoGenerate: false },
    db: postgresAdapter({ pool: { connectionString: `postgres://postgres@127.0.0.1:${target.port}/${target.database}`, max: 3,
      connectionTimeoutMillis: 5000 }, idType: "uuid", push }),
    collections: [{ slug: "admins", auth: { disableLocalStrategy: true, strategies: [] }, hooks: { beforeChange: [async ({ data }) => { await widen(); return data; }] },
      // Mirrors src/payload/collections/admins: the local strategy is off, so email is declared explicitly.
      fields: [{ name: "email", type: "email", unique: true, required: true, index: true }, { name: "name", type: "text", required: true },
        { name: "role", type: "select", required: true, defaultValue: "viewer", options: ["admin", "editor", "staff", "viewer"] }] }],
  });
  const first = await getPayload({ config: await config(true), key: randomUUID() });
  const closeFirst = capturePayloadTestLifecycle(first);
  const second = await getPayload({ config: await config(false), key: randomUUID() });
  const closeSecond = capturePayloadTestLifecycle(second);
  t.after(async () => { await closeSecond(); await closeFirst(); });

  await t.test("an extra address signs in as staff, while a non-listed member signs in without CMS access", async (proof) => {
    const extra = "extra.staff@example.net";
    const other = "ordinary.member@example.net";
    const origin = "http://localhost:3000";
    proof.mock.method(console, "error", () => {});
    const settings = { STAFF_EXTRA_EMAILS: " EXTRA.STAFF@Example.NET ", NEXT_PUBLIC_SERVER_URL: origin,
      REVIEW_OWNER_EMAIL: undefined, PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL: undefined, PREVIEW_RUNTIME: undefined };
    const prior = Object.fromEntries(Object.keys(settings).map((key) => [key, process.env[key]]));
    const apply = (env: Record<string, string | undefined>) => {
      for (const [key, value] of Object.entries(env)) {
        if (value === undefined) delete process.env[key]; else process.env[key] = value;
      }
    };
    apply(settings);
    try {
      const { betterAuth } = await import("better-auth");
      const { memoryAdapter } = await import("better-auth/adapters/memory");
      const { createBetterAuthPlugins } = await import("../../src/lib/auth/options");
      const { createPayloadAuthBefore } = await import("../../src/lib/member-auth/payload-policy");
      const codes = new Map<string, string>();
      const auth = betterAuth({
        baseURL: origin, secret: randomUUID(), telemetry: { enabled: false }, logger: { disabled: true },
        rateLimit: { enabled: false }, database: memoryAdapter({ user: [], account: [], session: [], verification: [] }),
        hooks: { before: createPayloadAuthBefore(origin) },
        plugins: createBetterAuthPlugins({ appURL: origin, mailer: async (note) => {
          if (note.type === "email-otp") codes.set(note.email, note.otp);
        } }).filter(({ id }) => id === "email-otp"),
      });
      const post = (path: string, json: Record<string, string>) => auth.handler(new Request(origin + "/api/auth" + path, {
        method: "POST", headers: { origin, "Content-Type": "application/json" }, body: JSON.stringify(json),
      }));
      const staffPayload = Object.create(first, { betterAuth: { value: auth } });
      const ctx = await auth.$context;
      // A verified staff address is provisioned as Team (view only), until a super admin promotes it (owner, 29 Nov).
      for (const [email, expectedRole] of [[extra, "viewer"], [other, null]] as const) {
        await ctx.internalAdapter.createUser({ email, emailVerified: true, name: "Fixture" }, { method: "email-otp" });
        assert.equal((await post("/email-otp/send-verification-otp", { email, type: "sign-in" })).ok, true);
        const otp = codes.get(email);
        assert.ok(otp);
        const signedIn = await post("/sign-in/email-otp", { email, otp });
        assert.equal(signedIn.ok, true, "ordinary member sign-in stays open");
        const cookie = signedIn.headers.getSetCookie().map((value) => value.split(";", 1)[0]).join("; ");
        const headers = new Headers({ cookie });
        assert.equal(Boolean(await auth.api.getSession({ headers })), true);
        const staff = await authenticateStaffSession({ headers, payload: staffPayload });
        assert.equal(staff.user?.role ?? null, expectedRole);
        const rows = await second.find({ collection: "admins", overrideAccess: true, where: { email: { equals: email } } });
        assert.deepEqual(rows.docs.map(({ role }) => role), expectedRole ? [expectedRole] : []);
      }
    } finally {
      apply(prior);
    }
  });

  await t.test("the users afterChange provisions staff inside its owning transaction", async () => {
    const afterChange = Users.hooks?.afterChange?.[0];
    assert.ok(afterChange);
    const doc = { email: "person@sophomores.co", emailVerified: true, name: "Fixture staff" };
    const req = await createLocalReq({}, first);
    assert.equal(await initTransaction(req), true);
    const lookup = { collection: "admins" as const, overrideAccess: true, where: { email: { equals: doc.email } } };
    try {
      await afterChange({ doc, req } as Parameters<typeof afterChange>[0]);
      assert.equal((await first.find({ ...lookup, req })).docs[0]?.role, "viewer");
      assert.equal((await second.find(lookup)).totalDocs, 0, "another connection cannot see the uncommitted row");
    } finally {
      await killTransaction(req);
    }
    assert.equal((await second.find(lookup)).totalDocs, 0, "rolling back the hook request removes the new row");
  });

  for (let round = 1; round <= 5; round++) {
    await first.delete({ collection: "admins", where: { id: { exists: true } }, overrideAccess: true });
    const addresses = [`first.${round}@example.net`, `second.${round}@example.net`];
    for (const email of addresses) await first.create({ collection: "admins", overrideAccess: true, data: { email, name: email, role: "staff" } as never });
    const results = await Promise.all([
      ensureFirstSuperAdmin(first, { PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL: addresses[0] }),
      ensureFirstSuperAdmin(second, { PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL: addresses[1] }),
    ]);
    assert.deepEqual([...results].sort(), ["present", "promoted"], `round ${round}: ${results.join(", ")}`);
    const admins = await first.find({ collection: "admins", overrideAccess: true, where: { role: { equals: "admin" } } });
    assert.equal(admins.totalDocs, 1, `round ${round}: exactly one super admin`);
    // A repeat run on either instance changes nothing.
    assert.equal(await ensureFirstSuperAdmin(second, { PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL: addresses[1] }), "present");
    assert.equal((await first.find({ collection: "admins", overrideAccess: true, where: { role: { equals: "admin" } } })).totalDocs, 1);
  }
});
