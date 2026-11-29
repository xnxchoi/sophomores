/**
 * stripe.press's folios (module 90433 in their build; _reference/stripe-press-src/recovered/factory-92209.ts:9-51, 104-128):
 * the printed page numbers of a book, Roman for its first `romanCount` pages (the front matter), Arabic after, up to
 * `lastFolio`. Physical page 1 (the inside of the cover) carries none, so spread 1 reads "1" and spread 2 "2–3". The
 * reading bar's readout, the reading address (/shop/products/<id>/page/<folio>) and its deep link all use these, on the
 * same `Folios` the scene is given (sceneFolios in stripe-scene.tsx), so a copied link lands on the spread it showed.
 * Pure helpers shared by the bar and the address hook (a `_shared/` module, not a component). Checked first: no numeral
 * package is installed and Intl has no Roman numbering (teaser/chapter-nav.tsx says the same), so theirs is ported.
 */
export type Folios = { romanCount: number; lastFolio: number };

const NUMERALS: [number, string][] = [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"],
  [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
const VALUES: Record<string, number> = { m: 1000, d: 500, c: 100, l: 50, x: 10, v: 5, i: 1 };

/** Their `i`: a positive number in lower-case Roman numerals. */
export function toRoman(value: number) {
  let out = "", left = value;
  for (const [amount, numeral] of NUMERALS) while (left >= amount) { out += numeral; left -= amount; }
  return out;
}

/** Their `l`: lower-case Roman numerals back to a number; null unless written canonically (so "iiii" is not 4). */
export function fromRoman(numerals: string) {
  if (!/^[mdclxvi]+$/.test(numerals)) return null;
  let total = 0;
  for (let index = 0; index < numerals.length; index += 1) {
    const value = VALUES[numerals[index]], next = index + 1 < numerals.length ? VALUES[numerals[index + 1]] : 0;
    total += value < next ? -value : value;
  }
  return total > 0 && toRoman(total) === numerals ? total : null;
}

/** Their `o`: whether an address segment (already lower-cased) is a folio at all, Arabic or Roman. */
export function isFolio(segment: string) {
  return /^[1-9]\d*$/.test(segment) || fromRoman(segment) !== null;
}

/** Their `c`: the folio printed on physical page `page` (1-based), or null for the cover side and past the last. */
function folioOf(folios: Folios, page: number) {
  const order = page - 1;
  if (order < 1) return null;
  if (order <= folios.romanCount) return toRoman(order);
  const arabic = order - folios.romanCount;
  return arabic <= folios.lastFolio ? String(arabic) : null;
}

/** Their `s`: the two folios a spread shows (spread t holds physical pages 2t − 1 and 2t). */
function spreadFolios(folios: Folios, spread: number) {
  return { left: folioOf(folios, 2 * spread - 1), right: folioOf(folios, 2 * spread) };
}

/** Their `u`: the spread an address folio opens on, or null when it isn't one of this book's. */
export function spreadOfFolio(folios: Folios, folio: string) {
  let order: number | null = null;
  if (/^[1-9]\d*$/.test(folio)) order = folios.romanCount + Math.min(parseInt(folio, 10), folios.lastFolio);
  else {
    const roman = fromRoman(folio);
    if (roman !== null && roman <= folios.romanCount) order = roman;
  }
  return order === null ? null : Math.ceil((order + 1) / 2);
}

/** Their `x`: the readout, "2–3" for one kind of numeral, "x, 1" across the change, one folio alone, or "–". */
export function spreadLabel(folios: Folios, spread: number) {
  const { left, right } = spreadFolios(folios, spread);
  if (left && right) return /^\d/.test(left) === /^\d/.test(right) ? left + "–" + right : left + ", " + right;
  return left ?? right ?? "–";
}

/** Their `b`: the folio an open spread's address carries (its first; the first page before any, the last past the end). */
export function spreadFolio(folios: Folios, spread: number) {
  const { left, right } = spreadFolios(folios, spread);
  return left ?? right ?? (2 * spread < 2 ? folioOf(folios, 2) : null) ?? String(folios.lastFolio);
}
