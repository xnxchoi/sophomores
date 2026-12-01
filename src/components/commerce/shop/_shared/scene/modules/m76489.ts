// @ts-nocheck -- mechanical port of stripe.press module 76489 (BookStack: the canvas and its render driver),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import gsap from "gsap";
import * as m91398 from "react/jsx-runtime";
import * as m91788 from "react";
import * as m68489 from "next/dynamic";
import * as m66817 from "../lib/r3f-canvas";
import * as m82936 from "../lib/r3f-use-frame";
import * as m92381 from "../lib/r3f-use-three";
import * as m32369 from "../lib/three-core";
import { m91519$ } from "./m91519";
import { m43261$ } from "./m91519";
import { m8824$ } from "./m91519";
import { m41585$ } from "./m41585";
import * as m50016 from "../hub";
import * as m87736 from "../scene-math";
import { m1364$ } from "./m1364";
import { m17667$ } from "./m17667";
import { m79211$ } from "./m79211";
import * as m44535 from "../velocity-tracker";
import { m21344$ } from "./m91519";
import { m11743$ } from "./m91519";
import { m99671$ } from "./m91519";
import { m92209$ } from "./m92209";
import { m3055$ } from "./m3055";
import { m7244$ } from "./m91519";
import { m26221$ } from "./m91519";
import { m72987$ } from "./m91519";
import { m92784$ } from "./m91519";
import { m27166$ } from "./m91519";
import { m76857$ } from "./m91519";
import { m23958$ } from "./m91519";
import { m75015$ } from "./m91519";
import { m30239$ } from "./m91519";
import { m22530$ } from "./m91519";
import { m19592$ } from "./m19592";
import { m64691$ } from "./m64691";
import { m48585$ } from "./m48585";
import * as m63913 from "../sound-bridge";
import { m75103$ } from "./m91519";
import { m94086$ } from "./m94086";
import { m82747$ } from "./m82747";
import * as m67168 from "../catalogue";
import { m10174$ } from "./m10174";
import { m82587$ } from "./m10174";
import { m22866$ } from "./m91519";
import { m50883$ } from "./m50883";
import * as m45312 from "../artifacts-tuning";
import { m49254$ } from "./m10174";
import { m39710$ } from "./m10174";
import { m71998$ } from "./m10174";
import { m4098$ } from "./m10174";
import { m69905$ } from "./m10174";
import { m43137$ } from "./m10174";
import { m64284$ } from "./m64284";
import { m99205$ } from "./m64284";
import { m8779$ } from "./m10174";
import { m64093$ } from "./m10174";
import { m5288$ } from "./m10174";
import { m51449$ } from "./m10174";
import { m66487$ } from "./m10174";
import { m74147$ } from "./m10174";
import { m84725$ } from "./m91519";
import { m75747$ } from "./m10174";
import { m70218$ } from "./m10174";
import { m76246$ } from "./m41585";
import { m7603$ } from "./m10174";
import { m41524$ } from "./m10174";
import { m89978$ } from "./m10174";
import { m2449$ } from "./m2449";
import { m72889$ } from "./m72889";
import { m60444$ } from "./m60444";
import { m98203$ } from "./m98203";
import { m17736$ } from "./m91519";
import { m88739$ } from "./m88739";
import { m97967$ } from "./m97967";
import * as m59915 from "../stand-ins/zine-assets";
import { m36205$ } from "./m36205";
import { m68529$ } from "./m68529";
import { m45483$ } from "./m10174";
import { m63862$ } from "./m63862";
import * as m65249 from "../stand-ins/debug-probe";
import * as m97564 from "../stand-ins/debug-scroll";
import * as m54990 from "../scene-flags";
var t = m91398;
var r = m91788;
var n = m68489;
var a = m66817;
var i = m82936;
var l = m92381;
var o = m32369;
var s = __ns(m91519$);
var u = __ns(m43261$);
var c = __ns(m8824$);
var d = __ns(m41585$);
var p = m50016;
var h = m87736;
var f = __ns(m1364$);
var m = __ns(m17667$);
var g = __ns(m79211$);
var x = m44535;
var v = __ns(m21344$);
var y = __ns(m11743$);
var b = __ns(m99671$);
var w = __ns(m92209$);
var M = __ns(m3055$);
var S = __ns(m7244$);
var R = __ns(m26221$);
var k = __ns(m72987$);
var E = __ns(m92784$);
var C = __ns(m27166$);
var P = __ns(m76857$);
var L = __ns(m23958$);
var I = __ns(m75015$);
var _ = __ns(m30239$);
var F = __ns(m22530$);
var j = __ns(m19592$);
var T = __ns(m64691$);
var A = __ns(m48585$);
var O = m63913;
var D = __ns(m75103$);
var B = __ns(m94086$);
var z = __ns(m82747$);
var N = m67168;
var H = __ns(m10174$);
var X = __ns(m82587$);
var W = __ns(m22866$);
var U = __ns(m50883$);
var Y = m45312;
var V = __ns(m49254$);
var $ = __ns(m39710$);
var G = __ns(m71998$);
var K = __ns(m4098$);
var Z = __ns(m69905$);
var q = __ns(m43137$);
var Q = __ns(m64284$);
var J = __ns(m99205$);
var ee = __ns(m8779$);
var et = __ns(m64093$);
var er = __ns(m5288$);
var en = __ns(m51449$);
var ea = __ns(m66487$);
var ei = __ns(m74147$);
var el = __ns(m84725$);
var eo = __ns(m75747$);
var es = __ns(m70218$);
var eu = __ns(m76246$);
var ec = __ns(m7603$);
var ed = __ns(m41524$);
var ep = __ns(m89978$);
var eh = __ns(m2449$);
var ef = __ns(m72889$);
var em = __ns(m60444$);
var eg = __ns(m98203$);
var ex = __ns(m17736$);
var ev = __ns(m88739$);
var ey = __ns(m97967$);
let eb = new o.as().setFromEuler(new o.FS(0, (90 - z.k) * Math.PI / 180, 0)).premultiply(new o.as().setFromEuler(new o.FS(0, 0, Math.PI / 2))).multiply(new o.as().setFromEuler(new o.FS(0, -Math.PI / 2, 0)));
let ew = 3 / p.CART_REVEAL_RISE_S;
let eM = ({
  geometry: e,
  materials: r,
  copyRefs: n
}) => (0, t.jsx)(t.Fragment, {
  children: Array.from({
    length: 10
  }, (a, i) => (0, t.jsx)("mesh", {
    ref: e => {
      n.current[i] = e;
    },
    geometry: e,
    material: r,
    castShadow: true,
    receiveShadow: true,
    visible: false
  }, i))
});
let eS = ({
  pages: e,
  geometry: n,
  stock: a,
  threadColor: i,
  copyRefs: l
}) => {
  let [o, s] = (0, ef.f)([e[0], e[e.length - 1]]);
  let u = (0, r.useMemo)(() => (0, ev.m)({
    front: o,
    back: s
  }, a, i), [o, s, a, i]);
  (0, r.useEffect)(() => () => {
    u.dispose();
  }, [u]);
  return (0, t.jsx)(eM, {
    geometry: n,
    materials: u.materials,
    copyRefs: l
  });
};
let eR = () => ({
  position: new o.cE(),
  quaternion: new o.as(),
  scale: new o.cE(1, 1, 1)
});
let ek = ({
  bookId: e,
  pages: n,
  fallbackColor: a,
  line: l,
  cartLayoutBlend: s,
  cartStackExitProgress: u,
  cartMotionRef: c,
  catalogIndex: d = -1,
  cartEntry: h = null,
  cartEntryClockRef: f
}) => {
  let m = (0, r.useRef)(null);
  let g = (0, r.useRef)([]);
  let x = (0, r.useMemo)(() => (0, ex.r)((0, ex.t)(e)), [e]);
  let v = (0, r.useMemo)(() => (0, ev.k)(), []);
  let y = (0, ex.w)(e);
  let b = (0, r.useMemo)(() => (0, ev.m)({
    color: a ?? "#ece6da"
  }, v, y), [a, v, y]);
  (0, r.useEffect)(() => () => {
    x.dispose();
  }, [x]);
  (0, r.useEffect)(() => () => {
    v.forEach(e => e.dispose());
  }, [v]);
  (0, r.useEffect)(() => () => {
    b.dispose();
  }, [b]);
  let w = (0, r.useRef)(null);
  let M = (0, r.useRef)(Array(10).fill(0));
  let S = (0, r.useRef)(null);
  let R = (0, r.useRef)(null);
  let k = (0, r.useMemo)(() => eR(), []);
  let E = (0, r.useMemo)(() => ({
    active: false,
    position: new o.cE(),
    quaternion: new o.as()
  }), []);
  let C = (0, r.useMemo)(() => new o.as(), []);
  let P = (0, r.useMemo)(() => new o.as(), []);
  let L = (0, r.useMemo)(() => new o.FS(), []);
  let I = (0, r.useMemo)(() => new o.cE(), []);
  let _ = (0, r.useMemo)(() => new o.nd(), []);
  let F = (0, r.useMemo)(() => new o.nd(), []);
  let j = (0, r.useMemo)(() => eR(), []);
  let T = (0, r.useRef)((0, eg.f)());
  let A = (0, r.useRef)(false);
  (0, i.f)((t, r) => {
    let n;
    let a = m.current;
    if (!a) {
      return;
    }
    let i = Math.min(r || 0.016, 0.064);
    let o = 1 - Math.exp(-ew * i);
    let x = c?.current;
    let v = x != null && x.active;
    let y = v ? x.shelfSlide != null ? 0 : x.layout : s;
    let b = v ? x.stackExit : u;
    let O = l?.revealed ? Math.min(l.qty, 10) : 0;
    if (l) {
      w.current = l;
    }
    let D = w.current;
    let z = (n = Math.min(1, Math.max(0, y))) < 0.5 ? n * 2 * n : 1 - (n * -2 + 2) ** 2 / 2;
    let N = M.current;
    let H = false;
    for (let e = 0; e < 10; e += 1) {
      let t = +(e < O);
      N[e] += (t - N[e]) * o;
      if (Math.abs(t - N[e]) < 0.002) {
        N[e] = t;
      }
      if (N[e] > 0) {
        H = true;
      }
    }
    if (D == null || !H || z <= 0.001) {
      a.visible = false;
      S.current = null;
      R.current = null;
      E.active = false;
      return;
    }
    if (p.solitaireCartModeLiveRef.current && l != null && O > 0) {
      let e = Math.max(0, d) + 0.5;
      let t = (performance.now() - p.solitaireStartTimeLiveRef.current) / 1000;
      S.current = null;
      R.current = null;
      E.active = false;
      A.current = true;
      te();
      if (t < e * eg.B) {
        a.visible = false;
        return;
      }
      let r = (0, eg.q)(T.current, e, l.topY + p.cartPanYLiveRef.current, i);
      a.position.set(r.x, r.y, (0, eg.e)(r, p.BROWSE_PLANE_Z));
      a.quaternion.setFromEuler(L.set(0, -Math.PI / 2 + (0, eg.k)(e), 0, "XYZ"));
      a.scale.setScalar(eg.m);
      a.visible = true;
      for (let e = 0; e < 10; e += 1) {
        let t = g.current[e];
        if (t) {
          t.visible = e === 0;
          if (e === 0) {
            t.position.set(0, 0, 0);
            t.scale.setScalar(1);
          }
        }
      }
      return;
    }
    if (A.current) {
      A.current = false;
      T.current.started = false;
    }
    let X = p.cartZineAnchorsLiveRef.current.get(e);
    let W = X?.block;
    let U = X?.group;
    let Y = W?.children[0];
    let V = !!X && !!W && !!U && !p.solitaireCartModeLiveRef.current && (X.cartPose === "shelf" ? !!l && l.bookQty > 0 : X.cartPose === "removing" && !!Y && Y.scale.x > 0.002);
    if (!V && l && l.bookQty > 0 && !p.solitaireCartModeLiveRef.current) {
      a.visible = false;
      S.current = null;
      R.current = null;
      E.active = false;
      return;
    }
    let $ = p.BROWSE_PLANE_Z;
    let G = p.bookPoseOffsetsLiveRef.current.cart.all;
    if (V) {
      if (!U.visible) {
        a.visible = false;
        return;
      }
      W.updateWorldMatrix(true, false);
      let e = Y ? Y.position.x - X.renderedThickness / 2 * Y.scale.x : 0;
      _.copy(W.matrixWorld).multiply(F.makeTranslation(e, 0, 0));
      if (a.parent) {
        _.premultiply(F.copy(a.parent.matrixWorld).invert());
      }
      _.decompose(j.position, j.quaternion, j.scale);
      S.current = null;
    } else {
      let e = t.viewport.getCurrentViewport(t.camera, I.set(0, 0, $));
      let r = t.camera.position.x - e.width / 2 - ey.Z / 2 - 2 - p.sceneShiftXWorldLiveRef.current;
      let n = 0;
      if (b != null) {
        n -= Math.max(-r, e.width) * b * z;
      }
      let a = D.topY + p.cartPanYLiveRef.current;
      let i = h && d >= 0 ? (0, em.x)(h, d, f?.current ?? null) : null;
      let l = D.revealSide > 0 ? 1 : -1;
      let s = Math.min(D.qty, 10) * B.s;
      let u = l > 0 ? Math.max(a, t.camera.position.y + e.height / 2 + s + 1) : Math.min(a, t.camera.position.y - e.height / 2 - 1);
      if (S.current == null) {
        let e = !R.current && D.revealSide !== 0;
        if (e && i == null) {
          S.current = a + l * D.revealRise;
        } else {
          S.current = a;
        }
        if (e) {
          for (let e = 0; e < 10; e += 1) {
            N[e] = +(e < O);
          }
        }
      }
      S.current += (a - S.current) * o;
      if (Math.abs(a - S.current) < 0.002) {
        S.current = a;
      }
      let c = t.size.width > 0 ? (0, B.o)(t.size.width) * e.width / t.size.width : 0;
      let m = z * (0, B.H)(t.camera.position.x, t.camera.position.z, p.sceneShiftXWorldLiveRef.current, $, p.BROWSE_PLANE_Z, c);
      let g = S.current + (u - S.current) * (1 - (i ?? 1) * z);
      j.position.set(n + p.sceneShiftXWorldLiveRef.current + m + G.x, g + G.y, $ + G.z);
      j.quaternion.copy(eb).premultiply(P.setFromEuler(L.set(G.rx * Math.PI / 180, G.ry * Math.PI / 180, G.rz * Math.PI / 180, "XYZ")));
      j.scale.setScalar(p.homeStackIsMobileLiveRef.current ? p.MOBILE_BOOK_SCALE : 1);
    }
    if (R.current != null && R.current !== V) {
      E.position.add(k.position).sub(j.position);
      E.quaternion.premultiply(k.quaternion).multiply(P.copy(j.quaternion).invert());
      E.active = true;
    }
    R.current = V;
    a.position.copy(j.position);
    a.quaternion.copy(j.quaternion);
    a.scale.copy(j.scale);
    if (E.active) {
      E.position.multiplyScalar(1 - o);
      E.quaternion.slerp(C, o);
      if (E.position.lengthSq() < 0.000001 && Math.abs(1 - Math.abs(E.quaternion.w)) < 0.000001) {
        E.active = false;
        E.position.set(0, 0, 0);
        E.quaternion.identity();
      } else {
        a.position.add(E.position);
        a.quaternion.premultiply(E.quaternion);
      }
    }
    k.position.copy(a.position);
    k.quaternion.copy(a.quaternion);
    a.visible = true;
    let K = 0;
    for (let e = 0; e < 10; e += 1) {
      let t = g.current[e];
      if (!t) {
        continue;
      }
      let r = N[e];
      t.visible = r > 0;
      if (r <= 0) {
        continue;
      }
      let n = B.s * r;
      t.position.set(K - n / 2, 0, 0);
      t.scale.setScalar(r);
      K -= n;
    }
  });
  return (0, t.jsx)("group", {
    ref: m,
    visible: false,
    children: n.length > 0 ? (0, t.jsx)(r.Suspense, {
      fallback: null,
      children: (0, t.jsx)(eS, {
        pages: n,
        geometry: x,
        stock: v,
        threadColor: y,
        copyRefs: g
      })
    }) : (0, t.jsx)(eM, {
      geometry: x,
      materials: b.materials,
      copyRefs: g
    })
  });
};
var eE = m59915;
var eC = __ns(m36205$);
var eP = __ns(m68529$);
var eL = __ns(m45483$);
var eI = __ns(m63862$);
var e_ = m65249;
var eF = m97564;
var ej = m54990;
let eT = null;
let eA = (0, n.default)(() => e.A(8689).then(e => e.CharlieBalloon), {
  loadableGenerated: {
    modules: [75772]
  },
  ssr: false
});
let eO = {
  x: 0,
  y: -z.M
};
let eD = {
  current: true
};
let eB = {
  current: false
};
let ez = {
  current: false
};
let eN = {
  current: true
};
let eH = {
  current: 100
};
let eX = {
  current: 6
};
let eW = {
  current: true
};
if (typeof globalThis !== "undefined") {
  globalThis.__bgEnabledLiveRef = eW;
}
let eU = {
  antialias: true,
  dpr: 2,
  shadowMapSize: 1024,
  preserveDrawingBuffer: true
};
{
  let e = (0, ej.f)();
  if (eT == null) {
    eT = (0, ej.f)().lowPower ?? /Android/i.test(navigator.userAgent);
  }
  if (eT) {
    eN.current = false;
    eU.dpr = 1.5;
    eU.preserveDrawingBuffer = false;
  }
  if (e.shadows != null) {
    eN.current = e.shadows;
  }
  if (e.books != null) {
    eH.current = e.books;
  }
  if (e.background === false) {
    eW.current = false;
  }
  if (e.colors === false) {
    (0, g.N)(false);
  }
  if (e.antialias != null) {
    eU.antialias = e.antialias;
  }
  if (e.dpr != null) {
    eU.dpr = e.dpr;
  }
  if (e.preserveDrawingBuffer != null) {
    eU.preserveDrawingBuffer = e.preserveDrawingBuffer;
  }
}
let eY = {
  display: "flex",
  alignItems: "center",
  gap: 6,
  margin: "3px 0"
};
let eV = {
  flex: 1,
  minWidth: 60
};
let e$ = {
  minWidth: 28,
  textAlign: "right",
  opacity: 0.7
};
let eG = ({
  bookCount: e,
  onCanvasRemount: n,
  r3fEnabled: a,
  bgEnabled: i,
  onR3fToggle: l,
  onBgToggle: o
}) => {
  let [s, u] = (0, r.useState)(eN.current);
  let [c, d] = (0, r.useState)(eU.antialias);
  let [p, h] = (0, r.useState)(eU.dpr);
  let [f, m] = (0, r.useState)(eU.shadowMapSize);
  let [g, x] = (0, r.useState)(eH.current);
  let [v, y] = (0, r.useState)(eX.current);
  return (0, t.jsx)(eI.f, {
    title: "Perf",
    placement: "top-right",
    panelWidthPx: 260,
    initialHeightEstimatePx: 300,
    children: (0, t.jsxs)("div", {
      style: {
        padding: "8px 12px",
        fontFamily: "monospace",
        fontSize: 11,
        color: "#f7f7ef"
      },
      children: [(0, t.jsxs)("label", {
        style: eY,
        children: [(0, t.jsx)("input", {
          type: "checkbox",
          checked: s,
          onChange: e => {
            u(e.target.checked);
            eN.current = e.target.checked;
          }
        }), " Shadows"]
      }), (0, t.jsxs)("label", {
        style: eY,
        children: [(0, t.jsx)("input", {
          type: "checkbox",
          checked: c,
          onChange: e => {
            d(e.target.checked);
            eU.antialias = e.target.checked;
            n();
          }
        }), " Antialias"]
      }), (0, t.jsxs)("label", {
        style: eY,
        children: ["DPR: ", (0, t.jsx)("span", {
          style: e$,
          children: p.toFixed(1)
        }), (0, t.jsx)("input", {
          type: "range",
          min: 0.5,
          max: 2,
          step: 0.1,
          value: p,
          style: eV,
          onChange: e => {
            let t = +e.target.value;
            h(t);
            eU.dpr = t;
            n();
          }
        })]
      }), (0, t.jsxs)("label", {
        style: eY,
        children: ["Shadow map: ", (0, t.jsx)("span", {
          style: e$,
          children: f
        }), (0, t.jsx)("input", {
          type: "range",
          min: 256,
          max: 2048,
          step: 256,
          value: f,
          style: eV,
          onChange: e => {
            let t = +e.target.value;
            m(t);
            eU.shadowMapSize = t;
            n();
          }
        })]
      }), (0, t.jsxs)("label", {
        style: eY,
        children: ["Books: ", (0, t.jsx)("span", {
          style: e$,
          children: g > e ? "all" : g
        }), (0, t.jsx)("input", {
          type: "range",
          min: 1,
          max: e,
          step: 1,
          value: Math.min(g, e),
          style: eV,
          onChange: e => {
            let t = +e.target.value;
            x(t);
            eH.current = t;
          }
        })]
      }), (0, t.jsxs)("label", {
        style: eY,
        children: ["Hit-rect ÷: ", (0, t.jsx)("span", {
          style: e$,
          children: v
        }), (0, t.jsx)("input", {
          type: "range",
          min: 1,
          max: 12,
          step: 1,
          value: v,
          style: eV,
          onChange: e => {
            let t = +e.target.value;
            y(t);
            eX.current = t;
          }
        })]
      }), (0, t.jsxs)("label", {
        style: eY,
        children: [(0, t.jsx)("input", {
          type: "checkbox",
          checked: a,
          onChange: e => l(e.target.checked)
        }), " R3F Canvas"]
      }), (0, t.jsxs)("label", {
        style: eY,
        children: [(0, t.jsx)("input", {
          type: "checkbox",
          checked: i,
          onChange: e => o(e.target.checked)
        }), " Background"]
      })]
    })
  });
};
let eK = () => null;
let eZ = ({
  lipRef: e,
  coverRef: t,
  onChange: n
}) => {
  let a = (0, r.useRef)(false);
  (0, i.f)(() => {
    let r = Math.max(e?.current ?? 0, t?.current ?? 0) > 0.0001;
    if (r !== a.current) {
      a.current = r;
      n(r);
    }
  });
  return null;
};
let eq = ({
  holdoutFramesRef: e,
  onHoldoutComplete: t,
  lookInsideCoverProgressRef: r,
  lookInsideOpenProgressRef: n
}) => {
  (0, i.f)(() => {
    if (!(e.current <= 0) && !(Math.max(r?.current ?? 0, n?.current ?? 0) > 0.001)) {
      e.current -= 1;
      if (e.current === 0) {
        t();
      }
    }
  });
  return null;
};
let eQ = ({
  name: e
}) => {
  let t = (0, l.f)(e => e.gl);
  (0, r.useEffect)(() => (0, eF.o)("books", t), [t]);
  (0, r.useEffect)(() => {
    if (!(0, e_.U)()) {
      return;
    }
    (0, e_.F)(`${e}GL:created`, t, true);
    let r = (0, e_.t)(e, t);
    let n = t.domElement;
    let a = () => (0, e_.E)(`FATAL:${e}GL contextlost`, undefined, true);
    n.addEventListener("webglcontextlost", a);
    return () => {
      n.removeEventListener("webglcontextlost", a);
      r();
    };
  }, [t, e]);
  return null;
};
function eJ(e, t, r, n) {
  if (e.value === t && e.vel.v === 0) {
    return false;
  }
  let a = (0, h.I)(e.value, t, e.vel, n, r);
  if (Math.abs(a - t) < 0.0001 && Math.abs(e.vel.v) < 0.001) {
    a = t;
    e.vel.v = 0;
  }
  e.value = a;
  return a !== t || e.vel.v !== 0;
}
let e0 = ({
  rawRef: e,
  smoothedRef: t
}) => {
  let n = (0, r.useRef)({
    value: 0,
    vel: {
      v: 0
    }
  });
  let a = (0, r.useRef)({
    value: 0,
    vel: {
      v: 0
    }
  });
  let l = (0, r.useRef)(0);
  let o = (0, r.useRef)(0);
  let s = (0, r.useRef)(false);
  let u = (0, r.useRef)((0, b.h)());
  let c = (0, r.useRef)((0, b.h)());
  let d = (0, r.useRef)({
    prevY: 0 / 0,
    speed: 0
  });
  (0, i.f)((0, eF.N)("books.rowSmoother", (r, i) => {
    let m = e.current;
    let g = n.current;
    let x = a.current;
    let v = Math.min(p.scrollProgressDirectLiveRef.current || m, N.K + 1);
    if (!s.current) {
      s.current = true;
      g.value = m;
      x.value = v;
      (0, b.F)(u.current, m);
      (0, b.F)(c.current, v);
      t.current = m;
      p.scrollProgressEasedLiveRef.current = v;
      p.scrollProgressBridgedLiveRef.current = v;
      return;
    }
    let y = Math.min(Math.max(i, 1 / 240), 1 / 30);
    let w = p.backgroundSnapScrollLiveRef.current;
    if (w > o.current) {
      l.current = 6;
    }
    o.current = w;
    let M = (0, b.P)(r.clock.elapsedTime);
    let S = m;
    let R = v;
    if (p.bookRowSeedLiveRef.current > 0 || w > 0 || l.current > 0) {
      (0, b.F)(u.current, m);
      (0, b.F)(c.current, v);
    } else {
      S = (0, b.j)(u.current, m, y, M);
      R = (0, b.j)(c.current, v, y, M);
    }
    p.scrollProgressBridgedLiveRef.current = R;
    let k = d.current;
    let E = (0, f.j)();
    if (Number.isNaN(k.prevY) || p.bookRowSeedLiveRef.current > 0 || w > 0 || l.current > 0) {
      k.prevY = E;
    } else {
      let e = Math.min(20000, Math.abs(E - k.prevY) / y);
      k.prevY = E;
      k.speed += (e - k.speed) * (1 - Math.exp(-y / p.SCROLL_ROW_SPEED_SMOOTH_S));
    }
    let C = (0, h.v)(k.speed, p.SCROLL_ROW_MAX_LAG_PX, p.SCROLL_ROW_FAST_SMOOTH_TIME, (0, p.bookFollowTime)(p.SCROLL_ROW_SMOOTH_TIME));
    let P = (0, p.bookFollowTime)(p.SCROLL_ROW_POSITION_SMOOTH_TIME);
    let L = false;
    if (l.current > 0 && Math.abs(R - x.value) > 0.05 || p.bookRowSeedLiveRef.current > 0) {
      x.value = R;
      x.vel.v = 0;
    } else {
      L = eJ(x, R, y, C);
    }
    if (l.current > 0) {
      l.current -= 1;
    }
    p.scrollProgressEasedLiveRef.current = x.value;
    if (L) {
      te();
    }
    if (p.bookRowSeedLiveRef.current > 0) {
      p.bookRowSeedLiveRef.current -= 1;
      g.value = S;
      g.vel.v = 0;
      t.current = S;
      return;
    }
    if (p.backgroundSnapScrollLiveRef.current > 0 && Math.abs(S - g.value) > 0.5) {
      g.value = S;
      g.vel.v = 0;
      t.current = S;
      return;
    }
    let I = eJ(g, S, y, P);
    t.current = g.value;
    if (I) {
      te();
    }
  }, {
    after: () => {
      (0, eF.T)("books.smoothed", t.current);
      (0, eF.T)("books.rawEased", p.scrollProgressEasedLiveRef.current);
    }
  }), -2);
  return null;
};
let e1 = {
  current: false
};
let e2 = {
  current: true
};
let e5 = {
  current: true
};
let e4 = performance.now();
let e3 = () => {
  (0, i.f)(e => {
    let t = e.gl;
    if (t.shadowMap.enabled !== eN.current) {
      t.shadowMap.enabled = eN.current;
      t.shadowMap.needsUpdate = true;
    }
  });
  return null;
};
let e8 = () => {
  let e = (0, l.f)(e => e.gl);
  let t = (0, l.f)(e => e.scene);
  let n = (0, l.f)(e => e.camera);
  let a = (0, r.useRef)(false);
  (0, i.f)(() => {
    if (a.current || !ez.current || eD.current || (0, P.f)() || (0, M.N)()) {
      return;
    }
    a.current = true;
    let r = () => {
      if ((0, M.N)()) {
        a.current = false;
        return;
      }
      if (typeof e.compileAsync == "function") {
        e.compileAsync(t, n);
      } else {
        e.compile(t, n);
      }
    };
    let i = window.requestIdleCallback;
    if (i) {
      i(r);
    } else {
      setTimeout(r, 1);
    }
  });
  return null;
};
let e6 = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
let e7 = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tDiffuse;
  uniform vec2 uMousePosition;
  uniform float uMagnification, uRadius, uEdgeFalloff, uAspectRatio, uBarrelStrength;
  uniform float uRingRadius, uRingThickness, uRingOpacity;
  void main() {
    vec2 center = uMousePosition;
    vec2 toCenter = vUv - center;
    toCenter.x *= uAspectRatio;
    float dist = length(toCenter);
    float innerRadius = uRadius - uEdgeFalloff;
    float amount;
    if (dist < innerRadius) { amount = 1.0; }
    else if (dist < uRadius) { amount = 1.0 - smoothstep(0.0, 1.0, (dist - innerRadius) / max(uEdgeFalloff, 1e-5)); }
    else { amount = 0.0; }
    float barrel = 1.0 + uBarrelStrength * amount * dist * dist;
    float scaleFactor = (1.0 - uMagnification * amount) * barrel;
    toCenter.x /= uAspectRatio;
    vec2 sampleUv = center + toCenter * scaleFactor;
    vec4 color = texture2D(tDiffuse, sampleUv);
    float ringInner = uRingRadius - uRingThickness * 0.5;
    float ringOuter = uRingRadius + uRingThickness * 0.5;
    float aa = uRingRadius * 0.02;
    float aaSmall = aa * 0.5;
    float ringAlpha = smoothstep(ringInner - aa, ringInner, dist) * (1.0 - smoothstep(ringOuter, ringOuter + aa, dist));
    vec3 ringColor = vec3(0.0);
    float whiteInner = ringInner + uRingThickness * 0.7;
    float whiteAlpha = smoothstep(whiteInner - aaSmall, whiteInner, dist) * (1.0 - smoothstep(ringOuter - aaSmall, ringOuter, dist));
    ringColor = mix(ringColor, vec3(1.0), whiteAlpha * 0.8);
    vec3 rgb = mix(color.rgb, ringColor, ringAlpha * uRingOpacity);
    gl_FragColor = vec4(rgb, color.a);
  }
`;
let e9 = () => {
  let {
    gl: e,
    scene: t,
    camera: n
  } = (0, l.f)();
  let {
    quadScene: a,
    quadCamera: s,
    mat: u,
    dbSize: c,
    readOrigin: d
  } = (0, r.useMemo)(() => {
    let e = new o.Zg({
      uniforms: {
        tDiffuse: {
          value: null
        },
        uMousePosition: {
          value: new o.wq(0.5, 0.5)
        },
        uMagnification: {
          value: 0
        },
        uRadius: {
          value: 0.16
        },
        uEdgeFalloff: {
          value: 0.05
        },
        uAspectRatio: {
          value: 16 / 9
        },
        uBarrelStrength: {
          value: -1
        },
        uRingRadius: {
          value: 0.16
        },
        uRingThickness: {
          value: 0.004
        },
        uRingOpacity: {
          value: 1
        }
      },
      vertexShader: e6,
      fragmentShader: e7,
      blending: o.A1,
      depthTest: false,
      depthWrite: false
    });
    e.toneMapped = false;
    let t = new o.P6();
    let r = new o.Sc(-1, 1, 1, -1, 0, 1);
    let n = new o.kE(new o.CQ(2, 2), e);
    n.frustumCulled = false;
    t.add(n);
    return {
      quadScene: t,
      quadCamera: r,
      mat: e,
      dbSize: new o.wq(),
      readOrigin: new o.wq(0, 0)
    };
  }, []);
  let p = (0, r.useRef)(null);
  (0, r.useEffect)(() => {
    (0, el.E)();
    return () => {
      u.dispose();
      a.children[0].geometry.dispose();
      p.current?.dispose();
    };
  }, [u, a]);
  (0, i.f)(() => {
    let r = u.uniforms;
    let i = el.A.current;
    r.uMousePosition.value.set(i.x, i.y);
    r.uMagnification.value = el.W.magnification;
    r.uRadius.value = el.W.radius;
    r.uEdgeFalloff.value = el.W.edgeFalloff;
    r.uAspectRatio.value = (0, el.d)();
    r.uBarrelStrength.value = el.W.barrelStrength;
    r.uRingRadius.value = el.W.ringRadius;
    r.uRingThickness.value = el.W.ringThickness;
    r.uRingOpacity.value = el.W.ringOpacity;
    e.getDrawingBufferSize(c);
    let l = p.current;
    if (!l || l.image.width !== c.x || l.image.height !== c.y) {
      l?.dispose();
      (l = new o.v6(c.x, c.y)).minFilter = o.VV;
      l.magFilter = o.VV;
      p.current = l;
      r.tDiffuse.value = l;
    }
    let h = e.autoClear;
    e.autoClear = true;
    e.setRenderTarget(null);
    e.render(t, n);
    e.copyFramebufferToTexture(l, d);
    e.render(a, s);
    e.autoClear = h;
    te();
  }, 1);
  return null;
};
function te() {
  e5.current = true;
  e4 = performance.now();
}
let tt = ({
  motionRef: e,
  containerRef: t,
  cartMode: n,
  layoutBlend: a,
  onRest: l
}) => {
  let o = (0, r.useRef)(null);
  (0, r.useLayoutEffect)(() => {
    let t = e?.current;
    if (t && t.active && l && n === t.layout >= 1 && a === t.layout) {
      l();
    }
  });
  (0, i.f)(() => {
    let r = e?.current;
    if (!r || !r.active) {
      o.current = null;
      return;
    }
    te();
    let a = t.current;
    if (!a) {
      return;
    }
    let i = n && r.shelfSlide == null ? Math.max(0, Math.min(1, r.layout)) : 0;
    if (o.current !== i) {
      o.current = i;
      a.style.setProperty("--cart-scene-clip-blend", String(i));
    }
  }, -2);
  return null;
};
let tr = ({
  lookInsideOpenRef: e,
  detailOpenRef: t
}) => {
  let n = (0, l.f)(e => e.advance);
  (0, r.useEffect)(() => {
    let r = 0;
    let a = () => te();
    let i = 0;
    let l = () => {
      te();
      let e = performance.now();
      if (e - i >= 33) {
        i = e;
        U.d.current += 1;
      }
    };
    window.addEventListener("scroll", a, {
      passive: true
    });
    window.addEventListener("touchstart", a, {
      passive: true
    });
    window.addEventListener("pointermove", l, {
      passive: true
    });
    window.addEventListener("pointerdown", a, {
      passive: true
    });
    window.addEventListener("pointerup", a, {
      passive: true
    });
    window.addEventListener("click", a, {
      passive: true
    });
    window.addEventListener("keydown", a, {
      passive: true
    });
    // Our change: their own requestAnimationFrame loop now runs on gsap.ticker, the page clock Lenis moves on
    // (components/shell/site-scroll), so the book draws in the same tick as the scroll it reads (the mobile jitter).
    // Lenis is added at the front of the ticker (site-scroll.tsx, prioritized), so each tick moves the scroll before the
    // book reads it. The
    // timestamp stays in requestAnimationFrame's domain (performance.now(), ms); the idle skip below is theirs.
    let o = a => {
      (0, f.i)();
      (0, m.x)();
      let i = a < p.canvasShiftAnimatingUntilRef.current;
      let l = (e?.current ?? 0) > 0.001 || (t?.current ?? false);
      if (!e2.current && !l && !i && !e1.current && !ea.o.active) {
        return;
      }
      p.bookTexApplyAllowedRef.current = !eD.current && !(0, P.f)() && !p.pageTurnActiveLiveRef.current && !eB.current && !l && !i && a - e4 > p.bookTexApplySettleMsLiveRef.current;
      let s = (0, eF.e)("books.advance");
      n(a / 1000, true);
      s();
    };
    let tick = () => o(performance.now());
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("scroll", a);
      window.removeEventListener("touchstart", a);
      window.removeEventListener("pointermove", l);
      window.removeEventListener("pointerdown", a);
      window.removeEventListener("pointerup", a);
      window.removeEventListener("click", a);
      window.removeEventListener("keydown", a);
    };
  }, [n, e, t]);
  return null;
};
let tn = Math.PI / 180;
let ta = new o.as();
let ti = new o.FS();
let tl = ({
  stackMode: e,
  detailOpenRef: t,
  lookInsideRefs: r,
  zineOpen: n,
  activeBookIndex: a,
  detailBookIndex: l
}) => {
  (0, i.f)(() => {
    let i = n || r.some(e => (e?.current ?? 0) > 0.5);
    let o = e === "spine" || p.spineViewProgressLiveRef.current > 0.5;
    let s = p.bookPoseStateLiveRef.current;
    s.state = e === "cart" ? "cart" : i ? "lookInside" : t.current ? "details" : o ? "coverflow" : "browse";
    s.activeIndex = s.state === "details" || s.state === "lookInside" ? l ?? a : s.state === "coverflow" ? p.spineSelectionLiveRef.current.to : a;
  }, -3);
  return null;
};
let to = ({
  parallaxDisabled: e = false,
  skipIntro: t = false,
  introDuration: n = z.s,
  cartHoveredLine: a = null
}) => {
  let s = (0, l.f)(e => e.camera);
  let u = (0, l.f)(e => e.gl);
  let c = (0, r.useRef)(t ? n : 0);
  let d = (0, r.useRef)(null);
  let h = (0, r.useRef)({
    x: 0,
    y: 0
  });
  let f = (0, r.useRef)(0);
  let m = (0, r.useRef)(0);
  let g = (0, r.useRef)(new o.cE());
  (0, r.useLayoutEffect)(() => {
    d.current = s.position.z;
    if (t) {
      eD.current = false;
      return;
    }
    s.position.z = d.current - 120;
    s.updateProjectionMatrix();
  }, [s]);
  (0, r.useEffect)(() => {
    let e = u.domElement;
    let t = t => {
      if (t.pointerType === "touch") {
        return;
      }
      let r = e.getBoundingClientRect();
      let n = (t.clientX - r.left) / Math.max(1, r.width) * 2 - 1;
      let a = -((t.clientY - r.top) / Math.max(1, r.height) * 2 - 1);
      h.current.x = n;
      h.current.y = a;
      let i = p.detailCanvasShiftVwLiveRef.current / 50;
      p.homeStackPointerLiveRef.current.x = n - i;
      p.homeStackPointerLiveRef.current.y = a;
    };
    let r = () => {
      p.pointerDownLiveRef.current = true;
    };
    let n = () => {
      p.pointerDownLiveRef.current = false;
    };
    window.addEventListener("pointermove", t);
    window.addEventListener("pointerdown", r);
    window.addEventListener("pointerup", n);
    window.addEventListener("pointercancel", n);
    return () => {
      window.removeEventListener("pointermove", t);
      window.removeEventListener("pointerdown", r);
      window.removeEventListener("pointerup", n);
      window.removeEventListener("pointercancel", n);
    };
  }, [u]);
  (0, i.f)((t, r) => {
    let i = d.current ?? s.position.z;
    let l = i;
    if (c.current < n) {
      c.current = Math.min(n, c.current + r);
      let e = c.current / n;
      l = i - (1 - (e < 0.5 ? e * 2 * e : 1 - (e * -2 + 2) ** 2 / 2)) * 120;
      if (c.current >= n) {
        eD.current = false;
      }
    }
    let o = p.cameraParallaxTuningLiveRef.current;
    let u = e ? 0 : o.amount;
    f.current += (h.current.x * u - f.current) * o.ease;
    m.current += (h.current.y * u - m.current) * o.ease;
    let x = f.current;
    let v = m.current;
    let y = o.pivotX;
    let b = o.pivotY;
    let w = o.pivotZ;
    let M = l - w;
    s.position.set(y + Math.sin(x) * M, b + Math.sin(v) * M, w + Math.cos(x) * Math.cos(v) * M);
    s.lookAt(y, b, w);
    let S = p.cameraPoseOffsetLiveRef.current;
    if (S.x || S.y || S.z || S.rx || S.ry || S.rz) {
      s.position.x += S.x;
      s.position.y += S.y;
      s.position.z += S.z;
      s.quaternion.premultiply(ta.setFromEuler(ti.set(S.rx * tn, S.ry * tn, S.rz * tn, "XYZ")));
    }
    s.updateProjectionMatrix();
    let R = p.cartPanExtentsLiveRef.current;
    let k = 0;
    if (R.active && !p.homeStackIsMobileLiveRef.current) {
      let e = t.viewport.getCurrentViewport(s, g.current.set(0, 0, p.BROWSE_PLANE_Z));
      let r = e.height / 2;
      let n = (t.size.height > 0 ? e.height / t.size.height : 0) * 80;
      let i = r - n - R.topHalf;
      let l = -r + n + R.bottomHalf;
      let o = Math.max(0, R.topCenterY - i) + 1.5;
      let u = Math.max(0, l - R.bottomCenterY) + 1.5;
      let c = (p.homeStackPointerLiveRef.current.y + 1) / 2;
      k = u * (1 - c) - o * c;
      if (a) {
        let e = t.viewport.getCurrentViewport(s, g.current.set(0, b, p.BROWSE_PLANE_Z));
        let r = t.size.height > 0 ? e.height * 80 / t.size.height : 0;
        k = (0, B.X)(a, k, b - e.height / 2 + r, b + e.height / 2 - r);
      }
    }
    p.cartPanYLiveRef.current += (k - p.cartPanYLiveRef.current) * (1 - Math.exp((r || 0.016) * -8));
  });
  return null;
};
let ts = ({
  books: e,
  bookmarkSurface: n,
  getPencilBookRect: i,
  skipIntro: l = false,
  frameloopPaused: h = false,
  footerInView: f = false,
  productionViewerActive: m = false,
  productionViewerCanvasRaised: g = false,
  productionViewerView: b = 0,
  scrollProgress: M,
  scrollProgressLiveRef: P,
  activeBookIndex: ef,
  onRotationChange: em,
  rotationVelocityRef: eg,
  onBookDragStart: ex,
  onBookDragEnd: ev,
  isDetailOpen: ey = false,
  detailBookIndex: eb = null,
  cartDetailBookIndex: ew = null,
  onBookOpen: eM,
  onBrowseBookGrab: eS,
  onDetailBookClick: eR,
  onBookHoverChange: eI,
  onDetailBookHoverChange: e_,
  cartFlyTrigger: ej,
  cartFlyBookIndex: eT,
  cartRemoveTrigger: eN,
  cartRemoveBookIndex: eH,
  cartQuantitiesByBookId: eX = {},
  activeBookInCart: eY = false,
  stackMode: eV = "browse",
  cartLayoutBlend: e$ = 0,
  cartNonCartSlideBlend: eJ = 0,
  veilNonCartBooks: e4 = false,
  cartStackExitProgress: e6 = null,
  cartShelfSlideProgress: e7 = null,
  cartReturning: tn = false,
  cartTransitioning: ta = false,
  cartEntry: ti = null,
  cartEntryClockRef: ts,
  cartMotionRef: tu,
  onCartMotionRest: tc,
  clearDrawingBufferNonce: td = 0,
  lookInsideOpenProgressRef: tp,
  lookInsideCoverProgressRef: th,
  onLookInsideTopTexturesReady: tf,
  onLookInsidePageSettled: tm,
  lookInsidePreparePages: tg = false,
  lookInsidePageInteractionOpen: tx = false,
  lookInsidePeekOpen: tv = false,
  coverPeekHovered: ty = false,
  coverflowPeekHovered: tb = false,
  zineHovered: tw = false,
  zineOpen: tM = false,
  homeLookInside: tS = false,
  zinePages: tR,
  onFirstBookReady: tk,
  lookInsidePageIndex: tE,
  setLookInsidePageIndex: tC,
  zinePageIndex: tP,
  setZinePageIndex: tL,
  onLookInsideDragClose: tI,
  onLookInsideDragOpen: t_,
  invertBackCoverOpenDirection: tF,
  invertBackCoverFlapLimit: tj,
  backCoverFlapBackMaxRad: tT,
  cartPanelOpen: tA = false,
  cartHoverHighlightIndex: tO = null,
  onCartStackBookHover: tD,
  onCartStackBookClick: tB,
  onCartCanvasPointerMissed: tz,
  onLookInsideCanvasPointerMissed: tN,
  ebookHover: tH = false,
  audiobookHover: tX = false,
  magnifierActive: tW = false,
  orderConfirmationActive: tU = false
}) => {
  let tY;
  let tV;
  let t$ = (0, r.useRef)({
    x: 0,
    y: 0,
    moved: false
  });
  (0, r.useEffect)(() => {
    let e = e => {
      t$.current = {
        x: e.clientX,
        y: e.clientY,
        moved: false
      };
    };
    let t = e => {
      let t = t$.current;
      if (!t.moved && Math.hypot(e.clientX - t.x, e.clientY - t.y) > 6) {
        t.moved = true;
      }
    };
    window.addEventListener("pointerdown", e);
    window.addEventListener("pointermove", t);
    return () => {
      window.removeEventListener("pointerdown", e);
      window.removeEventListener("pointermove", t);
    };
  }, []);
  let tG = (0, r.useMemo)(() => Object.values(eX).some(e => (e ?? 0) > 0), [eX]);
  let tK = (0, r.useMemo)(() => e.map(e => e.material?.palette?.backgroundColor), [e]);
  let tZ = (0, r.useMemo)(() => {
    let t = e.map(e => e.material.material.thickness).map(e => (0, B.y)(e, 1, 0));
    let r = t.reduce((e, t) => e + t, 0) + (e.length - 1) * 0;
    let n = B.V + r / 2;
    let a = new Map();
    e.forEach((r, i) => {
      let l = t[i];
      n -= l / 2;
      a.set(r.id, n);
      n -= l / 2;
      if (i < e.length - 1) {
        n -= 0;
      }
    });
    return a;
  }, [e]);
  let tq = (0, r.useMemo)(() => {
    let t = e.map(e => (0, B.y)(e.material.material.thickness, 1, 0)).reduce((e, t) => e + t, 0) + (e.length - 1) * 0;
    return (0, B.m)(t);
  }, [e]);
  let [tQ, tJ] = (0, r.useState)(0);
  let t0 = (0, r.useRef)({
    done: false,
    seen: new Set(),
    inPlace: new Set()
  });
  let t1 = (0, r.useRef)([]);
  let t2 = (0, r.useRef)(new Set());
  (0, r.useEffect)(() => {
    if (eV !== "cart") {
      tJ(0);
      return;
    }
    if (p.homeStackIsMobileLiveRef.current) {
      tJ(t1.current.length || 999);
      return;
    }
    let e = 0;
    let t = 0;
    let r = () => {
      let n = t1.current;
      tJ(e => {
        if (e >= n.length) {
          return e;
        }
        let r = n[e];
        let a = p.coverAppliedLiveRef.current.has(r) || t2.current.has(r);
        let i = performance.now();
        if (t === 0) {
          t = i;
        }
        if (a || i - t > p.CART_REVEAL_MAX_WAIT_MS) {
          t = 0;
          return e + 1;
        } else {
          return e;
        }
      });
      e = requestAnimationFrame(r);
    };
    e = requestAnimationFrame(r);
    return () => cancelAnimationFrame(e);
  }, [eV]);
  let t5 = (0, r.useCallback)(e => {
    p.coverAppliedLiveRef.current.add(e);
  }, []);
  let t4 = (0, r.useCallback)(e => {
    p.coverLoadedLiveRef.current.add(e);
  }, []);
  let t3 = (0, r.useRef)(new Map());
  let t8 = e => {
    let t = t3.current.get(e);
    if (!t) {
      t = {
        applied: () => t5(e),
        loaded: () => t4(e)
      };
      t3.current.set(e, t);
    }
    return t;
  };
  (0, r.useEffect)(() => {
    if (p.spineRowCoverBatchReleasedLiveRef.current) {
      return;
    }
    let t = [];
    for (let r = N.m; r < e.length; r += 1) {
      t.push(r);
    }
    if (t.length === 0) {
      (0, p.releaseSpineRowCoverBatch)();
      return;
    }
    let r = 0;
    let n = 0;
    let a = () => {
      if (p.deferLoadAllowedLiveRef.current) {
        let e = performance.now();
        if (n === 0) {
          n = e;
        }
        let r = p.coverLoadedLiveRef.current;
        if (t.every(e => r.has(e)) || e - n > p.SPINE_ROW_COVER_BATCH_MAX_WAIT_MS) {
          (0, p.releaseSpineRowCoverBatch)();
          return;
        }
      }
      r = requestAnimationFrame(a);
    };
    r = requestAnimationFrame(a);
    return () => cancelAnimationFrame(r);
  }, [e.length]);
  let t6 = (0, r.useMemo)(() => {
    let t = new Map();
    if (eV !== "cart") {
      t0.current = {
        done: false,
        seen: new Set(),
        inPlace: new Set()
      };
      return {
        centersById: new Map(),
        boundsById: t,
        fitZ: 0,
        lineCount: 0,
        extents: null,
        zineLines: [],
        inPlaceIds: new Set(),
        revealRiseById: new Map()
      };
    }
    let r = e.map((e, t) => {
      let r = eX[e.id] ?? 0;
      let n = Math.min(eX[(0, eC.w)(e.id)] ?? 0, 10);
      return {
        book: e,
        catalogIndex: t,
        qty: r,
        zineQty: n,
        thickness: e.material.material.thickness
      };
    }).filter(e => e.qty > 0 || e.zineQty > 0);
    let n = t0.current;
    let a = new Set(r.map(e => e.book.id));
    for (let e of [...n.seen]) {
      if (!a.has(e)) {
        n.seen.delete(e);
        n.inPlace.delete(e);
      }
    }
    for (let e of a) {
      if (!n.seen.has(e)) {
        n.seen.add(e);
        if (n.done) {
          n.inPlace.add(e);
        }
      }
    }
    if (tQ >= r.length) {
      n.done = true;
    }
    let i = new Set(n.inPlace);
    let l = r.map(B.M);
    let o = (0, B.t)(r, tQ, ti?.bookIndex ?? null);
    let s = o.finalCenters;
    let u = new Map();
    let c = [];
    let d = new Map();
    r.forEach((e, r) => {
      let n = (0, B.L)(e, p.CART_REVEAL_ENTER_BELOW_WORLD);
      d.set(e.book.id, n);
      let {
        bookCenterY: a,
        zineCenterY: s
      } = (0, B.f)(o.centers[r], e);
      if (e.qty > 0) {
        u.set(e.book.id, a + (0, B.B)(e.thickness, e.qty));
      }
      if (e.zineQty > 0) {
        let t = i.has(e.book.id) ? 0 : ti?.bookIndex != null && e.catalogIndex < ti.bookIndex ? 1 : -1;
        c.push({
          bookId: e.book.id,
          qty: e.zineQty,
          bookQty: e.qty,
          topY: s + e.zineQty * B.s / 2,
          revealed: o.revealedIndices.has(r),
          revealSide: t,
          revealRise: n
        });
      }
      t.set(e.book.id, {
        centerY: o.centers[r],
        halfHeight: l[r] / 2
      });
    });
    t1.current = o.revealOrder.map(e => r[e].catalogIndex);
    t2.current = new Set(r.filter(e => e.qty === 0).map(e => e.catalogIndex));
    let h = new Set([...o.revealedIndices].map(e => r[e].book.id));
    let f = s.length ? {
      topCenterY: s[0],
      bottomCenterY: s[s.length - 1],
      topHalf: l[0] / 2,
      bottomHalf: l[l.length - 1] / 2
    } : null;
    return {
      centersById: u,
      boundsById: t,
      fitZ: 0,
      lineCount: r.length,
      extents: f,
      revealedIds: h,
      zineLines: c,
      inPlaceIds: i,
      revealRiseById: d
    };
  }, [e, eX, eV, tQ, ti]);
  let t7 = (0, r.useRef)([]);
  let t9 = (0, r.useMemo)(() => {
    if (eV !== "cart") {
      return t7.current = [];
    }
    let e = t6.zineLines.map(e => e.bookId).filter(e => !t7.current.includes(e));
    if (e.length > 0) {
      t7.current = [...t7.current, ...e];
    }
    return t7.current;
  }, [eV, t6.zineLines]);
  let re = tO == null ? null : e[tO];
  let rt = tA && re ? t6.boundsById.get(re.id) ?? null : null;
  (0, r.useEffect)(() => {
    let e = t6.extents;
    p.cartPanExtentsLiveRef.current = e ? {
      active: eV === "cart",
      ...e
    } : {
      active: false,
      topCenterY: 0,
      bottomCenterY: 0,
      topHalf: 0,
      bottomHalf: 0
    };
  }, [t6, eV]);
  let rr = eb != null && eb >= 0 && eb < e.length;
  let [rn, ra] = (0, r.useState)(null);
  (0, r.useEffect)(() => {
    if (rr) {
      ra(eb);
    }
  }, [eb, rr]);
  let ri = rr ? eb : rn;
  let rl = (0, r.useRef)(null);
  let ro = (0, r.useRef)(null);
  if (ri != null) {
    e[ri];
  }
  let rs = (0, r.useMemo)(() => {
    if (ri != null && !(ri < 0) && !(ri >= e.length)) {
      return e[ri].material.material;
    }
  }, [e, ri]);
  let ru = (0, r.useMemo)(() => {
    if (ri == null || ri < 0 || ri >= e.length) {
      return null;
    }
    let t = e[ri];
    if (t.pageImages && t.pageImages.length !== 0) {
      return {
        pageCount: t.pageCount ?? t.pageImages.length,
        images: t.pageImages
      };
    } else {
      return null;
    }
  }, [e, ri]);
  (0, r.useEffect)(() => {
    if (!ty) {
      return;
    }
    let t = ri != null ? e[ri] : undefined;
    if (!ru || !t) {
      return;
    }
    let r = (0, j.d)(ru.images);
    let n = r.length;
    if (n <= 1) {
      return;
    }
    let a = Math.floor((n - 1) / 2);
    let i = (0, p.getSavedLookInsidePage)(t.id);
    let l = i != null ? Math.min(Math.max(0, i), n) : a;
    let o = Math.min(j.w, n);
    let s = Math.max(0, Math.min(Math.max(0, n - o), l - 2));
    let u = [];
    for (let e = s; e < s + o; e++) {
      let t = r[e];
      if (t) {
        if (t.front && !t.front.startsWith("#")) {
          u.push(t.front);
        }
        if (t.back && !t.back.startsWith("#")) {
          u.push(t.back);
        }
      }
    }
    if (u.length) {
      u.forEach(e => (0, T.l)(e, () => {}));
    }
  }, [ty, ri, e, ru]);
  let rc = (0, r.useMemo)(() => {
    if (ri == null || ri < 0 || ri >= e.length) {
      return 1;
    }
    let t = e[ri].material.material.thickness;
    if (t) {
      return t / d.O;
    } else {
      return 1;
    }
  }, [e, ri]);
  let rd = (0, r.useMemo)(() => rs ? {
    diffuseMapBase: (0, A.K)("shared_diffuse_overlay"),
    diffuseMapCustom: (0, A.K)(rs.diffuseMapCustom),
    bumpMapBase: (0, A.K)(rs.bumpMapBase),
    bumpMapCustom: (0, A.K)(rs.bumpMapCustom),
    bumpScaleBase: rs.bumpScaleBase,
    bumpScaleCustom: rs.bumpScaleCustom
  } : null, [rs]);
  (0, r.useEffect)(() => {
    if (tx || tv) {
      (0, L.f)(rd);
    }
  }, [rd, tx, tv]);
  let rp = (0, r.useRef)(false);
  let rh = (0, r.useCallback)(() => {
    if (!rp.current) {
      rp.current = true;
      ez.current = true;
      tk?.();
    }
  }, [tk]);
  let rf = (0, r.useRef)(null);
  if (eb == null) {
    rf.current = null;
  } else if (rs && eb !== rf.current) {
    rf.current = eb;
    p.lookInsidePhysicsShaderTuningLiveRef.current = {
      ...p.lookInsidePhysicsShaderTuningLiveRef.current,
      shininess: 0.5,
      reflectiveness: rs.reflectiveness
    };
  }
  let rm = (0, r.useRef)(null);
  (0, r.useEffect)(() => {
    let e = rm.current;
    if (!e || typeof IntersectionObserver === "undefined") {
      return;
    }
    let t = new IntersectionObserver(([e]) => {
      e2.current = e.isIntersecting;
    }, {
      rootMargin: "200px"
    });
    t.observe(e);
    return () => t.disconnect();
  }, []);
  let rg = (0, r.useRef)(null);
  let [rx, rv] = (0, r.useState)(false);
  let ry = (0, r.useRef)({
    front: 0,
    back: 0
  });
  let rb = (0, r.useRef)({
    x: 0,
    y: 0
  });
  let rw = (0, r.useRef)(false);
  let rM = (0, r.useRef)(M);
  rM.current = M;
  let rS = P ?? rM;
  let rR = (0, r.useRef)(M);
  let rk = (0, r.useRef)(ef);
  let rE = (0, r.useRef)((tY = (0, w.v)(), tY?.kind === "book" ? tY.index : ef));
  let rC = (0, r.useRef)((tV = (0, w.v)(), tV?.kind !== "book" || tV.zine || tV.page == null ? z.s : z.e));
  (0, r.useEffect)(() => {
    (0, d.$)(eb ?? ef);
  }, [eb, ef]);
  (0, r.useEffect)(() => {
    let e = 0;
    let t = () => {
      if ((!eD.current || eV === "cart") && (ez.current || eV === "cart")) {
        (0, p.allowDeferLoad)();
      } else {
        e = requestAnimationFrame(t);
      }
    };
    e = requestAnimationFrame(t);
    return () => cancelAnimationFrame(e);
  }, [eV]);
  let [rP, rL] = (0, r.useState)(false);
  let [rI, r_] = (0, r.useState)(null);
  (0, r.useEffect)(() => {
    p.bookHoverIndexLiveRef.current = rI ?? -1;
  }, [rI]);
  (0, r.useEffect)(() => {
    eI?.(rP);
  }, [rP, eI]);
  let [rF, rj] = (0, r.useState)(false);
  (0, r.useEffect)(() => {
    e_?.(rF);
  }, [rF, e_]);
  let [rT, rA] = (0, r.useState)(false);
  let [rO, rD] = (0, r.useState)(1);
  let rB = (0, r.useRef)(null);
  let rz = (0, r.useRef)(null);
  (0, r.useEffect)(() => {
    rB.current = setTimeout(() => {
      let e = performance.now();
      let t = r => {
        let n = Math.min(1, (r - e) / 1500);
        rD(1 - (n < 0.5 ? n * 2 * n : 1 - (n * -2 + 2) ** 2 / 2));
        te();
        if (n < 1) {
          rz.current = requestAnimationFrame(t);
        } else {
          rz.current = null;
        }
      };
      rz.current = requestAnimationFrame(t);
    }, 2000);
    return () => {
      if (rB.current) {
        clearTimeout(rB.current);
      }
      if (rz.current) {
        cancelAnimationFrame(rz.current);
      }
    };
  }, []);
  (0, r.useEffect)(() => {
    if (M > 0.01 && rO > 0) {
      if (rB.current) {
        clearTimeout(rB.current);
        rB.current = null;
      }
      if (rz.current) {
        cancelAnimationFrame(rz.current);
        rz.current = null;
      }
      rD(0);
    }
  }, [M, rO]);
  let [rN, rH] = (0, r.useState)(false);
  (0, r.useEffect)(() => {
    let e = "";
    let t = t => {
      let r = t.target;
      if ((!r || r.tagName !== "INPUT" && r.tagName !== "TEXTAREA" && !r.isContentEditable) && !(t.key < "0") && !(t.key > "9")) {
        if ((e = (e + t.key).slice(-4)) === "4242") {
          rH(e => !e);
          e = "";
        }
      }
    };
    window.addEventListener("keydown", t);
    return () => window.removeEventListener("keydown", t);
  }, []);
  let rX = tU || rN;
  (0, r.useEffect)(() => {
    p.solitaireCartModeLiveRef.current = tU;
    if (tU) {
      p.solitaireStartTimeLiveRef.current = performance.now();
    }
  }, [tU]);
  (0, r.useEffect)(() => {
    te();
  }, [rX, tU]);
  let [rW, rU] = (0, r.useState)(false);
  let [rY, rV] = (0, r.useState)(false);
  let [r$, rG] = (0, r.useState)(false);
  let rK = (0, r.useSyncExternalStore)(ea.n, ea.Z, () => false);
  e1.current = r$;
  let [rZ, rq] = (0, r.useState)(0);
  let rQ = (0, r.useCallback)(() => rq(e => e + 1), []);
  let [rJ, r0] = (0, r.useState)(true);
  let [r1, r2] = (0, r.useState)(true);
  let r5 = (0, r.useCallback)(e => {
    r2(e);
    eW.current = e;
  }, []);
  let r4 = (0, r.useCallback)(() => e1.current ? "huds" : p.pageTurnActiveLiveRef.current || eB.current ? "reading" : Math.max(th?.current ?? 0, tp?.current ?? 0) > 0.001 ? "lookInside" : Q.e.intensity > 0.001 || J.l.intensity > 0.001 ? "effect" : p.bookOpenTransitionLiveRef.current.active ? "openTransition" : null, [th, tp]);
  let r3 = (0, r.useRef)(-1);
  let r8 = (0, r.useCallback)(() => {
    let e = e5.current;
    e5.current = false;
    if (p.bookTexAppliedNonceRef.current !== r3.current) {
      r3.current = p.bookTexAppliedNonceRef.current;
      e = true;
    }
    return e;
  }, []);
  let r6 = (0, r.useMemo)(() => (0, ei.R)(), []);
  let r7 = (0, r.useCallback)(e => e.startsWith("uHologram") && Q.e.intensity <= 0.001 || e.startsWith("uRadio") && J.l.intensity <= 0.001, []);
  let r9 = (0, r.useRef)(null);
  let [ne, nt] = (0, r.useState)(false);
  (0, r.useEffect)(() => {
    let e = "";
    let t = null;
    let r = r => {
      let n = r.target;
      if ((!n || n.tagName !== "INPUT" && n.tagName !== "TEXTAREA" && !n.isContentEditable) && r.key.length === 1 && /[a-zA-Z]/.test(r.key)) {
        e = (e + r.key.toLowerCase()).slice(-8);
        if (t) {
          clearTimeout(t);
        }
        t = setTimeout(() => {
          e = "";
          t = null;
        }, 1200);
        if (e.endsWith("hud")) {
          e = "";
          if (t) {
            clearTimeout(t);
          }
          t = null;
          nt(e => !e);
        }
      }
    };
    window.addEventListener("keydown", r);
    return () => {
      window.removeEventListener("keydown", r);
      if (t) {
        clearTimeout(t);
      }
    };
  }, []);
  let nr = (0, r.useMemo)(() => e.some((e, t) => t === ef || ey && eb != null && eb === t), [e, ef, ey, eb]) && (p.SHOW_BOOK_COVER_DIAGNOSTICS_HUD || ne);
  (0, r.useEffect)(() => {
    p.productionViewerActiveLiveRef.current = !!m;
    return () => {
      p.productionViewerActiveLiveRef.current = false;
    };
  }, [m]);
  (0, r.useEffect)(() => {
    let e = e => {};
    window.addEventListener("keydown", e);
    return () => window.removeEventListener("keydown", e);
  }, []);
  (0, r.useEffect)(() => {}, []);
  (0, r.useEffect)(() => {
    let e = e => {
      if (e.key !== "L" || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      let t = e.target;
      let r = t?.tagName;
      if (r !== "INPUT" && r !== "TEXTAREA" && r !== "SELECT" && !t.isContentEditable) {
        rv(e => {
          U.o.current = !e;
          return !e;
        });
      }
    };
    window.addEventListener("keydown", e);
    return () => window.removeEventListener("keydown", e);
  }, []);
  let [nn, na] = (0, r.useState)(p.LOOK_INSIDE_PHYSICS_PORTAL_BEND);
  let [ni, nl] = (0, r.useState)(p.LOOK_INSIDE_PHYSICS_PORTAL_GRAVITY_MUL);
  let [no, ns] = (0, r.useState)(p.LOOK_INSIDE_PHYSICS_PORTAL_BEND_FALLOFF);
  let [nu, nc] = (0, r.useState)(p.LOOK_INSIDE_PHYSICS_PORTAL_STRETCH);
  let [nd, np] = (0, r.useState)(p.LOOK_INSIDE_PHYSICS_PORTAL_SPINE_ROT_DEG);
  let [nh, nf] = (0, r.useState)(p.LOOK_INSIDE_PHYSICS_PORTAL_DAMPING);
  let [nm, ng] = (0, r.useState)(p.LOOK_INSIDE_PHYSICS_PORTAL_CURL_STRENGTH);
  let [nx, nv] = (0, r.useState)(p.LOOK_INSIDE_PHYSICS_PORTAL_CURL_FALLOFF);
  let [ny, nb] = (0, r.useState)(p.LOOK_INSIDE_PHYSICS_PORTAL_GROUND_OPEN_DEG);
  let [nw, nM] = (0, r.useState)(false);
  let [nS, nR] = (0, r.useState)(p.ZINE_PHYSICS_DEFAULTS.stiffness);
  let [nk, nE] = (0, r.useState)(p.ZINE_PHYSICS_DEFAULTS.gravity);
  let [nC, nP] = (0, r.useState)(p.ZINE_PHYSICS_DEFAULTS.damping);
  let [nL, nI] = (0, r.useState)(p.ZINE_PHYSICS_DEFAULTS.bendFalloff);
  let [n_, nF] = (0, r.useState)(p.ZINE_PHYSICS_DEFAULTS.curlStrength);
  let [nj, nT] = (0, r.useState)(p.ZINE_PHYSICS_DEFAULTS.curlFalloff);
  let [nA, nO] = (0, r.useState)(p.ZINE_PHYSICS_DEFAULTS.tipFoldStrength);
  let [nD, nB] = (0, r.useState)(p.ZINE_PHYSICS_DEFAULTS.tipFoldFalloff);
  let [nz, nN] = (0, r.useState)(p.ZINE_PHYSICS_DEFAULTS.groundOpenDeg);
  let [nH, nX] = (0, r.useState)(false);
  let nW = (0, r.useRef)(null);
  let nU = (0, r.useRef)(false);
  let nY = (0, r.useCallback)(() => {
    rA(true);
    if (nW.current) {
      clearTimeout(nW.current);
    }
    nW.current = setTimeout(() => {
      rA(false);
      nW.current = null;
    }, 150);
  }, []);
  (0, r.useEffect)(() => {
    if (nU.current) {
      nY();
    } else {
      nU.current = true;
    }
    return () => {
      if (nW.current) {
        clearTimeout(nW.current);
      }
    };
  }, [M, nY]);
  (0, r.useEffect)(() => {
    if (eV !== "cart") {
      window.addEventListener("scroll", nY, {
        passive: true
      });
      return () => window.removeEventListener("scroll", nY);
    }
  }, [eV, nY]);
  (0, r.useEffect)(() => {
    if (ej !== undefined && ej !== 0) {
      rA(false);
      if (nW.current) {
        clearTimeout(nW.current);
        nW.current = null;
      }
    }
  }, [ej]);
  let nV = (0, r.useRef)(new Map());
  let [n$, nG] = (0, r.useState)(new Map(e.map(e => [e.id, 0])));
  (0, r.useEffect)(() => {
    let t = e[rk.current];
    if (t && rk.current !== ef) {
      nV.current.delete(t.id);
    }
    rk.current = ef;
  }, [ef, e]);
  let nK = (0, r.useCallback)(e => nV.current.get(e) || eO, []);
  let nZ = (0, r.useCallback)(t => {
    let r = e[ef];
    if (r) {
      nV.current.set(r.id, t);
      em?.(t);
    }
  }, [ef, e, em]);
  let nq = (0, r.useRef)(eV);
  (0, r.useEffect)(() => {
    if (nq.current === "cart" && eV === "browse") {
      nV.current.clear();
    }
    nq.current = eV;
  }, [eV]);
  let nQ = e[ef]?.id || "";
  let nJ = eV !== "cart";
  let n0 = tF ?? p.BACK_COVER_OPEN_DIRECTION_INVERT;
  let n1 = tj ?? p.BACK_COVER_FLAP_LIMIT_INVERT;
  let n2 = tT !== undefined ? tT : p.BACK_COVER_FLAP_BACK_MAX_RAD;
  let n5 = (0, r.useMemo)(() => n2, [n2]);
  let {
    rotation: n4,
    isDragging: n3,
    isBookDrag: n8,
    handlers: n6,
    commitBookRotation: n7,
    spinTargetRef: n9
  } = (0, D.f)({
    isActive: nJ,
    bookId: nQ,
    initialRotation: nK(nQ),
    onRotationChange: nZ,
    velocityRef: eg,
    visibleVelocityRef: rb,
    coverBoneLagRadRef: ry,
    invertBackCoverFlapLimit: n1,
    backCoverFlapBackMaxRad: n5,
    coverFlapStackCoupleRef: rw,
    containerRef: rm
  });
  (0, r.useEffect)(() => {
    let t;
    let r = performance.now();
    let n = () => {
      let a = performance.now();
      let i = (a - r) / 300;
      r = a;
      let l = true;
      nG(t => {
        let r = new Map(t);
        let n = false;
        e.forEach((e, a) => {
          let o = t.get(e.id) || 0;
          let s = +(a === ef);
          if (Math.abs(o - s) > 0.01) {
            let t = o + (s - o) * Math.min(i * 3, 1);
            r.set(e.id, t);
            n = true;
            l = false;
          } else if (o !== s) {
            r.set(e.id, s);
            n = true;
          }
        });
        if (n) {
          return r;
        } else {
          return t;
        }
      });
      if (l) {
        t = 0;
        return;
      }
      t = requestAnimationFrame(n);
    };
    t = requestAnimationFrame(n);
    return () => {
      if (t) {
        cancelAnimationFrame(t);
      }
    };
  }, [ef, e]);
  let ae = (0, r.useCallback)(e => {
    n7(e);
  }, [n7]);
  (0, r.useEffect)(() => {
    if (ey) {
      rL(false);
    }
  }, [ey]);
  let [at, ar] = (0, r.useState)(false);
  let [an, aa] = (0, r.useState)(false);
  (0, r.useEffect)(() => {
    let e = () => ar(false);
    window.addEventListener("pointerup", e);
    window.addEventListener("pointercancel", e);
    return () => {
      window.removeEventListener("pointerup", e);
      window.removeEventListener("pointercancel", e);
    };
  }, []);
  let ai = (0, r.useRef)(false);
  (0, r.useEffect)(() => {
    if (!ai.current && n3) {
      ex?.();
    } else if (ai.current && !n3) {
      ev?.();
    }
    ai.current = n3;
  }, [n3, ex, ev]);
  (0, r.useEffect)(() => {
    if (typeof window.matchMedia == "function" && window.matchMedia("(hover: none)").matches) {
      return;
    }
    let e = n3 || at || an;
    let t = document.body.style;
    t.userSelect = e ? "none" : "";
    t.webkitUserSelect = e ? "none" : "";
    t.cursor = e ? "grabbing" : "";
    return () => {
      t.userSelect = "";
      t.webkitUserSelect = "";
      t.cursor = "";
    };
  }, [n3, at, an]);
  let al = (0, r.useRef)(ey);
  (0, r.useEffect)(() => {
    al.current = ey;
  }, [ey]);
  let ao = (0, r.useRef)(0);
  let as = (0, r.useSyncExternalStore)(eP.y, () => eP.$.current.nonce, () => 0);
  let [au, ac] = (0, r.useState)(false);
  let ad = (0, r.useRef)(ey);
  let ap = (0, r.useRef)(false);
  (0, r.useEffect)(() => {
    if (tx || au) {
      ap.current = true;
    }
  }, [tx, au]);
  (0, r.useMemo)(() => {
    if (ey) {
      ao.current = 0;
    } else if (ad.current) {
      ao.current = ap.current ? p.LOOK_INSIDE_PHYSICS_PORTAL_CLOSE_HOLD_FRAMES : 0;
      ap.current = false;
    }
    ad.current = ey;
    return 0;
  }, [ey]);
  let [ah, af] = (0, r.useState)(null);
  let [am, ag] = (0, r.useState)(false);
  let ax = (0, r.useRef)(ey);
  ax.current = ey;
  let av = (0, r.useCallback)(() => {
    af(null);
  }, []);
  let ay = (0, r.useCallback)(e => {
    if (e !== null || !ax.current && !(ao.current > 0)) {
      af(e);
    }
  }, []);
  let [ab, aw] = (0, r.useState)(false);
  let [aM, aS] = (0, r.useState)(false);
  let aR = (0, r.useRef)(null);
  let ak = (0, r.useRef)(null);
  (0, r.useEffect)(() => {
    if (tx) {
      aR.current = setTimeout(() => {
        aw(true);
      }, 300);
      ak.current = setTimeout(() => {
        aS(true);
      }, 700);
    } else {
      aS(false);
      if (ak.current) {
        clearTimeout(ak.current);
        ak.current = null;
      }
      if (aR.current) {
        clearTimeout(aR.current);
        aR.current = null;
      }
      let e = 0;
      let t = () => {
        if (Math.max(th?.current ?? 0, tp?.current ?? 0) <= 0.001) {
          aw(false);
        } else {
          e = requestAnimationFrame(t);
        }
      };
      t();
      return () => cancelAnimationFrame(e);
    }
    return () => {
      if (aR.current) {
        clearTimeout(aR.current);
      }
    };
  }, [tx, th, tp]);
  let aE = (0, r.useRef)(tE);
  (0, r.useEffect)(() => {
    aE.current = tE;
  }, [tE]);
  let aC = (0, r.useRef)(0.5);
  let aP = (0, r.useRef)(0.5);
  let aL = (0, r.useRef)(0);
  (0, r.useEffect)(() => {
    let t = eb != null ? e[eb] : undefined;
    let r = t?.pageCount ? Math.ceil(t.pageCount / 2) : 0;
    aP.current = r > 0 ? Math.min(1, Math.max(0, tE / r)) : 0.5;
    if (!aL.current) {
      let e = () => {
        let t = aC.current;
        let r = aP.current;
        let n = t + (r - t) * 0.14;
        if (Math.abs(r - n) < 0.0004) {
          aC.current = r;
          aL.current = 0;
          return;
        }
        aC.current = n;
        aL.current = requestAnimationFrame(e);
      };
      aL.current = requestAnimationFrame(e);
    }
  }, [tE, eb, e]);
  (0, r.useEffect)(() => () => {
    if (aL.current) {
      cancelAnimationFrame(aL.current);
    }
  }, []);
  let aI = (0, r.useRef)(0);
  let a_ = (0, r.useRef)(0);
  (0, r.useEffect)(() => {
    let e = e => {
      if (e.key === "]") {
        aI.current += Math.PI / 2;
      } else {
        if (e.key !== "[") {
          return;
        }
        aI.current -= Math.PI / 2;
      }
      console.log("[book rot] yaw =", Math.round(aI.current * 180 / Math.PI), "  pitch =", Math.round(a_.current * 180 / Math.PI), "deg");
      te();
    };
    window.addEventListener("keydown", e);
    return () => window.removeEventListener("keydown", e);
  }, []);
  let aF = (0, r.useRef)([]);
  let aj = (0, r.useRef)((0, j.Y)());
  let aT = (0, r.useRef)(null);
  let [aA, aO] = (0, r.useState)([]);
  (0, r.useEffect)(() => {
    let e = tR ?? [];
    if (e.length !== 0 && tM) {
      aO((0, S.S)(e));
      tL(0);
      az.current = 0;
    } else {
      aO([]);
    }
  }, [tR, tM, tL]);
  let aD = ey && tM && aA.length > 0;
  (0, r.useEffect)(() => {
    te();
  }, [tw, tM]);
  let aB = (0, r.useRef)([]);
  let az = (0, r.useRef)(0);
  az.current = tP;
  let aN = (0, r.useRef)(0);
  aN.current = aA.length;
  let aH = (0, r.useRef)(null);
  let aX = (0, r.useRef)(null);
  let [aW, aU] = (0, r.useState)(null);
  let aY = ri != null && e[ri] ? `${e[ri].id}:zine` : undefined;
  let aV = (0, r.useCallback)(() => {
    let e = U.n.current;
    if (e) {
      return {
        left: e.leftPx,
        top: e.topPx,
        width: e.widthPx,
        height: e.heightPx
      };
    } else {
      return null;
    }
  }, []);
  let a$ = (0, r.useCallback)((e, t) => {
    let r = aN.current;
    if (e === "forward" && az.current < r) {
      (0, O.z)("forward", t);
      tL(e => Math.min(r, e + 1));
    } else if (e === "backward" && az.current > 0) {
      (0, O.z)("backward", t);
      tL(e => Math.max(0, e - 1));
    }
  }, []);
  let aG = (0, _.f)({
    pageWidth: j.c,
    dragCanvasElRef: aH,
    spineScreenXRef: U.j
  }, aB, a$);
  (0, F.l)({
    active: aD,
    pageTurnReady: aD,
    dragController: aG,
    bookRectElRef: aH,
    canvasContainerRef: rm,
    markDirty: te,
    surface: F.o
  });
  (0, r.useEffect)(() => {
    let e = e => {
      if (!e.type.startsWith("touch") && e.pointerType !== "touch") {
        if (aG.isDragging) {
          aG.onPointerUp(e);
        }
        aa(false);
      }
    };
    let t = e => {
      if (e.pointerType !== "touch") {
        if (aG.isDragging) {
          aG.onPointerMove(e);
        } else if (tM) {
          aG.onHover(e);
        }
      }
    };
    window.addEventListener("pointerup", e);
    window.addEventListener("mouseup", e);
    window.addEventListener("pointermove", t);
    return () => {
      window.removeEventListener("pointerup", e);
      window.removeEventListener("mouseup", e);
      window.removeEventListener("pointermove", t);
      aG.onHoverEnd();
    };
  }, [aG, tM]);
  (0, r.useEffect)(() => {
    if (!tM) {
      return;
    }
    let e = e => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        if (az.current < aN.current) {
          (0, O.z)("forward", 0);
          tL(e => Math.min(aN.current, e + 1));
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (az.current > 0) {
          (0, O.z)("backward", 0);
          tL(e => Math.max(0, e - 1));
        }
      }
    };
    window.addEventListener("keydown", e);
    return () => window.removeEventListener("keydown", e);
  }, [tM]);
  (0, r.useEffect)(() => {
    let e = 0;
    let t = () => {
      let r = aH.current;
      if (r) {
        let e = U.n.current;
        if (e && tM) {
          r.style.display = "block";
          r.style.transform = `translate(${e.leftPx}px, ${e.topPx}px)`;
          r.style.width = `${Math.max(0, e.widthPx)}px`;
          r.style.height = `${Math.max(0, e.heightPx)}px`;
        } else {
          r.style.display = "none";
        }
      }
      e = requestAnimationFrame(t);
    };
    e = requestAnimationFrame(t);
    return () => cancelAnimationFrame(e);
  }, [tM]);
  let [aK, aZ] = (0, r.useState)(0);
  let aq = (0, r.useCallback)(() => {
    aZ(e => e + 1);
  }, []);
  let aQ = (0, r.useRef)(false);
  (0, r.useEffect)(() => {
    if (tx && !aQ.current) {
      aZ(e => e + 1);
    }
    aQ.current = tx;
  }, [tx]);
  let aJ = (0, r.useCallback)((t, r) => {
    let n = eb != null ? e[eb] : undefined;
    let a = n?.pageCount ? Math.ceil(n.pageCount / 2) : 0;
    if (t === "forward" && aE.current < a) {
      console.log(`[PGDBG] handleLookInsideTurnComplete forward: index ${aE.current}→${aE.current + 1} (lastLeaf=${a})`);
      (0, O.z)("forward", r);
      tC(e => e + 1);
    } else if (t === "backward" && aE.current > 0) {
      console.log(`[PGDBG] handleLookInsideTurnComplete backward: index ${aE.current}→${aE.current - 1}`);
      (0, O.z)("backward", r);
      tC(e => e - 1);
    } else {
      console.log(`[PGDBG] handleLookInsideTurnComplete BLOCKED dir=${t} index=${aE.current} lastLeaf=${a}`);
    }
  }, [tC, eb, e]);
  let a0 = (0, r.useCallback)((t, r) => {
    let n = eb != null ? e[eb] : undefined;
    let a = n?.pageCount ? Math.ceil(n.pageCount / 2) : 0;
    if (r <= I.f) {
      (0, O.z)(t, 1);
    }
    tC(e => Math.max(0, Math.min(a, e + (t === "forward" ? r : -r))));
  }, [tC, eb, e]);
  let a1 = (0, _.f)({
    pageWidth: j.c,
    dragCanvasElRef: rg,
    spineScreenXRef: U.c,
    chunkGestureRef: aj
  }, aF, aJ);
  let a2 = (0, r.useRef)(tx);
  (0, r.useEffect)(() => {
    a2.current = tx;
  }, [tx]);
  let a5 = (0, r.useCallback)(t => {
    let r = U.c.current;
    if (r == null) {
      return false;
    }
    let n = eb != null ? e[eb] : undefined;
    let a = n?.pageCount ? Math.ceil(n.pageCount / 2) : 0;
    let i = aE.current;
    return !!(t < r ? i <= 0 : a > 0 && i >= a) && (tI?.(), true);
  }, [eb, e, tI]);
  (0, F.l)({
    active: tx,
    pageTurnReady: aM && ah != null,
    dragController: a1,
    bookRectElRef: rg,
    canvasContainerRef: rm,
    markDirty: te,
    onTap: a5
  });
  (0, r.useEffect)(() => {
    if (tx) {
      let t = eb != null ? e[eb] : undefined;
      let r = t?.pageCount ? Math.ceil(t.pageCount / 2) : 0;
      let n = Math.max(0, t?.startPage ?? N.S);
      let a = t ? (0, p.getSavedLookInsidePage)(t.id) : null;
      tC(r > 0 ? Math.min(a != null ? Math.max(0, a) : n, r) : a != null ? Math.max(0, a) : n);
    }
  }, [tx, eb, e, tC]);
  (0, r.useEffect)(() => {
    if (!tx || eb == null) {
      return;
    }
    let t = e[eb];
    if (t) {
      (0, p.setSavedLookInsidePage)(t.id, tE);
    }
  }, [tE, tx, eb, e]);
  (0, r.useEffect)(() => {
    if (!tx) {
      return;
    }
    let e = requestAnimationFrame(() => a1.refreshHoverToTop());
    return () => cancelAnimationFrame(e);
  }, [tE, tx, a1]);
  let a4 = (0, r.useCallback)(e => {
    if (nJ && !tx) {
      n6.onMouseDown(e);
    }
  }, [nJ, tx, n6]);
  let a3 = (0, r.useCallback)(e => !!tx && !!aM && !!ah && (a1.onPointerDown(e, undefined, {
    allowGather: e.pointerType !== "touch"
  }), a1.isDragging), [tx, aM, ah, a1]);
  (0, r.useEffect)(() => {
    let e = e => {
      if (!e.type.startsWith("touch") && e.pointerType !== "touch" && a1.isDragging) {
        a1.onPointerUp(e);
      }
    };
    let t = e => {
      if (e.pointerType !== "touch") {
        if (a1.isDragging) {
          a1.onPointerMove(e);
        } else if (tx && aM && ah) {
          a1.onHover(e);
        }
      }
    };
    window.addEventListener("pointerup", e);
    window.addEventListener("mouseup", e);
    window.addEventListener("pointercancel", e);
    window.addEventListener("touchend", e);
    window.addEventListener("touchcancel", e);
    window.addEventListener("pointermove", t);
    return () => {
      window.removeEventListener("pointerup", e);
      window.removeEventListener("mouseup", e);
      window.removeEventListener("pointercancel", e);
      window.removeEventListener("touchend", e);
      window.removeEventListener("touchcancel", e);
      window.removeEventListener("pointermove", t);
      a1.onHoverEnd();
    };
  }, [a1, tx, aM, ah]);
  (0, r.useEffect)(() => {
    let e = 0;
    let t = 0;
    let r = false;
    let n = false;
    let a = 0;
    let i = 0;
    let l = (0, x.f)();
    let o = p.spineTouchGestureLiveRef.current;
    let s = () => {
      o.tracking = r;
      o.horizontal = n;
      o.startX = e;
      o.startY = t;
    };
    let u = (0, v.x)(() => (0, y.n)() === "shelf");
    let c = l => {
      if (l.touches.length !== 1 && r && n) {
        (0, p.endSpineDrag)(0);
      }
      r = false;
      s();
      if (l.touches.length !== 1) {
        return;
      }
      if ((0, p.spineViewProgressFor)(p.scrollProgressDirectLiveRef.current) <= 0) {
        (0, eF.T)("books.touchGate", "no-spine-view");
        return;
      }
      if (Y.jZ.current) {
        (0, eF.T)("books.touchGate", "artifacts");
        return;
      }
      if (a2.current) {
        (0, eF.T)("books.touchGate", "look-inside");
        return;
      }
      let o = rm?.current;
      if (o) {
        let e = o.getBoundingClientRect();
        if (e.bottom < 0 || e.top > window.innerHeight) {
          (0, eF.T)("books.touchGate", "canvas-offscreen");
          return;
        }
      }
      let u = l.touches[0];
      if (!u) {
        return;
      }
      if ((0, el.r)(u.clientX, u.clientY)) {
        (0, eF.T)("books.touchGate", "magnifier");
        return;
      }
      let c = p.spineRowTouchBandLiveRef.current;
      if (u.clientY < c.top || u.clientY > c.bottom) {
        (0, eF.T)("books.touchGate", `off-band y=${Math.round(u.clientY)} band=${Math.round(c.top)}..${Math.round(c.bottom)}`);
      } else if ((0, p.spineRowTakesSwipe)()) {
        (0, eF.T)("books.touchGate", `took assemble=${p.spineRowAssembleLiveRef.current.toFixed(2)}`);
        e = u.clientX;
        t = u.clientY;
        a = u.clientX;
        i = u.clientY;
        r = true;
        n = false;
        s();
      } else {
        (0, eF.T)("books.touchGate", `row-held assemble=${p.spineRowAssembleLiveRef.current.toFixed(2)}`);
      }
    };
    let d = o => {
      if (!r) {
        return;
      }
      let u = o.touches[0];
      if (!u) {
        return;
      }
      let c = u.clientX - e;
      let d = u.clientY - t;
      if (!n) {
        if (Math.hypot(c, d) < 8) {
          return;
        }
        n = Math.abs(c) > Math.abs(d);
        (0, eF.T)("books.touchAxis", n ? "horizontal" : `vertical dx=${Math.round(c)} dy=${Math.round(d)}`);
        if (!n) {
          r = false;
          s();
          return;
        }
        s();
        (0, p.beginSpineDrag)();
        l.reset(u.clientX, performance.now());
        a = u.clientX;
      }
      (0, p.moveSpineDrag)(u.clientX - a);
      l.add(u.clientX, performance.now());
      if (eg?.current) {
        let e = u.clientY - i;
        eg.current.y += e * 0.003;
      }
      a = u.clientX;
      i = u.clientY;
    };
    let h = e => {
      if (r) {
        r = false;
        s();
        if (n) {
          (0, p.endSpineDrag)(e.type === "touchcancel" ? 0 : l.release(performance.now()));
        }
      }
    };
    window.addEventListener("touchstart", c, {
      passive: true
    });
    window.addEventListener("touchmove", d, {
      passive: true
    });
    window.addEventListener("touchend", h);
    window.addEventListener("touchcancel", h);
    return () => {
      u();
      window.removeEventListener("touchstart", c);
      window.removeEventListener("touchmove", d);
      window.removeEventListener("touchend", h);
      window.removeEventListener("touchcancel", h);
      if (r && n) {
        (0, p.endSpineDrag)(0);
      }
    };
  }, [e.length]);
  let a8 = !!tp && ah != null && (ey && eb != null && tx || ao.current > 0 || eb != null && au);
  (0, r.useEffect)(() => {
    eB.current = a8;
    if (a8) {
      te();
    }
  }, [a8]);
  return (0, t.jsxs)(t.Fragment, {
    children: [r$ ? (0, t.jsxs)(es.f, {
      children: [(0, t.jsx)(eG, {
        bookCount: e.length,
        onCanvasRemount: rQ,
        r3fEnabled: rJ,
        bgEnabled: r1,
        onR3fToggle: r0,
        onBgToggle: r5
      }), (0, t.jsx)(eL.x, {
        bookConfig: e[ef]
      }), p.SHOW_HOME_STACK_LIGHTS_HUD && (0, t.jsx)(V.f, {
        inline: true
      }), (0, t.jsx)($.f, {
        inline: true
      }), (0, t.jsx)(G.f, {
        inline: true
      }), (0, t.jsx)(K.f, {
        inline: true
      }), m && (0, t.jsx)(Z.f, {
        inline: true,
        currentView: b
      }), (0, t.jsx)(eo.f, {
        inline: true,
        activeBookId: nQ,
        activeBookTitle: e[ef]?.title,
        ebookHover: tH,
        hologramForceOn: rW,
        onHologramForceToggle: rU,
        audiobookHover: tX,
        radioForceOn: rY,
        onRadioForceToggle: rV,
        bend: nn,
        gravityMul: ni,
        bendFalloff: no,
        stretch: nu,
        spineRotDeg: nd,
        damping: nh,
        curlStrength: nm,
        curlFalloff: nx,
        groundOpenDeg: ny,
        wireframe: nw,
        onBendChange: na,
        onGravityMulChange: nl,
        onBendFalloffChange: ns,
        onStretchChange: nc,
        onSpineRotDegChange: np,
        onDampingChange: nf,
        onCurlStrengthChange: ng,
        onCurlFalloffChange: nv,
        onGroundOpenDegChange: nb,
        onWireframeChange: nM
      }), (0, t.jsx)(k.f, {
        inline: true,
        stiffness: nS,
        gravity: nk,
        damping: nC,
        bendFalloff: nL,
        curlStrength: n_,
        curlFalloff: nj,
        tipFoldStrength: nA,
        tipFoldFalloff: nD,
        groundOpenDeg: nz,
        wireframe: nH,
        onStiffnessChange: nR,
        onGravityChange: nE,
        onDampingChange: nP,
        onBendFalloffChange: nI,
        onCurlStrengthChange: nF,
        onCurlFalloffChange: nT,
        onTipFoldStrengthChange: nO,
        onTipFoldFalloffChange: nB,
        onGroundOpenDegChange: nN,
        onWireframeChange: nX
      }), (0, t.jsx)(E.f, {
        inline: true
      }), nr && (0, t.jsx)(s.f, {
        snapshotRef: r9,
        inline: true
      })]
    }) : null, (0, t.jsx)(X.f, {
      bookCount: e.length,
      debug: rx,
      lookInsidePageInteractionOpen: !!tx,
      lookInsidePeekOpen: tv,
      isDragging: n3,
      startBookRotate: a4,
      lookInsideOnPointerDown: a3,
      onLookInsideCoverClick: a5,
      onDetailHover: e => {
        if (e != null || !n3 && !a1.isDragging) {
          rj(e != null && e === eb);
        }
      },
      onBookOpen: eM,
      onBrowseBookGrab: eS,
      onDetailBookClick: eR,
      onCartHover: tD,
      onCartClick: tB,
      onBrowseHover: r_,
      onBookPointerDown: () => {
        if (!p.homeStackIsMobileLiveRef.current) {
          ar(true);
        }
      },
      setBookHovered: rL,
      detailRectElRef: rg,
      canvasContainerRef: rm,
      cartOpen: eV === "cart",
      isScrolling: rT
    }), (0, t.jsx)(H.f, {
      ref: rm,
      style: {
        display: rJ ? undefined : "none",
        clipPath: ta && !tU ? "none" : undefined,
        "--cart-scene-clip-blend": eV === "cart" ? Math.max(0, Math.min(1, e$)) : 0
      },
      $receiptCard: tU,
      $isDetailOpen: ey,
      $stackAboveCartBackdrop: eV === "cart" && tA && !ta && e$ >= 1,
      $hologramActive: tH || tX || rW,
      $productionViewer: false,
      $footerInView: f,
      children: (0, t.jsxs)(a.f, {
        dpr: [1, eU.dpr],
        resize: {
          scroll: false,
          debounce: {
            scroll: 50,
            resize: 0
          }
        },
        frameloop: "never",
        onPointerMissed: () => {
          if (eV === "cart" && tA) {
            tz?.();
          } else if (!t$.current.moved && Math.max(th?.current ?? 0, tp?.current ?? 0) > 0.001) {
            tN?.();
          }
        },
        shadows: "percentage",
        camera: {
          fov: 18,
          near: 1,
          far: 1000,
          position: [0, 0, 54]
        },
        gl: {
          antialias: eU.antialias,
          alpha: true,
          powerPreference: "high-performance",
          preserveDrawingBuffer: eU.preserveDrawingBuffer
        },
        onCreated: e => {
          let t = e.gl;
          t.shadowMap.enabled = true;
          t.shadowMap.type = o.i8;
        },
        children: [(0, t.jsx)(eQ, {
          name: "bookstack"
        }), !h && (0, t.jsx)(tr, {
          lookInsideOpenRef: th ?? tp,
          detailOpenRef: al
        }), r6.enabled && (0, t.jsx)(ee.f, {
          leased: r4,
          takeDirty: r8,
          suspended: tW || rK,
          debug: r6.debug,
          ignoreUniform: r7
        }), (0, t.jsx)(e0, {
          rawRef: rS,
          smoothedRef: rR
        }), (0, t.jsx)(tt, {
          motionRef: tu,
          containerRef: rm,
          cartMode: eV === "cart",
          layoutBlend: e$,
          onRest: tc
        }), (0, t.jsx)(e3, {}), r$ && (0, t.jsx)(ep.f, {}), (0, t.jsx)(tl, {
          stackMode: eV,
          detailOpenRef: al,
          lookInsideRefs: [th, tp],
          zineOpen: !!tM,
          activeBookIndex: ef,
          detailBookIndex: eb ?? null
        }), (0, t.jsx)(to, {
          parallaxDisabled: m || eV === "cart",
          skipIntro: l,
          introDuration: rC.current,
          cartHoveredLine: rt
        }), (0, t.jsx)(q.f, {
          cartSmearAllowed: !tG,
          activeBookInCart: eY && eV !== "cart",
          trailMode: rX,
          isScrolling: rT,
          clearDrawingBufferNonce: td
        }), (0, t.jsx)(eu.f, {
          lookInsideOpenProgressRef: tp,
          lookInsideCoverProgressRef: th,
          bookBackgroundColor: e[eb ?? ef]?.material.palette.backgroundColor,
          bookPaletteColors: tK,
          zineOpen: tM
        }), (0, t.jsx)(eq, {
          holdoutFramesRef: ao,
          onHoldoutComplete: av,
          lookInsideCoverProgressRef: th,
          lookInsideOpenProgressRef: tp
        }), (0, t.jsx)(eZ, {
          lipRef: tp,
          coverRef: th,
          onChange: ac
        }), as > 0 && (0, t.jsx)(r.Suspense, {
          fallback: null,
          children: (0, t.jsx)(eA, {})
        }), (0, t.jsx)(e8, {}), (0, t.jsx)(C.f, {
          active: a8,
          warmKey: rd?.diffuseMapCustom
        }), (0, t.jsx)(ed.f, {}), !m && !g && !rX && (0, t.jsx)(ec.f, {
          isDetailOpen: ey,
          lookInsideProgressRef: tp
        }), (0, t.jsxs)(r.Suspense, {
          fallback: (0, t.jsx)(eK, {}),
          children: [e.map((n, a) => {
            let i = eV === "cart" && e7 != null ? "browse" : eV;
            let o = n$.get(n.id) || 0;
            let s = a === ef;
            let u = s ? n4 : nK(n.id);
            let c = eX[n.id] ?? 0;
            let d = ey && eb != null && eb === a;
            let h = (d || aT.current === a) && ab || m && d || d && tS;
            let f = i === "cart" || ey ? i : (0, N.R)(a, rR.current) ? "spine" : i;
            let x = a === N.J && c > 1 && !h && !ey && M - a > 0;
            let v = (h || f === "spine") && !x ? 1 : Math.min(Math.max(c, 1), 10);
            let y = rO > 0.001 && eV !== "cart";
            let w = i === "cart" && c > 0 || y;
            let S = y ? tZ.get(n.id) ?? B.V : t6.centersById.get(n.id) ?? B.V;
            let R = Math.max(th?.current ?? 0, tp?.current ?? 0);
            if (d && R > 0.01 && aT.current === null) {
              aT.current = a;
            }
            let k = aT.current === a && R > 0.000001;
            let E = d || k;
            if (R <= 0.000001) {
              aT.current = null;
            }
            return (0, t.jsx)(r.Suspense, {
              fallback: null,
              children: (0, t.jsx)(eh.U, {
                config: n,
                index: a,
                onReady: a === rE.current ? rh : undefined,
                deferTextures: a !== rE.current,
                bookTexPriority: a,
                scrollProgressRef: rR,
                isActive: s,
                userRotation: u,
                blendFactor: o,
                lookInsidePortalMounted: a8 && am && ri === a,
                lookInsideWireframe: p.FORCE_ALL_BOOKS_WIREFRAME || nw && d,
                detailHovered: rF || ty,
                coverflowPeekHovered: tb,
                isDetailOpen: ey,
                homeLookInside: tS,
                lookInsidePageInteractionOpen: tx,
                detailBookIndex: eb,
                cartDetailBookIndex: ew,
                productionViewerActive: m,
                productionViewerCanvasRaised: g,
                productionViewerView: b,
                introBookIndex: rE.current,
                introDuration: rC.current,
                skipIntro: l,
                stackedMeshCount: v,
                cartFlyTrigger: ej,
                cartFlyBookIndex: eT,
                cartRemoveTrigger: eN,
                cartRemoveBookIndex: eH,
                stackMode: i === "cart" || ey && !tS ? i : (0, N.R)(a, rR.current) ? "spine" : i,
                zineOpen: tM && d,
                cartLineCount: i === "cart" ? t6.lineCount : y ? e.length : 0,
                catalogShelfIndex: a,
                cartLayoutBlend: e7 != null ? 0 : Math.max(e$, y ? rO : 0),
                cartNonCartSlideBlend: e7 != null ? 0 : eJ,
                cartStackExitProgress: e6,
                cartShelfSlideProgress: e7,
                cartReturning: tn,
                cartEntry: ti,
                cartEntryClockRef: ts,
                cartMotionRef: tu,
                cartInShelf: w,
                veiled: e4 && c === 0,
                cartLineCenterY: S,
                cartRevealed: i !== "cart" || (ti?.visibleBookIndices.includes(a) ?? false) || (t6.revealedIds?.has(n.id) ?? false),
                cartRevealInPlace: t6.inPlaceIds.has(n.id),
                cartRevealRiseWorld: t6.revealRiseById.get(n.id),
                onCoverApplied: t8(a).applied,
                onCoverLoaded: t8(a).loaded,
                cartStackFitZ: y ? tq : t6.fitZ,
                cartHoverHighlightIndex: tO,
                browseHoverIndex: rI,
                activeStackHovered: rP,
                coverBoneLagRadRef: ry,
                visibleRotVelRef: s ? rb : undefined,
                spinTargetRef: s ? n9 : undefined,
                invertBackCoverOpenDirection: n0,
                lookInsideCollapseStack: d && !!tx,
                lookInsideOpenProgressRef: E ? th : undefined,
                lookInsidePageProgressRef: E ? tp : undefined,
                lookInsideReadProgressRef: E ? aC : undefined,
                lookInsideExtraYawRadRef: E ? aI : undefined,
                lookInsideExtraPitchRadRef: E ? a_ : undefined,
                onLookInsideRotationSettled: E ? ae : undefined,
                onPages2HostForLookInside: E ? ay : undefined,
                shelfPointerDown: n8,
                dragLiftActive: (s || d || eV === "spine" && rI === a) && at,
                coverFlapStackCoupleRef: rw,
                coverDiagHudKb: ne,
                coverDiagnosticsSnapshotOutRef: r9
              })
            }, n.id);
          }), t9.map(r => {
            let n = e.find(e => e.id === r);
            return (0, t.jsx)(ek, {
              bookId: r,
              pages: (0, eE.f)(r),
              fallbackColor: n?.backgroundColor,
              line: t6.zineLines.find(e => e.bookId === r) ?? null,
              cartLayoutBlend: e7 != null ? 0 : e$,
              cartStackExitProgress: e6,
              cartMotionRef: tu,
              catalogIndex: n ? e.indexOf(n) : -1,
              cartEntry: ti,
              cartEntryClockRef: ts
            }, `zine:${r}`);
          }), a8 ? (0, t.jsxs)(r.Suspense, {
            fallback: null,
            children: [(0, t.jsx)(u.f, {
              host: ah,
              lookInsideOpenProgressRef: tp,
              lookInsideCoverProgressRef: th,
              lookInsidePageInteractionOpen: tx,
              onPhysicsPortalAfterClose: aq,
              onDrawnChange: ag,
              physicsResetNonce: aK,
              currentPage: tE,
              onTopTexturesReady: tf,
              onPageSettled: tm,
              preparePages: tg,
              markerBookId: ri != null ? e[ri]?.id : undefined,
              onTurnComplete: aJ,
              chunkGestureRef: aj,
              onChunkTurnComplete: a0,
              allPageStatesRef: aF,
              stiffness: nn * ni,
              gravity: nd,
              damping: nh,
              bendFalloff: no,
              curlStrength: nm,
              curlFalloff: nx,
              stretch: nu,
              wireframe: nw,
              groundOpenDeg: ny,
              interiorShadingFromBook: rd,
              useBookMatchedInteriorShading: rd != null,
              pageAssets: ru,
              bookThicknessRatio: rc,
              stackThicknessPct: ri != null ? e[ri]?.stackThicknessPct : undefined,
              pageColor: ri != null ? e[ri]?.pageColor : undefined,
              pageFrameProbeRef: rl,
              spineAnchorRef: ro
            }), (0, t.jsx)(W.f, {
              targetRef: ro
            })]
          }) : null, i && tx && ah && ri != null ? (0, t.jsx)(c.f, {
            visible: true,
            tool: "highlighter",
            host: ah,
            bookId: e[ri]?.id ?? null,
            getBookRect: i
          }) : null, aD ? (0, t.jsx)(r.Suspense, {
            fallback: null,
            children: (0, t.jsx)(R.f, {
              hovered: tw,
              zoomed: tM,
              pageTexturePairs: aA,
              allPageStatesRef: aB,
              currentPage: tP,
              setCurrentPage: tL,
              onTurnComplete: a$,
              stiffness: nS,
              gravity: nk,
              damping: nC,
              bendFalloff: nL,
              curlStrength: n_,
              curlFalloff: nj,
              tipFoldStrength: nA,
              tipFoldFalloff: nD,
              groundOpenDeg: nz,
              wireframe: nH,
              markerBookId: aY,
              onMarkerHost: aU
            }, aA.length)
          }) : null, aD && aW && aY ? (0, t.jsx)(c.f, {
            visible: true,
            tool: "highlighter",
            host: aW,
            bookId: aY,
            getBookRect: aV
          }) : null]
        }), (0, t.jsx)(Q.U, {
          active: tH || tX || rW
        }), (0, t.jsx)(J.U, {
          active: tX || rY
        }), tW && !rK && (0, t.jsx)(e9, {}), (0, t.jsx)(et.j, {}), rK && (0, t.jsx)(et.G, {})]
      }, `gl-${rZ}`)
    }), (0, t.jsx)(er.f, {}), (0, t.jsx)(en.f, {
      books: e,
      bookIndex: rr ? eb : ef
    }), aD ? (0, t.jsx)("div", {
      ref: aH,
      className: "zine-hit-rect",
      style: {
        position: "fixed",
        top: 0,
        left: 0,
        display: "none",
        zIndex: 10310,
        cursor: "grab",
        touchAction: "none"
      },
      onPointerDown: e => {
        e.stopPropagation();
        if (e.pointerType !== "touch") {
          e.preventDefault();
          aa(true);
          if (az.current <= 0 || az.current >= aN.current) {
            aX.current = {
              x: e.clientX,
              y: e.clientY,
              t: performance.now()
            };
            if (az.current <= 0) {
              a4(e);
            }
            return;
          }
          aG.onPointerDown(e);
        }
      },
      onPointerUp: e => {
        let t = aX.current;
        aX.current = null;
        if (t && e.pointerType !== "touch" && !(performance.now() - t.t > 500) && !(Math.hypot(e.clientX - t.x, e.clientY - t.y) > p.POINTER_OPEN_DETAIL_MAX_PX)) {
          if (az.current <= 0) {
            (0, O.z)("forward", 0);
            tL(e => Math.min(aN.current, e + 1));
          } else if (az.current >= aN.current) {
            (0, O.z)("backward", 0);
            tL(e => Math.max(0, e - 1));
          }
        }
      }
    }) : null]
  });
};

export function m76489$(name) {
  switch (name) {
    case "I":
      return ts;
    case "J":
      return te;
    case "G":
      return eH;
  }
  return undefined;
}

export const m76489 = __ns(m76489$);
