import "server-only";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { getPayload } from "payload";
import config from "@payload-config";
import { isReviewCopyRequest } from "@/lib/auth/review-editor-policy";
import { loadCartProducts, type CartProduct } from "@/lib/commerce/cart-products";
import { loadPaymentMode } from "@/lib/commerce/toss/config";
import { loadPublicMemberCapabilities } from "@/lib/member-auth/public-capabilities.server";
import { getPayloadMemberRuntime } from "@/lib/member-auth/payload-runtime";
import { authenticateCommerceMember, signedInCommerceAccount } from "@/lib/commerce/access";
import type { CartProps } from "./cart-view";
import { readNativeCheckoutHref } from "../checkout/readiness";
import { resolveCartEditions } from "./resolve-cart-editions";

/**
 * What the cart's steps need (CartContents), read as /shop/cart has always read it: the cart's products (Auth's loadCartProducts), whether the
 * request is a signed-in account (it decides whether the cart is saved to the account or asks for sign-in first; membership
 * and phone are checkout's to decide, Wave 1, 29 Nov) and the sign-in capabilities.
 * It reads the member's state, so only pages sent private, no-store call it: /shop/cart (a private page with the guard),
 * and /shop and /shop/products/* (session-varying since Auth fbad4635), where the panel it feeds sits inside PrivateRoute.
 */
export async function loadCartProps(): Promise<CartProps> {
  const t = await getTranslations("Customer.app_site_shop_cart_page");
  let products: readonly CartProduct[] = [];
  try { products = await loadCartProducts(await getPayload({ config })); }
  catch { console.error("Published cart pricing is unavailable."); }
  let memberID: string | undefined;
  try {
    const runtime = getPayloadMemberRuntime();
    if (runtime && !isReviewCopyRequest()) {
      const requestHeaders = await headers();
      const user = await authenticateCommerceMember(await getPayload({ config }), requestHeaders);
      const signedInID = await signedInCommerceAccount(new Request(runtime.config.origin, { headers: requestHeaders }), runtime);
      if (user && signedInID === String(user.id)) memberID = signedInID;
    }
  } catch { console.error("Cart account could not be loaded."); }
  const editionCheckoutHref = await readNativeCheckoutHref(memberID);
  return { products, signedIn: memberID !== undefined, initialCapabilities: await loadPublicMemberCapabilities(),
    signInOffInReview: isReviewCopyRequest(), copy: { title: t("title"), signInTitle: t("signInTitle"), backToCart: t("backToCart") },
    // Edition lines are named and priced on demand from the published catalogue (owner launch gap, 28 Nov).
    resolveProducts: resolveCartEditions, editionCheckoutHref, salesClosed: salesClosed() || !editionCheckoutHref };
}

/** Payments off (TOSS_PAYMENT_MODE unset or "disabled", or unreadable): the cart shows Checkout disabled, with the
 * reason, up front (owner: unavailable actions are disabled and marked before the click). Display only; the checkout's
 * own server fences still decide. */
function salesClosed() {
  try { return loadPaymentMode() === null; } catch { return true; }
}
