// @ts-nocheck -- mechanical port of stripe.press modules 84856, 18394 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import * as m50461 from "../lib/process";

export const m84856 = {};
export const m18394 = {};

var t = m50461;
// Their origin and share-card text replaced (their content): our origin from the page, no alt text of theirs.
let i = typeof location === "undefined" ? "" : location.origin;
let n = function (e) {
  if (!e) {
    return null;
  }
  try {
    let t = new URL(e.trim());
    if (t.protocol !== "https:" && t.protocol !== "http:") {
      return null;
    }
    return t.origin;
  } catch {
    return null;
  }
}(t.default.env.NEXT_PUBLIC_SITE_ORIGIN) ?? i;
const _x = i;
const _x2 = n;
Object.defineProperties(m18394, {
  x: {
    enumerable: true,
    get: () => _x
  },
  R: {
    enumerable: true,
    get: () => _x2
  }
});
let a = `${i}/images/social_card.jpg`;
let o = `${i}/images/social`;
const _x3 = i;
const _x4 = "";
const _x5 = o;
const _x6 = 630;
const _x7 = a;
const _x8 = 1200;
const _x9 = function (e, t = 200) {
  let i = (e ?? "").replace(/\s+/g, " ").trim();
  if (i.length <= t) {
    return i;
  }
  let n = i.slice(0, t - 1);
  let a = n.lastIndexOf(" ");
  return `${(a > t * 0.6 ? n.slice(0, a) : n).replace(/[,;:.\s]+$/, "")}…`;
};
Object.defineProperties(m84856, {
  l: {
    enumerable: true,
    get: () => _x3
  },
  D: {
    enumerable: true,
    get: () => _x4
  },
  B: {
    enumerable: true,
    get: () => _x5
  },
  I: {
    enumerable: true,
    get: () => _x6
  },
  J: {
    enumerable: true,
    get: () => _x7
  },
  K: {
    enumerable: true,
    get: () => _x8
  },
  z: {
    enumerable: true,
    get: () => _x9
  }
});
