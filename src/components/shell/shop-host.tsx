"use client";

import { createContext, use, useCallback } from "react";

/**
 * The host's side of the shop split (src/lib/site-host/shop-host.ts), read once per request by the site layout:
 * `commerce` says whether this host shows the shop's interface, `shopOrigin` where the shop lives when it doesn't.
 * The default (no provider) is the single host: everything shows, links stay relative.
 */
export const ShopHostContext = createContext<{ commerce: boolean; shopOrigin: string | null }>({ commerce: true, shopOrigin: null });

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
