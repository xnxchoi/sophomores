// @ts-nocheck -- mechanical port of stripe.press modules 70841, 76805 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import * as m32369 from "../lib/three-core";
import { m50883$ } from "./m50883";
var t = m32369;
var r = __ns(m50883$);
let n = e => e * e * (3 - e * 2);
let a = e => 1 - (1 - e) * (1 - e) * (1 - e);
let i = false;
const _x = function () {
  let e = false;
  let l = false;
  let o = null;
  let s = 650;
  let u = n;
  let c = false;
  let d = new t.cE();
  let p = new t.cE();
  let h = new t.cE();
  return {
    remainingY(e) {
      if (o == null) {
        return 0;
      }
      let t = Math.min(1, Math.max(0, (e - o) / s));
      if (t === 1) {
        return 0;
      } else {
        return d.y * (1 - u(t));
      }
    },
    reset() {
      e = false;
      o = null;
    },
    debugState: () => o != null ? "m" : e ? "p" : "",
    markOffscreen(t) {
      e = true;
      l = t;
      o = null;
    },
    update(t, f, m, g, x, v, y, b, w = false) {
      if (!x) {
        e = false;
        o = null;
        return false;
      }
      if (!g || !t.visible) {
        let r = y ?? t.getWorldPosition(p).project(f).y;
        if (c = w && !i) {
          l = false;
        } else if (!e || Math.abs(r) > 1) {
          l = r > 0;
        }
        e = true;
        o = null;
        t.visible = false;
        return false;
      }
      if (w && !e) {
        i = true;
      }
      if (e) {
        let g = m.getBoundingClientRect();
        let x = (0, r.E)(t, f, m, {
          canvasRect: g
        });
        if (!x) {
          t.visible = false;
          return false;
        }
        e = false;
        s = c ? 1400 : 650;
        u = c ? a : n;
        if (c) {
          i = true;
        }
        c = false;
        if (x.topPx >= g.bottom || x.topPx + x.heightPx <= g.top) {
          return false;
        }
        d.set(0, 0, 0);
        let y = l ? g.top - 24 : g.bottom + 24;
        let w = l ? x.topPx + x.heightPx : x.topPx;
        let M = () => l ? w - y : y - w;
        for (let e = 0; e < 4 && (M() > 0 || b && e > 0 && M() < -0.5); e += 1) {
          t.getWorldPosition(p);
          p.project(f);
          h.copy(p);
          h.y -= (y - w) * 2 / g.height;
          p.unproject(f);
          h.unproject(f);
          t.parent?.worldToLocal(p);
          t.parent?.worldToLocal(h);
          h.sub(p);
          d.add(h);
          t.position.add(h);
          b?.(d.y);
          let e = (0, r.E)(t, f, m, {
            canvasRect: g
          });
          w = e ? e.topPx + (l ? e.heightPx : 0) : y;
        }
        t.position.sub(d);
        o = v;
      }
      if (o == null) {
        return false;
      }
      let M = Math.min(1, Math.max(0, (v - o) / s));
      if (M === 1) {
        o = null;
        return false;
      } else {
        t.position.addScaledVector(d, 1 - u(M));
        return true;
      }
    }
  };
};
const _x2 = function ({
  book: e,
  scene: r,
  camera: n,
  side: a,
  viewportHeight: i
}) {
  e.updateWorldMatrix(true, true);
  let l = new t.VQ();
  let o = new t.VQ();
  e.traverseVisible(e => {
    if (e.isMesh && e.geometry) {
      if (!e.geometry.boundingBox) {
        e.geometry.computeBoundingBox();
      }
      if (e.geometry.boundingBox) {
        l.union(o.copy(e.geometry.boundingBox).applyMatrix4(e.matrixWorld));
      }
    }
  });
  if (l.isEmpty()) {
    return null;
  }
  let s = [];
  let u = new Set();
  r.traverseVisible(e => {
    if ((e instanceof t.ya || e instanceof t.Ou) && e.castShadow && e.intensity > 0) {
      let r = e.getWorldPosition(new t.cE());
      let n = e instanceof t.ya ? e.target.getWorldPosition(new t.cE()).sub(r) : null;
      s.push({
        position: r,
        direction: n
      });
    }
    if (e.isMesh && e.receiveShadow && e.material instanceof t.r7) {
      u.add(e.getWorldPosition(new t.cE()).z);
    }
  });
  n.updateMatrixWorld();
  let c = new t.nd().multiplyMatrices(n.projectionMatrix, n.matrixWorldInverse);
  let d = new t.$i();
  let p = new t.$i(0, 1, 0, 0).applyMatrix4(c);
  let h = a * (1 + 24 / Math.max(1, i));
  let f = a > 0 ? -Infinity : Infinity;
  let m = (e, t = 1) => {
    d.set(e.x, e.y, e.z, 1).applyMatrix4(c);
    let r = (p.y - h * p.w) * t;
    if (Math.abs(r) < 1e-8) {
      return;
    }
    let n = (h * d.w - d.y) / r;
    f = a > 0 ? Math.max(f, n) : Math.min(f, n);
  };
  let g = new t.cE();
  let x = new t.cE();
  for (let e = 0; e < 8; e += 1) {
    g.set(e & 1 ? l.max.x : l.min.x, e & 2 ? l.max.y : l.min.y, e & 4 ? l.max.z : l.min.z);
    m(g);
    for (let t of s) {
      for (let e of u) {
        if (t.direction) {
          if (Math.abs(t.direction.z) < 1e-8) {
            continue;
          }
          let r = (e - g.z) / t.direction.z;
          if (r < 0) {
            continue;
          }
          m(x.copy(g).addScaledVector(t.direction, r));
        } else {
          let r = g.z - t.position.z;
          if (Math.abs(r) < 1e-8) {
            continue;
          }
          let n = (e - t.position.z) / r;
          if (n < 1) {
            continue;
          }
          m(x.copy(g).sub(t.position).multiplyScalar(n).add(t.position), n);
        }
      }
    }
  }
  if (Number.isFinite(f)) {
    return f;
  } else {
    return null;
  }
};

export function m70841$(name) {
  switch (name) {
    case "f":
      return _x;
  }
  return undefined;
}

export const m70841 = __ns(m70841$);

export function m76805$(name) {
  switch (name) {
    case "f":
      return _x2;
  }
  return undefined;
}

export const m76805 = __ns(m76805$);
