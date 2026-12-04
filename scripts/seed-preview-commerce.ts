import { readFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { pathToFileURL } from "node:url";
import type { PostgresAdapter } from "@payloadcms/db-postgres";
import type { SanitizedConfig } from "payload";
import { z } from "zod";
import { commerceDisclosure, type ApprovedPolicy, type PolicyKey } from "../src/lib/commerce/disclosures";
import { loadTossConfig } from "../src/lib/commerce/toss/config";
import { canSettleTestCard } from "../src/lib/commerce/payments/native-live";
import { isStaffEmail } from "../src/lib/auth/staff-email";
import { inClaimTransaction, lockCommerce } from "../src/lib/commerce/_shared/transaction";
import { REFUND_CUTOFF_DAYS, refundCutoff } from "../src/lib/commerce/refund-policy";
import { EDITION_I_EVENT_ID } from "../src/lib/commerce/keys/unlock/edition-i";

const previewOrigin = "https://preview.sophomores.co";
const editionPrefix = "c3a51e07-5d2b-4f6e-9a41-7e0b2d6f";
const productIDs = ["1001", "1002", "1003", "1004", "1005"].map((suffix) => `${editionPrefix}${suffix}`);
const bookOnly = { productID: `${editionPrefix}1001`, variantID: `${editionPrefix}3001`, maximumPerPerson: 4 } as const;
const stockCounters = z.object({ inventory: z.int().nonnegative(), reservedQuantity: z.int().nonnegative() });
const notice = "Preview test text, not final policy";
const shipping = { shippingFeeKRW: 3000, dispatchSchedule: "Ships 18 Dec" };
const policyHeadings = {
  terms: "이용약관",
  privacy: "개인정보 처리방침",
  refund: "취소·환불 정책",
} satisfies Record<PolicyKey, string>;

function requirePreview() {
  const database = new URL(process.env.DATABASE_URI ?? "");
  const toss = loadTossConfig();
  if (!["postgres:", "postgresql:"].includes(database.protocol) ||
    database.hostname !== "sophomores-review-pg" || database.port !== "5432" ||
    database.pathname !== "/sophomores_preview" || database.search || database.hash ||
    process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_SERVER_URL !== previewOrigin ||
    process.env.MEMBER_AUTH_ORIGIN !== previewOrigin || !toss || toss.origin !== previewOrigin ||
    !canSettleTestCard(toss) || process.env.PAYLOAD_DROP_DATABASE !== undefined ||
    process.env.PAYLOAD_MIGRATING !== undefined) throw new Error("Not the preview commerce target");
}

async function previewPolicies(effectiveDate: string) {
  const markdown = await readFile(new URL("../docs/reference/commerce-policy-drafts.md", import.meta.url), "utf8");
  const policy = (key: PolicyKey) => {
    const heading = policyHeadings[key];
    const marker = `\n### ${heading}\n`;
    const parts = markdown.split(marker);
    if (parts.length !== 2) throw new Error("Preview source heading changed");
    const paragraphs = parts[1]!.split(/\n#{2,3} /, 1)[0]!.trim().split(/\n\s*\n/)
      .map((paragraph) => paragraph.replaceAll("**", ""));
    if (!paragraphs[0]) throw new Error("Preview source text missing");
    return { effectiveDate, sections: [{ heading: notice, paragraphs }] };
  };
  return { terms: policy("terms"), privacy: policy("privacy"), refund: policy("refund") };
}

const refundDeadline = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
const previewGuestRule = `게스트 티켓은 Part I 시작 ${REFUND_CUTOFF_DAYS}일 전까지 환불을 요청할 수 있습니다.`;
function renderPreviewRefund(effectiveDate: string, cutoff: number | null): ApprovedPolicy {
  return { effectiveDate, sections: [{ heading: notice, paragraphs: [
    cutoff === null ? previewGuestRule : `${previewGuestRule} 이번 행사의 환불 마감은 ${refundDeadline.format(cutoff)}(한국 시간)입니다.`,
    "책 단품은 반품과 환불이 가능합니다. 맞춤 제작하는 멤버십 포함 에디션은 구매자 사정으로 환불할 수 없습니다.",
    "법령에 따른 구매자의 권리는 이 안내로 제한되지 않습니다.",
  ] }] };
}

export function previewRefundPolicy(effectiveDate: string, partIStartsAt: unknown) {
  return renderPreviewRefund(effectiveDate, refundCutoff(partIStartsAt));
}

export function previewRefundReplacement(stored: ApprovedPolicy, legacy: ApprovedPolicy, partIStartsAt: unknown) {
  const next = previewRefundPolicy(legacy.effectiveDate, partIStartsAt);
  if (isDeepStrictEqual(stored, next)) return undefined;
  if (isDeepStrictEqual(stored, legacy) || isDeepStrictEqual(stored, renderPreviewRefund(legacy.effectiveDate, null))) return next;
  // The preview seed owns the deadline: reseeding replaces date/time-only staff edits, but preserves other edits.
  const first = stored.sections[0]?.paragraphs[0];
  const date = first?.match(/ (\d{4})년 (\d{1,2})월 (\d{1,2})일 (\d{2}):(\d{2})\(한국 시간\)입니다\.$/);
  if (!date) return undefined;
  const [, year, month, day, hour, minute] = date;
  const cutoff = Date.parse(`${year}-${month!.padStart(2, "0")}-${day!.padStart(2, "0")}T${hour}:${minute}:00+09:00`);
  return Number.isFinite(cutoff) && isDeepStrictEqual(stored, renderPreviewRefund(legacy.effectiveDate, cutoff)) ? next : undefined;
}

// node --import tsx scripts/seed-preview-commerce.ts --apply <existing-preview-super-admin-uuid>
async function main() {
  const [mode, staffID, ...rest] = process.argv.slice(2);
  if (mode !== "--apply" || !z.uuid().safeParse(staffID).success || rest.length) throw new Error("Invalid invocation");
  requirePreview();
  const today = new Date().toISOString().slice(0, 10);
  const [{ getPayload, createLocalReq }, { default: canonical }, { commercePublicationSchema }] = await Promise.all([
    import("payload"), import("../src/payload.config"), import("../src/lib/commerce/catalogue"),
  ]);
  const config = await canonical;
  const payload = await getPayload({ config: {
    ...config, typescript: { ...config.typescript, autoGenerate: false },
    admin: { ...config.admin, importMap: { ...config.admin.importMap, autoGenerate: false } },
    logger: { options: { level: "silent" } } as SanitizedConfig["logger"],
  }, disableDBConnect: true, disableOnInit: true });
  const db = payload.db as unknown as PostgresAdapter;
  try {
    if (db.name !== "postgres" || !db.connect || db.push !== false || db.prodMigrations ||
      db.readReplicaOptions?.length || Object.values(db.extensions).some(Boolean)) throw new Error("Unexpected database adapter");
    db.disableCreateDatabase = true;
    await db.connect();
    // Operator-only CLI: resolve an existing official preview administrator; no user or role is created.
    const staff = await payload.findByID({ collection: "admins", id: staffID!, depth: 0, overrideAccess: true });
    if (staff.role !== "admin" || !isStaffEmail(staff.email)) throw new Error("Preview super admin required");
    const user = { ...staff, collection: "admins" as const, _strategy: "staff-better-auth" as const };
    const req = await createLocalReq({ user }, payload);
    const local = { req, depth: 0, draft: false, overrideAccess: false } as const;
    // This boundary awaits native COMMIT; Payload's commitTransaction can swallow a failure.
    const changes = await inClaimTransaction(req, async () => {
      await lockCommerce(req, ["seed-preview-commerce", `event:${EDITION_I_EVENT_ID}`, ...productIDs.map((id) => `product:${id}`)]);
      const stored = await payload.findGlobal({ ...local, slug: "commerce-publication" });
      const draft = await payload.findGlobal({ ...local, slug: "commerce-publication", draft: true });
      const existing = commercePublicationSchema.safeParse(stored);
      const effectiveDate = existing.success ? existing.data.disclosure.policies.terms.effectiveDate : today;
      const event = await payload.findByID({ ...local, collection: "commerce-events", id: EDITION_I_EVENT_ID, disableErrors: true,
        select: { partIStartsAt: true } });
      // Compare against the previous seed to identify its exact output, not as a source for new refund copy.
      const policies = await previewPolicies(effectiveDate);
      const priorSeed = commercePublicationSchema.parse({
        _status: "published", publicationApproved: true, physicalProductApproved: true,
        fulfillmentReady: true, addressRetentionApproved: true, shippingCountries: ["KR"],
        disclosure: { seller: commerceDisclosure.seller, policies },
      });
      const refund = previewRefundPolicy(effectiveDate, event?.partIStartsAt);
      const publication = { ...priorSeed, disclosure: { ...priorSeed.disclosure, policies: { ...policies, refund } } };
      const canRefreshRefund = existing.success &&
        isDeepStrictEqual({ ...existing.data, disclosure: { ...existing.data.disclosure, policies: {
          ...existing.data.disclosure.policies, refund: policies.refund,
        } } }, priorSeed) &&
        previewRefundReplacement(existing.data.disclosure.policies.refund, policies.refund, event?.partIStartsAt) !== undefined;
      if (existing.success ? !isDeepStrictEqual(existing.data, publication) && !canRefreshRefund :
        [stored, draft].some((doc) => doc._status === "published" || doc.disclosure != null ||
          doc.shippingCountries?.length || doc.publicationApproved || doc.physicalProductApproved ||
          doc.fulfillmentReady || doc.addressRetentionApproved)) throw new Error("Existing publication was not made by this seed");
      if (canRefreshRefund && !isDeepStrictEqual(commercePublicationSchema.safeParse(draft).data, existing.data)) {
        throw new Error("Preview policy has a separate draft");
      }
      const products = await Promise.all(productIDs.map((id) => payload.findByID({ ...local, collection: "products", id })));
      if (products.some((product) => product.commerceModel !== "native-edition-v2" ||
        product._status !== "published" || product.publicationApproved !== true ||
        (product.shippingFeeKRW != null && product.shippingFeeKRW !== shipping.shippingFeeKRW) ||
        (product.dispatchSchedule?.trim() && product.dispatchSchedule !== shipping.dispatchSchedule))) {
        throw new Error("Unexpected Edition I publication or shipping data");
      }
      // Reservations and staff stock adjustments use the product lock held above.
      const { docs: bookSKUs } = await payload.find({ ...local, collection: "variants", limit: 2, pagination: false,
        where: { product: { equals: bookOnly.productID }, _status: { equals: "published" }, publicationApproved: { equals: true } },
        select: { inventory: true },
      });
      const bookStock = stockCounters.safeParse({ inventory: bookSKUs[0]?.inventory,
        reservedQuantity: products.find((product) => product.id === bookOnly.productID)?.reservedQuantity });
      const bookOnlyAvailableAfterHolds = bookSKUs.length === 1 && bookSKUs[0]?.id === bookOnly.variantID && bookStock.success
        ? Math.max(0, bookStock.data.inventory - bookStock.data.reservedQuantity) : null;
      let updated = 0;
      for (const product of products) {
        const changeMaximum = product.id === bookOnly.productID && product.maximumPerPerson !== bookOnly.maximumPerPerson;
        if (!changeMaximum && product.shippingFeeKRW === shipping.shippingFeeKRW && product.dispatchSchedule === shipping.dispatchSchedule) continue;
        await payload.update({ ...local, collection: "products", id: product.id, data: { ...shipping,
          ...(changeMaximum ? { maximumPerPerson: bookOnly.maximumPerPerson } : {}), _status: "published" } });
        updated++;
      }
      if (!existing.success || canRefreshRefund) await payload.updateGlobal({ ...local, slug: "commerce-publication", data: publication });
      return { publicationCreated: !existing.success, publicationUpdated: canRefreshRefund, productsUpdated: updated, effectiveDate, bookOnlyAvailableAfterHolds };
    });
    if (changes.bookOnlyAvailableAfterHolds === null) {
      console.warn("Preview Book only: could not verify available stock for the published SKU; no stock changed.");
    } else if (changes.bookOnlyAvailableAfterHolds < bookOnly.maximumPerPerson) {
      console.warn(`Preview Book only: only ${changes.bookOnlyAvailableAfterHolds} units available after holds; no stock changed.`);
    }
    console.log(JSON.stringify({ target: "preview", ...changes, previewTestValues: {
      approvals: ["publication", "physical product", "fulfillment", "address retention"],
      shippingCountries: ["KR"], policies: notice, bookOnlyMaximumPerPerson: bookOnly.maximumPerPerson, ...shipping,
    } }));
  } finally {
    await payload.destroy();
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) void main().catch(() => {
  // Driver and Payload errors can contain connection data or unpublished disclosure fields.
  console.error("Preview commerce seed stopped; check the preview target, staff account, and existing publication and shipping data.");
  process.exitCode = 1;
});
