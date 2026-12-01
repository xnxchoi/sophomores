// @ts-nocheck -- mechanical port of stripe.press module 72646 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.

export const m72646 = {};

const _x = 300;
const _x2 = 1100;
const _x3 = 500;
const _x4 = 1000;
const _x5 = 700;
const _x6 = 1000;
const _x7 = 800;
const _x8 = 500;
const _x9 = 34;
const _x0 = 500;
const _x1 = 1000;
const _x10 = 300;
const _x11 = 1000;
const _x12 = 500;
const _x13 = "10%";
const _x14 = 1200;
const _x15 = 200;
const _x16 = 220;
const _x17 = 45;
const _x18 = "ease-out";
const _x19 = 300;
const _x20 = 100;
const _x21 = 540;
const _x22 = 60;
const _x23 = 500;
const _x24 = function (e) {
  if (e >= 1000) {
    return 1;
  }
  let t = 2 / 0.22 * (Math.max(0, e) / 1000);
  return 1 - (1 + t) * Math.exp(-t);
};
const _x25 = function (e, t, r = 0) {
  let n = t ? "600ms cubic-bezier(0.16, 1, 0.3, 1)" : `300ms cubic-bezier(0.32, 0, 0.67, 0) ${r}ms`;
  return e.map(e => `${e} ${n}`).join(", ");
};
const _x26 = function (e) {
  let t = Math.min(1, Math.max(0, e));
  if (t < 0.5) {
    return t * 2 * t;
  } else {
    return 1 - (t * -2 + 2) ** 2 / 2;
  }
};
const _x27 = function (e) {
  let t = Math.min(1, Math.max(0, e));
  return t * t * t;
};
const _x28 = function (e) {
  return 1 - (1 - Math.min(1, Math.max(0, e))) ** 3;
};
Object.defineProperties(m72646, {
  $: {
    enumerable: true,
    get: () => _x
  },
  p: {
    enumerable: true,
    get: () => _x2
  },
  A: {
    enumerable: true,
    get: () => _x3
  },
  o: {
    enumerable: true,
    get: () => _x4
  },
  h: {
    enumerable: true,
    get: () => _x5
  },
  C: {
    enumerable: true,
    get: () => _x6
  },
  F: {
    enumerable: true,
    get: () => _x7
  },
  X: {
    enumerable: true,
    get: () => _x8
  },
  z: {
    enumerable: true,
    get: () => _x9
  },
  g: {
    enumerable: true,
    get: () => _x0
  },
  a: {
    enumerable: true,
    get: () => _x1
  },
  _: {
    enumerable: true,
    get: () => _x10
  },
  e: {
    enumerable: true,
    get: () => _x11
  },
  O: {
    enumerable: true,
    get: () => _x12
  },
  E: {
    enumerable: true,
    get: () => _x13
  },
  Z: {
    enumerable: true,
    get: () => _x14
  },
  G: {
    enumerable: true,
    get: () => _x15
  },
  H: {
    enumerable: true,
    get: () => _x16
  },
  k: {
    enumerable: true,
    get: () => _x17
  },
  J: {
    enumerable: true,
    get: () => _x18
  },
  i: {
    enumerable: true,
    get: () => _x19
  },
  P: {
    enumerable: true,
    get: () => _x20
  },
  f: {
    enumerable: true,
    get: () => _x21
  },
  t: {
    enumerable: true,
    get: () => _x22
  },
  m: {
    enumerable: true,
    get: () => _x23
  },
  j: {
    enumerable: true,
    get: () => _x24
  },
  N: {
    enumerable: true,
    get: () => _x25
  },
  T: {
    enumerable: true,
    get: () => _x26
  },
  L: {
    enumerable: true,
    get: () => _x27
  },
  B: {
    enumerable: true,
    get: () => _x28
  }
});
