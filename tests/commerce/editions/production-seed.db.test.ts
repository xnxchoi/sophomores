import assert from "node:assert/strict";
import test from "node:test";
import { createLocalReq, type CollectionSlug } from "payload";
import { PLACEHOLDER_FILENAME, DOORS_AT, launchEvent, productionEditionIDs, productionEditions, seedProductionEditions }
  from "../../../scripts/production/edition-seed";
import { loadCommerceEditionOffer } from "@/lib/commerce/editions";
import { resolveNativeCartLine } from "@/lib/commerce/native-cart-line";
import { isolateTransport, openProofDatabase } from "../core/payment-postgres-fixture";
import { proofTargets } from "../../support/proof-ports.mjs";

const target = proofTargets.productionEditionSeed;
const saleStartsAt = "2026-12-01T01:00:00.000Z";

test("the live shop's three editions seed once through Payload, and a rerun or a stranger's record changes nothing", {
  skip: process.env.PRODUCTION_EDITION_SEED_DATABASE_TESTS !== "1", timeout: 60_000,
}, async (t) => {
  isolateTransport(t, target.port);
  const db = await openProofDatabase(true, new Set(), target);
  t.after(db.close);
  const req = await createLocalReq({}, db.payload);
  const local = { req, overrideAccess: true, depth: 0 } as const;
  const count = async (collection: string) => (await db.payload.count({ ...local, collection: collection as CollectionSlug })).totalDocs;
  const counts = async () => Promise.all(["products", "variants", "variantOptions", "variantTypes", "media", "commerce-events"].map(count));

  // Dry run: the full plan, nothing written.
  const dry = await seedProductionEditions(req, { apply: false, saleStartsAt });
  assert.equal(dry.applied, false);
  assert.deepEqual(dry.editions.map(({ product, option, variant }) => [product, option, variant]), Array(3).fill(["create", "create", "create"]));
  assert.deepEqual([dry.image.action, dry.image.placeholder, dry.editionType.action, dry.event.action], ["create", true, "create", "create"]);
  assert.equal(dry.editions[0]?.record.product.saleEndsAt, DOORS_AT);
  assert.equal(dry.editions.some(({ record }) => String(record.product.description).includes("PREVIEW")), false);
  assert.deepEqual(dry.editions.map(({ record }) => record.product.event ?? null), [null, launchEvent.id, launchEvent.id]);
  assert.deepEqual(dry.editions.map(({ record }) => record.variant.inventory), [20, 50, 50]);
  assert.deepEqual(await counts(), [0, 0, 0, 0, 0, 0]);

  // Apply: the three published offers match edition rule v1, share one placeholder cover, and carry the owner's stock.
  const applied = await seedProductionEditions(req, { apply: true, saleStartsAt });
  assert.equal(applied.applied, true);
  assert.deepEqual(applied.editions.map((edition) => edition.offer), productionEditions.map((edition) => ({
    title: edition.title, priceKRW: edition.priceKRW, maximumQuantity: 1,
    membershipSignet: edition.bundle, freeLaunchTicket: edition.bundle })));
  const media = await db.payload.findByID({ ...local, collection: "media", id: productionEditionIDs.placeholderImage });
  assert.equal(media.filename, PLACEHOLDER_FILENAME);
  const event = await db.payload.findByID({ ...local, collection: "commerce-events" as CollectionSlug, id: launchEvent.id });
  assert.deepEqual(["name", "capacity", "transportCapacity", "partIStartsAt", "partIEndsAt", "claimCutoffAt", "publicationApproved",
    "reservedQuantity", "committedQuantity"].map((key) => Reflect.get(event, key)),
  ["Sophomores Edition I", 50, 50, DOORS_AT, "2026-12-18T13:30:00.000Z", DOORS_AT, true, 0, 0]);
  for (const edition of productionEditions) {
    const product = await db.payload.findByID({ ...local, collection: "products", id: edition.productID });
    assert.deepEqual([product.saleStartsAt, product.saleEndsAt, product.event ?? null, product.maximumPerPerson ?? null],
      [saleStartsAt, DOORS_AT, edition.bundle ? launchEvent.id : null, null]);
    assert.deepEqual(product.images?.map(({ image }) => image), [productionEditionIDs.placeholderImage]);
    const variant = await db.payload.findByID({ ...local, collection: "variants", id: edition.variantID });
    assert.equal(variant.inventory, edition.stock);
  }
  // Inside the window every edition goes in the cart: Book only on its own allowance, the bundles on the launch event's.
  const during = Date.parse("2026-12-02T00:00:00Z");
  assert.deepEqual(await Promise.all(productionEditions.map((edition) => resolveNativeCartLine(req, edition.productID, null, during))),
    productionEditions.map((edition) => ({ productID: edition.productID, variantID: edition.variantID, priceKRW: edition.priceKRW,
      accountLimit: edition.bundle ? 1 : null, eventID: edition.bundle ? launchEvent.id : null })));

  // Rerun: everything exists, nothing is rewritten; a staff edit to copy survives it.
  const offers = async () => Promise.all(productionEditions.map((edition) => loadCommerceEditionOffer(db.payload, edition.productID, req)));
  await db.payload.update({ ...local, collection: "products", id: productionEditions[0]!.productID, draft: false,
    data: { description: "Staff copy." } });
  const before = await offers();
  const rerun = await seedProductionEditions(req, { apply: true, saleStartsAt: "2026-12-05T00:00:00.000Z" });
  assert.deepEqual(rerun.editions.map(({ product, option, variant }) => [product, option, variant]), Array(3).fill(["exists", "exists", "exists"]));
  assert.deepEqual([rerun.image.action, rerun.editionType.action, rerun.event.action], ["exists", "exists", "exists"]);
  assert.deepEqual(await offers(), before, "a rerun never rewrites timestamps or facts");
  const edited = await db.payload.findByID({ ...local, collection: "products", id: productionEditions[0]!.productID });
  assert.deepEqual([edited.description, edited.saleStartsAt], ["Staff copy.", saleStartsAt]);

  // A record the seed did not make, holding one of its titles, stops both modes before any write.
  await db.payload.create({ ...local, collection: "products", draft: true,
    data: { title: "Premium", description: "Someone else's.", commerceModel: "legacy-v1" } as never });
  const settled = await counts();
  await assert.rejects(seedProductionEditions(req, { apply: false, saleStartsAt }), /another product already holds "Premium"/);
  await assert.rejects(seedProductionEditions(req, { apply: true, saleStartsAt }), /another product already holds "Premium"/);
  assert.deepEqual(await counts(), settled);
  await assert.rejects(seedProductionEditions(req, { apply: false, saleStartsAt: DOORS_AT }), /must start before it ends/);
  await db.payload.delete({ ...local, collection: "products", where: { and: [{ title: { equals: "Premium" } }, { commerceModel: { equals: "legacy-v1" } }] } });
  await db.payload.create({ ...local, collection: "commerce-events" as CollectionSlug, data: { name: "Sophomores Edition I", capacity: 1,
    transportCapacity: 1, partIStartsAt: DOORS_AT, partIEndsAt: "2026-12-18T13:30:00.000Z", claimCutoffAt: DOORS_AT } as never });
  await assert.rejects(seedProductionEditions(req, { apply: false, saleStartsAt }), /another commerce event already holds/);
});
