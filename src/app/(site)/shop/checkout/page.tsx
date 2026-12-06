import messages from "../../../../../messages/en.json";
import { getLocale, getTranslations } from "next-intl/server";
import { connection } from "next/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createLocalReq, getPayload } from "payload";
import config from "@payload-config";
import { PageFrame } from "@/components/commerce/page-frame";
import { Link } from "@/components/core/Link/Link";
import { LoadFailure } from "@/components/core/LoadFailure/LoadFailure";
import { loadCommerceEditionOffer, loadPublishedCommerceEditions, type CommerceEditionOffer } from "@/lib/commerce/editions";
import { NativeCheckoutSummary } from "@/components/commerce/book-offer";
import { loadShopEvent } from "../shop-event";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { NativeCartCheckout } from "@/components/commerce/native-cart-checkout";
import { readNativeCheckoutStateForMember, type NativeCheckout } from "@/lib/commerce/native-checkout-quote";
import { authenticateCommerceMember } from "@/lib/commerce/access";
import { MEMBER_SHOP_CHECKOUT_PATH, memberSignInHref } from "@/lib/member-auth/paths";
import { ReviewCustomerNotice } from "@/components/commerce/review-customer-notice";
import { isReviewCopyRequest } from "@/lib/auth/review-editor-policy";
import { loadPublicMemberCapabilities } from "@/lib/member-auth/public-capabilities.server";
import { readNativeCheckoutState } from "./readiness";
import { readBankTransferSettings } from "@/payload/globals/bank-transfer-settings";

export const metadata = {
  title: messages.PageMetadata.checkout,
  robots: { index: false, follow: false }
};

/** `?product=<id>` names a native product (E1, display-only); without it, the member's saved cart is quoted (one edition SKU). */
export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ product?: string | string[] }> }) {
  await connection();
  const t = await getTranslations("Customer.app_site_shop_checkout_page");
  const offerCopy = await getTranslations("Customer.components_commerce_offer");
  const retry = await getTranslations("InlineRetry");
  const reviewCopy = isReviewCopyRequest();
  let fallback: "signed-out" | "empty" | "closed" | "unavailable" = "unavailable";
  const requested = (await searchParams)?.product;
  const nativeID = typeof requested === "string" && requested ? requested : null;
  let native: { title: string; offer: CommerceEditionOffer; ticketName: string | null } | null = null;
  let cartCheckout: NativeCheckout | null = null;
  let bankTransferAvailable = false;
  if (!nativeID && !reviewCopy) {
    try {
      const payload = await getPayload({ config });
      // MEMBER: the verified session is the only viewer; its own active cart is read with its own access.
      const requestHeaders = await headers();
      const user = await authenticateCommerceMember(payload, requestHeaders);
      if (!user) fallback = "signed-out";
      else {
        const req = await createLocalReq({ req: { headers: requestHeaders }, user }, payload);
        const state = await readNativeCheckoutStateForMember(req);
        if (state.kind === "ready") {
          cartCheckout = state.checkout;
          try { bankTransferAvailable = (await readBankTransferSettings(payload, req)).enabled; }
          catch { console.error("Bank transfer settings could not be read."); }
        } else fallback = state.kind;
      }
    } catch {
      console.error("Published checkout information is unavailable.");
    }
  }
  if (nativeID) {
    let unpublished = false;
    try {
      const payload = await getPayload({ config });
      // A native product goes only to E1's display projection, never into the legacy cart or settlement.
      const [catalogue, edition] = await Promise.all([loadPublishedCommerceEditions(payload, undefined, nativeID), loadCommerceEditionOffer(payload, nativeID)]);
      if (catalogue.status === "displayable" && edition && catalogue.product.productID === edition.productID) {
        // The ticket's name is its event's own (owner, 29 Nov: event wording from the event record).
        const event = await loadShopEvent(payload, [nativeID], await getLocale()).catch(() => null);
        native = { title: catalogue.product.title, offer: edition, ticketName: event?.ticketName ?? null };
      } else unpublished = catalogue.status === "unavailable" && catalogue.reason === "product-unpublished";
    } catch {
      console.error("Published checkout information is unavailable.");
    }
    if (unpublished) redirect("/shop/editions");
  }

  const checkoutState = cartCheckout ? await readNativeCheckoutState(cartCheckout.viewerID) : "disabled";
  return <PageFrame title={t("title")} titleHidden layout="wide">
    {/* stripe.press spec §7 (owner): the top row is one way back, nothing else; Help and the rest sit in the foot row. */}
    <nav aria-label={t("navigation")} className="mb-8">
      {/* A native product has no cart (display-only): go back to its own page instead. */}
      <Link href={native ? "/shop/products/" + encodeURIComponent(native.offer.productID) : "/shop/cart"} className="group/focus inline-flex min-h-11 items-center gap-2 text-xs uppercase tracking-[0.04em] underline decoration-current/40 underline-offset-4 hover:decoration-current"><FocusShape className="inline-flex items-center gap-[inherit] outline-offset-4"><span aria-hidden="true">←</span>{native ? offerCopy("productDetails") : t("backToCart")}</FocusShape></Link>
    </nav>

    {native ? <NativeCheckoutSummary title={native.title} offer={native.offer} ticketName={native.ticketName} /> : cartCheckout ? <NativeCartCheckout {...cartCheckout}
      payOpen={checkoutState !== "disabled"} inspection={checkoutState === "inspection"} bankTransferAvailable={bankTransferAvailable}
      initialCapabilities={await loadPublicMemberCapabilities()} signInOffInReview={reviewCopy} />
      : reviewCopy && !nativeID ? <ReviewCustomerNotice />
      : fallback === "unavailable" ? <section aria-labelledby="checkout-unavailable-heading">
        <LoadFailure title={t("loadFailedTitle")} titleId="checkout-unavailable-heading" retry="refresh"
          retryLabel={retry("retry")} pendingLabel={retry("retrying")} />
      </section> : <section aria-labelledby="checkout-unavailable-heading" className="border-t border-border pt-6">
        <h2 id="checkout-unavailable-heading" className="text-2xl">{fallback === "signed-out" ? t("signInTitle")
          : fallback === "empty" ? t("emptyBagTitle") : offerCopy("purchasingIsNotOpen")}</h2>
        {fallback !== "closed" && <Link href={fallback === "signed-out" ? memberSignInHref(MEMBER_SHOP_CHECKOUT_PATH) : "/shop"}
          prefetch={false} className="group/focus mt-3 inline-flex min-h-12 items-center text-sm underline underline-offset-4">
          <FocusShape className="outline-offset-4">{fallback === "signed-out" ? t("signIn") : t("backToShop")}</FocusShape>
        </Link>}
      </section>}

    {/* One quiet row at the foot (spec §7); terms, privacy and refunds stay in the business footer. */}
    <footer className="mt-16 border-t border-border pt-5">
      <ul className="flex flex-wrap gap-x-6">
        {[{ href: "/help", label: offerCopy("help") }, { href: "/help/shipping", label: offerCopy("shippingAndReturns") }, { href: "/shop/payment", label: t("checkPaymentStatus") }].map((link) =>
          <li key={link.href}><Link href={link.href} prefetch={false} className="group/focus inline-flex min-h-11 items-center text-xs uppercase tracking-[0.04em] text-muted-foreground underline decoration-current/30 underline-offset-4 hover:text-foreground hover:decoration-current"><FocusShape className="outline-offset-4">{link.label}</FocusShape></Link></li>)}
      </ul>
    </footer>
  </PageFrame>;
}
