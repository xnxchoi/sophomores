// @ts-nocheck -- mechanical port of stripe.press module 79211 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { m72646 } from "./m72646";

export const m79211 = {};

var t = m72646;
let r = "--color-transition-scale";
let n = {
  current: false
};
const _x = (e, n = t.m, o = t.J) => e.map(e => `${e} ${((e = t.m) => `calc(var(${r}, 1) * ${e}ms)`)(n)} ${o}`).join(", ");
const _x2 = function (e) {
  n.current = !e;
  if (typeof document !== "undefined") {
    if (e) {
      document.documentElement.style.removeProperty(r);
    } else {
      document.documentElement.style.setProperty(r, "0");
    }
  }
};
Object.defineProperties(m79211, {
  B: {
    enumerable: true,
    get: () => _x
  },
  N: {
    enumerable: true,
    get: () => _x2
  }
});
