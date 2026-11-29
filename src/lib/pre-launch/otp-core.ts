import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

/** The rules (Courtney, 29 Nov): 6 digits, 5-minute expiry, 5 tries, 60 s before a resend, limits per phone and address. */
export const otpRules = {
  expiresMs: 5 * 60 * 1000,
  maxAttempts: 5,
  resendMs: 60 * 1000,
  proofMs: 30 * 60 * 1000,
  phoneSends: { cap: 5, windowMs: 60 * 60 * 1000 },
  addressSends: { cap: 10, windowMs: 60 * 60 * 1000 },
  addressVerifies: { cap: 30, windowMs: 60 * 60 * 1000 }
} as const;

export type Challenge = { id: string; codeHash: string; expiresAt: Date; attempts: number };

/** Storage, every step atomic on its own (src/lib/pre-launch/otp-store.server.ts in Postgres). */
export type OtpStore = {
  /** Counts one use of key in its window; false once over cap. */
  hit(key: string, cap: number, windowMs: number, now: Date): Promise<boolean>;
  latestCreatedAt(phoneHash: string): Promise<Date | null>;
  /** Stores a new challenge and retires any earlier unused one for the phone. */
  insert(challenge: { id: string; phoneHash: string; codeHash: string; createdAt: Date; expiresAt: Date }): Promise<void>;
  /** Takes one try at the newest open challenge: the row after the increment, or why there is none. */
  attempt(phoneHash: string, maxAttempts: number, now: Date): Promise<Challenge | "none" | "expired" | "too-many">;
  markVerified(id: string, proofHash: string, now: Date): Promise<boolean>;
  /** Uses a proof once, for this phone, within its lifetime. */
  consume(proofHash: string, phoneHash: string, now: Date, maxAgeMs: number): Promise<boolean>;
};

export type SendResult = { status: "sent"; retryAfter: number } | { status: "cooldown" | "rate"; retryAfter: number } | { status: "failed" };
export type VerifyResult = { status: "verified"; proof: string } | { status: "wrong" | "expired" | "too-many" | "rate" };

/**
 * The sign-up's phone code. Codes and proofs are stored only as keyed hashes (a plain hash of 6 digits could be
 * reversed), compared in constant time, and each proof works once for its own number.
 */
export function createOtp({ store, secret, deliver, testCode }: {
  store: OtpStore;
  secret: string;
  /** Sends the composed text; the code itself is never logged or returned. */
  deliver: (phone: string, text: string) => Promise<void>;
  /** The fenced preview test mode's fixed code; never set in production (otp.server.ts). */
  testCode?: string;
}) {
  const hash = (kind: string, value: string) => createHmac("sha256", secret).update(`${kind}|${value}`).digest("hex");
  return {
    async send(phone: string, address: string, now = new Date(), compose: (code: string) => string = (code) => code): Promise<SendResult> {
      const phoneHash = hash("phone", phone);
      const last = await store.latestCreatedAt(phoneHash);
      if (last && now.getTime() - last.getTime() < otpRules.resendMs) {
        return { status: "cooldown", retryAfter: Math.ceil((otpRules.resendMs - (now.getTime() - last.getTime())) / 1000) };
      }
      const { phoneSends, addressSends } = otpRules;
      if (!(await store.hit(`send-phone|${phoneHash}`, phoneSends.cap, phoneSends.windowMs, now)) ||
        !(await store.hit(`send-address|${hash("address", address)}`, addressSends.cap, addressSends.windowMs, now))) {
        return { status: "rate", retryAfter: Math.ceil(phoneSends.windowMs / 1000) };
      }
      const code = testCode ?? String(randomInt(0, 1_000_000)).padStart(6, "0");
      await store.insert({ id: randomBytes(16).toString("hex"), phoneHash, codeHash: hash("code", code), createdAt: now,
        expiresAt: new Date(now.getTime() + otpRules.expiresMs) });
      try { await deliver(phone, compose(code)); } catch { return { status: "failed" }; }
      return { status: "sent", retryAfter: otpRules.resendMs / 1000 };
    },
    async verify(phone: string, code: string, address: string, now = new Date()): Promise<VerifyResult> {
      const { addressVerifies } = otpRules;
      if (!(await store.hit(`verify-address|${hash("address", address)}`, addressVerifies.cap, addressVerifies.windowMs, now))) return { status: "rate" };
      if (!/^\d{6}$/.test(code)) return { status: "wrong" };
      const phoneHash = hash("phone", phone);
      const challenge = await store.attempt(phoneHash, otpRules.maxAttempts, now);
      if (challenge === "none" || challenge === "expired") return { status: "expired" };
      if (challenge === "too-many") return { status: "too-many" };
      const expected = Buffer.from(challenge.codeHash, "hex");
      const given = Buffer.from(hash("code", code), "hex");
      if (expected.length !== given.length || !timingSafeEqual(expected, given)) return { status: "wrong" };
      const proof = randomBytes(32).toString("base64url");
      return (await store.markVerified(challenge.id, hash("proof", proof), now)) ? { status: "verified", proof } : { status: "expired" };
    },
    /** For the sign-up: true once per proof, and only for the number it was issued to. */
    consume(proof: string | undefined, phone: string, now = new Date()): Promise<boolean> {
      if (!proof) return Promise.resolve(false);
      return store.consume(hash("proof", proof), hash("phone", phone), now, otpRules.proofMs);
    }
  };
}
