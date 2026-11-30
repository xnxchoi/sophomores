// @ts-nocheck -- mechanical port of stripe.press module 50883 (book rects and scrolling flag), unminified with webcrack; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import * as m32369 from "three";

var t = Object.assign({}, m32369, {
  cE: m32369.cE || m32369.Vector3,
  mN: m32369.mN || m32369.SkinnedMesh,
  as: m32369.as || m32369.Quaternion,
  FS: m32369.FS || m32369.Euler,
  nd: m32369.nd || m32369.Matrix4,
  VQ: m32369.VQ || m32369.Box3,
});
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

const __x0 = {
  current: false
};
export { __x0 as o };
const __x1 = i;
export { __x1 as i };
const __x2 = {
  current: 0
};
export { __x2 as d };
const __x3 = {
  current: false
};
export { __x3 as R };
const __x4 = {
  current: null
};
export { __x4 as c };
const __x5 = a;
export { __x5 as E };
const __x6 = function (e, t, r, n) {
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
export { __x6 as s };
const __x7 = function (e, t, r, i, a) {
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
export { __x7 as x };
const __x8 = {
  current: null
};
export { __x8 as n };
const __x9 = {
  current: null
};
export { __x9 as j };
