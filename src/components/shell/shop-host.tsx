"use client";

import { use, useCallback } from "react";
import { Link, type RPLinkProps } from "@/components/core/Link/Link";
import { ShopHostContext } from "./shop-host-context";

export { ShopHostContext };

/** Whether this host shows the cart button and the rest of the shop's interface. */
export function useShowsCommerce(): boolean {
  return use(ShopHostContext).commerce;
}

/**
 * Which host this is: "single" while SHOP_HOST is unset (one host shows everything), else "shop" or "main". Owner, 30 Nov:
 * "the main site does not need the footer now; we should display the footer everywhere on the shop subdomain".
 */
export function useHostRole(): "single" | "shop" | "main" {
  const { commerce, shopOrigin } = use(ShopHostContext);
  return shopOrigin === null ? "single" : commerce ? "shop" : "main";
}

/** A shop address for a link: relative on the shop's own host, absolute (the shop host) from the main one. */
export function useShopHref(): (path: string) => string {
  const { commerce, shopOrigin } = use(ShopHostContext);
  return useCallback((path: string) => (commerce || !shopOrigin ? path : `${shopOrigin}${path}`), [commerce, shopOrigin]);
}

/** An account or editorial address stays relative except when leaving the shop host. */
export function useMainHref(): (path: string) => string {
  const { commerce, shopOrigin, mainOrigin } = use(ShopHostContext);
  return useCallback((path: string) => commerce && shopOrigin && mainOrigin ? mainOrigin + path : path,
    [commerce, shopOrigin, mainOrigin]);
}

/** The opposite host is a real document navigation, not a route in the current Next app. */
export function SiteHostLink({ site, href, ...props }: RPLinkProps & { site: "main" | "shop" }) {
  const mainHref = useMainHref();
  const shopHref = useShopHref();
  const destination = (site === "main" ? mainHref : shopHref)(href);
  return <Link {...props} href={destination} target="_self" prefetch={destination === href ? props.prefetch : false} />;
}
