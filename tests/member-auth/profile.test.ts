import assert from "node:assert/strict";
import test from "node:test";
import { createMemberProfileHandler } from "@/lib/member-auth/profile";

const origin = "https://sophomores.co";
const principal = { userId: "member-a", emailVerified: true, sessionCreatedAt: new Date() };
const patch = (body: unknown, from = origin) => new Request(origin + "/api/member/profile", {
  method: "PATCH", headers: { origin: from, "Content-Type": "application/json" }, body: JSON.stringify(body),
});

test("profile PATCH saves only the caller's normalized name and never caches the response", async () => {
  const writes: unknown[] = [];
  const handle = createMemberProfileHandler({
    origin, resolvePrincipal: async () => principal,
    updateName: async (id, name) => { writes.push({ id, name }); return name; },
  });
  const response = await handle(patch({ name: "  Jane Example  " }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(await response.json(), { success: true, data: { name: "Jane Example" } });
  assert.deepEqual(writes, [{ id: "member-a", name: "Jane Example" }]);
});

test("profile PATCH refuses unsafe origins, anonymous or unverified sessions and invalid or extra fields", async () => {
  const handle = createMemberProfileHandler({
    origin, resolvePrincipal: async () => principal,
    updateName: async () => assert.fail("no write expected"),
  });
  assert.equal((await handle(patch({ name: "Jane" }, "https://elsewhere.example"))).status, 403);
  for (const body of [{ name: " " }, { name: "x".repeat(61) }, { name: "A\nB" }, { name: "Jane", id: "other" }, { name: "Jane", email: "fixture@example.invalid" }]) {
    assert.equal((await handle(patch(body))).status, 400);
  }
  for (const [identity, status] of [[null, 401], [{ ...principal, emailVerified: false }, 403]] as const) {
    assert.equal((await createMemberProfileHandler({
      origin, resolvePrincipal: async () => identity, updateName: async () => assert.fail("no write expected"),
    })(patch({ name: "Jane" }))).status, status);
  }
});
