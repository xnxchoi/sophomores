// @ts-nocheck -- mechanical port of stripe.press module 11899 (spine slots),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import * as m32369 from "../lib/three-core";
import * as m67168 from "../catalogue";
import * as m50016 from "../hub";
import { m94086 } from "./m94086";

export const m11899 = {};

var t = m32369;
var r = m67168;
var a = m50016;
var o = m94086;
let n = new t.as().setFromEuler(new t.FS(0, -Math.PI / 2, 0));
let i = new t.as();
let s = r.J;
let l = a.spineDisplayOrder;
let c = (() => {
  let e = e => r.I.findIndex(t => t.material.slug === e);
  let t = e("the-art-of-doing-science-and-engineering");
  let o = e("origins-of-efficiency");
  let n = e("poor-charlies-almanack");
  let i = e("nomad-letters");
  let s = a.spineDisplayOrder.filter(e => e !== t && e !== i);
  let l = [];
  for (let e of s) {
    l.push(e);
    if (e === n) {
      l.push(t);
    }
  }
  if (o >= 0 && n >= 0) {
    return l;
  } else {
    return a.spineDisplayOrder;
  }
})();
let u = r.I.map(e => (0, o.F)(e.material.material.thickness));
let p = a.SPINE_COVERFLOW_WIDTH_WORLD * (0, a.spineCoverflowWidthScale)();
let f = a.BROWSE_PLANE_Z - (54 - a.BROWSE_PLANE_Z) * (1 / a.SPINE_SHELF_BOOK_SCALE - 1) * a.SPINE_SHELF_CLOSER_FACTOR;
function h(e, t, r, a = 0) {
  let o = e.displayOf[r] ?? -1;
  let n = 0;
  for (let i of e.order) {
    if (i === r) {
      continue;
    }
    let s = t[i] ?? 0;
    if (s <= 0) {
      continue;
    }
    let l = ((p - (u[i] ?? 0)) * 0.5 + a) * s;
    n += o > (e.displayOf[i] ?? -1) ? l : -l;
  }
  return n;
}
function d(e, t) {
  let r = (u[t] ?? 0) * 0.5;
  return r + (p * 0.5 - r) * (e[t] ?? 0);
}
const _x = c;
const _x2 = n;
const _x3 = p;
const _x4 = s;
const _x5 = u;
const _x6 = f;
const _x7 = 54;
const _x8 = 0.2;
const _x9 = l;
const _x0 = function (e, t) {
  let r = Math.PI / 2 * Math.max(0, e) ** t;
  let a = u[s] ?? 0;
  return Math.max(0, Math.min(1, (a * Math.abs(Math.cos(r)) + p * Math.abs(Math.sin(r)) - a) / Math.max(0.001, p - a)));
};
const _x1 = function (e, t, r) {
  return e.order.map(o => {
    let l = Math.max(0, Math.min(1, t.poseYaws[o] ?? 0));
    let c = o === s ? l : Math.max(0, Math.min(1, t.yaws[o] ?? 0));
    let u = i.clone().slerp(n, l ** r.lagExp);
    return {
      index: o,
      x: (e.slotX[o] ?? 0) + h(e, t.yaws, o, r.slotNudge) + t.offset,
      y: r.seatY + r.faceOutLift * c,
      z: f + (0, a.spineCoverflowZ)(c, 1) - r.faceOutPushZ * c,
      quaternion: u,
      faceOut: c
    };
  });
};
const _x10 = function (e = l) {
  let t = (0, o.c)(e.map(e => r.I[e].material.material.thickness));
  let a = Array(r.I.length).fill(0);
  let n = Array(r.I.length).fill(-1);
  e.forEach((e, r) => {
    a[e] = t[r];
    n[e] = r;
  });
  let i = a[s] ?? 0;
  return {
    order: e,
    displayOf: n,
    slotX: a.map(e => e - i)
  };
};
const _x11 = function (e, t, r, o, n) {
  let i = e.order[0];
  let s = e.order[e.order.length - 1];
  let l = (e.slotX[i] ?? 0) + h(e, t, i) - d(t, i);
  let c = (e.slotX[s] ?? 0) + h(e, t, s) + d(t, s);
  let p = (u[i] ?? 0) * a.SPINE_ROW_EDGE_GAP_SPINES + a.SPINE_ROW_EDGE_GAP_EXTRA_WORLD;
  let f = (u[s] ?? 0) * a.SPINE_ROW_EDGE_GAP_SPINES + a.SPINE_ROW_EDGE_GAP_EXTRA_WORLD;
  let m = o + p - l;
  let g = n - f - c;
  let w = -(e.slotX[r] ?? 0);
  let E = g > m ? (g + m) / 2 : Math.max(g, Math.min(m, w));
  return {
    target: E,
    atEdge: Math.abs(E - w) > 0.0001
  };
};
const _x12 = function (e, t, r) {
  let n = o.V + -2.2;
  let i = 54 - a.BROWSE_PLANE_Z;
  let s = i * 2 * Math.tan(r / 2 * Math.PI / 180);
  let l = (54 - f) / i * (s / e);
  return n - (0, a.spineRowSeatTrimPx)(t, false) * l;
};
Object.defineProperties(m11899, {
  t: {
    enumerable: true,
    get: () => _x
  },
  f: {
    enumerable: true,
    get: () => _x2
  },
  O: {
    enumerable: true,
    get: () => _x3
  },
  g: {
    enumerable: true,
    get: () => _x4
  },
  n: {
    enumerable: true,
    get: () => _x5
  },
  u: {
    enumerable: true,
    get: () => _x6
  },
  M: {
    enumerable: true,
    get: () => _x7
  },
  N: {
    enumerable: true,
    get: () => _x8
  },
  o: {
    enumerable: true,
    get: () => _x9
  },
  R: {
    enumerable: true,
    get: () => _x0
  },
  x: {
    enumerable: true,
    get: () => _x1
  },
  h: {
    enumerable: true,
    get: () => _x10
  },
  L: {
    enumerable: true,
    get: () => _x11
  },
  I: {
    enumerable: true,
    get: () => _x12
  }
});
