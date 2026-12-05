import assert from "node:assert/strict";
import test from "node:test";
import { createMemberProfileHandler } from "@/lib/member-auth/profile";

const origin = "https://sophomores.co";
const principal = { userId: "21e747b5-8b83-493f-ae3e-0c78d889ecb2", emailVerified: true };
const patch = (body: unknown, from = origin) => new Request(origin + "/api/member/profile", {
  method: "PATCH", headers: { origin: from, "Content-Type": "application/json" }, body: JSON.stringify(body),
});

test("profile PATCH saves only the caller's normalized name and never caches the response", async () => {
  const writes: unknown[] = [];
  const handle = createMemberProfileHandler({
    origin, resolvePrincipal: async () => principal,
    updateName: async (id, name) => { writes.push({ id, name }); return name; },
  });
  const response = await handle(patch({ name: "  Jane Example  ", expectedUserId: principal.userId }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(await response.json(), { success: true, data: { name: "Jane Example" } });
  assert.deepEqual(writes, [{ id: principal.userId, name: "Jane Example" }]);
});

test("profile PATCH refuses a stale editor after the signed-in account changes", async () => {
  const handle = createMemberProfileHandler({
    origin, resolvePrincipal: async () => principal,
    updateName: async () => assert.fail("account switch must not write"),
  });
  const response = await handle(patch({ name: "Jane", expectedUserId: "080c2993-f33c-4733-a5f4-4188494bfc72" }));
  assert.equal(response.status, 409);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal((await response.json()).error.code, "ACCOUNT_CHANGED");
});

test("profile PATCH rejects a missing expectedUserId without writing", async () => {
  const handle = createMemberProfileHandler({
    origin, resolvePrincipal: async () => principal,
    updateName: async () => assert.fail("missing expectedUserId must not write"),
  });
  const response = await handle(patch({ name: "Jane" }));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, "INVALID_INPUT");
});

test("profile PATCH refuses unsafe origins, anonymous or unverified sessions and invalid or extra fields", async () => {
  const handle = createMemberProfileHandler({
    origin, resolvePrincipal: async () => principal,
    updateName: async () => assert.fail("no write expected"),
  });
  assert.equal((await handle(patch({ name: "Jane" }, "https://elsewhere.example"))).status, 403);
  for (const fields of [{ name: " " }, { name: "x".repeat(61) }, { name: "A\nB" }, { name: "Jane", id: "other" }, { name: "Jane", email: "fixture@example.invalid" }, { name: "Jane", expectedUserId: "invalid" }]) {
    const body = { expectedUserId: principal.userId, ...fields };
    assert.equal((await handle(patch(body))).status, 400);
  }
  for (const [identity, status] of [[null, 401], [{ ...principal, emailVerified: false }, 403]] as const) {
    assert.equal((await createMemberProfileHandler({
      origin, resolvePrincipal: async () => identity, updateName: async () => assert.fail("no write expected"),
    })(patch({ name: "Jane" }))).status, status);
  }
});
