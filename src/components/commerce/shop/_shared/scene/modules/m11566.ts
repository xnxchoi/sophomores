// @ts-nocheck -- mechanical port of stripe.press module 11566 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import * as m91398 from "react/jsx-runtime";
import * as m91788 from "react";
import * as m82936 from "../lib/r3f-use-frame";
import * as m32369 from "../lib/three-core";
import { m19592$ } from "./m19592";
import { m67291$ } from "./m67291";
import { m64691$ } from "./m64691";
import { m14013$ } from "./m69444";
var t = m91398;
var A = m91788;
var a = m82936;
var i = m32369;
var o = __ns(m19592$);
var r = __ns(m67291$);
var n = __ns(m64691$);
var l = __ns(m14013$);
let s = e => e < 0 ? 0 : e > 1 ? 1 : e;
let g = {
  u0: 0.368,
  u1: 0.9949,
  v0: 0.8035,
  v1: 0.8937
};
let u = {
  u0: 0.5759,
  u1: 0.9937,
  v0: 0.9941,
  v1: 0.904
};
let c = {
  u0: 0.1491,
  u1: 0.5669,
  v0: 0.9041,
  v1: 0.9942
};
function f(e, t, A) {
  let {
    bottomLeaf: a,
    topLeaf: n,
    leafCount: l,
    bendScale: f,
    splitLeaf: d,
    thicknessPct: h = 1,
    leftZShiftStacks: I = 0,
    invertDroop: p = false,
    negateBaseZ: C = false,
    pageWidth: m = o.c,
    pageHeight: B = o.V,
    curlStiffness: E = 0,
    curlFrontPower: v = r.k,
    curlEndReverse: Q = 0,
    curlReversePower: y = 3,
    curlSweepMax: w,
    thinCurlEase: S = 0,
    thinHeadStart: x = 0,
    thinTurnStart: D = 0,
    thinTurnEnd: M = 1,
    thinRampStart: b = 0.5,
    thinFrontRelax: R = 0,
    morphFrames: F = 0,
    minThicknessWorld: k = 0.11,
    heightSegments: L = 1
  } = A;
  let U = {
    headStart: x,
    turnStart: D,
    turnEnd: M,
    rampStart: b
  };
  let N = o.O * h;
  let P = n > a;
  let _ = Math.max(0.0001, e * o.O);
  let T = Math.max(1, Math.round(L));
  let G = new i.kG(m, B, _, 48, T, 2);
  let H = G.attributes.position;
  let O = t === "right" ? -m / 2 : m / 2;
  let q = t === "right" ? 0 : Math.PI;
  let Y = -Math.cos(q);
  let J = (0, r.l)(E, w);
  let W = new Float32Array(H.count);
  let K = new Float32Array(H.count);
  for (let e = 0; e < H.count; e++) {
    W[e] = H.getX(e);
    K[e] = H.getZ(e);
  }
  let V = new Uint8Array(H.count);
  let X = new Uint8Array(H.count);
  let z = new Uint8Array(H.count);
  for (let e = 0; e < H.count; e++) {
    let t = (K[e] + _ / 2) / _;
    z[e] = Math.round(s((H.getY(e) + B / 2) / B) * T);
    V[e] = Math.round(s(t) * 2);
    X[e] = Math.round(s(Math.abs(W[e] - O) / m) * 48);
  }
  let j = !C;
  let Z = j ? n : a;
  let $ = ((l - 1) / 2 - Z) * N;
  let ee = ((l - 1) / 2 - (j ? a : n)) * N - $;
  let et = $ + (ee !== 0 ? Math.sign(ee) : Z >= d ? -1 : 1) * Math.max(Math.abs(ee), k);
  let eA = j ? $ : et;
  let ea = (j ? et : $) - eA;
  let ei = new Float64Array(3);
  let eo = 0;
  let er = 0;
  let en = 0 / 0;
  let el = e => {
    if (e === en) {
      return;
    }
    en = e;
    let t = ((l - 1) / 2 - e) * N;
    let A = C ? -t : t;
    for (let a = 0; a < 3; a++) {
      let i = eA + ea * (1 - a / 2);
      let o = C ? -i : P ? t * 2 - i + I * e * N : i;
      ei[a] = o - A;
    }
    eo = -Math.sin(q) * A;
    er = Math.cos(q) * A;
  };
  el(d);
  let es = Math.min(a, n);
  let eg = Math.max(a, n);
  G.userData.leafAtF = e => Math.min(eg, Math.max(es, (l - 1) / 2 - (eA + ea * (1 - s(e))) / N));
  let eu = Array.from({
    length: 3
  }, () => new Float32Array(98));
  let ec = e => {
    for (let t = 0; t < 3; t++) {
      (0, r.t)(e, m, ei[t], eu[t], 49);
    }
    for (let e = 0; e < H.count; e++) {
      let t = eu[V[e]];
      let A = X[e];
      H.setX(e, O + eo + t[A * 2]);
      H.setZ(e, er + t[A * 2 + 1]);
    }
    H.needsUpdate = true;
    G.computeVertexNormals();
  };
  let ef = (e, t, A = d) => {
    el(A);
    let a = s(e);
    let i = s(a * s(t));
    let o = (0, r.M)(a, Math.max(1, v - S * i * (v - 1)), R);
    let n = (0, r.m)(a, b);
    let l = Y * J * i;
    ec(e => {
      let t = q + l * (0, r.u)(e, o, Q, y, n, U);
      if (p) {
        return q * 2 - t;
      } else {
        return t;
      }
    });
  };
  G.userData.blockPoseCurve = (e, t) => {
    el(t);
    ec(e);
  };
  let ed = T > 1 ? Array.from({
    length: (T + 1) * 3
  }, () => new Float32Array(98)) : null;
  G.userData.blockPoseTwist = (e, t) => {
    el(t);
    if (!ed) {
      ec(e(0.5));
      return;
    }
    for (let t = 0; t <= T; t++) {
      let A = e(t / T);
      for (let e = 0; e < 3; e++) {
        (0, r.t)(A, m, ei[e], ed[t * 3 + e], 49);
      }
    }
    for (let e = 0; e < H.count; e++) {
      let t = ed[z[e] * 3 + V[e]];
      let A = X[e];
      H.setX(e, O + eo + t[A * 2]);
      H.setZ(e, er + t[A * 2 + 1]);
    }
    H.needsUpdate = true;
    G.computeVertexNormals();
  };
  let eh = new Float32Array(H.count * 3);
  for (let e = 0; e < H.count; e++) {
    let t = (Math.round(a + (K[e] + _ / 2) / _ * (n - a)) % 2 + 2) % 2 == 0 ? 1 : 0.86;
    eh[e * 3] = t * 0.949;
    eh[e * 3 + 1] = t * 0.925;
    eh[e * 3 + 2] = t * 0.867;
  }
  G.setAttribute("color", new i.f5(eh, 3));
  let eI = +!!C;
  let ep = Math.abs(ea);
  let eC = new Float32Array(H.count * 4);
  for (let e = 0; e < H.count; e++) {
    let t = H.getY(e) + B / 2;
    eC[e * 4] = Math.abs(s((K[e] + _ / 2) / _) - eI) * ep;
    eC[e * 4 + 1] = Math.abs(W[e] - O);
    eC[e * 4 + 2] = t;
    eC[e * 4 + 3] = B - t;
  }
  let em = G.index;
  if (em) {
    for (let e of G.groups) {
      if (e.materialIndex === 2 || e.materialIndex === 3) {
        for (let t = e.start; t < e.start + e.count; t++) {
          let e = em.getX(t);
          eC[e * 4 + 2] = B;
          eC[e * 4 + 3] = B;
        }
      }
    }
  }
  G.setAttribute("edgeAo", new i.f5(eC, 4));
  let eB = new Float32Array(H.count * 4);
  if (em) {
    let e = Math.max(1, l - 1);
    for (let t = 0; t < 4; t++) {
      let A = G.groups[t];
      if (A) {
        for (let a = A.start; a < A.start + A.count; a++) {
          let A = em.getX(a);
          let i = s(Math.abs(W[A] - O) / m);
          if (t < 2 && i < 0.5) {
            continue;
          }
          let o = G.userData.leafAtF((K[A] + _ / 2) / _);
          let r = 1 - o / e;
          let n = s(H.getY(A) / B + 0.5);
          let l = t < 2 ? g : t === 2 ? u : c;
          let f = t < 2 ? n : i;
          eB[A * 4] = l.u0 + (l.u1 - l.u0) * f;
          eB[A * 4 + 1] = l.v0 + (l.v1 - l.v0) * r;
          eB[A * 4 + 2] = 1;
          eB[A * 4 + 3] = o;
        }
      }
    }
  }
  G.setAttribute("edgeArtUv", new i.f5(eB, 4));
  if (F > 1) {
    G.userData.blockPose = (e, t, A) => ef(e, t * Math.max(0, f), A);
    ef(0, 0);
  } else {
    ef(f, 1);
  }
  return G;
}
const _x = ({
  leaves: e,
  side: r,
  bottomLeaf: g,
  topLeaf: u,
  leafCount: c,
  restProfile: d,
  restNodeCount: h,
  bendScale: I,
  splitLeaf: p,
  thicknessPct: C = 1,
  leftZShiftStacks: m = 0,
  invertDroop: B = false,
  negateBaseZ: E = false,
  pageWidth: v = o.c,
  pageHeight: Q = o.V,
  curlStiffness: y = 0,
  curlFrontPower: w,
  curlEndReverse: S,
  curlReversePower: x,
  fanShearGain: D,
  fanPower: M,
  curlSweepMax: b,
  curlStretchGain: R,
  thinCurlEase: F,
  foreTaperDeg: k,
  thinHeadStart: L = 0,
  thinTurnStart: U = 0,
  thinTurnEnd: N = 1,
  thinRampStart: P = 0.5,
  thinFrontRelax: _ = 0,
  poseRegistry: T,
  materialSide: G = i.de,
  topFaceImageUrl: H,
  faceDebug: O = false,
  castShadow: q = false,
  receiveShadow: Y = true,
  wireframe: J = false,
  pageColor: W,
  coverOpenRef: K,
  morphFrames: V = 0,
  openAmountRef: X,
  dropBendRef: z,
  dropBendInvert: j = false,
  splitLeafRef: Z,
  edgeArtMap: $,
  tintedLeaves: ee
}) => {
  let et = (0, A.useMemo)(() => f(Math.max(0, e), r, {
    bottomLeaf: g,
    topLeaf: u,
    leafCount: c,
    restProfile: d,
    restNodeCount: h,
    bendScale: I,
    splitLeaf: p,
    thicknessPct: C,
    leftZShiftStacks: m,
    invertDroop: B,
    negateBaseZ: E,
    pageWidth: v,
    pageHeight: Q,
    curlStiffness: y,
    curlFrontPower: w,
    curlEndReverse: S,
    curlReversePower: x,
    fanShearGain: D,
    fanPower: M,
    curlSweepMax: b,
    curlStretchGain: R,
    thinCurlEase: F,
    foreTaperDeg: k,
    thinHeadStart: L,
    thinTurnStart: U,
    thinTurnEnd: N,
    thinRampStart: P,
    thinFrontRelax: _,
    morphFrames: V
  }), [e, r, g, u, c, d, h, I, p, C, m, B, E, v, Q, y, w, S, x, D, M, b, R, F, k, L, U, N, P, _, V]);
  let eA = (0, A.useRef)({
    drop: -1,
    open: -1,
    split: 0 / 0
  });
  let ea = (0, A.useRef)(null);
  let ei = () => {
    let e = et.userData.blockPose;
    if (!e || !X || !z) {
      return;
    }
    let t = j ? 1 - z.current : z.current;
    let A = X.current;
    let a = Z ? Z.current : p;
    let i = et !== ea.current;
    let o = eA.current;
    if (i || t !== o.drop || A !== o.open || a !== o.split) {
      o.drop = t;
      o.open = A;
      o.split = a;
      ea.current = et;
      e(t, A, a);
    }
  };
  let eo = (0, A.useRef)(ei);
  (0, A.useEffect)(() => {
    eo.current = ei;
  });
  (0, A.useEffect)(() => {
    if (!T) {
      return;
    }
    let e = () => eo.current();
    T.add(e);
    return () => {
      T.delete(e);
    };
  }, [T]);
  (0, a.f)(() => ei());
  (0, A.useEffect)(() => () => et.dispose(), [et]);
  let {
    edgeX: er,
    edgeY: en,
    coverOcc: el
  } = (0, n.C)(c > 0 ? e / c : 1, E, W, true, $, ee);
  (0, a.f)(() => {
    let e = K ? s(K.current / 0.12) : 0;
    el.value = 1 - e * e * (3 - e * 2);
  });
  let es = (0, n.J)(G, E ? -1 : 1, H, W);
  (0, A.useEffect)(() => {
    es.uniforms.uPageWidth.value = v;
  }, [es, v]);
  let eg = (0, n.n)(W);
  let eu = (0, A.useMemo)(() => new i.p$({
    color: 16711680,
    side: i.Vs
  }), []);
  (0, A.useEffect)(() => () => eu.dispose(), [eu]);
  let ec = O ? eu : H ? es : eg;
  let ef = (0, A.useMemo)(() => [er, er, en, en, E ? eg : ec, E ? ec : eg], [er, en, ec, eg, E]);
  let ed = (0, A.useRef)(null);
  let eh = (0, A.useId)();
  (0, a.f)(() => {
    if (l.m.enabled) {
      if (!ed.current || e <= 0) {
        l.m.blocks.delete(eh);
        return;
      }
      l.m.blocks.set(eh, {
        label: E ? "left" : "right",
        topLeaf: u,
        bottomLeaf: g,
        leaves: e,
        mesh: ed.current,
        geometry: et,
        topGroup: E ? 5 : 4
      });
    }
  });
  (0, A.useEffect)(() => () => {
    l.m.blocks.delete(eh);
  }, [eh]);
  (0, A.useEffect)(() => {
    for (let e of ef) {
      e.wireframe = J;
    }
  }, [ef, J]);
  if (e <= 0) {
    return null;
  }
  let eI = r === "right" ? v / 2 : -v / 2;
  return (0, t.jsx)("mesh", {
    ref: ed,
    geometry: et,
    material: ef,
    position: [eI, 0, 0],
    castShadow: q,
    receiveShadow: Y,
    userData: {
      pencilSurface: true,
      blockPickSide: E ? "left" : "right"
    }
  });
};
const _x2 = f;

export function m11566$(name) {
  switch (name) {
    case "h":
      return _x;
    case "M":
      return _x2;
  }
  return undefined;
}

export const m11566 = __ns(m11566$);
