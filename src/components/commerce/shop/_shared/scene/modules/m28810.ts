// @ts-nocheck -- mechanical port of stripe.press module 28810 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import * as m32369 from "../lib/three-core";
import * as m91788 from "react";
import { m55946$ } from "./m55946";
var t = m32369;
var A = m91788;
var a = __ns(m55946$);
let i = new Map();
let o = new t.H5();
let r = new Set(["/assets/three/book/shared/blank.png"]);
function n(e) {
  let t = e?.image;
  if (t?.width && t?.height) {
    return t.width * t.height * 4 * (e.generateMipmaps ? 4 / 3 : 1);
  } else {
    return 0;
  }
}
let l = false;
function s() {
  if (!l) {
    l = true;
    setTimeout(() => {
      l = false;
      (function () {
        let e = (0, a.k)() ? 100663296 : 536870912;
        let t = 0;
        for (let e of i.values()) {
          t += n(e.texture);
        }
        if (t <= e) {
          return;
        }
        let A = performance.now();
        for (let [a, o] of [...i].filter(([e, t]) => t.refs === 0 && t.texture != null && !r.has(e) && !e.startsWith("data:") && A - t.lastUsed > 2000).sort((e, t) => e[1].lastUsed - t[1].lastUsed)) {
          if (t <= e) {
            break;
          }
          t -= n(o.texture);
          o.texture.dispose();
          i.delete(a);
        }
      })();
    }, 0);
  }
}
function g(e) {
  let A = i.get(e);
  if (!A) {
    let r = {
      texture: null,
      refs: 0,
      lastUsed: performance.now(),
      promise: null
    };
    r.promise = new Promise((A, i) => {
      o.load(e, e => {
        let i;
        i = (0, a.k)();
        e.colorSpace = t.nj;
        e.minFilter = i ? t.VV : t.Q4;
        e.magFilter = t.VV;
        e.generateMipmaps = !i;
        e.anisotropy = i ? 1 : 8;
        e.needsUpdate = true;
        r.texture = e;
        r.lastUsed = performance.now();
        s();
        A(e);
      }, undefined, t => {
        r.error = Error(`Could not load ${e}: ${t?.message ?? t}`);
        i(r.error);
      });
    });
    r.promise.catch(() => {});
    i.set(e, r);
    A = r;
  }
  A.lastUsed = performance.now();
  return A;
}
function u(e) {
  let t = g(e);
  t.refs += 1;
  let A = false;
  return () => {
    if (!A) {
      A = true;
      t.refs -= 1;
      t.lastUsed = performance.now();
      s();
    }
  };
}
function c(e) {
  let t = g(e);
  if (t.texture) {
    return t.texture;
  }
  if (t.error) {
    throw t.error;
  }
  throw t.promise;
}
const _x = function (e) {
  return i.get(e)?.texture != null;
};
const _x2 = function (e, t) {
  let A = g(e);
  if (t) {
    if (A.texture) {
      t(A.texture);
    } else {
      A.promise.then(t, () => {});
    }
  }
};
const _x3 = u;
const _x4 = function (e, t) {
  let a = c(e);
  let i = c(t);
  (0, A.useEffect)(() => {
    let A = u(e);
    let a = u(t);
    return () => {
      A();
      a();
    };
  }, [e, t]);
  return (0, A.useMemo)(() => ({
    pageFront: a,
    pageBack: i
  }), [a, i]);
};

export function m28810$(name) {
  switch (name) {
    case "g":
      return _x;
    case "o":
      return _x2;
    case "p":
      return _x3;
    case "x":
      return _x4;
  }
  return undefined;
}

export const m28810 = __ns(m28810$);
