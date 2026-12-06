import { staffAuthOrigin } from "@/lib/auth/review-editor-policy";
import { shopHost } from "@/lib/site-host/shop-host";
import { memberSignInHref } from "./paths";

/** A redirect from a purchase page must leave the shop's Next router when hosts are split. */
export function memberMainSignInHref(next: unknown, error?: unknown): string {
  const href = memberSignInHref(next, error);
  return shopHost() ? new URL(href, staffAuthOrigin()).href : href;
}
