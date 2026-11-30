// @ts-nocheck -- mechanical port of stripe.press module 94787 (responsive sizing helpers), unminified with webcrack; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.

let t = {
  fromWidth: 375,
  toWidth: 1728,
  fromSize: 40,
  toSize: 56
};
let r = {
  fromWidth: 1728,
  toWidth: 2500,
  fromSize: 56,
  toSize: 59
};
let n = e => `${e.fromSize}px + (${e.toSize} - ${e.fromSize}) * (100vw - ${e.fromWidth}px) / (${e.toWidth} - ${e.fromWidth})`;
let i = `calc(${n(t)})`;
let o = `calc((${n(t)}) * 1.1)`;
let a = `calc(${n(r)})`;
let s = r.fromWidth;
let l = {
  book: "Hardcover"
};

const __x0 = 112;
export { __x0 as T };
const __x1 = o;
export { __x1 as U };
const __x2 = 63;
export { __x2 as N };
const __x3 = 12;
export { __x3 as I };
const __x4 = 20;
export { __x4 as K };
const __x5 = i;
export { __x5 as d };
const __x6 = 500;
export { __x6 as w };
const __x7 = 70;
export { __x7 as o };
const __x8 = s;
export { __x8 as v };
const __x9 = a;
export { __x9 as x };
const __x10 = {
  current: null
};
export { __x10 as E };
const __x11 = function (e) {
  let n = e >= r.fromWidth ? r : t;
  return 90 + (n.fromSize + (n.toSize - n.fromSize) * (e - n.fromWidth) / (n.toWidth - n.fromWidth)) * 112 / 100 + 12;
};
export { __x11 as O };
const __x12 = e => e ? l[e.toLowerCase()] ?? e.charAt(0).toUpperCase() + e.slice(1).toLowerCase() : "";
export { __x12 as R };
const __x13 = function (e, t, r) {
  if (r) {
    return 0;
  } else {
    return Math.max(0, Math.min(1, (e - t - 0.15) / 0.85));
  }
};
export { __x13 as q };
const __x14 = function (e, t, r) {
  return r < 200 || t < -0.06 || !(Math.abs(t) < 0.06) && e;
};
export { __x14 as M };
