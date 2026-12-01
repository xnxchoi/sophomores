// @ts-nocheck -- mechanical port of stripe.press module 72889 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import * as m91788 from "react";
import * as m32369 from "../lib/three-core";
import * as m92381 from "../lib/r3f-use-three";
import * as m77964 from "../lib/r3f-use-loader";
var t = m91788;
var r = m32369;
var n = m92381;
var o = m77964;
let a = e => e === Object(e) && !Array.isArray(e) && typeof e != "function";
function i(e, i) {
  let s = (0, n.f)(e => e.gl);
  let l = (0, o.f)(r.H5, a(e) ? Object.values(e) : e);
  (0, t.useLayoutEffect)(() => {
    if (i != null) {
      i(l);
    }
  }, [i]);
  (0, t.useEffect)(() => {
    if ("initTexture" in s) {
      let e = [];
      if (Array.isArray(l)) {
        e = l;
      } else if (l instanceof r.Sk) {
        e = [l];
      } else if (a(l)) {
        e = Object.values(l);
      }
      e.forEach(e => {
        if (e instanceof r.Sk) {
          s.initTexture(e);
        }
      });
    }
  }, [s, l]);
  return (0, t.useMemo)(() => {
    if (!a(e)) {
      return l;
    }
    {
      let t = {};
      let r = 0;
      for (let n in e) {
        t[n] = l[r++];
      }
      return t;
    }
  }, [e, l]);
}
i.preload = e => o.f.preload(r.H5, e);
i.clear = e => o.f.clear(r.H5, e);
const _x = i;

export function m72889$(name) {
  switch (name) {
    case "f":
      return _x;
  }
  return undefined;
}

export const m72889 = __ns(m72889$);
