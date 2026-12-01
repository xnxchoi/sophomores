// @ts-nocheck -- mechanical port of stripe.press module 19592 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import { m55946$ } from "./m55946";
var t = __ns(m55946$);
let A = [{
  front: "/images/home/p1.jpg",
  back: "/images/home/p2.jpg"
}, {
  front: "/images/home/p3.jpg",
  back: "/images/home/p4.jpg"
}, {
  front: "/images/home/p5.jpg",
  back: "/images/home/p6.jpg"
}];
let a = [...A, ...A, ...A, A[0]];
let i = a.length;
function o(e) {
  let A = [];
  for (let a = 0; a < e.length; a += 2) {
    A.push({
      front: (0, t.A)(e[a]),
      back: a + 1 < e.length ? (0, t.A)(e[a + 1]) : "#f8f4ea"
    });
  }
  return A;
}
function r(e) {
  if (e) {
    return Math.max(1, Math.ceil(e / 2));
  } else {
    return 120;
  }
}
const _x = 6;
const _x2 = 2;
const _x3 = 0.0035;
const _x4 = 21.45;
const _x5 = 0;
const _x6 = a;
const _x7 = 0.0234;
const _x8 = 15.6;
const _x9 = i;
const _x0 = function () {
  return {
    phase: "idle",
    side: "right",
    gatherPx: 0,
    countLocked: false,
    turnAngle: 0,
    commit: false,
    busy: false,
    fixedCount: null,
    hover: false,
    pickEdge: null,
    regrab: null
  };
};
const _x1 = function (e, t) {
  let A = Math.ceil(e / 2);
  let a = e => String(e).padStart(3, "0");
  let i = [];
  for (let o = 1; o <= A; o++) {
    let A = o * 2 - 1;
    let r = o * 2;
    i.push({
      front: `${t}${a(A)}.jpg`,
      back: r <= e ? `${t}${a(r)}.jpg` : "#f8f4ea"
    });
  }
  return i;
};
const _x10 = o;
const _x11 = {
  current: {
    split: 0,
    ms: -Infinity
  }
};
const _x12 = function (e, t, A) {
  let a = Math.max(0, Math.min(Math.max(0, e.length - A), t - 2));
  let i = [];
  for (let t = a; t < a + A; t++) {
    let A = e[t];
    if (A) {
      if (A.front && !A.front.startsWith("#")) {
        i.push(A.front);
      }
      if (A.back && !A.back.startsWith("#")) {
        i.push(A.back);
      }
    }
  }
  return i;
};
const _x13 = function (e, t) {
  if (!t || t.length === 0) {
    return {};
  }
  let A = o(t);
  let a = Math.floor((r(e) - 1) / 2);
  return {
    front: A[Math.min(A.length - 1, a)]?.front,
    back: A[Math.max(0, a - 1)]?.back
  };
};
const _x14 = r;

export function m19592$(name) {
  switch (name) {
    case "w":
      return _x;
    case "T":
      return _x2;
    case "x":
      return _x3;
    case "V":
      return _x4;
    case "G":
      return _x5;
    case "X":
      return _x6;
    case "O":
      return _x7;
    case "c":
      return _x8;
    case "U":
      return _x9;
    case "Y":
      return _x0;
    case "v":
      return _x1;
    case "d":
      return _x10;
    case "M":
      return _x11;
    case "l":
      return _x12;
    case "D":
      return _x13;
    case "E":
      return _x14;
  }
  return undefined;
}

export const m19592 = __ns(m19592$);
