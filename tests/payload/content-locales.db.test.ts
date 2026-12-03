import assert from "node:assert/strict";
import test from "node:test";
import { createLocalReq, type CollectionSlug } from "payload";
import { productionEditions, seedProductionEditions } from "../../scripts/production/edition-seed";
import { isolateTransport, openProofDatabase } from "../commerce/core/payment-postgres-fixture";
import { proofTargets } from "../support/proof-ports.mjs";
import { BusinessInfo } from "../../src/payload/globals/business-info";

const target = proofTargets.contentLocales;

// Owner, 29 Nov 23:20: "updating a value on one locale will overwrite the other one". Per-language text is stored per
// language: saving the Korean version changes only Korean, and a save that names only some fields keeps the rest.
test("saving one language's text leaves the other language's text as it was", {
  skip: process.env.CONTENT_LOCALES_DATABASE_TESTS !== "1", timeout: 60_000,
}, async (t) => {
  isolateTransport(t, target.port);
  // The site's localization block (src/payload.config.ts) and the business facts global.
  const db = await openProofDatabase(true, new Set(), target, { globals: [BusinessInfo], localization: {
    locales: [{ label: "English", code: "en", fallbackLocale: "ko" }, { label: "Korean", code: "ko", fallbackLocale: "en" }],
    defaultLocale: "ko", fallback: true } });
  t.after(db.close);
  const req = await createLocalReq({}, db.payload);
  const local = { req, overrideAccess: true, depth: 0 } as const;
  await seedProductionEditions(req, { apply: true, saleStartsAt: "2026-12-01T01:00:00.000Z", claimCutoffAt: "2026-12-18T09:00:00.000Z" });
  const id = productionEditions[0]!.productID, products = "products" as CollectionSlug;
  type Page = { page?: { kicker?: string | null; byline?: string | null; details?: { pages?: number | null } | null;
    materials?: { id?: string; item?: string | null }[] | null } };
  const read = async (locale: "en" | "ko") =>
    (await db.payload.findByID({ ...local, collection: products, id, locale, fallbackLocale: false })) as Page;

  // English first, then the Korean version of the same fields.
  await db.payload.update({ ...local, collection: products, id, locale: "en",
    data: { page: { kicker: "The book", byline: "A first edition", details: { pages: 288 }, materials: [{ item: "Cloth" }] } } });
  const row = (await read("en")).page?.materials;
  await db.payload.update({ ...local, collection: products, id, locale: "ko",
    data: { page: { kicker: "책", materials: row?.map((entry) => ({ ...entry, item: "천" })) } } });

  const [en, ko] = [await read("en"), await read("ko")];
  assert.equal(en.page?.kicker, "The book", "the Korean save left English as it was");
  assert.equal(ko.page?.kicker, "책");
  assert.equal(en.page?.materials?.[0]?.item, "Cloth", "a per-language row value stays per language");
  assert.equal(ko.page?.materials?.[0]?.item, "천");
  assert.equal(ko.page?.byline ?? null, null, "an unsaved Korean field stays empty (it shows English only through fallback)");
  assert.equal(en.page?.byline, "A first edition", "a field the Korean save left out is kept");
  assert.equal(ko.page?.details?.pages, 288, "shared numbers are the same in both languages");

  // The business facts: the trade name per language, the registration number shared.
  await db.payload.updateGlobal({ ...local, slug: "business-info", locale: "en", data: { tradeName: "Sophomores", bizNum: "000-00-00000" } });
  await db.payload.updateGlobal({ ...local, slug: "business-info", locale: "ko", data: { tradeName: "소포모어스" } });
  const info = async (locale: "en" | "ko") => (await db.payload.findGlobal({ ...local, slug: "business-info", locale, fallbackLocale: false })) as
    { tradeName?: string | null; bizNum?: string | null };
  assert.equal((await info("en")).tradeName, "Sophomores");
  assert.equal((await info("ko")).tradeName, "소포모어스");
  assert.equal((await info("ko")).bizNum, "000-00-00000");
});
