// @ts-nocheck -- mechanical port of stripe.press modules 41585, 76246 (book materials and shaders),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import * as m91398 from "react/jsx-runtime";
import * as m91788 from "react";
import * as m81912 from "react-dom/client";
import * as m82936 from "../lib/r3f-use-frame";
import * as m92381 from "../lib/r3f-use-three";
import * as m77964 from "../lib/r3f-use-loader";
import * as m65675 from "../lib/drei-html";
import * as m6597 from "../lib/drei-use-gltf";
import { m3055$ } from "./m3055";
import * as m32369 from "../lib/three-core";
import * as m78424 from "../lib/three-renderer";
import * as m63142 from "../lib/geometry-utils";
import * as m51261 from "../lib/skeleton-clone";
import * as m13167 from "../lib/draco-loader";
import * as m99891 from "../lib/ktx2";
import * as m54990 from "../scene-flags";
import { m95516$ } from "./m95516";
import { m70665$ } from "./m95516";
import { m76471$ } from "./m76471";
import { m48180$ } from "./m69444";
import { m19592$ } from "./m19592";
import { m48585$ } from "./m48585";
import { m77368$ } from "./m76471";
import * as m50016 from "../hub";
import { m8571$ } from "./m76471";
import { m64284$ } from "./m64284";
import { m99205$ } from "./m64284";
import { m4539$ } from "./m48585";
import { m94086$ } from "./m94086";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
var t = m91398;
var A = m91788;
var a = m81912;
var i = m82936;
var o = m92381;
var r = m77964;
var n = m65675;
var l = m6597;
var s = __ns(m3055$);
var g = m32369;
var u = m78424;
var c = m63142;
var f = m51261;
var d = m13167;
var h = m99891;
var I = m54990;
var p = __ns(m95516$);
var C = __ns(m70665$);
var m = __ns(m76471$);
var B = __ns(m48180$);
var E = __ns(m19592$);
var v = __ns(m48585$);
var Q = __ns(m77368$);
var y = m50016;
var w = __ns(m8571$);
var S = __ns(m64284$);
var x = __ns(m99205$);
var D = __ns(m4539$);
let M = {
  derivatives: true
};
(0, p.k)(p.C);
new g.nd();
new g.as();
new g.cE();
new g.cE();
new g.cE();
new g.as();
let b = new g.as();
let R = new g.as();
let F = new g.as();
let k = new g.as();
let L = new g.as();
let U = new g.FS();
let N = new g.FS();
let P = Math.PI * 15 / 180;
function _(e, t, A) {
  let a = A > 0.000001 ? e + (1 - e) * t : e + t * 0.5;
  if (a > 0.999) {
    return 1;
  } else {
    return a;
  }
}
function T(e, t) {
  let A = t - e;
  let a = Math.PI * 2;
  while (A > Math.PI) {
    A -= a;
  }
  while (A < -Math.PI) {
    A += a;
  }
  return A;
}
function G(e) {
  let t = e.userData;
  if (!(t.pressBindQuat instanceof g.as)) {
    t.pressBindQuat = e.quaternion.clone();
  }
  return t.pressBindQuat;
}
function H(e) {
  return new g.FS().setFromQuaternion(G(e), e.rotation.order);
}
function O(e, t, A) {
  let a = T(e, t);
  if (a > A) {
    a = A;
  }
  if (a < -A) {
    a = -A;
  }
  return e + a;
}
function q(e, t, A, a, i, o = "z") {
  let r = 0;
  for (let n = 0; n < e.length; n += 1) {
    let l = e[n];
    let s = t.get(l);
    let g = A.get(l);
    if (!s || !g) {
      break;
    }
    i.setFromQuaternion(s.quaternion, s.rotation.order);
    let u = n === 0 ? a : o;
    let c = u === "x" ? i.x : u === "y" ? i.y : i.z;
    r += T(u === "x" ? g.x : u === "y" ? g.y : g.z, c);
  }
  return r;
}
function Y(e) {
  let t = e.rotation.order;
  U.setFromQuaternion(e.quaternion, t);
  e.rotation.set(U.x, U.y, U.z, t);
}
let J = "/assets/three/book/book-rest.glb";
let W = y.COVER_FLAP_OPEN_MAX_RAD;
let K = "frontcover1";
let V = "backcover1";
let X = "spine";
let z = ["frontcover1", "frontcover2", "frontcover3", "frontcover4", "frontcover5"];
let j = ["backcover1", "backcover2", "backcover3", "backcover4", "backcover5"];
let Z = "frontendfold";
let $ = "frontend";
let ee = ["photo", "portrait", "inset", "picture", "detail", "custom", "plate"];
let et = ["flyleaf", "innerspine"];
let eA = "pages1";
let ea = "pages2";
let ei = 1 / 1.04;
let eo = Math.PI * 40 / 180;
let er = Math.PI * 50 / 180;
let en = Math.PI / 2;
function el(e) {
  if (e.spineArtThickness && e.spineArtThickness > 0) {
    return e.thickness / e.spineArtThickness;
  } else {
    return 1;
  }
}
function es(e, t) {
  let A = t.toLowerCase();
  let a = e;
  while (a) {
    if (a.name.toLowerCase().includes(A)) {
      return true;
    }
    a = a.parent;
  }
  return false;
}
function eg(e) {
  let t = e;
  while (t) {
    let e = t.name.trim().toLowerCase();
    if (e === eA) {
      return "front";
    }
    if (e === ea) {
      return "back";
    }
    t = t.parent;
  }
  return null;
}
function eu(e) {
  let t = e.morphTargetDictionary;
  if (!t) {
    return -1;
  }
  if (t.Curve !== undefined) {
    return t.Curve;
  }
  let A = Object.keys(t);
  for (let e = 0; e < A.length; e += 1) {
    let a = A[e];
    if (a.toLowerCase() === "curve") {
      return t[a];
    }
  }
  return -1;
}
function ec(e) {
  let t = e.morphAttributes.position;
  if (!t || t.length === 0 || e.morphAttributes.normal && e.morphAttributes.normal.length > 0) {
    return;
  }
  let A = e.index;
  let a = e.attributes.position;
  let i = a.count;
  e.morphAttributes.normal = [];
  for (let o = 0; o < t.length; o += 1) {
    let r = t[o];
    let n = new Float32Array(i * 3);
    if (A) {
      let t = new Float32Array(i * 3);
      let o = new Float32Array(i);
      let l = A.count / 3;
      let s = new g.cE();
      let u = new g.cE();
      let c = new g.cE();
      let f = new g.cE();
      let d = new g.cE();
      for (let i = 0; i < l; i += 1) {
        let n = A.getX(i * 3);
        let l = A.getX(i * 3 + 1);
        let g = A.getX(i * 3 + 2);
        if (e.morphTargetsRelative) {
          s.set(a.getX(n) + r.getX(n), a.getY(n) + r.getY(n), a.getZ(n) + r.getZ(n));
          u.set(a.getX(l) + r.getX(l), a.getY(l) + r.getY(l), a.getZ(l) + r.getZ(l));
          c.set(a.getX(g) + r.getX(g), a.getY(g) + r.getY(g), a.getZ(g) + r.getZ(g));
        } else {
          s.set(r.getX(n), r.getY(n), r.getZ(n));
          u.set(r.getX(l), r.getY(l), r.getZ(l));
          c.set(r.getX(g), r.getY(g), r.getZ(g));
        }
        f.subVectors(c, u);
        d.subVectors(s, u);
        f.cross(d);
        for (let A of [n, l, g]) {
          t[A * 3] += f.x;
          t[A * 3 + 1] += f.y;
          t[A * 3 + 2] += f.z;
          o[A] += 1;
        }
      }
      for (let e = 0; e < i; e += 1) {
        let A = t[e * 3];
        let a = t[e * 3 + 1];
        let i = t[e * 3 + 2];
        let o = Math.sqrt(A * A + a * a + i * i) || 1;
        n[e * 3] = A / o;
        n[e * 3 + 1] = a / o;
        n[e * 3 + 2] = i / o;
      }
    } else {
      let t = i / 3;
      let A = new g.cE();
      let o = new g.cE();
      let l = new g.cE();
      let s = new g.cE();
      let u = new g.cE();
      for (let i = 0; i < t; i += 1) {
        let t = i * 3;
        let g = i * 3 + 1;
        let c = i * 3 + 2;
        if (e.morphTargetsRelative) {
          A.set(a.getX(t) + r.getX(t), a.getY(t) + r.getY(t), a.getZ(t) + r.getZ(t));
          o.set(a.getX(g) + r.getX(g), a.getY(g) + r.getY(g), a.getZ(g) + r.getZ(g));
          l.set(a.getX(c) + r.getX(c), a.getY(c) + r.getY(c), a.getZ(c) + r.getZ(c));
        } else {
          A.set(r.getX(t), r.getY(t), r.getZ(t));
          o.set(r.getX(g), r.getY(g), r.getZ(g));
          l.set(r.getX(c), r.getY(c), r.getZ(c));
        }
        s.subVectors(l, o);
        u.subVectors(A, o);
        s.cross(u).normalize();
        n[t * 3] = n[g * 3] = n[c * 3] = s.x;
        n[t * 3 + 1] = n[g * 3 + 1] = n[c * 3 + 1] = s.y;
        n[t * 3 + 2] = n[g * 3 + 2] = n[c * 3 + 2] = s.z;
      }
    }
    e.morphAttributes.normal.push(new g.ki(n, 3));
  }
  if (e.morphTargetsTexture) {
    e.morphTargetsTexture.dispose();
    e.morphTargetsTexture = null;
  }
}
function ef(e, t) {
  let A = [e];
  while (A.length > 0) {
    let e = A.pop();
    if (e.name.toLowerCase() === t) {
      return e;
    }
    let a = e.children;
    for (let e = a.length - 1; e >= 0; e -= 1) {
      A.push(a[e]);
    }
  }
  return null;
}
y.BACK_COVER_FLAP_BACK_MAX_RAD;
let ed = null;
function eh(e) {
  return e.toLowerCase().replace(/[\s._-]+/g, "");
}
function eI(e) {
  let t = e.userData;
  if (t?.keepBlenderMaterial === true) {
    return true;
  }
  let A = eh(e.name ?? "");
  return !!A && ee.some(e => A.includes(eh(e)));
}
let ep = e => {
  let t = new d.f();
  e.setDRACOLoader(t);
};
// Vendor change 11: one decoded model, shared by the shop's preflight and every book; a failure is kept for the page.
let bookModel;
function loadBookModel() {
  return bookModel ??= Promise.resolve().then(() => {
    let e = new GLTFLoader();
    ep(e);
    return e.loadAsync(J);
  });
}
let eC = [];
let em = 0;
let eB = null;
let eE = 0;
function ev() {
  if (eC.length > 0 && (0, s.N)()) {
    if (eB == null) {
      eB = setTimeout(() => {
        eB = null;
        ev();
      }, 50);
    }
    return;
  }
  while (em < 3 && eC.length > 0) {
    let e = 0;
    for (let t = 1; t < eC.length; t += 1) {
      if (Math.abs(eC[t].index - eE) < Math.abs(eC[e].index - eE)) {
        e = t;
      }
    }
    let t = eC.splice(e, 1)[0];
    if (t) {
      t.run();
    }
  }
}
let eQ = new Map();
let ey = new Map();
let ew = new Map();
function eS(e) {
  ew.set(e, (ew.get(e) ?? 0) + 1);
}
function ex(e) {
  let t = (ew.get(e) ?? 0) - 1;
  if (t > 0) {
    ew.set(e, t);
    return;
  }
  ew.delete(e);
  let A = eQ.get(e);
  if (A) {
    A.dispose();
    eQ.delete(e);
  }
}
let eD = [];
let eM = 0;
let eb = 0;
function eR() {
  eM = 0;
  if (eD.length === 0) {
    eb = 0;
    return;
  }
  if ((0, s.N)()) {
    eb = 0;
    eM = requestAnimationFrame(eR);
    return;
  }
  if (!y.bookTexApplyAllowedRef.current) {
    let e = performance.now();
    if (eb === 0) {
      eb = e;
    }
    if (e - eb < 50) {
      if (typeof requestAnimationFrame == "function") {
        eM = requestAnimationFrame(eR);
      }
      return;
    }
  }
  eb = 0;
  let e = performance.now();
  let t = 0;
  do {
    let e = eD.shift();
    if (e) {
      e();
      t += 1;
    }
  } while (eD.length > 0 && performance.now() - e < 6);
  if (t > 0) {
    y.bookTexAppliedNonceRef.current += 1;
  }
  if (eD.length > 0 && typeof requestAnimationFrame == "function") {
    eM = requestAnimationFrame(eR);
  }
}
let eF = new Set();
function ek(e, t) {
  for (let A of t) {
    if (!!A && !eF.has(A.uuid)) {
      eF.add(A.uuid);
      eL(() => e.initTexture(A));
    }
  }
}
function eL(e) {
  eD.push(e);
  if (!eM && typeof requestAnimationFrame == "function") {
    eM = requestAnimationFrame(eR);
  }
}
function eU(e, t, A, a = 0, i) {
  let o = (0, I.f)().covers;
  if (o != null && a >= o) {
    return;
  }
  let r = eQ.get(e);
  if (r) {
    A(r);
    return;
  }
  let n = ey.get(e);
  if (n) {
    n.callbacks.push(A);
  } else {
    ey.set(e, {
      callbacks: [A]
    });
    eC.push({
      run: () => {
        em += 1;
        (0, h.w)(t).load(e, A => {
          A.colorSpace = g.Ik;
          A.minFilter = g.Q4;
          A.magFilter = g.VV;
          A.anisotropy = i ?? Math.min(16, Math.max(1, t.capabilities.getMaxAnisotropy()));
          A.needsUpdate = true;
          eL(() => {
            try {
              t.initTexture(A);
            } catch {}
            eQ.set(e, A);
            let a = ey.get(e);
            ey.delete(e);
            if (a) {
              for (let e of a.callbacks) {
                e(A);
              }
            }
          });
          em -= 1;
          ev();
        }, undefined, () => {
          ey.delete(e);
          em -= 1;
          ev();
        });
      },
      index: a
    });
    ev();
  }
}
let eN = Math.PI * 80 / 180;
let eP = (1 - 0.8 ** z.length) / 0.19999999999999996;
let e_ = {
  x: new g.cE(1, 0, 0),
  y: new g.cE(0, 1, 0),
  z: new g.cE(0, 0, 1)
};
let eT = [{
  label: "X",
  sub: "rest×open · local X",
  axis: "x",
  premultiply: false
}, {
  label: "Y",
  sub: "rest×open · local Y",
  axis: "y",
  premultiply: false
}, {
  label: "Z",
  sub: "rest×open · local Z",
  axis: "z",
  premultiply: false
}, {
  label: "PX",
  sub: "open×rest · local X",
  axis: "x",
  premultiply: true
}, {
  label: "PY",
  sub: "open×rest · local Y",
  axis: "y",
  premultiply: true
}, {
  label: "PZ",
  sub: "open×rest · local Z",
  axis: "z",
  premultiply: true
}];
function eG(e) {
  let t = Math.max(0, e);
  if (t <= eo) {
    return 1;
  } else if (t >= er) {
    return eo / Math.max(1e-8, t);
  } else {
    return (eo + (er - t) / (er - eo) * (t - eo)) / Math.max(1e-8, t);
  }
}
function eH(e, t, A, a, i, o) {
  o.setFromAxisAngle(a, A);
  e.quaternion.copy(t);
  if (i) {
    e.quaternion.premultiply(o);
  } else {
    e.quaternion.multiply(o);
  }
}
function eO(e, t) {
  e.clothGloss.value = t.gloss;
  e.clothSheen.value = t.sheen;
  e.clothSheenRough.value = t.sheenRough;
  e.clothWrap.value = t.wrap;
  e.clothWeave.value = t.weave;
  e.clothFibre.value = t.fibre;
}
const _x = 3.374;
const _x2 = ({
  config: e,
  pageCount: s,
  pageColor: d,
  tintedLeaves: I,
  pageImages: ee,
  stackThicknessPct: eo,
  buildStaticPageStack: er = true,
  staticStackCenterSpread: eh = false,
  wireframe: eC = false,
  position: em = [0, -1.7, -36],
  rotation: eB = [-0.5, 0.35, 0.15],
  bookRotationX: eE,
  bookRotationY: ev,
  onLoaded: eQ,
  deferTextures: ey = false,
  bookTexPriority: ew = 0,
  onCoverApplied: eD,
  onCoverLoaded: eM,
  deferLoadReady: eb = true,
  deferApplyReady: eR = true,
  coverResident: eF = true,
  opacity: eq = 1,
  skipBookRotation: eY = false,
  frontCoverOpenRad: eJ = 0,
  frontCoverOpenRadRef: eW,
  frontCoverHoverRadRef: eK,
  backCoverOpenRadRef: eV,
  invertBackCoverOpenDirection: eX = false,
  spineTiltRadRef: ez,
  spineTiltAxis: ej,
  readingSpinYawRadRef: eZ,
  readingSpinPitchRadRef: e$,
  coverBoneOpenAxis: e0 = "y",
  coverBoneOpenLocalAxis: e1,
  backCoverBoneOpenAxis: e2,
  backCoverBoneOpenLocalAxis: e3,
  backCoverBoneOpenPremultiplyOpen: e5,
  backCoverOpenAngleSign: e8 = 1,
  coverBoneOpenPremultiplyOpen: e4 = true,
  coverBonePreview: e6 = false,
  coverBonePreviewMaxRad: e9 = eN,
  coverBonePreviewSpeed: e7 = 1.1,
  coverBonePreviewCycle: te = false,
  coverBonePreviewCycleIntervalSec: tt = 2.2,
  pageStackCoupleToCovers: tA = true,
  drivePages2FromBackCover: ta = true,
  drivePages1RotationFromFrontCoverBone: ti = false,
  drivePages2RotationFromBackCoverBone: to = false,
  pages2BackCoverEulerYFullRad: tr,
  pages2TiltFullRad: tn,
  pages2TiltLocalAxis: tl = [0, 1, 0],
  pages2CurveFromFrontCover: ts = false,
  pages2TiltBackCoverGain: tg = 1,
  coverDiagnosticsHudVisible: tu = false,
  coverDiagnosticsSnapshotOutRef: tc,
  lookInsideOpenProgressRef: tf,
  onPages2HostForLookInside: td,
  lookInsidePortalMounted: th = false,
  shelfPointerDown: tI = false,
  coverFlapStackCoupleRef: tp
}) => {
  let tC = (0, A.useRef)(null);
  let tm = (0, A.useRef)(null);
  let tB = (0, A.useRef)(0);
  let tE = (0, A.useRef)(0);
  let tv = (0, A.useRef)(0);
  let [tQ, ty] = (0, A.useState)(null);
  let [tw, tS] = (0, A.useState)(false);
  let [tx, tD] = (0, A.useState)(220);
  let [tM, tb] = (0, A.useState)(Math.round(y.COVER_FLAP_OPEN_MAX_RAD * 180 / Math.PI));
  let [tR, tF] = (0, A.useState)("y");
  let [tk, tL] = (0, A.useState)(() => ({
    label: eT[0].label,
    sub: eT[0].sub
  }));
  let tU = (0, A.useRef)(null);
  let tN = (0, A.useRef)(null);
  let tP = (0, A.useRef)(null);
  let [t_, tT] = (0, A.useState)({
    x: 0,
    y: 0
  });
  let tG = (0, A.useRef)(t_);
  tG.current = t_;
  let tH = (0, A.useRef)(null);
  let tO = (0, A.useCallback)(e => {
    let t = tH.current;
    if (t) {
      tT({
        x: t.origX + (e.clientX - t.startX),
        y: t.origY + (e.clientY - t.startY)
      });
    }
  }, []);
  let tq = (0, A.useCallback)(() => {
    tH.current = null;
    window.removeEventListener("pointermove", tO);
    window.removeEventListener("pointerup", tq);
    window.removeEventListener("pointercancel", tq);
  }, [tO]);
  let tY = (0, A.useCallback)(e => {
    if (e.button !== 0) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    let t = tG.current;
    tH.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: t.x,
      origY: t.y
    };
    window.addEventListener("pointermove", tO);
    window.addEventListener("pointerup", tq);
    window.addEventListener("pointercancel", tq);
  }, [tO, tq]);
  (0, A.useEffect)(() => {
    if (!tw) {
      tT({
        x: 0,
        y: 0
      });
    }
  }, [tw]);
  (0, A.useEffect)(() => {
    if (!tw) {
      return;
    }
    let e = y.coverShelfFlapInteractionTuneRef.current;
    tD(Math.round(e.gainMul * 100));
    tb(Math.round(e.maxOpenRad * 180 / Math.PI * 10) / 10);
  }, [tw]);
  let tJ = (0, A.use)(loadBookModel());
  let tW = (0, A.useMemo)(() => {
    var e;
    let t;
    e = tJ.scene;
    t = false;
    e.traverse(e => {
      if (e.isSkinnedMesh) {
        t = true;
      }
    });
    return t;
  }, [tJ]);
  let {
    riggedScene: tK,
    riggedModelNodes: tV
  } = (0, A.useMemo)(() => {
    let e = new Set();
    if (!tW) {
      return {
        riggedScene: null,
        riggedModelNodes: e
      };
    }
    let t = (0, f.f)(tJ.scene);
    t.traverse(t => e.add(t));
    return {
      riggedScene: t,
      riggedModelNodes: e
    };
  }, [tJ, tW]);
  let tX = (0, A.useCallback)(() => {
    tN.current?.unmount();
    tN.current = null;
    let e = tP.current;
    if (e?.parentNode) {
      e.parentNode.removeChild(e);
    }
    tP.current = null;
  }, []);
  (0, A.useLayoutEffect)(() => {
    if (typeof document !== "undefined") {
      if (!tw || !tW || !tK) {
        tX();
        return;
      }
      if (!tP.current) {
        let e = document.createElement("div");
        e.setAttribute("data-book-dev-cover-stack-panel", "");
        document.body.appendChild(e);
        tP.current = e;
        tN.current = (0, a.createRoot)(e);
      }
      tN.current.render((0, t.jsx)(w.f, {
        shellRef: tU,
        devCoverDrag: t_,
        onDragHandlePointerDown: tY,
        bookPageStackFanMode: "off",
        devShelfFlapGainPct: tx,
        setDevShelfFlapGainPct: tD,
        devShelfFlapMaxDeg: tM,
        setDevShelfFlapMaxDeg: tb,
        devPageFanAxis: tR,
        setDevPageFanAxis: tF
      }));
    }
  }, [t_, tw, tR, tx, tM, tX, tY, tW, tK]);
  (0, A.useLayoutEffect)(() => () => tX(), [tX]);
  let tz = (0, A.useMemo)(() => tW ? null : function (e) {
    let t = e.getObjectByName("book") ?? e;
    let A = [];
    t.traverse(e => {
      if (e.isMesh) {
        A.push(e);
      }
    });
    if (A.length === 0) {
      return null;
    }
    t.updateMatrixWorld(true);
    let a = A.map(e => {
      let t = e.geometry.clone();
      t.applyMatrix4(e.matrixWorld);
      return t;
    });
    if (a.length === 1) {
      return a[0];
    } else {
      return (0, c.M)(a) ?? a[0];
    }
  }(tJ.scene), [tJ, tW]);
  let tj = (0, A.useMemo)(() => {
    let e;
    if (tK) {
      e = new Map();
      tK.traverse(t => {
        if (t.isBone) {
          e.set(t.name, t);
        }
      });
      return e;
    } else {
      return new Map();
    }
  }, [tK]);
  let tZ = (0, A.useRef)(new Map());
  let t$ = (0, A.useRef)(null);
  let t0 = (0, A.useRef)([]);
  let t1 = (0, A.useRef)([]);
  let t2 = (0, A.useRef)(new Map());
  let t3 = (0, A.useRef)(new Map());
  let t5 = (0, A.useRef)([]);
  let t8 = (0, A.useRef)([]);
  let t4 = (0, A.useRef)(null);
  let t6 = (0, A.useRef)(null);
  let t9 = (0, A.useRef)(new g.cE());
  let t7 = (0, A.useRef)(0);
  let Ae = (0, A.useRef)(0);
  let At = (0, A.useRef)(new Map());
  let AA = (0, A.useRef)(new Map());
  let Aa = (0, A.useRef)(new Map());
  let Ai = (0, A.useRef)(new g.cE());
  let Ao = (0, A.useRef)(new g.cE());
  let Ar = (0, A.useRef)(new g.as());
  let An = (0, A.useRef)(null);
  let Al = (0, A.useRef)(new g.as());
  let As = (0, A.useRef)(new g.as());
  let Ag = (0, A.useRef)(null);
  let Au = (0, A.useRef)({
    x: 0,
    y: 0,
    z: 0,
    order: "XYZ"
  });
  let Ac = (0, A.useRef)(null);
  let Af = (0, A.useRef)(null);
  let Ad = (0, A.useRef)(0);
  let Ah = (0, A.useRef)(0);
  let AI = (0, A.useRef)(-1);
  let Ap = (0, A.useRef)(null);
  let AC = (0, A.useRef)(0);
  let Am = (0, A.useRef)(0);
  let AB = (0, A.useRef)(-1);
  let AE = (0, A.useRef)(null);
  let Av = (0, A.useRef)([]);
  let AQ = (0, A.useRef)(new g.as());
  let Ay = (0, A.useRef)(new g.as());
  let Aw = (0, A.useRef)(new g.cE());
  let AS = (0, A.useRef)(new g.as());
  let Ax = (0, A.useRef)(null);
  let AD = (0, A.useRef)(new g.as());
  let AM = (0, A.useRef)(new g.FS());
  let Ab = (0, A.useRef)({
    x: 0,
    y: 0,
    z: 0,
    order: "XYZ"
  });
  let AR = (0, A.useRef)(null);
  let AF = (0, A.useRef)([]);
  let Ak = (0, A.useRef)([]);
  let AL = (0, A.useRef)(null);
  let AU = tc ?? AL;
  (0, A.useLayoutEffect)(() => {
    if (!tW || !tK) {
      return;
    }
    tK.updateMatrixWorld(true);
    tZ.current.clear();
    z.forEach(e => {
      let t = tj.get(e);
      if (t) {
        tZ.current.set(e, G(t).clone());
      }
    });
    At.current.clear();
    z.forEach(e => {
      let t = tZ.current.get(e);
      let A = tj.get(e);
      if (t && A) {
        U.setFromQuaternion(t, A.rotation.order);
        At.current.set(e, {
          x: U.x,
          y: U.y,
          z: U.z
        });
      }
    });
    let e = tj.get(Z);
    if (e) {
      t$.current = G(e).clone();
    }
    let t = tj.get(V);
    AA.current.clear();
    j.forEach(e => {
      let t = tj.get(e);
      if (t) {
        AA.current.set(e, G(t).clone());
      }
    });
    Aa.current.clear();
    j.forEach(e => {
      let t = AA.current.get(e);
      let A = tj.get(e);
      if (t && A) {
        U.setFromQuaternion(t, A.rotation.order);
        Aa.current.set(e, {
          x: U.x,
          y: U.y,
          z: U.z
        });
      }
    });
    if (t) {
      t4.current = G(t).clone();
      U.setFromQuaternion(t4.current, t.rotation.order);
      t7.current = U.z;
    }
    let A = tj.get(K);
    if (A) {
      U.setFromQuaternion(G(A), A.rotation.order);
      Ae.current = U.z;
    }
    let a = tj.get(X);
    t6.current = a ? G(a).clone() : null;
  }, [tW, tK, tj]);
  (0, A.useLayoutEffect)(() => {
    if (!tW || !tK) {
      return;
    }
    let t = e.material.thickness / 3.374;
    [K, V].forEach(e => {
      let A = tj.get(e);
      if (!A) {
        return;
      }
      let a = A.userData;
      if (a.coverBoneBindX === undefined) {
        a.coverBoneBindX = A.position.x;
      }
      A.position.x = a.coverBoneBindX * t;
      A.updateMatrix();
    });
    let A = tj.get("neutral_bone");
    if (A) {
      let e = A.userData;
      if (e.neutralBindScaleX === undefined) {
        e.neutralBindScaleX = A.scale.x;
      }
      A.scale.x = e.neutralBindScaleX * t;
      A.updateMatrix();
    }
    tK.traverse(e => {
      let A = e.name.toLowerCase();
      if (!A.includes("innerspine") && !A.includes("crash")) {
        return;
      }
      let a = e.userData;
      if (a.spineExtraBindScaleX === undefined) {
        a.spineExtraBindScaleX = e.scale.x;
      }
      e.scale.x = a.spineExtraBindScaleX * t;
      e.updateMatrix();
    });
  }, [tW, tK, tj, e.material.thickness]);
  (0, A.useLayoutEffect)(() => {}, [tW, tK]);
  (0, A.useLayoutEffect)(() => {}, [tK]);
  (0, A.useEffect)(() => {
    let e = e => {
      let t = e.target;
      let A = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if ((e.key === "/" || e.code === "Slash" || e.code === "NumpadDivide") && !A) {
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", e);
    return () => {
      window.removeEventListener("keydown", e);
    };
  }, []);
  (0, A.useEffect)(() => {
    if (tW ? tK : tz) {
      eQ?.();
    }
  }, [tW, tK, tz, eQ]);
  let AN = (0, A.useMemo)(() => ({
    diffuseMapBase: (0, v.K)("shared_diffuse_overlay"),
    diffuseMapCustom: (0, v.K)(e.material.diffuseMapCustom),
    bumpMapBase: (0, v.K)(e.material.bumpMapBase),
    bumpMapCustom: (0, v.K)(e.material.bumpMapCustom),
    foilMap: (0, v.K)(e.material.foilMap),
    glossMap: e.material.glossMap ? (0, v.K)(e.material.glossMap) : (0, v.K)("shared_diffuse_none"),
    glitterMap: (0, v.K)("shared_glitter")
  }), [e.material.diffuseMapCustom, e.material.bumpMapBase, e.material.bumpMapCustom, e.material.foilMap, e.material.glossMap]);
  let AP = (0, v.K)("shared_diffuse_none");
  let A_ = (0, A.useMemo)(() => ey ? {
    ...AN,
    diffuseMapCustom: AP,
    bumpMapCustom: AP,
    foilMap: AP
  } : AN, [ey, AN, AP]);
  let {
    gl: AT
  } = (0, o.f)();
  let AG = (0, A.useCallback)(e => {
    e.setTranscoderPath("/basis/");
    (0, h.w)(AT);
  }, [AT]);
  let AH = (0, A.useMemo)(() => Object.keys(A_), [A_]);
  let AO = (0, A.useMemo)(() => Object.values(A_), [A_]);
  let Aq = (0, r.f)(h.R, AO, AG);
  let AY = (0, A.useMemo)(() => {
    let e = {};
    AH.forEach((t, A) => {
      e[t] = Aq[A];
    });
    return e;
  }, [AH, Aq]);
  (0, A.useLayoutEffect)(() => {
    let e = Math.min(16, Math.max(1, AT.capabilities.getMaxAnisotropy()));
    let t = Math.min(4, e);
    Object.values(AY).forEach(t => {
      if (t) {
        t.colorSpace = g.Ik;
        t.minFilter = g.Q4;
        t.magFilter = g.VV;
        t.anisotropy = e;
      }
    });
    for (let A of ["bumpMapBase", "bumpMapCustom", "foilMap", "glossMap", "glitterMap"]) {
      let e = AY[A];
      if (e) {
        e.anisotropy = t;
      }
    }
    ek(AT, Object.values(AY));
  }, [AY, AT]);
  let AJ = (0, A.useMemo)(() => {
    let e = new g.U7(new Uint8Array([248, 244, 234, 255]), 1, 1, g.W1);
    e.needsUpdate = true;
    return e;
  }, []);
  let AW = (0, r.f)(h.R, (0, v.K)("shared_bump_paper"), AG);
  (0, A.useEffect)(() => {
    if (AW) {
      AW.colorSpace = g.Ik;
      AW.wrapS = g.FP;
      AW.wrapT = g.FP;
      AW.needsUpdate = true;
      ek(AT, [AW]);
    }
  }, [AW, AT]);
  let AK = e.material.diffuseMapCustom === "shared_diffuse_none";
  let AV = (0, A.useMemo)(() => {
    let t;
    let A = e.material;
    return new g.Zg({
      vertexShader: p.C,
      fragmentShader: C.f,
      uniforms: {
        specular: {
          value: new g.Es(16777215)
        },
        shininess: {
          value: A.shininess
        },
        reflectiveness: {
          value: A.reflectiveness
        },
        diffuseMapBase: {
          value: AY.diffuseMapBase
        },
        diffuseMapCustom: {
          value: AY.diffuseMapCustom
        },
        diffuseBaseColor: {
          value: new g.cE().fromArray(A.diffuseBaseColor)
        },
        uDiffuseReady: {
          value: ey || AK ? 0 : 1
        },
        bumpMapBase: {
          value: AY.bumpMapBase
        },
        bumpMapCustom: {
          value: AY.bumpMapCustom
        },
        bumpScaleBase: {
          value: A.bumpScaleBase
        },
        bumpScaleCustom: {
          value: A.bumpScaleCustom
        },
        uSpineUvScale: {
          value: el(A)
        },
        foilMap: {
          value: AY.foilMap
        },
        foilDetail: {
          value: A.foilDetail
        },
        foilOffset: {
          value: A.foilOffset ?? 0
        },
        foilSilver: {
          value: A.foilSilver ?? 0
        },
        ...{
          clothGloss: {
            value: (t = (0, Q.f)(A)).gloss
          },
          clothSheen: {
            value: t.sheen
          },
          clothSheenRough: {
            value: t.sheenRough
          },
          clothWrap: {
            value: t.wrap
          },
          clothWeave: {
            value: t.weave
          },
          clothFibre: {
            value: t.fibre
          }
        },
        foilEmissive: {
          value: 0
        },
        foilOpacity: {
          value: A.foilOpacity
        },
        foilSpecular: {
          value: A.foilSpecular
        },
        glossMap: {
          value: AY.glossMap
        },
        glossEmissive: {
          value: 0
        },
        glossOpacity: {
          value: A.glossOpacity || 0
        },
        glossSpecular: {
          value: A.glossSpecular || 0
        },
        glitterMap: {
          value: AY.glitterMap
        },
        glitterEmissive: {
          value: 0
        },
        glitterOpacity: {
          value: A.glitterOpacity || 0
        },
        glitterSpecular: {
          value: 0
        },
        uPageDiffuseMap: {
          value: AJ
        },
        uCoverWipe: {
          value: 0
        },
        uCoverWipeTime: {
          value: 0
        },
        uCoverWipeThickFrom: {
          value: 0
        },
        uCoverWipeThickTo: {
          value: 0
        },
        diffuseMapCustom2: {
          value: AY.diffuseMapCustom
        },
        bumpMapCustom2: {
          value: AY.bumpMapCustom
        },
        foilMap2: {
          value: AY.foilMap
        },
        foilOpacity2: {
          value: 0
        },
        foilSpecular2: {
          value: 0
        },
        foilDetail2: {
          value: 2
        },
        bumpScaleBase2: {
          value: 0.03
        },
        bumpScaleCustom2: {
          value: 0.15
        },
        uOpacity: {
          value: eq
        },
        uBookBlinnSpecSpread: {
          value: y.BOOK_BLINN_SPECULAR_SOFTEN_SPREAD
        },
        uHologramIntensity: {
          value: 0
        },
        uHologramTime: {
          value: 0
        },
        uHologramMouse: {
          value: new g.wq(0, 0)
        },
        uHologramScanlineFreq: {
          value: 817
        },
        uHologramScanlineSpeed: {
          value: 10
        },
        uHologramScanlineStrength: {
          value: 0.055
        },
        uHologramChromaticStrength: {
          value: 0.0147
        },
        uHologramLightBoost: {
          value: 0
        },
        uHologramWaveAmpMul: {
          value: 1
        },
        uHologramChromaticTimeMul: {
          value: 0
        },
        uHologramTint: {
          value: new g.cE(0.004, 0.015, 0.087)
        },
        uRadioIntensity: {
          value: 0
        },
        uRadioTime: {
          value: 0
        },
        uRadioRingFreq: {
          value: 26
        },
        uRadioRingSpeed: {
          value: 1.1
        },
        uRadioRingStrength: {
          value: 0.16
        },
        uRadioDisplaceAmp: {
          value: 0.12
        },
        uRadioNormalAmp: {
          value: 0.6
        },
        uRadioNoiseAmp: {
          value: 0.16
        },
        uRadioNoiseScale: {
          value: 42
        },
        uRadioNoiseSpeed: {
          value: 7
        },
        uRadioCenter: {
          value: new g.wq(0.78, 0.72)
        },
        uRadioTint: {
          value: new g.cE(0.02, 0.06, 0.09)
        },
        ...u.O.lights
      },
      lights: true,
      defines: {
        USE_UV: ""
      },
      extensions: M,
      onBeforeCompile: e => {
        let t = u.Y.lights_phong_pars_fragment;
        let A = /([\t ]*)reflectedLight\.directSpecular \+= irradiance \* BRDF_BlinnPhong\( directLight\.direction, geometryViewDir, geometryNormal, material\.specularColor, material\.specularShininess \) \* material\.specularStrength;/;
        if (!A.test(t)) {
          return;
        }
        let a = t.replace(A, "$1reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess / max( 1.0, 1.0 + uBookBlinnSpecSpread ) ) * material.specularStrength;");
        let i = /#include\s+<lights_phong_pars_fragment>[^\n]*/;
        if (i.test(e.fragmentShader)) {
          e.fragmentShader = e.fragmentShader.replace(i, a);
        }
      }
    });
  }, [AY, AJ]);
  (0, A.useEffect)(() => {
    AV.uniforms.uSpineUvScale.value = el(e.material);
  }, [AV, e.material.thickness, e.material.spineArtThickness]);
  (0, A.useLayoutEffect)(() => {
    if (!tK || !tW) {
      return;
    }
    let e = AV.uniforms;
    let t = [];
    tK.traverse(A => {
      if (A.name.toLowerCase().includes("crash")) {
        if (A.isMesh) {
          t.push(A);
          A.castShadow = true;
          A.receiveShadow = true;
          A.material = new g.Zg({
            vertexShader: `
          #include <common>
          #include <shadowmap_pars_vertex>
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewPosition;
          void main() {
            /* Flipped exactly as the cover's VertexShader does (mesh uv -> book atlas). Unflipped, the strip samples the
             * mirror of the cloth patch near the bottom of the sheet, which is just cover art. */
            vUv = vec2(uv.x, 1.0 - uv.y);
            vec3 transformed = vec3(position);
            /* NO PER-VERTEX ARC HERE, and it cannot be added as-is — the geometry has nowhere to bend.
             *
             * The strip is an extrusion with only its two END rings: 2940 vertices but just 20 distinct Z values, all
             * inside -11.68..-11.59 and 11.59..11.68 (a bevel at each cap). There is not one vertex along the middle of
             * its length, so a profile like 1 - t*t evaluates to ~0 at EVERY vertex. A taper written against that
             * subtracted the whole offset everywhere and the crash stopped pushing out at all, with no bend to show for
             * it — both symptoms of the same thing.
             *
             * Bending it needs the geometry re-tessellated along Z first (interior rings to displace). Until then the
             * push stays a rigid offset; see CRASH_OPEN_SLIDE_FRAC.
             * (NO BACKTICKS in here: this is inside a JS template literal and one would end the string.) */
            vec3 objectNormal = vec3(normal);
            vec3 transformedNormal = normalMatrix * objectNormal;
            vNormal = normalize(transformedNormal);
            vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
            vViewPosition = -mvPosition.xyz;
            gl_Position = projectionMatrix * mvPosition;
            #include <worldpos_vertex>
            #include <shadowmap_vertex>
          }
        `,
            fragmentShader: `
          uniform sampler2D diffuseMapBase;
          uniform sampler2D diffuseMapCustom;
          uniform vec3 diffuseBaseColor;
          uniform float uDiffuseReady;
          varying vec2 vUv;
          varying vec3 vNormal;
          #include <common>
          #include <packing>
          #include <bsdfs>
          #include <lights_pars_begin>
          #include <lights_lambert_pars_fragment>
          #include <shadowmap_pars_fragment>
          ${B.f}
          float crashOverlay(float base, float blend) {
            return base < 0.5 ? 2.0 * base * blend : 1.0 - 2.0 * (1.0 - base) * (1.0 - blend);
          }
          void main() {
            /* Same sample as the cover: the shared paper-grain base overlaid with this book's diffuse. */
            vec3 tex = texture2D(diffuseMapCustom, vUv).rgb;
            vec3 base = texture2D(diffuseMapBase, vUv).rgb;
            vec3 weave = vec3(crashOverlay(base.r, tex.r), crashOverlay(base.g, tex.g), crashOverlay(base.b, tex.b));
            vec4 diffuseColor = vec4(uDiffuseReady < 0.5 ? diffuseBaseColor : weave, 1.0);
            float specularStrength = 0.0;
            vec3 normal = normalize(vNormal);
            ReflectedLight reflectedLight = ReflectedLight(vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0));
            #include <lights_lambert_fragment>
            #include <lights_fragment_begin>
            #include <lights_fragment_end>
            vec3 lit = reflectedLight.indirectDiffuse * 0.800 + reflectedLight.directDiffuse * 0.850;
            lit *= mix(vec3(1.0), occlusionLightHue(), 0.350);
            gl_FragColor = vec4(lit, 1.0);
          }
        `,
            uniforms: {
              diffuseMapBase: e.diffuseMapBase,
              diffuseMapCustom: e.diffuseMapCustom,
              diffuseBaseColor: e.diffuseBaseColor,
              uDiffuseReady: e.uDiffuseReady,
              ...u.O.lights
            },
            lights: true
          });
        }
      }
    });
    Av.current = t.map(e => {
      e.geometry.computeBoundingBox();
      let t = e.geometry.boundingBox;
      let A = t ? Math.abs(t.max.x - t.min.x) * Math.abs(e.scale.x || 1) : 0;
      return {
        mesh: e,
        bind: e.position.clone(),
        widthX: A
      };
    });
    return () => {
      Av.current = [];
    };
  }, [tW, tK, AV]);
  (0, A.useEffect)(() => {
    let t = e.material;
    let A = AV.uniforms;
    A.shininess.value = t.shininess;
    A.reflectiveness.value = t.reflectiveness;
    A.diffuseBaseColor.value.fromArray(t.diffuseBaseColor);
    A.bumpScaleBase.value = t.bumpScaleBase;
    A.bumpScaleCustom.value = t.bumpScaleCustom;
    A.foilDetail.value = t.foilDetail;
    A.foilOffset.value = t.foilOffset ?? 0;
    A.foilSilver.value = t.foilSilver ?? 0;
    A.foilOpacity.value = t.foilOpacity;
    A.foilSpecular.value = t.foilSpecular;
    eO(A, (0, Q.f)(t));
    A.glossOpacity.value = t.glossOpacity || 0;
    A.glossSpecular.value = t.glossSpecular || 0;
    A.glitterOpacity.value = t.glitterOpacity || 0;
    A.diffuseMapBase.value = AY.diffuseMapBase;
    A.diffuseMapCustom.value = AY.diffuseMapCustom;
    A.bumpMapBase.value = AY.bumpMapBase;
    A.bumpMapCustom.value = AY.bumpMapCustom;
    A.foilMap.value = AY.foilMap;
    A.glossMap.value = AY.glossMap;
    A.glitterMap.value = AY.glitterMap;
  }, [AV, e.material, AY]);
  let AX = (0, A.useRef)(false);
  let Az = (0, A.useRef)(false);
  let Aj = (0, A.useRef)({});
  let AZ = (0, A.useRef)(eR);
  AZ.current = eR;
  let A$ = (0, A.useRef)([]);
  let A0 = (0, A.useRef)(eD);
  A0.current = eD;
  let A1 = (0, A.useRef)(eM);
  A1.current = eM;
  let A2 = (0, A.useRef)(false);
  let A3 = (0, A.useCallback)(() => {
    if (!A2.current) {
      A2.current = true;
      A1.current?.();
    }
  }, []);
  let A5 = (0, A.useCallback)(() => {
    if (!ey || !AZ.current) {
      return;
    }
    let e = Aj.current;
    let t = AV.uniforms;
    if (e.diffuse && t.diffuseMapCustom.value !== e.diffuse) {
      t.diffuseMapCustom.value = e.diffuse;
      t.uDiffuseReady.value = +!AK;
      if (!Az.current) {
        Az.current = true;
        A0.current?.();
      }
    }
    if (e.bump && t.bumpMapCustom.value !== e.bump) {
      t.bumpMapCustom.value = e.bump;
    }
    if (e.foil && t.foilMap.value !== e.foil) {
      t.foilMap.value = e.foil;
    }
  }, [ey, AK, AV]);
  (0, A.useEffect)(() => {
    if (!ey) {
      A3();
      A0.current?.();
    }
  }, [ey, A3]);
  (0, A.useEffect)(() => {
    if (!ey || !eF || AX.current || !eb) {
      return;
    }
    AX.current = true;
    let e = [AN.diffuseMapCustom, AN.bumpMapCustom, AN.foilMap];
    A$.current = e;
    e.forEach(eS);
    let t = Math.min(4, Math.max(1, AT.capabilities.getMaxAnisotropy()));
    eU(AN.diffuseMapCustom, AT, e => {
      Aj.current.diffuse = e;
      A3();
      A5();
    }, ew);
    eU(AN.bumpMapCustom, AT, e => {
      Aj.current.bump = e;
      A5();
    }, ew, t);
    eU(AN.foilMap, AT, e => {
      Aj.current.foil = e;
      A5();
    }, ew, t);
  }, [ey, eb, eF, AN, AT, A5, A3]);
  (0, A.useEffect)(() => {
    if (eR) {
      A5();
    }
  }, [eR, A5]);
  (0, A.useEffect)(() => {
    if (!ey || eF) {
      return;
    }
    let e = AV.uniforms;
    e.diffuseMapCustom.value = AY.diffuseMapCustom;
    e.bumpMapCustom.value = AY.bumpMapCustom;
    e.foilMap.value = AY.foilMap;
    e.uDiffuseReady.value = 0;
    AX.current = false;
    Az.current = false;
    Aj.current = {};
    let t = A$.current;
    A$.current = [];
    t.forEach(ex);
  }, [ey, eF, AV, AY]);
  let A8 = (0, A.useRef)(false);
  (0, i.f)(() => {
    let t = globalThis.__bookMaterialOverrideLiveRef?.current?.get(e.id);
    let A = AV.uniforms;
    if (!t) {
      if (!A8.current) {
        return;
      }
      A8.current = false;
      let t = e.material;
      A.shininess.value = t.shininess;
      A.reflectiveness.value = t.reflectiveness;
      A.bumpScaleBase.value = t.bumpScaleBase;
      A.bumpScaleCustom.value = t.bumpScaleCustom;
      A.foilSpecular.value = t.foilSpecular;
      A.foilDetail.value = t.foilDetail;
      A.foilOffset.value = t.foilOffset ?? 0;
      A.foilSilver.value = t.foilSilver ?? 0;
      A.foilOpacity.value = t.foilOpacity;
      A.glossSpecular.value = t.glossSpecular || 0;
      A.glossOpacity.value = t.glossOpacity || 0;
      A.glitterOpacity.value = t.glitterOpacity || 0;
      eO(A, (0, Q.f)(t));
      A.diffuseBaseColor.value.fromArray(t.diffuseBaseColor);
      return;
    }
    A8.current = true;
    if (t.shininess != null) {
      A.shininess.value = t.shininess;
    }
    if (t.reflectiveness != null) {
      A.reflectiveness.value = t.reflectiveness;
    }
    if (t.bumpScaleBase != null) {
      A.bumpScaleBase.value = t.bumpScaleBase;
    }
    if (t.bumpScaleCustom != null) {
      A.bumpScaleCustom.value = t.bumpScaleCustom;
    }
    if (t.foilSpecular != null) {
      A.foilSpecular.value = t.foilSpecular;
    }
    if (t.foilDetail != null) {
      A.foilDetail.value = t.foilDetail;
    }
    if (t.foilOffset != null) {
      A.foilOffset.value = t.foilOffset;
    }
    if (t.foilSilver != null) {
      A.foilSilver.value = t.foilSilver;
    }
    if (t.foilOpacity != null) {
      A.foilOpacity.value = t.foilOpacity;
    }
    if (t.glossSpecular != null) {
      A.glossSpecular.value = t.glossSpecular;
    }
    if (t.glossOpacity != null) {
      A.glossOpacity.value = t.glossOpacity;
    }
    if (t.glitterOpacity != null) {
      A.glitterOpacity.value = t.glitterOpacity;
    }
    if (t.clothGloss != null) {
      A.clothGloss.value = t.clothGloss;
    }
    if (t.clothSheen != null) {
      A.clothSheen.value = t.clothSheen;
    }
    if (t.clothWeave != null) {
      A.clothWeave.value = t.clothWeave;
    }
    if (t.clothFibre != null) {
      A.clothFibre.value = t.clothFibre;
    }
    if (t.diffuseR != null || t.diffuseG != null || t.diffuseB != null) {
      let e = A.diffuseBaseColor.value;
      if (t.diffuseR != null) {
        e.x = t.diffuseR;
      }
      if (t.diffuseG != null) {
        e.y = t.diffuseG;
      }
      if (t.diffuseB != null) {
        e.z = t.diffuseB;
      }
    }
  });
  let A4 = (0, A.useRef)(new Set());
  (0, i.f)(() => {
    let t = globalThis.__bookTextureOverrideLiveRef?.current?.get(e.id);
    let A = A4.current;
    if (!t && !A.size) {
      return;
    }
    let a = AV.uniforms;
    let i = Aj.current;
    let o = {
      diffuseMapCustom: Az.current && i.diffuse || AY.diffuseMapCustom,
      bumpMapCustom: i.bump ?? AY.bumpMapCustom,
      foilMap: i.foil ?? AY.foilMap,
      glossMap: AY.glossMap,
      bumpMapBase: AY.bumpMapBase
    };
    for (let e of Object.keys(o)) {
      let i = t?.[e];
      if (i) {
        if (a[e].value === i) {
          continue;
        }
        if (e !== "diffuseMapCustom") {
          i.anisotropy = Math.min(4, Math.max(1, AT.capabilities.getMaxAnisotropy()));
        }
        a[e].value = i;
        A.add(e);
        if (e === "diffuseMapCustom") {
          a.uDiffuseReady.value = 1;
        }
      } else if (A.has(e)) {
        a[e].value = o[e];
        A.delete(e);
        if (e === "diffuseMapCustom") {
          a.uDiffuseReady.value = AK || ey && !Az.current ? 0 : 1;
        }
      }
    }
  });
  (0, A.useEffect)(() => {
    AV.uniforms.uOpacity.value = eq;
    AV.transparent = eq < 0.999;
    AV.depthWrite = eq >= 0.999;
  }, [AV, eq]);
  (0, A.useLayoutEffect)(() => {
    if (!tK) {
      return () => {};
    }
    tK.updateMatrixWorld(true);
    let t = [];
    let A = [];
    let a = new Map();
    let i = [];
    tV.forEach(e => {
      if (e.isMesh) {
        var o;
        let r = Array.isArray(e.material) ? e.material : [e.material];
        let n = (e.name ?? "").toLowerCase().includes("endpaper");
        for (let t = 0; t < r.length; t++) {
          let A = r[t];
          let a = (A.name ?? "").toLowerCase();
          let o = `${e.uuid}_${t}`;
          let l = t2.current.has(o);
          if (a.includes("endpaper") || n || l) {
            if (!l) {
              t2.current.set(o, A.map ?? null);
            }
            let a = t2.current.get(o) ?? null;
            i.push({
              mesh: e,
              slotIndex: t,
              origMap: a
            });
          }
        }
        if (function (e, t) {
          let A = e;
          while (A) {
            if (A.name.toLowerCase() === t) {
              return true;
            }
            A = A.parent;
          }
          return false;
        }(o = e, "pages") || eg(o) !== null) {
          let i = e.userData;
          if (i.bookPagesBaseScaleX === undefined) {
            i.bookPagesBaseScaleX = e.scale.x;
          }
          if (eg(e) !== null) {
            if (i.bookInteriorStackBindPosition === undefined) {
              i.bookInteriorStackBindPosition = e.position.clone();
            }
            let t = Array.isArray(e.material) ? e.material : [e.material];
            let o = t3.current.get(e.uuid);
            let r = o ? o.matNames : t.map(e => (e.name ?? "").toLowerCase());
            if (r.some(e => e.includes("front"))) {
              if (!o) {
                t3.current.set(e.uuid, {
                  matNames: r,
                  origMaps: t.map(e => e.map ?? null)
                });
              }
              A.push(e);
              a.set(e, r);
            }
          }
          t.push(e);
        } else if (!e.isSkinnedMesh && es(e, $)) {
          e.frustumCulled = false;
        }
      }
      if (e.isSkinnedMesh) {
        if (et.some(t => es(e, t))) ;else {
          let t;
          if (!es(e, $)) {
            t = (Array.isArray(e.material) ? e.material : [e.material]).map(e => eI(e) ? e : AV);
            e.material = t.length === 1 ? t[0] : t;
          }
        }
        e.frustumCulled = false;
        if (e.boundingSphere === null) {
          eL(() => {
            if (e.boundingSphere === null) {
              e.skeleton.update();
              e.computeBoundingSphere();
            }
          });
        }
      }
    });
    for (let e of A) {
      e.castShadow = true;
      e.receiveShadow = true;
      let t = Array.isArray(e.material);
      let A = t ? e.material : [e.material];
      a.get(e);
      let i = t3.current.get(e.uuid)?.origMaps;
      let o = A.map((e, t) => {
        if (eI(e)) {
          return e;
        }
        let A = AV.clone();
        A.uniforms.uIsPageStack = {
          value: 1
        };
        A.uniforms.uPageDarken = {
          value: 0
        };
        A.uniforms.uShadowGrain = {
          value: 0.15
        };
        A.uniforms.uBounceScale = {
          value: 0.5
        };
        A.uniforms.uBounceIntensity = {
          value: 1
        };
        A.uniforms.uBounceVariation = {
          value: 1
        };
        A.uniforms.uBounceColor = {
          value: new g.Es(1, 0.92, 0.8)
        };
        A.uniforms.shininess = {
          value: 30
        };
        A.uniforms.reflectiveness = {
          value: 0
        };
        A.uniforms.specular = {
          value: new g.Es(0.02, 0.02, 0.02)
        };
        A.uniforms.bumpMapBase = {
          value: AW
        };
        A.uniforms.bumpScaleBase = {
          value: 0.0416
        };
        let a = e.map ?? i?.[t] ?? null;
        A.uniforms.uPageDiffuseMap = {
          value: a ?? AJ
        };
        A.needsUpdate = true;
        return A;
      });
      e.material = t ? o : o[0];
    }
    t1.current = A;
    t5.current = [];
    for (let {
      mesh: e,
      slotIndex: t,
      origMap: a
    } of i) {
      e.castShadow = true;
      e.receiveShadow = true;
      let A = AV.clone();
      A.uniforms.uIsPageStack = {
        value: 1
      };
      A.uniforms.uPageDarken = {
        value: 0
      };
      A.uniforms.uShadowGrain = {
        value: 0.15
      };
      A.uniforms.uBounceScale = {
        value: 0.5
      };
      A.uniforms.uBounceVariation = {
        value: 1
      };
      A.uniforms.uBounceColor = {
        value: new g.Es(1, 0.92, 0.8)
      };
      A.uniforms.shininess = {
        value: 30
      };
      A.uniforms.reflectiveness = {
        value: 0
      };
      A.uniforms.specular = {
        value: new g.Es(0.02, 0.02, 0.02)
      };
      A.uniforms.uPageDiffuseMap = {
        value: a ? function (e) {
          if (typeof document === "undefined") {
            return e;
          }
          if (!ed) {
            let e = new g.H5().load("/assets/three/book/shared/blank.png");
            e.flipY = false;
            e.colorSpace = g.nj;
            e.wrapS = g.FP;
            e.wrapT = g.FP;
            e.minFilter = g.Q4;
            e.magFilter = g.VV;
            e.anisotropy = 8;
            ed = e;
          }
          return ed;
        }(a) : AJ
      };
      A.needsUpdate = true;
      let i = Array.isArray(e.material) ? e.material : [e.material];
      i[t] = A;
      e.material = i.length === 1 ? i[0] : i;
    }
    t8.current = [];
    An.current;
    An.current = null;
    Ag.current = null;
    Ac.current = null;
    Af.current = null;
    AI.current = -1;
    let o = ef(tK, eA.toLowerCase());
    if (o) {
      An.current = o;
      o.visible = false;
      Al.current.copy(G(o));
      As.current.copy(G(o));
      Ag.current = null;
      if (o.isMesh) {
        Ag.current = o;
      } else {
        let e = function (e) {
          let t = [...e.children];
          for (let e = 0; e < t.length; e += 1) {
            let A = t[e];
            if (A.isMesh) {
              return A;
            }
            for (let e = 0; e < A.children.length; e += 1) {
              t.push(A.children[e]);
            }
          }
          return null;
        }(o);
        if (e) {
          Ag.current = e;
        }
      }
      let e = `${tK.uuid}:${o.uuid}`;
      if (Ac.current !== e) {
        Ac.current = e;
        let t = H(o);
        let A = Au.current;
        A.x = t.x;
        A.y = t.y;
        A.z = t.z;
        A.order = t.order;
      }
    }
    Ak.current = [];
    if (o) {
      o.traverse(e => {
        if (!tV.has(e) || !e.isMesh) {
          return;
        }
        let t = eu(e);
        if (t >= 0) {
          ec(e.geometry);
          Ak.current.push({
            mesh: e,
            curveIndex: t
          });
        }
      });
    }
    let r = tK.getObjectByName("book") ?? null;
    AE.current = r;
    if (r) {
      AQ.current.copy(G(r));
    }
    Ax.current = null;
    ty(null);
    AR.current = null;
    Ap.current = null;
    AB.current = -1;
    AF.current = [];
    let n = ef(tK, ea.toLowerCase());
    if (n) {
      Ax.current = n;
      ty(n);
      n.visible = true;
      n.traverse(e => {
        if (tV.has(e)) {
          if (e.isMesh) {
            (Array.isArray(e.material) ? e.material : [e.material]).forEach(e => {
              if (e) {
                e.colorWrite = false;
                e.depthWrite = false;
                e.needsUpdate = true;
              }
            });
          }
        }
      });
      AM.current.copy(H(n));
      AD.current.copy(G(n));
      n.userData.pressLookInsideHostRestQuat ||= G(n).clone();
      n.userData.pressEdgeArtMap = AV.uniforms.diffuseMapCustom;
      n.userData.pressTintedLeaves = I;
      let e = `${tK.uuid}:${n.uuid}`;
      if (AR.current !== e) {
        AR.current = e;
        let t = H(n);
        let A = Ab.current;
        A.x = t.x;
        A.y = t.y;
        A.z = t.z;
        A.order = t.order;
      }
      n.traverse(e => {
        if (!tV.has(e) || !e.isMesh) {
          return;
        }
        let t = eu(e);
        if (t >= 0) {
          ec(e.geometry);
          AF.current.push({
            mesh: e,
            curveIndex: t
          });
        }
      });
    }
    t0.current = t;
    for (let e of t) {
      for (let t of Array.isArray(e.material) ? e.material : [e.material]) {
        if (t.uniforms?.uHologramIntensity) {
          continue;
        }
        let e = t;
        e.userData.hologramUniforms = {
          uHologramIntensity: {
            value: 0
          },
          uHologramTime: {
            value: 0
          },
          uHologramMouse: {
            value: new g.wq(0, 0)
          },
          uHologramScanlineFreq: {
            value: 817
          },
          uHologramScanlineSpeed: {
            value: 10
          },
          uHologramScanlineStrength: {
            value: 0.055
          },
          uHologramChromaticStrength: {
            value: 0.0147
          },
          uHologramLightBoost: {
            value: 0
          },
          uHologramWaveAmpMul: {
            value: 1
          },
          uHologramChromaticTimeMul: {
            value: 0
          },
          uHologramTint: {
            value: new g.cE(0.004, 0.015, 0.087)
          }
        };
        e.onBeforeCompile = t => {
          let A = e.userData.hologramUniforms;
          Object.assign(t.uniforms, A);
          t.fragmentShader = "uniform float uHologramIntensity;\nuniform float uHologramTime;\nuniform vec2 uHologramMouse;\nuniform float uHologramScanlineFreq;\nuniform float uHologramScanlineSpeed;\nuniform float uHologramScanlineStrength;\nuniform float uHologramChromaticStrength;\nuniform float uHologramLightBoost;\nuniform float uHologramWaveAmpMul;\nuniform float uHologramChromaticTimeMul;\nuniform vec3 uHologramTint;\n" + t.fragmentShader;
          t.fragmentShader = t.fragmentShader.replace("#include <dithering_fragment>", `#include <dithering_fragment>
            float hI = uHologramIntensity;
            if (hI > 0.001) {
              vec2 hUv = gl_FragCoord.xy / vec2(1920.0, 1080.0);
              float wavePhase = hUv.y * uHologramScanlineFreq * 0.5 + uHologramTime * uHologramScanlineSpeed;
              float waveShift = sin(wavePhase) * 0.003 * hI * uHologramWaveAmpMul;
              gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * (1.0 + waveShift * 10.0), hI);
              float scanline = sin(hUv.y * uHologramScanlineFreq + uHologramTime * uHologramScanlineSpeed) * uHologramScanlineStrength * hI;
              gl_FragColor.rgb += scanline;
              float chromTime = sin(uHologramTime * 1.3 + 2.1) * 0.6 + sin(uHologramTime * 2.7) * 0.4;
              vec2 abDir = (uHologramMouse + vec2(chromTime * 0.3, chromTime * 0.2) * uHologramChromaticTimeMul) * uHologramChromaticStrength * hI;
              gl_FragColor.r += abDir.x * hI * 2.0;
              gl_FragColor.b -= abDir.x * hI * 2.0;
              vec2 grainCoord = floor(gl_FragCoord.xy / 4.0);
              float grainSeed = fract(sin(dot(grainCoord, vec2(12.9898, 78.233)) + floor(uHologramTime * 12.0)) * 43758.5453);
              gl_FragColor.rgb += (grainSeed - 0.5) * 0.08 * hI;
              gl_FragColor.rgb *= 1.0 + uHologramLightBoost;
              gl_FragColor.rgb += uHologramTint * hI;
            }
            `);
        };
        e.needsUpdate = true;
      }
    }
    e.id;
    tV.forEach(e => {
      if (e.isMesh) {
        e.castShadow = true;
        e.receiveShadow = true;
      }
    });
  }, [tK, tV, AV, e.id, I]);
  (0, A.useEffect)(() => {
    if (tK) {
      tK.traverse(e => {
        if (e.isMesh) {
          for (let t of Array.isArray(e.material) ? e.material : [e.material]) {
            if (t) {
              t.wireframe = eC;
            }
          }
        }
      });
    }
  }, [tK, eC, AV]);
  (0, A.useEffect)(() => {
    if (tf && td) {
      td(Ax.current ?? null);
      return () => {
        td(null);
      };
    }
  }, [tK, tf, td]);
  (0, i.f)(t => {
    if (!tW) {
      return;
    }
    let A = e.material.thickness / 3.374;
    let a = t0.current;
    for (let e = 0; e < a.length; e += 1) {
      let t = a[e];
      let i = t.userData;
      let o = i.bookPagesBaseScaleX ?? 1;
      t.scale.x = o * A;
      let r = i.bookInteriorStackBindPosition;
      if (r) {
        t.position.set(r.x * A, r.y, r.z);
      }
    }
    let i = AE.current;
    if (i) {
      let e = eZ?.current ?? 0;
      let t = e$?.current ?? 0;
      i.quaternion.copy(AQ.current);
      if (Math.abs(e) > 0.000001 || Math.abs(t) > 0.000001) {
        let A = i.parent;
        if (A) {
          A.getWorldQuaternion(AS.current).invert();
        } else {
          AS.current.identity();
        }
        if (Math.abs(e) > 0.000001) {
          Aw.current.set(0, 1, 0).applyQuaternion(AS.current).normalize();
          Ay.current.setFromAxisAngle(Aw.current, e);
          i.quaternion.premultiply(Ay.current);
        }
        if (Math.abs(t) > 0.000001) {
          Aw.current.set(1, 0, 0).applyQuaternion(AS.current).normalize();
          Ay.current.setFromAxisAngle(Aw.current, t);
          i.quaternion.premultiply(Ay.current);
        }
      }
    }
    let o = tj.get(V);
    let r = t4.current;
    let n = tj.get(K);
    let l = tZ.current.get(K) ?? null;
    let s = t.clock.elapsedTime;
    let g = eW?.current ?? eJ;
    if (e6) {
      g = (Math.sin(s * e7) * 0.5 + 0.5) * e9;
    }
    let u = Math.abs(eV?.current ?? 0);
    if (!e6 && Math.abs(g) < 0.002) {
      g = 0;
    }
    if (u < 0.002) {
      u = 0;
    }
    let c = Math.min(1, Math.max(0, Math.abs(g) / Math.max(W, 1e-8)));
    let f = tf?.current;
    let d = 0;
    if (f !== undefined && (d = Math.min(1, Math.max(0, f))) > 0.000001) {
      c = Math.max(c, d);
    }
    y.coverFlapOpenLiveRef.current = c;
    tE.current = c;
    {
      let t = e.material.thickness / 3.374;
      let A = Math.max(Math.min(1, u / Math.max(W, 1e-8)), d);
      let a = (e, t, A) => {
        let a = Math.min(1, Math.max(0, (A - e) / (t - e)));
        return a * a * (3 - a * 2);
      };
      let i = y.lookInsideSideDroopLiveRef.current;
      let o = (e, t) => 1 - (y.coverOpenHingeInsetLiveRef.current ?? 0.2) * a(0.5, 1, e) * d * a(0.65, 0.85, t);
      let r = tj.get(K);
      let n = r?.userData?.coverBoneBindX;
      if (r && n !== undefined) {
        r.position.x = n * t * o(c, i.left);
      }
      let l = tj.get(V);
      let s = l?.userData?.coverBoneBindX;
      if (l && s !== undefined) {
        l.position.x = s * t * o(A, i.right);
      }
    }
    let h = Av.current;
    for (let e = 0; e < h.length; e += 1) {
      let t = h[e];
      let A = t.widthX * -0.0667 * c;
      t.mesh.position.set(t.bind.x, t.bind.y, t.bind.z + A);
    }
    tv.current = Math.min(1, Math.max(0, u / Math.max(W, 1e-8)));
    let I = d * d * (3 - d * 2);
    let p = y.pageStackSpringTuneRef.current.maxRotMul ?? 1;
    let C = y.pageStackSpringTuneRef.current.maxRotMulClosed ?? p;
    let m = C + (p - C) * I;
    {
      let e = tm.current;
      if (e) {
        e.scale.x = 0.85;
      }
    }
    let B = d <= 0.02;
    let E = t0.current;
    for (let e = 0; e < E.length; e += 1) {
      if (E[e].castShadow !== B) {
        E[e].castShadow = B;
      }
    }
    let v = y.pageStackSpringTuneRef.current.curveMul;
    let Q = y.pageStackSpringTuneRef.current.curlCap ?? 0.7;
    let w = y.pageStackSpringTuneRef.current.curlSatMul ?? 1;
    let M = y.LOOK_INSIDE_FRONT_COVER_OPEN_RAD * eP * 0.95 * w;
    let G = d > 0.000001 ? 1.3 : 1;
    let H = Math.min(1, Math.abs((Af.current ?? 0) - Au.current.y) / Math.max(M, 1e-8) * G);
    H *= Q * v;
    let J = Math.min(1, Math.abs((Ap.current ?? 0) - Ab.current.y) / Math.max(M, 1e-8) * G);
    J *= Q * v;
    let $ = tI === true || tp?.current === true || f !== undefined && Math.min(1, Math.max(0, f)) > 0.000001 || u > 1e-8;
    let ee = e6 && te;
    let et = !ee && e1 !== undefined && e1[0] * e1[0] + e1[1] * e1[1] + e1[2] * e1[2] > 1e-10;
    let eA = e0;
    let ea = e4;
    if (ee) {
      let e = Math.floor(t.clock.elapsedTime / tt) % eT.length;
      let A = eT[e];
      eA = A.axis;
      ea = A.premultiply;
      if (e !== tB.current) {
        tB.current = e;
        tL({
          label: A.label,
          sub: A.sub
        });
      }
    }
    if (et) {
      Ai.current.set(e1[0], e1[1], e1[2]).normalize();
    } else {
      Ai.current.copy(e_[eA]);
    }
    let eo = g + (eK?.current ?? 0);
    let er = 0;
    if (n && l) {
      eH(n, l, -eo, Ai.current, ea, Ar.current);
      let e = -eo;
      for (let t = 1; t < z.length; t += 1) {
        let A = z[t];
        let a = tj.get(A);
        let i = tZ.current.get(A);
        if (!a || !i) {
          break;
        }
        let o = e * 0.8 ** t;
        Ai.current.copy(e_.z);
        eH(a, i, o, Ai.current, ea, Ar.current);
      }
      er = e * eP;
    } else {
      for (let e = 1; e < z.length; e += 1) {
        let t = z[e];
        let A = tj.get(t);
        let a = tZ.current.get(t);
        if (A && a) {
          A.quaternion.copy(a);
        }
      }
    }
    let el = tj.get(Z);
    let es = t$.current;
    if (el && es) {
      Ai.current.copy(e_.x);
      eH(el, es, -er, Ai.current, ea, Ar.current);
    }
    let eg = eA;
    let eu = e3 !== undefined && e3[0] * e3[0] + e3[1] * e3[1] + e3[2] * e3[2] > 1e-10 || e2 !== undefined;
    if (o) {
      let e;
      let t;
      let A;
      let a = Ao.current;
      if (e3 !== undefined && e3[0] * e3[0] + e3[1] * e3[1] + e3[2] * e3[2] > 1e-10) {
        a.set(e3[0], e3[1], e3[2]).normalize();
      } else if (e2 !== undefined) {
        a.copy(e_[e2]);
      } else if (et && e1) {
        a.set(e1[0], e1[1], e1[2]).normalize();
      } else {
        a.copy(e_[eA]);
      }
      e = Math.abs(a.x);
      t = Math.abs(a.y);
      A = Math.abs(a.z);
      eg = e >= t && e >= A ? "x" : t >= e && t >= A ? "y" : "z";
    }
    let ec = 0;
    if (o && r) {
      if (u > 1e-8) {
        let e = Ao.current;
        let t = e5 ?? ea;
        let A = -(eX ? -u : u) * e8;
        ec = A;
        eH(o, r, A, e, t, Ar.current);
        for (let e = 1; e < j.length; e += 1) {
          let a = j[e];
          let i = tj.get(a);
          let o = AA.current.get(a);
          if (!i || !o) {
            break;
          }
          let r = A * 0.8 ** e;
          Ai.current.copy(eu ? e_[eg] : e_.z);
          eH(i, o, r, Ai.current, t, Ar.current);
        }
      } else {
        o.quaternion.copy(r);
        for (let e = 1; e < j.length; e += 1) {
          let t = j[e];
          let A = tj.get(t);
          let a = AA.current.get(t);
          if (A && a) {
            A.quaternion.copy(a);
          }
        }
      }
    }
    {
      let e = tj.get(X);
      let t = t6.current;
      if (e && t) {
        let A = ez?.current ?? 0;
        if (Math.abs(A) < 0.002) {
          A = 0;
        }
        if (A === 0) {
          e.quaternion.copy(t);
        } else {
          t9.current.copy(e_[ej ?? eA]);
          eH(e, t, A, t9.current, ea, Ar.current);
        }
      }
    }
    let ef = 0;
    if (o && r && Aa.current.size > 0) {
      let e = eu ? eg : "z";
      ef = q(j, tj, Aa.current, eg, N, e);
    }
    if (n && l && At.current.size > 0) {
      q(z, tj, At.current, eA, N);
    }
    let ed = !ti;
    let eh = !to;
    {
      let e = y.pageStackShaderTuningLiveRef.current.pageDarken;
      let t = y.lookInsidePhysicsShaderTuningLiveRef.current;
      let A = y.physicsPageBounceLiveRef.current;
      for (let a of t1.current) {
        for (let i of Array.isArray(a.material) ? a.material : [a.material]) {
          let a = i.uniforms;
          if (a?.uPageDarken) {
            a.uPageDarken.value = e;
            if (a.bumpScaleBase) {
              a.bumpScaleBase.value = t.bumpScale;
            }
            if (a.uShadowGrain) {
              a.uShadowGrain.value = t.shadowGrain;
            }
            if (a.uBounceScale) {
              a.uBounceScale.value = A.scale;
            }
            if (a.uBounceIntensity) {
              a.uBounceIntensity.value = A.intensity;
            }
            if (a.uBounceVariation) {
              a.uBounceVariation.value = A.variation;
            }
            if (a.uBounceColor) {
              a.uBounceColor.value.setRGB(A.colorR, A.colorG, A.colorB);
            }
          }
        }
      }
    }
    if (ti && n && l) {
      let e = An.current;
      if (e) {
        b.copy(n.quaternion).multiply(R.copy(l).invert());
        e.quaternion.copy(Al.current).premultiply(b);
      }
    }
    {
      let e = An.current;
      if (e && !ed) {
        Y(e);
      }
    }
    let eI = 1 / 60;
    if (ed) {
      let e = An.current;
      if (e) {
        let t = Au.current;
        let A = t.y;
        if (n && l && At.current.size > 0) {
          y.COVER_FLAP_OPEN_MAX_RAD;
          z.length;
          eG(Math.abs(g));
          let e = eP * 0.95 * g * 1 * m;
          let a = y.pageStackSpringTuneRef.current;
          let i = a.rotationFollow;
          let o = a.stiffness * 0.3 * eI;
          if (Math.abs(e) > 0.000001) {
            Ah.current = _(Ah.current, o, d);
          } else {
            Ah.current = 0;
          }
          let r = i * (Ah.current * Ah.current);
          let n = Math.abs(e) * Math.max(1, i);
          let l = t.y + e * r;
          let s = Af.current;
          if (r >= 0.999 || s === null) {
            A = s === null ? l : O(s, l, P);
            Ad.current = 0;
          } else if (r <= 0.001) {
            A = t.y;
            Ad.current = 0;
          } else {
            let e = a.stiffness * i * 2;
            let t = a.damping;
            let o = l - s;
            Ad.current += e * o * eI;
            Ad.current *= Math.exp(-t * eI);
            if (o * Ad.current < 0) {
              Ad.current = 0;
            }
            A = s + Ad.current * eI;
            if (o !== 0 && (A - s) * o < 0) {
              A = s;
              Ad.current = 0;
            }
            if (o * (A - l) > 0) {
              A = l;
              Ad.current = 0;
            }
          }
          if (Math.abs(A - t.y) > n) {
            A = t.y + Math.sign(A - t.y) * n;
            Ad.current = 0;
          }
          Af.current = A;
        } else {
          Af.current = null;
          Ad.current = 0;
        }
        e.rotation.set(t.x, A, t.z, t.order);
      }
    }
    let ep = Ak.current;
    if (ep.length > 0 && n && l) {
      for (let e = 0; e < ep.length; e += 1) {
        let {
          mesh: t,
          curveIndex: A
        } = ep[e];
        let a = t.morphTargetInfluences;
        if (a && A < a.length) {
          a[A] = Math.min(0.9, H);
        }
      }
    }
    if (to && o && r) {
      let e = Ax.current;
      if (e) {
        if ($) {
          F.copy(o.quaternion).multiply(k.copy(r).invert());
          (function (e, t) {
            let A = Math.min(1, Math.max(-1, e.w));
            let a = Math.acos(A) * 2;
            if (a < 1e-8) {
              return t.identity();
            }
            let i = Math.sqrt(Math.max(0, 1 - A * A));
            if (i < 1e-8) {
              return t.copy(e);
            }
            let o = a * 0.28 * 0.5;
            let r = Math.sin(o);
            let n = 1 / i;
            t.set(e.x * n * r, e.y * n * r, e.z * n * r, Math.cos(o));
            t.normalize();
          })(F, L);
          e.quaternion.copy(AD.current).premultiply(L);
        } else {
          e.quaternion.copy(AD.current);
        }
      }
    }
    {
      let e = Ax.current;
      if (e && !eh) {
        Y(e);
      }
    }
    if (eh) {
      let e = Ax.current;
      if (e) {
        let t = Ab.current;
        let A = t.y;
        if (o && r && Aa.current.size > 0) {
          eG(u);
          let e = y.pageStackSpringTuneRef.current;
          let a = e.rotationFollow;
          let i = eP * 0.95 * ec * 1 * m;
          let o = e.stiffness * 0.3 * eI;
          if (Math.abs(i) > 0.000001) {
            Am.current = _(Am.current, o, d);
          } else {
            Am.current = 0;
          }
          let r = a * (Am.current * Am.current);
          let n = t.y + i * r;
          let l = Ap.current;
          if (r >= 0.999 || l === null) {
            A = l === null ? n : O(l, n, P);
            AC.current = 0;
          } else if (r <= 0.001) {
            A = t.y;
            AC.current = 0;
          } else {
            let t = e.stiffness * a * 2;
            let i = e.damping;
            let o = n - l;
            AC.current += t * o * eI;
            AC.current *= Math.exp(-i * eI);
            if (o * AC.current < 0) {
              AC.current = 0;
            }
            A = l + AC.current * eI;
            if (o !== 0 && (A - l) * o < 0) {
              A = l;
              AC.current = 0;
            }
            if (o * (A - n) > 0) {
              A = n;
              AC.current = 0;
            }
          }
          let s = Math.abs(i) * Math.max(r, 1);
          if (s > 0 && Math.abs(A - t.y) > s) {
            A = t.y + Math.sign(A - t.y) * s;
            AC.current = 0;
          }
          Ap.current = A;
        } else {
          Ap.current = null;
          AC.current = 0;
        }
        e.rotation.set(t.x, A, t.z, t.order);
      }
    }
    if (ta) {
      let e = ts ? c * Q : J;
      let t = $ ? e : 0;
      let A = AF.current;
      for (let e = 0; e < A.length; e += 1) {
        let {
          mesh: a,
          curveIndex: i
        } = A[e];
        let o = a.morphTargetInfluences;
        if (o && i < o.length) {
          o[i] = Math.min(0.9, t);
        }
      }
    }
    if (tu) {
      let e = !ti;
      let t = e ? An.current : Ag.current ?? An.current;
      let A = 0;
      let a = 0;
      let i = {
        x: 0,
        y: 0,
        z: 0
      };
      if (t) {
        A = t.rotation.y * 180 / Math.PI;
        U.setFromQuaternion(t.quaternion, t.rotation.order);
        let o = U.x;
        let r = U.z;
        if (e) {
          a = A;
          i = {
            x: o * 180 / Math.PI,
            y: A,
            z: r * 180 / Math.PI
          };
        } else {
          a = U.y * 180 / Math.PI;
          i = {
            x: o * 180 / Math.PI,
            y: U.y * 180 / Math.PI,
            z: r * 180 / Math.PI
          };
        }
      }
      let r = !to;
      let l = Ax.current;
      let s = 0;
      let u = 0;
      if (l) {
        s = l.rotation.y * 180 / Math.PI;
        U.setFromQuaternion(l.quaternion, l.rotation.order);
        u = r ? s : U.y * 180 / Math.PI;
      }
      let c = {
        x: 0,
        y: 0,
        z: 0
      };
      let f = {
        x: 0,
        y: 0,
        z: 0
      };
      let d = 0;
      if (n) {
        U.setFromQuaternion(n.quaternion, n.rotation.order);
        c = {
          x: U.x * 180 / Math.PI,
          y: U.y * 180 / Math.PI,
          z: U.z * 180 / Math.PI
        };
      }
      if (o) {
        U.setFromQuaternion(o.quaternion, o.rotation.order);
        f = {
          x: U.x * 180 / Math.PI,
          y: U.y * 180 / Math.PI,
          z: U.z * 180 / Math.PI
        };
        d = T(t7.current, U.z) * 180 / Math.PI;
      }
      AU.current = {
        pages1RotationYDeg: A,
        pages1EulerYDeg: a,
        pages1EulerDeg: i,
        pages1HudInteriorMesh: e && t != null && t === An.current,
        pages1CoverChainRotationGain: ei * 1.4,
        pages2RotationYDeg: s,
        pages2EulerYDeg: u,
        pages2HudInteriorMesh: r && l != null && l === Ax.current,
        pages2CoverChainRotationGain: ei * 3.2199999999999998,
        frontCoverEulerZDeg: c.z,
        backCoverEulerZDeg: f.z,
        backCoverEulerZBindDeg: t7.current * 180 / Math.PI,
        backCoverEulerZDeltaDeg: d,
        frontEulerDeg: c,
        backEulerDeg: f,
        frontDeltaDeg: g * 180 / Math.PI,
        backSwingDeg: ec * 180 / Math.PI,
        backChainEulerSwingSumDeg: ef * 180 / Math.PI,
        axisKey: eA,
        premultiply: ea,
        invertBack: eX,
        drivePages2: ta,
        pages2TiltAxis: tl,
        pages2TiltFullRadDeg: (tn ?? en) * 180 / Math.PI,
        pages2TiltGain: tg,
        pageStackFanMode: "off",
        pageStackCoupleToCovers: tA
      };
    }
    let eC = S.V.current;
    let em = x.V.current;
    let eB = e => {
      e.uHologramIntensity.value = S.e.intensity;
      e.uHologramTime.value = S.e.time;
      e.uHologramMouse.value.copy(S.e.mouse);
      e.uHologramScanlineFreq.value = eC.scanlineFrequency;
      e.uHologramScanlineSpeed.value = eC.scanlineSpeed;
      e.uHologramScanlineStrength.value = eC.scanlineStrength;
      e.uHologramChromaticStrength.value = eC.chromaticStrength;
      e.uHologramLightBoost.value = S.e.lightBoost;
      e.uHologramWaveAmpMul.value = S.e.waveAmpMul;
      e.uHologramChromaticTimeMul.value = S.e.chromaticTimeMul;
      let t = e.uHologramTint.value;
      t.x = eC.tintR;
      t.y = eC.tintG;
      t.z = eC.tintB;
      if (e.uRadioIntensity) {
        e.uRadioIntensity.value = x.l.intensity;
        e.uRadioTime.value = x.l.time;
        e.uRadioRingFreq.value = em.ringFrequency;
        e.uRadioRingSpeed.value = em.ringSpeed;
        e.uRadioRingStrength.value = em.ringStrength;
        e.uRadioDisplaceAmp.value = em.displaceAmp;
        e.uRadioNormalAmp.value = em.normalAmp;
        if (e.uRadioNoiseAmp) {
          e.uRadioNoiseAmp.value = em.noiseAmp;
        }
        if (e.uRadioNoiseScale) {
          e.uRadioNoiseScale.value = em.noiseScale;
        }
        if (e.uRadioNoiseSpeed) {
          e.uRadioNoiseSpeed.value = em.noiseSpeed;
        }
        e.uRadioCenter.value.set(em.centerX, em.centerY);
        let t = e.uRadioTint.value;
        t.x = em.tintR;
        t.y = em.tintG;
        t.z = em.tintB;
      }
    };
    eB(AV.uniforms);
    for (let e of t5.current) {
      for (let t of Array.isArray(e.mesh.material) ? e.mesh.material : [e.mesh.material]) {
        if (t.uniforms?.uHologramIntensity) {
          eB(t.uniforms);
        }
      }
    }
    for (let e of t1.current) {
      for (let t of Array.isArray(e.material) ? e.material : [e.material]) {
        if (t.uniforms?.uHologramIntensity) {
          eB(t.uniforms);
        }
      }
    }
    for (let e of t0.current) {
      for (let t of Array.isArray(e.material) ? e.material : [e.material]) {
        if (t.uniforms?.uHologramIntensity) {
          eB(t.uniforms);
        } else if (t.userData?.hologramUniforms) {
          let e = t.userData.hologramUniforms;
          e.uHologramIntensity.value = S.e.intensity;
          e.uHologramTime.value = S.e.time;
          e.uHologramMouse.value.copy(S.e.mouse);
          e.uHologramScanlineFreq.value = eC.scanlineFrequency;
          e.uHologramScanlineSpeed.value = eC.scanlineSpeed;
          e.uHologramScanlineStrength.value = eC.scanlineStrength;
          e.uHologramChromaticStrength.value = eC.chromaticStrength;
          e.uHologramLightBoost.value = S.e.lightBoost;
          e.uHologramWaveAmpMul.value = S.e.waveAmpMul;
          e.uHologramChromaticTimeMul.value = S.e.chromaticTimeMul;
          e.uHologramTint.value.set(eC.tintR, eC.tintG, eC.tintB);
        }
      }
    }
    {
      let t = D.f;
      let A = AV.uniforms;
      if (t.activeBookIndex === ew) {
        A.uCoverWipe.value = t.wipe;
        A.uCoverWipeTime.value = t.time;
        AV.transparent = t.wipe > 0.001 && t.wipe < 0.999;
        A.uCoverWipeThickFrom.value = t.baseThickness || e.material.thickness;
        A.uCoverWipeThickTo.value = t.incomingThickness;
        if (t.baseDiffuse && A.diffuseMapCustom.value !== t.baseDiffuse) {
          A.diffuseMapCustom.value = t.baseDiffuse;
          A.bumpMapCustom.value = t.baseBump;
          A.foilMap.value = t.baseFoil;
          A.foilOpacity.value = t.baseFoilOpacity;
          A.foilSpecular.value = t.baseFoilSpecular;
          A.foilDetail.value = t.baseFoilDetail;
        }
        if (t.incomingDiffuse) {
          A.diffuseMapCustom2.value = t.incomingDiffuse;
        }
        if (t.incomingBump) {
          A.bumpMapCustom2.value = t.incomingBump;
        }
        if (t.incomingFoil) {
          A.foilMap2.value = t.incomingFoil;
        }
        A.foilOpacity2.value = t.incomingFoilOpacity;
        A.foilSpecular2.value = t.incomingFoilSpecular;
        A.foilDetail2.value = t.incomingFoilDetail;
        A.bumpScaleBase2.value = t.incomingBumpScaleBase;
        A.bumpScaleCustom2.value = t.incomingBumpScaleCustom;
      } else {
        A.uCoverWipe.value = 0;
        if (AV.transparent && t.activeBookIndex < 0) {
          AV.transparent = false;
        }
      }
    }
  });
  let A6 = (0, A.useMemo)(() => eY ? new g.FS(0, 0, 0, "XYZ") : new g.FS(eE, ev, 0, "XYZ"), [eY, eE, ev]);
  if (tW && tK) {
    let A = !!tf && !!td;
    let a = (0, E.E)(s);
    let i = eh ? (0, E.D)(s, ee) : undefined;
    let o = i?.front;
    let r = i?.back;
    return (0, t.jsxs)("group", {
      ref: tC,
      position: em,
      rotation: new g.FS(eB[0], eB[1], eB[2]),
      children: [(0, t.jsx)("group", {
        ref: tm,
        rotation: A6,
        scale: [0.85, 0.85, 0.85],
        children: (0, t.jsx)("primitive", {
          object: tK
        })
      }), tQ && er && (!A || !th) ? (0, t.jsx)(m.f, {
        host: tQ,
        leafCount: a,
        bookThicknessRatio: e.material.thickness / 3.374,
        stackThicknessPct: eo,
        coverFlapOpenRef: tE,
        backCoverFlapOpenRef: tv,
        centerFrontUrl: o,
        centerBackUrl: r,
        wireframe: eC,
        pageColor: d,
        edgeArtMap: AV.uniforms.diffuseMapCustom,
        tintedLeaves: I
      }) : null, e6 && te ? (0, t.jsx)(n.f, {
        fullscreen: true,
        prepend: true,
        pointerEvents: "none",
        children: (0, t.jsxs)("div", {
          style: {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "flex-start",
            paddingTop: "12vh",
            width: "100%",
            height: "100%",
            boxSizing: "border-box"
          },
          children: [(0, t.jsx)("div", {
            style: {
              fontSize: "clamp(64px, 20vw, 160px)",
              fontWeight: 900,
              lineHeight: 1,
              color: "#fff",
              textShadow: "0 0 24px #000, 0 4px 32px #000",
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, monospace",
              animation: "bookBoneHudFlash 0.45s ease-in-out infinite alternate"
            },
            children: tk.label
          }), (0, t.jsx)("div", {
            style: {
              marginTop: 12,
              fontSize: 15,
              fontWeight: 600,
              color: "rgba(255,255,255,0.92)",
              textShadow: "0 1px 8px #000",
              fontFamily: "system-ui, sans-serif",
              letterSpacing: "0.02em"
            },
            children: tk.sub
          }), (0, t.jsx)("style", {
            children: `
                  @keyframes bookBoneHudFlash {
                    from { opacity: 0.25; filter: brightness(0.9); }
                    to { opacity: 1; filter: brightness(1.15); }
                  }
                `
          })]
        })
      }) : null]
    });
  }
  if (tz) {
    return (0, t.jsx)("group", {
      ref: tC,
      position: em,
      rotation: new g.FS(eB[0], eB[1], eB[2]),
      children: (0, t.jsx)("mesh", {
        geometry: tz,
        material: AV,
        rotation: A6,
        scale: [e.material.thickness / 3.374 * 0.85, 0.85, 0.85]
      })
    });
  } else {
    return null;
  }
};
const _x3 = function (e) {
  if (e !== eE && Number.isFinite(e)) {
    eE = e;
    eC.sort((e, t) => Math.abs(e.index - eE) - Math.abs(t.index - eE));
  }
};
var eq = __ns(m94086$);
let eY = new g.cE(0, eq.V, y.BOOK_STACK_SHADOW_CATCHER_PLANE_Z);
let eJ = new g.cE();
let eW = new g.cE();
let eK = 0.7000000000000001;
function eV(e, t, A) {
  let a = Math.cos(A);
  let i = Math.sin(A);
  return {
    x: e * a + t * i,
    z: -e * i + t * a
  };
}
let eX = [0.824, 0.824, 0.816];
function ez(e, t) {
  return Math.sin(e * 0.7 + t * 1.3) * 0.6 + Math.sin(e * 1.9 + t * 2.7) * 0.3 + Math.sin(e * 3.3 + t * 4.1) * 0.1;
}
function ej(e, t, A) {
  let a = e >> 16 & 255;
  let i = e >> 8 & 255;
  let o = e & 255;
  return Math.round(a + ((t >> 16 & 255) - a) * A) << 16 | Math.round(i + ((t >> 8 & 255) - i) * A) << 8 | Math.round(o + ((t & 255) - o) * A);
}
let eZ = new g.Es();
let e$ = {
  h: 0,
  s: 0,
  l: 0
};
function e0(e, t, A) {
  if (!e || !t) {
    return e ?? t ?? y.HOME_STACK_LIGHTS_TUNING_DEFAULT;
  }
  let a = (e, t) => e + (t - e) * A;
  return {
    ambientColor: ej(e.ambientColor, t.ambientColor, A),
    ambientIntensity: a(e.ambientIntensity, t.ambientIntensity),
    keyColor: ej(e.keyColor, t.keyColor, A),
    keyIntensity: a(e.keyIntensity, t.keyIntensity),
    keyPositionX: a(e.keyPositionX, t.keyPositionX),
    keyPositionY: a(e.keyPositionY, t.keyPositionY),
    keyPositionZ: a(e.keyPositionZ, t.keyPositionZ),
    sunColor: ej(e.sunColor, t.sunColor, A),
    sunIntensity: a(e.sunIntensity, t.sunIntensity),
    sunPositionX: a(e.sunPositionX, t.sunPositionX),
    sunPositionY: a(e.sunPositionY, t.sunPositionY),
    sunPositionZ: a(e.sunPositionZ, t.sunPositionZ),
    spotColor: ej(e.spotColor, t.spotColor, A),
    spotIntensity: a(e.spotIntensity, t.spotIntensity),
    spotAngle: a(e.spotAngle, t.spotAngle),
    spotPositionX: a(e.spotPositionX, t.spotPositionX),
    spotPositionY: a(e.spotPositionY, t.spotPositionY),
    spotPositionZ: a(e.spotPositionZ, t.spotPositionZ),
    shadowFrustumHalf: a(e.shadowFrustumHalf, t.shadowFrustumHalf),
    shadowCameraNear: a(e.shadowCameraNear, t.shadowCameraNear),
    shadowCameraFar: a(e.shadowCameraFar, t.shadowCameraFar),
    shadowBias: a(e.shadowBias, t.shadowBias),
    shadowNormalBias: a(e.shadowNormalBias, t.shadowNormalBias),
    shadowRadius: a(e.shadowRadius, t.shadowRadius),
    shadowMapSize: A >= 0.5 ? t.shadowMapSize : e.shadowMapSize
  };
}
function e1(e, t) {
  if (!e?.shadow || !t) {
    return;
  }
  let A = e.shadow;
  A.bias = t.shadowBias;
  A.normalBias = t.shadowNormalBias;
  A.radius = t.shadowRadius;
  (0, y.applyViewportShadowMapSize)(A, t.shadowMapSize);
  let a = A.camera;
  let i = Math.max(1, t.shadowFrustumHalf);
  a.left = -i;
  a.right = i;
  a.top = i;
  a.bottom = -i;
  a.near = Math.max(0.001, t.shadowCameraNear);
  a.far = Math.max(a.near + 0.01, t.shadowCameraFar);
  a.updateProjectionMatrix();
}
const _x4 = ({
  lookInsideOpenProgressRef: e,
  lookInsideCoverProgressRef: a,
  bookBackgroundColor: r,
  bookPaletteColors: n,
  zineOpen: l,
  pinned: s
}) => {
  let u = (0, o.f)(e => e.invalidate);
  let c = (0, o.f)(e => e.scene);
  let f = (0, A.useRef)({
    x: 0,
    y: 0
  });
  let d = (0, A.useRef)(null);
  let h = (0, A.useRef)(null);
  let I = (0, A.useRef)(null);
  let p = (0, A.useRef)(null);
  let C = (0, A.useRef)(null);
  let m = (0, A.useRef)({
    x: 0,
    y: 0,
    z: 0
  });
  let B = (0, A.useRef)({
    x: 0,
    y: 0,
    z: 0
  });
  let E = (0, A.useRef)(null);
  let v = (0, A.useRef)(0);
  let Q = (0, A.useRef)(undefined);
  let w = (0, A.useRef)(null);
  let S = (0, A.useRef)(null);
  let x = (0, A.useRef)(0);
  let D = (0, A.useRef)(null);
  let M = (0, A.useRef)(null);
  let b = (0, A.useRef)(null);
  let R = (0, A.useRef)(null);
  let F = (0, A.useRef)(null);
  let k = (0, A.useRef)(null);
  let L = (0, A.useRef)(0);
  let U = (0, A.useRef)(0);
  (0, A.useEffect)(() => () => {
    y.homeStackSunLightLiveRef.current = null;
    y.homeStackKeyLightLiveRef.current = null;
  }, []);
  (0, A.useEffect)(() => {
    let e = e => {
      if (e.pointerType !== "touch") {
        f.current.x = e.clientX / Math.max(1, window.innerWidth) * 2 - 1;
        f.current.y = -(e.clientY / Math.max(1, window.innerHeight) * 2 - 1);
      }
    };
    window.addEventListener("pointermove", e);
    return () => window.removeEventListener("pointermove", e);
  }, []);
  (0, A.useLayoutEffect)(() => {
    let e = {
      ...y.HOME_STACK_LIGHTS_TUNING_DEFAULT,
      ...y.homeStackLightsTuningLiveRef.current
    };
    e1(h.current, e);
    if (I.current?.castShadow) {
      e1(I.current, e);
    }
    let t = p.current;
    let A = C.current;
    if (t && A) {
      c.add(A);
      t.target = A;
    }
  }, [c]);
  (0, A.useEffect)(() => (0, y.subscribeHomeStackLightsTuningNotify)(() => {
    u();
  }), [u]);
  (0, i.f)((t, A) => {
    let i;
    let o = s ? 1000000 : Math.min(A, 0.064);
    if (s) {
      f.current.x = s.pointerX;
      f.current.y = s.pointerY;
    }
    let u = {
      ...y.HOME_STACK_LIGHTS_TUNING_DEFAULT,
      ...y.homeStackLightsTuningLiveRef.current
    };
    let c = e?.current ?? 0;
    let N = y.bookOpenTransitionLiveRef.current.active ? y.bookOpenTransitionLiveRef.current.index : -1;
    let P = (N >= 0 ? n?.[N] : undefined) ?? r;
    if (P && P !== Q.current) {
      let e;
      let t;
      let A;
      Q.current = P;
      t = parseInt((e = P.replace("#", "")).slice(0, 2), 16);
      A = parseInt(e.slice(2, 4), 16);
      b.current = Math.round(t * 0.25 + 157.5) << 16 | Math.round(A * 0.25 + 157.5) << 8 | Math.round(parseInt(e.slice(4, 6), 16) * 0.25 + 156);
      let a = parseInt(P.replace("#", ""), 16);
      D.current = a;
      eZ.setHex(a >>> 0, g.nj);
      eZ.getHSL(e$, g.nj);
      eZ.setHSL(e$.h, e$.s * 0.5, e$.l, g.nj);
      w.current = eZ.getHex(g.nj);
      if (S.current == null) {
        S.current = w.current;
      }
      F.current = [(a >> 16 & 255) / 255 * 0.25 + 0.618, (a >> 8 & 255) / 255 * 0.25 + 0.618, (a & 255) / 255 * 0.25 + 0.612];
      if (R.current == null) {
        R.current = b.current;
      }
      if (M.current == null) {
        M.current = D.current;
      }
      if (k.current == null) {
        k.current = [...F.current];
      }
    }
    {
      let e = 1 - Math.exp(o * -3);
      if (b.current != null && R.current != null) {
        R.current = ej(R.current, b.current, e);
      }
      if (D.current != null && M.current != null) {
        M.current = ej(M.current, D.current, e);
      }
      let t = F.current;
      let A = k.current;
      if (t && A) {
        A[0] += (t[0] - A[0]) * e;
        A[1] += (t[1] - A[1]) * e;
        A[2] += (t[2] - A[2]) * e;
      }
    }
    let _ = +!!y.homeStackColorThemeActiveLiveRef.current;
    x.current += (_ - x.current) * (1 - Math.exp(o * -3));
    {
      let e = x.current * 0.25;
      y.activeBookThemeColorLiveRef.current = M.current != null ? ej(15920349, M.current, e) : 15920349;
      let t = k.current;
      y.shadowCatcherGrainTintLiveRef.current = t ? [eX[0] + (t[0] - eX[0]) * e, eX[1] + (t[1] - eX[1]) * e, eX[2] + (t[2] - eX[2]) * e] : [...eX];
    }
    if (w.current != null && S.current != null) {
      S.current = ej(S.current, w.current, 1 - Math.exp(o * -3));
    }
    let T = +!!y.homeStackDarkThemeActiveLiveRef.current;
    L.current += (T - L.current) * (1 - Math.exp(o * -1));
    if (Math.abs(T - L.current) < 0.001) {
      L.current = T;
    }
    let G = L.current;
    let H = G > 0.001 ? e0(u, y.homeStackLightsDarkTuningLiveRef.current, G) : u;
    let O = {
      ...y.HOME_STACK_LIGHTS_LOOK_INSIDE_TUNING,
      ...y.homeStackLightsLookInsideTuningLiveRef.current
    };
    let q = G > 0.001 ? e0(O, y.homeStackLightsDarkLookInsideTuningLiveRef.current, G) : O;
    let Y = Math.min(1, Math.max(0, a?.current ?? 0));
    if (l) {
      v.current += (1 - v.current) * (1 - Math.exp(o * -1.8));
    } else if (Y > 0.001) {
      v.current = Y;
    } else {
      v.current += (0 - v.current) * (1 - Math.exp(o * -1.8));
      if (v.current < 0.001) {
        v.current = 0;
      }
    }
    if (v.current > 0.001) {
      E.current = i = e0(H, q, v.current * v.current * (3 - v.current * 2));
    } else {
      i = H;
      E.current = null;
    }
    y.homeStackLookInsideActiveLiveRef.current = c >= 1;
    let J = y.cloudsTuningLiveRef.current;
    let W = (s ? s.cloudsT : t.clock.elapsedTime) * J.speed;
    let K = +!!J.enabled;
    let V = 1 + K * ez(W, 0) * J.intensityAmount;
    let X = 1 + K * ez(W, 3.7) * J.intensityAmount;
    let z = K * ez(W, 1.1) * J.positionAmount;
    let j = K * ez(W, 2.3) * J.positionAmount;
    let Z = K * ez(W, 5.2) * J.positionAmount;
    let $ = K * ez(W, 6.4) * J.positionAmount;
    let ee = d.current;
    if (ee) {
      let e = R.current != null ? ej(i.ambientColor, R.current, x.current * 0.25) : i.ambientColor;
      ee.color.setHex(e >>> 0);
      ee.intensity = +i.ambientIntensity;
    }
    let et = y.productionViewerActiveLiveRef.current ? Math.max(0, Math.min(1, y.productionSectionEnterProgressLiveRef.current)) : 0;
    U.current += (et - U.current) * (1 - Math.exp(o * -3));
    let eA = U.current * 14;
    let ea = f.current.x * eA;
    let ei = f.current.y * eA;
    let eo = 1 - L.current;
    let er = eo * eK;
    let en = f.current.x * er;
    let el = f.current.y * er;
    let es = eo * 4;
    let eg = 1 + eo * 0.1;
    let eu = h.current;
    y.homeStackKeyLightLiveRef.current = eu;
    if (eu) {
      let e = S.current;
      let t = e != null ? ej(i.keyColor, e, x.current * 0.2) : i.keyColor;
      eu.color.setHex(t >>> 0);
      eu.intensity = Math.max(0, i.keyIntensity * V * 1 * eg);
      let A = eV(i.keyPositionX + z, i.keyPositionZ, 0);
      eu.position.set(A.x + ea + en, i.keyPositionY + j + ei + el, A.z + es);
      eu.position.toArray(y.homeStackLightPosesLiveRef.current.keyAim);
      eJ.copy(eu.position).normalize();
      eW.copy(eY).addScaledVector(eJ, -eY.dot(eJ));
      eu.position.add(eW);
      eu.target.position.copy(eW);
      eu.target.updateMatrixWorld();
    }
    e1(eu, i);
    let ec = I.current;
    y.homeStackSunLightLiveRef.current = ec;
    if (ec) {
      ec.color.setHex(i.sunColor >>> 0);
      ec.intensity = Math.max(0, i.sunIntensity * X * 1 * eg);
      let e = eV(i.sunPositionX + Z, i.sunPositionZ, 0);
      ec.position.set(e.x + ea + en, i.sunPositionY + $ + ei + el, e.z + es);
    }
    if (ec?.castShadow) {
      e1(ec, i);
    }
    {
      let e = y.lightDebugLiveRef.current;
      if (e.enabled && ee && eu && ec && e.samples.length < y.POSE_DEBUG_MAX_SAMPLES) {
        e.samples.push({
          t: t.clock.elapsedTime,
          sunCol: ec.color.getHex(),
          keyCol: eu.color.getHex(),
          ambCol: ee.color.getHex(),
          sunInt: ec.intensity,
          keyInt: eu.intensity,
          ambInt: ee.intensity,
          sunPos: [ec.position.x, ec.position.y, ec.position.z],
          keyPos: [eu.position.x, eu.position.y, eu.position.z],
          lookInsideBlend: v.current,
          darkBlend: L.current,
          colorThemeBlend: x.current
        });
      }
    }
    let ef = p.current;
    let ed = C.current;
    if (ef && ed) {
      let e = Math.PI * 0.7;
      let t = Math.PI * 0.6;
      let A = y.homeStackIsMobileLiveRef.current;
      let a = (A ? 0 : f.current.x) * e;
      let o = (A ? 0 : f.current.y) * t;
      let r = Math.sin(a) * 36;
      let n = Math.sin(o) * 36;
      let l = s ? 1 : 0.06;
      let g = i.spotPositionX + r;
      let u = i.spotPositionY + n;
      m.current.x += (g - m.current.x) * l;
      m.current.y += (u - m.current.y) * l;
      m.current.z += (10 - m.current.z) * l;
      B.current.x += (r * 0.3 - B.current.x) * l;
      B.current.y += (n * 0.3 - B.current.y) * l;
      let c = y.mouseSpotShadowTuningLiveRef.current;
      ef.color.setHex(i.spotColor >>> 0);
      ef.intensity = i.spotIntensity * (A ? 0.9 : 1);
      ef.angle = +i.spotAngle;
      ef.penumbra = c.penumbra;
      ef.position.set(m.current.x, m.current.y, m.current.z);
      ed.position.set(B.current.x, B.current.y, -50);
      ed.updateMatrixWorld();
      ef.castShadow = y.homeStackDarkThemeActiveLiveRef.current;
      let d = ef.shadow;
      d.bias = c.bias;
      d.normalBias = c.normalBias;
      d.radius = c.radius;
      (0, y.applyViewportShadowMapSize)(d, c.mapSize);
      let h = d.camera;
      h.near = Math.max(0.5, c.cameraNear);
      h.far = Math.max(h.near + 0.01, c.cameraFar);
      h.updateProjectionMatrix();
      let I = y.homeStackLightPosesLiveRef.current;
      ef.position.toArray(I.spotPos);
      I.spotGoal[0] = g;
      I.spotGoal[1] = u;
      I.spotGoal[2] = 10;
      ed.position.toArray(I.spotTarget);
      I.spotColor = ef.color.getHex();
      I.spotIntensity = ef.intensity;
      I.spotAngle = ef.angle;
    }
    if (ee && eu && ec) {
      let e = y.homeStackLightPosesLiveRef.current;
      eu.position.toArray(e.keyPos);
      eu.target.position.toArray(e.keyTarget);
      e.keyColor = eu.color.getHex();
      e.keyIntensity = eu.intensity;
      ec.position.toArray(e.sunPos);
      e.sunColor = ec.color.getHex();
      e.sunIntensity = ec.intensity;
      e.ambientColor = ee.color.getHex();
      e.ambientIntensity = ee.intensity;
      e.darkBlend = L.current;
      e.lookInsideBlend = v.current;
      e.valid = true;
    }
  });
  return (0, t.jsxs)(t.Fragment, {
    children: [(0, t.jsx)("ambientLight", {
      ref: d,
      color: y.HOME_STACK_LIGHTS_TUNING_DEFAULT.ambientColor,
      intensity: y.HOME_STACK_LIGHTS_TUNING_DEFAULT.ambientIntensity
    }), (0, t.jsx)("directionalLight", {
      ref: h,
      castShadow: true,
      color: y.HOME_STACK_LIGHTS_TUNING_DEFAULT.keyColor,
      intensity: y.HOME_STACK_LIGHTS_TUNING_DEFAULT.keyIntensity,
      position: [y.HOME_STACK_LIGHTS_TUNING_DEFAULT.keyPositionX, y.HOME_STACK_LIGHTS_TUNING_DEFAULT.keyPositionY, y.HOME_STACK_LIGHTS_TUNING_DEFAULT.keyPositionZ]
    }), (0, t.jsx)("directionalLight", {
      ref: I,
      castShadow: false,
      color: y.HOME_STACK_LIGHTS_TUNING_DEFAULT.sunColor,
      intensity: y.HOME_STACK_LIGHTS_TUNING_DEFAULT.sunIntensity,
      position: [y.HOME_STACK_LIGHTS_TUNING_DEFAULT.sunPositionX, y.HOME_STACK_LIGHTS_TUNING_DEFAULT.sunPositionY, y.HOME_STACK_LIGHTS_TUNING_DEFAULT.sunPositionZ]
    }), (0, t.jsx)("spotLight", {
      ref: p,
      castShadow: false,
      color: 16777215,
      intensity: 30,
      angle: 0.6,
      penumbra: y.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.penumbra,
      decay: 0,
      position: [0, 4, -20],
      "shadow-mapSize": [y.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.mapSize, y.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.mapSize],
      "shadow-bias": y.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.bias,
      "shadow-camera-near": y.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.cameraNear,
      "shadow-camera-far": y.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.cameraFar
    }), (0, t.jsx)("object3D", {
      ref: C
    })]
  });
};

export function m41585$(name) {
  switch (name) {
    case "O":
      return _x;
    case "b":
      return _x2;
    case "$":
      return _x3;
  }
  return undefined;
}

export const m41585 = __ns(m41585$);

export function m76246$(name) {
  switch (name) {
    case "loadBookModel":
      return loadBookModel;
    case "f":
      return _x4;
  }
  return undefined;
}

export const m76246 = __ns(m76246$);
