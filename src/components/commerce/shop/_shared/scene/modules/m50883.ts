// @ts-nocheck -- mechanical port of stripe.press modules 50883, 76765 (book rects and the scrolling flag),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import * as m32369 from "../lib/three-core";

export const m50883 = {};
export const m76765 = {};

var t = m32369;
let r = new WeakMap();
function n(e) {
  let t;
  let n = typeof (t = typeof document !== "undefined" ? document.timeline?.currentTime : null) == "number" ? t : performance.now();
  let i = r.get(e);
  if (!i || i.t !== n) {
    let t = e.getBoundingClientRect();
    i = {
      t: n,
      top: t.top,
      bottom: t.bottom,
      height: t.height,
      left: t.left,
      width: t.width
    };
    r.set(e, i);
  }
  return i;
}
const _x = n;
const _x2 = function (e) {
  return n(e).top;
};
Object.defineProperties(m76765, {
  Z: {
    enumerable: true,
    get: () => _x
  },
  _: {
    enumerable: true,
    get: () => _x2
  }
});
let i = {
  current: new Map()
};
let o = new t.cE();
function a(e, r, i, a) {
  let s = a?.samplesPerMesh ?? 10;
  let l = a?.maxSamples ?? 1024;
  let c = a?.canvasRect ?? n(i);
  if (c.width < 1 || c.height < 1) {
    return null;
  }
  e.updateWorldMatrix(true, false);
  e.updateMatrixWorld(true);
  let h = Infinity;
  let d = Infinity;
  let u = -Infinity;
  let m = -Infinity;
  let f = 0;
  e.traverseVisible(e => {
    if (!e.isMesh) {
      return;
    }
    let n = e.geometry;
    let i = n?.attributes?.position;
    if (!i || i.count <= 0) {
      return;
    }
    let a = e instanceof t.mN && n.attributes.skinIndex && n.attributes.skinWeight ? e : null;
    if (a) {
      a.skeleton.update();
    }
    let p = i.count;
    let g = Math.max(1, Math.ceil(p / s));
    for (let t = 0; t < p && f < l; t += g) {
      o.fromBufferAttribute(i, t);
      if (a) {
        a.applyBoneTransform(t, o);
        o.applyMatrix4(a.matrixWorld);
      } else {
        o.applyMatrix4(e.matrixWorld);
      }
      o.project(r);
      if (!Number.isFinite(o.x) || Math.abs(o.x) > 100 || Math.abs(o.y) > 100) {
        continue;
      }
      let n = (o.x * 0.5 + 0.5) * c.width + c.left;
      let s = (-(o.y * 0.5) + 0.5) * c.height + c.top;
      if (n < h) {
        h = n;
      }
      if (s < d) {
        d = s;
      }
      if (n > u) {
        u = n;
      }
      if (s > m) {
        m = s;
      }
      f += 1;
    }
  });
  if (f === 0 || h === Infinity) {
    return null;
  } else {
    return {
      leftPx: h,
      topPx: d,
      widthPx: u - h,
      heightPx: m - d
    };
  }
}
const _x3 = {
  current: false
};
const _x4 = i;
const _x5 = {
  current: 0
};
const _x6 = {
  current: false
};
const _x7 = {
  current: null
};
const _x8 = a;
const _x9 = function (e, t, r, n) {
  let i = e.position.z;
  let o = null;
  for (let i = 0; i < n.length; i += 1) {
    e.position.z = n[i];
    o = function (e, t) {
      if (!e) {
        return t;
      }
      if (!t) {
        return e;
      }
      let r = Math.min(e.leftPx, t.leftPx);
      let n = Math.min(e.topPx, t.topPx);
      return {
        leftPx: r,
        topPx: n,
        widthPx: Math.max(e.leftPx + e.widthPx, t.leftPx + t.widthPx) - r,
        heightPx: Math.max(e.topPx + e.heightPx, t.topPx + t.heightPx) - n
      };
    }(o, a(e, t, r));
  }
  e.position.z = i;
  e.updateWorldMatrix(true, false);
  e.updateMatrixWorld(true);
  return o;
};
const _x0 = function (e, t, r, i, a) {
  let s = n(a);
  if (s.width < 1 || s.height < 1) {
    return null;
  }
  e.updateWorldMatrix(true, false);
  let l = Infinity;
  let c = Infinity;
  let h = -Infinity;
  let d = -Infinity;
  let u = false;
  for (let n = 0; n < 8; n += 1) {
    o.set(n & 1 ? r.x : t.x, n & 2 ? r.y : t.y, n & 4 ? r.z : t.z);
    o.applyMatrix4(e.matrixWorld).project(i);
    if (!Number.isFinite(o.x) || !Number.isFinite(o.y)) {
      continue;
    }
    let a = (o.x * 0.5 + 0.5) * s.width + s.left;
    let m = (-(o.y * 0.5) + 0.5) * s.height + s.top;
    if (a < l) {
      l = a;
    }
    if (m < c) {
      c = m;
    }
    if (a > h) {
      h = a;
    }
    if (m > d) {
      d = m;
    }
    u = true;
  }
  if (u) {
    return {
      leftPx: l,
      topPx: c,
      widthPx: h - l,
      heightPx: d - c
    };
  } else {
    return null;
  }
};
const _x1 = {
  current: null
};
const _x10 = {
  current: null
};
Object.defineProperties(m50883, {
  o: {
    enumerable: true,
    get: () => _x3
  },
  i: {
    enumerable: true,
    get: () => _x4
  },
  d: {
    enumerable: true,
    get: () => _x5
  },
  R: {
    enumerable: true,
    get: () => _x6
  },
  c: {
    enumerable: true,
    get: () => _x7
  },
  E: {
    enumerable: true,
    get: () => _x8
  },
  s: {
    enumerable: true,
    get: () => _x9
  },
  x: {
    enumerable: true,
    get: () => _x0
  },
  n: {
    enumerable: true,
    get: () => _x1
  },
  j: {
    enumerable: true,
    get: () => _x10
  }
});
