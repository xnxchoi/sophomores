// @ts-nocheck -- mechanical port of stripe.press module 72646 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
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

export function m72646$(name) {
  switch (name) {
    case "$":
      return _x;
    case "p":
      return _x2;
    case "A":
      return _x3;
    case "o":
      return _x4;
    case "h":
      return _x5;
    case "C":
      return _x6;
    case "F":
      return _x7;
    case "X":
      return _x8;
    case "z":
      return _x9;
    case "g":
      return _x0;
    case "a":
      return _x1;
    case "_":
      return _x10;
    case "e":
      return _x11;
    case "O":
      return _x12;
    case "E":
      return _x13;
    case "Z":
      return _x14;
    case "G":
      return _x15;
    case "H":
      return _x16;
    case "k":
      return _x17;
    case "J":
      return _x18;
    case "i":
      return _x19;
    case "P":
      return _x20;
    case "f":
      return _x21;
    case "t":
      return _x22;
    case "m":
      return _x23;
    case "j":
      return _x24;
    case "N":
      return _x25;
    case "T":
      return _x26;
    case "L":
      return _x27;
    case "B":
      return _x28;
  }
  return undefined;
}

export const m72646 = __ns(m72646$);
