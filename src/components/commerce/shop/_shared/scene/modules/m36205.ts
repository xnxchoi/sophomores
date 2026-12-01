// @ts-nocheck -- mechanical port of stripe.press module 36205 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.

export const m36205 = {};

let t = "::zine";
function r(e) {
  return e.endsWith(t);
}
const _x = 6;
const _x2 = function (e) {
  if (r(e)) {
    return e.slice(0, -t.length);
  } else {
    return e;
  }
};
const _x3 = r;
const _x4 = function (e) {
  return `${e}${t}`;
};
const _x5 = function (e) {
  return `${e.title} — Zine`;
};
Object.defineProperties(m36205, {
  O: {
    enumerable: true,
    get: () => _x
  },
  q: {
    enumerable: true,
    get: () => _x2
  },
  m: {
    enumerable: true,
    get: () => _x3
  },
  w: {
    enumerable: true,
    get: () => _x4
  },
  M: {
    enumerable: true,
    get: () => _x5
  }
});
