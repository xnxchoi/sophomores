// The shelf's index maths from stripe.press's catalogue module (67168), over our books. Only their logic is ported: the book
// list, their covers and copy are ours, set by the shop page before this module loads (globalThis.__SPBOOKS in their built
// shape, globalThis.__SPFEATURED how many lead the list as featured; vendor change 7 did the same). Export names are theirs,
// so the hub and the host read them unchanged; the descriptions say what each is. Plan and status: docs/stripe-port/PLAN.md.
type ShelfBook = { id: string; type?: string; material: { slug: string; title: string } };
const scope = globalThis as unknown as { __SPBOOKS?: ShelfBook[]; __SPFEATURED?: number };

const books: ShelfBook[] = scope.__SPBOOKS ?? [];
/** How many books lead the shelf as featured. */
const featured = scope.__SPFEATURED ?? 0;
/** The last featured book's index. */
const lastFeatured = featured - 1;

/** Book index to display index: the spine row sits after the featured books, so later books shift by one. */
export function displayIndexOf(index: number) {
  return index < featured ? index : index + 1;
}
/** Display index to book index; null for the spine row's own slot. */
export function bookIndexAt(display: number) {
  if (display < featured) return display;
  if (display === featured) return null;
  return display - 1;
}
/** How many display slots there are for a number of books. */
export const slotCount = (count: number) => count + 1;

export const S = 3;
/** Featured count (their three names for it). */
export const m = featured;
export const t = featured;
export const V = featured;
export const r = 0.5;
export const Z = false;
/** The last featured book's index. */
export const J = lastFeatured;
export const B = -0.1;
/** The spine row's display index (the first slot after the featured books). */
export const K = featured;
/** Their "zines" mode flag: off. */
export const C = false;
/** The books, as the scene reads them. */
export const I = books;
export const Y = books;
/** Book index to display index. */
export const D = displayIndexOf;
/** Whether a display index is a featured card, or the book seated next to the row. */
export const E = (index: number) => index >= lastFeatured && index < featured + 1;
export const X = (index: number) => index >= featured && index < featured + 1;
export const _ = slotCount;
export const R = (index: number, progress: number) => {
  if (index >= featured) return true;
  const rest = progress - displayIndexOf(index);
  if (index === lastFeatured) return rest > 0.001;
  if (index < lastFeatured) return rest > 1;
  return !(progress >= featured + 1);
};
/** A per-display-slot array: 1 for most, scaled for the spine row, shifted for the featured. */
export const F = (count: number, scale: number, shifts: number[], rowScale: number) => {
  const slots = slotCount(count);
  const out = Array<number>(slots);
  for (let at = 0; at < slots; at += 1) {
    const book = bookIndexAt(at);
    out[at] = at === featured ? scale * rowScale : book != null && book < featured ? scale + (shifts[book] ?? 0) : 1;
  }
  return out;
};
export const s = F;
/** Their per-book fixed offsets, kept at zero. */
export const u = (_index: number, _extra = 0) => 0;
export const e = (_a: unknown, _b: unknown) => 0;
export const y = (_index: number) => 0;
/** A book's material slug. */
export const G = (index: number) => books[index]?.material.slug;
/** Their social-card helpers: our books have none. */
export const H = (_display: number) => null;
export const U = (_display: number) => null;
/** Titles and types of every book. */
export const c = () => books.map((book) => ({ title: book.material.title, type: book.type }));
/** A value from a per-display-slot array at a display index. */
export const f = (values: number[], display: number) => {
  const at = values.length === slotCount(books.length) ? displayIndexOf(display) : display;
  return values[at] ?? 0;
};
/** Display index to book index (null for the spine row's slot). */
export const a = bookIndexAt;
