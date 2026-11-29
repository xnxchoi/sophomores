// The launch editions for the live shop (owner, 29 Nov: "add the 3"; 30 Nov: édition privée and the ₩399,000 top
// edition join, so five in all: Book only and the four Edition I bundles). Payload Local API with the owning req only,
// idempotent, and it never replaces or rewrites anything. Every record it would reuse is checked before the first write:
// a record it did not make that holds one of its IDs, titles, option values or the event name, or a fixed-ID record
// whose identity (type name, option value and type, SKU product and option, product model and type) no longer holds,
// stops the run. Staff edits to its own records (copy, image, window, price, stock) are kept and reported as drift.
// A run that stopped between its two commits leaves a partial edition; a rerun creates only what is missing.
// The CLI is scripts/seed-production-editions.ts; tests/commerce/editions/production-seed.db.test.ts proves it.
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import type { CollectionSlug, PayloadRequest, Where } from "payload";
import { loadCommerceEditionOffer } from "../../src/lib/commerce/editions";
import { editionPerks, resolveEditionRule, type EditionEntitlements } from "../../src/lib/commerce/edition-rules";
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
// Transport covers every admission. The guest claim cutoff has no record: it is an explicit input, and the event is
// approved for publication (a reservation prerequisite, reservations.ts:200) only when that input is given. Without it
// the cutoff placeholder is doors and the event stays unapproved. Its Unlock ticket target is Auth's (29 Nov,
// msg_273a22b8432a): the shared Edition I event lock on Polygon, members first, with no guest lock or guest product
// until a real authorized Guest exists. The target is immutable once set (commerce-events hook), so an event of ours
// without one gets exactly these two fields, one that has this target is left alone, and any other target stops the run.
export const editionIEventTarget = {
  checkInAuthority: "unlock-events",
  unlockTicketConfiguration: { version: 1, mode: "shared", chainID: 137, eventLock: "0xef6414927acb08f4d5a35cc9e5de07b9f3255060" },
} as const;
export function launchEvent(claimCutoffAt?: string) {
  return { id: productionEditionIDs.launchEvent, name: "Sophomores Edition I", capacity: 50, transportCapacity: 50,
    partIStartsAt: DOORS_AT, partIEndsAt: "2026-12-18T13:30:00.000Z",
    claimCutoffAt: claimCutoffAt ?? DOORS_AT, publicationApproved: claimCutoffAt !== undefined, ...editionIEventTarget };
}

// Prices and entitlements are the current edition rule (v2, src/lib/commerce/edition-rules.ts); every published offer
// is checked against it after a run. Descriptions are drafts for the owner to edit in the CMS: the shop already says
// what each edition includes, so they describe the edition without listing its contents again, except where staff
// act after the sale (sur mesure's card). Initial stock (owner, 29 Nov: Book only "actually 20"; each bundle 50; 30 Nov:
// privée 10, "not intended to sell too much"; sur mesure 10, an assumption to confirm) is set only when this seed
// creates the SKU; afterwards stock is staff's, through the CMS stock adjustment. The launch event's capacity of 50 caps
// all four bundles together: privée's and sur mesure's 10 come out of the same 50 places.
export const productionEditions = [
  { kind: "book-only", title: "Book only", priceKRW: 35_000, stock: 20, suffix: "01",
    description: "The Sophomores book on its own." },
  { kind: "personal", title: "édition personnelle", priceKRW: 82_000, stock: 50, suffix: "02",
    description: "The Sophomores book, with membership and a ticket to the launch on 18 December." },
  { kind: "premium", title: "Premium", priceKRW: 329_000, stock: 50, suffix: "03",
    description: "The premium edition of the Sophomores book, with membership and a ticket to the launch on 18 December." },
  { kind: "privee", title: "édition privée", priceKRW: 189_000, stock: 10, suffix: "04",
    description: "The Sophomores book with a private blend from LOSTINSEOUL, made only for this edition. Ten copies." },
  // Placeholder name (owner, 30 Nov: rename it in the CMS). How the customisation is collected is not decided, so the
  // shop asks for nothing: staff take it up after the purchase, and the description says so.
  { kind: "sur-mesure", title: "édition sur mesure", priceKRW: 399_000, stock: 10, suffix: "05",
    description: "The Premium edition with a card customised for you. Our staff arrange the customisation after you buy." },
].map((edition) => {
  const rule = resolveEditionRule(edition.kind, edition.priceKRW);
  if (!rule) throw new Error(`The ${edition.kind} seed edition does not match the current edition rule.`);
  return { ...edition, bundle: rule.editionEntitlements.freeLaunchTicket, entitlements: rule.editionEntitlements,
    productID: seedID(`10${edition.suffix}`), optionID: seedID(`20${edition.suffix}`), variantID: seedID(`30${edition.suffix}`) };
});

export type EditionSeedOptions = {
  apply: boolean;
  /** An existing media document to show for every edition; otherwise the labelled placeholder cover is uploaded. */
  image?: string;
  saleStartsAt: string;
  saleEndsAt?: string;
  /** The owner-approved guest claim cutoff. Only with it is the launch event approved for publication. */
  claimCutoffAt?: string;
};

type Action = "create" | "exists" | "reuse" | "configure";
type Offer = { title: string; priceKRW: number; maximumQuantity: number; editionRuleVersion: number } & EditionEntitlements;
export type EditionSeedReport = {
  /** "planned" for a dry run; "complete" when every edition's published offer matches the current rule; else "attention". */
  status: "planned" | "complete" | "attention";
  applied: boolean;
  image: { id: string; action: Action; placeholder: boolean };
  editionType: { id: string; action: Action };
  event: { id: string; action: Action; desired: ReturnType<typeof launchEvent>; drift: string[] };
  editions: {
    kind: string; productID: string; optionID: string; variantID: string;
    /** new: nothing exists yet; complete: product, option and SKU all exist; partial: an earlier run stopped between its commits. */
    state: "new" | "partial" | "complete";
    product: Action; option: Action; variant: Action;
    /** What this seed writes when it creates the record. An existing record is never rewritten. */
    desired: { product: Record<string, unknown>; option: Record<string, unknown>; variant: Record<string, unknown> };
    /** Fields of an existing record that differ from `desired` (staff edits, kept as they are). */
    drift: string[];
    offer?: Offer | null;
    problem?: string;
  }[];
  ownerItems: string[];
};

function refuse(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`Refusing to seed: ${message}`);
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const instant = (value: string | undefined) => value === undefined || !Number.isNaN(Date.parse(value));
const relationOrNull = (value: unknown) => { try { return value == null ? null : relationshipID(value); } catch { return null; } };
/** A comparable form of a stored depth-0 field (relationships are already IDs): array rows without their own row ID, dates as ISO instants. */
function comparable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(comparable);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).filter(([key]) => key !== "id").map(([key, inner]) => [key, comparable(inner)]));
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value) && !Number.isNaN(Date.parse(value))) return new Date(value).toISOString();
  return value ?? null;
}
const driftOf = (stored: object, desired: Record<string, unknown>) => Object.keys(desired)
  .filter((key) => key !== "id" && !isDeepStrictEqual(comparable(Reflect.get(stored, key)), comparable(desired[key])));

/** Plans from a read-only preflight; writes only when `apply` is set and the plan has no conflict. */
export async function seedProductionEditions(req: PayloadRequest, options: EditionSeedOptions): Promise<EditionSeedReport> {
  const saleEndsAt = options.saleEndsAt ?? DOORS_AT;
  refuse(instant(options.saleStartsAt) && instant(saleEndsAt) && Date.parse(options.saleStartsAt) < Date.parse(saleEndsAt),
    "the sale window must start before it ends.");
  refuse(instant(options.claimCutoffAt), "--claim-cutoff must be an instant.");
  refuse(options.image === undefined || uuid.test(options.image), "--image must be a media document ID.");
  const event = launchEvent(options.claimCutoffAt && new Date(options.claimCutoffAt).toISOString());
  const local = { req, overrideAccess: true, depth: 0 } as const;
  // Constrained ID/title/value lookups, counted across the whole collection (totalDocs), never a truncated list.
  const find = (collection: string, where: Where, draft = false) => req.payload.find({ ...local,
    collection: collection as CollectionSlug, where, limit: 2, ...(draft ? { draft: true } : {}) });
  const byID = (id: string): Where => ({ id: { equals: id } });

  const plan = async (): Promise<EditionSeedReport> => {
    let image: EditionSeedReport["image"];
    if (options.image) {
      refuse((await find("media", byID(options.image))).totalDocs === 1, "the --image media document does not exist.");
      image = { id: options.image, action: "reuse", placeholder: false };
    } else {
      const found = await find("media", { or: [byID(productionEditionIDs.placeholderImage), { filename: { equals: PLACEHOLDER_FILENAME } }] });
      refuse(found.totalDocs === 0 || (found.totalDocs === 1 && found.docs[0]?.id === productionEditionIDs.placeholderImage),
        `another media document holds ${PLACEHOLDER_FILENAME}.`);
      image = { id: productionEditionIDs.placeholderImage, action: found.totalDocs ? "exists" : "create", placeholder: true };
    }

    // Ours by ID (kept as staff last edited it; differences are drift); another event under its name stops the run.
    const events = await find("commerce-events", { or: [byID(event.id), { name: { equals: event.name } }] });
    const storedEvent = events.docs[0];
    refuse(events.totalDocs === 0 || (events.totalDocs === 1 && storedEvent?.id === event.id),
      `another commerce event already holds "${event.name}" or its ID.`);
    let eventAction: Action = storedEvent ? "exists" : "create";
    if (storedEvent) {
      const authority = Reflect.get(storedEvent, "checkInAuthority"), target = Reflect.get(storedEvent, "unlockTicketConfiguration");
      if (authority == null && target == null) eventAction = "configure";
      else refuse(authority === editionIEventTarget.checkInAuthority
        && isDeepStrictEqual(comparable(target), comparable(editionIEventTarget.unlockTicketConfiguration)),
      `${event.name} already has a different Unlock ticket target; it is immutable, so the seed will not touch it.`);
    }
    const eventReport: EditionSeedReport["event"] = { id: event.id, action: eventAction, desired: event,
      drift: storedEvent ? driftOf(storedEvent, event).filter((key) => eventAction !== "configure" || !(key in editionIEventTarget)) : [] };

    // One shared "edition" type: the shop reads variantTypes by that name (editions.ts). Reuse a sole existing one,
    // and a type holding the fixed ID must still be that edition type.
    const types = await find("variantTypes", { or: [byID(productionEditionIDs.editionType), { name: { equals: "edition" } }] });
    refuse(types.totalDocs <= 1 && types.docs.every((doc) => Reflect.get(doc, "name") === "edition"),
      "the edition variant type is ambiguous, or its fixed ID holds another type.");
    const typeID = types.docs[0] ? String(types.docs[0].id) : productionEditionIDs.editionType;
    const editionType = { id: typeID,
      action: (!types.totalDocs ? "create" : typeID === productionEditionIDs.editionType ? "exists" : "reuse") as Action };

    const editions: EditionSeedReport["editions"] = [];
    for (const edition of productionEditions) {
      const desired = {
        product: { id: edition.productID, title: edition.title, description: edition.description, _status: "published",
          publicationApproved: true, commerceModel: "native-edition-v2", images: [{ image: image.id }], variantTypes: [typeID],
          saleStartsAt: options.saleStartsAt, saleEndsAt, ...(edition.bundle ? { event: event.id } : {}) },
        option: { id: edition.optionID, label: edition.title, value: edition.kind, variantType: typeID },
        variant: { id: edition.variantID, product: edition.productID, options: [edition.optionID], _status: "published",
          publicationApproved: true, priceInKRWEnabled: true, priceInKRW: edition.priceKRW, inventory: edition.stock },
      };
      const products = await find("products", { or: [byID(edition.productID), { title: { equals: edition.title } }] }, true);
      const product = products.docs[0];
      refuse(products.totalDocs === 0 || (products.totalDocs === 1 && product?.id === edition.productID),
        `another product already holds "${edition.title}" or its ID.`);
      if (product) refuse(Reflect.get(product, "commerceModel") === "native-edition-v2"
        && isDeepStrictEqual(comparable(Reflect.get(product, "variantTypes")), [typeID]),
      `the product with ${edition.title}'s ID is no longer a native edition of the edition type.`);
      const optionRows = await find("variantOptions", { or: [byID(edition.optionID),
        { and: [{ variantType: { equals: typeID } }, { value: { equals: edition.kind } }] }] });
      const option = optionRows.docs[0];
      refuse(optionRows.totalDocs === 0 || (optionRows.totalDocs === 1 && option?.id === edition.optionID
        && Reflect.get(option, "value") === edition.kind && relationOrNull(Reflect.get(option, "variantType")) === typeID),
      `another edition option holds "${edition.kind}" or its ID, or its fixed ID no longer names that edition.`);
      const variants = await find("variants", { or: [byID(edition.variantID), { product: { equals: edition.productID } }] }, true);
      const variant = variants.docs[0];
      refuse(variants.totalDocs === 0 || (variants.totalDocs === 1 && variant?.id === edition.variantID
        && relationOrNull(Reflect.get(variant, "product")) === edition.productID
        && isDeepStrictEqual(comparable(Reflect.get(variant, "options")), [edition.optionID])),
      `another SKU belongs to "${edition.title}" or holds its ID, or its fixed ID no longer binds this edition's option.`);
      // A SKU needs its product and option, so one without them is never this seed's own partial state.
      refuse(!variant || (product && option), `the ${edition.kind} SKU exists without its product or option.`);
      const present = [product, option, variant].filter(Boolean).length;
      editions.push({ kind: edition.kind, productID: edition.productID, optionID: edition.optionID, variantID: edition.variantID,
        state: present === 0 ? "new" : present === 3 ? "complete" : "partial",
        product: product ? "exists" : "create", option: option ? "exists" : "create", variant: variant ? "exists" : "create",
        desired, drift: [
          ...(product ? driftOf(product, desired.product).map((key) => `product.${key}`) : []),
          ...(option ? driftOf(option, desired.option).map((key) => `option.${key}`) : []),
          ...(variant ? driftOf(variant, desired.variant).map((key) => `variant.${key}`) : []),
        ] });
    }

    const ownerItems = [
      "Edition descriptions are drafts: edit each product's Description in the CMS.",
      "Initial stock: Book only 20, édition personnelle 50, Premium 50, édition privée 10, édition sur mesure 10 "
        + "(10 is an assumption: confirm it); the launch event's capacity of 50 caps the four bundles together. Adjust it in the CMS.",
      "édition sur mesure is a placeholder name: rename it in the CMS. Its card customisation is taken up by staff after "
        + "the purchase; the shop collects nothing for it.",
      "édition privée's private blend from LOSTINSEOUL: describe the blend in its Description in the CMS.",
      ...(image.placeholder ? ["Every edition shows the grey labelled placeholder cover: replace the image in the CMS."] : []),
      // An existing event keeps its own approval; the seed only approves an event it creates.
      ...((storedEvent ? Reflect.get(storedEvent, "publicationApproved") === true : event.publicationApproved) ? []
        : ["Launch event Sophomores Edition I is not approved for publication, so the bundle "
        + "editions can't be reserved: rerun with --claim-cutoff=<owner-approved instant>, or set the cutoff and approve it in the CMS."]),
      "Per-person maximum is unset on every edition (no limit beyond one per order): set it in the CMS if wanted.",
      "The sale window ends at doors, 18 Dec 2026 20:30 KST: change Sale starts/ends in the CMS if that's wrong.",
    ];
    return { status: "planned", applied: false, image, editionType, event: eventReport, editions, ownerItems };
  };

  if (!options.apply) return plan();
  const create = (collection: string, id: string, data: Record<string, unknown>) => req.payload.create({
    ...local, collection: collection as CollectionSlug, data: data as never, context: serverChosenIDContext(id),
    ...(["products", "variants"].includes(collection) ? { draft: false } : {}) });
  // Payload's variant hook reads the product and options outside this transaction, so they commit first. If the run
  // stops after this commit, those editions are "partial" and a rerun creates only their SKUs.
  const report = await inCommerceTransaction(req, async () => {
    await lockCommerce(req, ["production-edition-seed"]);
    const planned = await plan();
    if (planned.image.action === "create") {
      const data = readFileSync(new URL("../../public/assets/three/book/cover-placeholder.png", import.meta.url));
      await req.payload.create({ ...local, collection: "media" as CollectionSlug, context: serverChosenIDContext(planned.image.id),
        data: { id: planned.image.id, alt: "Placeholder cover" } as never,
        file: { name: PLACEHOLDER_FILENAME, mimetype: "image/png", size: data.length, data } });
    }
    if (planned.event.action === "create") await create("commerce-events", event.id, { ...event });
    // Only the two target fields, on our own event that has none; nothing else of it is rewritten.
    if (planned.event.action === "configure") await req.payload.update({ ...local, collection: "commerce-events" as CollectionSlug,
      id: event.id, data: { ...editionIEventTarget } as never });
    if (planned.editionType.action === "create") {
      await create("variantTypes", planned.editionType.id, { id: planned.editionType.id, name: "edition", label: "Edition" });
    }
    for (const edition of planned.editions) {
      if (edition.product === "create") await create("products", edition.productID, edition.desired.product);
      if (edition.option === "create") await create("variantOptions", edition.optionID, edition.desired.option);
    }
    return planned;
  });
  await inCommerceTransaction(req, async () => {
    await lockCommerce(req, ["production-edition-seed"]);
    for (const edition of report.editions) {
      if (edition.variant !== "create") continue;
      // Re-read under the lock: a concurrent run may have made it since the plan.
      const rows = await find("variants", { or: [byID(edition.variantID), { product: { equals: edition.productID } }] }, true);
      refuse(rows.totalDocs === 0, `a SKU for ${edition.kind} appeared during the run; rerun to reconcile.`);
      await create("variants", edition.variantID, edition.desired.variant);
    }
  });
  // What the shop now reads, for every edition (new or existing): its published offer against the current rule, every perk.
  for (const edition of report.editions) {
    const offer = await loadCommerceEditionOffer(req.payload, edition.productID, req);
    const expected = productionEditions.find((candidate) => candidate.kind === edition.kind)!;
    const perks = offer && editionPerks(offer.editionEntitlements);
    edition.offer = offer && perks && { title: offer.title, priceKRW: offer.priceKRW, maximumQuantity: offer.maximumQuantity,
      editionRuleVersion: offer.editionRuleVersion, ...perks };
    if (!offer || !perks) edition.problem = "no published offer: the shop can't show or sell it (see drift)";
    else if (offer.editionKind !== edition.kind || offer.priceKRW !== expected.priceKRW || offer.maximumQuantity !== 1
      || !isDeepStrictEqual(perks, editionPerks(expected.entitlements)) || offer.purchaseReady !== false) {
      edition.problem = "the published offer does not match the current edition rule";
    }
  }
  return { ...report, applied: true, status: report.editions.some((edition) => edition.problem) ? "attention" : "complete" };
}
