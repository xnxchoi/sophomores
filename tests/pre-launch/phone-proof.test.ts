import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import type { ChallengeRecord, IssueRecord, MatchRecord, VerificationRepository } from "@/lib/phone-verification/server/contracts";
import { createPhoneVerificationHandlers } from "@/lib/phone-verification/server/http";
import { PhoneVerificationService } from "@/lib/phone-verification/server/service";
import { createPhoneProofs, phoneProofLifetimeMs, type PhoneProofStore } from "@/lib/pre-launch/phone-proof";
import { recordSignup, signupInput } from "@/lib/pre-launch/signup.server";

/** The Postgres repository's rules for the calls used here (postgres.ts), the policy filter included. */
function memoryRepository() {
  const rows = new Map<string, ChallengeRecord & { policyVersion?: string }>();
  const live = ["pending", "review", "verified"];
  return {
    async issue(record: IssueRecord) {
      for (const row of rows.values()) if (row.sessionHash === record.sessionHash && live.includes(row.state)) row.state = "cancelled";
      rows.set(record.id, { ...record });
    },
    async findOwned(id: string, sessionHash: string, now: Date) {
      const row = rows.get(id);
      if (!row || row.sessionHash !== sessionHash) return null;
      return { ...row, state: live.includes(row.state) && row.expiresAt <= now ? "expired" as const : row.state };
    },
    async match(input: MatchRecord) {
      const row = [...rows.values()].find((entry) => entry.tokenHash === input.tokenHash && entry.phoneHash === input.phoneHash && entry.state === "pending");
      if (!row) return { outcome: "ignored" as const };
      Object.assign(row, { state: input.approved ? "verified" : "review", policyVersion: input.policyVersion });
      return { outcome: "matched" as const, state: row.state as "verified" | "review" };
    },
    async consumeProof(input: { sessionHash: string; phoneHash: string; proofHash: string; now: Date; policies?: readonly string[] }) {
      const row = [...rows.values()].find((entry) => entry.sessionHash === input.sessionHash && entry.phoneHash === input.phoneHash
        && entry.proofHash === input.proofHash && entry.state === "verified" && entry.expiresAt > input.now
        && (input.policies === undefined || input.policies.includes(entry.policyVersion ?? "")));
      if (!row) return null;
      row.state = "consumed";
      return row.id;
    },
    async cancel() { return false; },
    async enqueueDelivery() { return true; }
  };
}

function memoryProofStore(): PhoneProofStore {
  const rows: Array<{ proofHash: string; phoneHash: string; expiresAt: Date; consumed: boolean }> = [];
  return {
    async insert(row) { rows.push({ ...row, consumed: false }); },
    async consume(proofHash, phoneHash, now) {
      const row = rows.find((entry) => entry.proofHash === proofHash && entry.phoneHash === phoneHash && !entry.consumed && entry.expiresAt > now);
      if (!row) return false;
      row.consumed = true;
      return true;
    }
  };
}

const origin = "http://127.0.0.1:3217";
const accepted = "preview-trial-zoho-arc-v1";
const config = { secret: "s".repeat(64), recipient: "verify@example.invalid", mailboxId: "123456789" };

function setup(policies: readonly string[] = [accepted]) {
  const repository = memoryRepository();
  const service = new PhoneVerificationService(repository as unknown as VerificationRepository, config);
  const proofs = createPhoneProofs({ store: memoryProofStore(), secret: randomBytes(32).toString("hex") });
  const handlers = createPhoneVerificationHandlers({ service, deliveries: repository, origin, webhookSecret: "w".repeat(32),
    mailboxId: config.mailboxId, zohoUserId: "1", zohoIntegrationId: "2",
    preLaunch: { policies: () => policies, mint: (phone) => proofs.mint(`+82${phone.slice(1)}`) } });
  /** Issues a challenge for this phone and lets the receiver match it under a policy. */
  async function verified(phone: string, policyVersion = accepted) {
    const issued = await handlers.issue(new Request(origin + "/api/phone-verification/challenges", { method: "POST",
      headers: { origin, "content-type": "application/json" }, body: JSON.stringify({ phone }) }));
    const cookie = issued.headers.get("set-cookie")!.split(";")[0];
    const { data } = await issued.json() as { data: { id: string; body: string } };
    await service.match({ mailboxId: config.mailboxId, messageId: data.id, phone, token: data.body.split(" ")[1], receivedAt: new Date(),
      approved: true, policyVersion });
    return { id: data.id, cookie };
  }
  const claim = (challenge: { id: string; cookie: string }, phone: string) =>
    handlers.preLaunch(new Request(origin + "/api/phone-verification/pre-launch", { method: "POST",
      headers: { origin, "content-type": "application/json", cookie: challenge.cookie }, body: JSON.stringify({ id: challenge.id, phone }) }));
  return { proofs, verified, claim };
}

function signups() {
  const rows: Array<Record<string, unknown>> = [];
  return { rows, find: async () => ({ totalDocs: 0, docs: [] }), create: async ({ data }: { data: Record<string, unknown> }) => { rows.push(data); return data; } };
}

test("pre-launch phone: a verified challenge becomes one token; the sign-up keeps the number once, for that number only", async () => {
  const { proofs, verified, claim } = setup();
  const challenge = await verified("01012345678");
  const response = await claim(challenge, "01012345678");
  assert.equal(response.status, 200);
  const { data } = await response.json() as { data: { proof: string; expiresAt: string } };
  assert.match(data.proof, /^[A-Za-z0-9_-]{43}$/);
  assert.ok(Date.parse(data.expiresAt) - Date.now() <= phoneProofLifetimeMs);
  assert.equal((await claim(challenge, "01012345678")).status, 400, "the challenge is consumed by the first claim");

  const db = signups();
  const sign = (email: string, phone: string) => recordSignup(db as never,
    signupInput.parse({ email, phone, phoneProof: data.proof, answers: [], locale: "ko", consent: true }), [],
    { checkPhone: (proof, e164) => proofs.consume(proof, e164) });
  assert.equal(await sign("other@example.com", "010-9999-8888"), "recorded");
  assert.equal(db.rows[0].phone, undefined, "another number cannot use the token");
  assert.equal(await sign("first@example.com", "010-1234-5678"), "recorded");
  assert.equal(db.rows[1].phone, "+821012345678");
  assert.equal(await sign("again@example.com", "010-1234-5678"), "recorded");
  assert.equal(db.rows[2].phone, undefined, "a token works once");

  const late = await proofs.mint("+821011112222", new Date(0));
  assert.equal(await proofs.consume(late.proof, "+821011112222", new Date(phoneProofLifetimeMs + 1)), false, "a token expires");
});

test("pre-launch phone: other policies, other numbers and a runtime accepting none never mint a token", async () => {
  const { verified, claim } = setup();
  const pilot = await verified("01022223333", "local-skt-zoho-arc-v1");
  assert.equal((await claim(pilot, "01022223333")).status, 400, "a challenge verified under another policy");
  const own = await verified("01044445555");
  assert.equal((await claim(own, "01066667777")).status, 400, "a different number than the challenge's");
  const none = setup([]);
  const anywhere = await none.verified("01088889999");
  assert.equal((await none.claim(anywhere, "01088889999")).status, 503, "no accepted policy: unavailable");
});
