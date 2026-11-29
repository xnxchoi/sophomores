import assert from "node:assert/strict";
import test from "node:test";
import { createOtp, otpRules, type Challenge, type OtpStore } from "../../src/lib/pre-launch/otp-core";
import { sensSignature } from "../../src/lib/pre-launch/sens";

/** The Postgres store's rules in memory (otp-store.server.ts): one live challenge per number, single-use proofs. */
function memoryStore(): OtpStore {
  const windows = new Map<string, { start: number; count: number }>();
  const rows: Array<Challenge & { phoneHash: string; createdAt: Date; retired: boolean; verifiedAt?: Date; proofHash?: string; consumed?: boolean }> = [];
  const live = (phoneHash: string) => rows.filter((row) => row.phoneHash === phoneHash && !row.retired && !row.verifiedAt).at(-1);
  return {
    async hit(key, cap, windowMs, now) {
      const current = windows.get(key);
      const next = !current || current.start <= now.getTime() - windowMs ? { start: now.getTime(), count: 1 } : { ...current, count: current.count + 1 };
      windows.set(key, next);
      return next.count <= cap;
    },
    async latestCreatedAt(phoneHash) { return rows.filter((row) => row.phoneHash === phoneHash).at(-1)?.createdAt ?? null; },
    async insert(challenge) {
      for (const row of rows) if (row.phoneHash === challenge.phoneHash && !row.verifiedAt) row.retired = true;
      rows.push({ ...challenge, attempts: 0, retired: false });
    },
    async attempt(phoneHash, maxAttempts, now) {
      const row = live(phoneHash);
      if (!row) return "none";
      if (row.expiresAt <= now) return "expired";
      if (row.attempts >= maxAttempts) return "too-many";
      row.attempts += 1;
      return row;
    },
    async markVerified(id, proofHash, now) {
      const row = rows.find((entry) => entry.id === id && !entry.verifiedAt && !entry.retired);
      if (!row) return false;
      Object.assign(row, { verifiedAt: now, proofHash });
      return true;
    },
    async consume(proofHash, phoneHash, now, maxAgeMs) {
      const row = rows.find((entry) => entry.proofHash === proofHash && entry.phoneHash === phoneHash && !entry.consumed
        && entry.verifiedAt && entry.verifiedAt.getTime() > now.getTime() - maxAgeMs);
      if (!row) return false;
      row.consumed = true;
      return true;
    }
  };
}

const phone = "+821012345678";
const at = (ms: number) => new Date(Date.UTC(2026, 10, 29) + ms);

test("phone code: sent once per cooldown, wrong codes count, a proof works once for its own number", async () => {
  const sent: string[] = [];
  const otp = createOtp({ store: memoryStore(), secret: "s", deliver: async (_to, text) => { sent.push(text); } });
  assert.equal((await otp.send(phone, "1.1.1.1", at(0), (code) => `code ${code}`)).status, "sent");
  assert.equal((await otp.send(phone, "1.1.1.1", at(1000))).status, "cooldown");
  const code = sent[0]!.slice(5);
  assert.match(code, /^\d{6}$/);
  const wrong = code === "000000" ? "111111" : "000000";
  assert.equal((await otp.verify(phone, wrong, "1.1.1.1", at(2000))).status, "wrong");
  const ok = await otp.verify(phone, code, "1.1.1.1", at(3000));
  assert.equal(ok.status, "verified");
  const proof = ok.status === "verified" ? ok.proof : "";
  assert.equal(await otp.consume(proof, "+821099998888", at(4000)), false);
  assert.equal(await otp.consume(proof, phone, at(4000)), true);
  assert.equal(await otp.consume(proof, phone, at(5000)), false);
  assert.equal(await otp.consume(undefined, phone, at(5000)), false);
});

test("phone code: expires, and locks after the allowed attempts", async () => {
  const otp = createOtp({ store: memoryStore(), secret: "s", deliver: async () => {}, testCode: "123456" });
  await otp.send(phone, "a", at(0));
  assert.equal((await otp.verify(phone, "123456", "a", at(otpRules.expiresMs + 1))).status, "expired");
  await otp.send(phone, "a", at(otpRules.expiresMs + 2));
  for (let i = 0; i < otpRules.maxAttempts; i++) assert.equal((await otp.verify(phone, "999999", "a", at(otpRules.expiresMs + 3 + i))).status, "wrong");
  assert.equal((await otp.verify(phone, "123456", "a", at(otpRules.expiresMs + 100))).status, "too-many");
});

test("phone code: sends per number are capped within the hour; a failed delivery says so", async () => {
  const otp = createOtp({ store: memoryStore(), secret: "s", deliver: async () => {} });
  for (let i = 0; i < otpRules.phoneSends.cap; i++) assert.equal((await otp.send(phone, `ip${i}`, at(i * otpRules.resendMs))).status, "sent");
  assert.equal((await otp.send(phone, "ipx", at(otpRules.phoneSends.cap * otpRules.resendMs))).status, "rate");
  const failing = createOtp({ store: memoryStore(), secret: "s", deliver: async () => { throw new Error("down"); } });
  assert.equal((await failing.send(phone, "a", at(0))).status, "failed");
});

test("SENS signature v2: HMAC-SHA256 over method, URI, timestamp and access key", () => {
  // Vector computed independently with Python's hmac over "POST <uri>\n<timestamp>\n<access key>".
  assert.equal(sensSignature("POST", "/sms/v2/services/svc/messages", "1700000000000", "access", "secret"),
    "7lLIUF/vg70uc1AkCmekGjUxqT5ekiPPnwKqwZrI6qI=");
});
