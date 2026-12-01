// @ts-nocheck -- mechanical port of stripe.press modules 73726, 45610 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import * as m32369 from "../lib/three-core";

export const m73726 = {};
export const m45610 = {};

var t = m32369;
const _x = "pressStaticPageStack";
const _x2 = function (e, t, A) {
  e.quaternion.copy(t.quaternion).invert().multiply(A);
};
const _x3 = function (e) {
  return e?.userData?.pressEdgeArtMap;
};
const _x4 = function (e) {
  let A = e.userData?.pressLookInsideHostRestQuat;
  if (A instanceof t.as) {
    return A;
  } else {
    return null;
  }
};
const _x5 = function (e) {
  return e?.userData?.pressTintedLeaves;
};
Object.defineProperties(m73726, {
  y: {
    enumerable: true,
    get: () => _x
  },
  M: {
    enumerable: true,
    get: () => _x2
  },
  P: {
    enumerable: true,
    get: () => _x3
  },
  Q: {
    enumerable: true,
    get: () => _x4
  },
  N: {
    enumerable: true,
    get: () => _x5
  }
});
let A = new t.cE();
let a = new t.cE();
let i = new t.cE();
let o = new t.cE();
let r = new t.as();
let n = "detailBoundarySkip";
function l(e, t, A) {
  e.updateWorldMatrix(true, true);
  let a = Infinity;
  let i = -Infinity;
  let r = e => {
    if (!e.visible || e.userData[n]) {
      return;
    }
    let l = e.isMesh ? e.geometry : undefined;
    if (l) {
      if (!l.boundingBox) {
        l.computeBoundingBox();
      }
      let r = l.boundingBox;
      if (r && !r.isEmpty()) {
        for (let n = 0; n < 8; n += 1) {
          o.set(n & 1 ? r.max.x : r.min.x, n & 2 ? r.max.y : r.min.y, n & 4 ? r.max.z : r.min.z);
          o.applyMatrix4(e.matrixWorld).project(t);
          if (!Number.isFinite(o.y) || Math.abs(o.y) > 100) {
            continue;
          }
          let l = (-(o.y * 0.5) + 0.5) * A.height + A.top;
          if (l < a) {
            a = l;
          }
          if (l > i) {
            i = l;
          }
        }
      }
    }
    for (let t of e.children) {
      r(t);
    }
  };
  r(e);
  if (Number.isFinite(a)) {
    return {
      top: a,
      bottom: i
    };
  } else {
    return null;
  }
}
let s = new t.cE();
let g = new t.cE();
const _x6 = n;
const _x7 = function (e, t, o, n, s, g) {
  let u = o.getBoundingClientRect();
  if (!Number.isFinite(n) || u.height <= 0 || n <= u.top) {
    s?.offset.set(0, 0, 0);
    return false;
  }
  if (n + 24 >= u.bottom) {
    e.visible = false;
    return true;
  }
  if (s?.hold) {
    e.position.add(s.offset);
    return true;
  }
  i.copy(e.position);
  let c = g?.node && Math.abs(g.node.quaternion.dot(g.quaternion)) < 0.999999999 ? g.node : null;
  if (c) {
    r.copy(c.quaternion);
    c.quaternion.copy(g.quaternion);
  }
  for (let i = 0; i < 2; i += 1) {
    let i = l(e, t, u)?.top ?? null;
    if (i == null || i >= n + 24) {
      break;
    }
    let o = n + 24 - i;
    e.getWorldPosition(A);
    A.project(t);
    a.copy(A);
    a.y -= o * 2 / u.height;
    A.unproject(t);
    a.unproject(t);
    e.parent?.worldToLocal(A);
    e.parent?.worldToLocal(a);
    e.position.add(a.sub(A));
  }
  if (c) {
    c.quaternion.copy(r);
    e.updateWorldMatrix(false, true);
  }
  s?.offset.copy(e.position).sub(i);
  return true;
};
const _x8 = l;
const _x9 = function (e, t) {
  let A = -Infinity;
  let a = e => {
    if (!e.visible || e.userData[n]) {
      return;
    }
    let t = e.isMesh ? e.geometry : undefined;
    if (t) {
      if (!t.boundingBox) {
        t.computeBoundingBox();
      }
      let a = t.boundingBox;
      if (a && !a.isEmpty()) {
        for (let t = 0; t < 8; t += 1) {
          o.set(t & 1 ? a.max.x : a.min.x, t & 2 ? a.max.y : a.min.y, t & 4 ? a.max.z : a.min.z);
          o.applyMatrix4(e.matrixWorld);
          if (o.y > A) {
            A = o.y;
          }
        }
      }
    }
    for (let t of e.children) {
      a(t);
    }
  };
  a(e);
  if (!Number.isFinite(A)) {
    return null;
  }
  t.matrixWorld.decompose(s, r, g);
  let i = Math.abs(g.y);
  if (i > 0.000001) {
    return (A - s.y) / i;
  } else {
    return null;
  }
};
Object.defineProperties(m45610, {
  N: {
    enumerable: true,
    get: () => _x6
  },
  q: {
    enumerable: true,
    get: () => _x7
  },
  B: {
    enumerable: true,
    get: () => _x8
  },
  _: {
    enumerable: true,
    get: () => _x9
  }
});
