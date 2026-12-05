import assert from "node:assert/strict";
import test from "node:test";
import { phoneReplacementToken } from "@/lib/member-auth/phone-replacement";

const secret = "c".repeat(64);
const now = Date.now();
const principal = {
  userId: "member-a",
  sessionId: "b294dc4b-9cee-42be-bc84-140103d5c394",
  emailVerified: true,
  sessionCreatedAt: new Date(now - 900_000),
};

test("a phone replacement requires verified proof of a login no more than 15 minutes old", () => {
  const token = phoneReplacementToken(secret, principal, now);
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  assert.throws(() => phoneReplacementToken(secret, principal, now + 1), { code: "FRESH_AUTH_REQUIRED" });
  assert.throws(() => phoneReplacementToken(secret, { ...principal, emailVerified: false }, now), { code: "EMAIL_REQUIRED" });
  assert.throws(() => phoneReplacementToken(secret, { ...principal, sessionId: undefined }, now), { code: "UNAUTHENTICATED" });
  assert.notEqual(phoneReplacementToken(secret, {
    ...principal, sessionId: "84cb2497-7f41-4d92-b278-9b8c9a350667",
  }, now), token);
});
