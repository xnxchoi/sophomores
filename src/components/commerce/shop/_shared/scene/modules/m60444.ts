// @ts-nocheck -- mechanical port of stripe.press module 60444 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { m72646 } from "./m72646";

export const m60444 = {};

var t = m72646;
let r = {
  bookSettled: t.e,
  sourceLeadMs: 800,
  bookMotionMs: t.e,
  staggerMs: 150,
  textureWaitMs: 2500
};
function n(e, t) {
  return [...e.filter(e => e === t), ...e.filter(e => e < t).sort((e, t) => t - e), ...e.filter(e => e > t).sort((e, t) => e - t)];
}
const _x = r;
const _x2 = function (e, n, o, a) {
  let i = Math.min(o.fromShelf && e.elapsedMs < t.g ? t.z : Infinity, Math.max(0, n - e.lastTickMs));
  let s = {
    ...e,
    elapsedMs: e.elapsedMs + i,
    lastTickMs: n
  };
  let l = o.bookOrder[e.nextBook];
  if (l == null) {
    return s;
  }
  let u = e.bookStartsMs[o.bookOrder[e.nextBook - 1]];
  let c = u == null ? o.fromShelf ? t.g : o.visibleBookIndices.length === 0 ? t.h : r.sourceLeadMs : u + r.staggerMs;
  if (s.elapsedMs < c) {
    return s;
  }
  if (!a.has(l)) {
    let t = e.waitingSinceMs ?? n;
    if (n - t < r.textureWaitMs) {
      return {
        ...s,
        waitingSinceMs: t
      };
    }
  }
  return {
    ...s,
    waitingSinceMs: null,
    nextBook: e.nextBook + 1,
    bookStartsMs: {
      ...e.bookStartsMs,
      [l]: s.elapsedMs
    }
  };
};
const _x3 = n;
const _x4 = function (e, n, o) {
  if (e.visibleBookIndices.includes(n) || !e.bookOrder.includes(n)) {
    return null;
  }
  let a = o?.bookStartsMs[n];
  if (a == null) {
    return 0;
  }
  let i = (o.elapsedMs - a) / r.bookMotionMs;
  return (0, t.B)(i);
};
const _x5 = function (e, t, r, n, o) {
  if (t === e.bookIndex || e.visibleBookIndices.includes(t) || !e.bookOrder.includes(t)) {
    return null;
  } else if (e.bookIndex != null && t < e.bookIndex) {
    return Math.max(r, n) + o;
  } else {
    return Math.min(r, -n) - o;
  }
};
const _x6 = function (e, t) {
  return {
    elapsedMs: 0,
    lastTickMs: t,
    waitingSinceMs: null,
    nextBook: e.visibleBookIndices.length,
    bookStartsMs: {}
  };
};
const _x7 = function (e, t, r = e == null ? [] : [e], o = false) {
  if (t.length === 0 && !o) {
    return null;
  }
  let a = !o && e != null && t.includes(e) ? e : null;
  let i = a == null ? [...t].sort((e, t) => e - t) : n(t, a);
  let s = o ? [] : i.filter(e => e === a || r.includes(e));
  return {
    bookIndex: a,
    bookOrder: [...s, ...i.filter(e => !s.includes(e))],
    visibleBookIndices: s,
    ...(o ? {
      fromShelf: true
    } : {})
  };
};
const _x8 = function (e, n, o = null) {
  let a = n?.fromShelf ? t.g : 0;
  let i = n && o ? o.bookStartsMs[n.bookOrder[n.bookOrder.length - 1]] : undefined;
  let s = i == null ? a + t.C : i + r.bookMotionMs;
  let l = n?.fromShelf ? +(e >= a) : (0, t.L)(e / t.h);
  return {
    panel: (0, t.B)(e / t.X),
    page: (0, t.T)(e / t.F),
    bookSlide: n?.fromShelf ? +(e >= a) : n && n.visibleBookIndices.length !== 0 ? (0, t.B)(e / t.A) : l,
    nonCartSlide: l,
    layout: (0, t.T)((e - a) / t.e),
    shelfSlide: n?.fromShelf && e < a ? (0, t.L)(e / a) : null,
    done: e >= s && (!n || o != null && o.nextBook >= n.bookOrder.length)
  };
};
const _x9 = function (e, t, r, n) {
  return e.map(e => {
    let t = Math.max(0, Math.min(r, e.leftPx + e.widthPx) - Math.max(0, e.leftPx));
    let o = Math.max(0, Math.min(n, e.topPx + e.heightPx) - Math.max(0, e.topPx));
    return {
      index: e.index,
      area: t * o
    };
  }).filter(({
    area: e
  }) => e > 0).sort((e, r) => e.index === t ? -1 : r.index === t ? 1 : r.area - e.area).map(({
    index: e
  }) => e);
};
Object.defineProperties(m60444, {
  m: {
    enumerable: true,
    get: () => _x
  },
  W: {
    enumerable: true,
    get: () => _x2
  },
  C: {
    enumerable: true,
    get: () => _x3
  },
  x: {
    enumerable: true,
    get: () => _x4
  },
  P: {
    enumerable: true,
    get: () => _x5
  },
  B: {
    enumerable: true,
    get: () => _x6
  },
  k: {
    enumerable: true,
    get: () => _x7
  },
  s: {
    enumerable: true,
    get: () => _x8
  },
  t: {
    enumerable: true,
    get: () => _x9
  }
});
