import { shopOrigin } from "../site-host/shop-host";

/**
 * Where "/" leads. The Warp home shows only inside the owner's window or after an entry link (src/payload/globals/
 * home-entry.ts); every other visitor goes to the default home. Owner, 24 Nov: "we should probably make the users go to
 * shop home by default", and "we need a home page… osklen's hero + something else", so this may become a new home page:
 * change it here, and nowhere else names it.
 */
export const defaultHomeHref = "/shop";

/**
 * Where the default home actually is. With the shop on its own host (SHOP_HOST), the main host has no shop pages
 * (they are not-found there), so the default home is the shop host's address; otherwise the same-host path.
 */
export function defaultHomeLocation(): string {
  const origin = shopOrigin();
  return origin ? new URL(defaultHomeHref, origin).toString() : defaultHomeHref;
}

/** The first-party cookie that keeps the Warp home for a visit (signed; see home-entry.server.ts). */
export const warpEntryCookie = "sphmrs_warp";

/** The Teaser's own address (owner, 29 Nov: "pre-launch intended path name"); it is not the home. */
export const preLaunchPath = "/pre-launch";

/** The route that decides where "/" goes (next.config.ts rewrites "/" to it). */
export const homeEntryGatePath = "/home-entry";

/** Entry links: /w/<code>. Kept out of the request log (next.config.ts). */
export const entryLinkPrefix = "/w/";

/** Kept for old "/?entry=1" addresses: the Teaser drops it from the address bar. The gate no longer uses it. */
export const homeEntryMarker = "entry";
