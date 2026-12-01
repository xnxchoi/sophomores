// @ts-nocheck -- mechanical port of stripe.press module 98203 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
let t = 1 / 30;
let r = Math.PI * -10 / 180;
function n(e, t, r) {
  e.x = 0;
  e.y = r;
  e.vx = -12;
  e.vy = 0;
  e.runS = 0;
  e.lastBounceVy = 0;
  e.started = true;
}
let o = {
  exitX: 45,
  maxRunS: 6
};
const _x = -12;
const _x2 = 0;
const _x3 = 0;
const _x4 = 0;
const _x5 = 0.75;
const _x6 = 0.6;
const _x7 = function () {
  return {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    runS: 0,
    lastBounceVy: 0,
    stepAccum: 0,
    started: false
  };
};
const _x8 = n;
const _x9 = function (e) {
  return r;
};
const _x0 = function (e, t) {
  return t + e.runS * 3;
};
const _x1 = function (e, r, i, a, s = o) {
  if (!e.started) {
    n(e, r, i);
    e.stepAccum = 0;
    return e;
  }
  e.stepAccum += a;
  let l = 0;
  while (e.stepAccum >= t && l < 4) {
    (function (e, r, o, i) {
      e.runS += t;
      e.vy -= t * 34;
      e.x += e.vx * t;
      e.y += e.vy * t;
      let a = false;
      if (e.y <= -11 && e.vy < 0) {
        let t;
        let n;
        e.y = -11;
        let o = Math.sqrt((0.7 + ((t = Math.sin(r * 127.1 + 311.7) * 43758.5453) - Math.floor(t)) * 0.7) * 1088);
        let i = e.lastBounceVy === 0 ? o : e.lastBounceVy * (0.74 + ((n = Math.sin(r * 53.7 + 97.1) * 43758.5453) - Math.floor(n)) * 0.1);
        e.lastBounceVy = i;
        e.vy = i;
        if (i < 4) {
          a = true;
        }
      }
      if (a || e.x < -i.exitX || e.runS > i.maxRunS) {
        n(e, r, o);
      }
    })(e, r, i, s);
    e.stepAccum -= t;
    l += 1;
  }
  if (e.stepAccum > t) {
    e.stepAccum = 0;
  }
  return e;
};

export function m98203$(name) {
  switch (name) {
    case "V":
      return _x;
    case "t":
      return _x2;
    case "z":
      return _x3;
    case "i":
      return _x4;
    case "m":
      return _x5;
    case "B":
      return _x6;
    case "f":
      return _x7;
    case "A":
      return _x8;
    case "k":
      return _x9;
    case "e":
      return _x0;
    case "q":
      return _x1;
  }
  return undefined;
}

export const m98203 = __ns(m98203$);
