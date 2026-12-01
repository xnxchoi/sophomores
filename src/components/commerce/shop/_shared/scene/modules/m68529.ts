// @ts-nocheck -- mechanical port of stripe.press module 68529 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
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

export function m68529$(name) {
  switch (name) {
    case "q":
      return _x;
    case "s":
      return _x2;
    case "n":
      return _x3;
    case "d":
      return _x4;
    case "g":
      return _x5;
    case "O":
      return _x6;
    case "x":
      return _x7;
    case "T":
      return _x8;
    case "F":
      return _x9;
    case "X":
      return _x0;
    case "Y":
      return _x1;
    case "I":
      return _x10;
    case "P":
      return _x11;
    case "Q":
      return _x12;
    case "Z":
      return _x13;
    case "V":
      return _x14;
    case "J":
      return _x15;
    case "_":
      return _x16;
    case "v":
      return _x17;
    case "t":
      return _x18;
    case "w":
      return _x19;
    case "a":
      return _x20;
    case "$":
      return _x21;
    case "W":
      return _x22;
    case "y":
      return _x23;
  }
  return undefined;
}

export const m68529 = __ns(m68529$);
