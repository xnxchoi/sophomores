import assert from "node:assert/strict";
import test from "node:test";
import { ensureStaffAuthUser } from "../../src/lib/auth/staff-bootstrap.server";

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
