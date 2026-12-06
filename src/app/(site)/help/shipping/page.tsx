import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/components/core/Link/Link";
import { SiteHostLink } from "@/components/shell/shop-host";
import { connection } from "next/server";
import { getPayload } from "payload";
import config from "@payload-config";
import { loadPublishedCommerceShipping, loadPublishedCommerceDisclosure, type CommerceShippingFacts } from "@/lib/commerce/catalogue";
import { loadBusinessInformation, parseBusinessInformation } from "@/payload/globals/business-info";
import { loadHelpCopy, parseHelpCopy } from "@/payload/globals/help-content";
import { ContentsNav } from "../../_long-form/contents-nav";
import { EditorialPage } from "../../_long-form/editorial-page";
import { LongFormDocument, LongFormSections, documentOutline, editorDocument, sectionsContents, type ContentsEntry } from "../../_long-form/long-form";
import { HelpContact, selectHelpContact } from "../../_commerce/seller-contact";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { LoadFailure } from "@/components/core/LoadFailure/LoadFailure";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("PageMetadata");
  return {
    title: t("shippingAndReturns"),
    robots: { index: false, follow: false }
  };
}

export default async function ShippingHelpPage() {
  await connection();
  const t = await getTranslations("Customer.app_site_help_shipping_page");
  const locale = await getLocale();
  let disclosure: Awaited<ReturnType<typeof loadPublishedCommerceDisclosure>> = null;
  let shipping: CommerceShippingFacts | null = null;
  let business = parseBusinessInformation(null);
  let copy = parseHelpCopy(null);
  let readFailed = false;
  try {
    const payload = await getPayload({ config });
    try { disclosure = await loadPublishedCommerceDisclosure(payload); }
    catch { readFailed = true; console.error("Published return information is unavailable."); }
    try { shipping = await loadPublishedCommerceShipping(payload); }
    catch { readFailed = true; console.error("Published shipping information is unavailable."); }
    try {
      business = await loadBusinessInformation(payload, locale === "ko" ? "ko" : "en", (policies) => {
        if (policies.includes("refund")) readFailed = true;
      });
    }
    catch { readFailed = true; console.error("Business information is unavailable."); }
    // The page's introduction is edited in the admin (help-content global); empty renders nothing.
    try { copy = await loadHelpCopy(payload, locale === "ko" ? "ko" : "en"); }
    catch { readFailed = true; console.error("Help content is unavailable."); }
  } catch { readFailed = true; console.error("Published commerce information is unavailable."); }
  // Returns follow the same precedence as /refund, so the two pages never disagree: the owner-edited
  // refund text first, then the approved disclosure sections. Missing sections step aside without hiding content
  // from the reads that did succeed.
  const document = editorDocument(business.policies.refund);
  const outline = document ? documentOutline(document) : null;
  const returns = document ? null : disclosure?.policies.refund;
  const hasReturns = Boolean(document && outline) || Boolean(returns);
  const contact = selectHelpContact(business.facts, disclosure?.seller);
  if (!shipping && !hasReturns && !contact && !copy.shippingIntroduction) {
    if (!readFailed) notFound();
    const retry = await getTranslations("InlineRetry");
    return <LoadFailure size="page" title={t("readFailed")} retry="refresh" retryLabel={retry("retry")} pendingLabel={retry("retrying")}
      actions={<Link href="/help" className="group/focus inline-flex min-h-12 items-center text-sm text-muted-foreground underline decoration-current/40 underline-offset-4 transition-colors hover:text-foreground hover:decoration-current"><FocusShape className="outline-offset-4">{t("back")}</FocusShape></Link>} />;
  }
  const help = await getTranslations("Customer.app_site_help_page");
  const policy = await getTranslations("Customer.policy");
  const contents: ContentsEntry[] = [
    ...(shipping ? [{ id: "shipping-details", label: t("shippingTitle"), depth: 2 as const }] : []),
    ...(hasReturns ? [{ id: "returns-details", label: t("returnsTitle"), depth: 2 as const }] : []),
    ...(outline ? outline.entries : returns ? sectionsContents(returns.sections, "returns") : []).map((entry) => ({ ...entry, depth: 3 as const })),
    ...(contact ? [{ id: "help-contact-section", label: help("contact.title"), depth: 2 as const }] : []),
  ];

  return <EditorialPage
    title={t("title")}
    standfirst={copy.shippingIntroduction ? <p>{copy.shippingIntroduction}</p> : undefined}
    lead={<Link href="/help" className="group/focus inline-flex min-h-12 items-center text-sm text-muted-foreground underline decoration-current/40 underline-offset-4 transition-colors hover:text-foreground hover:decoration-current"><FocusShape className="outline-offset-4">{t("back")}</FocusShape></Link>}
    rail={contents.length > 0 ? <ContentsNav entries={contents} label={policy("contents")} /> : undefined}
  >
    {shipping && <section aria-labelledby="shipping-details">
      <h2 id="shipping-details" className="scroll-mt-header font-heading text-2xl tracking-tight sm:text-3xl">{t("shippingTitle")}</h2>
      <div className="mt-8">
        <h3 className="font-heading text-lg">{shipping.title}</h3>
        <dl className="mt-4 divide-y divide-border border-y border-border text-sm sm:text-base">
          <div className="grid gap-2 py-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-6"><dt className="text-muted-foreground">{t("fee")}</dt><dd className="min-w-0 break-words">{new Intl.NumberFormat(locale, { style: "currency", currency: "KRW", maximumFractionDigits: 0 }).format(shipping.shippingFeeKRW)}</dd></div>
          <div className="grid gap-2 py-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-6"><dt className="text-muted-foreground">{t("dispatch")}</dt><dd className="min-w-0 leading-relaxed break-words whitespace-pre-line">{shipping.dispatchSchedule}</dd></div>
        </dl>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{t("shippingDescription")}</p>
      </div>
      <SiteHostLink site="shop" href="/shop" className="group/focus mt-4 inline-flex min-h-12 items-center text-sm underline decoration-current/40 underline-offset-4 hover:decoration-current"><FocusShape className="outline-offset-4">{t("shop")}</FocusShape></SiteHostLink>
    </section>}
    {hasReturns && <section aria-labelledby="returns-details" className={cn(shipping && "mt-14 border-t border-border pt-10")}>
      <h2 id="returns-details" className="scroll-mt-header font-heading text-2xl tracking-tight sm:text-3xl">{t("returnsTitle")}</h2>
      {document && outline ? (
        <div className="mt-8"><LongFormDocument data={document} ids={outline.ids} tableLabel={policy("table")} nested /></div>
      ) : returns ? <>
        <p className="mt-4 text-sm text-muted-foreground">{t("effectiveDate", { date: returns.effectiveDate })}</p>
        <div className="mt-8"><LongFormSections sections={returns.sections} prefix="returns" heading="h3" /></div>
      </> : null}
      <Link href="/refund" className="group/focus mt-6 inline-flex min-h-12 items-center text-sm underline decoration-current/40 underline-offset-4 hover:decoration-current"><FocusShape className="outline-offset-4">{t("refund")}</FocusShape></Link>
    </section>}
    <HelpContact contact={contact} />
  </EditorialPage>;
}
