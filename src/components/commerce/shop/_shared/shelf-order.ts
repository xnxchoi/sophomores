/**
 * Where the shop's books stand. As stripe.press, the first `FEATURED_MAX` books are featured, one card each in the
 * vertical stack, and the last featured book is the one the shelf arrives on (their `J`, centred in the row). The owner
 * (30 Nov): "the last thing to end up on-screen must be the current Edition I", so Edition I is always the last
 * featured book: the stand-ins come before it, and any beyond the featured run stand on the shelf only. A pure module
 * shared by the shop's server view (book-offer.tsx) and its home (shop-home.tsx), hence this feature-private _shared/.
 */
export const FEATURED_MAX = 4;

export function shelfOrder<T>(before: readonly T[], last: T | null): T[] {
  if (!last) return [...before];
  const at = Math.min(FEATURED_MAX - 1, before.length);
  return [...before.slice(0, at), last, ...before.slice(at)];
}
