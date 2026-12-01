// @ts-nocheck -- mechanical port of stripe.press module 3055 (their scroll-velocity sampler), cut from the factory it
// shared with drei's Html (65675, imported from drei); typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import * as m91788 from "react";
var o = m91788;
let B = {
  fast: 3,
  slow: 1.5,
  holdMs: 160
};
function E(e, t, A = B) {
  let {
    fast: a,
    slow: i,
    holdMs: o
  } = A;
  let r = e;
  let n = t;
  let l = false;
  let s = null;
  return {
    sample(e, t, A) {
      let g = Math.abs(e - r);
      if (g === 0) {
        return l;
      }
      let u = g * 1000 / Math.max(8, Math.min(100, t - n)) / Math.max(1, A);
      r = e;
      n = t;
      if (u >= a) {
        l = true;
        s = null;
      } else if (l) {
        if (u <= i) {
          s ??= t;
        } else {
          s = null;
        }
        if (s != null && t - s >= o) {
          l = false;
        }
      }
      return l;
    },
    settle: () => {
      s = null;
      return l = false;
    }
  };
}
let v = false;
let Q = new Set();
function y(e) {
  if (e !== v) {
    v = e;
    Q.forEach(e => e());
  }
}
const _x2 = E;
const _x3 = () => v;
const _x4 = function () {
  (0, o.useEffect)(() => function (e) {
    Q.add(e);
    if (Q.size === 1) {
      let e = E(window.scrollY, performance.now());
      let A = 0;
      let a = () => {
        y(e.sample(window.scrollY, performance.now(), window.innerHeight));
        window.clearTimeout(A);
        A = window.setTimeout(() => {
          y(e.settle());
        }, 160);
      };
      window.addEventListener("scroll", a, {
        passive: true
      });
      t = () => {
        window.removeEventListener("scroll", a);
        window.clearTimeout(A);
        v = false;
      };
    }
    return () => {
      Q.delete(e);
      if (Q.size === 0) {
        t?.();
        t = undefined;
      }
    };
  }(() => {}), []);
};

export function m3055$(name) {
  switch (name) {
    case "W":
      return _x2;
    case "N":
      return _x3;
    case "H":
      return _x4;
  }
  return undefined;
}

export const m3055 = __ns(m3055$);
