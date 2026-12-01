// @ts-nocheck -- mechanical port of stripe.press module 36205 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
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

export function m36205$(name) {
  switch (name) {
    case "O":
      return _x;
    case "q":
      return _x2;
    case "m":
      return _x3;
    case "w":
      return _x4;
    case "M":
      return _x5;
  }
  return undefined;
}

export const m36205 = __ns(m36205$);
