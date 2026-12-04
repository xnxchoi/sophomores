import assert from "node:assert/strict";
import test from "node:test";
import { createLocalReq, type CollectionSlug } from "payload";
import { PLACEHOLDER_FILENAME, DOORS_AT, productionEditionIDs, productionEditions, seedProductionEditions }
  from "../../../scripts/production/edition-seed";
import { loadCommerceEditionOffer } from "@/lib/commerce/editions";
import { resolveNativeCartLine } from "@/lib/commerce/native-cart-line";
import { isolateTransport, openProofDatabase } from "../core/payment-postgres-fixture";
import { serverChosenIDContext } from "@/payload/server-chosen-ids";
import { proofTargets } from "../../support/proof-ports.mjs";

const target = proofTargets.productionEditionSeed;
const saleStartsAt = "2026-12-01T01:00:00.000Z";
const claimCutoffAt = "2026-12-18T09:00:00.000Z";

test("the live shop's five editions seed once through Payload, and a rerun or a stranger's record changes nothing", {
  skip: process.env.PRODUCTION_EDITION_SEED_DATABASE_TESTS !== "1", timeout: 60_000,
}, async (t) => {
  isolateTransport(t, target.port);
  const db = await openProofDatabase(true, new Set(), target);
  t.after(db.close);
  const req = await createLocalReq({}, db.payload);
  const local = { req, overrideAccess: true, depth: 0 } as const;
  const count = async (collection: string) => (await db.payload.count({ ...local, collection: collection as CollectionSlug })).totalDocs;
  const counts = async () => Promise.all(["products", "variants", "variantOptions", "variantTypes", "media", "commerce-events"].map(count));

  // An event of ours with another Unlock target stops the run; one with none (an earlier seed run) is configured.
  const event = (data: Record<string, unknown>) => db.payload.create({ ...local, collection: "commerce-events" as CollectionSlug,
    context: serverChosenIDContext(productionEditionIDs.launchEvent), data: { id: productionEditionIDs.launchEvent,
      name: "Sophomores Edition I", capacity: 50, transportCapacity: 50, partIStartsAt: DOORS_AT, partIEndsAt: "2026-12-18T13:30:00.000Z",
      claimCutoffAt: DOORS_AT, ...data } as never });
  await event({ checkInAuthority: "unlock-events",
    unlockTicketConfiguration: { version: 1, mode: "shared", chainID: 137, eventLock: `0x${"1".repeat(40)}` } });
  await assert.rejects(seedProductionEditions(req, { apply: false, saleStartsAt }), /different Unlock ticket target/);
  await db.payload.delete({ ...local, collection: "commerce-events" as CollectionSlug, id: productionEditionIDs.launchEvent });
  await event({});

  // Dry run: the full plan, nothing written.
  const dry = await seedProductionEditions(req, { apply: false, saleStartsAt });
  assert.deepEqual([dry.applied, dry.status], [false, "planned"]);
  assert.deepEqual(dry.editions.map(({ state }) => state), ["new", "new", "new"]);
  // Without an owner-approved claim cutoff the event would stay unapproved for publication.
  assert.deepEqual([dry.event.desired.publicationApproved, dry.event.desired.claimCutoffAt], [false, DOORS_AT]);
  assert.deepEqual(dry.editions.map(({ product, option, variant }) => [product, option, variant]), Array(5).fill(["create", "create", "create"]));
  assert.deepEqual([dry.image.action, dry.image.placeholder, dry.editionType.action, dry.event.action], ["create", true, "create", "configure"]);
  assert.equal(dry.editions[0]?.desired.product.saleEndsAt, DOORS_AT);
  assert.equal(dry.editions.some(({ desired }) => String(desired.product.description).includes("PREVIEW")), false);
  assert.deepEqual(dry.editions.map(({ desired }) => desired.product.event ?? null), [null, ...Array(4).fill(productionEditionIDs.launchEvent)]);
  assert.deepEqual(dry.editions.map(({ desired }) => desired.variant.inventory), [20, 50, 50, 10, 10]);
  assert.deepEqual(await counts(), [0, 0, 0, 0, 0, 1]);

  // Apply: the five published offers match the current edition rule (v2), share one placeholder cover, and carry the owner's stock.
  const applied = await seedProductionEditions(req, { apply: true, saleStartsAt, claimCutoffAt });
  assert.deepEqual([applied.applied, applied.status], [true, "complete"]);
  assert.deepEqual(applied.editions.map((edition) => edition.offer), productionEditions.map((edition) => ({
    title: edition.title, priceKRW: edition.priceKRW, maximumQuantity: 1,
    editionRuleVersion: 3, ...edition.entitlements })));
  const media = await db.payload.findByID({ ...local, collection: "media", id: productionEditionIDs.placeholderImage });
  assert.equal(media.filename, PLACEHOLDER_FILENAME);
  // Configuring an existing event sets only its Unlock target: its cutoff and (un)approval stay as they were.
  const stored = await db.payload.findByID({ ...local, collection: "commerce-events" as CollectionSlug, id: productionEditionIDs.launchEvent });
  assert.deepEqual(["name", "capacity", "transportCapacity", "partIStartsAt", "partIEndsAt", "claimCutoffAt", "publicationApproved",
    "reservedQuantity", "committedQuantity", "checkInAuthority", "unlockTicketConfiguration"].map((key) => Reflect.get(stored, key)),
  ["Sophomores Edition I", 50, 50, DOORS_AT, "2026-12-18T13:30:00.000Z", DOORS_AT, false, 0, 0, "unlock-events",
    { version: 1, mode: "shared", chainID: 137, eventLock: "0xef6414927acb08f4d5a35cc9e5de07b9f3255060" }]);
  for (const edition of productionEditions) {
    const product = await db.payload.findByID({ ...local, collection: "products", id: edition.productID });
    assert.deepEqual([product.saleStartsAt, product.saleEndsAt, product.event ?? null, product.maximumPerPerson ?? null],
      [saleStartsAt, DOORS_AT, edition.bundle ? productionEditionIDs.launchEvent : null, 1]);
    assert.deepEqual(product.images?.map(({ image }) => image), [productionEditionIDs.placeholderImage]);
    const variant = await db.payload.findByID({ ...local, collection: "variants", id: edition.variantID });
    assert.equal(variant.inventory, edition.stock);
  }
  // Inside the window every edition goes in the cart: Book only on its own allowance, the bundles on the launch event's.
  const during = Date.parse("2026-12-02T00:00:00Z");
  assert.deepEqual(await Promise.all(productionEditions.map((edition) => resolveNativeCartLine(req, edition.productID, null, during))),
    productionEditions.map((edition) => ({ productID: edition.productID, variantID: edition.variantID, priceKRW: edition.priceKRW,
      accountLimit: 1, availableQuantity: edition.bundle ? null : edition.stock,
      eventID: edition.bundle ? productionEditionIDs.launchEvent : null })));

  // Rerun: everything exists, nothing is rewritten; a staff edit to copy survives it.
  const offers = async () => Promise.all(productionEditions.map((edition) => loadCommerceEditionOffer(db.payload, edition.productID, req)));
  await db.payload.update({ ...local, collection: "products", id: productionEditions[0]!.productID, draft: false,
    data: { description: "Staff copy." } });
  const before = await offers();
  const rerun = await seedProductionEditions(req, { apply: true, saleStartsAt: "2026-12-05T00:00:00.000Z", claimCutoffAt });
  assert.deepEqual(rerun.editions.map(({ product, option, variant }) => [product, option, variant]), Array(3).fill(["exists", "exists", "exists"]));
  // Staff edits are kept and reported as drift, never treated as the seed's own values.
  assert.deepEqual([rerun.status, rerun.editions.map(({ state }) => state)], ["complete", ["complete", "complete", "complete"]]);
  assert.deepEqual(rerun.editions.map(({ drift }) => drift),
    [["product.description", "product.saleStartsAt"], ["product.saleStartsAt"], ["product.saleStartsAt"]]);
  // The event predates the cutoff input, so it keeps its own (doors, unapproved) and reports them as drift.
  assert.deepEqual(rerun.event.drift, ["claimCutoffAt", "publicationApproved"]);
  assert.equal(rerun.ownerItems.some((item) => item.includes("not approved for publication")), true);
  assert.deepEqual([rerun.image.action, rerun.editionType.action, rerun.event.action], ["exists", "exists", "exists"]);
  assert.deepEqual(await offers(), before, "a rerun never rewrites timestamps or facts");
  const edited = await db.payload.findByID({ ...local, collection: "products", id: productionEditions[0]!.productID });
  assert.deepEqual([edited.description, edited.saleStartsAt], ["Staff copy.", saleStartsAt]);

  // A run that stopped between its two commits (product and option, no SKU) is completed by a rerun, SKU only.
  const premium = productionEditions[2]!;
  await db.payload.delete({ ...local, collection: "variants", id: premium.variantID });
  const partial = await seedProductionEditions(req, { apply: false, saleStartsAt, claimCutoffAt });
  assert.deepEqual([partial.editions[2]?.state, partial.editions[2]?.product, partial.editions[2]?.variant], ["partial", "exists", "create"]);
  const reconciled = await seedProductionEditions(req, { apply: true, saleStartsAt, claimCutoffAt });
  assert.deepEqual([reconciled.status, (await db.payload.findByID({ ...local, collection: "variants", id: premium.variantID })).inventory],
    ["complete", premium.stock]);

  // A staff change that leaves an edition without a valid offer is reported, not "complete": exit 2 in the CLI.
  await db.payload.update({ ...local, collection: "variants", id: premium.variantID, data: { priceInKRW: 1 } });
  const attention = await seedProductionEditions(req, { apply: true, saleStartsAt, claimCutoffAt });
  assert.deepEqual([attention.status, attention.editions[2]?.offer, attention.editions[2]?.drift],
    ["attention", null, ["variant.priceInKRW"]]);
  assert.match(attention.editions[2]?.problem ?? "", /no published offer/);
  await db.payload.update({ ...local, collection: "variants", id: premium.variantID, data: { priceInKRW: premium.priceKRW } });

  // A fixed-ID record whose identity changed stops both modes before any write.
  await db.payload.update({ ...local, collection: "variantOptions", id: premium.optionID, data: { value: "premium-renamed" } });
  await assert.rejects(seedProductionEditions(req, { apply: true, saleStartsAt }), /no longer names that edition/);
  await db.payload.update({ ...local, collection: "variantOptions", id: premium.optionID, data: { value: premium.kind } });
  await db.payload.update({ ...local, collection: "variantTypes", id: productionEditionIDs.editionType, data: { name: "format" } });
  await assert.rejects(seedProductionEditions(req, { apply: false, saleStartsAt }), /fixed ID holds another type/);
  await db.payload.update({ ...local, collection: "variantTypes", id: productionEditionIDs.editionType, data: { name: "edition" } });

  // A record the seed did not make, holding one of its titles, stops both modes before any write.
  await db.payload.create({ ...local, collection: "products", draft: true,
    data: { title: "Premium", description: "Someone else's.", commerceModel: "legacy-v1" } as never });
  const settled = await counts();
  await assert.rejects(seedProductionEditions(req, { apply: false, saleStartsAt }), /another product already holds "Premium"/);
  await assert.rejects(seedProductionEditions(req, { apply: true, saleStartsAt }), /another product already holds "Premium"/);
  assert.deepEqual(await counts(), settled);
  await assert.rejects(seedProductionEditions(req, { apply: false, saleStartsAt: DOORS_AT }), /must start before it ends/);
  await db.payload.delete({ ...local, collection: "products", where: { and: [{ title: { equals: "Premium" } }, { commerceModel: { equals: "legacy-v1" } }] } });
  // Past any page boundary: 60 unrelated events come first, then a second "Sophomores Edition I".
  for (let index = 0; index < 60; index++) await db.payload.create({ ...local, collection: "commerce-events" as CollectionSlug,
    data: { name: `Other event ${index}`, capacity: 1, transportCapacity: 1, partIStartsAt: DOORS_AT,
      partIEndsAt: "2026-12-18T13:30:00.000Z", claimCutoffAt: DOORS_AT } as never });
  await db.payload.create({ ...local, collection: "commerce-events" as CollectionSlug, data: { name: "Sophomores Edition I", capacity: 1,
    transportCapacity: 1, partIStartsAt: DOORS_AT, partIEndsAt: "2026-12-18T13:30:00.000Z", claimCutoffAt: DOORS_AT } as never });
  await assert.rejects(seedProductionEditions(req, { apply: false, saleStartsAt }), /another commerce event already holds/);
});
