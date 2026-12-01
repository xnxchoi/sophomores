// @ts-nocheck -- mechanical port of stripe.press module 68529 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.

export const m68529 = {};

let t = {
  current: {
    nonce: 0
  }
};
let r = new Set();
const _x = 3.08;
const _x2 = 2.5;
const _x3 = 1.2;
const _x4 = 0.25;
const _x5 = 7;
const _x6 = 28;
const _x7 = 0.8;
const _x8 = "/3d/charlieBalloon.glb";
const _x9 = 0.45;
const _x0 = 1.2;
const _x1 = 14;
const _x10 = -9;
const _x11 = 3;
const _x12 = 2.5;
const _x13 = -10;
const _x14 = 45;
const _x15 = 16758387;
const _x16 = [-0.8, 0.75, 0.45];
const _x17 = 1.4;
const _x18 = 0.12;
const _x19 = 9;
const _x20 = -20;
const _x21 = t;
const _x22 = function () {
  t.current = {
    nonce: t.current.nonce + 1
  };
  r.forEach(e => e());
};
const _x23 = function (e) {
  r.add(e);
  return () => {
    r.delete(e);
  };
};
Object.defineProperties(m68529, {
  q: {
    enumerable: true,
    get: () => _x
  },
  s: {
    enumerable: true,
    get: () => _x2
  },
  n: {
    enumerable: true,
    get: () => _x3
  },
  d: {
    enumerable: true,
    get: () => _x4
  },
  g: {
    enumerable: true,
    get: () => _x5
  },
  O: {
    enumerable: true,
    get: () => _x6
  },
  x: {
    enumerable: true,
    get: () => _x7
  },
  T: {
    enumerable: true,
    get: () => _x8
  },
  F: {
    enumerable: true,
    get: () => _x9
  },
  X: {
    enumerable: true,
    get: () => _x0
  },
  Y: {
    enumerable: true,
    get: () => _x1
  },
  I: {
    enumerable: true,
    get: () => _x10
  },
  P: {
    enumerable: true,
    get: () => _x11
  },
  Q: {
    enumerable: true,
    get: () => _x12
  },
  Z: {
    enumerable: true,
    get: () => _x13
  },
  V: {
    enumerable: true,
    get: () => _x14
  },
  J: {
    enumerable: true,
    get: () => _x15
  },
  _: {
    enumerable: true,
    get: () => _x16
  },
  v: {
    enumerable: true,
    get: () => _x17
  },
  t: {
    enumerable: true,
    get: () => _x18
  },
  w: {
    enumerable: true,
    get: () => _x19
  },
  a: {
    enumerable: true,
    get: () => _x20
  },
  $: {
    enumerable: true,
    get: () => _x21
  },
  W: {
    enumerable: true,
    get: () => _x22
  },
  y: {
    enumerable: true,
    get: () => _x23
  }
});
