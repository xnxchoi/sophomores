// @ts-nocheck -- mechanical port of stripe.press module 19592 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { m55946 } from "./m55946";

export const m19592 = {};

var t = m55946;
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
Object.defineProperties(m19592, {
  w: {
    enumerable: true,
    get: () => _x
  },
  T: {
    enumerable: true,
    get: () => _x2
  },
  x: {
    enumerable: true,
    get: () => _x3
  },
  V: {
    enumerable: true,
    get: () => _x4
  },
  G: {
    enumerable: true,
    get: () => _x5
  },
  X: {
    enumerable: true,
    get: () => _x6
  },
  O: {
    enumerable: true,
    get: () => _x7
  },
  c: {
    enumerable: true,
    get: () => _x8
  },
  U: {
    enumerable: true,
    get: () => _x9
  },
  Y: {
    enumerable: true,
    get: () => _x0
  },
  v: {
    enumerable: true,
    get: () => _x1
  },
  d: {
    enumerable: true,
    get: () => _x10
  },
  M: {
    enumerable: true,
    get: () => _x11
  },
  l: {
    enumerable: true,
    get: () => _x12
  },
  D: {
    enumerable: true,
    get: () => _x13
  },
  E: {
    enumerable: true,
    get: () => _x14
  }
});
