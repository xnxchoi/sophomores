// @ts-nocheck -- mechanical port of stripe.press module 94086 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { m60444 } from "./m60444";
import { m97967 } from "./m97967";

export const m94086 = {};

var t = m60444;
var r = m97967;
function n(e) {
  return e * 0.85;
}
let o = -(Math.tan(Math.PI * 35 / 360) * 94 * 0.05);
function a(e, t = 0.4) {
  return n(e) + t;
}
function i(e, t, r = 0) {
  return Math.max(0, t - 1) * a(e, r) + n(e);
}
let s = r.T;
function l({
  thickness: e,
  qty: t,
  zineQty: r = 0
}) {
  return (t > 0 ? i(e, t) : 0) + Math.max(0, r) * s;
}
function u(e) {
  if (e.length === 0) {
    return [];
  }
  let t = e.map(l);
  let r = o + (t.reduce((e, t) => e + t, 0) + (e.length - 1) * 0) / 2;
  let n = [];
  for (let o = 0; o < e.length; o += 1) {
    let a = t[o];
    r -= a / 2;
    n.push(r);
    r -= a / 2;
    if (o < e.length - 1) {
      r -= 0;
    }
  }
  return n;
}
const _x = o;
const _x2 = -45;
const _x3 = s;
const _x4 = 0.85;
const _x5 = 0.4;
const _x6 = function (e) {
  return (e >= 900) * 6.4;
};
const _x7 = function (e, t, r, n) {
  let o = r - (e.centerY - e.halfHeight);
  let a = n - (e.centerY + e.halfHeight);
  if (o > a) {
    return (r + n) / 2 - e.centerY;
  } else {
    return Math.max(o, Math.min(a, t));
  }
};
const _x8 = function (e, r, n) {
  let o = u(e);
  let a = [...o];
  let i = n == null ? e.map((e, t) => t) : (0, t.C)(e.map(e => e.catalogIndex), n).map(t => e.findIndex(e => e.catalogIndex === t));
  let s = Math.max(0, Math.min(e.length, r));
  let c = new Set(i.slice(0, s));
  if (n != null) {
    let t = e.findIndex(e => e.catalogIndex === n);
    if (t >= 0) {
      c.add(t);
    }
  } else if (s > 0) {
    let t = u(e.slice(0, s));
    let r = e.length - 1;
    let n = o[r] - l(e[r]) / 2;
    let i = t[s - 1] - l(e[s - 1]) / 2;
    t.forEach((e, t) => {
      a[t] = e + n - i;
    });
  }
  return {
    centers: a,
    finalCenters: o,
    revealOrder: i,
    revealedIndices: c
  };
};
const _x9 = function (e, t) {
  return Math.max(t, l(e) + 0);
};
const _x0 = i;
const _x1 = function (e, t, r = 0) {
  if (t <= 1) {
    return 0;
  } else {
    return (Math.floor((t - 1) / 2) - (t - 1) / 2) * a(e, r);
  }
};
const _x10 = function (e, t, r, n, o, a = 0) {
  return e + (t - (n + 6.68355)) / Math.max(0.001, t - o) * (r + a) - r;
};
const _x11 = function (e) {
  if (e <= 0.001) {
    return 0;
  }
  let t = Math.tan(Math.PI * 18 / 360) * 90 * 1.76;
  if (e <= t) {
    return 0;
  } else {
    return -((e / t - 1) * 90);
  }
};
const _x12 = l;
const _x13 = function (e, t) {
  let r = l(t) / 2;
  return {
    bookCenterY: e + r - (t.qty > 0 ? i(t.thickness, t.qty) : 0) / 2,
    zineCenterY: e - r + Math.max(0, t.zineQty ?? 0) * s / 2
  };
};
const _x14 = n;
const _x15 = function (e, t = 0.9375) {
  if (e.length === 0) {
    return [];
  }
  let r = e.map(n);
  let o = -(r.reduce((e, t) => e + t, 0) + (r.length - 1) * t) / 2;
  let a = [];
  for (let e = 0; e < r.length; e += 1) {
    a.push(o += r[e] / 2);
    o += r[e] / 2 + t;
  }
  return a;
};
const _x16 = a;
Object.defineProperties(m94086, {
  V: {
    enumerable: true,
    get: () => _x
  },
  v: {
    enumerable: true,
    get: () => _x2
  },
  s: {
    enumerable: true,
    get: () => _x3
  },
  i: {
    enumerable: true,
    get: () => _x4
  },
  G: {
    enumerable: true,
    get: () => _x5
  },
  o: {
    enumerable: true,
    get: () => _x6
  },
  X: {
    enumerable: true,
    get: () => _x7
  },
  t: {
    enumerable: true,
    get: () => _x8
  },
  L: {
    enumerable: true,
    get: () => _x9
  },
  y: {
    enumerable: true,
    get: () => _x0
  },
  B: {
    enumerable: true,
    get: () => _x1
  },
  H: {
    enumerable: true,
    get: () => _x10
  },
  m: {
    enumerable: true,
    get: () => _x11
  },
  M: {
    enumerable: true,
    get: () => _x12
  },
  f: {
    enumerable: true,
    get: () => _x13
  },
  F: {
    enumerable: true,
    get: () => _x14
  },
  c: {
    enumerable: true,
    get: () => _x15
  },
  C: {
    enumerable: true,
    get: () => _x16
  }
});
