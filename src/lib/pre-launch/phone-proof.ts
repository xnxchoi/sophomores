import { createHmac, randomBytes } from "node:crypto";

/** How long the sign-up may take after the phone check (owner brief, 30 Nov: at most 30 minutes). */
export const phoneProofLifetimeMs = 30 * 60 * 1000;

/** Storage for the tokens, each step atomic on its own (src/lib/pre-launch/phone-proof.server.ts in Postgres). */
export type PhoneProofStore = {
  insert(row: { id: string; phoneHash: string; proofHash: string; createdAt: Date; expiresAt: Date }): Promise<void>;
  /** Uses a token once, for its own phone, before it expires. */
  consume(proofHash: string, phoneHash: string, now: Date): Promise<boolean>;
};

/**
 * The sign-up's phone token. The mail-here check (src/lib/phone-verification) proves the number; its consumer route
 * then mints this token so the sign-up can store that number. Tokens and numbers are kept only as keyed hashes, and
 * each token works once, for the number it was minted for, within its lifetime.
 */
export function createPhoneProofs({ store, secret }: { store: PhoneProofStore; secret: string }) {
  const hash = (kind: string, value: string) => createHmac("sha256", secret).update(`${kind}|${value}`).digest("hex");
  return {
    /** For an E.164 number (+8210…) the mail-here check has just verified. */
    async mint(phoneE164: string, now = new Date()): Promise<{ proof: string; expiresAt: string }> {
      const proof = randomBytes(32).toString("base64url");
      const expiresAt = new Date(now.getTime() + phoneProofLifetimeMs);
      await store.insert({ id: randomBytes(16).toString("hex"), phoneHash: hash("phone", phoneE164),
        proofHash: hash("proof", proof), createdAt: now, expiresAt });
      return { proof, expiresAt: expiresAt.toISOString() };
    },
    /** For the sign-up: true once per token, and only for the number it was minted for. */
    consume(proof: string | undefined, phoneE164: string, now = new Date()): Promise<boolean> {
      if (!proof || !/^[A-Za-z0-9_-]{43}$/.test(proof)) return Promise.resolve(false);
      return store.consume(hash("proof", proof), hash("phone", phoneE164), now);
    }
  };
}
