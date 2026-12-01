// @ts-nocheck -- mechanical port of stripe.press module 88739 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import * as m32369 from "../lib/three-core";
import { m97967$ } from "./m97967";
var t = m32369;
var r = __ns(m97967$);
const _x = function (e, r, n) {
  let a;
  let i;
  let l;
  if ("color" in e) {
    i = a = new t.aV({
      color: e.color,
      roughness: 0.8
    });
    l = new t.aV({
      color: new t.Es(e.color).multiplyScalar(0.82),
      roughness: 0.9
    });
  } else {
    for (let r of [e.front, e.back]) {
      r.colorSpace = t.nj;
      r.anisotropy = 8;
      r.needsUpdate = true;
    }
    a = new t.aV({
      map: e.front,
      roughness: 0.8
    });
    i = new t.aV({
      map: e.back,
      roughness: 0.8
    });
    l = new t.aV({
      map: e.front,
      color: "#d2d2d2",
      roughness: 0.9
    });
  }
  let o = new t.aV({
    color: n,
    roughness: 0.85
  });
  let [s, u, c, d] = r;
  return {
    materials: [a, i, s, u, o, c, l, d],
    dispose: () => {
      for (let e of new Set([a, i, o, l])) {
        e.dispose();
      }
    }
  };
};
const _x2 = function () {
  return [new t.aV({
    color: r.y,
    roughness: 0.9
  }), new t.aV({
    color: "#d6cfc2",
    roughness: 0.95
  }), new t.aV({
    color: "#2e2a25",
    roughness: 1
  }), new t.aV({
    color: "#1f1c19",
    roughness: 1
  })];
};

export function m88739$(name) {
  switch (name) {
    case "m":
      return _x;
    case "k":
      return _x2;
  }
  return undefined;
}

export const m88739 = __ns(m88739$);
