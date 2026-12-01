// @ts-nocheck -- mechanical port of stripe.press modules 48585, 4539 (texture cache and book material state),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import { m55946$ } from "./m55946";
var t = __ns(m55946$);
// Their preload list held their books' covers; only the shared maps are kept, as ours (the vendor patch's rewrite).
let i = [{
  name: "shared_bump_buckram",
  path: "/assets/three/book/shared/bump_buckram.png"
}, {
  name: "shared_bump_cardboard",
  path: "/assets/three/book/shared/bump_cardboard.png"
}, {
  name: "shared_bump_paper",
  path: "/assets/three/book/shared/bump_paper.png"
}, {
  name: "shared_glitter",
  path: "/assets/three/book/shared/glitter.png"
}, {
  name: "shared_diffuse_overlay",
  path: "/assets/three/book/shared/diffuse_overlay.png"
}, {
  name: "shared_diffuse_none",
  path: "/assets/three/book/shared/diffuse_none.png"
}, {
  name: "shared_bump_none",
  path: "/assets/three/book/shared/bump_none.png"
}, {
  name: "shared_foil_none",
  path: "/assets/three/book/shared/foil_none.png"
}];
let n = new Map(i.map(e => [e.name, e.path]));
let a = new Set(i.filter(e => "ktx2" in e && e.ktx2 === false).map(e => e.name));
function o(e) {
  return e; // vendor change 1: no KTX2 conversion (we have none)
}
let r = new Map();
const _x = function (e) {
  return null;
};
const _x2 = function () {};
const _x3 = function (e) {
  let i = `${(0, t.k)() ? "m" : "d"}:${e}`;
  let s = r.get(i);
  if (s == null) {
    s = function (e) {
      let i = n.get(e) ?? (typeof e == "string" && e.startsWith("/") ? e : null); // vendor change 2
      if (i == null) {
        let e = n.get("shared_diffuse_none");
        return (0, t.A)(o(e ?? ""));
      }
      return (0, t.A)(a.has(e) ? i : o(i));
    }(e);
    r.set(i, s);
  }
  return s;
};
const _x4 = {
  wipe: 0,
  time: 0,
  baseDiffuse: null,
  baseBump: null,
  baseFoil: null,
  baseFoilOpacity: 0,
  baseFoilSpecular: 0,
  baseFoilDetail: 2,
  baseThickness: 3,
  incomingDiffuse: null,
  incomingBump: null,
  incomingFoil: null,
  incomingFoilOpacity: 0,
  incomingFoilSpecular: 0,
  incomingFoilDetail: 2,
  incomingBumpScaleBase: 0.03,
  incomingBumpScaleCustom: 0.15,
  incomingThickness: 3,
  activeBookIndex: -1
};

export function m48585$(name) {
  switch (name) {
    case "D":
      return _x;
    case "x":
      return _x2;
    case "K":
      return _x3;
  }
  return undefined;
}

export const m48585 = __ns(m48585$);

export function m4539$(name) {
  switch (name) {
    case "f":
      return _x4;
  }
  return undefined;
}

export const m4539 = __ns(m4539$);
