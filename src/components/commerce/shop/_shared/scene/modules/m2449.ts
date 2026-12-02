// @ts-nocheck -- mechanical port of stripe.press module 2449 (spine-row seat helpers),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { useFrame } from "@react-three/fiber";
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import * as THREE from "three";
import * as zineAssets from "../stand-ins/zine-assets";
import * as sceneMath from "../scene-math";
import * as catalogue from "../catalogue";
import * as soundBridge from "../sound-bridge";
import * as hub from "../hub";
import * as debugScroll from "../stand-ins/debug-scroll";
import { __ns } from "./ns";
// lazy-exports: done

import { m41585$ } from "./m41585";
import { m3055$ } from "./m3055";
import { m1364$ } from "./m1364";
import { m50883$, m76765$ } from "./m50883";
import { m70841$, m76805$ } from "./m70841";
import { m45610$ } from "./m73726";
import { m62178$ } from "./m62178";
import { m60444$ } from "./m60444";
import { m94086$ } from "./m94086";
import { m82747$ } from "./m82747";
import { m98203$ } from "./m98203";
import { m76489$ } from "./m76489";
import { m19592$ } from "./m19592";
import { m64691$ } from "./m64691";
import { m72646$ } from "./m72646";
import { m68529$ } from "./m68529";
import { m1895$ } from "./m32770";
import { m43612$ } from "./m43612";
import { m72889$ } from "./m72889";
import { m97967$ } from "./m97967";
import { m17736$ } from "./m91519";
import { m88739$ } from "./m88739";
let t;
var l = __ns(m41585$);
var o = __ns(m3055$);
var s = __ns(m1364$);
var u = __ns(m76765$);
var c = __ns(m70841$);
var d = __ns(m45610$);
var p = __ns(m62178$);
var f = __ns(m60444$);
var m = __ns(m76805$);
var g = __ns(m94086$);
var x = __ns(m82747$);
var y = __ns(m98203$);
var b = __ns(m76489$);
var M = __ns(m19592$);
var S = __ns(m64691$);
var E = __ns(m72646$);
var C = __ns(m68529$);
var P = __ns(m1895$);
var L = __ns(m50883$);
var I = __ns(m43612$);
var _ = __ns(m72889$);
var j = __ns(m97967$);
var T = __ns(m17736$);
var A = __ns(m88739$);
let O = Math.PI * 11 / 180;
let D = j.T;
let B = (e, t, r) => {
  let n = Math.max(0, Math.min(1, (r - e) / (t - e)));
  return n * n * (3 - n * 2);
};
function z(e, t) {
  let r = t - e;
  while (r > Math.PI) {
    r -= Math.PI * 2;
  }
  while (r < -Math.PI) {
    r += Math.PI * 2;
  }
  return r;
}
function N(e, t, r, n, a) {
  let i = t + (-a * (e - r) - t * 3.4) * n;
  return [e + i * n, i];
}
let H = ({
  pages,
  geometry,
  stock,
  threadColor,
  meshRef
}) => {
  let [o, s] = (0, _.f)([pages[0], pages[pages.length - 1]]);
  let u = useMemo(() => (0, A.m)({
    front: o,
    back: s
  }, stock, threadColor), [o, s, stock, threadColor]);
  useEffect(() => () => {
    u.dispose();
  }, [u]);
  return jsx("mesh", {
    ref: meshRef,
    geometry,
    material: u.materials,
    castShadow: true,
    receiveShadow: true
  });
};
let X = ({
  onReady
}) => {
  useEffect(() => {
    onReady();
  }, [onReady]);
  return null;
};
let W = ({
  bookIds,
  index,
  scrollProgressRef,
  bookRotRef,
  stackMode,
  onCoversReady
}) => {
  let u = useMemo(() => bookIds.map(e => (0, T.r)((0, T.t)(e))), [bookIds]);
  let c = useMemo(() => (0, A.k)(), []);
  useEffect(() => () => {
    u.forEach(e => e.dispose());
  }, [u]);
  useEffect(() => () => {
    c.forEach(e => e.dispose());
  }, [c]);
  let d = useRef([]);
  let p = useRef(0);
  let h = useRef([]);
  let f = useRef(null);
  let m = (0, catalogue.D)(index);
  useFrame((t, r) => {
    var n;
    let a = Math.min(r || 0.016, 0.1);
    let s = stackMode === "browse" ? (n = scrollProgressRef.current - m) < 0 ? B(-0.6, -0.1, n) : 1 - B(0.08, 0.45, n) : 0;
    let u = p.current;
    let c = u + (s - u) * (1 - Math.exp(a * -6));
    if (Math.abs(s - c) < 0.0001) {
      c = s;
    }
    p.current = c;
    if (c !== u) {
      (0, b.J)();
    }
    let g = bookRotRef.current;
    let x = f.current;
    let v = x && a > 0.00001 ? z(x.x, g.x) / a : 0;
    let y = x && a > 0.00001 ? z(x.y, g.y) / a : 0;
    f.current = {
      x: g.x,
      y: g.y
    };
    let w = Math.max(-1, Math.min(1, v / 20));
    let M = Math.max(-1, Math.min(1, y / 20));
    let S = Math.cos(g.y) >= 0 ? 1 : -1;
    let R = Math.min(1, Math.abs(w) + Math.abs(M));
    let k = bookIds.length;
    let E = -(j.Z / 2 * 0.9);
    for (let e = 0; e < k; e += 1) {
      let t = d.current[e];
      if (!t) {
        continue;
      }
      let r = e - (k - 1) / 2;
      let n = h.current[e];
      if (!n) {
        n = {
          fan: 0,
          fanV: 0,
          y: 0,
          yV: 0,
          x: 0,
          xV: 0
        };
        h.current[e] = n;
      }
      let i = 70 / (1 + Math.abs(r) * 0.5);
      [n.fan, n.fanV] = N(n.fan, n.fanV, M * 1.1, a, i);
      [n.y, n.yV] = N(n.y, n.yV, w * 0.6 * r * S, a, i);
      [n.x, n.xV] = N(n.x, n.xV, R * 0.18 * r, a, i);
      if (Math.abs(n.fanV) + Math.abs(n.yV) + Math.abs(n.xV) > 0.0001 || Math.abs(n.fan) + Math.abs(n.y) + Math.abs(n.x) > 0.0001) {
        (0, b.J)();
      }
      let l = c + n.fan;
      let o = -r * O * l;
      let s = Math.cos(o);
      let u = Math.sin(o);
      t.position.set(r * D + n.x, E - E * s + n.y, -E * u - r * 1.6 * l);
      t.rotation.set(o, 0, 0);
    }
  });
  return jsx("group", {
    children: jsxs(Suspense, {
      fallback: null,
      children: [bookIds.map((e, t) => {
        let n = (0, zineAssets.f)(e);
        return jsx(H, {
          pages: n,
          geometry: u[t],
          stock: c,
          threadColor: (0, T.w)(e),
          meshRef: e => {
            d.current[t] = e;
          }
        }, e);
      }), jsx(X, {
        onReady: onCoversReady
      })]
    })
  });
};
let U = new URLSearchParams(window.location.search).get("rowcull") !== "0";
let Y = new THREE.Vector3(0, 0, 1);
let V = new THREE.Quaternion();
let $ = new THREE.Vector3();
let G = (e, t, r) => e + (t - e) * r;
let K = Math.PI * 2;
new THREE.Euler(0, 0, 0);
new THREE.Vector3(0, 1, 0);
new THREE.Euler();
let Z = new THREE.Vector3();
let q = new THREE.Vector3();
let Q = new THREE.Vector3();
new THREE.Vector3(0, 1, 0);
new THREE.Vector3(1, 0, 0);
new THREE.Quaternion();
new THREE.Vector3();
new THREE.Quaternion();
new THREE.Quaternion();
let J = x.d * 1.5;
let ee = Math.PI * 5 / 180;
let et = new THREE.Matrix4();
let er = Math.PI * 30 / 180;
let en = Math.PI * 60 / 180;
let ea = g.i * 15.88;
let ei = g.i * 11.84;
let el = new THREE.Vector3(1, 0, 0);
let eo = new THREE.Vector3(0, 1, 0);
let es = new THREE.Quaternion();
let eu = new THREE.Quaternion();
let ec = new THREE.Quaternion();
let ed = new THREE.Quaternion();
let ep = new THREE.Euler();
let eh = 1 / 120;
let ef = 1 / 240;
function em(e, t, r, n) {
  let a = t + ((e - r) * -80 - t * 11) * n;
  return [e + a * n, a];
}
let eg = new THREE.Box3();
let ex = new THREE.Box3();
let ev = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));
let ey = new THREE.Quaternion();
function eb(e, t) {
  let r = t - e;
  while (r > Math.PI) {
    r -= K;
  }
  while (r < -Math.PI) {
    r += K;
  }
  return r;
}
function ew(e) {
  return e - K * Math.round(e / K);
}
let eM = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI * 75 / 180, 0)).premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)));
let eS = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI * 155 / 180, 0)).premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)));
let eR = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (90 - x.k) * Math.PI / 180, 0)).premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)));
let ek = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI * -28 / 180, Math.PI * 32 / 180, Math.PI * 12 / 180));
let eE = new THREE.Quaternion();
let eC = new THREE.Quaternion();
let eP = new THREE.Euler();
let eL = {
  x: 0,
  y: -(Math.PI * 0.5),
  z: 0
};
let eI = new THREE.Quaternion();
let e_ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0));
let eF = new THREE.Quaternion();
let ej = new THREE.Quaternion();
let eT = new THREE.Quaternion();
let eA = new THREE.Quaternion();
let eO = new THREE.Euler();
let eD = new THREE.Quaternion();
let eB = new THREE.Vector3();
let ez = (() => {
  let e = hub.spineDisplayOrder.map(e => catalogue.I[e].material.material.thickness);
  let t = (0, g.c)(e);
  let r = Array(catalogue.I.length);
  for (let e = 0; e < hub.spineDisplayOrder.length; e++) {
    r[hub.spineDisplayOrder[e]] = t[e];
  }
  return r;
})();
let eN = ez.map(e => e - (ez[catalogue.J] ?? 0));
let eH = hub.MOBILE_BOOK_SCALE * hub.MOBILE_SPINE_BOOK_SCALE_BOOST * hub.MOBILE_SPINE_ROW_SCALE;
let eX = (() => {
  let e = hub.spineDisplayOrder.map(e => catalogue.I[e].material.material.thickness * eH);
  let t = (0, g.c)(e, hub.SPINE_ROW_GAP_MOBILE_WORLD);
  let r = Array(catalogue.I.length);
  for (let e = 0; e < hub.spineDisplayOrder.length; e++) {
    r[hub.spineDisplayOrder[e]] = t[e];
  }
  return r;
})();
let eW = eX.map(e => e - (eX[catalogue.J] ?? 0));
let eU = catalogue.I.map(e => (0, g.F)(e.material.material.thickness));
let eY = eU.map(e => e * eH);
let eV = Math.max(0, ...eU);
let e$ = Math.max(0, ...eY);
let eG = (eN[t = hub.spineDisplayOrder[0]] ?? 0) - (eU[t] ?? 0) / 2;
function eK(e) {
  if (e) {
    return hub.SPINE_ROW_SCROLL_SPEED;
  } else {
    return hub.SPINE_ROW_SCROLL_SPEED * eZ;
  }
}
let eZ = 1.5;
function eq(e) {
  let t = (0, hub.spineRowTravelInverse)(0.48);
  return hub.SPINE_ROW_SEAT_SEGMENT_FRAC + 1.5 - t / eK(e);
}
function eQ(e) {
  return (0, hub.spineRowTravelInverse)(0.48) / eK(e) + (catalogue.K - 1.5) + eq(e);
}
function eJ(e) {
  return (0, hub.spineRowTravelInverse)(0.48) / eK(e) + (catalogue.K - hub.spineRowEarlyStartLiveRef.current) + eq(e) - !e * 0.3;
}
function e0(e, t) {
  let r = Math.max(0, Math.min(1, e));
  let n = r < 0.5 ? Math.sqrt(r / 2) : 1 - Math.sqrt((1 - r) * 2) / 2;
  return (0, hub.spineRowTravelInverse)(0.48 + n * 0.52) / eK(t) + (catalogue.K - hub.spineRowEarlyStartLiveRef.current) + eq(t) - !t * 0.3;
}
let e1 = {
  value: 0,
  vel: {
    v: 0
  },
  t: -1
};
let e2 = {
  value: 0,
  vel: {
    v: 0
  },
  released: false,
  activated: false,
  leaving: false,
  leaveStartT: -1,
  leaveFrom: 0,
  peakT: 0,
  leaveAtT: 0
};
function e5() {
  if ((window.innerWidth || 0) < 900) {
    return 0;
  }
  let e = hub.homeTitlesClearLinePxLiveRef.current;
  let t = hub.spineRowSeatGeomLiveRef.current;
  if (e != null && t.valid && t.exitTarget > 0) {
    return Math.max(0, (0, hub.spineRowLiftForTopPx)(e));
  } else {
    return 0;
  }
}
function e4(e) {
  let t;
  let r;
  return 1 - ((r = (t = e2.leaveAtT) - 0) > 0.001 ? Math.max(0, Math.min(1, (t - e) / r)) : +(t > 0));
}
let e3 = {
  value: 0,
  vel: {
    v: 0
  },
  speed: 0,
  y: -1,
  fastW: 0,
  goal: 0
};
function e8(e) {
  return Math.max(hub.SPINE_ROW_FOLLOW_LAG_MIN_S, (0, hub.bookFollowTime)(e) * hub.spineRowFollowTuneLiveRef.current.lagMul);
}
function e6(e) {
  return e8(0.025 + Math.min(Math.abs(e), e9) / e9 * 0.425);
}
function e7(e) {
  return 1 - Math.exp(-Math.abs(e) / 8);
}
let e9 = 12;
function te(e, t) {
  let r = Math.min(Math.abs(t), e9) / e9;
  return (0, sceneMath.j)(0.12 + r * -0.039999999999999994, 1, e);
}
let tt = catalogue.I.findIndex(e => e.id === "pca");
let tr = new THREE.Vector3();
let tn = new THREE.Vector3();
let ta = new THREE.Vector3();
let ti = new THREE.Vector3();
let tl = new THREE.Vector3();
let to = e => e < 0.5 ? e * 2 * e : 1 - (e * -2 + 2) ** 2 / 2;
let ts = to(Math.min(1, hub.LAST_FEATURED_BG_LIFT_RAMP_PROGRESS / 0.68));
let tu = Math.min(1, ts + 0.02);
let tc = Math.min(1, hub.LAST_FEATURED_BG_LIFT_RAMP_PROGRESS / 0.68);
let td = e => e * e * e * (e * (e * 6 - 15) + 10);
let tp = new THREE.Vector3();
let th = new THREE.Quaternion();
let tf = new THREE.Vector3();
let tm = new THREE.Euler();
let tg = 0;
let tx = (() => {
  let e = new URLSearchParams(window.location.search).get("copydbg");
  if (e == null) {
    return -1;
  }
  let t = parseInt(e, 10);
  if (Number.isFinite(t)) {
    return t;
  } else {
    return -1;
  }
})();
let tv = "";
let ty = new THREE.Vector3();
function tb(e, t, r, n, a, i, l, o) {
  return Math.acos(Math.min(1, Math.abs(e * a + t * i + r * l + n * o))) * 2 * 180 / Math.PI;
}
let tw = ek.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2));
let tM = new THREE.Matrix4();
let tS = new THREE.Vector3();
let tR = new THREE.Vector3();
let tk = e => +(1 - to((0, hub.scrollRotationProgress)(Math.abs(e), true)));
let tE = {
  t: -1,
  y: -1,
  speed: 0,
  w: 0
};
function tC(e) {
  return (1 + function (e) {
    if (tE.t === e) {
      return tE.w;
    }
    let t = (0, s.j)();
    let r = tE.t < 0 ? 0 : e - tE.t;
    if (tE.y >= 0 && r > 0) {
      let e = Math.abs(t - tE.y) / r / Math.max(1, window.innerHeight);
      tE.speed += (e - tE.speed) * (1 - Math.exp(-r / 0.12));
    }
    tE.t = e;
    tE.y = t;
    let n = (0, sceneMath.j)(1, 2.5, tE.speed);
    tE.w = Math.max(n, tE.w - r / 0.6);
    return tE.w;
  }(e) * 0.5) * 2.06;
}
let tP = new THREE.Quaternion();
let tL = new THREE.Quaternion();
let tI = new THREE.Quaternion();
let t_ = new THREE.Euler();
let tF = new THREE.Quaternion();
let tj = new THREE.Quaternion();
let tT = new THREE.Quaternion();
let tA = React.memo(({
  config,
  index,
  scrollProgressRef,
  isActive,
  productionViewerActive = false,
  productionViewerCanvasRaised = false,
  productionViewerView = 0,
  userRotation,
  isDetailOpen,
  homeLookInside = false,
  lookInsidePageInteractionOpen = false,
  detailBookIndex,
  lookInsideWireframe = false,
  introBookIndex = 0,
  introDuration = x.s,
  skipIntro = false,
  onReady,
  deferTextures = false,
  bookTexPriority = 0,
  stackedMeshCount,
  cartFlyTrigger,
  cartFlyBookIndex,
  cartRemoveTrigger,
  cartRemoveBookIndex,
  stackMode = "browse",
  zineOpen = false,
  cartLineCount = 0,
  catalogShelfIndex,
  cartLayoutBlend = 0,
  cartDetailBookIndex = null,
  cartNonCartSlideBlend = 0,
  cartStackExitProgress = null,
  cartShelfSlideProgress = null,
  cartReturning = false,
  cartEntry = null,
  cartEntryClockRef,
  cartMotionRef,
  cartInShelf = true,
  veiled = false,
  cartLineCenterY = g.V,
  cartRevealed = true,
  cartRevealInPlace = false,
  cartRevealRiseWorld = hub.CART_REVEAL_ENTER_BELOW_WORLD,
  onCoverApplied,
  onCoverLoaded,
  cartStackFitZ = 0,
  cartHoverHighlightIndex = null,
  browseHoverIndex = null,
  activeStackHovered = false,
  coverBoneLagRadRef,
  visibleRotVelRef,
  spinTargetRef,
  invertBackCoverOpenDirection,
  lookInsideCollapseStack = false,
  lookInsideOpenProgressRef,
  lookInsidePageProgressRef,
  lookInsideReadProgressRef,
  lookInsideExtraYawRadRef,
  lookInsideExtraPitchRadRef,
  onLookInsideRotationSettled,
  onPages2HostForLookInside,
  lookInsidePortalMounted,
  shelfPointerDown = false,
  detailHovered = false,
  coverflowPeekHovered = false,
  dragLiftActive = false,
  coverFlapStackCoupleRef,
  coverDiagHudKb,
  coverDiagnosticsSnapshotOutRef
}) => {
  let rv = catalogShelfIndex ?? index;
  let ry = stackMode === "cart" ? cartDetailBookIndex : detailBookIndex;
  let rb = isDetailOpen && !homeLookInside || stackMode === "cart" && cartDetailBookIndex != null;
  let rw = cartLayoutBlend ?? 0;
  let rM = useRef(null);
  let rS = useRef(false);
  let rR = useRef([]);
  let rk = useRef(new THREE.Quaternion());
  let rE = useRef(new THREE.Vector3());
  let rC = useRef(null);
  let rP = useRef(null);
  let rL = useRef(false);
  let rI = useRef(0);
  let r_ = useRef(0);
  let rF = useRef({
    entry: null,
    y: null,
    framed: true
  });
  let rj = useRef(1);
  let rT = useRef(null);
  let rA = useRef(null);
  let rO = useRef(false);
  let rD = useRef(0);
  let rB = useRef(0.5);
  let rz = useRef(0);
  let rN = useRef(0);
  let rH = useRef(false);
  let rX = useRef(null);
  let rW = useRef(null);
  let rU = useRef(null);
  let rY = useRef(0);
  let rV = useRef(0);
  let r$ = useRef(new THREE.Quaternion());
  let rG = useRef(new THREE.Quaternion());
  let rK = useRef(+(index === introBookIndex));
  let rZ = useRef({
    value: 0,
    vel: {
      v: 0
    }
  });
  let rq = useRef(0);
  let rQ = useRef({
    value: 0,
    vel: {
      v: 0
    }
  });
  let rJ = useRef(false);
  let r0 = useRef({
    k: 0,
    w: 0,
    dy: 0,
    quat: new THREE.Quaternion()
  });
  let r1 = useRef({
    w: 0,
    quat: new THREE.Quaternion()
  });
  let r2 = useRef({
    has: false,
    px: 0,
    py: 0,
    pz: 0,
    qx: 0,
    qy: 0,
    qz: 0,
    qw: 1
  });
  let r5 = useRef(null);
  let r4 = useRef({
    pos: null,
    refused: 0
  });
  let r3 = useRef({
    offset: new THREE.Vector3(),
    hold: false
  });
  let r8 = useRef({
    scale: 1,
    dx: 0,
    dy: 0
  });
  let r6 = useRef({
    node: null,
    quaternion: new THREE.Quaternion()
  });
  let r7 = useRef({
    mode: "",
    rotT: 0,
    rawRotT: 0,
    spineB: 0,
    xBlend: 1,
    selfT: 0,
    joinT: 0,
    asmT: 0,
    shelf: -1,
    isLF: false,
    nby: 0,
    exitA: false,
    bsp: 0,
    boost: 0,
    bpy: 0,
    cny: 0,
    liDrop: 0,
    liP: 0,
    pfy: 0,
    pitch: 0,
    oyl: 0,
    sprog: 0,
    cbt: 0,
    clb: 0,
    ep: -1,
    ma: false,
    sy: 0,
    sx: 0,
    uy: 0,
    ty: 0,
    rl: 0,
    settle: 0,
    inCart: false,
    spinY: 0 / 0,
    uwTy: 0,
    has: false,
    velY: 0
  });
  let r9 = useRef(0);
  let ne = useRef({
    value: 0,
    vel: {
      v: 0
    },
    t: -1
  });
  let nt = useRef({
    active: false,
    goal: 0,
    value: 0,
    vel: {
      v: 0
    },
    t: -1
  });
  let nr = useRef(+(index === introBookIndex));
  let nn = useRef((index !== 0) * 0.5);
  let na = useRef({
    x: userRotation.x,
    y: userRotation.y,
    z: 0
  });
  let ni = useRef({
    x: 0,
    y: 0
  });
  let nl = useRef({
    x: 0,
    y: 0
  });
  let no = useRef({
    tx: 0,
    ty: 0,
    px: 0,
    py: 0,
    seq: -1,
    has: false
  });
  let ns = useRef(0);
  let nu = useRef(null);
  let nc = useRef({
    group: null,
    block: null,
    renderedThickness: 0,
    cartPose: null
  });
  useEffect(() => {
    let t = nc.current;
    hub.cartZineAnchorsLiveRef.current.set(config.id, t);
    return () => {
      if (hub.cartZineAnchorsLiveRef.current.get(config.id) === t) {
        hub.cartZineAnchorsLiveRef.current.delete(config.id);
      }
    };
  }, [config.id]);
  let nd = useRef(null);
  let np = useRef(null);
  let nh = useRef(0);
  let nf = useRef(0);
  let nm = useRef(hub.LOOK_INSIDE_BACK_PITCH_RAD);
  let ng = useRef({
    x: 0,
    y: 0,
    hasPrev: false
  });
  let nx = useRef([]);
  let nv = useRef(-1);
  let ny = useRef(null);
  let nb = useRef(0);
  let nw = useRef(false);
  let nM = useRef(null);
  let nS = useRef(0);
  let nR = useRef(false);
  let nk = useRef(false);
  let nE = useRef(false);
  let nC = useRef(0);
  let nP = useRef(1);
  let nL = useRef(0);
  let nI = useRef(null);
  let n_ = useRef(false);
  let nF = useRef(0);
  let nj = useRef(false);
  let nT = useRef(false);
  let nA = useRef(false);
  let nO = useRef(-1);
  let nD = useRef({
    x: 0,
    y: 0
  });
  let nB = useRef(-1);
  let nz = useRef(false);
  let nN = useRef(1);
  let [nH, nX] = useState(stackedMeshCount);
  let [nW, nU] = useState(false);
  let nY = useRef(!deferTextures);
  let nV = useRef((0, c.f)());
  React.useLayoutEffect(() => {
    if (!isDetailOpen) {
      hub.detailExitAnimatingLiveRef.current = false;
    }
  }, [isDetailOpen]);
  let n$ = useRef(0);
  let nG = useRef((0, I.h)());
  let nK = useRef(null);
  let nZ = useRef(-1.7);
  let nq = useRef(null);
  let nQ = useRef(0);
  let nJ = useRef(new THREE.Quaternion());
  let n0 = useRef(null);
  let n1 = useRef({
    dir: 0,
    lastY: null
  });
  let n2 = useRef({
    slide: 0,
    rot: 0,
    reveal: 0
  });
  let n5 = useRef(null);
  let n4 = useRef(0);
  let n3 = useRef(-1);
  let n8 = useRef(new THREE.Vector3());
  let n6 = useRef({
    bsp: 0,
    rowPitch: hub.SHELF_ROW_PITCH_WORLD
  });
  let n7 = useCallback(e => {
    let t = rM.current;
    if (!t) {
      return;
    }
    let {
      bsp,
      rowPitch
    } = n6.current;
    let a = bsp + e / rowPitch;
    let i = Math.max(rK.current, to((0, hub.scrollRotationProgress)(Math.abs(a), hub.homeStackIsMobileLiveRef.current, a > 0)));
    t.quaternion.slerpQuaternions(ek, a > 0 ? eM : eS, i);
  }, []);
  let n9 = useCallback(() => {
    nY.current = true;
    onCoverApplied?.();
  }, [onCoverApplied]);
  let ae = useCallback(() => {
    n9();
    onCoverLoaded?.();
  }, [n9, onCoverLoaded]);
  let at = useSyncExternalStore(hub.subscribeDeferLoadAllowed, () => hub.deferLoadAllowedLiveRef.current, () => hub.deferLoadAllowedLiveRef.current);
  useEffect(() => {
    if (deferTextures && at) {
      nU(true);
    }
  }, [deferTextures, at]);
  let ar = useSyncExternalStore(hub.subscribeSpineRowCoverBatch, () => hub.spineRowCoverBatchReleasedLiveRef.current, () => hub.spineRowCoverBatchReleasedLiveRef.current);
  let an = index >= catalogue.V;
  let aa = nW && (ar || !an || stackMode === "cart" || rb || isActive || isDetailOpen && detailBookIndex === index);
  let [ai, al] = useState(false);
  let ao = useRef(false);
  let [as, au] = useState(false);
  let ac = useRef(false);
  let [ad, ap] = useState(() => window.matchMedia("(max-width: 899px)").matches);
  useEffect(() => {
    let e = window.matchMedia("(max-width: 899px)");
    let t = () => ap(e.matches);
    t();
    e.addEventListener("change", t);
    return () => e.removeEventListener("change", t);
  }, []);
  useEffect(() => {
    if (stackedMeshCount > nH) {
      nX(stackedMeshCount);
    }
  }, [stackedMeshCount, nH]);
  useEffect(() => {
    (0, b.J)();
  }, [stackedMeshCount, nH]);
  let ah = useRef(null);
  let af = useRef(false);
  let am = useRef(false);
  let ag = useRef(+(stackMode === "spine"));
  let ax = useRef(+(stackMode === "spine"));
  let av = useRef(false);
  let ay = useRef(false);
  let ab = useRef((0, y.f)());
  let aw = useRef(false);
  let aM = useRef(stackedMeshCount <= 1 || isActive || isDetailOpen && detailBookIndex === index ? 1 : 0);
  let aS = useRef((stackedMeshCount - 1) / 2);
  let aR = useRef(stackedMeshCount);
  useRef(+!!isActive);
  let ak = useRef(skipIntro ? introDuration : 0);
  let aE = useRef(0);
  let aC = useRef(0);
  let aP = useRef(0);
  let aL = useRef(0);
  let aI = useRef({
    x: 0,
    y: 0
  });
  useRef({
    x: 7,
    y: 0,
    z: 20
  });
  useRef({
    x: 0,
    y: 0,
    z: 0
  });
  useRef(new THREE.Quaternion());
  useRef(new THREE.Quaternion());
  useRef(new THREE.Quaternion());
  let a_ = productionViewerActive && detailBookIndex === index;
  useEffect(() => {
    if (!a_) {
      return;
    }
    let e = e => {
      aI.current.x = e.clientX / Math.max(1, window.innerWidth) * 2 - 1;
      aI.current.y = -(e.clientY / Math.max(1, window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", e);
    return () => window.removeEventListener("pointermove", e);
  }, [a_]);
  let aF = useRef(0);
  let aj = useRef(false);
  let aT = useRef(false);
  let aA = useRef(false);
  let [aO, aD] = useState(false);
  let aB = useRef(null);
  let az = useRef(0);
  let aN = useMemo(() => stackMode === "cart" ? {} : (0, M.D)(config.pageCount, config.pageImages), [stackMode, config.pageCount, config.pageImages]);
  let aH = useRef(null);
  let aX = useRef(null);
  let aW = useRef(false);
  let aU = useRef(new THREE.Quaternion());
  let aY = useRef(new THREE.Quaternion());
  let aV = useRef(0);
  let a$ = useRef({
    pos: new THREE.Vector3(),
    quat: new THREE.Quaternion()
  });
  let aG = useRef(false);
  let aK = useRef(0);
  let aZ = useRef(false);
  let aq = useRef(false);
  let aQ = useRef(null);
  let aJ = useRef(null);
  let a0 = useRef(0);
  let a1 = useRef(null);
  let a2 = useRef(0);
  let a5 = useRef(null);
  let a4 = useRef(1);
  let a3 = useRef(false);
  let a8 = useRef(false);
  let a6 = useRef(0);
  let a7 = useRef(0);
  useRef(0);
  let a9 = useRef(false);
  let ie = useRef(0);
  let it = useRef(0);
  let ir = useRef(hub.BROWSE_PLANE_Z);
  let ia = useRef(0);
  let ii = useRef(false);
  let il = useRef(false);
  let io = useRef(null);
  let is = useRef(0);
  let iu = useRef(0);
  let ic = useRef(0);
  let id = useRef(null);
  useRef(0);
  let ip = useRef(0);
  useRef(0);
  let ih = useRef(0);
  let im = useRef(false);
  useEffect(() => {
    if (cartFlyTrigger !== undefined && cartFlyBookIndex === index) {
      if (rY.current !== cartFlyTrigger) {
        rY.current = cartFlyTrigger;
        rX.current = performance.now();
        rW.current = performance.now();
        rU.current = "add";
      }
    }
  }, [cartFlyTrigger, cartFlyBookIndex, index]);
  useEffect(() => {
    if (cartRemoveTrigger !== undefined && cartRemoveBookIndex === index) {
      if (rV.current !== cartRemoveTrigger) {
        rV.current = cartRemoveTrigger;
      }
    }
  }, [cartRemoveTrigger, cartRemoveBookIndex, index]);
  useEffect(() => () => {
    L.i.current.delete(index);
  }, [index]);
  let ig = (0, debugScroll.G)("books.transforms", (r, n) => {
    let a = cartMotionRef?.current;
    let l = a != null && a.active;
    let c = l ? a.shelfSlide : cartShelfSlideProgress;
    let M = nt.current;
    let T = c == null && l && M.active && M.goal >= 0.5 && stackMode !== "cart" ? 1 : c;
    let A = l ? a.stackExit : cartStackExitProgress;
    let H = l ? T != null ? 0 : a.layout : cartLayoutBlend ?? 0;
    let W = l ? T != null ? 0 : a.nonCartSlide : cartNonCartSlideBlend ?? 0;
    let Y = Math.min(n, 0.064);
    if (nd.current) {
      nd.current.visible = !veiled;
    }
    if (rM.current && n$.current !== 0) {
      rM.current.position.y -= n$.current;
      n$.current = 0;
    }
    (0, I.M)(rM.current, nG.current);
    let V = rM.current ? rM.current.position.y : 0;
    if (rM.current) {
      nJ.current.copy(rM.current.quaternion);
    }
    let $ = 0;
    if (hub.detailExitAnimatingLiveRef.current && rb) {
      if (n5.current == null) {
        n5.current = {
          t0: performance.now(),
          slide: n2.current.slide,
          rot: n2.current.rot,
          reveal: n2.current.reveal
        };
      }
    } else {
      n5.current = null;
    }
    let eX = n5.current;
    let eZ = eX ? 1 - to(Math.min(1, Math.max(0, (performance.now() - eX.t0) / hub.DETAIL_EXIT_SLIDE_MS))) : 1;
    if (eX && eZ > 0) {
      (0, b.J)();
    }
    let eJ = stackMode === "cart" && cartInShelf && cartEntry ? (0, f.x)(cartEntry, index, cartEntryClockRef?.current ?? null) : null;
    let e9 = eJ != null && cartEntry != null && !cartEntry.visibleBookIndices.includes(index);
    if (!cartReturning) {
      r_.current = H;
    }
    if (eJ != null && eJ > 0 && eJ < 1) {
      (0, b.J)();
    }
    if (stackMode === "cart" && cartReturning && !cartInShelf && (A == null || A >= 1)) {
      rO.current = false;
      rA.current = "slide";
      rT.current = null;
    }
    let tE = stackMode === "cart" && !cartInShelf && rO.current;
    {
      let t = nc.current;
      t.group = rM.current;
      t.block = nu.current;
      t.renderedThickness = (0, g.F)(config.material.material.thickness);
      t.cartPose = stackMode === "cart" && cartInShelf ? "shelf" : tE ? "removing" : null;
    }
    if (index === 0) {
      let e = r.viewport.getCurrentViewport(r.camera, tr.set(0, 0, hub.BROWSE_PLANE_Z));
      let t = hub.detailCanvasShiftVwLiveRef.current / 100 * e.width;
      let n = hub.sceneShiftAnimRef.current;
      if (n) {
        let e = Math.min(1, (performance.now() - n.startTime) / n.duration);
        let r = e < 0.5 ? e * 2 * e : 1 - (e * -2 + 2) ** 2 / 2;
        hub.sceneShiftXWorldLiveRef.current = n.startValue + (t - n.startValue) * r;
        if (e >= 1) {
          hub.sceneShiftXWorldLiveRef.current = t;
          hub.sceneShiftAnimRef.current = null;
        }
      } else {
        hub.sceneShiftXWorldLiveRef.current = t;
      }
      hub.bookOpenTransitionLiveRef.current.advance?.(performance.now());
    }
    let tA = scrollProgressRef.current;
    let tO = rb && hub.bookOpenTransitionLiveRef.current.active && hub.bookOpenTransitionLiveRef.current.returning;
    if (!tO) {
      nQ.current = tA;
    }
    let tN = tO ? nQ.current : tA;
    nk.current = false;
    let tX = rb && stackMode !== "cart" && !hub.bookOpenTransitionLiveRef.current.active;
    let t2 = rb ? detailBookIndex === index ? 1 : 2 : 0;
    if (n3.current !== t2) {
      n3.current = t2;
      nV.current.reset();
    }
    if (rM.current) {
      let e = stackMode === "cart" || H > 0.001 || W > 0.001;
      let t = isActive || cartLineCount > 0 && cartInShelf || tE && rj.current > 0.001;
      let r = e && !t;
      if (r !== rS.current) {
        if (r) {
          let e = [];
          rM.current.traverse(t => {
            if (t.isMesh && t.castShadow) {
              t.castShadow = false;
              e.push(t);
            }
          });
          rR.current = e;
        } else {
          for (let e = 0; e < rR.current.length; e += 1) {
            rR.current[e].castShadow = true;
          }
          rR.current = [];
        }
        rS.current = r;
      }
    }
    if (rM.current) {
      let e = tN - (rb ? rv : (0, catalogue.D)(rv));
      let n = stackMode !== "cart" && !homeLookInside && (0, o.N)();
      if (!n) {
        let e = hub.spineBuildScheduleLiveRef.current;
        if (!e.seeded && at) {
          e.seeded = true;
          for (let e = 0; e < catalogue.I.length; e += 1) {
            (0, hub.requestSpineBuild)(e);
          }
        }
        if (e.seeded && !rb) {
          let e = Math.max(0, Math.min(catalogue.J, Math.floor(tN)));
          for (let t = 1; t <= e; t += 1) {
            (0, hub.requestSpineBuild)(catalogue.V + t - 1);
          }
          if (tN >= catalogue.J) {
            for (let e = 0; e < catalogue.I.length; e += 1) {
              (0, hub.requestSpineBuild)(e);
            }
          }
        }
        if (e.queue.length > 0) {
          let t = r.clock.elapsedTime * 1000;
          if (t - e.lastDripMs >= hub.SPINE_BUILD_DRIP_MS) {
            let r = 0;
            if (rb && detailBookIndex != null) {
              for (let t = 1; t < e.queue.length; t += 1) {
                if (Math.abs(e.queue[t] - detailBookIndex) < Math.abs(e.queue[r] - detailBookIndex)) {
                  r = t;
                }
              }
            }
            e.cleared.add(e.queue.splice(r, 1)[0]);
            e.lastDripMs = t;
          }
        }
      }
      let a = hub.spineWakeGateLiveRef.current;
      let i = catalogue.J + hub.SPINE_WAKE_IMMEDIATE_AFTER_LAST;
      let l = tN >= hub.SPINE_WAKE_APPROACH_INDEX;
      if (!n && !rb && tN >= hub.SPINE_WAKE_DRIP_FROM_INDEX && i + a.unlocked < catalogue.I.length) {
        let e = r.clock.elapsedTime * 1000;
        if (e - a.lastAdvanceMs >= hub.SPINE_WAKE_DRIP_MS) {
          a.unlocked += 1;
          a.lastAdvanceMs = e;
        }
      }
      let s = stackMode === "spine" && (rb || (0, catalogue.R)(rv, tN)) ? l && index <= i + a.unlocked : index < catalogue.t ? e > -1.8 && (e < 1.8 || rM.current.position.y < 16) : Math.abs(e) < 1.8;
      if (!nA.current && s && stackMode === "spine") {
        nA.current = true;
        if (index > i) {
          nP.current = 0;
        }
      }
      if (nP.current < 1) {
        nP.current = Math.min(1, nP.current + Y / 0.4);
        nk.current = true;
      }
      if (stackMode !== "cart") {
        rP.current = null;
      } else if (!cartInShelf && !tE && rP.current == null) {
        rP.current = rL.current && rM.current.visible && !av.current ? "slide" : "hidden";
      }
      let u = cartReturning && (A == null || A >= 1);
      let c = (stackMode === "cart" ? cartInShelf || tE || rP.current === "slide" || u && s : isActive || isDetailOpen && detailBookIndex === index || hub.bookOpenTransitionLiveRef.current.active && hub.bookOpenTransitionLiveRef.current.index === index || s) && index < b.G.current;
      if (!n && !ao.current) {
        if (isActive || isDetailOpen && detailBookIndex === index || hub.spineBuildScheduleLiveRef.current.cleared.has(index)) {
          ao.current = true;
          al(true);
        } else if (c) {
          (0, hub.requestSpineBuild)(index);
        }
      }
      if (!n && hub.homeStackIsMobileLiveRef.current && stackMode !== "spine") {
        let r = Math.abs(e);
        let n = isActive || isDetailOpen && detailBookIndex === index;
        if (ac.current || n || !(r > hub.MOBILE_BOOK_ASSET_EVICT_WINDOW)) {
          if (ac.current && (n || r < hub.MOBILE_BOOK_ASSET_BUILD_WINDOW)) {
            ac.current = false;
            au(false);
          }
        } else {
          ac.current = true;
          if (deferTextures) {
            nY.current = false;
          }
          au(true);
        }
      } else if (!n && ac.current) {
        ac.current = false;
        au(false);
      }
      if (eJ === 0) {
        rM.current.visible = false;
        L.i.current.delete(index);
        af.current = false;
        ah.current = null;
        r4.current.pos = null;
        r4.current.refused = 0;
        return;
      }
      if (!c) {
        if (tX && detailBookIndex !== index) {
          nV.current.markOffscreen(e > 0);
        }
        rM.current.visible = false;
        L.i.current.delete(index);
        av.current = true;
        r4.current.pos = null;
        r4.current.refused = 0;
        ne.current.t = -1;
        let n = hub.poseDebugLiveRef.current;
        if (n.enabled && (n.indices.length === 0 || n.indices.includes(index)) && n.samples.length < hub.POSE_DEBUG_MAX_SAMPLES) {
          let e = rM.current.position;
          n.samples.push({
            t: r.clock.elapsedTime,
            i: index,
            x: e.x,
            y: e.y,
            z: e.z,
            vis: false,
            culled: true,
            rel: false,
            aIdx: isActive,
            dIdx: detailBookIndex,
            ent: nV.current.debugState(),
            pin: (0, p.n)()
          });
        }
        return;
      }
      rM.current.visible = true;
      if (stackMode !== "cart") {
        rL.current = true;
      }
      if (av.current) {
        av.current = false;
        let e = tN - (rb ? rv : (0, catalogue.D)(rv));
        rK.current = to((0, hub.scrollRotationProgress)(Math.abs(e), hub.homeStackIsMobileLiveRef.current, e > 0));
      }
    }
    let t5 = 1 - Math.exp(-x.I * Y);
    let rt = 1 - Math.exp(-x.j * Y);
    if (rM.current) {
      var ru;
      let a;
      let o;
      let c;
      let p;
      let y;
      let eQ = rb ? rv : (0, catalogue.D)(rv);
      let tp = rv === introBookIndex;
      if (tp) {
        if (ak.current < introDuration) {
          ak.current = Math.min(ak.current + n, introDuration);
        }
        if (ak.current >= introDuration) {
          hub.heroIntroSettledLiveRef.current = true;
        }
      }
      let th = tp ? to(Math.min(ak.current / introDuration, 1)) : 1;
      let tf = 0;
      if (tp) {
        tf = G(hub.INTRO_SCROLL_OFFSET_START, 0, th);
      }
      let tm = tN + tf;
      let tg = rv === catalogue.J;
      let tb = catalogue.Z && rv === catalogue.V;
      let t_ = eq(hub.homeStackIsMobileLiveRef.current);
      let tF = hub.scrollProgressEasedLiveRef.current;
      let tj = Math.max(0, Math.min(1, (tF - catalogue.J) / 0.68));
      let tA = (0, catalogue.u)(tN, hub.firstPostArriveLeadProgressLiveRef.current);
      let tO = rb ? stackMode === "spine" : tg && (0, catalogue.R)(rv, tF) || (0, catalogue.R)(rv, tN);
      let tH = to(tj);
      let tW = rQ.current;
      if (tg && tO && !rb) {
        let e = stackMode === "spine" && T == null && hub.spineSelectionLiveRef.current.settled ? 1 : 0;
        tW.value = (0, sceneMath.I)(tW.value, e, tW.vel, (0, hub.bookFollowTime)(e ? 0.25 : 0.5), Y);
        if (Math.abs(tW.value - e) > 0.0001) {
          (0, b.J)();
        }
      } else {
        tW.value = 0;
        tW.vel.v = 0;
      }
      let tU = tj + (1 - tj) * tW.value * Math.min(1, tH / 0.18);
      let tY = to(tU);
      if (tg && tO && !rb) {
        let e = hub.spineSelectionLiveRef.current.settled;
        if (e && !hub.spineRowReleasedLiveRef.current || !e && tW.value > 0.001) {
          rJ.current = true;
        } else if (e && hub.spineRowReleasedLiveRef.current && tU >= 0.999) {
          rJ.current = false;
        }
      } else {
        rJ.current = false;
      }
      if (tg && debugScroll.D) {
        (0, debugScroll.T)("tadse.seatHold", tW.value);
        (0, debugScroll.T)("tadse.seatRawT", tU);
        (0, debugScroll.T)("tadse.rawRotateT", tj);
        (0, debugScroll.T)("tadse.unwind", rJ.current);
      }
      let tG = Math.min(1, tU * 1.1);
      let tK = to(tG);
      let t2 = hub.spineSelectionLiveRef.current;
      let rm = r.clock.elapsedTime;
      let rg = hub.homeStackIsMobileLiveRef.current ? eW : eN;
      (0, hub.advanceSpineYaws)(rm, Y, rg.length);
      let rx = (0, hub.spineSlotYaw)(rv) * (rv === catalogue.J ? tK : 1);
      r9.current = rx;
      let rw = e => (0, hub.spineSlotYaw)(e);
      let rS = hub.coverflowCenterLiftLiveRef.current * to(tH);
      if (tg) {
        let e = rZ.current;
        let t = tj > rq.current + 0.000001;
        rq.current = tj;
        let r = t2.settled ? +(rv === t2.to) : t ? 0 : e.value;
        let n = Math.max(0, tU - tj);
        e.value = (0, sceneMath.I)(e.value, r, e.vel, (0, hub.bookFollowTime)(0.2) * (1 + n * 2), Y);
        a = e.value;
      } else {
        a = (0, hub.spineSlotYaw)(rv);
      }
      ej.copy(eI).slerp(e_, a ** 1.6);
      let rR = hub.SPINE_COVERFLOW_WIDTH_WORLD * (0, hub.spineCoverflowWidthScale)() * (hub.homeStackIsMobileLiveRef.current ? eH : 1);
      let rL = rR * (hub.homeStackIsMobileLiveRef.current ? hub.MOBILE_COVERFLOW_SLOT_SCALE : 1);
      let rY = hub.homeStackIsMobileLiveRef.current ? eY : eU;
      if (tg) {
        if (rb || stackMode === "cart" || T != null || hub.bookOpenTransitionLiveRef.current.active && !hub.bookOpenTransitionLiveRef.current.returning || hub.spineViewRestoringLiveRef.current || !rM.current) {
          hub.lastFeaturedFootprintYawLiveRef.current = null;
        } else {
          eD.copy(rM.current.quaternion);
          let e = nu.current;
          if (e) {
            eD.multiply(e.quaternion);
          }
          let t = Math.abs(eB.set(1, 0, 0).applyQuaternion(eD).x);
          let r = Math.abs(eB.set(0, 0, 1).applyQuaternion(eD).x);
          let n = rY[rv] ?? 0;
          hub.lastFeaturedFootprintYawLiveRef.current = Math.max(0, Math.min(1, (n * t + rR * r - n) / Math.max(0.001, rR - n)));
        }
      }
      let rV = e => {
        let t = rw(e);
        if (t <= 0) {
          return 0;
        } else {
          return (rL - (rY[e] ?? 0)) * 0.5 * t;
        }
      };
      let r2 = e => G((rY[e] ?? 0) * 0.5, rR * 0.5, rw(e));
      let r5 = e => {
        let t = hub.spineSlotForIndex[e] ?? e;
        let r = 0;
        for (let n = 0; n < rg.length; n += 1) {
          if (n === e) {
            continue;
          }
          let a = rV(n);
          if (a !== 0) {
            r += t > (hub.spineSlotForIndex[n] ?? n) ? a : -a;
          }
        }
        return r;
      };
      let r4 = r5(rv) + hub.SPINE_COVERFLOW_X_NUDGE_WORLD * rx;
      let r3 = eK(hub.homeStackIsMobileLiveRef.current);
      let nt = hub.scrollProgressBridgedLiveRef.current;
      let nc = to(Math.max(0, Math.min(1, ((0, hub.spineRowTravel)(Math.max(0, Math.min(1, (nt - (catalogue.K - hub.spineRowEarlyStartLiveRef.current) - t_ + !hub.homeStackIsMobileLiveRef.current * 0.3) * r3))) - 0.48) / 0.52)));
      let nA = r.clock.elapsedTime;
      let nW = hub.bookRowSeedLiveRef.current > 0;
      if (e1.t !== nA) {
        let e;
        let t;
        let r = e1.t;
        let n = nW || r < 0 ? 0 : Math.min(0.05, Math.max(0, nA - r));
        if (nW) {
          e1.vel.v = 0;
          e3.vel.v = 0;
          e2.vel.v = 0;
        }
        e1.t = nA;
        if ((stackMode === "spine" || nW && !rb) && T == null && !hub.bookOpenTransitionLiveRef.current.active && !hub.spineViewRestoringLiveRef.current) {
          if (hub.spineSelectionLiveRef.current.settled && tH >= ts) {
            e2.activated = true;
          }
          if (e2.released) {
            e2.peakT = Math.max(e2.peakT, tH);
          }
          let e = e2.activated ? ts : Math.min(ts, e2.peakT - 0.1);
          if (e2.released && tH < e && tH >= 0.18) {
            e2.released = false;
            e2.activated = false;
            e2.leaving = true;
            e2.leaveAtT = tH;
          } else if (tH < 0.18) {
            if (e2.released) {
              e2.leaveAtT = Math.max(0.001, tH);
            }
            e2.released = false;
            e2.activated = false;
            e2.leaving = false;
            e2.peakT = 0;
          } else if (!e2.released && tH >= 0.28 && (!e2.leaving || tH >= Math.min(tu, e2.leaveAtT + 0.1))) {
            e2.released = true;
            e2.leaving = false;
            e2.peakT = tH;
          }
        }
        let a = +!!e2.released;
        if (n <= 0) {
          e2.value = a;
          e2.vel.v = 0;
          e2.leaveStartT = -1;
        } else if (e2.released) {
          e2.leaveStartT = -1;
          e2.value = (0, sceneMath.I)(e2.value, 1, e2.vel, 0.22, n);
          if (Math.abs(e2.value - 1) < 0.0001 && Math.abs(e2.vel.v) < 0.0001) {
            e2.value = 1;
          }
        } else if (e2.value > 0 || e2.leaving) {
          if (e2.leaveStartT < 0) {
            e2.leaveStartT = nA;
            e2.leaveFrom = e2.value;
          }
          e2.value = e2.leaveFrom * e4(tH);
          e2.vel.v = 0;
        } else {
          e2.leaveStartT = -1;
        }
        e1.value = n > 0 ? (0, sceneMath.I)(e1.value, e2.value, e1.vel, e8(0.85), n) : e2.value;
        if (!e2.released) {
          let e = e4(tH);
          e2.value = Math.min(e2.value, e);
          e1.value = Math.min(e1.value, e);
        }
        let i = (0, s.j)();
        let l = r < 0 ? 0 : nA - r;
        if (e3.y >= 0 && l > 0) {
          let e = Math.abs(i - e3.y) / l / Math.max(1, window.innerHeight);
          e3.speed += (e - e3.speed) * (1 - Math.exp(-l / 0.12));
        }
        e3.y = i;
        let o = (0, sceneMath.j)(1, 2.5, e3.speed);
        e3.fastW = Math.max(o, e3.fastW - (l > 0 ? l : 0) / 0.6);
        let c = e8(G(0.3, 0.1275, e3.fastW));
        let d = (rb || stackMode === "cart" || T != null && !cartReturning || hub.bookOpenTransitionLiveRef.current.active && !hub.bookOpenTransitionLiveRef.current.returning || hub.spineViewRestoringLiveRef.current ? null : (e = hub.spineRowSeatGeomLiveRef.current, t = hub.homeWebsitesSectionElLiveRef.current, e.valid && e.lock && !(nA - e.t > 0.25) && t && t.isConnected && e.exitTarget > 0 ? Math.min(1, (0, hub.spineRowLiftForWebsitesTop)((0, u._)(t)) / e.exitTarget) : null)) ?? nc;
        e3.goal = d;
        e3.value = n > 0 ? (0, sceneMath.I)(e3.value, d, e3.vel, c, n) : d;
        if (Math.abs(e3.value - d) > 0.0001) {
          (0, b.J)();
        }
      }
      let nU = e1.value;
      hub.spineRowAssembleLiveRef.current = nU;
      hub.spineRowReleasedLiveRef.current = e2.released;
      let nY = e2.value;
      let n$ = ne.current;
      let nQ = nW || n$.t < 0 ? 0 : Math.min(0.05, Math.max(0, nA - n$.t));
      if (nW) {
        n$.vel.v = 0;
      }
      n$.t = nA;
      n$.value = nQ > 0 ? (0, sceneMath.I)(n$.value, nY, n$.vel, e6((hub.spineSlotForIndex[rv] ?? 0) - (hub.spineSlotForIndex[catalogue.J] ?? 0)), nQ) : nY;
      if (!e2.released) {
        n$.value = Math.min(n$.value, e4(tH));
      }
      let n5 = n$.value;
      ay.current = tO && !rb && stackMode === "spine" && !tg && T == null && !hub.bookOpenTransitionLiveRef.current.active && (Math.abs(n$.vel.v) > 0.0001 || e2.value > 0 && e2.value < 1);
      let n3 = e3.value;
      if (tg) {
        (0, debugScroll.T)("books.exitTarget", e3.goal);
        (0, debugScroll.T)("books.exitFollow", e3.value);
        (0, debugScroll.T)("books.exitT", n3);
        (0, debugScroll.T)("books.rowLeaveT", ts);
        (0, debugScroll.T)("books.rowRotateT", tH);
        (0, debugScroll.T)("books.rowGate", e2.value);
        (0, debugScroll.T)("books.rowAssemble", hub.spineRowAssembleLiveRef.current);
        if (debugScroll.D) {
          (0, debugScroll.T)("books.rowGateState", `${e2.released ? "released" : "held"}${e2.activated ? " activated" : ""}${e2.leaving ? " leaving" : ""} peak=${e2.peakT.toFixed(2)} at=${e2.leaveAtT.toFixed(2)}`);
        }
      }
      let n8 = hub.bookOpenTransitionLiveRef.current;
      let n7 = n8.active && n8.returning && n8.index === index;
      let n9 = tO ? n7 ? Math.max(0, Math.min(1, 1 - n8.activeProgress)) : tg ? tY : tb ? 1 - to(tA) : 1 : 0;
      ag.current = n9;
      if (stackMode === "spine" && T == null) {
        if (nU > 0.6 && tH >= 0.28 && (0, hub.setSpineSelectionSettled)(true)) {
          (0, soundBridge.t)(0);
        } else if (tH < 0.18) {
          (0, hub.setSpineSelectionSettled)(false);
        }
      }
      let ae = stackMode !== "cart" && tg && tO && !rb && stackedMeshCount > 1;
      ax.current = Math.max(0, Math.min(1, ax.current + Y * 1000 * (ae ? 1 : -1) / 300));
      let at = ax.current;
      if (at > 0 && at < 1) {
        (0, b.J)();
      }
      let ar = G(hub.SHELF_ROW_PITCH_WORLD, hub.SPINE_VIEW_ROW_PITCH_WORLD, n9);
      let an = e => (r.camera.position.z - hub.BROWSE_PLANE_Z) * (1 / hub.SPINE_SHELF_BOOK_SCALE - 1) * hub.SPINE_SHELF_CLOSER_FACTOR * e + (hub.homeStackIsMobileLiveRef.current ? e * 5 : 0);
      let aa = an(n9);
      let ai = hub.BROWSE_PLANE_Z - aa;
      let al = g.V + -2.2 + !!hub.homeStackIsMobileLiveRef.current * 2;
      let ao = tO && !rb ? r.viewport.getCurrentViewport(r.camera, tr.set(0, 0, hub.BROWSE_PLANE_Z)).height / 2 : 0;
      let as = r.size.height > 0 ? (r.camera.position.z - ai) / Math.max(0.001, r.camera.position.z - hub.BROWSE_PLANE_Z) * (ao * 2 / r.size.height) : 0;
      let au = (0, hub.spineRowSeatTrimPx)(window.innerHeight || 1, hub.homeStackIsMobileLiveRef.current) * as + (hub.homeStackIsMobileLiveRef.current ? hub.spineRowTitleClearTrimLiveRef.current : 0);
      let ac = al + rS - au;
      let ad = ao * (r.camera.position.z - ai) / Math.max(0.001, r.camera.position.z - hub.BROWSE_PLANE_Z);
      let ap = ad - ac + 10 + (500 + r.size.height * 0.2) * as;
      let av = n3 * ap;
      let ab = hub.spineRowSeatGeomLiveRef.current;
      if (tO && !rb && !tg && !tb && n9 >= 1 && ab.t !== nA) {
        let e = (0, u.Z)(r.gl.domElement);
        ab.lock = true;
        if (e.height > 1) {
          let t = hub.homeStackIsMobileLiveRef.current ? eH : 1;
          let n = t * 10.06;
          let a = (t, a) => {
            let i = ac + a * n;
            let l = ta.set(0, i, t).project(r.camera).y;
            let o = ta.set(0, i + 1, t).project(r.camera).y;
            return {
              px: e.top + (1 - l) * 0.5 * e.height,
              perWorld: (o - l) * 0.5 * e.height
            };
          };
          let i = hub.homeStackIsMobileLiveRef.current ? e$ : eV;
          [ai + (0, hub.spineCoverflowZ)(1, n9) + i * 0.5, ai + (0, hub.spineCoverflowZ)(0, n9) - hub.SPINE_COVERFLOW_WIDTH_WORLD * t * 0.5].forEach((e, t) => {
            let r = a(e, -1);
            let n = a(e, 1);
            ab.edges[t].seatBottomPx = r.px;
            ab.edges[t].pxPerWorld = r.perWorld;
            ab.topEdges[t].seatTopPx = n.px;
            ab.topEdges[t].pxPerWorld = n.perWorld;
          });
          ab.seatBottomPx = Math.max(ab.edges[0].seatBottomPx, ab.edges[1].seatBottomPx);
          let l = hub.homeTitlesClearLinePxLiveRef.current;
          if (hub.homeStackIsMobileLiveRef.current && l != null) {
            let e = ao * 2;
            hub.spineRowTitleClearTrimLiveRef.current = Math.max(-e, Math.min(e, hub.spineRowTitleClearTrimLiveRef.current - (0, hub.spineRowLiftForTopPx)(l)));
          } else if (!hub.homeStackIsMobileLiveRef.current) {
            hub.spineRowTitleClearTrimLiveRef.current = 0;
          }
          ab.exitTarget = ap;
          ab.valid = ab.edges[0].pxPerWorld > 0 && ab.edges[1].pxPerWorld > 0 && ap > 0;
          ab.t = nA;
        }
      }
      if (tg && tO) {
        if (nU > 0.6 && tH >= 0.28 && (0, hub.setSpineSelectionSettled)(true)) {
          (0, soundBridge.t)(0);
        } else if (tH < 0.18) {
          (0, hub.setSpineSelectionSettled)(false);
        }
      }
      if (tg && tO && aJ.current === null) {
        aJ.current = n5 >= 0.99 ? 0 : n5;
      }
      let aw = aJ.current ?? 0;
      let aI = tg ? to(Math.max(0, Math.min(1, (n5 - aw) / Math.max(0.001, 1 - aw)))) * tY : 0;
      if ((0, hub.poseTermsWanted)()) {
        let e = r7.current;
        e.mode = stackMode;
        e.rotT = tH;
        e.rawRotT = tj;
        e.shelf = rv;
        e.isLF = tg;
        e.spineB = ag.current;
        e.selfT = n5;
        e.joinT = aI;
        e.asmT = nU;
      }
      let a_ = Math.min(ac - hub.SHELF_ROW_PITCH_WORLD - hub.SPINE_ROW_START_LOWER_PX * as + hub.SPINE_ROW_ASSEMBLE_RAISE_WORLD, -ad - hub.SPINE_ROW_START_CLEAR_WORLD);
      let aO = hub.spineSlotForIndex[catalogue.J] ?? 0;
      let a$ = (hub.spineSlotForIndex[rv] ?? 0) - aO;
      let a1 = e7(a$);
      let ig = te(1 - n5, a$);
      let ix = (ac - a_) * (1 - n5) + as * 3744 * a1 * ig;
      let iv = ac - ix * (ru = 1 - n5, (y = 1 - Math.exp(-Math.abs(a$) / 2.5)) + (1 - y) * Math.pow(Math.max(0, Math.min(1, ru)), 2));
      let iy = stackMode !== "cart";
      if (tO && !rb) {
        if (tg) {
          let e = al + rS - au + Math.max(av, e5());
          o = G(-eQ * ar + Math.min(tm, eQ) * ar + g.V, e, n9);
          if (iy && n3 >= 0.98) {
            rM.current.visible = false;
          }
        } else if (tb) {
          let e = al + rS - au;
          let t = e;
          if (ao > 0) {
            let n = (0, u.Z)(r.gl.domElement);
            if (n.height > 1) {
              let a = 1 - (window.innerHeight * 0.5 - n.top) / n.height * 2;
              ti.set(0, a, 0.5).unproject(r.camera);
              tl.copy(ti).sub(r.camera.position);
              if (Math.abs(tl.z) > 0.00001) {
                let n = (ai - r.camera.position.z) / tl.z;
                t = Math.max(e, r.camera.position.y + tl.y * n);
              }
            }
          }
          let n = (o = G(Math.min(iv + av, t), g.V, to(tA))) > -(ao * 1.5) && o < ao * 1.5;
          let a = tF - (0, catalogue.D)(catalogue.V) > 1;
          if (iy) {
            rM.current.visible = !a && (tA > 0 || n3 < 0.98 && (nU > 0.0005 || n));
          }
        } else {
          let e = (o = iv + Math.max(av, e5() * n5)) > -(ao * 1.5) && o < ao * 1.5;
          if (iy) {
            rM.current.visible = n3 < 0.98 && (nU > 0.0005 || e);
          }
        }
      } else {
        o = -eQ * ar + tm * ar + g.V;
      }
      let ib = tm - eQ;
      let iw = 0;
      if (rX.current !== null) {
        let e = performance.now() - rX.current;
        if (e < x.G) {
          let t = Math.sin(Math.PI * e / x.G);
          iw = -x.h * t;
        } else {
          rX.current = null;
        }
      }
      let iM = hub.BROWSE_PLANE_Z + iw;
      let iS = cartReturning ? r_.current > 0 ? H / r_.current : 0 : 1;
      let iR = to(Math.min(1, Math.max(0, iS)));
      let ik = eJ == null ? H : eJ * iS;
      let iE = e9 ? eJ * iR : to(Math.min(1, Math.max(0, ik)));
      if (hub.poseDebugLiveRef.current.enabled) {
        let e = r7.current;
        e.cbt = iE;
        e.clb = H;
        e.ep = eJ ?? -1;
        e.ma = l;
      }
      let iC = Math.min(1, Math.max(0, lookInsideOpenProgressRef?.current ?? 0));
      let iP = hub.homeStackIsMobileLiveRef.current ? tk(ib) : 0;
      let iL = ((e, t, r, n) => {
        let a = hub.heroCardCenterPxLiveRef.current == null ? null : hub.heroCardCenterPxLiveRef.current - (hub.homeStackIsMobileLiveRef.current ? 8 : e.size.height * 0.016);
        let i = nu.current;
        let l = nd.current;
        let o = e.camera;
        if (a == null || !i || !l || !o.isPerspectiveCamera || !(e.size.height > 0)) {
          return -1.7;
        }
        let s = nK.current;
        if (!s) {
          i.updateWorldMatrix(true, true);
          tM.copy(i.matrixWorld).invert();
          let e = [];
          let t = r => {
            if (r.userData[d.N]) {
              return;
            }
            let n = r.isMesh ? r.geometry : undefined;
            if (n) {
              if (!n.boundingBox) {
                n.computeBoundingBox();
              }
              let t = n.boundingBox;
              if (t && !t.isEmpty()) {
                for (let n = 0; n < 8; n += 1) {
                  tS.set(n & 1 ? t.max.x : t.min.x, n & 2 ? t.max.y : t.min.y, n & 4 ? t.max.z : t.min.z).applyMatrix4(r.matrixWorld).applyMatrix4(tM);
                  e.push(tS.x, tS.y, tS.z);
                }
              }
            }
            for (let e of r.children) {
              t(e);
            }
          };
          t(i);
          if (e.length === 0) {
            return -1.7;
          }
          nK.current = s = {
            pts: e
          };
        }
        let u = Infinity;
        let c = -Infinity;
        let {
          pts
        } = s;
        for (let e = 0; e < pts.length; e += 3) {
          tS.set(pts[e] * r, pts[e + 1] * r, pts[e + 2] * r).applyQuaternion(tw);
          if (tS.y < u) {
            u = tS.y;
          }
          if (tS.y > c) {
            c = tS.y;
          }
        }
        let h = (u + c) / 2;
        let f = 1 - a * 2 / e.size.height;
        tR.set(0, o.position.y + f * Math.tan(o.fov * Math.PI / 360) * (o.position.z - t), t);
        rM.current?.parent?.worldToLocal(tR);
        return tR.y - h - g.V - n;
      })(r, hub.BROWSE_PLANE_Z, (hub.homeStackIsMobileLiveRef.current ? hub.MOBILE_BOOK_SCALE : 1) * (1 + ((globalThis.__SPCARDFIT ?? 1) - 1) * (1 - n9)), +!!hub.homeStackIsMobileLiveRef.current); // vendor change 12
      nZ.current = iL;
      let iI = (iL + iP) * (1 - iC);
      let i_ = tg && tO ? iI * (1 - n9) : tb && tO ? iI * to(tA) : tO ? 0 : iI;
      let iF = tO ? 0 : iC * -1.5;
      let ij = o + i_ + iF;
      if ((0, hub.poseTermsWanted)()) {
        r7.current.nby = ij;
        r7.current.exitA = a9.current;
        r7.current.bsp = ib;
        r7.current.boost = 0;
        r7.current.bpy = o;
        r7.current.cny = i_;
        r7.current.liDrop = iF;
        r7.current.liP = iC;
        r7.current.pfy = tm;
        r7.current.pitch = ar;
      }
      let iT = isDetailOpen && detailBookIndex === index;
      let iA = rb && ry === index;
      let iO = iT && homeLookInside;
      let iD = hub.frozenLookInsideLiveRef.current;
      let iB = iD.index === index && iD.value > 0.001;
      let iz = iT && hub.homeLookInsideActiveLiveRef.current ? iC : iB ? iD.value : 0;
      let iN = iT && !hub.homeLookInsideActiveLiveRef.current ? iC : 0;
      if (nd.current) {
        let e = hub.homeStackIsMobileLiveRef.current;
        let r = hub.bookOpenTransitionLiveRef.current.active && !hub.bookOpenTransitionLiveRef.current.returning && hub.bookOpenTransitionLiveRef.current.index === index && !!hub.bookOpenTransitionLiveRef.current.landingExits;
        let n = r ? Math.max(0, Math.min(1, hub.bookOpenTransitionLiveRef.current.activeProgress)) : 0;
        a4.current = r ? G(a4.current, 0, n) : 1;
        let a = n9 * a4.current;
        let i = G(1, hub.MOBILE_SPINE_ROW_SCALE, a * (1 - iz));
        let l = e && (isDetailOpen && !homeLookInside || r) && stackMode !== "cart" ? 1 : 0;
        let o = np.current ?? l;
        np.current = r ? o + (1 - o) * n : o + (l - o) * (1 - Math.exp(-Y / hub.MOBILE_DETAIL_BOOK_SHRINK_TAU_SEC));
        if (Math.abs(l - np.current) > 0.001) {
          (0, b.J)();
        } else {
          np.current = l;
        }
        let s = G(1, hub.MOBILE_DETAIL_BOOK_SCALE, np.current * (1 - iN));
        let u = hub.MOBILE_BOOK_SCALE * (1 + (hub.MOBILE_SPINE_BOOK_SCALE_BOOST - 1) * a) * i;
        let c = hub.bookOpenTransitionLiveRef.current.active && hub.bookOpenTransitionLiveRef.current.index === index;
        let p = e ? c ? r ? 1 : n4.current : rb ? eX ? eX.reveal * eZ : hub.detailRevealByIndexLiveRef.current[index] ?? 1 : 0 : 0;
        if (!eX) {
          n2.current.reveal = p;
        }
        if (r) {
          n4.current = p;
        }
        n4.current += (p - n4.current) * (1 - Math.exp(Y * -12));
        if (Math.abs(p - n4.current) < 0.001) {
          n4.current = p;
        }
        if (e && s < 0.99999 && nu.current) {
          let e = (0, d._)(nu.current, nd.current);
          if (e != null) {
            $ = u * (1 - s) * e * (1 - n4.current);
          }
        }
        nd.current.scale.setScalar((e ? u * s : 1) * (1 + ((globalThis.__SPCARDFIT ?? 1) - 1) * (1 - n9))); // vendor change 12
      }
      let iH = hub.homeStackIsMobileLiveRef.current;
      let iX = iH ? 1 : 1 + iz * 0.1;
      let iW = iz * hub.lookInsideBookCenterXLiveRef.current;
      let iU = iz * 1.47 + iN * 0.2;
      if ((0, hub.poseTermsWanted)()) {
        r7.current.oyl = iU;
      }
      let iY = iz * (iH ? -13.9 : 14) + iN * (iH ? -13.9 : 5);
      let iV = r8.current;
      iV.scale = 1;
      iV.dx = 0;
      iV.dy = 0;
      let i$ = e => {
        let t = rM.current;
        let n = iT ? hub.lookInsideReadAppliedLiveRef.current : null;
        if (n) {
          n.openP = e;
          n.zoom = 1;
          n.panX = 0;
          n.panY = 0;
        }
        if (!t || e <= 0.0001) {
          return;
        }
        let a = 1 + (hub.lookInsideReadZoomLiveRef.current - 1) * e;
        if (a !== 1) {
          t.scale.multiplyScalar(a);
        }
        iV.scale = a;
        let i = hub.lookInsideReadPanPxLiveRef.current;
        if (n) {
          n.zoom = a;
          n.panX = i.x * e;
          n.panY = i.y * e;
        }
        if (i.x === 0 && i.y === 0) {
          return;
        }
        let l = r.viewport.getCurrentViewport(r.camera, tn.set(0, 0, t.position.z)).height / Math.max(1, r.size.height);
        iV.dx = i.x * l * e;
        iV.dy = -i.y * l * e;
        t.position.x += iV.dx;
        t.position.y += iV.dy;
      };
      let iG = rb && ry != null && index < ry;
      let iK = 0;
      if (rb && !hub.detailExitAnimatingLiveRef.current) {
        let e = hub.detailPraiseExitByIndexLiveRef.current[index];
        iK = e ?? +!!iG;
        let r = a5.current;
        if (r) {
          a5.current = null;
          a0.current = r.slide;
          a2.current = r.rot;
        }
      } else if (eX) {
        iK = eX.slide * eZ;
      }
      if (!(0, debugScroll.F)("books.detailExit")) {
        iK = a0.current;
      }
      a0.current += (iK - a0.current) * (1 - Math.exp(Y * -12));
      if (Math.abs(iK - a0.current) < 0.00001) {
        a0.current = iK;
      }
      let iZ = a0.current;
      let iq = rb && !hub.detailExitAnimatingLiveRef.current ? hub.detailRotExitByIndexLiveRef.current[index] : undefined;
      let iQ = iq ?? (eX ? eX.rot * eZ : iK);
      if (!eX) {
        n2.current.slide = iK;
        n2.current.rot = iQ;
      }
      a2.current += (iQ - a2.current) * (1 - Math.exp(Y * -12));
      if (Math.abs(iQ - a2.current) < 0.001) {
        a2.current = iQ;
      }
      if ((0, hub.poseTermsWanted)()) {
        r7.current.sprog = iZ;
      }
      if (iT && iZ < 0.02) {
        is.current = ij;
      }
      let iJ = rE.current;
      if (stackMode !== "cart") {
        rO.current = false;
        rA.current = null;
        rT.current = null;
        rC.current = null;
        rI.current = 0;
      } else if (!cartInShelf && rA.current === null) {
        rA.current = rO.current ? "scale" : "slide";
        if (tE) {
          rT.current = {
            position: rM.current.position.clone(),
            quaternion: rM.current.quaternion.clone()
          };
          rT.current.position.x -= hub.sceneShiftXWorldLiveRef.current;
        }
      }
      if (rb) {
        let e = hub.homeStackIsMobileLiveRef.current ? iZ : to(iZ);
        let t = iH ? iM + iY : Math.max(hub.BOOK_STACK_SHADOW_CATCHER_PLANE_Z + 15, iM + iY);
        if (iZ > 0.0001) {
          let n = r.viewport.getCurrentViewport(r.camera, tr.set(0, 0, iM)).height / 2 - ij + hub.DETAIL_BOOK_EXIT_UP_CLEAR_WORLD;
          rM.current.position.x = iW;
          rM.current.position.y = ij + iU + e * n;
          rM.current.position.z = t;
          rM.current.scale.setScalar(iX);
        } else {
          rM.current.position.x = iW;
          rM.current.position.y = ij + iU;
          rM.current.position.z = t;
          rM.current.scale.setScalar(iX);
        }
        i$(Math.max(iz, iN));
        if (iT) {
          let e = !!zineOpen * 18;
          rz.current += (e - rz.current) * (1 - Math.exp(Y * -5));
          if (Math.abs(e - rz.current) < 0.01) {
            rz.current = e;
          }
          let t = zineOpen ? -30 : 0;
          rN.current += (t - rN.current) * (1 - Math.exp(Y * -5));
          if (Math.abs(t - rN.current) < 0.01) {
            rN.current = t;
          }
          rM.current.position.x += rN.current;
          let r = rM.current.position.z;
          rM.current.position.z = r - rz.current;
          let n = iH ? Math.max(0, hub.BOOK_STACK_SHADOW_CATCHER_PLANE_Z - rM.current.position.z + 15) : 0;
          hub.activeBookZBackLiveRef.current = Math.max(rz.current, n);
          if (zineOpen) {
            hub.zineFrontPortalOffsetLiveRef.current = {
              x: 0,
              y: rM.current.position.y,
              z: r
            };
            hub.zineFrontPortalScaleLiveRef.current = 0.897;
            let e = nu.current;
            if (e) {
              e.getWorldQuaternion(ey).multiply(ev);
              let t = hub.zineBookPoseLiveRef.current;
              t.coverQuat.x = ey.x;
              t.coverQuat.y = ey.y;
              t.coverQuat.z = ey.z;
              t.coverQuat.w = ey.w;
              t.openYLift = 0.2;
              t.openForwardZ = !iH * 5;
              t.valid = true;
            }
          }
          let a = Math.abs(rN.current) > 1;
          if (a !== rH.current) {
            rH.current = a;
            rM.current.traverse(e => {
              if (e.isMesh) {
                e.castShadow = !a;
              }
            });
          }
        }
      }
      if (!rb) {
        if (stackMode !== "cart") {
          rj.current = Math.min(1, rj.current + Y / 0.3);
        }
        rM.current.scale.setScalar(stackMode === "cart" ? 1 : rj.current);
        if (tO) {
          let e = !a3.current;
          a3.current = true;
          if (e) {
            a9.current = false;
            if (tg) {
              r0.current.k = 0;
            }
            if (tg || tb) {
              let e = rM.current.position.z || hub.BROWSE_PLANE_Z;
              let t = rM.current.position.y;
              ir.current = e;
              ia.current = t;
              ii.current = Math.abs(e - iM) > 0.05 || Math.abs(t - ij) > 0.05;
            } else {
              ii.current = false;
              if (rv < catalogue.J) {
                a8.current = true;
              }
            }
          }
          let t = hub.homeStackIsMobileLiveRef.current ? eW : eN;
          let n = t[rv] ?? 0;
          let i = e => {
            ta.set(e, ij, ai).project(r.camera);
            return (ta.x * 0.5 + 0.5) * r.size.width;
          };
          let l = i(eG);
          let o = i(eG + 1) - l;
          let s = o !== 0 ? eG + (0 - l) / o : 0;
          let u = o !== 0 ? eG + (r.size.width - l) / o : 0;
          let c = hub.spineDisplayOrder[0];
          let d = hub.spineDisplayOrder[hub.spineDisplayOrder.length - 1];
          let p = (t[c] ?? 0) + r5(c) - r2(c);
          let h = (t[d] ?? 0) + r5(d) + r2(d);
          let f = (rY[c] ?? 0) * hub.SPINE_ROW_EDGE_GAP_SPINES + hub.SPINE_ROW_EDGE_GAP_EXTRA_WORLD;
          let m = (rY[d] ?? 0) * hub.SPINE_ROW_EDGE_GAP_SPINES + hub.SPINE_ROW_EDGE_GAP_EXTRA_WORLD;
          let x = s + f - p;
          let y = u - m - h;
          hub.spinePxPerWorldXLiveRef.current = o;
          hub.spineRowSlotsXLiveRef.current = t;
          if (stackMode !== "cart" && T == null) {
            (0, hub.advanceSpineDrag)(rm, Y);
          }
          let b = Math.max(0, Math.min(t.length - 1, t2.to));
          let w = (t2.settled ? -(t[b] ?? 0) : 0) + hub.spineDragLiveRef.current.offset;
          let M = y > x ? (y + x) / 2 : Math.max(y, Math.min(x, w));
          let S = Math.abs(M - w) > 0.0001;
          if (stackMode !== "cart" && T == null) {
            (0, hub.advanceSpineRowOffset)(rm, Y, M, S);
          }
          if (rv === t2.to) {
            let e = (rL - (rY[b] ?? 0)) * 0.5;
            let n = t => t === b ? 0 : (hub.spineSlotForIndex[t] ?? t) > (hub.spineSlotForIndex[b] ?? b) ? e : -e;
            let a = e => e === b ? rR * 0.5 : (rY[e] ?? 0) * 0.5;
            let i = (t[c] ?? 0) + n(c) - a(c);
            let l = (t[d] ?? 0) + n(d) + a(d);
            let o = hub.BROWSE_PLANE_Z - an(1);
            let s = e => {
              ta.set(e, ij, o).project(r.camera);
              return (ta.x * 0.5 + 0.5) * r.size.width;
            };
            let u = s(eG);
            let p = s(eG + 1) - u;
            let h = p !== 0 ? eG + (0 - u) / p : 0;
            let g = p !== 0 ? eG + (r.size.width - u) / p : 0;
            let x = h + f - i;
            let y = g - m - l;
            let w = -(t[b] ?? 0);
            let M = y > x ? (y + x) / 2 : Math.max(y, Math.min(x, w));
            let S = (t[b] ?? 0) + M;
            let R = a(b);
            let k = hub.spineSelectedSettledLiveRef.current;
            let E = o + (0, hub.spineCoverflowZ)(1, 1);
            let C = e => {
              ta.set(e, ij, E).project(r.camera);
              return (ta.x * 0.5 + 0.5) * r.size.width;
            };
            k.leftPx = C(S - R);
            k.rightPx = C(S + R);
            k.centerPx = C(S);
            let P = ai + (0, hub.spineCoverflowZ)(rx, n9);
            ta.set(S, ij, P).project(r.camera);
            let L = ta.y;
            ta.set(S, ac, P).project(r.camera);
            k.seatDyPx = (ta.y - L) * 0.5 * r.size.height;
            k.nonce = t2.nonce;
            k.to = t2.to;
            k.valid = true;
          }
          let k = (0, hub.spineRowOffset)();
          let E = 0;
          if (nP.current < 1 && !hub.homeStackIsMobileLiveRef.current) {
            let e = 1 - (1 - nP.current) ** 3;
            E = Math.max(0, u - k + hub.SPINE_LATE_SLIDE_IN_MARGIN_WORLD - n) * (1 - e);
          }
          let C = tg ? tY * tY * (3 - tY * 2) : tb ? 1 - to(tA) : 1;
          if ((0, hub.poseTermsWanted)()) {
            r7.current.xBlend = C;
          }
          rM.current.position.x = (n * (1 + ig * 0.1) + r4 + k + E + 0) * C;
          rM.current.position.y = ij;
          if (iy && !tg && !tb && o !== 0 && U) {
            let e = (u - s) * 0.25;
            let t = rM.current.position.x;
            if (t < s - e || t > u + e) {
              rM.current.visible = false;
            }
          }
          if (ii.current) {
            ia.current += (ij - ia.current) * (1 - Math.exp(Y * -12));
            rM.current.position.y = ia.current;
          }
          let P = ai + (tg && !rb ? (0, hub.spineCoverflowZ)(a, n9) * n9 : (0, hub.spineCoverflowZ)(rx, n9) * (tb ? n9 : 1));
          if (ii.current) {
            ir.current += (P - ir.current) * (1 - Math.exp(Y * -12));
            if (Math.abs(P - ir.current) < 0.01 && Math.abs(ij - ia.current) < 0.01) {
              ir.current = P;
              ia.current = ij;
              rM.current.position.y = ij;
              ii.current = false;
            }
            rM.current.position.z = ir.current;
          } else {
            rM.current.position.z = P;
          }
          let L = rM.current.position.x;
          if (iO) {
            rM.current.position.x += iW;
            let e = iH ? iU : (g.V + -1.5 + 1.47 - rM.current.position.y) * iz;
            rM.current.position.y += e;
            if ((0, hub.poseTermsWanted)()) {
              r7.current.oyl = e;
            }
            rM.current.scale.setScalar(iX);
          }
          let I = Y * 1000 / Math.max(1, hub.LOOK_INSIDE_OPEN_DELAY_MS);
          ie.current = Math.max(0, Math.min(1, ie.current + (iO ? I : -I)));
          if (iO || ie.current > 0.0001) {
            let e = iz * (hub.SPINE_COVERFLOW_READ_POP_WORLD - hub.SPINE_COVERFLOW_Z_WORLD);
            let t = rM.current.position.z + (iO ? iY + e : 0);
            if (iH) {
              let n = rM.current.position.z + (iO ? iz * 8 + e : 0);
              let a = r.camera.position.z;
              rM.current.scale.multiplyScalar(Math.max(0.001, a - n) / Math.max(0.001, a - t));
              rM.current.position.z = n;
            } else {
              rM.current.position.z = G(t, Math.max(hub.BOOK_STACK_SHADOW_CATCHER_PLANE_Z + 15, t), to(ie.current));
            }
          }
          let _ = iO && lookInsidePageInteractionOpen;
          let F = Y * 1000 / Math.max(1, _ ? hub.LOOK_INSIDE_OPEN_DELAY_MS : hub.LOOK_INSIDE_COVER_MS);
          it.current = Math.max(0, Math.min(1, it.current + (_ ? F : -F)));
          if (it.current > 0.0001) {
            let e = rM.current.position.y;
            let t = rM.current.position.z;
            let n = ta.set(L, e, t).project(r.camera).x;
            let a = ta.set(L + 1, e, t).project(r.camera).x - n;
            if (Math.abs(a) > 0.000001) {
              rM.current.position.x += -n / a * to(it.current);
            }
          }
          i$(iz);
        } else {
          if (a3.current) {
            ii.current = false;
            if (rv < catalogue.J) {
              a6.current = 0;
              a9.current = false;
              a8.current = true;
            } else {
              a6.current = rM.current.position.x;
              if (tg) {
                a7.current = rM.current.position.z;
                a9.current = Math.abs(rM.current.position.z - iM) > 0.05;
                let e = r0.current;
                e.w = r1.current.w;
                e.quat.copy(r1.current.quat);
                e.dy = rM.current.position.y - ij;
                e.k = +(!!(e.w > 0.001) || !!(Math.abs(e.dy) > 0.05));
              } else {
                a9.current = false;
              }
            }
            if (tb) {
              rK.current = 0;
              na.current.x = eL.x;
              na.current.y = eL.y;
              na.current.z = eL.z;
            }
            if (tb || catalogue.Z && rv === catalogue.t - 1) {
              a8.current = true;
            }
          }
          a3.current = false;
          if (!tg && !tb) {
            rM.current.rotation.set(0, 0, 0);
          }
          if (Math.abs(a6.current) > 0.01) {
            a6.current += (0 - a6.current) * (1 - Math.exp(Y * -12));
            if (Math.abs(a6.current) < 0.01) {
              a6.current = 0;
            }
            rM.current.position.x = a6.current;
          } else {
            rM.current.position.x = 0;
          }
          if (stackMode !== "cart" && T == null) {
            (0, hub.resetSpineSelection)();
          }
          let e = g.V + i_;
          let r = hub.detailReturnSettleLiveRef.current === index;
          if (!r) {
            id.current = null;
          }
          if (r) {
            io.current = null;
            if (id.current === null) {
              id.current = ic.current;
            }
            let t = 1 - Math.pow(1 - hub.DETAIL_POSITION_LERP, Y * 60);
            id.current += (e - id.current) * t;
            rM.current.position.y = id.current;
          } else if (il.current && io.current === null) {
            io.current = rM.current.position.y;
            iu.current = 0;
          }
          if (r || io.current === null) {
            if (!r) {
              rM.current.position.y = ij;
            }
          } else {
            iu.current += Y;
            let e = 1 - Math.pow(1 - hub.DETAIL_POSITION_LERP, Y * 60);
            let t = io.current + (ij - io.current) * e;
            io.current = t;
            rM.current.position.y = t;
            if (Math.abs(ij - t) < 0.01 || iu.current > 1.5) {
              io.current = null;
              rM.current.position.y = ij;
            }
          }
          if (a9.current) {
            a7.current += (iM - a7.current) * (1 - Math.exp(Y * -12));
            if (Math.abs(iM - a7.current) < 0.01) {
              a7.current = iM;
              a9.current = false;
            }
            rM.current.position.z = a7.current;
          } else {
            rM.current.position.z = iM;
          }
          if (tg && r0.current.k > 0) {
            rM.current.position.y += r0.current.dy * r0.current.k;
          }
        }
      }
      iJ.copy(rM.current.position);
      if (stackMode === "cart") {
        if (cartLineCount > 0 && cartInShelf) {
          let e = iM + cartStackFitZ;
          let n = cartReturning && e9 ? (1 - eJ) * iR : 0;
          let a = !cartReturning && e9 ? 0 : iJ.x;
          rM.current.position.x = G(a, 0, iE) - iJ.x * n;
          if (A != null) {
            let t = r.viewport.getCurrentViewport(r.camera, tr.set(0, 0, e));
            let n = Math.max(-g.v, t.width);
            let a = cartEntry?.fromShelf ? 1 : iE;
            rM.current.position.x -= n * A * a;
          }
          let i = cartLineCenterY + hub.cartPanYLiveRef.current;
          if (rF.current.entry !== cartEntry) {
            let n = r.viewport.getCurrentViewport(r.camera, tr.set(0, 0, e));
            rF.current = {
              entry: cartEntry,
              y: cartEntry ? (0, f.P)(cartEntry, index, i, n.height / 2, 0) : null,
              framed: false
            };
          }
          let l = rF.current.y;
          let o = cartRevealed && !af.current;
          af.current = cartRevealed;
          if (cartEntry?.visibleBookIndices.includes(index) && !cartReturning && H < 1 || o && cartRevealInPlace) {
            ah.current = i;
          } else if (o) {
            ah.current = i + (l != null && cartEntry?.bookIndex != null && index < cartEntry.bookIndex ? 1 : -1) * cartRevealRiseWorld;
          } else if (ah.current === null) {
            ah.current = i;
          }
          ah.current += (i - ah.current) * (1 - Math.exp(-(3 / hub.CART_REVEAL_RISE_S) * Y));
          if (Math.abs(i - ah.current) < 0.002) {
            ah.current = i;
          }
          let s = cartReturning || l == null ? iJ.y : l;
          let u = cartReturning && l != null && eJ != null ? (l - iJ.y) * (1 - eJ) * iR : 0;
          rM.current.position.y = G(s, ah.current, iE) + u;
          rj.current = 1;
          rM.current.scale.setScalar(1);
          rO.current = true;
          rA.current = null;
          rT.current = null;
          let c = !cartReturning && e9 ? iM : iJ.z;
          rM.current.position.z = G(c, e, iE) + (iM - iJ.z) * n;
        } else if (rA.current === "slide") {
          let e = Math.min(1, Math.max(0, W));
          rj.current = 1;
          rM.current.scale.setScalar(1);
          let t = r.viewport.getCurrentViewport(r.camera, tr.set(0, 0, iJ.z));
          if (tO || rC.current != null || rP.current !== "hidden") {
            if (!tO && rC.current == null) {
              ex.setFromObject(nu.current ?? rM.current);
              let e = r.camera.position.x - t.width / 2;
              rC.current = ex.isEmpty() ? g.v : -Math.max(0, ex.max.x - e + t.width * 0.12);
            }
          } else {
            rC.current = -t.width;
          }
          let n = tO ? (iJ.x > 0 ? 1 : -1) * Math.max(-g.v, t.width) : rC.current ?? g.v;
          if (!tO && !cartReturning) {
            if (e >= 1) {
              let e = t.width * -0.3;
              let r = Math.abs(n) * 3 / (E.h / 1000);
              if (rI.current > e) {
                rI.current = Math.max(e, rI.current - r * Y);
                (0, b.J)();
              }
            } else {
              rI.current = 0;
            }
          }
          rM.current.position.x = iJ.x + (n + (tO ? 0 : rI.current)) * e;
          rM.current.position.y = iJ.y;
          rM.current.position.z = iJ.z;
          if (e >= 1) {
            rM.current.visible = false;
          }
        } else {
          rM.current.scale.setScalar(1);
          if (rT.current) {
            rM.current.position.copy(rT.current.position);
          }
        }
      }
      if (iT) {
        io.current = null;
      }
      il.current = iT;
      let i0 = (lookInsideOpenProgressRef?.current ?? 0) > 0.1;
      let i1 = stackMode === "spine" && browseHoverIndex === index;
      if (((isActive || isDetailOpen && detailBookIndex === index) && stackMode !== "cart" && stackMode !== "spine" || i1) && !i0) {
        im.current = dragLiftActive;
        if (dragLiftActive) {
          ih.current = Math.min(1, ih.current + 1 / 0.3 * Y);
        } else {
          ih.current = Math.max(0, ih.current - Y * 2);
        }
        let e = ih.current;
        let t = Math.sin(e * Math.PI) * (1 - e) * 0.12;
        rM.current.position.z += (e * e * (3 - e * 2) + t) * 1;
      } else {
        im.current = false;
        if (ih.current > 0) {
          ih.current = Math.max(0, ih.current - Y * 2);
          let e = ih.current;
          let t = Math.sin(e * Math.PI) * (1 - e) * 0.12;
          if (!tE) {
            rM.current.position.z += (e * e * (3 - e * 2) + t) * 1;
          }
        }
      }
      if ((!isDetailOpen || detailBookIndex !== index) && stackMode !== "cart" && !tO && ib > 0.6) {
        let e = Math.min(1, (ib - 0.6) / 0.4);
        let t = e * e * e * hub.SHELF_ROW_PITCH_WORLD * 2.25;
        rM.current.position.y += t;
        if ((0, hub.poseTermsWanted)()) {
          r7.current.boost = t;
        }
      }
      if (iT) {
        ic.current = rM.current.position.y;
      }
      let i2 = Math.abs(ib);
      let i5 = to((0, hub.scrollRotationProgress)(i2, hub.homeStackIsMobileLiveRef.current, ib > 0));
      if (rb && (iA || iG)) {
        i5 = Math.max(i5, to(Math.max(0, Math.min(1, a2.current))));
      }
      if (tg && (tO || tH > 0) && !rb && !isDetailOpen) {
        i5 = 0;
      }
      if (tb && tO && !isDetailOpen) {
        i5 = 0;
      }
      let i4 = Math.min(1, hub.SCROLL_ROTATION_MOMENTUM * tC(r.clock.elapsedTime));
      if (!isDetailOpen || !hub.bookOpenTransitionLiveRef.current.active || !hub.bookOpenTransitionLiveRef.current.returning || hub.bookOpenTransitionLiveRef.current.index !== index) {
        rK.current = G(rK.current, i5, i4);
      }
      n6.current.bsp = ib;
      n6.current.rowPitch = ar;
      let i3 = tX ? nV.current.remainingY(r.clock.elapsedTime * 1000) : 0;
      let i8 = ib + i3 / ar;
      if (i3 !== 0) {
        rK.current = Math.max(rK.current, to((0, hub.scrollRotationProgress)(Math.abs(i8), hub.homeStackIsMobileLiveRef.current, i8 > 0)));
      }
      if (hub.bookOpenTransitionLiveRef.current.active && hub.bookOpenTransitionLiveRef.current.index === index && !isDetailOpen) {
        rK.current = 0;
      }
      {
        let e = nr.current;
        let t = rK.current;
        nr.current = t;
        let r = Math.abs(t - e) < 0.2;
        if (e < 0.5 != t < 0.5 && r && stackMode !== "cart" && stackMode !== "spine") {
          (0, soundBridge.t)(0);
        }
      }
      let i6 = (lookInsideOpenProgressRef?.current ?? 0) > 0.001;
      if (i6 && coverBoneLagRadRef) {
        coverBoneLagRadRef.current.front = 0;
        coverBoneLagRadRef.current.back = 0;
      }
      let i7 = isActive && stackMode !== "cart" && stackMode !== "spine" && !i6 ? coverBoneLagRadRef?.current ?? {
        front: 0,
        back: 0
      } : {
        front: 0,
        back: 0
      };
      nn.current = G(nn.current, +(ib > 0), i4);
      if (i3 !== 0) {
        nn.current = +(i8 > 0);
      }
      rG.current.slerpQuaternions(eS, eM, nn.current);
      rk.current.slerpQuaternions(ek, rG.current, rK.current);
      let i9 = i7.front > 0.000001 || i7.back > 0.000001;
      if (!aA.current && (i9 || iT)) {
        aA.current = true;
        if (aN.front) {
          (0, S.l)(aN.front, () => {});
        }
        if (aN.back) {
          (0, S.l)(aN.back, () => {});
        }
        aD(true);
      }
      if (aA.current && aB.current === null && (0, S.F)(aN.front) && (0, S.F)(aN.back)) {
        aB.current = performance.now();
      }
      az.current = aB.current === null ? 0 : td(Math.min(1, (performance.now() - aB.current) / 1000));
      aE.current = i7.front * az.current;
      aC.current = i7.back * az.current;
      if (aT.current && !shelfPointerDown) {
        aj.current = true;
      }
      aT.current = shelfPointerDown;
      let le = detailHovered || coverflowPeekHovered;
      if (!le) {
        aj.current = false;
      }
      let lt = (isDetailOpen && detailBookIndex === index || coverflowPeekHovered && tO && !rb && t2.settled && t2.to === index) && le && stackMode !== "cart" && !shelfPointerDown && !productionViewerActive && !aj.current;
      let lr = (lookInsideOpenProgressRef?.current ?? 0) * hub.LOOK_INSIDE_FRONT_COVER_OPEN_RAD;
      let ln = lt ? Math.max(0, ee - lr) : 0;
      aF.current += (ln - aF.current) * 0.075;
      if (aF.current < 0.0001 && ln === 0) {
        aF.current = 0;
      }
      if (!tO && aQ.current !== null) {
        aQ.current = null;
        aJ.current = null;
        rZ.current.value = 0;
        rZ.current.vel.v = 0;
      }
      if (rb && (iA || iG)) {
        r$.current.copy(rk.current);
      } else if (tg && tO && !rb) {
        if (stackMode !== "cart") {
          eP.set(na.current.x, na.current.y, na.current.z);
          eE.copy(rk.current).multiply(eC.setFromEuler(eP));
        } else {
          if (aQ.current === null) {
            let e = new THREE.Quaternion().setFromEuler(new THREE.Euler(na.current.x, na.current.y, na.current.z));
            aQ.current = Math.abs(e.w) > 0.98 ? e_.clone() : e;
          }
          eE.copy(rk.current).multiply(aQ.current);
        }
        let e = to(tG);
        let t = (0, sceneMath.j)(0, 0.4, tK);
        let r = rJ.current ? Math.min(1, tj / tc) : Math.max(G(e, 1, aI), t);
        r$.current.slerpQuaternions(eE, ej, r);
        r1.current.w = r;
        r1.current.quat.copy(ej);
      } else if (tb && tO && !rb) {
        eF.copy(ek).multiply(e_);
        r$.current.slerpQuaternions(ej, eF, to(tA));
      } else if (ag.current > 0.01) {
        r$.current.slerpQuaternions(rk.current, ej, ag.current);
      } else {
        r$.current.copy(rk.current);
        let e = r0.current;
        if (tg && e.k > 0) {
          e.k *= Math.exp(Y * -12);
          if (e.k < 0.01) {
            e.k = 0;
          }
          let t = e.w * e.k;
          if (t > 0.0001) {
            eA.setFromEuler(eO.set(na.current.x, na.current.y, na.current.z));
            eT.copy(r$.current).multiply(eA).slerp(e.quat, t);
            r$.current.copy(eT.multiply(eA.invert()));
          }
        }
      }
      if (tE && rT.current) {
        r$.current.copy(rT.current.quaternion);
      } else if (stackMode === "cart" && cartLineCount > 0 && cartInShelf) {
        r$.current.slerp(eR, iE);
      }
      let la = 0;
      if (rW.current !== null && rU.current) {
        let e = rU.current;
        let t = e === "add" ? x.Z : x.a;
        let r = performance.now() - rW.current;
        if (r >= t) {
          rW.current = null;
          rU.current = null;
        } else if (!((lookInsideOpenProgressRef?.current ?? 0) > 0.1)) {
          la = (e === "add" ? 1 : -1) * td(r / t) * Math.PI * 2;
        }
      }
      let li = lookInsideOpenProgressRef?.current;
      let ll = li !== undefined ? Math.min(1, Math.max(0, li)) : 0;
      let lo = hub.frozenLookInsideLiveRef.current;
      let ls = lo.index === index && lo.value > 0.001;
      let lu = ls ? lo.value : ll;
      if (!ls && lu > 0.000001) {
        rB.current = hub.lookInsideReadingProgressLiveRef.current ?? lookInsideReadProgressRef?.current ?? 0.5;
      }
      let lc = ls ? rB.current : hub.lookInsideReadingProgressLiveRef.current ?? lookInsideReadProgressRef?.current ?? 0.5;
      rD.current = lu;
      let ld = lookInsidePageProgressRef ? Math.min(1, Math.max(0, lookInsidePageProgressRef.current ?? 0)) : 1;
      let lp = !isDetailOpen && (stackMode !== "cart" || rA.current === "slide") && !!lookInsidePortalMounted && lu > 0.000001;
      let lh = isDetailOpen && stackMode !== "cart" && (ls || detailBookIndex === index || lu > 0.000001 && aX.current !== null) || lp;
      let lf = lh && lu > 0.000001;
      aU.current.copy(r$.current);
      if (lf) {
        let e = lu < aV.current;
        if (aX.current === null || lu < 0.02 || lu > 0.9999 || lp || e) {
          if (aX.current === null) {
            aX.current = aU.current.clone();
          } else {
            aX.current.copy(aU.current);
          }
        }
        aY.current.copy(aX.current).slerp(tT, lu);
        rM.current.quaternion.copy(aY.current);
      } else if (lh && aX.current != null && lu <= 0.000001) {
        rM.current.quaternion.copy(aX.current);
      } else {
        rM.current.quaternion.copy(aU.current);
        if (aX.current !== null && lu <= 0.000001) {
          aX.current = null;
          aH.current = null;
        }
      }
      let lm = hub.bookOpenTransitionLiveRef.current;
      if (!lm.active || lm.index !== index) {
        nq.current = null;
        n0.current = null;
        n1.current.dir = 0;
        n1.current.lastY = null;
        if (!rb) {
          a5.current = null;
        }
      }
      if (lm.active && !isDetailOpen && stackMode !== "cart") {
        let e = Math.max(0, Math.min(1, lm.progress));
        if (index === lm.index) {
          let e = g.V + lm.landingFrac * hub.SHELF_ROW_PITCH_WORLD + nZ.current + (hub.homeStackIsMobileLiveRef.current ? tk(lm.landingFrac) : 0);
          let t = !lm.returning && hub.homeStackIsMobileLiveRef.current ? lm.landingExits : undefined;
          let n = 0;
          if (t) {
            let a = r.viewport.getCurrentViewport(r.camera, tr.set(0, 0, iM));
            n = t.slide * (a.height / 2 - e + hub.DETAIL_BOOK_EXIT_UP_CLEAR_WORLD);
            a5.current = {
              slide: t.slide,
              rot: t.rot
            };
          }
          let a = e + n;
          let l = Math.max(0, Math.min(1, lm.activeProgress));
          let o = Math.max(0, Math.min(1, lm.activeProgressY ?? lm.activeProgress));
          rM.current.position.x = G(rM.current.position.x, 0, l);
          let s = rM.current.position.y;
          if (lm.returning) {
            s = ij;
          }
          if (lm.returning) {
            if (nq.current == null) {
              n0.current = (n0.current ?? new THREE.Quaternion()).copy(nJ.current).multiply(tP.copy(ek).invert());
              nq.current = V - a;
            }
          } else {
            nq.current = null;
            n0.current = null;
          }
          let u = G(s, a + (nq.current ?? 0), o);
          if (lm.returning) {
            let e = a + (nq.current ?? 0);
            u = Math.min(Math.max(u, Math.min(e, s)), Math.max(e, s));
            let t = n1.current;
            if (t.dir === 0 && Math.abs(u - e) > 0.5) {
              t.dir = Math.sign(u - e);
            }
            if (t.dir !== 0 && t.lastY != null && o > 0 && (u - t.lastY) * t.dir < 0) {
              u = t.lastY;
            }
            t.lastY = u;
          }
          rM.current.position.y = u;
          rM.current.position.z = G(rM.current.position.z, hub.BROWSE_PLANE_Z, l);
          rM.current.quaternion.slerpQuaternions(ej, ek, l);
          if (n0.current) {
            rM.current.quaternion.premultiply(tI.slerpQuaternions(tL, n0.current, l));
          }
          rM.current.visible = true;
        } else {
          let t = e * e;
          let r = te(t, rv - lm.index);
          let n = eN[lm.index] ?? 0;
          let a = eN[rv] ?? 0;
          let i = as * 3744 * e7(rv - lm.index);
          rM.current.position.x += (a - n) * 0.1 * r;
          rM.current.position.y = G(ij, a_, t) - i * r;
          rM.current.visible = rM.current.position.y + 10.06 > -ad;
        }
      }
      let lg = isActive ? 1 : tC(r.clock.elapsedTime) * 0.12;
      if (lh) {
        let e = lu >= (aV.current ?? 0);
        let t = aH.current;
        if (lu > 0.000001 && aH.current === null) {
          aH.current = {
            x: na.current.x,
            y: na.current.y,
            z: na.current.z
          };
        } else if (aH.current !== null && lu > 0.000001 && lu < 0.02 && e) {
          aH.current.x = na.current.x;
          aH.current.y = na.current.y;
          aH.current.z = na.current.z;
        }
        if (aH.current !== null) {
          let e = aH.current;
          let t = hub.LOOK_INSIDE_BOOK_STACK_EULER_OFFSET_RAD;
          let r = (e, t) => e + eb(e, 0) * lu + t * lu;
          na.current.x = r(e.x, t.x);
          na.current.y = r(e.y, t.y);
          na.current.z = r(e.z, t.z);
          let n = Math.min(1, Math.max(0, lc + (ls ? 0 : hub.lookInsidePagePushLiveRef.current))) * ld;
          let a = hub.LOOK_INSIDE_FRONT_COVER_OPEN_RAD;
          let i = lu * a * (2 - n * 2);
          aE.current = Math.max(i7.front * az.current, i);
          aC.current = Math.max(i7.back * az.current, n * 2 * a);
          aP.current = 0;
          if (lu <= 0.000001) {
            aH.current = null;
            aX.current = null;
            aG.current = true;
          }
        }
        if (onLookInsideRotationSettled) {
          let e = aV.current;
          aV.current = lu;
          let r = e < 0.98 && lu >= 0.98;
          let n = e > 0.02 && lu <= 0.02;
          if (r || n) {
            onLookInsideRotationSettled(t ? {
              x: t.x,
              y: t.y
            } : {
              x: na.current.x,
              y: na.current.y
            });
          }
        }
      } else {
        aH.current = null;
        aX.current = null;
        aV.current = lu;
      }
      if (!lf || lf && lu <= 0.08) {
        if (aG.current) {
          aG.current = false;
        } else {
          let e = stackMode === "cart" && (cartLineCount > 0 && cartInShelf || tE);
          let r = e || tO;
          if (nj.current && !isDetailOpen) {
            nF.current = !nT.current * 0.45;
          }
          nj.current = isDetailOpen && detailBookIndex === index;
          nT.current = isDetailOpen && detailBookIndex === index && homeLookInside;
          if (nF.current > 0) {
            nF.current = Math.max(0, nF.current - Y);
            (0, b.J)();
          }
          let n = userRotation.x;
          let a = userRotation.y;
          let i = 0;
          if (r) {
            let t = 1 - (e ? iE : n9);
            n = eL.x + eb(eL.x, userRotation.x) * t;
            a = eL.y + eb(eL.y, userRotation.y) * t;
            i = eL.z + eb(eL.z, 0) * t;
          }
          let l = nF.current > 0 ? 1 - Math.exp(Y * -7) : r ? 1 : lg;
          if (hub.poseDebugLiveRef.current.enabled) {
            let t = r7.current;
            t.sy = na.current.y;
            t.sx = na.current.x;
            t.uy = userRotation.y;
            t.ty = a;
            t.rl = l;
            t.settle = nF.current;
            t.inCart = e;
            t.spinY = spinTargetRef?.current?.y ?? 0 / 0;
            t.uwTy = no.current.ty;
            t.has = no.current.has;
            t.velY = nl.current.y;
          }
          let o = tg && tO && !e && !rb;
          if (isActive && (!r || o)) {
            let e = nl.current;
            let t = no.current;
            let i = r ? undefined : spinTargetRef?.current;
            let l = i ? i.x : n;
            let o = i ? i.y : a;
            let s = t.tx;
            let u = t.ty;
            let c = t.has;
            if (t.has) {
              if (i && i.seq === t.seq) {
                t.tx += l - t.px;
                t.ty += o - t.py;
              } else {
                t.tx += eb(t.px, l);
                t.ty += eb(t.py, o);
              }
            } else {
              t.tx = na.current.x;
              t.ty = na.current.y;
              t.has = true;
            }
            t.px = l;
            t.py = o;
            t.seq = i ? i.seq : -1;
            let d = e => Math.max(-16, Math.min(16, e));
            let p = 480;
            let h = 42;
            if (shelfPointerDown) {
              let e = c && Y > 0 ? Math.hypot(t.tx - s, t.ty - u) / Y : 0;
              ns.current += (e - ns.current) * (1 - Math.exp(Y * -10));
              let r = Math.min(1, ns.current / 8);
              h = Math.sqrt(p = 900 + r * 2700 * r * (3 - r * 2)) * 2.2;
            } else {
              ns.current = 0;
            }
            let f = Math.ceil(Y / (shelfPointerDown ? ef : eh));
            let m = Y / f;
            for (let r = 0; r < f; r++) {
              let r = t.tx - na.current.x;
              let n = t.ty - na.current.y;
              e.x = d(e.x + (p * r - h * e.x) * m);
              e.y = d(e.y + (p * n - h * e.y) * m);
              na.current.x += e.x * m;
              na.current.y += e.y * m;
            }
            if (visibleRotVelRef) {
              visibleRotVelRef.current.x = e.x;
              visibleRotVelRef.current.y = e.y;
            }
            if (Math.abs(e.x) > 0.02 || Math.abs(e.y) > 0.02) {
              (0, b.J)();
            }
          } else {
            nl.current.x = 0;
            nl.current.y = 0;
            if (isActive && visibleRotVelRef) {
              visibleRotVelRef.current.x = 0;
              visibleRotVelRef.current.y = 0;
            }
            no.current.has = false;
            na.current.x += eb(na.current.x, n) * l;
            na.current.y += eb(na.current.y, a) * l;
          }
          if (!lh) {
            na.current.z = G(na.current.z, i, l);
          }
        }
      }
      if (index === tt) {
        let e = na.current.y;
        let t = nI.current === null ? 0 : e - nI.current;
        nI.current = e;
        if (shelfPointerDown) {
          n_.current = true;
        } else if (Math.abs(t) < 0.02) {
          n_.current = false;
        }
        if (shelfPointerDown || n_.current) {
          nL.current += Math.abs(t);
          let e = C.P * K;
          while (nL.current >= e) {
            nL.current -= e;
            (0, C.W)();
          }
        }
      }
      let lx = nu.current;
      if (lx) {
        let n = 1 - aL.current;
        let a = stackMode === "cart" ? 0 : tO && !rb ? tg ? 1 - aI * 0.75 : 0.25 : 1;
        let i = hub.bookOpenTransitionLiveRef.current;
        let l = a * n * (i.active && i.index === index && !isDetailOpen ? 1 - Math.max(0, Math.min(1, i.progress)) : 1) * (isActive || isDetailOpen && detailBookIndex === index ? 1 - iC : 1);
        let o = hub.homeStackPointerLiveRef.current;
        let s = o.x * 0.16 * l;
        let u = -(o.y * 0.1) * l;
        let c = 1 - Math.exp(Y * -4);
        ni.current.y += (s - ni.current.y) * c;
        ni.current.x += (u - ni.current.x) * c;
        if (tO) {
          let e = hub.bookOpenTransitionLiveRef.current;
          let r = e.active && e.index === index;
          let n = Math.max(0, Math.min(1, e.activeProgress));
          if (iT && homeLookInside) {
            aW.current = true;
          } else if (lu <= 0.000001) {
            aW.current = false;
          }
          let a = r ? n : iT && aW.current ? lu : isDetailOpen && detailBookIndex === index || nF.current > 0 ? 1 : 0;
          let i = tE ? 1 : stackMode === "cart" && cartInShelf ? G(a, 1, iE) : a;
          lx.rotation.set(ew(na.current.x) * i, ew(na.current.y) * i, ew(na.current.z) * i);
          ep.set(eL.x * i, eL.y * i, 0);
        } else {
          lx.rotation.set(na.current.x * n, na.current.y * n + ip.current, na.current.z * n);
          ep.set(eL.x * n, eL.y * n, 0);
        }
        r6.current.node = lx;
        r6.current.quaternion.setFromEuler(ep);
        let d = ni.current;
        if (Math.abs(d.x) > 0.000001 || Math.abs(d.y) > 0.000001) {
          let e = rM.current;
          if (e.parent) {
            e.parent.getWorldQuaternion(ec);
          } else {
            ec.identity();
          }
          ec.multiply(e.quaternion);
          ed.copy(ec).invert();
          es.setFromAxisAngle(eo, d.y).multiply(eu.setFromAxisAngle(el, d.x));
          es.premultiply(ed).multiply(ec);
          lx.quaternion.premultiply(es);
        }
        if (lh && lu > 0.000001) {
          let e = Math.min(1, Math.max(0, lc + (ls ? 0 : hub.lookInsidePagePushLiveRef.current)));
          let t = hub.LOOK_INSIDE_FACING_COUNTER_YAW_GAIN * (e * ld * 2 - 1) * lu;
          nh.current = (lookInsideExtraYawRadRef?.current ?? 0) + t;
          {
            let e = hub.homeStackIsMobileLiveRef.current ? hub.LOOK_INSIDE_BACK_PITCH_MOBILE_DEG : -(hub.LOOK_INSIDE_BACK_PITCH_RAD * 180) / Math.PI;
            let t = hub.homeStackIsMobileLiveRef.current ? 0 : hub.homeStackPointerLiveRef.current.y;
            let r = -((t >= 0 ? e - t * hub.LOOK_INSIDE_PITCH_UP_DELTA_DEG : e - t * hub.LOOK_INSIDE_PITCH_DOWN_DELTA_DEG) * Math.PI) / 180;
            nm.current += (r - nm.current) * (1 - Math.exp(-hub.LOOK_INSIDE_PITCH_MOUSE_EASE * Y));
          }
          nf.current = (lookInsideExtraPitchRadRef?.current ?? 0) + nm.current * lu;
        } else {
          nh.current = 0;
          nf.current = 0;
        }
        let p = stackMode === "cart" ? 0 : g.G;
        let h = (0, g.C)(config.material.material.thickness, p);
        if (lookInsideCollapseStack && !nz.current) {
          nB.current = nO.current >= 0 ? nO.current : Math.floor((stackedMeshCount - 1) / 2);
        }
        if (!lookInsideCollapseStack) {
          nB.current = -1;
        }
        nz.current = lookInsideCollapseStack;
        let f = Math.min(Math.floor(((tE ? nH : stackedMeshCount) - 1) / 2), Math.max(0, lx.children.length - 1));
        let m = lookInsideCollapseStack && nB.current >= 0 && nB.current < stackedMeshCount ? nB.current : f;
        let y = isDetailOpen && detailBookIndex === index;
        let w = lookInsideCollapseStack ? 0 : stackedMeshCount <= 1 || y || isActive || stackMode === "cart" && cartInShelf ? 1 : 0;
        let M = !lookInsideCollapseStack && stackedMeshCount > 1 && w === 0;
        let S = stackMode === "spine" && !rb && !tg;
        let E = stackMode === "cart" && cartReturning && cartInShelf && tO && !rb && (!tg || hub.spineSelectionLiveRef.current.settled || tF - catalogue.J >= 0.76);
        let C = tg && !rb && stackMode !== "cart" && tj > 0;
        let P = C ? Math.max(0, Math.min(1, (tF - catalogue.J) / 0.76)) : 0;
        let L = C ? to(P) : 0;
        let I = C ? (0, sceneMath.j)(0, 0.4, L) : 0;
        let _ = C ? (0, sceneMath.j)(0.12, 1, L) : 0;
        let j = _ >= 0.999;
        if (w === 1 || M) {
          aM.current = 1;
        } else {
          let e = lookInsideCollapseStack ? 1 - Math.exp(-(x.j * 3) * Y) : rt;
          aM.current = G(aM.current, 0, e);
        }
        let T = aM.current;
        let A = stackedMeshCount > aR.current;
        aR.current = stackedMeshCount;
        let O = lx.children.length;
        let z = O > 1 && nC.current <= 1 && (lx.children[0]?.userData.reveal ?? 1) >= 0.999;
        nC.current = O;
        if (M || A) {
          if (A) {
            (0, b.J)();
          }
        } else {
          let e = 1 - Math.exp(Y * -14);
          aS.current += (m - aS.current) * e;
          if (Math.abs(m - aS.current) < 0.001) {
            aS.current = m;
          } else {
            (0, b.J)();
          }
        }
        if (z) {
          aS.current = m;
        }
        if (at > 0 || C || S) {
          aS.current = m;
        }
        let H = aS.current;
        let X = h * T;
        let W = lx.children.length;
        let U = ng.current;
        let V = 0;
        let $ = 0;
        if (U.hasPrev && Y > 0.00001) {
          V = eb(U.x, na.current.x) / Y;
          $ = eb(U.y, na.current.y) / Y;
        }
        U.x = na.current.x;
        U.y = na.current.y;
        U.hasPrev = true;
        let K = true;
        for (let e = 0; e < W; e += 1) {
          let t = lx.children[e].userData.reveal;
          if (typeof t == "number" && t < 0.999) {
            K = false;
            break;
          }
        }
        let J = stackedMeshCount > 1 && K;
        let ee = J ? Math.max(-1, Math.min(1, V / 36)) : 0;
        let eh = J ? Math.max(-1, Math.min(1, $ / 36)) : 0;
        let ef = isActive || isDetailOpen && detailBookIndex === index;
        let eg = stackMode === "cart" ? !hub.solitaireCartModeLiveRef.current && cartHoverHighlightIndex === index : stackMode !== "spine" && stackedMeshCount > 1 && ef && (activeStackHovered || detailHovered);
        if (eg && stackedMeshCount > 1) {
          let e = hub.homeStackPointerLiveRef.current;
          let t = e.x - nD.current.x;
          let n = e.y - nD.current.y;
          if (t * t + n * n > 1e-8 || nO.current < 0) {
            nD.current.x = e.x;
            nD.current.y = e.y;
            let t = r.camera;
            et.copy(lx.matrixWorld).invert();
            Z.setFromMatrixPosition(t.matrixWorld).applyMatrix4(et);
            q.set(e.x, e.y, 0.5).unproject(t).applyMatrix4(et).sub(Z).normalize();
            let n = q.z !== 0 ? Z.x + q.x * (-Z.z / q.z) : Z.x;
            let a = -1;
            let i = Infinity;
            for (let e = 0; e < W; e += 1) {
              let t = lx.children[e];
              if (t.visible === false) {
                continue;
              }
              let r = Math.abs(t.position.x - n);
              if (r < i) {
                i = r;
                a = e;
              }
            }
            nO.current = a;
          }
        } else if (nO.current >= 0) {
          let e = hub.homeStackPointerLiveRef.current;
          let t = e.x - nD.current.x;
          let r = e.y - nD.current.y;
          if (t * t + r * r > 1e-8) {
            nO.current = -1;
          }
        }
        let ex = to(iZ);
        let ev = 0;
        let ey = false;
        let eM = 0;
        for (let e = 0; e < W; e += 1) {
          let t = lx.children[e];
          let n = e - m;
          let a = Math.abs(n);
          let i = nx.current[e];
          if (!i) {
            i = {
              spacingX: t.position.x,
              rx: 0,
              rxv: 0,
              ry: 0,
              ryv: 0,
              rz: 0,
              rzv: 0,
              px: 0,
              pxv: 0,
              py: 0,
              pyv: 0,
              hz: 0
            };
            nx.current[e] = i;
          }
          let l = tE || e >= stackedMeshCount;
          let o = l || stackedMeshCount <= 1 || e === m || !M && X > x.t;
          let s = M && e !== m && stackedMeshCount > 1;
          let u = !l && !s && o;
          let c = t.userData;
          let d = c.shown === true;
          let p = stackMode === "cart" && u && !d && typeof c.reveal == "number";
          let f = u && !d && (stackedMeshCount > 1 || p);
          let g = (e - H) * h * T;
          let y = Math.cos(na.current.y) >= 0 ? 1 : -1;
          let b = -eh * er * a;
          let w = -ee * en * a * y;
          let R = -eh * en * a * Math.sign(n) * y;
          let k = eh * 0.4 * a;
          let P = ee * 0.4 * a * Math.sign(n) * y;
          [i.rx, i.rxv] = em(i.rx, i.rxv, w, Y);
          [i.ry, i.ryv] = em(i.ry, i.ryv, b, Y);
          [i.rz, i.rzv] = em(i.rz, i.rzv, R, Y);
          [i.px, i.pxv] = em(i.px, i.pxv, k, Y);
          [i.py, i.pyv] = em(i.py, i.pyv, P, Y);
          let F = typeof c.reveal != "number";
          let A = typeof c.reveal == "number" ? c.reveal : 1;
          let O = Math.max(1, W - 1 - m, m);
          if (f) {
            A = p ? 1 - Math.sqrt(Math.max(0, 1 - A * A)) : 0;
            c.revDelay = p ? 0 : a * 0.05;
            c.adding = F && nE.current;
          } else if (!u && d) {
            c.revDelay = tE && W === 1 ? 0 : Math.max(0, O - a) * 0.05;
            c.adding = false;
          }
          if (z && stackedMeshCount > 1) {
            if (e === m) {
              A = 1;
              c.revDelay = 0;
            } else {
              A = 0;
              c.revDelay = a * 0.05;
            }
            c.adding = false;
          }
          let D = typeof c.revDelay == "number" ? c.revDelay : 0;
          if (stackedMeshCount <= 1 && u && stackMode !== "cart") {
            A = 1;
          } else if (D > 0) {
            c.revDelay = Math.max(0, D - Y);
          } else {
            A = u ? Math.min(1, A + Y / 0.4) : Math.max(0, A - Y * (lookInsideCollapseStack ? 3 : 1) / 0.4);
          }
          if (S && e !== m) {
            A = 0;
          }
          if (C && e !== m) {
            let e = typeof c.reveal == "number" ? c.reveal : 0;
            A = j || hub.spineSelectionLiveRef.current.settled ? Math.max(0, e - Y / 0.4) : Math.min(1, e + Y / 0.4);
          }
          if (A >= 0.999) {
            c.adding = false;
          }
          c.reveal = A;
          c.shown = u;
          if (tE) {
            eM = Math.max(eM, A);
          }
          if (e !== m) {
            ev += A;
          }
          if (A > 0.0008 && A < 0.999) {
            ey = true;
            nk.current = true;
          }
          let B = c.adding === true;
          let N = u ? 1 - (1 - A) * (1 - A) : A * A;
          let U = G((m - H) * h * T, g, B ? N : 0.5 + N * 0.5);
          let V = S && e === m;
          i.spacingX = f && !p || V ? U : G(i.spacingX, U, t5);
          t.position.x = i.spacingX + i.px;
          let $ = n !== 0 ? ex * (40 + a * 20) : 0;
          let K = n !== 0 ? I * (40 / 3 + a * 20 / 3) + _ * (40 + a * 20) : 0;
          let Z = !rb && n !== 0 && ib > 0.3 ? (ib - 0.3) * a * 3 * (C ? 1 - L : 1) : 0;
          t.position.y = i.py + (stackMode === "cart" ? 0 : $ + K + Z);
          let q = 0;
          if (stackMode === "cart") {
            q = 0;
          } else if (stackedMeshCount === 1) {
            q = +!!eg;
          } else if (eg) {
            let e = r.size.height > 0 ? r.size.width / r.size.height : 1;
            let n = Q.set(t.position.x, t.position.y, 0).applyMatrix4(lx.matrixWorld).project(r.camera);
            let a = hub.homeStackPointerLiveRef.current;
            let i = (a.x - n.x) * e;
            let l = a.y - n.y;
            q = Math.exp(-(i * i + l * l) / (x.N * 2 * x.N));
          }
          let J = u ? x.d * x.B * q : 0;
          i.hz += (J - i.hz) * (1 - Math.exp(Y * -12));
          if (J === 0 && Math.abs(i.hz) < 0.0001) {
            i.hz = 0;
          }
          t.position.z = i.hz;
          t.rotation.set(i.rx, i.ry, i.rz);
          let et = Math.pow(0.99, a);
          let ea = B ? et + (1 - et) * N : 0 + +N;
          let ei = E && e !== m ? iR : 1;
          t.scale.setScalar(ea * ei);
          t.visible = A > 0.0008 && ei > 0.0008;
          let el = t.children[0];
          let eo = el?.children[0];
          if (eo) {
            eo.rotation.set(0, la, 0);
          }
        }
        if (tE) {
          rj.current = eM * eM;
        }
        let eS = nx.current;
        let eR = e => Math.abs(Math.sin(eS[e]?.ry ?? 0));
        let ek = (e, t) => {
          let r = eS[e];
          let n = eS[t];
          let a = (eR(e) + eR(t)) * 2.6;
          if (!r || !n) {
            return a;
          }
          let i = Math.sin(r.ry);
          let l = Math.sin(n.ry);
          let o = Math.cos(r.ry) * Math.sin(r.rz);
          return Math.max(a, ea * Math.max(0, i - l) + ei * Math.abs(Math.cos(n.ry) * Math.sin(n.rz) - o) - (n.px - r.px));
        };
        let eE = 0;
        for (let e = m + 1; e < W; e += 1) {
          let t = lx.children[e];
          if (t) {
            eE += ek(e - 1, e);
            t.position.x += eE;
          }
        }
        let eC = 0;
        for (let e = Math.min(m - 1, W - 1); e >= 0; e -= 1) {
          let t = lx.children[e];
          if (t) {
            eC += ek(e, e + 1);
            t.position.x -= eC;
          }
        }
        if (tx === index) {
          let e = null;
          let t = -1;
          let r = [];
          for (let n = 0; n < W; n += 1) {
            let a = lx.children[n];
            let i = a.userData.reveal ?? 1;
            r.push(`${n}${n === m ? "*" : ""}:x=${a.position.x.toFixed(3)}:rev=${i.toFixed(2)}:${a.visible ? "V" : "-"}`);
            if (a.visible && i > 0.5 && e == null) {
              e = a.position.x;
              t = n;
            }
          }
          tv = `${stackMode} count=${stackedMeshCount} nCh=${W} primary=${m} halfStack=${H.toFixed(3)} spread=${T.toFixed(3)} step=${h.toFixed(3)} drawn=${t} drawnLocalX=${e == null ? "none" : e.toFixed(3)} | ${r.join(" ")}`;
        }
        if (nH > stackedMeshCount) {
          let e = true;
          for (let t = tE ? 0 : stackedMeshCount; t < W; t += 1) {
            let r = lx.children[t].userData.reveal;
            if (typeof r == "number" && r > 0.01) {
              e = false;
              break;
            }
          }
          if (e) {
            nX(stackedMeshCount);
          }
        }
        let eP = 1;
        if (stackMode !== "cart" && !cartInShelf && stackedMeshCount > 5) {
          eP = 1 - Math.min(1, (stackedMeshCount - 5) / 4) * 0;
        }
        eP = G(eP, 1, Math.max(ex, L));
        nN.current += (eP - nN.current) * 0.15;
        lx.scale.setScalar(nN.current);
        nE.current = W > 1 && ev > 0.01;
        if (ey || Math.abs(eP - nN.current) > 0.001) {
          (0, b.J)();
        }
      }
      let lv = (iT || iG) && iZ >= 0.98;
      if (stackMode !== "cart" && lv) {
        rM.current.visible = false;
      }
      if (cartRevealed) {
        am.current = true;
      }
      if (stackMode === "cart" && cartInShelf && !am.current) {
        rM.current.visible = false;
      }
      let ly = hub.bookOpenTransitionLiveRef.current;
      let lb = ly.active && ly.index === index;
      let lw = stackMode === "spine" ? hub.spineSelectionLiveRef.current.to === index : isActive;
      if (stackMode !== "cart" && !lv && (ly.active && !ly.returning ? lb : !lb && (lw || isDetailOpen && detailBookIndex === index))) {
        let e;
        rM.current.updateWorldMatrix(true, true);
        let t = rM.current.matrixWorld;
        let r = nk.current || lu > 0.001;
        if (nM.current === null) {
          nM.current = new THREE.Matrix4();
        }
        let n = nM.current;
        let a = nR.current && !r;
        if (a) {
          let e = t.elements;
          let r = n.elements;
          for (let t = 0; t < 16; t += 1) {
            if (e[t] !== r[t]) {
              a = false;
              break;
            }
          }
        }
        if (a) {
          e = nS.current;
        } else {
          if (hub.BOOK_STACK_SHADOW_CATCHER_USE_VERT_HEAT_IN_SHADOW) {
            (0, P.r)(rM.current);
          }
          let r = nu.current?.children?.[0] ?? rM.current;
          eg.setFromObject(r);
          let a = hub.BOOK_STACK_SHADOW_CATCHER_WORLD_PLANE_Z;
          let i = eg.min.z;
          let l = eg.max.z;
          e = hub.homeStackShadowReceiverTuningLiveRef.current.shadowBookPlaneDistanceMetric === "near_gap" ? l < a ? a - l : i > a ? i - a : 0 : Math.max(Math.abs(i - a), Math.abs(l - a));
          n.copy(t);
          nS.current = e;
          nR.current = true;
        }
        hub.homeStackActiveBookShadowPlaneDistanceLiveRef.current = {
          planeDeltaZ: e,
          valid: true,
          distTApplied: 0
        };
      }
      let lM = stackMode === "cart" || isDetailOpen || hub.homeLookInsideActiveLiveRef.current || stackMode !== "spine" || index === hub.spineSelectionLiveRef.current.to;
      if (aq.current && !isDetailOpen) {
        aZ.current = true;
      }
      aq.current = isDetailOpen;
      if (browseHoverIndex !== index) {
        aZ.current = false;
      }
      let lS = browseHoverIndex !== index || lM || aZ.current || tg && !(ag.current >= 0.99) ? 0 : J;
      aK.current += (lS - aK.current) * (1 - Math.exp(Y * -10));
      if (Math.abs(aK.current) < 0.01) {
        aK.current = 0;
      }
      if (!tE) {
        rM.current.position.z += aK.current;
      }
      rM.current.position.x += hub.sceneShiftXWorldLiveRef.current;
      if (stackMode === "cart" && cartLineCount > 0 && cartInShelf && !tE) {
        let e = r.viewport.getCurrentViewport(r.camera, tr.set(0, 0, hub.BROWSE_PLANE_Z));
        let t = r.size.width > 0 ? (0, g.o)(r.size.width) * e.width / r.size.width : 0;
        rM.current.position.x += iE * (0, g.H)(r.camera.position.x, r.camera.position.z, hub.sceneShiftXWorldLiveRef.current, rM.current.position.z, hub.BROWSE_PLANE_Z, t);
      }
      (0, I.o)(rM.current, nG.current, index, Y);
      let lR = r.clock.elapsedTime;
      let lk = M.t < 0 ? 0 : Math.min(0.05, Math.max(0, lR - M.t));
      M.t = lR;
      if (T != null) {
        if (!M.active) {
          M.active = true;
          M.value = T;
          M.vel.v = 0;
        }
        M.goal = T;
      } else if (M.active) {
        if (M.goal >= 0.5) {
          M.active = false;
        } else {
          M.goal = 0;
        }
      }
      if (M.active) {
        if (M.goal >= M.value || lk <= 0) {
          M.value = M.goal;
          M.vel.v = 0;
        } else {
          let e = hub.spineSelectionLiveRef.current.to;
          let t = (hub.spineSlotForIndex[rv] ?? rv) - (hub.spineSlotForIndex[e] ?? e);
          M.value = (0, sceneMath.I)(M.value, M.goal, M.vel, e6(t), lk);
        }
        if (T == null && M.value < 0.0001) {
          M.active = false;
        }
      }
      if (M.active) {
        let e = M.value;
        let t = r.viewport.getCurrentViewport(r.camera, tr.set(0, 0, rM.current.position.z));
        let n = Math.min(rM.current.position.y, -t.height / 2 - 20.12);
        rM.current.position.y = G(rM.current.position.y, n, e);
        if (e >= 1) {
          rM.current.visible = false;
        }
      }
      let lE = rF.current;
      if (stackMode === "cart" && cartInShelf && !cartReturning && lE.y != null && !lE.framed && iE < 0.999) {
        let e = cartEntry?.bookIndex != null && index < cartEntry.bookIndex ? 1 : -1;
        let n = (0, m.f)({
          book: rM.current,
          scene: r.scene,
          camera: r.camera,
          side: e,
          viewportHeight: r.size.height
        });
        if (n != null) {
          let t = lE.y + n / (1 - iE);
          let r = cartLineCenterY + hub.cartPanYLiveRef.current;
          let a = e > 0 ? Math.max(r, t) : Math.min(r, t);
          rM.current.position.y += (a - lE.y) * (1 - iE);
          lE.y = a;
          lE.framed = true;
        }
      }
      if (tx === index) {
        let e = nu.current;
        let t = null;
        if (e) {
          for (let r = 0; r < e.children.length; r += 1) {
            let n = e.children[r];
            let a = n.userData.reveal ?? 1;
            if (n.visible && a > 0.5) {
              n.updateWorldMatrix(true, false);
              t = ty.setFromMatrixPosition(n.matrixWorld).x;
              break;
            }
          }
        }
        console.log(`[copydbg] sp=${scrollProgressRef.current.toFixed(4)} worldX=${t == null ? "  none" : t.toFixed(3)} grpX=${rM.current.position.x.toFixed(3)} ${tv}`);
      }
      if (veiled) {
        c = "inactive";
        p = false;
      } else if (isDetailOpen && detailBookIndex === index) {
        c = "detail";
        p = true;
      } else if (stackMode === "cart" && cartInShelf && cartLineCount > 0) {
        c = "cart";
        p = true;
      } else if (H > 0.5 && stackMode !== "cart") {
        c = "browse";
        p = true;
      } else if ((isDetailOpen || stackMode === "cart") && (stackMode !== "spine" || isDetailOpen)) {
        c = "inactive";
        p = false;
      } else {
        c = "browse";
        p = true;
      }
      let lC = p || L.o.current;
      let lP = L.d.current;
      let lL = lP !== nv.current;
      let lI = c !== ny.current;
      nb.current += 1;
      let l_ = index === hub.spineSelectionLiveRef.current.to && hub.spineRowReleasedLiveRef.current && hub.spineRowAssembleLiveRef.current < 0.999;
      let lF = L.R.current && (stackMode !== "spine" || index !== hub.spineSelectionLiveRef.current.to) && !l_;
      if (lF) {
        nw.current = true;
      }
      let lj = !lF && nw.current && (nb.current + index) % 3 == 0;
      if (lj) {
        nw.current = false;
      }
      let lT = lj || !lF && (nb.current + index * 3) % 10 == 0;
      let lA = stackMode === "spine" && (0, hub.spineCoverflowAnimating)() > 0;
      let lO = c === "detail" && iT && iC > 0;
      let lD = lO && hub.homeStackIsMobileLiveRef.current;
      let lB = lC && (lL || lI || lT || lA || lD || l_);
      if (lC) {
        if (lB) {
          let e;
          if (tO) {
            let t = (0, hub.spineCoverflowZ)(r9.current, n9);
            e = (0, L.s)(rM.current, r.camera, r.gl.domElement, [ai + t]);
          } else if (c === "cart") {
            let t = nu.current;
            let n = [];
            if (t) {
              for (let e = 0; e < t.children.length; e++) {
                n[e] = t.children[e].position.z;
                t.children[e].position.z = 0;
              }
            }
            e = (0, L.E)(rM.current, r.camera, r.gl.domElement);
            if (t) {
              for (let e = 0; e < t.children.length; e++) {
                t.children[e].position.z = n[e];
              }
            }
          } else {
            e = (0, L.E)(rM.current, r.camera, r.gl.domElement);
          }
          if (e) {
            let {
              leftPx,
              topPx,
              widthPx,
              heightPx
            } = e;
            if (c === "detail") {
              topPx -= 40;
              heightPx += 40;
            }
            if (lO && iC > 0.5) {
              let e = hub.lookInsideReadFrameLiveRef.current;
              if (e) {
                let t = Math.min(leftPx, e.box.left);
                let l = Math.max(leftPx + widthPx, e.box.right);
                let o = Math.min(topPx, e.box.top);
                let s = Math.max(topPx + heightPx, e.box.bottom);
                leftPx = t;
                widthPx = l - t;
                topPx = o;
                heightPx = s - o;
              }
            }
            L.i.current.set(index, {
              index,
              kind: c,
              leftPx,
              topPx,
              widthPx,
              heightPx,
              interactive: p,
              spineRow: stackMode === "spine"
            });
            nv.current = lP;
            ny.current = c;
          }
        }
      } else {
        L.i.current.delete(index);
      }
    }
    let rm = false;
    if (rM.current) {
      if (hub.solitaireCartModeLiveRef.current && stackMode === "cart" && cartInShelf && cartLineCount > 0) {
        if ((performance.now() - hub.solitaireStartTimeLiveRef.current) / 1000 < index * y.B) {
          rM.current.visible = false;
          aw.current = true;
          (0, b.J)();
        } else {
          let e = (0, y.q)(ab.current, index, cartLineCenterY, Y);
          rM.current.position.set(e.x, e.y, (0, y.e)(e, hub.BROWSE_PLANE_Z + cartStackFitZ));
          rM.current.rotation.set(y.t, y.z + (0, y.k)(index), y.i);
          rM.current.scale.setScalar(y.m);
          rM.current.visible = true;
          rm = true;
          let r = nu.current;
          if (r) {
            for (let e = 0; e < r.children.length; e++) {
              r.children[e].visible = e === 0;
            }
          }
          aw.current = true;
          (0, b.J)();
        }
      } else if (aw.current) {
        let e = nu.current;
        if (e) {
          for (let t = 0; t < e.children.length; t++) {
            e.children[t].visible = true;
          }
        }
        aw.current = false;
        (0, y.A)(ab.current, index, cartLineCenterY);
        ab.current.started = false;
        (0, b.J)();
      }
    }
    if ($ !== 0) {
      rM.current.position.y += $;
      n$.current = $;
    }
    {
      let e = rM.current.position;
      let r = r4.current;
      let a = hub.BOOK_MAX_MOVE_PER_FRAME_WORLD * Math.max(1, n / (1 / 60));
      if (!rM.current.visible || rm || ay.current) {
        if (r.pos) {
          r.pos.copy(e);
        } else {
          r.pos = e.clone();
        }
        r.refused = 0;
      } else if (r.pos) {
        let n = e.distanceTo(r.pos);
        if (a8.current) {
          a8.current = false;
          r.pos.copy(e);
          r.refused = 0;
        } else if (index < catalogue.t && stackMode !== "spine" && !rb && n > a && e.y > r.pos.y) {
          let t = a / n;
          e.set(r.pos.x + (e.x - r.pos.x) * t, r.pos.y + (e.y - r.pos.y) * t, r.pos.z + (e.z - r.pos.z) * t);
          r.pos.copy(e);
          r.refused = 0;
          (0, b.J)();
        } else if (r.refused >= 1 || n <= a) {
          r.pos.copy(e);
          r.refused = 0;
        } else {
          r.refused += 1;
          e.copy(r.pos);
        }
      } else {
        r.pos = e.clone();
      }
    }
    let rg = tX ? rM.current.getWorldPosition(n8.current).project(r.camera).y : undefined;
    let rx = 0;
    let rw = hub.detailSectionTopsLiveRef.current?.[index];
    if (rb && stackMode !== "cart" && !hub.detailExitAnimatingLiveRef.current && !hub.bookOpenTransitionLiveRef.current.active && rw != null && rM.current.visible) {
      r3.current.hold = hub.pageTurnActiveLiveRef.current && isDetailOpen && detailBookIndex === index;
      let e = r8.current;
      let n = e.scale !== 1 || e.dx !== 0 || e.dy !== 0;
      if (n) {
        rM.current.scale.divideScalar(e.scale);
        rM.current.position.x -= e.dx;
        rM.current.position.y -= e.dy;
      }
      let a = rM.current.position.y;
      (0, d.q)(rM.current, r.camera, r.gl.domElement, rw - (0, p.j)(), r3.current, r6.current);
      rx = rM.current.position.y - a;
      if (n) {
        rM.current.scale.multiplyScalar(e.scale);
        rM.current.position.x += e.dx;
        rM.current.position.y += e.dy;
        rM.current.updateWorldMatrix(false, true);
      }
      if (!rM.current.visible) {
        av.current = true;
        L.i.current.delete(index);
      }
    }
    let rY = nV.current.update(rM.current, r.camera, r.gl.domElement, ai && !as && nY.current, tX, r.clock.elapsedTime * 1000, rg, n7, detailBookIndex === index);
    if (rY) {
      (0, b.J)();
    }
    if (rY || !rM.current.visible) {
      L.i.current.delete(index);
      ny.current = null;
    }
    if (isDetailOpen && detailBookIndex === index) {
      let e = hub.detailBookRestLiveRef.current;
      let r = rM.current;
      tj.copy(r.quaternion);
      let n = nu.current;
      if (n) {
        tj.multiply(n.quaternion);
      }
      let a = a$.current;
      let i = e.index !== index || !r.visible || rY || a.pos.distanceToSquared(r.position) > 0.0001 || 1 - Math.abs(a.quat.dot(tj)) > 1e-7;
      a.pos.copy(r.position);
      a.quat.copy(tj);
      e.index = index;
      e.visible = r.visible;
      if (i) {
        e.movedAtMs = performance.now();
      }
    }
    {
      let e = hub.poseDebugLiveRef.current;
      if (e.enabled && (e.indices.length === 0 || e.indices.includes(index)) && e.samples.length < hub.POSE_DEBUG_MAX_SAMPLES) {
        let n;
        let a = rM.current.quaternion;
        let i = Math.acos(Math.min(1, Math.abs(a.w))) * 2 * 180 / Math.PI;
        t_.setFromQuaternion(a, "XYZ");
        let l = 180 / Math.PI;
        let o = t_.x * l;
        let s = t_.y * l;
        let u = t_.z * l;
        tF.copy(a);
        let c = nu.current;
        if (c) {
          tF.multiply(c.quaternion);
        }
        t_.setFromQuaternion(tF, "XYZ");
        let h = r7.current;
        e.samples.push({
          t: r.clock.elapsedTime,
          i: index,
          x: rM.current.position.x,
          y: rM.current.position.y,
          z: rM.current.position.z,
          angDeg: i,
          rx: o,
          ry: s,
          rz: u,
          cx: t_.x * l,
          cy: t_.y * l,
          cz: t_.z * l,
          mode: h.mode,
          rotT: h.rotT,
          rawRotT: h.rawRotT,
          shelf: h.shelf,
          isLF: h.isLF,
          spineB: h.spineB,
          xBlend: h.xBlend,
          selfT: h.selfT,
          joinT: h.joinT,
          asmT: h.asmT,
          nby: h.nby,
          exitA: h.exitA,
          bsp: h.bsp,
          boost: h.boost,
          scroll: scrollProgressRef.current,
          vis: rM.current.visible,
          act: hub.bookOpenTransitionLiveRef.current.active,
          ret: hub.bookOpenTransitionLiveRef.current.returning,
          apY: hub.bookOpenTransitionLiveRef.current.activeProgressY,
          ...(n = rM.current.visible && nu.current ? (0, d.B)(nu.current, r.camera, r.gl.domElement.getBoundingClientRect()) : null, {
            topPx: n?.top ?? null,
            botPx: n?.bottom ?? null
          }),
          bnd: rx,
          ent: nV.current.debugState(),
          rel: true,
          aIdx: isActive,
          dIdx: detailBookIndex,
          pin: (0, p.n)(),
          sx: hub.sceneShiftXWorldLiveRef.current,
          sprog: r7.current.sprog,
          dbg: {
            cbt: +h.cbt.toFixed(3),
            clb: h.clb,
            ep: h.ep,
            ma: h.ma,
            sy: +h.sy.toFixed(3),
            sx: +h.sx.toFixed(3),
            uy: +h.uy.toFixed(3),
            ty: +h.ty.toFixed(3),
            rl: +h.rl.toFixed(3),
            settle: +h.settle.toFixed(3),
            inCart: h.inCart,
            spinY: +h.spinY.toFixed(3),
            uwTy: +h.uwTy.toFixed(3),
            has: h.has,
            velY: +h.velY.toFixed(2),
            blkY: c ? +c.rotation.y.toFixed(3) : null,
            blkX: c ? +c.rotation.x.toFixed(3) : null,
            df: +(1 - aL.current).toFixed(3)
          },
          sdy: n$.current,
          exA: hub.detailExitAnimatingLiveRef.current
        });
      }
    }
    {
      let r = hub.bookJumpDebugLiveRef.current;
      if (r.enabled && (r.indices.length === 0 || r.indices.includes(index))) {
        let n = nu.current?.children?.[0] ?? rM.current;
        n.updateWorldMatrix(true, false);
        n.matrixWorld.decompose(tp, th, tf);
        let a = tp.x;
        let i = tp.y;
        let l = tp.z;
        let o = th.x;
        let s = th.y;
        let u = th.z;
        let c = th.w;
        let d = r2.current;
        let p = r7.current;
        if (index === (r.indices.length ? Math.min(...r.indices) : 0)) {
          tg += 1;
        }
        if (d.has && rM.current.visible) {
          let t = Math.hypot(a - d.px, i - d.py, l - d.pz);
          let n = tb(o, s, u, c, d.qx, d.qy, d.qz, d.qw);
          if (r.trace && (t > r.traceEps || n > r.traceEps)) {
            tm.setFromQuaternion(th, "XYZ");
            let e = 180 / Math.PI;
            let o = t > r.posThreshold || n > r.rotThresholdDeg;
            let s = `[lf] f${tg} sp=${scrollProgressRef.current.toFixed(4)} ${p.mode} y=${i.toFixed(3)} dy=${i - d.py >= 0 ? "+" : ""}${(i - d.py).toFixed(3)} z=${l.toFixed(2)} dz=${l - d.pz >= 0 ? "+" : ""}${(l - d.pz).toFixed(2)} x=${a.toFixed(2)} dx=${a - d.px >= 0 ? "+" : ""}${(a - d.px).toFixed(2)} rot=(${(tm.x * e).toFixed(1)},${(tm.y * e).toFixed(1)},${(tm.z * e).toFixed(1)}) dRot=${n.toFixed(2)}deg | rotT=${p.rotT.toFixed(3)} raw=${p.rawRotT.toFixed(3)} spineB=${p.spineB.toFixed(3)} xBl=${p.xBlend.toFixed(3)} joinT=${p.joinT.toFixed(3)} selfT=${p.selfT.toFixed(3)} asmT=${p.asmT.toFixed(3)} nby=${p.nby.toFixed(3)} exitEase=${p.exitA} | bpy=${p.bpy.toFixed(3)} cny=${p.cny.toFixed(3)} liDrop=${p.liDrop.toFixed(3)} oyl=${p.oyl.toFixed(3)} liP=${p.liP.toFixed(3)} sprog=${p.sprog.toFixed(3)} pfy=${p.pfy.toFixed(4)} pitch=${p.pitch.toFixed(3)}${o ? "   <<<< JUMP" : ""}`;
            console.log(s);
            r.events.push(s);
          }
          if (t > r.posThreshold || n > r.rotThresholdDeg) {
            tm.setFromQuaternion(th, "XYZ");
            let o = 180 / Math.PI;
            let s = `[bookjump] f${tg} shelf${p.shelf}${p.isLF ? "(last-featured)" : ""} id=${config.id} |dpos|=${t.toFixed(2)} d=(${(a - d.px).toFixed(2)},${(i - d.py).toFixed(2)},${(l - d.pz).toFixed(2)}) |drot|=${n.toFixed(1)}deg | scroll=${scrollProgressRef.current.toFixed(4)} mode=${p.mode} rotT=${p.rotT.toFixed(3)} spineB=${p.spineB.toFixed(2)} xBl=${p.xBlend.toFixed(2)} joinT=${p.joinT.toFixed(3)} selfT=${p.selfT.toFixed(3)} asmT=${p.asmT.toFixed(3)} | world pos=(${a.toFixed(2)},${i.toFixed(2)},${l.toFixed(2)}) rot=(${(tm.x * o).toFixed(1)},${(tm.y * o).toFixed(1)},${(tm.z * o).toFixed(1)}) | nby=${p.nby.toFixed(2)} exitEase=${p.exitA} bsp=${p.bsp.toFixed(3)} boost=${p.boost.toFixed(2)} | bpy=${p.bpy.toFixed(3)} cny=${p.cny.toFixed(3)} liDrop=${p.liDrop.toFixed(3)} oyl=${p.oyl.toFixed(3)} liP=${p.liP.toFixed(3)} sprog=${p.sprog.toFixed(3)} pfy=${p.pfy.toFixed(4)} pitch=${p.pitch.toFixed(3)}`;
            console.log(s);
            r.events.push(s);
            r5.current = {
              left: r.recoveryFrames,
              px: d.px,
              py: d.py,
              pz: d.pz,
              qx: d.qx,
              qy: d.qy,
              qz: d.qz,
              qw: d.qw,
              jumpPos: t,
              jumpRot: n,
              frame: tg
            };
          } else if (r5.current) {
            let e = r5.current;
            e.left -= 1;
            if (e.left <= 0) {
              let t = Math.hypot(a - e.px, i - e.py, l - e.pz);
              let n = tb(o, s, u, c, e.qx, e.qy, e.qz, e.qw);
              let d = e.jumpPos > 0.000001 ? Math.max(0, (1 - t / e.jumpPos) * 100) : 100;
              let h = e.jumpRot > 0.000001 ? Math.max(0, (1 - n / e.jumpRot) * 100) : 100;
              console.log(`[bookjump]   ^ f${e.frame} shelf${p.shelf}: after ${r.recoveryFrames}f it gave back ${d.toFixed(0)}% of the position and ${h.toFixed(0)}% of the rotation (residual ${t.toFixed(2)} units / ${n.toFixed(1)}deg) -> ${d > 60 || h > 60 ? "SPIKE (came back)" : "STEP (stayed)"}`);
              r5.current = null;
            }
          }
        }
        d.has = true;
        d.px = a;
        d.py = i;
        d.pz = l;
        d.qx = o;
        d.qy = s;
        d.qz = u;
        d.qw = c;
      }
    }
  }, {
    after: () => {
      let e = rM.current;
      if (e) {
        if (e.visible && a1.current === false) {
          (0, debugScroll.l)("books.visibleFlip");
          (0, debugScroll.T)("books.lastVisibleFlip", index);
        }
        a1.current = e.visible;
        if (!(Math.abs(index - debugScroll.$.current.activeIndex) > 1)) {
          (0, debugScroll.T)("book.y", e.position.y, index);
          (0, debugScroll.T)("book.x", e.position.x, index);
          (0, debugScroll.T)("book.z", e.position.z, index);
          (0, debugScroll.T)("book.rotY", e.rotation.y, index);
          (0, debugScroll.T)("book.rotX", e.rotation.x, index);
          if (index === catalogue.J) {
            (0, debugScroll.T)("tadse.carryK", r0.current.k);
            (0, debugScroll.T)("tadse.gapYaw", (0, hub.spineSlotYaw)(catalogue.J));
            (0, debugScroll.T)("tadse.footprintYaw", hub.lastFeaturedFootprintYawLiveRef.current);
          }
          (0, debugScroll.T)("book.scale", e.scale.x, index);
          (0, debugScroll.T)("book.visible", e.visible, index);
          (0, debugScroll.T)("book.spineProg", a0.current, index);
        }
      }
    }
  });
  useFrame(ig, -1);
  useFrame(e => {
    let r = nu.current ?? rM.current;
    if (!r || !(isDetailOpen ? detailBookIndex === index : isActive)) {
      return;
    }
    r.getWorldQuaternion(V);
    $.copy(Y).applyQuaternion(V).transformDirection(e.camera.matrixWorldInverse);
    let n = hub.focusBookCoverNormalLiveRef.current;
    n.x = $.x;
    n.y = $.y;
    n.z = $.z;
    n.bookIndex = index;
    n.frame += 1;
  }, -1);
  let ix = stackMode === "cart" && cartLineCount > 0 && cartInShelf;
  let iv = stackMode === "cart" && (cartNonCartSlideBlend ?? 0) >= 0.999 && (cartLineCount === 0 || !cartInShelf) ? g.v : 0;
  let iy = ix && rw >= 0.999 ? cartLineCenterY : -rv * hub.SHELF_ROW_PITCH_WORLD + (scrollProgressRef.current + (rv === introBookIndex ? hub.INTRO_SCROLL_OFFSET_START : 0)) * hub.SHELF_ROW_PITCH_WORLD + g.V;
  let ib = ix && rw >= 0.999 ? hub.BROWSE_PLANE_Z + cartStackFitZ : hub.BROWSE_PLANE_Z;
  let [iw] = useState(() => [iv, iy, ib]);
  return jsx("group", {
    ref: rM,
    position: iw,
    children: jsx("group", {
      ref: nd,
      scale: ad ? hub.MOBILE_BOOK_SCALE : 1,
      children: jsx("group", {
        ref: nu,
        children: config.zineFanBookIds ? jsx(W, {
          bookIds: config.zineFanBookIds,
          index,
          scrollProgressRef,
          bookRotRef: na,
          stackMode,
          onCoversReady: ae
        }) : Array.from({
          length: nH
        }).map((n, a) => {
          let i = a === stackedMeshCount - 1 && (isActive || isDetailOpen && detailBookIndex === index) && (hub.SHOW_BOOK_COVER_DIAGNOSTICS_HUD || coverDiagHudKb);
          return jsx("group", {
            children: jsx(l.b, {
              config: config.material,
              pageCount: config.pageCount,
              pageColor: config.pageColor,
              tintedLeaves: config.tintedLeaves,
              pageImages: stackMode === "cart" ? undefined : config.pageImages,
              stackThicknessPct: config.stackThicknessPct,
              buildStaticPageStack: ai && !as,
              staticStackCenterSpread: aO,
              wireframe: lookInsideWireframe,
              position: [0, 0, 0],
              rotation: [0, 0, 0],
              bookRotationX: 0,
              bookRotationY: 0,
              skipBookRotation: true,
              coverBoneOpenAxis: "y",
              coverBoneOpenPremultiplyOpen: true,
              frontCoverOpenRad: 0,
              frontCoverOpenRadRef: a === stackedMeshCount - 1 ? aE : undefined,
              frontCoverHoverRadRef: a === stackedMeshCount - 1 ? aF : undefined,
              backCoverOpenRadRef: a === 0 ? aC : undefined,
              spineTiltRadRef: a === stackedMeshCount - 1 ? aP : undefined,
              readingSpinYawRadRef: a === stackedMeshCount - 1 ? nh : undefined,
              readingSpinPitchRadRef: a === stackedMeshCount - 1 ? nf : undefined,
              invertBackCoverOpenDirection,
              coverBonePreview: false,
              ...(hub.BACK_COVER_HINGE_TUNING.openLocalAxis != null ? {
                backCoverBoneOpenLocalAxis: [hub.BACK_COVER_HINGE_TUNING.openLocalAxis[0], hub.BACK_COVER_HINGE_TUNING.openLocalAxis[1], hub.BACK_COVER_HINGE_TUNING.openLocalAxis[2]]
              } : {}),
              ...(hub.BACK_COVER_HINGE_TUNING.openAxis != null ? {
                backCoverBoneOpenAxis: hub.BACK_COVER_HINGE_TUNING.openAxis
              } : {}),
              ...(hub.BACK_COVER_HINGE_TUNING.premultiplyOpen !== undefined ? {
                backCoverBoneOpenPremultiplyOpen: hub.BACK_COVER_HINGE_TUNING.premultiplyOpen
              } : {}),
              backCoverOpenAngleSign: hub.BACK_COVER_HINGE_TUNING.deltaSign,
              pageStackCoupleToCovers: a === stackedMeshCount - 1 && (isActive || isDetailOpen && detailBookIndex === index),
              coverDiagnosticsHudVisible: i,
              coverDiagnosticsSnapshotOutRef,
              lookInsideOpenProgressRef: a === 0 ? rD : undefined,
              onPages2HostForLookInside: a === 0 ? onPages2HostForLookInside : undefined,
              lookInsidePortalMounted: a === 0 && lookInsidePortalMounted,
              onLoaded: a === 0 ? onReady : undefined,
              deferTextures,
              bookTexPriority,
              onCoverApplied: n9,
              onCoverLoaded,
              deferLoadReady: nW,
              deferApplyReady: aa,
              coverResident: !as,
              shelfPointerDown,
              coverFlapStackCoupleRef: a === 0 ? coverFlapStackCoupleRef : undefined
            })
          }, a);
        })
      })
    })
  });
});
export function m2449$(name) {
  switch (name) {
    case "U":
      return tA;
    case "I":
      return tw;
    case "d":
      return eJ;
    case "h":
      return e0;
    case "j":
      return eQ;
  }
  return undefined;
}
export const m2449 = __ns(m2449$);
