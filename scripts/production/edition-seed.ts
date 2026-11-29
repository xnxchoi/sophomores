// The three launch editions for the live shop (owner, 29 Nov: "add the 3"). Payload Local API with the owning req only,
// idempotent, and it never replaces or rewrites anything: an edition it already made is left exactly as staff last
// edited it, and a record it did not make that holds one of its IDs, titles or option values stops the run.
// The CLI is scripts/seed-production-editions.ts; tests/commerce/editions/production-seed.db.test.ts proves it.
import { readFileSync } from "node:fs";
import type { CollectionSlug, PayloadRequest, Where } from "payload";
import { loadCommerceEditionOffer } from "../../src/lib/commerce/editions";
import { inCommerceTransaction, lockCommerce, relationshipID } from "../../src/lib/commerce/_shared/transaction";
import { serverChosenIDContext } from "../../src/payload/server-chosen-ids";

// Fixed server-chosen IDs (not the preview fixture's 9db9f279-… or ed98b970-… ranges), so a rerun finds its own records.
const seedID = (suffix: string) => `c3a51e07-5d2b-4f6e-9a41-7e0b2d6f${suffix}`;
export const productionEditionIDs = {
  editionType: seedID("0001"),
  placeholderImage: seedID("0002"),
  launchEvent: seedID("0003"),
} as const;

/** Doors, Friday 18 December 2026 20:30 KST (consolidation.md, launch schedule): the default end of the sale window. */
export const DOORS_AT = "2026-12-18T11:30:00.000Z";
export const PLACEHOLDER_FILENAME = "edition-cover-placeholder-v1.png";

// The launch event the bundle editions' free ticket admits to; the shop never lists it. Owner, 20 Nov: "Door check-in
// begins at 20:30", "Part I : 2030-2230", "Event date is december 18th"; 29 Nov: "50 people max", "event can stay".
// Transport covers every admission. Approved for publication so checkout admits the bundles (sales open on 29 Nov).
// No record gives the guest claim cutoff, so it is doors; the Unlock ticket target (a lock address, immutable once
// set) is left for staff. Both are owner items.
export const launchEvent = {
  id: productionEditionIDs.launchEvent, name: "Sophomores Edition I", capacity: 50, transportCapacity: 50,
  partIStartsAt: DOORS_AT, partIEndsAt: "2026-12-18T13:30:00.000Z", claimCutoffAt: DOORS_AT, publicationApproved: true,
} as const;

// Prices and entitlements are edition rule v1 (src/lib/commerce/edition-rules.ts); the seed checks the published offer
// against it after writing. Descriptions are drafts for the owner to edit in the CMS: the shop already says what each
// edition includes, so they describe the edition without listing its contents again. Initial stock (owner, 29 Nov:
// Book only "actually 20"; each bundle 50, with the launch event's capacity of 50 capping the two bundles together)
// is set only when this seed creates the SKU; afterwards stock is staff's, through the CMS stock adjustment.
export const productionEditions = [
  { kind: "book-only", title: "Book only", priceKRW: 35_000, bundle: false, stock: 20, suffix: "01",
    description: "The Sophomores book on its own." },
  { kind: "personal", title: "édition personnelle", priceKRW: 82_000, bundle: true, stock: 50, suffix: "02",
    description: "The Sophomores book, with membership and a ticket to the launch on 18 December." },
  { kind: "premium", title: "Premium", priceKRW: 329_000, bundle: true, stock: 50, suffix: "03",
    description: "The premium edition of the Sophomores book, with membership and a ticket to the launch on 18 December." },
].map((edition) => ({ ...edition, productID: seedID(`10${edition.suffix}`),
  optionID: seedID(`20${edition.suffix}`), variantID: seedID(`30${edition.suffix}`) }));

export type EditionSeedOptions = {
  apply: boolean;
  /** An existing media document to show for every edition; otherwise the labelled placeholder cover is uploaded. */
  image?: string;
  saleStartsAt: string;
  saleEndsAt?: string;
};

type Action = "create" | "exists" | "reuse";
export type EditionSeedReport = {
  applied: boolean;
  image: { id: string; action: Action; placeholder: boolean };
  editionType: { id: string; action: Action };
  event: { id: string; action: Action; record: typeof launchEvent; others: { id: string; name: string }[] };
  editions: {
    kind: string; productID: string; optionID: string; variantID: string;
    product: Action; option: Action; variant: Action;
    record: { product: Record<string, unknown>; option: Record<string, unknown>; variant: Record<string, unknown> };
    offer?: { title: string; priceKRW: number; maximumQuantity: number; membershipSignet: boolean; freeLaunchTicket: boolean } | null;
  }[];
  ownerItems: string[];
};

function refuse(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`Refusing to seed: ${message}`);
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Plans from a read-only preflight; writes only when `apply` is set and the plan has no conflict. */
export async function seedProductionEditions(req: PayloadRequest, options: EditionSeedOptions): Promise<EditionSeedReport> {
  const saleEndsAt = options.saleEndsAt ?? DOORS_AT;
  refuse(!Number.isNaN(Date.parse(options.saleStartsAt)) && !Number.isNaN(Date.parse(saleEndsAt))
    && Date.parse(options.saleStartsAt) < Date.parse(saleEndsAt), "the sale window must start before it ends.");
  refuse(options.image === undefined || uuid.test(options.image), "--image must be a media document ID.");
  const local = { req, overrideAccess: true, depth: 0 } as const;
  const find = (collection: string, where: Where, draft = false) => req.payload.find({ ...local,
    collection: collection as CollectionSlug, where, limit: 2, pagination: false, ...(draft ? { draft: true } : {}) });
  const byID = (id: string): Where => ({ id: { equals: id } });

  const plan = async (): Promise<EditionSeedReport> => {
    let image: EditionSeedReport["image"];
    if (options.image) {
      refuse((await find("media", byID(options.image))).docs.length === 1, "the --image media document does not exist.");
      image = { id: options.image, action: "reuse", placeholder: false };
    } else {
      const found = await find("media", { or: [byID(productionEditionIDs.placeholderImage), { filename: { equals: PLACEHOLDER_FILENAME } }] });
      refuse(found.docs.length === 0 || (found.docs.length === 1 && found.docs[0]?.id === productionEditionIDs.placeholderImage),
        `another media document holds ${PLACEHOLDER_FILENAME}.`);
      image = { id: productionEditionIDs.placeholderImage, action: found.docs.length ? "exists" : "create", placeholder: true };
    }

    // Ours by ID, left as staff last edited it; another event under its name stops the run.
    const events = await req.payload.find({ ...local, collection: "commerce-events" as CollectionSlug, limit: 50, pagination: false });
    const named = events.docs.filter((doc) => doc.id === launchEvent.id || Reflect.get(doc, "name") === launchEvent.name);
    refuse(named.length === 0 || (named.length === 1 && named[0]?.id === launchEvent.id),
      `another commerce event already holds "${launchEvent.name}" or its ID.`);
    const event: EditionSeedReport["event"] = { id: launchEvent.id, action: named.length ? "exists" : "create", record: launchEvent,
      others: events.docs.filter((doc) => doc.id !== launchEvent.id)
        .map((doc) => ({ id: String(doc.id), name: String(Reflect.get(doc, "name") ?? "") })) };

    // One shared "edition" type: the shop reads variantTypes by that name (editions.ts). Reuse a sole existing one.
    const types = await find("variantTypes", { or: [byID(productionEditionIDs.editionType), { name: { equals: "edition" } }] });
    refuse(types.docs.length <= 1, "more than one edition variant type exists.");
    const typeID = types.docs[0] ? String(types.docs[0].id) : productionEditionIDs.editionType;
    const editionType = { id: typeID,
      action: (!types.docs.length ? "create" : typeID === productionEditionIDs.editionType ? "exists" : "reuse") as Action };

    const editions: EditionSeedReport["editions"] = [];
    for (const edition of productionEditions) {
      const products = await find("products", { or: [byID(edition.productID), { title: { equals: edition.title } }] }, true);
      const product = products.docs[0];
      const ours = products.docs.length === 1 && product?.id === edition.productID;
      refuse(products.docs.length === 0 || ours, `another product already holds "${edition.title}" or its ID.`);
      // Ours is left exactly as staff last edited it (title, copy, image, window); only its identity must still hold.
      if (ours) refuse(Reflect.get(product, "commerceModel") === "native-edition-v2",
        `the product with ${edition.title}'s ID is not a native edition.`);
      const optionRows = await find("variantOptions", { or: [byID(edition.optionID),
        { and: [{ variantType: { equals: typeID } }, { value: { equals: edition.kind } }] }] });
      const option = optionRows.docs[0];
      refuse(optionRows.docs.length === 0 || (optionRows.docs.length === 1 && option?.id === edition.optionID
        && relationshipID(Reflect.get(option, "variantType")) === typeID),
      `another edition option already holds "${edition.kind}" or its ID.`);
      const variantRows = await find("variants", { or: [byID(edition.variantID), { product: { equals: edition.productID } }] }, true);
      const variant = variantRows.docs[0];
      refuse(variantRows.docs.length === 0 || (variantRows.docs.length === 1 && variant?.id === edition.variantID
        && relationshipID(Reflect.get(variant, "product")) === edition.productID),
      `another variant already belongs to "${edition.title}" or holds its ID.`);
      editions.push({ kind: edition.kind, productID: edition.productID, optionID: edition.optionID, variantID: edition.variantID,
        product: ours ? "exists" : "create", option: option ? "exists" : "create", variant: variant ? "exists" : "create",
        record: {
          product: { id: edition.productID, title: edition.title, description: edition.description, _status: "published",
            publicationApproved: true, commerceModel: "native-edition-v2", images: [{ image: image.id }], variantTypes: [typeID],
            saleStartsAt: options.saleStartsAt, saleEndsAt, ...(edition.bundle ? { event: launchEvent.id } : {}) },
          option: { id: edition.optionID, label: edition.title, value: edition.kind, variantType: typeID },
          variant: { id: edition.variantID, product: edition.productID, options: [edition.optionID], _status: "published",
            publicationApproved: true, priceInKRWEnabled: true, priceInKRW: edition.priceKRW, inventory: edition.stock },
        } });
    }

    const ownerItems = [
      "Edition descriptions are drafts: edit each product's Description in the CMS.",
      "Initial stock: Book only 20, édition personnelle 50, Premium 50; the launch event's capacity of 50 caps the "
        + "two bundles together. Adjust it in the CMS.",
      ...(image.placeholder ? ["Every edition shows the grey labelled placeholder cover: replace the image in the CMS."] : []),
      "Launch event Sophomores Edition I: the guest claim cutoff is doors (20:30; no record) and its Unlock ticket "
        + "target is unset: set both in the CMS.",
      "Per-person maximum is unset on every edition (no limit beyond one per order): set it in the CMS if wanted.",
      "The sale window ends at doors, 18 Dec 2026 20:30 KST: change Sale starts/ends in the CMS if that's wrong.",
    ];
    return { applied: false, image, editionType, event, editions, ownerItems };
  };

  if (!options.apply) return plan();
  const create = (collection: string, id: string, data: Record<string, unknown>) => req.payload.create({
    ...local, collection: collection as CollectionSlug, data: data as never, context: serverChosenIDContext(id),
    ...(["products", "variants"].includes(collection) ? { draft: false } : {}) });
  // Payload's variant hook reads the product and options outside this transaction, so they commit first.
  const report = await inCommerceTransaction(req, async () => {
    await lockCommerce(req, ["production-edition-seed"]);
    const planned = await plan();
    if (planned.image.action === "create") {
      const data = readFileSync(new URL("../../public/assets/three/book/cover-placeholder.png", import.meta.url));
      await req.payload.create({ ...local, collection: "media" as CollectionSlug, context: serverChosenIDContext(planned.image.id),
        data: { id: planned.image.id, alt: "Placeholder cover" } as never,
        file: { name: PLACEHOLDER_FILENAME, mimetype: "image/png", size: data.length, data } });
    }
    if (planned.event.action === "create") await create("commerce-events", launchEvent.id, { ...launchEvent });
    if (planned.editionType.action === "create") {
      await create("variantTypes", planned.editionType.id, { id: planned.editionType.id, name: "edition", label: "Edition" });
    }
    for (const edition of planned.editions) {
      if (edition.product === "create") await create("products", edition.productID, edition.record.product);
      if (edition.option === "create") await create("variantOptions", edition.optionID, edition.record.option);
    }
    return planned;
  });
  await inCommerceTransaction(req, async () => {
    await lockCommerce(req, ["production-edition-seed"]);
    for (const edition of report.editions) {
      if (edition.variant !== "create") continue;
      // Re-read under the lock: a concurrent run may have made it since the plan.
      const rows = await find("variants", { or: [byID(edition.variantID), { product: { equals: edition.productID } }] }, true);
      refuse(rows.docs.length === 0, `a variant for ${edition.kind} appeared during the run.`);
      await create("variants", edition.variantID, edition.record.variant);
    }
  });
  // What the shop now reads: the published offer for each edition, checked against rule v1 for anything made this run.
  for (const edition of report.editions) {
    const offer = await loadCommerceEditionOffer(req.payload, edition.productID, req);
    const expected = productionEditions.find((candidate) => candidate.kind === edition.kind)!;
    edition.offer = offer && { title: offer.title, priceKRW: offer.priceKRW, maximumQuantity: offer.maximumQuantity,
      membershipSignet: offer.editionEntitlements.membershipSignet, freeLaunchTicket: offer.editionEntitlements.freeLaunchTicket };
    if (edition.product === "create" || edition.variant === "create") {
      refuse(offer?.editionKind === edition.kind && offer.priceKRW === expected.priceKRW && offer.maximumQuantity === 1
        && offer.editionEntitlements.membershipSignet === expected.bundle && offer.purchaseReady === false,
      `the published ${edition.kind} offer does not match edition rule v1.`);
    }
  }
  return { ...report, applied: true };
}
