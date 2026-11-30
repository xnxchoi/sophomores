// @ts-nocheck -- mechanical port of stripe.press module 87736 (pure math helpers), unminified with webcrack; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.



const __x0 = function (e, t, n, r) {
  let o = Math.abs(e);
  if (o > 0) {
    return Math.max(n, Math.min(r, t / o));
  } else {
    return r;
  }
};
export { __x0 as v };
const __x1 = function (e, t, n, r, o) {
  if (o <= 0) {
    return e;
  }
  let i = 2 / Math.max(0.0001, r);
  let a = i * o;
  let s = 1 / (1 + a + a * 0.48 * a + a * 0.235 * a * a);
  let _ = e - t;
  let u = (n.v + i * _) * o;
  n.v = (n.v - i * u) * s;
  let l = t + (_ + u) * s;
  if (t - e > 0 == l > t) {
    n.v = ((l = t) - t) / o;
  }
  return l;
};
export { __x1 as I };
const __x2 = function (e, t, n) {
  let r = Math.max(0, Math.min(1, (n - e) / (t - e || 1)));
  return r * r * (3 - r * 2);
};
export { __x2 as j };
