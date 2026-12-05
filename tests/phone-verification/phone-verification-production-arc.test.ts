import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import test from "node:test";
import { arc, createSeal } from "mailauth/lib/arc";
import { dkimVerify } from "mailauth/lib/dkim/verify";
import { formatRelaxedLine, stripSignatureValue } from "mailauth/lib/tools";
import { parseCarrierMessage } from "@/lib/phone-verification/server/message";
import { verifyProductionZohoArc } from "@/lib/phone-verification/server/skt-arc";

test("production rejects short RSA independently on ARC-Message-Signature and ARC-Seal", async () => {
  const keys = {
    short: generateKeyPairSync("rsa", { modulusLength: 1024 }),
    strong: generateKeyPairSync("rsa", { modulusLength: 2048 }),
  };
  const recipient = "verify@sophomores.co";
  const from = "01000000000@emms.nate.com";
  const original = [
    `From: ${from}`, `To: ${recipient}`, "Subject: Verification",
    "Message-ID: <rsa-strength-fixture@example.invalid>", "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: 7bit",
    "", `SPHMRS ${"x".repeat(43)}`, "",
  ].join("\r\n");
  const parsed = await parseCarrierMessage(original, { recipient });
  const resolveTxt = async (host: string) => {
    const selector = /^(short|strong)\._domainkey\.zohomail\.com$/.exec(host)?.[1] as keyof typeof keys | undefined;
    assert.ok(selector);
    return [[`v=DKIM1; k=rsa; p=${keys[selector].publicKey.export({ type: "spki", format: "der" }).toString("base64")}`]];
  };

  for (const [amsKey, sealKey, approved] of [
    ["strong", "strong", true], ["short", "strong", false], ["strong", "short", false],
  ] as const) {
    const result = await createSeal(original, { seal: {
      signingDomain: "zohomail.com", selector: amsKey,
      privateKey: keys[amsKey].privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
      authResults: `mx.zohomail.com; spf=pass smtp.mailfrom=${from}; dmarc=pass header.from=emms.nate.com`,
      headerList: ["From", "To", "Subject", "Message-ID", "MIME-Version", "Content-Type", "Content-Transfer-Encoding"],
      strict: true,
    } });
    assert.equal(result.headers.length, 3);
    const [seal, ams, aar] = result.headers;
    // The library signs both headers with one key. Re-sign only the seal to isolate the RSA check at each position.
    const sealPrefix = formatRelaxedLine(seal.replace(new RegExp(`\\bs=${amsKey}\\b`), `s=${sealKey}`));
    const unsignedSeal = stripSignatureValue(sealPrefix, true);
    const signedSeal = sign("sha256", Buffer.concat([
      formatRelaxedLine(aar, "\r\n"), formatRelaxedLine(ams, "\r\n"), unsignedSeal,
    ]), keys[sealKey].privateKey).toString("base64");
    const raw = [unsignedSeal.toString() + signedSeal, ams, aar, original].join("\r\n");

    // At a test-only 1024-bit floor, these same signatures must be cryptographically valid.
    const opts = { strict: true, resolver: resolveTxt, minBitLength: 1024 };
    const dkim = await dkimVerify(raw, opts);
    assert.ok(dkim.arc);
    const control = await arc(dkim.arc, opts);
    assert.equal(control.status.result, "pass", `control: AMS=${amsKey}, seal=${sealKey}`);
    const decision = await verifyProductionZohoArc(raw, parsed, { dns: { resolveTxt, cancel() {} } });
    assert.equal(decision.approved, approved, `production: AMS=${amsKey}, seal=${sealKey}`);
  }
});
