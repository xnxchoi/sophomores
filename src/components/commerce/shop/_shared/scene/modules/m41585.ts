// @ts-nocheck -- mechanical port of stripe.press modules 41585, 76246 (book materials and shaders),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { Html } from "@react-three/drei";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { use, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import * as hub from "../hub";
import * as sceneFlags from "../scene-flags";
import * as ktx2 from "../lib/ktx2";
import { __ns } from "./ns";
// lazy-exports: done

import { m3055$ } from "./m3055";
import { m70665$, m95516$ } from "./m95516";
import { m76471$, m77368$, m8571$ } from "./m76471";
import { m48180$ } from "./m69444";
import { m19592$ } from "./m19592";
import { m4539$, m48585$ } from "./m48585";
import { m64284$, m99205$ } from "./m64284";
import { m94086$ } from "./m94086";
var s = __ns(m3055$);
var p = __ns(m95516$);
var C = __ns(m70665$);
var m = __ns(m76471$);
var B = __ns(m48180$);
var E = __ns(m19592$);
var v = __ns(m48585$);
var Q = __ns(m77368$);
var w = __ns(m8571$);
var S = __ns(m64284$);
var x = __ns(m99205$);
var D = __ns(m4539$);
let M = {
  derivatives: true
};
(0, p.k)(p.C);
new THREE.Matrix4();
new THREE.Quaternion();
new THREE.Vector3();
new THREE.Vector3();
new THREE.Vector3();
new THREE.Quaternion();
let b = new THREE.Quaternion();
let R = new THREE.Quaternion();
let F = new THREE.Quaternion();
let k = new THREE.Quaternion();
let L = new THREE.Quaternion();
let U = new THREE.Euler();
let N = new THREE.Euler();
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
  if (!(t.pressBindQuat instanceof THREE.Quaternion)) {
    t.pressBindQuat = e.quaternion.clone();
  }
  return t.pressBindQuat;
}
function H(e) {
  return new THREE.Euler().setFromQuaternion(G(e), e.rotation.order);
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
let W = hub.COVER_FLAP_OPEN_MAX_RAD;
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
      let s = new THREE.Vector3();
      let u = new THREE.Vector3();
      let c = new THREE.Vector3();
      let f = new THREE.Vector3();
      let d = new THREE.Vector3();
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
      let A = new THREE.Vector3();
      let o = new THREE.Vector3();
      let l = new THREE.Vector3();
      let s = new THREE.Vector3();
      let u = new THREE.Vector3();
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
    e.morphAttributes.normal.push(new THREE.Float32BufferAttribute(n, 3));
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
hub.BACK_COVER_FLAP_BACK_MAX_RAD;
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
  let t = new DRACOLoader();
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
  if (!hub.bookTexApplyAllowedRef.current) {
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
    hub.bookTexAppliedNonceRef.current += 1;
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
  let o = (0, sceneFlags.f)().covers;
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
        (0, ktx2.w)(t).load(e, A => {
          A.colorSpace = THREE.NoColorSpace;
          A.minFilter = THREE.LinearMipmapLinearFilter;
          A.magFilter = THREE.LinearFilter;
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
  x: new THREE.Vector3(1, 0, 0),
  y: new THREE.Vector3(0, 1, 0),
  z: new THREE.Vector3(0, 0, 1)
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
  config,
  pageCount,
  pageColor,
  tintedLeaves,
  pageImages,
  stackThicknessPct,
  buildStaticPageStack = true,
  staticStackCenterSpread = false,
  wireframe = false,
  position = [0, -1.7, -36],
  rotation = [-0.5, 0.35, 0.15],
  bookRotationX,
  bookRotationY,
  onLoaded,
  deferTextures = false,
  bookTexPriority = 0,
  onCoverApplied,
  onCoverLoaded,
  deferLoadReady = true,
  deferApplyReady = true,
  coverResident = true,
  opacity = 1,
  skipBookRotation = false,
  frontCoverOpenRad = 0,
  frontCoverOpenRadRef,
  frontCoverHoverRadRef,
  backCoverOpenRadRef,
  invertBackCoverOpenDirection = false,
  spineTiltRadRef,
  spineTiltAxis,
  readingSpinYawRadRef,
  readingSpinPitchRadRef,
  coverBoneOpenAxis = "y",
  coverBoneOpenLocalAxis,
  backCoverBoneOpenAxis,
  backCoverBoneOpenLocalAxis,
  backCoverBoneOpenPremultiplyOpen,
  backCoverOpenAngleSign = 1,
  coverBoneOpenPremultiplyOpen = true,
  coverBonePreview = false,
  coverBonePreviewMaxRad = eN,
  coverBonePreviewSpeed = 1.1,
  coverBonePreviewCycle = false,
  coverBonePreviewCycleIntervalSec = 2.2,
  pageStackCoupleToCovers = true,
  drivePages2FromBackCover = true,
  drivePages1RotationFromFrontCoverBone = false,
  drivePages2RotationFromBackCoverBone = false,
  pages2BackCoverEulerYFullRad,
  pages2TiltFullRad,
  pages2TiltLocalAxis = [0, 1, 0],
  pages2CurveFromFrontCover = false,
  pages2TiltBackCoverGain = 1,
  coverDiagnosticsHudVisible = false,
  coverDiagnosticsSnapshotOutRef,
  lookInsideOpenProgressRef,
  onPages2HostForLookInside,
  lookInsidePortalMounted = false,
  shelfPointerDown = false,
  coverFlapStackCoupleRef
}) => {
  let tC = useRef(null);
  let tm = useRef(null);
  let tB = useRef(0);
  let tE = useRef(0);
  let tv = useRef(0);
  let [tQ, ty] = useState(null);
  let [tw, tS] = useState(false);
  let [tx, tD] = useState(220);
  let [tM, tb] = useState(Math.round(hub.COVER_FLAP_OPEN_MAX_RAD * 180 / Math.PI));
  let [tR, tF] = useState("y");
  let [tk, tL] = useState(() => ({
    label: eT[0].label,
    sub: eT[0].sub
  }));
  let tU = useRef(null);
  let tN = useRef(null);
  let tP = useRef(null);
  let [t_, tT] = useState({
    x: 0,
    y: 0
  });
  let tG = useRef(t_);
  tG.current = t_;
  let tH = useRef(null);
  let tO = useCallback(e => {
    let t = tH.current;
    if (t) {
      tT({
        x: t.origX + (e.clientX - t.startX),
        y: t.origY + (e.clientY - t.startY)
      });
    }
  }, []);
  let tq = useCallback(() => {
    tH.current = null;
    window.removeEventListener("pointermove", tO);
    window.removeEventListener("pointerup", tq);
    window.removeEventListener("pointercancel", tq);
  }, [tO]);
  let tY = useCallback(e => {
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
  useEffect(() => {
    if (!tw) {
      tT({
        x: 0,
        y: 0
      });
    }
  }, [tw]);
  useEffect(() => {
    if (!tw) {
      return;
    }
    let e = hub.coverShelfFlapInteractionTuneRef.current;
    tD(Math.round(e.gainMul * 100));
    tb(Math.round(e.maxOpenRad * 180 / Math.PI * 10) / 10);
  }, [tw]);
  let tJ = use(loadBookModel());
  let tW = useMemo(() => {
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
    riggedScene,
    riggedModelNodes
  } = useMemo(() => {
    let e = new Set();
    if (!tW) {
      return {
        riggedScene: null,
        riggedModelNodes: e
      };
    }
    let t = clone(tJ.scene);
    t.traverse(t => e.add(t));
    return {
      riggedScene: t,
      riggedModelNodes: e
    };
  }, [tJ, tW]);
  let tX = useCallback(() => {
    tN.current?.unmount();
    tN.current = null;
    let e = tP.current;
    if (e?.parentNode) {
      e.parentNode.removeChild(e);
    }
    tP.current = null;
  }, []);
  useLayoutEffect(() => {
    if (typeof document !== "undefined") {
      if (!tw || !tW || !riggedScene) {
        tX();
        return;
      }
      if (!tP.current) {
        let e = document.createElement("div");
        e.setAttribute("data-book-dev-cover-stack-panel", "");
        document.body.appendChild(e);
        tP.current = e;
        tN.current = createRoot(e);
      }
      tN.current.render(jsx(w.f, {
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
  }, [t_, tw, tR, tx, tM, tX, tY, tW, riggedScene]);
  useLayoutEffect(() => () => tX(), [tX]);
  let tz = useMemo(() => tW ? null : function (e) {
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
      return mergeGeometries(a) ?? a[0];
    }
  }(tJ.scene), [tJ, tW]);
  let tj = useMemo(() => {
    let e;
    if (riggedScene) {
      e = new Map();
      riggedScene.traverse(t => {
        if (t.isBone) {
          e.set(t.name, t);
        }
      });
      return e;
    } else {
      return new Map();
    }
  }, [riggedScene]);
  let tZ = useRef(new Map());
  let t$ = useRef(null);
  let t0 = useRef([]);
  let t1 = useRef([]);
  let t2 = useRef(new Map());
  let t3 = useRef(new Map());
  let t5 = useRef([]);
  let t8 = useRef([]);
  let t4 = useRef(null);
  let t6 = useRef(null);
  let t9 = useRef(new THREE.Vector3());
  let t7 = useRef(0);
  let Ae = useRef(0);
  let At = useRef(new Map());
  let AA = useRef(new Map());
  let Aa = useRef(new Map());
  let Ai = useRef(new THREE.Vector3());
  let Ao = useRef(new THREE.Vector3());
  let Ar = useRef(new THREE.Quaternion());
  let An = useRef(null);
  let Al = useRef(new THREE.Quaternion());
  let As = useRef(new THREE.Quaternion());
  let Ag = useRef(null);
  let Au = useRef({
    x: 0,
    y: 0,
    z: 0,
    order: "XYZ"
  });
  let Ac = useRef(null);
  let Af = useRef(null);
  let Ad = useRef(0);
  let Ah = useRef(0);
  let AI = useRef(-1);
  let Ap = useRef(null);
  let AC = useRef(0);
  let Am = useRef(0);
  let AB = useRef(-1);
  let AE = useRef(null);
  let Av = useRef([]);
  let AQ = useRef(new THREE.Quaternion());
  let Ay = useRef(new THREE.Quaternion());
  let Aw = useRef(new THREE.Vector3());
  let AS = useRef(new THREE.Quaternion());
  let Ax = useRef(null);
  let AD = useRef(new THREE.Quaternion());
  let AM = useRef(new THREE.Euler());
  let Ab = useRef({
    x: 0,
    y: 0,
    z: 0,
    order: "XYZ"
  });
  let AR = useRef(null);
  let AF = useRef([]);
  let Ak = useRef([]);
  let AL = useRef(null);
  let AU = coverDiagnosticsSnapshotOutRef ?? AL;
  useLayoutEffect(() => {
    if (!tW || !riggedScene) {
      return;
    }
    riggedScene.updateMatrixWorld(true);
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
  }, [tW, riggedScene, tj]);
  useLayoutEffect(() => {
    if (!tW || !riggedScene) {
      return;
    }
    let t = config.material.thickness / 3.374;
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
    riggedScene.traverse(e => {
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
  }, [tW, riggedScene, tj, config.material.thickness]);
  useLayoutEffect(() => {}, [tW, riggedScene]);
  useLayoutEffect(() => {}, [riggedScene]);
  useEffect(() => {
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
  useEffect(() => {
    if (tW ? riggedScene : tz) {
      onLoaded?.();
    }
  }, [tW, riggedScene, tz, onLoaded]);
  let AN = useMemo(() => ({
    diffuseMapBase: (0, v.K)("shared_diffuse_overlay"),
    diffuseMapCustom: (0, v.K)(config.material.diffuseMapCustom),
    bumpMapBase: (0, v.K)(config.material.bumpMapBase),
    bumpMapCustom: (0, v.K)(config.material.bumpMapCustom),
    foilMap: (0, v.K)(config.material.foilMap),
    glossMap: config.material.glossMap ? (0, v.K)(config.material.glossMap) : (0, v.K)("shared_diffuse_none"),
    glitterMap: (0, v.K)("shared_glitter")
  }), [config.material.diffuseMapCustom, config.material.bumpMapBase, config.material.bumpMapCustom, config.material.foilMap, config.material.glossMap]);
  let AP = (0, v.K)("shared_diffuse_none");
  let A_ = useMemo(() => deferTextures ? {
    ...AN,
    diffuseMapCustom: AP,
    bumpMapCustom: AP,
    foilMap: AP
  } : AN, [deferTextures, AN, AP]);
  let {
    gl
  } = useThree();
  let AG = useCallback(e => {
    e.setTranscoderPath("/basis/");
    (0, ktx2.w)(gl);
  }, [gl]);
  let AH = useMemo(() => Object.keys(A_), [A_]);
  let AO = useMemo(() => Object.values(A_), [A_]);
  let Aq = useLoader(ktx2.R, AO, AG);
  let AY = useMemo(() => {
    let e = {};
    AH.forEach((t, A) => {
      e[t] = Aq[A];
    });
    return e;
  }, [AH, Aq]);
  useLayoutEffect(() => {
    let e = Math.min(16, Math.max(1, gl.capabilities.getMaxAnisotropy()));
    let t = Math.min(4, e);
    Object.values(AY).forEach(t => {
      if (t) {
        t.colorSpace = THREE.NoColorSpace;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.magFilter = THREE.LinearFilter;
        t.anisotropy = e;
      }
    });
    for (let A of ["bumpMapBase", "bumpMapCustom", "foilMap", "glossMap", "glitterMap"]) {
      let e = AY[A];
      if (e) {
        e.anisotropy = t;
      }
    }
    ek(gl, Object.values(AY));
  }, [AY, gl]);
  let AJ = useMemo(() => {
    let e = new THREE.DataTexture(new Uint8Array([248, 244, 234, 255]), 1, 1, THREE.RGBAFormat);
    e.needsUpdate = true;
    return e;
  }, []);
  let AW = useLoader(ktx2.R, (0, v.K)("shared_bump_paper"), AG);
  useEffect(() => {
    if (AW) {
      AW.colorSpace = THREE.NoColorSpace;
      AW.wrapS = THREE.RepeatWrapping;
      AW.wrapT = THREE.RepeatWrapping;
      AW.needsUpdate = true;
      ek(gl, [AW]);
    }
  }, [AW, gl]);
  let AK = config.material.diffuseMapCustom === "shared_diffuse_none";
  let AV = useMemo(() => {
    let t;
    let A = config.material;
    return new THREE.ShaderMaterial({
      vertexShader: p.C,
      fragmentShader: C.f,
      uniforms: {
        specular: {
          value: new THREE.Color(16777215)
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
          value: new THREE.Vector3().fromArray(A.diffuseBaseColor)
        },
        uDiffuseReady: {
          value: deferTextures || AK ? 0 : 1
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
          value: opacity
        },
        uBookBlinnSpecSpread: {
          value: hub.BOOK_BLINN_SPECULAR_SOFTEN_SPREAD
        },
        uHologramIntensity: {
          value: 0
        },
        uHologramTime: {
          value: 0
        },
        uHologramMouse: {
          value: new THREE.Vector2(0, 0)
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
          value: new THREE.Vector3(0.004, 0.015, 0.087)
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
          value: new THREE.Vector2(0.78, 0.72)
        },
        uRadioTint: {
          value: new THREE.Vector3(0.02, 0.06, 0.09)
        },
        ...THREE.UniformsLib.lights
      },
      lights: true,
      defines: {
        USE_UV: ""
      },
      extensions: M,
      onBeforeCompile: e => {
        let t = THREE.ShaderChunk.lights_phong_pars_fragment;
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
  useEffect(() => {
    AV.uniforms.uSpineUvScale.value = el(config.material);
  }, [AV, config.material.thickness, config.material.spineArtThickness]);
  useLayoutEffect(() => {
    if (!riggedScene || !tW) {
      return;
    }
    let e = AV.uniforms;
    let t = [];
    riggedScene.traverse(A => {
      if (A.name.toLowerCase().includes("crash")) {
        if (A.isMesh) {
          t.push(A);
          A.castShadow = true;
          A.receiveShadow = true;
          A.material = new THREE.ShaderMaterial({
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
              ...THREE.UniformsLib.lights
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
  }, [tW, riggedScene, AV]);
  useEffect(() => {
    let t = config.material;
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
  }, [AV, config.material, AY]);
  let AX = useRef(false);
  let Az = useRef(false);
  let Aj = useRef({});
  let AZ = useRef(deferApplyReady);
  AZ.current = deferApplyReady;
  let A$ = useRef([]);
  let A0 = useRef(onCoverApplied);
  A0.current = onCoverApplied;
  let A1 = useRef(onCoverLoaded);
  A1.current = onCoverLoaded;
  let A2 = useRef(false);
  let A3 = useCallback(() => {
    if (!A2.current) {
      A2.current = true;
      A1.current?.();
    }
  }, []);
  let A5 = useCallback(() => {
    if (!deferTextures || !AZ.current) {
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
  }, [deferTextures, AK, AV]);
  useEffect(() => {
    if (!deferTextures) {
      A3();
      A0.current?.();
    }
  }, [deferTextures, A3]);
  useEffect(() => {
    if (!deferTextures || !coverResident || AX.current || !deferLoadReady) {
      return;
    }
    AX.current = true;
    let e = [AN.diffuseMapCustom, AN.bumpMapCustom, AN.foilMap];
    A$.current = e;
    e.forEach(eS);
    let t = Math.min(4, Math.max(1, gl.capabilities.getMaxAnisotropy()));
    eU(AN.diffuseMapCustom, gl, e => {
      Aj.current.diffuse = e;
      A3();
      A5();
    }, bookTexPriority);
    eU(AN.bumpMapCustom, gl, e => {
      Aj.current.bump = e;
      A5();
    }, bookTexPriority, t);
    eU(AN.foilMap, gl, e => {
      Aj.current.foil = e;
      A5();
    }, bookTexPriority, t);
  }, [deferTextures, deferLoadReady, coverResident, AN, gl, A5, A3]);
  useEffect(() => {
    if (deferApplyReady) {
      A5();
    }
  }, [deferApplyReady, A5]);
  useEffect(() => {
    if (!deferTextures || coverResident) {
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
  }, [deferTextures, coverResident, AV, AY]);
  let A8 = useRef(false);
  useFrame(() => {
    let t = globalThis.__bookMaterialOverrideLiveRef?.current?.get(config.id);
    let A = AV.uniforms;
    if (!t) {
      if (!A8.current) {
        return;
      }
      A8.current = false;
      let t = config.material;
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
  let A4 = useRef(new Set());
  useFrame(() => {
    let t = globalThis.__bookTextureOverrideLiveRef?.current?.get(config.id);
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
          i.anisotropy = Math.min(4, Math.max(1, gl.capabilities.getMaxAnisotropy()));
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
          a.uDiffuseReady.value = AK || deferTextures && !Az.current ? 0 : 1;
        }
      }
    }
  });
  useEffect(() => {
    AV.uniforms.uOpacity.value = opacity;
    AV.transparent = opacity < 0.999;
    AV.depthWrite = opacity >= 0.999;
  }, [AV, opacity]);
  useLayoutEffect(() => {
    if (!riggedScene) {
      return () => {};
    }
    riggedScene.updateMatrixWorld(true);
    let t = [];
    let A = [];
    let a = new Map();
    let i = [];
    riggedModelNodes.forEach(e => {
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
          value: new THREE.Color(1, 0.92, 0.8)
        };
        A.uniforms.shininess = {
          value: 30
        };
        A.uniforms.reflectiveness = {
          value: 0
        };
        A.uniforms.specular = {
          value: new THREE.Color(0.02, 0.02, 0.02)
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
      mesh,
      slotIndex,
      origMap
    } of i) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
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
        value: new THREE.Color(1, 0.92, 0.8)
      };
      A.uniforms.shininess = {
        value: 30
      };
      A.uniforms.reflectiveness = {
        value: 0
      };
      A.uniforms.specular = {
        value: new THREE.Color(0.02, 0.02, 0.02)
      };
      A.uniforms.uPageDiffuseMap = {
        value: origMap ? function (e) {
          if (typeof document === "undefined") {
            return e;
          }
          if (!ed) {
            let e = new THREE.TextureLoader().load("/assets/three/book/shared/blank.png");
            e.flipY = false;
            e.colorSpace = THREE.SRGBColorSpace;
            e.wrapS = THREE.RepeatWrapping;
            e.wrapT = THREE.RepeatWrapping;
            e.minFilter = THREE.LinearMipmapLinearFilter;
            e.magFilter = THREE.LinearFilter;
            e.anisotropy = 8;
            ed = e;
          }
          return ed;
        }(origMap) : AJ
      };
      A.needsUpdate = true;
      let i = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      i[slotIndex] = A;
      mesh.material = i.length === 1 ? i[0] : i;
    }
    t8.current = [];
    An.current;
    An.current = null;
    Ag.current = null;
    Ac.current = null;
    Af.current = null;
    AI.current = -1;
    let o = ef(riggedScene, eA.toLowerCase());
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
      let e = `${riggedScene.uuid}:${o.uuid}`;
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
        if (!riggedModelNodes.has(e) || !e.isMesh) {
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
    let r = riggedScene.getObjectByName("book") ?? null;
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
    let n = ef(riggedScene, ea.toLowerCase());
    if (n) {
      Ax.current = n;
      ty(n);
      n.visible = true;
      n.traverse(e => {
        if (riggedModelNodes.has(e)) {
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
      n.userData.pressTintedLeaves = tintedLeaves;
      let e = `${riggedScene.uuid}:${n.uuid}`;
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
        if (!riggedModelNodes.has(e) || !e.isMesh) {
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
            value: new THREE.Vector2(0, 0)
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
            value: new THREE.Vector3(0.004, 0.015, 0.087)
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
    config.id;
    riggedModelNodes.forEach(e => {
      if (e.isMesh) {
        e.castShadow = true;
        e.receiveShadow = true;
      }
    });
  }, [riggedScene, riggedModelNodes, AV, config.id, tintedLeaves]);
  useEffect(() => {
    if (riggedScene) {
      riggedScene.traverse(e => {
        if (e.isMesh) {
          for (let t of Array.isArray(e.material) ? e.material : [e.material]) {
            if (t) {
              t.wireframe = wireframe;
            }
          }
        }
      });
    }
  }, [riggedScene, wireframe, AV]);
  useEffect(() => {
    if (lookInsideOpenProgressRef && onPages2HostForLookInside) {
      onPages2HostForLookInside(Ax.current ?? null);
      return () => {
        onPages2HostForLookInside(null);
      };
    }
  }, [riggedScene, lookInsideOpenProgressRef, onPages2HostForLookInside]);
  useFrame(t => {
    if (!tW) {
      return;
    }
    let A = config.material.thickness / 3.374;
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
      let e = readingSpinYawRadRef?.current ?? 0;
      let t = readingSpinPitchRadRef?.current ?? 0;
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
    let g = frontCoverOpenRadRef?.current ?? frontCoverOpenRad;
    if (coverBonePreview) {
      g = (Math.sin(s * coverBonePreviewSpeed) * 0.5 + 0.5) * coverBonePreviewMaxRad;
    }
    let u = Math.abs(backCoverOpenRadRef?.current ?? 0);
    if (!coverBonePreview && Math.abs(g) < 0.002) {
      g = 0;
    }
    if (u < 0.002) {
      u = 0;
    }
    let c = Math.min(1, Math.max(0, Math.abs(g) / Math.max(W, 1e-8)));
    let f = lookInsideOpenProgressRef?.current;
    let d = 0;
    if (f !== undefined && (d = Math.min(1, Math.max(0, f))) > 0.000001) {
      c = Math.max(c, d);
    }
    hub.coverFlapOpenLiveRef.current = c;
    tE.current = c;
    {
      let t = config.material.thickness / 3.374;
      let A = Math.max(Math.min(1, u / Math.max(W, 1e-8)), d);
      let a = (e, t, A) => {
        let a = Math.min(1, Math.max(0, (A - e) / (t - e)));
        return a * a * (3 - a * 2);
      };
      let i = hub.lookInsideSideDroopLiveRef.current;
      let o = (e, t) => 1 - (hub.coverOpenHingeInsetLiveRef.current ?? 0.2) * a(0.5, 1, e) * d * a(0.65, 0.85, t);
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
    let p = hub.pageStackSpringTuneRef.current.maxRotMul ?? 1;
    let C = hub.pageStackSpringTuneRef.current.maxRotMulClosed ?? p;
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
    let v = hub.pageStackSpringTuneRef.current.curveMul;
    let Q = hub.pageStackSpringTuneRef.current.curlCap ?? 0.7;
    let w = hub.pageStackSpringTuneRef.current.curlSatMul ?? 1;
    let M = hub.LOOK_INSIDE_FRONT_COVER_OPEN_RAD * eP * 0.95 * w;
    let G = d > 0.000001 ? 1.3 : 1;
    let H = Math.min(1, Math.abs((Af.current ?? 0) - Au.current.y) / Math.max(M, 1e-8) * G);
    H *= Q * v;
    let J = Math.min(1, Math.abs((Ap.current ?? 0) - Ab.current.y) / Math.max(M, 1e-8) * G);
    J *= Q * v;
    let $ = shelfPointerDown === true || coverFlapStackCoupleRef?.current === true || f !== undefined && Math.min(1, Math.max(0, f)) > 0.000001 || u > 1e-8;
    let ee = coverBonePreview && coverBonePreviewCycle;
    let et = !ee && coverBoneOpenLocalAxis !== undefined && coverBoneOpenLocalAxis[0] * coverBoneOpenLocalAxis[0] + coverBoneOpenLocalAxis[1] * coverBoneOpenLocalAxis[1] + coverBoneOpenLocalAxis[2] * coverBoneOpenLocalAxis[2] > 1e-10;
    let eA = coverBoneOpenAxis;
    let ea = coverBoneOpenPremultiplyOpen;
    if (ee) {
      let e = Math.floor(t.clock.elapsedTime / coverBonePreviewCycleIntervalSec) % eT.length;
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
      Ai.current.set(coverBoneOpenLocalAxis[0], coverBoneOpenLocalAxis[1], coverBoneOpenLocalAxis[2]).normalize();
    } else {
      Ai.current.copy(e_[eA]);
    }
    let eo = g + (frontCoverHoverRadRef?.current ?? 0);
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
    let eu = backCoverBoneOpenLocalAxis !== undefined && backCoverBoneOpenLocalAxis[0] * backCoverBoneOpenLocalAxis[0] + backCoverBoneOpenLocalAxis[1] * backCoverBoneOpenLocalAxis[1] + backCoverBoneOpenLocalAxis[2] * backCoverBoneOpenLocalAxis[2] > 1e-10 || backCoverBoneOpenAxis !== undefined;
    if (o) {
      let e;
      let t;
      let A;
      let a = Ao.current;
      if (backCoverBoneOpenLocalAxis !== undefined && backCoverBoneOpenLocalAxis[0] * backCoverBoneOpenLocalAxis[0] + backCoverBoneOpenLocalAxis[1] * backCoverBoneOpenLocalAxis[1] + backCoverBoneOpenLocalAxis[2] * backCoverBoneOpenLocalAxis[2] > 1e-10) {
        a.set(backCoverBoneOpenLocalAxis[0], backCoverBoneOpenLocalAxis[1], backCoverBoneOpenLocalAxis[2]).normalize();
      } else if (backCoverBoneOpenAxis !== undefined) {
        a.copy(e_[backCoverBoneOpenAxis]);
      } else if (et && coverBoneOpenLocalAxis) {
        a.set(coverBoneOpenLocalAxis[0], coverBoneOpenLocalAxis[1], coverBoneOpenLocalAxis[2]).normalize();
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
        let t = backCoverBoneOpenPremultiplyOpen ?? ea;
        let A = -(invertBackCoverOpenDirection ? -u : u) * backCoverOpenAngleSign;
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
        let A = spineTiltRadRef?.current ?? 0;
        if (Math.abs(A) < 0.002) {
          A = 0;
        }
        if (A === 0) {
          e.quaternion.copy(t);
        } else {
          t9.current.copy(e_[spineTiltAxis ?? eA]);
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
    let ed = !drivePages1RotationFromFrontCoverBone;
    let eh = !drivePages2RotationFromBackCoverBone;
    {
      let e = hub.pageStackShaderTuningLiveRef.current.pageDarken;
      let t = hub.lookInsidePhysicsShaderTuningLiveRef.current;
      let A = hub.physicsPageBounceLiveRef.current;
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
    if (drivePages1RotationFromFrontCoverBone && n && l) {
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
          hub.COVER_FLAP_OPEN_MAX_RAD;
          z.length;
          eG(Math.abs(g));
          let e = eP * 0.95 * g * 1 * m;
          let a = hub.pageStackSpringTuneRef.current;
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
          mesh,
          curveIndex
        } = ep[e];
        let a = mesh.morphTargetInfluences;
        if (a && curveIndex < a.length) {
          a[curveIndex] = Math.min(0.9, H);
        }
      }
    }
    if (drivePages2RotationFromBackCoverBone && o && r) {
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
          let e = hub.pageStackSpringTuneRef.current;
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
    if (drivePages2FromBackCover) {
      let e = pages2CurveFromFrontCover ? c * Q : J;
      let t = $ ? e : 0;
      let A = AF.current;
      for (let e = 0; e < A.length; e += 1) {
        let {
          mesh,
          curveIndex
        } = A[e];
        let o = mesh.morphTargetInfluences;
        if (o && curveIndex < o.length) {
          o[curveIndex] = Math.min(0.9, t);
        }
      }
    }
    if (coverDiagnosticsHudVisible) {
      let e = !drivePages1RotationFromFrontCoverBone;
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
      let r = !drivePages2RotationFromBackCoverBone;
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
        invertBack: invertBackCoverOpenDirection,
        drivePages2: drivePages2FromBackCover,
        pages2TiltAxis: pages2TiltLocalAxis,
        pages2TiltFullRadDeg: (pages2TiltFullRad ?? en) * 180 / Math.PI,
        pages2TiltGain: pages2TiltBackCoverGain,
        pageStackFanMode: "off",
        pageStackCoupleToCovers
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
      if (t.activeBookIndex === bookTexPriority) {
        A.uCoverWipe.value = t.wipe;
        A.uCoverWipeTime.value = t.time;
        AV.transparent = t.wipe > 0.001 && t.wipe < 0.999;
        A.uCoverWipeThickFrom.value = t.baseThickness || config.material.thickness;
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
  let A6 = useMemo(() => skipBookRotation ? new THREE.Euler(0, 0, 0, "XYZ") : new THREE.Euler(bookRotationX, bookRotationY, 0, "XYZ"), [skipBookRotation, bookRotationX, bookRotationY]);
  if (tW && riggedScene) {
    let A = !!lookInsideOpenProgressRef && !!onPages2HostForLookInside;
    let a = (0, E.E)(pageCount);
    let i = staticStackCenterSpread ? (0, E.D)(pageCount, pageImages) : undefined;
    let o = i?.front;
    let r = i?.back;
    return jsxs("group", {
      ref: tC,
      position,
      rotation: new THREE.Euler(rotation[0], rotation[1], rotation[2]),
      children: [jsx("group", {
        ref: tm,
        rotation: A6,
        scale: [0.85, 0.85, 0.85],
        children: jsx("primitive", {
          object: riggedScene
        })
      }), tQ && buildStaticPageStack && (!A || !lookInsidePortalMounted) ? jsx(m.f, {
        host: tQ,
        leafCount: a,
        bookThicknessRatio: config.material.thickness / 3.374,
        stackThicknessPct,
        coverFlapOpenRef: tE,
        backCoverFlapOpenRef: tv,
        centerFrontUrl: o,
        centerBackUrl: r,
        wireframe,
        pageColor,
        edgeArtMap: AV.uniforms.diffuseMapCustom,
        tintedLeaves
      }) : null, coverBonePreview && coverBonePreviewCycle ? jsx(Html, {
        fullscreen: true,
        prepend: true,
        pointerEvents: "none",
        children: jsxs("div", {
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
          children: [jsx("div", {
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
          }), jsx("div", {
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
          }), jsx("style", {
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
    return jsx("group", {
      ref: tC,
      position,
      rotation: new THREE.Euler(rotation[0], rotation[1], rotation[2]),
      children: jsx("mesh", {
        geometry: tz,
        material: AV,
        rotation: A6,
        scale: [config.material.thickness / 3.374 * 0.85, 0.85, 0.85]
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
let eY = new THREE.Vector3(0, eq.V, hub.BOOK_STACK_SHADOW_CATCHER_PLANE_Z);
let eJ = new THREE.Vector3();
let eW = new THREE.Vector3();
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
let eZ = new THREE.Color();
let e$ = {
  h: 0,
  s: 0,
  l: 0
};
function e0(e, t, A) {
  if (!e || !t) {
    return e ?? t ?? hub.HOME_STACK_LIGHTS_TUNING_DEFAULT;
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
  (0, hub.applyViewportShadowMapSize)(A, t.shadowMapSize);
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
  lookInsideOpenProgressRef,
  lookInsideCoverProgressRef,
  bookBackgroundColor,
  bookPaletteColors,
  zineOpen,
  pinned
}) => {
  let u = useThree(e => e.invalidate);
  let c = useThree(e => e.scene);
  let f = useRef({
    x: 0,
    y: 0
  });
  let d = useRef(null);
  let h = useRef(null);
  let I = useRef(null);
  let p = useRef(null);
  let C = useRef(null);
  let m = useRef({
    x: 0,
    y: 0,
    z: 0
  });
  let B = useRef({
    x: 0,
    y: 0,
    z: 0
  });
  let E = useRef(null);
  let v = useRef(0);
  let Q = useRef(undefined);
  let w = useRef(null);
  let S = useRef(null);
  let x = useRef(0);
  let D = useRef(null);
  let M = useRef(null);
  let b = useRef(null);
  let R = useRef(null);
  let F = useRef(null);
  let k = useRef(null);
  let L = useRef(0);
  let U = useRef(0);
  useEffect(() => () => {
    hub.homeStackSunLightLiveRef.current = null;
    hub.homeStackKeyLightLiveRef.current = null;
  }, []);
  useEffect(() => {
    let e = e => {
      if (e.pointerType !== "touch") {
        f.current.x = e.clientX / Math.max(1, window.innerWidth) * 2 - 1;
        f.current.y = -(e.clientY / Math.max(1, window.innerHeight) * 2 - 1);
      }
    };
    window.addEventListener("pointermove", e);
    return () => window.removeEventListener("pointermove", e);
  }, []);
  useLayoutEffect(() => {
    let e = {
      ...hub.HOME_STACK_LIGHTS_TUNING_DEFAULT,
      ...hub.homeStackLightsTuningLiveRef.current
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
  useEffect(() => (0, hub.subscribeHomeStackLightsTuningNotify)(() => {
    u();
  }), [u]);
  useFrame((t, A) => {
    let i;
    let o = pinned ? 1000000 : Math.min(A, 0.064);
    if (pinned) {
      f.current.x = pinned.pointerX;
      f.current.y = pinned.pointerY;
    }
    let u = {
      ...hub.HOME_STACK_LIGHTS_TUNING_DEFAULT,
      ...hub.homeStackLightsTuningLiveRef.current
    };
    let c = lookInsideOpenProgressRef?.current ?? 0;
    let N = hub.bookOpenTransitionLiveRef.current.active ? hub.bookOpenTransitionLiveRef.current.index : -1;
    let P = (N >= 0 ? bookPaletteColors?.[N] : undefined) ?? bookBackgroundColor;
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
      eZ.setHex(a >>> 0, THREE.SRGBColorSpace);
      eZ.getHSL(e$, THREE.SRGBColorSpace);
      eZ.setHSL(e$.h, e$.s * 0.5, e$.l, THREE.SRGBColorSpace);
      w.current = eZ.getHex(THREE.SRGBColorSpace);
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
    let _ = +!!hub.homeStackColorThemeActiveLiveRef.current;
    x.current += (_ - x.current) * (1 - Math.exp(o * -3));
    {
      let e = x.current * 0.25;
      hub.activeBookThemeColorLiveRef.current = M.current != null ? ej(15920349, M.current, e) : 15920349;
      let t = k.current;
      hub.shadowCatcherGrainTintLiveRef.current = t ? [eX[0] + (t[0] - eX[0]) * e, eX[1] + (t[1] - eX[1]) * e, eX[2] + (t[2] - eX[2]) * e] : [...eX];
    }
    if (w.current != null && S.current != null) {
      S.current = ej(S.current, w.current, 1 - Math.exp(o * -3));
    }
    let T = +!!hub.homeStackDarkThemeActiveLiveRef.current;
    L.current += (T - L.current) * (1 - Math.exp(o * -1));
    if (Math.abs(T - L.current) < 0.001) {
      L.current = T;
    }
    let G = L.current;
    let H = G > 0.001 ? e0(u, hub.homeStackLightsDarkTuningLiveRef.current, G) : u;
    let O = {
      ...hub.HOME_STACK_LIGHTS_LOOK_INSIDE_TUNING,
      ...hub.homeStackLightsLookInsideTuningLiveRef.current
    };
    let q = G > 0.001 ? e0(O, hub.homeStackLightsDarkLookInsideTuningLiveRef.current, G) : O;
    let Y = Math.min(1, Math.max(0, lookInsideCoverProgressRef?.current ?? 0));
    if (zineOpen) {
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
    hub.homeStackLookInsideActiveLiveRef.current = c >= 1;
    let J = hub.cloudsTuningLiveRef.current;
    let W = (pinned ? pinned.cloudsT : t.clock.elapsedTime) * J.speed;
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
    let et = hub.productionViewerActiveLiveRef.current ? Math.max(0, Math.min(1, hub.productionSectionEnterProgressLiveRef.current)) : 0;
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
    hub.homeStackKeyLightLiveRef.current = eu;
    if (eu) {
      let e = S.current;
      let t = e != null ? ej(i.keyColor, e, x.current * 0.2) : i.keyColor;
      eu.color.setHex(t >>> 0);
      eu.intensity = Math.max(0, i.keyIntensity * V * 1 * eg);
      let A = eV(i.keyPositionX + z, i.keyPositionZ, 0);
      eu.position.set(A.x + ea + en, i.keyPositionY + j + ei + el, A.z + es);
      eu.position.toArray(hub.homeStackLightPosesLiveRef.current.keyAim);
      eJ.copy(eu.position).normalize();
      eW.copy(eY).addScaledVector(eJ, -eY.dot(eJ));
      eu.position.add(eW);
      eu.target.position.copy(eW);
      eu.target.updateMatrixWorld();
    }
    e1(eu, i);
    let ec = I.current;
    hub.homeStackSunLightLiveRef.current = ec;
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
      let e = hub.lightDebugLiveRef.current;
      if (e.enabled && ee && eu && ec && e.samples.length < hub.POSE_DEBUG_MAX_SAMPLES) {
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
      let A = hub.homeStackIsMobileLiveRef.current;
      let a = (A ? 0 : f.current.x) * e;
      let o = (A ? 0 : f.current.y) * t;
      let r = Math.sin(a) * 36;
      let n = Math.sin(o) * 36;
      let l = pinned ? 1 : 0.06;
      let g = i.spotPositionX + r;
      let u = i.spotPositionY + n;
      m.current.x += (g - m.current.x) * l;
      m.current.y += (u - m.current.y) * l;
      m.current.z += (10 - m.current.z) * l;
      B.current.x += (r * 0.3 - B.current.x) * l;
      B.current.y += (n * 0.3 - B.current.y) * l;
      let c = hub.mouseSpotShadowTuningLiveRef.current;
      ef.color.setHex(i.spotColor >>> 0);
      ef.intensity = i.spotIntensity * (A ? 0.9 : 1);
      ef.angle = +i.spotAngle;
      ef.penumbra = c.penumbra;
      ef.position.set(m.current.x, m.current.y, m.current.z);
      ed.position.set(B.current.x, B.current.y, -50);
      ed.updateMatrixWorld();
      ef.castShadow = hub.homeStackDarkThemeActiveLiveRef.current;
      let d = ef.shadow;
      d.bias = c.bias;
      d.normalBias = c.normalBias;
      d.radius = c.radius;
      (0, hub.applyViewportShadowMapSize)(d, c.mapSize);
      let h = d.camera;
      h.near = Math.max(0.5, c.cameraNear);
      h.far = Math.max(h.near + 0.01, c.cameraFar);
      h.updateProjectionMatrix();
      let I = hub.homeStackLightPosesLiveRef.current;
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
      let e = hub.homeStackLightPosesLiveRef.current;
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
  return jsxs(Fragment, {
    children: [jsx("ambientLight", {
      ref: d,
      color: hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.ambientColor,
      intensity: hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.ambientIntensity
    }), jsx("directionalLight", {
      ref: h,
      castShadow: true,
      color: hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.keyColor,
      intensity: hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.keyIntensity,
      position: [hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.keyPositionX, hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.keyPositionY, hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.keyPositionZ]
    }), jsx("directionalLight", {
      ref: I,
      castShadow: false,
      color: hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.sunColor,
      intensity: hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.sunIntensity,
      position: [hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.sunPositionX, hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.sunPositionY, hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.sunPositionZ]
    }), jsx("spotLight", {
      ref: p,
      castShadow: false,
      color: 16777215,
      intensity: 30,
      angle: 0.6,
      penumbra: hub.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.penumbra,
      decay: 0,
      position: [0, 4, -20],
      "shadow-mapSize": [hub.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.mapSize, hub.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.mapSize],
      "shadow-bias": hub.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.bias,
      "shadow-camera-near": hub.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.cameraNear,
      "shadow-camera-far": hub.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.cameraFar
    }), jsx("object3D", {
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
