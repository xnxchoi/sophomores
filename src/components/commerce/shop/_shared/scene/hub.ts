// @ts-nocheck -- mechanical port of stripe.press module 50016 (the live-ref hub), unminified with webcrack; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import * as m67168 from "./catalogue";
import * as m87736 from "./scene-math";
import * as m54990 from "./scene-flags";
import * as m63913 from "./sound-bridge";

let t;
let n;
let r;
let o;
let i;
var a = m67168;
var s = m87736;
var _ = m54990;
var u = m63913;
let l = {
  shadowReceiverBlurTexels: 1.69,
  shadowReceiverNoiseTexels: 5,
  shadowBookPlaneDistanceMetric: "far_extent",
  shadowBookDistUseManualT: false,
  shadowBookDistManualT: 0.5,
  shadowBookPlaneNearWorld: 2,
  shadowBookPlaneFarWorld: 36,
  shadowBookDistBlurNearMul: 1,
  shadowBookDistBlurScale: 2.25,
  shadowBookDistOpacityFade: 0.875
};
let c = {
  current: {
    ...l
  }
};
let d = {
  bias: -0.00004,
  normalBias: 0.0165,
  radius: 3.2,
  mapSize: 2048,
  cameraNear: 1,
  cameraFar: 275,
  penumbra: 0.94
};
let f = {
  current: {
    ...d
  }
};
let p = Math.PI * 28 / 180;
let h = -(Math.PI * 90 / 180);
let S = Math.PI / 2;
let O = Math.PI * -22 / 180;
let m = Math.PI * 90 / 180;
let v = [0.71, -0.02, 0.7];
let A = "pressLookInsideProgress";
function E() {
  try {
    let e = JSON.parse(window.localStorage.getItem(A) || "{}");
    if (e && typeof e == "object") {
      return e;
    } else {
      return {};
    }
  } catch {
    return {};
  }
}
function T(e) {
  let t = E()[e];
  if (typeof t == "number" && Number.isFinite(t)) {
    return t;
  } else {
    return null;
  }
}
let I = {
  current: null
};
let L = {
  current: {
    x: v[0],
    y: v[1],
    z: v[2]
  }
};
let R = Math.PI * 80 / 180;
let g = Math.PI * 120 / 180;
let P = {
  stiffness: 18,
  damping: 7,
  curveMul: 1,
  rotationFollow: 1,
  dragCurl: 2,
  tipFold: 1,
  maxRotMul: 1,
  maxRotMulClosed: 0.7,
  curlCap: 0.7,
  curlSatMul: 1
};
let w = {
  current: {
    ...P
  }
};
let y = {
  dragCurlRad: 7.02,
  dragCurlPower: 0.86,
  foldTiltDeg: 31.5,
  pivotU: 0.74,
  pivotV: 0.5,
  span: 32.4,
  stretch: 0,
  easeDrag: 0.14,
  hoverFrac: 0.14
};
let M = {
  current: {
    ...y
  }
};
let D = {
  firstX: 0,
  firstY: 0,
  firstZ: 0,
  centerX: 0,
  centerY: 0,
  centerZ: 0,
  lastX: 0,
  lastY: 0,
  lastZ: 0
};
let x = {
  current: {
    ...D
  }
};
let N = {
  thicknessPct: 0.69881,
  leftZShiftStacks: 0,
  bookStackThicknessPct: 0.632022,
  curlFrontPower: 3.481001,
  curlEndReverse: 0.089355,
  curlReversePower: 1.991211,
  curlFlop: 0.6,
  tipFlopRad: 1.6,
  tipFlopFromU: 0.5,
  tipFlopFalloff: 1,
  tipFlopBand: 0.28,
  pageCurlFrontPower: 4,
  stackCurlFrontPower: 4,
  nestGapMul: 2.223722,
  fanShearGain: 0.169922,
  fanPower: 1,
  curlStretchGain: 0,
  curlSweepMaxDeg: 205.349254,
  thinCurlEase: 0,
  foreTaperDeg: 60,
  thinHeadStart: 0.38,
  thinTurnStart: 0.015,
  thinTurnEnd: 0.13,
  thinRampStart: 0.6,
  thinFrontRelax: 0
};
let b = {
  current: {
    ...N
  }
};
let C = new Set();
let k = {
  curlWidth: 0.25,
  curlFrontBias: 1,
  curlOvershoot: 1.4,
  curlReadingFade: 1
};
let F = {
  current: {
    ...k
  }
};
let B = {
  xDeg: 0,
  yDeg: 0,
  zDeg: 0,
  reverseX: false,
  reverseY: false,
  reverseZ: false,
  offsetXPW: 0,
  offsetYPW: 0,
  offsetZPW: 0
};
let H = {
  current: {
    ...B
  }
};
let K = {
  ambientColor: 16777215,
  ambientIntensity: 0.83,
  keyColor: 11774882,
  keyIntensity: 3.61,
  keyPositionX: -2.4,
  keyPositionY: 3.5,
  keyPositionZ: 9.9,
  sunColor: 11446183,
  sunIntensity: 2.63,
  sunPositionX: 22.5,
  sunPositionY: 33.5,
  sunPositionZ: 6.8,
  spotColor: 16775899,
  spotIntensity: 0.5,
  spotAngle: 0.36,
  spotPositionX: 24,
  spotPositionY: 5.4,
  spotPositionZ: 1,
  shadowFrustumHalf: 62.1,
  shadowCameraNear: 0.001,
  shadowCameraFar: 256.8,
  shadowBias: -0.00253,
  shadowNormalBias: 0.0165,
  shadowRadius: 6,
  shadowMapSize: 2048
};
let W = {
  ambientColor: 14535604,
  ambientIntensity: 0.58,
  keyColor: 16628056,
  keyIntensity: 1.77,
  keyPositionX: -35.8,
  keyPositionY: 26,
  keyPositionZ: 41.4,
  sunColor: 14090236,
  sunIntensity: 2.33,
  sunPositionX: -4.5,
  sunPositionY: -4.5,
  sunPositionZ: 7.5,
  spotColor: 16775899,
  spotIntensity: 0.79,
  spotAngle: 0.36,
  spotPositionX: 24,
  spotPositionY: 5.4,
  spotPositionZ: 1,
  shadowFrustumHalf: 66.1,
  shadowCameraNear: 0.001,
  shadowCameraFar: 280,
  shadowBias: -0.006,
  shadowNormalBias: 0.0387,
  shadowRadius: 10.44,
  shadowMapSize: 2048
};
let G = {
  ambientColor: 13616308,
  ambientIntensity: 0.55,
  keyColor: 16771272,
  keyIntensity: 1.03,
  keyPositionX: -7.9,
  keyPositionY: 25.4,
  keyPositionZ: 11.1,
  sunColor: 14090236,
  sunIntensity: 1.6,
  sunPositionX: 5.9,
  sunPositionY: -6.9,
  sunPositionZ: 6.7,
  spotColor: 16775899,
  spotIntensity: 2.28,
  spotAngle: 0.22,
  spotPositionX: 0,
  spotPositionY: 5.4,
  spotPositionZ: 1,
  shadowFrustumHalf: 66.1,
  shadowCameraNear: 0.001,
  shadowCameraFar: 280,
  shadowBias: -0.00123,
  shadowNormalBias: 0.0387,
  shadowRadius: 10.44,
  shadowMapSize: 2048
};
let U = {
  current: {
    ...W
  }
};
let V = {
  current: {
    ...G
  }
};
let X = {
  ...K,
  keyIntensity: 2.51,
  keyPositionX: -4.6,
  keyPositionY: 0.8,
  keyPositionZ: 9.6,
  sunIntensity: 3.5,
  sunPositionX: 9.5,
  sunPositionY: 5.9,
  sunPositionZ: 5.7,
  shadowFrustumHalf: 75
};
let Y = {
  current: {
    ...X
  }
};
let z = {
  current: 250
};
{
  let e = Number(new URLSearchParams(window.location.search).get("texsettle"));
  if (Number.isFinite(e) && e > 0) {
    z.current = e;
  }
}
let Z = {
  current: false
};
let q = new Set();
let $ = {
  current: new Set()
};
let Q = {
  current: false
};
let J = new Set();
let j = {
  current: {
    index: -1,
    visible: false,
    movedAtMs: 0
  }
};
let ee = {
  ...K,
  ambientColor: 8355194,
  ambientIntensity: 1.4,
  keyColor: 16381680,
  keyIntensity: 1.41,
  keyPositionX: 9.4,
  keyPositionY: 4.6,
  keyPositionZ: 4.3,
  sunColor: 16119807,
  sunIntensity: 1.4,
  sunPositionX: -15,
  sunPositionY: -15,
  sunPositionZ: 39.7,
  shadowFrustumHalf: 51.9,
  shadowCameraNear: 0.001,
  shadowCameraFar: 256.8,
  shadowBias: -0.00118,
  shadowNormalBias: 0.0401,
  shadowRadius: 9.74,
  shadowMapSize: 2048
};
let et = {
  ...K,
  ambientColor: 922396,
  ambientIntensity: 0.28,
  keyColor: 12374271,
  keyIntensity: 2.35,
  keyPositionX: -6.5,
  keyPositionY: 9.2,
  keyPositionZ: 6.5,
  sunColor: 2766160,
  sunIntensity: 0.85,
  spotColor: 12374271,
  spotIntensity: 0.55
};
let en = {
  enabled: false,
  intensityAmount: 0.22,
  positionAmount: 1.6,
  speed: 0.16
};
let er = {
  current: {
    ...en
  }
};
let eo = {
  amount: 0,
  ease: 0.06,
  pivotX: 0.11,
  pivotY: -1.32,
  pivotZ: -36.13
};
let ei = {
  current: {
    ...eo
  }
};
let ea = {
  current: false
};
function es(e) {
  if (ea.current) {
    return Math.min(e, 512);
  } else {
    return e;
  }
}
let e_ = {
  current: {
    to: a.J,
    lastStepMs: 0,
    nonce: 0,
    settled: false
  }
};
let eu = {
  current: 0
};
let el = {
  current: false
};
// Spine-row order. Theirs moves the last floor((n - 2J - 1) / 2) books to the front so the last featured book J sits mid-row,
// which only works with n >= 2J + 1 books. As a rotation that puts J at floor((n - 1) / 2) for any n: the same order as theirs
// when n >= 2J + 1, and J still mid-row with fewer books (our change 9 to their code).
t = a.I.length;
n = a.J;
r = ((n - Math.floor((t - 1) / 2)) % t + t) % t;
let ec = Array.from({
  length: t
}, (e, o) => (o + r) % t);
let ed = (() => {
  let e = Array(ec.length);
  for (let t = 0; t < ec.length; t++) {
    e[ec[t]] = t;
  }
  return e;
})();
let ef = {
  current: []
};
let ep = {
  current: null
};
let eh = {
  t: -1
};
let eS = {
  current: {
    value: 0,
    vel: {
      v: 0
    },
    t: -1,
    primed: false,
    settleRequested: false,
    settle: null,
    target: 0
  }
};
let eO = [];
let em = {
  value: 0,
  vel: {
    v: 0
  }
};
let ev = false;
let eA = false;
function eE(e, t, n) {
  let r = e_.current;
  let o = Math.max(0, Math.min(t - 1, Math.round(e)));
  if (o === r.to) {
    return false;
  }
  let i = performance.now();
  return (!!n?.force || !(i - r.lastStepMs < 150)) && (r.to = o, r.lastStepMs = i, r.nonce += 1, eJ(), r.settled = true, i - eI >= eT && (eI = i, (0, u.G)(0.6, "cover", {
    gainMul: 3
  }), (0, u.t)(0)), true);
}
let eT = 70;
let eI = -Infinity;
let eL = {
  pending: 0,
  count: 0
};
let eR = {
  current: false
};
function eg() {
  if (eL.pending === 0 || eL.count <= 0) {
    return false;
  }
  let e = eL.pending > 0 ? 1 : -1;
  let t = (ed[e_.current.to] ?? 0) + e;
  if (t < 0 || t >= ec.length) {
    eL.pending = 0;
    return false;
  }
  let n = eE(ec[t], eL.count);
  if (n) {
    eL.pending -= e;
  }
  return n;
}
let eP = {
  current: {
    offset: 0,
    dragging: false,
    t: -1,
    stepsLeft: Infinity,
    curve: false,
    travel: 0,
    committed: 0,
    origin: 0,
    costs: [],
    level: 0,
    levelMs: 0,
    speed: 0,
    peakSinceBook: 0,
    logBase: 0,
    logBooksBase: 0,
    startSel: -1
  }
};
let ew = {
  current: 60
};
let ey = {
  current: []
};
let eM = {
  current: 3
};
let eD = {
  current: 115
};
let ex = {
  current: 1200
};
let eN = {
  current: 0.6
};
let eb = 2 / 0.30000000000000004;
let eC = {
  now: () => performance.now()
};
function ek(e) {
  let t = Math.max(1, eD.current);
  let n = Math.max(1, ex.current);
  let r = Math.max(0, e);
  if (r <= 1) {
    return t * (n / t) ** r;
  } else {
    return n * Math.max(eB, eF ** (r - 1));
  }
}
let eF = 0.75;
let eB = 0.5;
let eH = {
  current: {
    entries: [],
    version: 0,
    nextId: 1
  }
};
function eK(e, t) {
  let n = eH.current;
  if (t === "resume" && n.entries.length > 0) {
    n.entries[n.entries.length - 1].endMs = null;
  } else if (t) {
    n.entries.push({
      id: n.nextId++,
      startMs: performance.now(),
      endMs: null,
      travel: 0,
      peak: 0,
      books: 0,
      marks: [],
      nextAt: ek(0)
    });
    if (n.entries.length > 60) {
      n.entries.shift();
    }
  }
  let r = n.entries[n.entries.length - 1];
  if (r) {
    e(r);
    n.version += 1;
  }
}
let eW = {
  current: {
    endMs: -Infinity,
    sel: -1,
    partial: 0
  }
};
function eG() {
  eW.current = {
    endMs: -Infinity,
    sel: -1,
    partial: 0
  };
}
function eU(e) {
  let t = ey.current;
  let n = e_.current.to;
  let r = ed[n];
  if (r == null) {
    return null;
  }
  let o = r + e;
  if (o < 0 || o >= ec.length) {
    return null;
  }
  let i = t[n];
  let a = t[ec[o]];
  if (i == null || a == null) {
    return null;
  } else {
    return Math.abs(a - i);
  }
}
function eV() {
  let e = eP.current.offset;
  if (e === 0) {
    return 0;
  }
  let t = e < 0 ? 1 : -1;
  let n = eU(t);
  if (n != null && n > 0) {
    return t * Math.min(1, Math.abs(e) / n);
  } else {
    return 0;
  }
}
function eX(e) {
  let t = ew.current;
  if (!(t > 0)) {
    return 0;
  }
  let n = eU(e);
  if ((n == null ? Infinity : n * t) >= 56) {
    return 1 / t;
  } else {
    return n / 56;
  }
}
function eY(e) {
  let t = eP.current;
  if (t.stepsLeft <= 0) {
    return false;
  }
  let n = eU(e);
  return n != null && !!eE(ec[(ed[e_.current.to] ?? 0) + e], ec.length, {
    force: true
  }) && (t.offset += e * n, t.stepsLeft -= 1, true);
}
function ez(e = 0.55) {
  let t = eP.current;
  for (let n = 0; n < 32 && t.offset !== 0; n += 1) {
    let n = t.offset < 0 ? 1 : -1;
    let r = eU(n);
    if (r == null) {
      t.offset = 0;
      return false;
    }
    if (Math.abs(t.offset) < r * e || !eY(n)) {
      break;
    }
  }
  return true;
}
function eZ(e) {
  let t = eP.current;
  let n = Math.sign(t.committed + e) !== 0 && Math.abs(t.committed + e) > Math.abs(t.committed);
  return (!n || !(t.stepsLeft <= 0)) && eU(e) != null && !!eE(ec[(ed[e_.current.to] ?? 0) + e], ec.length, {
    force: true
  }) && (t.committed += e, n && (t.stepsLeft -= 1), true);
}
function eq(e = 0, t) {
  let n = eP.current;
  if (!n.dragging) {
    return;
  }
  n.dragging = false;
  let r = n.travel < 0 ? 1 : n.travel > 0 ? -1 : 0;
  if (n.curve) {
    eK(e => {
      e.endMs = performance.now();
      e.books = n.logBooksBase + n.committed;
      e.momentumCut = !!t?.momentumCut;
    });
    let e = -n.travel;
    let r = Math.sign(n.committed);
    let o = t?.momentumCut || t?.restart ? 0 : r === 0 ? e - n.origin : r * Math.max(0, (e - n.origin) * r);
    eW.current = {
      endMs: eC.now(),
      sel: e_.current.to,
      partial: o
    };
  } else {
    let t = Math.abs(e) > 250;
    let o = e_.current.to;
    if (t) {
      let t = e < 0 ? 1 : -1;
      let r = e * eX(t) * 0.15;
      let o = eU(t);
      n.offset += o == null ? r : Math.sign(r) * Math.min(Math.abs(r), o * eM.current);
    }
    ez(0.5);
    let i = n.offset !== 0 && Math.sign(n.offset) === Math.sign(e);
    if (t && i && e_.current.to === o) {
      eY(e < 0 ? 1 : -1);
    }
    if (r !== 0 && e_.current.to === n.startSel && n.offset !== 0 && (n.offset < 0 ? 1 : -1) === r) {
      let e = eU(r);
      if (e != null && Math.abs(n.offset) >= e * e$) {
        eY(r);
      }
    }
  }
  n.offset = 0;
  eS.current.settleRequested = true;
}
let e$ = 0.25;
let eQ = {
  current: {
    startMs: -1
  }
};
function eJ() {
  let e = eQ.current;
  if (!(e.startMs < 0)) {
    e.startMs = -1;
    if (!eP.current.dragging) {
      eP.current.offset = 0;
    }
  }
}
let ej = {
  current: null
};
let e0 = Math.PI / 180;
let e1 = [{
  x: 7,
  y: -2.5,
  z: 12.6,
  rx: 0,
  ry: e0 * 114,
  rz: 0
}, {
  x: 5.1,
  y: 4.4,
  z: 17.3,
  rx: e0 * -29,
  ry: e0 * 17,
  rz: +e0
}, {
  x: 8.2,
  y: -1.2,
  z: 14.3,
  rx: e0 * 15,
  ry: e0 * 111,
  rz: e0 * 50
}, {
  x: 8.3,
  y: -0.5,
  z: 26.2,
  rx: e0 * -78,
  ry: e0 * 87,
  rz: e0 * -145
}];
let e2 = {
  current: e1.map(e => ({
    ...e
  }))
};
let e5 = {
  current: false
};
let e3 = {
  current: {
    active: false,
    index: -1,
    progress: 0,
    activeProgress: 0,
    activeProgressY: 0,
    returning: false,
    landingFrac: 0
  }
};
let e6 = {
  current: {
    enabled: false,
    indices: [],
    samples: []
  }
};
let e4 = {
  current: {
    enabled: false,
    indices: [],
    posThreshold: 1.2,
    rotThresholdDeg: 6,
    recoveryFrames: 24,
    events: [],
    trace: false,
    traceEps: 0.002
  }
};
let e8 = {
  current: {
    ...K
  }
};
let e9 = {
  ...K,
  ambientColor: 16777215,
  ambientIntensity: 0.75,
  keyColor: 16772059,
  keyIntensity: 4.5,
  keyPositionX: -2.7,
  keyPositionY: 3.6,
  keyPositionZ: 22.6,
  sunColor: 15070463,
  sunIntensity: 2.62,
  sunPositionX: 1.4,
  sunPositionY: 1.7,
  sunPositionZ: -1.4,
  shadowMapSize: 1024,
  shadowFrustumHalf: 40,
  shadowCameraNear: 18,
  shadowCameraFar: 96,
  shadowBias: -0.000224,
  shadowNormalBias: 0.006
};
let e7 = {
  current: {
    ...e9
  }
};
let te = {
  pitchDeg: 0,
  yFrac: 0.01,
  zFrac: -3,
  opacity: 0.16,
  colorHex: 657937,
  blurRadius: 4.4,
  grain: 0.24
};
let tt = {
  current: {
    ...te
  }
};
let tn = {
  current: {
    ...ee
  }
};
let tr = {
  current: false
};
let to = {
  current: {
    valid: false,
    keyAim: [0, 0, 0],
    keyPos: [0, 0, 0],
    keyTarget: [0, 0, 0],
    keyColor: 0,
    keyIntensity: 0,
    sunPos: [0, 0, 0],
    sunColor: 0,
    sunIntensity: 0,
    spotPos: [0, 0, 0],
    spotGoal: [0, 0, 0],
    spotTarget: [0, 0, 0],
    spotColor: 0,
    spotIntensity: 0,
    spotAngle: 0,
    ambientColor: 0,
    ambientIntensity: 0,
    darkBlend: 0,
    lookInsideBlend: 0
  }
};
let ti = {
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0
};
let ta = ["browse", "coverflow", "details", "lookInside", "cart"];
let ts = {
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0
};
let t_ = {
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0
};
let tu = {
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0
};
let tl = {
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0
};
let tc = {
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0
};
let td = {
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0
};
let tf = {
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0
};
let tp = {
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0
};
let th = {
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0
};
let tS = {
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0
};
let tO = {
  browse: {
    all: ts,
    active: t_
  },
  coverflow: {
    all: tu,
    active: tl
  },
  details: {
    all: tc,
    active: td
  },
  lookInside: {
    all: tf,
    active: tp
  },
  cart: {
    all: th,
    active: tS
  }
};
let tm = {
  current: {
    ...ti
  }
};
let tv = {
  current: Object.fromEntries(ta.map(e => [e, {
    all: {
      ...tO[e].all
    },
    active: {
      ...tO[e].active
    }
  }]))
};
function tA() {
  return {
    browse: {
      name: "browse",
      label: "Browse",
      constName: "HOME_STACK_LIGHTS_TUNING_DEFAULT",
      ref: e8,
      base: K
    },
    dark: {
      name: "dark",
      label: "Dark",
      constName: "HOME_STACK_LIGHTS_DARK_TUNING",
      ref: U,
      base: W
    },
    lookInside: {
      name: "lookInside",
      label: "Look inside",
      constName: "HOME_STACK_LIGHTS_LOOK_INSIDE_TUNING",
      ref: tn,
      base: ee
    },
    darkLookInside: {
      name: "darkLookInside",
      label: "Dark look inside",
      constName: "HOME_STACK_LIGHTS_DARK_LOOK_INSIDE_TUNING",
      ref: V,
      base: G
    }
  };
}
let tE = new Set();
let tT = {
  shininess: 12.5,
  reflectiveness: 0.39,
  specularR: 0.59,
  specularG: 0.63,
  specularB: 0.62,
  bumpScale: 0.0505,
  shadowGrain: 0.116,
  physicsPageBookMatchedMapsEnabled: false,
  physicsPageCustomDepthPassEnabled: true
};
let tI = {
  current: {
    ...tT
  }
};
let tL = {
  scale: 0.29,
  intensity: 0.39,
  variation: 1.87,
  colorR: 0.6,
  colorG: 0.52,
  colorB: 0.69
};
let tR = {
  current: {
    ...tL
  }
};
let tg = {
  pageDarken: 0
};
let tP = {
  current: {
    ...tg
  }
};
let tw = {
  passes: 2,
  blurMul: 0.6,
  colorLight: 16777215
};
let ty = {
  current: {
    ...tw
  }
};
function tM(e, t, n) {
  let r = Math.floor(e * 6);
  let o = e * 6 - r;
  let i = n * (1 - t);
  let a = n * (1 - o * t);
  let s = n * (1 - (1 - o) * t);
  switch ((r % 6 + 6) % 6) {
    case 0:
      return [n, s, i];
    case 1:
      return [a, n, i];
    case 2:
      return [i, n, s];
    case 3:
      return [i, a, n];
    case 4:
      return [s, i, n];
    default:
      return [n, i, a];
  }
}
let tD = a.J;
let tx = a.K + 1;
let tN = {
  current: {
    cleared: new Set(),
    queue: [],
    lastDripMs: 0,
    seeded: false
  }
};
let tb = [{
  vh: 800,
  px: 180
}, {
  vh: 1000,
  px: 80
}, {
  vh: 1100,
  px: 20
}, {
  vh: 1300,
  px: 86
}];
let tC = {
  current: {
    depth: 0.47,
    width: 0.18,
    center: 0.55
  }
};
let tk = new Float64Array(257);
let tF = Math.sqrt(Math.PI);
function tB(e = tC.current.width) {
  return Math.max(0.0001, e) * tF;
}
function tH() {
  let {
    depth: e,
    width: t,
    center: n
  } = tC.current;
  let r = tB(t);
  let o = t => {
    let o = Math.abs(t - n) / r;
    let i = Math.max(0.02, 1 - e * (o >= 1 ? 0 : (1 + Math.cos(Math.PI * o)) * 0.5));
    if (t > n) {
      return +i;
    } else {
      return i;
    }
  };
  tk[0] = 0;
  for (let e = 1; e <= 256; e += 1) {
    let t = (e - 1) / 256;
    let n = e / 256;
    tk[e] = tk[e - 1] + (o(t) + o(n)) * 0.5 / 256;
  }
  let i = tk[256] || 1;
  for (let e = 0; e <= 256; e += 1) {
    tk[e] /= i;
  }
}
tH();
let tK = {
  current: new Set()
};
let tW = {
  current: {
    valid: false,
    lock: false,
    t: -1,
    seatBottomPx: 0,
    edges: [{
      seatBottomPx: 0,
      pxPerWorld: 0
    }, {
      seatBottomPx: 0,
      pxPerWorld: 0
    }],
    topEdges: [{
      seatTopPx: 0,
      pxPerWorld: 0
    }, {
      seatTopPx: 0,
      pxPerWorld: 0
    }],
    exitTarget: 0
  }
};
let tG = {
  current: new Map()
};

const __x0 = R;
export { __x0 as BACK_COVER_FLAP_BACK_MAX_RAD };
const __x1 = true;
export { __x1 as BACK_COVER_FLAP_LIMIT_INVERT };
const __x2 = 1.5;
export { __x2 as BACK_COVER_FLAP_MAGNITUDE_MUL };
const __x3 = {
  openAxis: null,
  openLocalAxis: null,
  premultiplyOpen: undefined,
  deltaSign: -1
};
export { __x3 as BACK_COVER_HINGE_TUNING };
const __x4 = false;
export { __x4 as BACK_COVER_OPEN_DIRECTION_INVERT };
const __x5 = 3.25;
export { __x5 as BOOK_BLINN_SPECULAR_SOFTEN_SPREAD };
const __x6 = 4;
export { __x6 as BOOK_MAX_MOVE_PER_FRAME_WORLD };
const __x7 = 200;
export { __x7 as BOOK_OPEN_ACTIVE_DELAY_MS };
const __x8 = 520;
export { __x8 as BOOK_OPEN_BG_REVEAL_MS };
const __x9 = 300;
export { __x9 as BOOK_OPEN_BG_REVEAL_START_MS };
const __x10 = 600;
export { __x10 as BOOK_OPEN_BOOKS_MOVE_MS };
const __x11 = 250;
export { __x11 as BOOK_OPEN_CONTENT_FADE_MS };
const __x12 = tO;
export { __x12 as BOOK_POSE_OFFSETS };
const __x13 = t_;
export { __x13 as BOOK_POSE_OFFSET_BROWSE_ACTIVE };
const __x14 = ts;
export { __x14 as BOOK_POSE_OFFSET_BROWSE_ALL };
const __x15 = tS;
export { __x15 as BOOK_POSE_OFFSET_CART_ACTIVE };
const __x16 = th;
export { __x16 as BOOK_POSE_OFFSET_CART_ALL };
const __x17 = {
  browse: {
    all: "BOOK_POSE_OFFSET_BROWSE_ALL",
    active: "BOOK_POSE_OFFSET_BROWSE_ACTIVE"
  },
  coverflow: {
    all: "BOOK_POSE_OFFSET_COVERFLOW_ALL",
    active: "BOOK_POSE_OFFSET_COVERFLOW_ACTIVE"
  },
  details: {
    all: "BOOK_POSE_OFFSET_DETAILS_ALL",
    active: "BOOK_POSE_OFFSET_DETAILS_ACTIVE"
  },
  lookInside: {
    all: "BOOK_POSE_OFFSET_LOOK_INSIDE_ALL",
    active: "BOOK_POSE_OFFSET_LOOK_INSIDE_ACTIVE"
  },
  cart: {
    all: "BOOK_POSE_OFFSET_CART_ALL",
    active: "BOOK_POSE_OFFSET_CART_ACTIVE"
  }
};
export { __x17 as BOOK_POSE_OFFSET_CONST_NAMES };
const __x18 = tl;
export { __x18 as BOOK_POSE_OFFSET_COVERFLOW_ACTIVE };
const __x19 = tu;
export { __x19 as BOOK_POSE_OFFSET_COVERFLOW_ALL };
const __x20 = td;
export { __x20 as BOOK_POSE_OFFSET_DETAILS_ACTIVE };
const __x21 = tc;
export { __x21 as BOOK_POSE_OFFSET_DETAILS_ALL };
const __x22 = tp;
export { __x22 as BOOK_POSE_OFFSET_LOOK_INSIDE_ACTIVE };
const __x23 = tf;
export { __x23 as BOOK_POSE_OFFSET_LOOK_INSIDE_ALL };
const __x24 = ta;
export { __x24 as BOOK_POSE_STATES };
const __x25 = {
  browse: "Browse",
  coverflow: "Coverflow",
  details: "Details",
  lookInside: "Look inside",
  cart: "Cart"
};
export { __x25 as BOOK_POSE_STATE_LABELS };
const __x26 = 220;
export { __x26 as BOOK_STACK_DEV_HUD_CLEAR_BOTTOM_ZONE_PX };
const __x27 = 120000;
export { __x27 as BOOK_STACK_DEV_HUD_Z_INDEX };
const __x28 = 2.25;
export { __x28 as BOOK_STACK_SHADOW_BOOK_DIST_BLUR_SCALE };
const __x29 = 0.875;
export { __x29 as BOOK_STACK_SHADOW_BOOK_DIST_OPACITY_FADE };
const __x30 = 36;
export { __x30 as BOOK_STACK_SHADOW_BOOK_PLANE_FAR };
const __x31 = 2;
export { __x31 as BOOK_STACK_SHADOW_BOOK_PLANE_NEAR };
const __x32 = 0;
export { __x32 as BOOK_STACK_SHADOW_CATCHER_CENTER_Y_BIAS };
const __x33 = 657938;
export { __x33 as BOOK_STACK_SHADOW_CATCHER_COLOR };
const __x34 = 0.855;
export { __x34 as BOOK_STACK_SHADOW_CATCHER_OPACITY };
const __x35 = 108.5 / 100.5 * 160;
export { __x35 as BOOK_STACK_SHADOW_CATCHER_PLANE_SIZE };
const __x36 = -54.5;
export { __x36 as BOOK_STACK_SHADOW_CATCHER_PLANE_Z };
const __x37 = false;
export { __x37 as BOOK_STACK_SHADOW_CATCHER_USE_VERT_HEAT_IN_SHADOW };
const __x38 = 88;
export { __x38 as BOOK_STACK_SHADOW_CATCHER_VERT_DIST_FAR };
const __x39 = 4;
export { __x39 as BOOK_STACK_SHADOW_CATCHER_VERT_DIST_NEAR };
const __x40 = -54.5;
export { __x40 as BOOK_STACK_SHADOW_CATCHER_WORLD_PLANE_Z };
const __x41 = 1.69;
export { __x41 as BOOK_STACK_SHADOW_RECEIVER_BLUR_TEXELS };
const __x42 = 5;
export { __x42 as BOOK_STACK_SHADOW_RECEIVER_NOISE_TEXELS };
const __x43 = 0.1;
export { __x43 as BOOK_STACK_SHADOW_TINT_FROM_BOOK };
const __x44 = 250;
export { __x44 as BOOK_TEX_APPLY_SETTLE_MS };
const __x45 = -36;
export { __x45 as BROWSE_PLANE_Z };
const __x46 = eo;
export { __x46 as CAMERA_PARALLAX_TUNING_DEFAULT };
const __x47 = ti;
export { __x47 as CAMERA_POSE_OFFSET };
const __x48 = 5;
export { __x48 as CART_REVEAL_ENTER_BELOW_WORLD };
const __x49 = 2500;
export { __x49 as CART_REVEAL_MAX_WAIT_MS };
const __x50 = 0.42;
export { __x50 as CART_REVEAL_RISE_S };
const __x51 = en;
export { __x51 as CLOUDS_TUNING_DEFAULT };
const __x52 = g;
export { __x52 as COVER_FLAP_INTERACTION_TUNE_DEV_CAP_RAD };
const __x53 = R;
export { __x53 as COVER_FLAP_OPEN_MAX_RAD };
const __x54 = 0.7;
export { __x54 as DESKTOP_BOOK_FOLLOW_MUL };
const __x55 = 40;
export { __x55 as DETAIL_BOOK_EXIT_UP_CLEAR_WORLD };
const __x56 = 150;
export { __x56 as DETAIL_BOOK_REST_HOLD_MS };
const __x57 = 640;
export { __x57 as DETAIL_EXIT_SLIDE_MS };
const __x58 = 54;
export { __x58 as DETAIL_PEER_OFFSET_X };
const __x59 = 8;
export { __x59 as DETAIL_PEER_OFFSET_Y };
const __x60 = -46;
export { __x60 as DETAIL_PEER_PLANE_Z };
const __x61 = 0.1;
export { __x61 as DETAIL_POSITION_LERP };
const __x62 = 0;
export { __x62 as DETAIL_SELECTED_BOOK_X };
const __x63 = false;
export { __x63 as FORCE_ALL_BOOKS_WIREFRAME };
const __x64 = e9;
export { __x64 as HAT_LIGHTS_TUNING_DEFAULT };
const __x65 = te;
export { __x65 as HAT_SHADOW_TUNING_DEFAULT };
const __x66 = G;
export { __x66 as HOME_STACK_LIGHTS_DARK_LOOK_INSIDE_TUNING };
const __x67 = W;
export { __x67 as HOME_STACK_LIGHTS_DARK_TUNING };
const __x68 = ee;
export { __x68 as HOME_STACK_LIGHTS_LOOK_INSIDE_TUNING };
const __x69 = et;
export { __x69 as HOME_STACK_LIGHTS_NIGHT_TUNING };
const __x70 = X;
export { __x70 as HOME_STACK_LIGHTS_SPINE_TUNING };
const __x71 = K;
export { __x71 as HOME_STACK_LIGHTS_TUNING_DEFAULT };
const __x72 = l;
export { __x72 as HOME_STACK_SHADOW_RECEIVER_TUNING_DEFAULT };
const __x73 = -1;
export { __x73 as INTRO_SCROLL_OFFSET_START };
const __x74 = 0.35 / 0.6;
export { __x74 as LAST_FEATURED_BG_LIFT_RAMP_PROGRESS };
const __x75 = 12.5;
export { __x75 as LOOK_INSIDE_BACK_PITCH_MOBILE_DEG };
const __x76 = O;
export { __x76 as LOOK_INSIDE_BACK_PITCH_RAD };
const __x77 = 0;
export { __x77 as LOOK_INSIDE_BOOK_CENTER_X_WORLD };
const __x78 = {
  x: 0,
  y: -Math.PI,
  z: 0
};
export { __x78 as LOOK_INSIDE_BOOK_STACK_EULER_OFFSET_RAD };
const __x79 = 1880;
export { __x79 as LOOK_INSIDE_CLOSE_MS };
const __x80 = 980;
export { __x80 as LOOK_INSIDE_COVER_MS };
const __x81 = D;
export { __x81 as LOOK_INSIDE_CREASE_PIN_DEFAULT };
const __x82 = h;
export { __x82 as LOOK_INSIDE_FACING_COUNTER_YAW_GAIN };
const __x83 = p;
export { __x83 as LOOK_INSIDE_FRONT_COVER_OPEN_RAD };
const __x84 = B;
export { __x84 as LOOK_INSIDE_LEFT_FLIP_DEFAULT };
const __x85 = 1100;
export { __x85 as LOOK_INSIDE_MS };
const __x86 = 650;
export { __x86 as LOOK_INSIDE_OPEN_DELAY_MS };
const __x87 = 1200;
export { __x87 as LOOK_INSIDE_OPEN_TEX_SAFETY_MS };
const __x88 = k;
export { __x88 as LOOK_INSIDE_PAGE_CURL_DEFAULT };
const __x89 = 900;
export { __x89 as LOOK_INSIDE_PAGE_MS };
const __x90 = 250;
export { __x90 as LOOK_INSIDE_PAGE_PREP_HOLD_MS };
const __x91 = 0.5;
export { __x91 as LOOK_INSIDE_PAGE_START_COVER_FRAC };
const __x92 = 0.07;
export { __x92 as LOOK_INSIDE_PAGE_WIDTH_EXTEND };
const __x93 = 0.9;
export { __x93 as LOOK_INSIDE_PHYSICS_PORTAL_BEND };
const __x94 = 0.393244;
export { __x94 as LOOK_INSIDE_PHYSICS_PORTAL_BEND_FALLOFF };
const __x95 = 2;
export { __x95 as LOOK_INSIDE_PHYSICS_PORTAL_CLOSE_HOLD_FRAMES };
const __x96 = 0.18;
export { __x96 as LOOK_INSIDE_PHYSICS_PORTAL_CURL_FALLOFF };
const __x97 = 0.48;
export { __x97 as LOOK_INSIDE_PHYSICS_PORTAL_CURL_STRENGTH };
const __x98 = 0.32839134;
export { __x98 as LOOK_INSIDE_PHYSICS_PORTAL_DAMPING };
const __x99 = 0.69;
export { __x99 as LOOK_INSIDE_PHYSICS_PORTAL_GRAVITY_MUL };
const __x100 = 7.530629;
export { __x100 as LOOK_INSIDE_PHYSICS_PORTAL_GROUND_OPEN_DEG };
const __x101 = v;
export { __x101 as LOOK_INSIDE_PHYSICS_PORTAL_OFFSET };
const __x102 = 0.96;
export { __x102 as LOOK_INSIDE_PHYSICS_PORTAL_PAGE_SCALE_X };
const __x103 = 1.07;
export { __x103 as LOOK_INSIDE_PHYSICS_PORTAL_PAGE_SCALE_Y };
const __x104 = m;
export { __x104 as LOOK_INSIDE_PHYSICS_PORTAL_ROT_Y_RAD };
const __x105 = 1;
export { __x105 as LOOK_INSIDE_PHYSICS_PORTAL_SCALE };
const __x106 = 13.511186;
export { __x106 as LOOK_INSIDE_PHYSICS_PORTAL_SPINE_ROT_DEG };
const __x107 = 0;
export { __x107 as LOOK_INSIDE_PHYSICS_PORTAL_STRETCH };
const __x108 = 0.45;
export { __x108 as LOOK_INSIDE_PHYSICS_PORTAL_TIP_FOLD_FALLOFF };
const __x109 = 1;
export { __x109 as LOOK_INSIDE_PHYSICS_PORTAL_TIP_FOLD_STRENGTH };
const __x110 = tT;
export { __x110 as LOOK_INSIDE_PHYSICS_SHADER_TUNING_DEFAULT };
const __x111 = 12;
export { __x111 as LOOK_INSIDE_PITCH_DOWN_DELTA_DEG };
const __x112 = 6;
export { __x112 as LOOK_INSIDE_PITCH_MOUSE_EASE };
const __x113 = 10;
export { __x113 as LOOK_INSIDE_PITCH_UP_DELTA_DEG };
const __x114 = [0, 0, 0.018];
export { __x114 as LOOK_INSIDE_PORTAL_PAGE_STACK_POSITION };
const __x115 = 0.038;
export { __x115 as LOOK_INSIDE_PORTAL_PAGE_STACK_SCALE };
const __x116 = 200;
export { __x116 as LOOK_INSIDE_PUSH_DELAY_MS };
const __x117 = 7;
export { __x117 as LOOK_INSIDE_PUSH_EASE };
const __x118 = 0.3;
export { __x118 as LOOK_INSIDE_PUSH_EDGE_CURL };
const __x119 = 4;
export { __x119 as LOOK_INSIDE_PUSH_EDGE_EASE_POWER };
const __x120 = 0.2;
export { __x120 as LOOK_INSIDE_PUSH_MAX_READING };
const __x121 = 0.3;
export { __x121 as LOOK_INSIDE_PUSH_MOUSEDOWN };
const __x122 = 0.18;
export { __x122 as LOOK_INSIDE_PUSH_SPINE_FALLOFF };
const __x123 = 24;
export { __x123 as LOOK_INSIDE_READ_AREA_BOTTOM_GAP_PX };
const __x124 = 88;
export { __x124 as LOOK_INSIDE_READ_AREA_TOP_PX };
const __x125 = 8;
export { __x125 as LOOK_INSIDE_READ_DRAG_SLOP_PX };
const __x126 = 6;
export { __x126 as LOOK_INSIDE_READ_EDGE_TOLERANCE_PX };
const __x127 = 250;
export { __x127 as LOOK_INSIDE_READ_OPEN_TRACK_RAMP_MS };
const __x128 = 0.96;
export { __x128 as LOOK_INSIDE_READ_PAGE_FIT_FRAC };
const __x129 = 3;
export { __x129 as LOOK_INSIDE_READ_PAGE_FIT_ZOOM_CAP };
const __x130 = 300;
export { __x130 as LOOK_INSIDE_READ_PAGE_HOLD_MS };
const __x131 = 0.18;
export { __x131 as LOOK_INSIDE_READ_PAGE_SNAP_LOOKAHEAD_S };
const __x132 = 2;
export { __x132 as LOOK_INSIDE_READ_PAGE_ZOOM_MAX_MULT };
const __x133 = 0.25;
export { __x133 as LOOK_INSIDE_READ_PAN_ONSCREEN_FRAC };
const __x134 = 0.28;
export { __x134 as LOOK_INSIDE_READ_PAN_RUBBER };
const __x135 = 0.35;
export { __x135 as LOOK_INSIDE_READ_SIDE_PUSH_FULL_AT };
const __x136 = 0.8;
export { __x136 as LOOK_INSIDE_READ_SIDE_PUSH_TO };
const __x137 = 1.1;
export { __x137 as LOOK_INSIDE_READ_SPREAD_FIT_SLACK };
const __x138 = 0.75;
export { __x138 as LOOK_INSIDE_READ_SPRING_DAMPING };
const __x139 = 140;
export { __x139 as LOOK_INSIDE_READ_SPRING_STIFFNESS };
const __x140 = 2;
export { __x140 as LOOK_INSIDE_READ_ZOOM_MAX };
const __x141 = 0.5;
export { __x141 as LOOK_INSIDE_READ_ZOOM_MIN };
const __x142 = 0.35;
export { __x142 as LOOK_INSIDE_READ_ZOOM_RUBBER };
const __x143 = 0.0015;
export { __x143 as LOOK_INSIDE_STACK_COVER_CLEAR_IN };
const __x144 = 0.08;
export { __x144 as LOOK_INSIDE_STACK_COVER_CLEAR_OUT_FROM };
const __x145 = 0.16;
export { __x145 as LOOK_INSIDE_STACK_COVER_CLEAR_OUT_TO };
const __x146 = 0.02;
export { __x146 as LOOK_INSIDE_STACK_COVER_CLEAR_X };
const __x147 = S;
export { __x147 as LOOK_INSIDE_STACK_READING_YAW_RAD };
const __x148 = 0.03;
export { __x148 as LOOK_INSIDE_STACK_SPINE_OUT_Z };
const __x149 = N;
export { __x149 as LOOK_INSIDE_STACK_TUNE_DEFAULT };
const __x150 = 0.765625;
export { __x150 as LOOK_INSIDE_STACK_X_OFFSET };
const __x151 = 1.8;
export { __x151 as MOBILE_BOOK_ASSET_BUILD_WINDOW };
const __x152 = 3.5;
export { __x152 as MOBILE_BOOK_ASSET_EVICT_WINDOW };
const __x153 = 0.77;
export { __x153 as MOBILE_BOOK_SCALE };
const __x154 = 0.95;
export { __x154 as MOBILE_COVERFLOW_SLOT_SCALE };
const __x155 = 0.9328;
export { __x155 as MOBILE_DETAIL_BOOK_SCALE };
const __x156 = 0.18;
export { __x156 as MOBILE_DETAIL_BOOK_SHRINK_TAU_SEC };
const __x157 = 512;
export { __x157 as MOBILE_SHADOW_MAP_SIZE };
const __x158 = 1.144;
export { __x158 as MOBILE_SPINE_BOOK_SCALE_BOOST };
const __x159 = 0.9;
export { __x159 as MOBILE_SPINE_ROW_SCALE };
const __x160 = d;
export { __x160 as MOUSE_SPOT_SHADOW_TUNING_DEFAULT };
const __x161 = y;
export { __x161 as PAGE_CURL_TUNING_DEFAULT };
const __x162 = 0.3;
export { __x162 as PAGE_SHADOW_DARK_HUE_SHIFT };
const __x163 = tw;
export { __x163 as PAGE_SHADOW_QUALITY_TUNING_DEFAULT };
const __x164 = tg;
export { __x164 as PAGE_STACK_SHADER_TUNING_DEFAULT };
const __x165 = P;
export { __x165 as PAGE_STACK_SPRING_DEFAULT };
const __x166 = tL;
export { __x166 as PHYSICS_PAGE_BOUNCE_DEFAULT };
const __x167 = 5;
export { __x167 as POINTER_OPEN_DETAIL_MAX_PX };
const __x168 = 20000;
export { __x168 as POSE_DEBUG_MAX_SAMPLES };
const __x169 = e1;
export { __x169 as PRODUCTION_VIEWER_TRANSFORMS_DEFAULT };
const __x170 = 8;
export { __x170 as SCENE_CARD_BOTTOM_INSET_CSS_PX };
const __x171 = 0.8;
export { __x171 as SCROLL_ROTATION_BLEND_END };
const __x172 = 0.5;
export { __x172 as SCROLL_ROTATION_BLEND_END_MOBILE };
const __x173 = 0.1;
export { __x173 as SCROLL_ROTATION_BLEND_START };
const __x174 = 0.05;
export { __x174 as SCROLL_ROTATION_BLEND_START_MOBILE };
const __x175 = 1.2;
export { __x175 as SCROLL_ROTATION_EXIT_BLEND_END };
const __x176 = 0.08;
export { __x176 as SCROLL_ROTATION_MOMENTUM };
const __x177 = 0.016;
export { __x177 as SCROLL_ROW_FAST_SMOOTH_TIME };
const __x178 = 28;
export { __x178 as SCROLL_ROW_MAX_LAG_PX };
const __x179 = 0.0945;
export { __x179 as SCROLL_ROW_POSITION_SMOOTH_TIME };
const __x180 = 0.09;
export { __x180 as SCROLL_ROW_SMOOTH_TIME };
const __x181 = 0.08;
export { __x181 as SCROLL_ROW_SPEED_SMOOTH_S };
const __x182 = 24;
export { __x182 as SHELF_ROW_PITCH_WORLD };
const __x183 = false;
export { __x183 as SHOW_BOOK_COVER_DIAGNOSTICS_HUD };
const __x184 = false;
export { __x184 as SHOW_BOOK_STACK_SHADOW_CATCHER_DEBUG };
const __x185 = true;
export { __x185 as SHOW_HOME_STACK_LIGHTS_HUD };
const __x186 = true;
export { __x186 as SHOW_LOOK_INSIDE_PHYSICS_OFFSET_HUD };
const __x187 = true;
export { __x187 as SHOW_LOOK_INSIDE_PHYSICS_SHADER_HUD };
const __x188 = 50;
export { __x188 as SPINE_BUILD_DRIP_MS };
const __x189 = 16;
export { __x189 as SPINE_COVERFLOW_BUTTON_GAP_PX };
const __x190 = 2;
export { __x190 as SPINE_COVERFLOW_PUSH_WORLD };
const __x191 = 10;
export { __x191 as SPINE_COVERFLOW_READ_POP_WORLD };
const __x192 = 14.6;
export { __x192 as SPINE_COVERFLOW_WIDTH_WORLD };
const __x193 = 0;
export { __x193 as SPINE_COVERFLOW_X_NUDGE_WORLD };
const __x194 = 6;
export { __x194 as SPINE_COVERFLOW_Z_WORLD };
const __x195 = 6;
export { __x195 as SPINE_LATE_SLIDE_IN_MARGIN_WORLD };
const __x196 = 10;
export { __x196 as SPINE_ROW_ASSEMBLE_RAISE_WORLD };
const __x197 = 9000;
export { __x197 as SPINE_ROW_COVER_BATCH_MAX_WAIT_MS };
const __x198 = 2;
export { __x198 as SPINE_ROW_EDGE_GAP_EXTRA_WORLD };
const __x199 = 1;
export { __x199 as SPINE_ROW_EDGE_GAP_SPINES };
const __x200 = 0.1;
export { __x200 as SPINE_ROW_EXIT_FINISH_FILMS_TOP_VH };
const __x201 = 100;
export { __x201 as SPINE_ROW_EXIT_FINISH_SPAN_PX };
const __x202 = 0.011;
export { __x202 as SPINE_ROW_FOLLOW_LAG_MIN_S };
const __x203 = 0.195;
export { __x203 as SPINE_ROW_GAP_MOBILE_WORLD };
const __x204 = 0.2;
export { __x204 as SPINE_ROW_LEAVE_SWIPE_MIN_ASSEMBLE };
const __x205 = 0.62;
export { __x205 as SPINE_ROW_OFFSET_DAMPING };
const __x206 = 0.06;
export { __x206 as SPINE_ROW_OFFSET_DRAG_SMOOTH_TIME };
const __x207 = 0.26;
export { __x207 as SPINE_ROW_OFFSET_SMOOTH_TIME };
const __x208 = 0.2;
export { __x208 as SPINE_ROW_RISE_DELAY_EXTRA_VH };
const __x209 = -1200;
export { __x209 as SPINE_ROW_RISE_DELAY_PX };
const __x210 = 0.47;
export { __x210 as SPINE_ROW_SCROLL_SPEED };
const __x211 = 130;
export { __x211 as SPINE_ROW_SEAT_PUSHDOWN_PX };
const __x212 = 0.4;
export { __x212 as SPINE_ROW_SEAT_PUSHDOWN_VH };
const __x213 = 0.3;
export { __x213 as SPINE_ROW_SEAT_SEGMENT_FRAC };
const __x214 = -19;
export { __x214 as SPINE_ROW_SEAT_TRIM_MOBILE_PX };
const __x215 = 5;
export { __x215 as SPINE_ROW_STALL_DEFAULT_KEY };
const __x216 = [{
  depth: 0.43,
  width: 0.2,
  center: 0.5
}, {
  depth: 0.48,
  width: 0.18,
  center: 0.5
}, {
  depth: 0.54,
  width: 0.16,
  center: 0.5
}, {
  depth: 0.62,
  width: 0.14,
  center: 0.5
}, {
  depth: 0.72,
  width: 0.12,
  center: 0.5
}, {
  depth: 0.79,
  width: 0.11,
  center: 0.5
}, {
  depth: 0.87,
  width: 0.1,
  center: 0.5
}, {
  depth: 0.95,
  width: 0.09,
  center: 0.49
}, {
  depth: 0.95,
  width: 0.08,
  center: 0.49
}, {
  depth: 0.95,
  width: 0.07,
  center: 0.48
}];
export { __x216 as SPINE_ROW_STALL_LADDER };
const __x217 = 5;
export { __x217 as SPINE_ROW_START_CLEAR_WORLD };
const __x218 = 400;
export { __x218 as SPINE_ROW_START_LOWER_PX };
const __x219 = 135;
export { __x219 as SPINE_ROW_WEBSITES_GAP_PX };
const __x220 = 150;
export { __x220 as SPINE_SELECT_MIN_INTERVAL_MS };
const __x221 = 0.8;
export { __x221 as SPINE_SHELF_BOOK_SCALE };
const __x222 = 0.7;
export { __x222 as SPINE_SHELF_CLOSER_FACTOR };
const __x223 = -36;
export { __x223 as SPINE_VIEW_PLANE_Z };
const __x224 = 3.06;
export { __x224 as SPINE_VIEW_ROW_PITCH_WORLD };
const __x225 = 3;
export { __x225 as SPINE_VIEW_SPACING_FACTOR };
const __x226 = tD;
export { __x226 as SPINE_WAKE_APPROACH_INDEX };
const __x227 = tx;
export { __x227 as SPINE_WAKE_DRIP_FROM_INDEX };
const __x228 = 50;
export { __x228 as SPINE_WAKE_DRIP_MS };
const __x229 = 20;
export { __x229 as SPINE_WAKE_IMMEDIATE_AFTER_LAST };
const __x230 = 0.36;
export { __x230 as SPINE_YAW_GLIDE_SMOOTH_TIME };
const __x231 = 0.12;
export { __x231 as SPINE_YAW_HELD_SMOOTH_TIME };
const __x232 = 0.2;
export { __x232 as SPINE_YAW_SMOOTH_TIME };
const __x233 = {
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0
};
export { __x233 as ZERO_POSE_OFFSET };
const __x234 = {
  stiffness: 1.111683,
  gravity: 74.566761,
  damping: 0.4,
  bendFalloff: 0.326562,
  curlStrength: 0.48,
  curlFalloff: 0.18,
  tipFoldStrength: 1,
  tipFoldFalloff: 0.45,
  groundOpenDeg: 0
};
export { __x234 as ZINE_PHYSICS_DEFAULTS };
const __x235 = {
  current: 15920349
};
export { __x235 as activeBookThemeColorLiveRef };
const __x236 = {
  current: 0
};
export { __x236 as activeBookZBackLiveRef };
const __x237 = function () {
  let e = to.current;
  let t = e.valid ? e.darkBlend > 0.5 : tr.current;
  let n = e.lookInsideBlend > 0.5;
  return tA()[t ? n ? "darkLookInside" : "dark" : n ? "lookInside" : "browse"];
};
export { __x237 as activeHomeStackLightsPreset };
const __x238 = function (e, t) {
  var n;
  let r = eP.current;
  if (r.t === e) {
    return;
  }
  r.t = e;
  let o = eQ.current;
  if (o.startMs < 0 || r.dragging) {
    return;
  }
  let i = (performance.now() - o.startMs) / 1100;
  let a = eU(1) != null ? 1 : -1;
  let s = eU(a);
  if (i >= 1 || s == null) {
    o.startMs = -1;
    r.offset = 0;
    return;
  }
  r.offset = -a * s * 0.42 * (i < 0.32 ? 1 - (1 - i / 0.32) ** 3 : 1 - ((n = (i - 0.32) / 0.6799999999999999) < 0.5 ? n * 4 * n * n : 1 - (n * -2 + 2) ** 3 / 2));
};
export { __x238 as advanceSpineDrag };
const __x239 = function (e, t, n, r) {
  let o = eS.current;
  if (o.t === e) {
    return;
  }
  let i = o.t < 0 || !o.primed;
  o.t = e;
  o.target = n;
  if (i) {
    o.value = n;
    o.vel.v = 0;
    o.primed = true;
    return;
  }
  let a = Math.min(0.05, Math.max(0, t));
  if (a <= 0) {
    return;
  }
  let _ = eP.current.dragging || eQ.current.startMs >= 0;
  let u = e_.current.nonce;
  if (o.settleRequested) {
    o.settleRequested = false;
    let e = o.value - n;
    let t = ew.current > 0 ? ew.current : 60;
    let r = Math.abs(e) * t;
    if (r > 0.5) {
      let n = Math.max(0, -Math.sign(e) * o.vel.v);
      let i = 0.3 + Math.min(1, r / function (e) {
        let t = Infinity;
        let n = -Infinity;
        for (let e of ey.current) {
          if (e != null) {
            if (e < t) {
              t = e;
            }
            if (e > n) {
              n = e;
            }
          }
        }
        if (n > t) {
          return (n - t) * e;
        } else {
          return 900;
        }
      }(t)) * 0.6000000000000001;
      let a = n > 0 ? Math.max(0.16, Math.min(i, Math.abs(e) * 2.5 / n)) : i;
      let s = o.vel.v * a;
      let _ = -Math.sign(e) * s > 0 ? Math.max(Math.abs(e) * -2.5, Math.min(Math.abs(e) * 2.5, s)) : Math.max(-Math.abs(e), Math.min(Math.abs(e), s));
      o.settle = {
        e0: e,
        m0: _,
        T: a,
        elapsed: 0,
        nonce: u
      };
    } else {
      o.settle = null;
    }
  }
  let l = o.settle;
  if (l && (_ || l.nonce !== u)) {
    o.settle = null;
  } else if (l) {
    l.elapsed += a;
    let e = Math.min(1, l.elapsed / l.T);
    let t = e * e;
    let r = t * e;
    let i = r * e;
    let s = i * e;
    o.value = n + l.e0 * (1 - r * 10 + i * 15 - s * 6) + l.m0 * (e - r * 6 + i * 8 - s * 3);
    o.vel.v = (l.e0 * (t * -30 + r * 60 - i * 30) + l.m0 * (1 - t * 18 + r * 32 - i * 15)) / l.T;
    if (e >= 1) {
      o.settle = null;
      o.value = n;
      o.vel.v = 0;
    }
    return;
  }
  if (_) {
    o.value = (0, s.I)(o.value, n, o.vel, 0.06, a);
  } else if (r) {
    let e = -(2 / 0.26 * (2 / 0.26)) * (o.value - n) - 2 / 0.26 * 1.24 * o.vel.v;
    o.vel.v += e * a;
    o.value += o.vel.v * a;
  } else {
    o.value = (0, s.I)(o.value, n, o.vel, 0.26, a);
  }
  if (Math.abs(o.value - n) < 0.001 && Math.abs(o.vel.v) < 0.001) {
    o.value = n;
    o.vel.v = 0;
  }
};
export { __x239 as advanceSpineRowOffset };
const __x240 = function (e, t, n) {
  if (eh.t !== e) {
    eg();
  }
  if (eh.t === e) {
    return;
  }
  let r = eh.t < 0;
  eh.t = e;
  let o = ef.current;
  while (o.length < n) {
    o.push(0);
  }
  let i = e_.current.to;
  let _ = e_.current.settled;
  let u = eS.current;
  if (u.settleRequested) {
    if (!eA && !eP.current.dragging) {
      eA = true;
      return;
    }
  } else {
    eA = false;
  }
  let l = _ ? eV() || function () {
    let e = eS.current;
    if (!e.settle) {
      return 0;
    }
    let t = e.value - e.target;
    if (t === 0) {
      return 0;
    }
    let n = t > 0 ? -1 : 1;
    let r = ey.current;
    let o = ed[e_.current.to];
    if (o == null) {
      return 0;
    }
    let i = Math.abs(t);
    let a = 0;
    for (let e = 0; e < 64; e += 1) {
      let e = o + n;
      if (e < 0 || e >= ec.length) {
        break;
      }
      let t = r[ec[o]];
      let s = r[ec[e]];
      if (t == null || s == null) {
        break;
      }
      let _ = Math.abs(s - t);
      if (!(_ > 0)) {
        break;
      }
      if (i <= _) {
        return n * (a + i / _);
      }
      i -= _;
      a += 1;
      o = e;
    }
    return n * a;
  }() : 0;
  let c = (ed[i] ?? 0) + l;
  let d = ep.current;
  let f = e => _ ? l === 0 ? +(e === i) : (0, s.j)(0, 1, 1 - Math.abs(c - (ed[e] ?? e))) : 0;
  let p = 0.12;
  if (u.settle && !eP.current.dragging) {
    p = Math.max(0.12, Math.min(0.36, (u.settle.T - u.settle.elapsed) * 0.35));
  }
  let h = eP.current.dragging || eQ.current.startMs >= 0 || u.settle != null;
  let S = t > 0 ? 1 - Math.exp(-t / 0.2) : 0;
  while (eO.length < n) {
    eO.push({
      v: 0
    });
  }
  for (let e = 0; e < n; e += 1) {
    let n;
    let i = eO[e];
    if (d != null && e === a.J) {
      o[e] = d;
      i.v = 0;
      continue;
    }
    let _ = f(e);
    let u = o[e] ?? 0;
    if (r) {
      n = _;
      i.v = 0;
    } else if (h) {
      n = Math.max(0, Math.min(1, (0, s.I)(u, _, i, p, t)));
    } else {
      n = u + (_ - u) * S;
      i.v = t > 0 ? (n - u) / t : 0;
    }
    if (Math.abs(n - _) < 0.0001) {
      o[e] = _;
      i.v = 0;
    } else {
      o[e] = n;
    }
  }
  let O = d != null ? Math.max(0, Math.min(1, !!_ - d)) : +!!_;
  let m = d != null;
  if (!r && m !== ev) {
    let e = o[a.J] ?? 0;
    em.value = Math.max(0, Math.min(1, m ? em.value - e : em.value + e));
    em.vel.v = 0;
  }
  ev = m;
  if (r || d != null) {
    em.value = O;
    em.vel.v = 0;
  } else {
    em.value = (0, s.I)(em.value, O, em.vel, 0.2, t);
    if (Math.abs(em.value - O) < 0.0001) {
      em.value = O;
      em.vel.v = 0;
    }
  }
  let v = 0;
  for (let e = 0; e < n; e += 1) {
    if (d == null || e !== a.J) {
      v += o[e] ?? 0;
    }
  }
  if (v > 0.000001 && Math.abs(v - em.value) > 1e-9) {
    for (let e = 0; e < n; e += 1) {
      if (d == null || e !== a.J) {
        o[e] = (o[e] ?? 0) * em.value / v;
      }
    }
  }
};
export { __x240 as advanceSpineYaws };
const __x241 = function () {
  if (!Z.current) {
    Z.current = true;
    q.forEach(e => e());
  }
};
export { __x241 as allowDeferLoad };
const __x242 = function (e, t) {
  if (!e) {
    return;
  }
  let n = es(t);
  if (e.mapSize.width !== n || e.mapSize.height !== n) {
    e.mapSize.set(n, n);
    if (e.map) {
      e.map.dispose();
      e.map = null;
    }
    e.needsUpdate = true;
  }
};
export { __x242 as applyViewportShadowMapSize };
const __x243 = {
  current: null
};
export { __x243 as backgroundScrollAtLiveRef };
const __x244 = {
  current: 0
};
export { __x244 as backgroundSnapScrollLiveRef };
const __x245 = function (e) {
  if (eR.current) {
    return;
  }
  let t = eP.current;
  t.stepsLeft = e?.maxSteps ?? Infinity;
  t.curve = !!e?.curve;
  t.travel = 0;
  t.committed = 0;
  t.startSel = e_.current.to;
  t.origin = 0;
  t.costs = [];
  t.level = 0;
  t.levelMs = eC.now();
  t.speed = 0;
  t.peakSinceBook = 0;
  t.logBase = 0;
  if (t.curve) {
    let e = eW.current;
    let n = eC.now() - e.endMs < 300 && e.sel === e_.current.to && e.partial !== 0;
    if (n) {
      t.travel = -e.partial;
    }
    eK(e => {
      t.logBase = n ? e.travel - t.travel : 0;
      t.logBooksBase = n ? e.books : 0;
    }, n ? "resume" : "new");
  }
  t.dragging = true;
  eJ();
  eL.pending = 0;
};
export { __x245 as beginSpineDrag };
const __x246 = function (e) {
  if (ea.current) {
    return e;
  } else {
    return e * 0.7;
  }
};
export { __x246 as bookFollowTime };
const __x247 = {
  current: -1
};
export { __x247 as bookHoverIndexLiveRef };
const __x248 = e4;
export { __x248 as bookJumpDebugLiveRef };
const __x249 = {
  current: 1
};
export { __x249 as bookOpenRevealLiveRef };
const __x250 = e3;
export { __x250 as bookOpenTransitionLiveRef };
const __x251 = tv;
export { __x251 as bookPoseOffsetsLiveRef };
const __x252 = {
  current: {
    state: "browse",
    activeIndex: -1
  }
};
export { __x252 as bookPoseStateLiveRef };
const __x253 = {
  current: 0
};
export { __x253 as bookRowSeedLiveRef };
const __x254 = {
  current: 0
};
export { __x254 as bookTexAppliedNonceRef };
const __x255 = {
  current: false
};
export { __x255 as bookTexApplyAllowedRef };
const __x256 = z;
export { __x256 as bookTexApplySettleMsLiveRef };
const __x257 = {
  current: []
};
export { __x257 as bookWorldPosesLiveRef };
const __x258 = {
  current: 0
};
export { __x258 as booksToWebsitesGapVhLiveRef };
const __x259 = ei;
export { __x259 as cameraParallaxTuningLiveRef };
const __x260 = tm;
export { __x260 as cameraPoseOffsetLiveRef };
const __x261 = {
  current: 0
};
export { __x261 as canvasShiftAnimatingUntilRef };
const __x262 = function () {
  return {
    selection: {
      ...e_.current
    },
    yaws: [...ef.current],
    offset: eS.current.value,
    primed: eS.current.primed,
    dragOffset: eP.current.offset
  };
};
export { __x262 as captureSpineView };
const __x263 = {
  current: {
    active: false,
    topCenterY: 0,
    bottomCenterY: 0,
    topHalf: 0,
    bottomHalf: 0
  }
};
export { __x263 as cartPanExtentsLiveRef };
const __x264 = {
  current: 0
};
export { __x264 as cartPanYLiveRef };
const __x265 = tG;
export { __x265 as cartZineAnchorsLiveRef };
const __x266 = function () {
  let e = I.current;
  I.current = null;
  if (typeof e == "number" && Number.isFinite(e)) {
    return e;
  } else {
    return null;
  }
};
export { __x266 as claimDeepLinkZineLeaf };
const __x267 = er;
export { __x267 as cloudsTuningLiveRef };
const __x268 = tK;
export { __x268 as coverAppliedLiveRef };
const __x269 = {
  current: 0
};
export { __x269 as coverFlapOpenLiveRef };
const __x270 = $;
export { __x270 as coverLoadedLiveRef };
const __x271 = {
  current: null
};
export { __x271 as coverOpenHingeInsetLiveRef };
const __x272 = {
  current: {
    gainMul: 1.6,
    smoothMul: 1,
    maxOpenRad: R
  }
};
export { __x272 as coverShelfFlapInteractionTuneRef };
const __x273 = {
  current: 0
};
export { __x273 as coverflowCenterLiftLiveRef };
const __x274 = I;
export { __x274 as deepLinkZineLeafRef };
const __x275 = Z;
export { __x275 as deferLoadAllowedLiveRef };
const __x276 = {
  current: []
};
export { __x276 as detailBgExitAtByIndexLiveRef };
const __x277 = {
  current: []
};
export { __x277 as detailBgExitByIndexLiveRef };
const __x278 = e => {
  let t = j.current;
  return t.index === e && t.visible && performance.now() - t.movedAtMs >= 150;
};
export { __x278 as detailBookAtRest };
const __x279 = j;
export { __x279 as detailBookRestLiveRef };
const __x280 = {
  current: 0
};
export { __x280 as detailCanvasCenterOffsetLiveRef };
const __x281 = {
  current: 0
};
export { __x281 as detailCanvasShiftVwLiveRef };
const __x282 = {
  current: false
};
export { __x282 as detailExitAnimatingLiveRef };
const __x283 = {
  current: 0
};
export { __x283 as detailNextBgRevealProgressLiveRef };
const __x284 = {
  current: 0.28
};
export { __x284 as detailNextRevealHoldLiveRef };
const __x285 = {
  current: []
};
export { __x285 as detailPraiseExitByIndexLiveRef };
const __x286 = {
  current: 0
};
export { __x286 as detailPraiseExitProgressLiveRef };
const __x287 = {
  current: null
};
export { __x287 as detailReturnSettleLiveRef };
const __x288 = {
  current: []
};
export { __x288 as detailRevealByIndexLiveRef };
const __x289 = {
  current: []
};
export { __x289 as detailRotExitByIndexLiveRef };
const __x290 = {
  current: null
};
export { __x290 as detailSectionTopsLiveRef };
const __x291 = eq;
export { __x291 as endSpineDrag };
const __x292 = {
  current: 0.15
};
export { __x292 as firstPostArriveLeadProgressLiveRef };
const __x293 = eg;
export { __x293 as flushSpineSelectQueue };
const __x294 = {
  current: {
    x: 0,
    y: 0,
    z: 1,
    bookIndex: -1,
    frame: 0
  }
};
export { __x294 as focusBookCoverNormalLiveRef };
const __x295 = {
  current: 0
};
export { __x295 as footerProgressLiveRef };
const __x296 = {
  current: {
    index: null,
    value: 0
  }
};
export { __x296 as frozenLookInsideLiveRef };
const __x297 = T;
export { __x297 as getSavedLookInsidePage };
const __x298 = function () {
  if (!eP.current.dragging) {
    eS.current.settleRequested = true;
  }
};
export { __x298 as glideSpineRowToSelection };
const __x299 = {
  current: null
};
export { __x299 as heroCardCenterPxLiveRef };
const __x300 = {
  current: false
};
export { __x300 as heroIntroSettledLiveRef };
const __x301 = function () {
  if (!eP.current.dragging) {
    eQ.current.startMs = performance.now();
  }
};
export { __x301 as hintSpineRow };
const __x302 = function () {
  eR.current = true;
  eL.pending = 0;
  if (eP.current.dragging) {
    eq(0, {
      momentumCut: true
    });
  }
};
export { __x302 as holdSpineSelection };
const __x303 = {
  current: false
};
export { __x303 as homeLookInsideActiveLiveRef };
const __x304 = {
  current: {
    planeDeltaZ: 0,
    valid: false,
    distTApplied: 0
  }
};
export { __x304 as homeStackActiveBookShadowPlaneDistanceLiveRef };
const __x305 = {
  current: false
};
export { __x305 as homeStackColorThemeActiveLiveRef };
const __x306 = tr;
export { __x306 as homeStackDarkThemeActiveLiveRef };
const __x307 = e7;
export { __x307 as homeStackHatLightsTuningLiveRef };
const __x308 = tt;
export { __x308 as homeStackHatShadowTuningLiveRef };
const __x309 = ea;
export { __x309 as homeStackIsMobileLiveRef };
const __x310 = {
  current: null
};
export { __x310 as homeStackKeyLightLiveRef };
const __x311 = to;
export { __x311 as homeStackLightPosesLiveRef };
const __x312 = V;
export { __x312 as homeStackLightsDarkLookInsideTuningLiveRef };
const __x313 = U;
export { __x313 as homeStackLightsDarkTuningLiveRef };
const __x314 = tn;
export { __x314 as homeStackLightsLookInsideTuningLiveRef };
const __x315 = tA;
export { __x315 as homeStackLightsPresets };
const __x316 = Y;
export { __x316 as homeStackLightsSpineTuningLiveRef };
const __x317 = e8;
export { __x317 as homeStackLightsTuningLiveRef };
const __x318 = {
  current: false
};
export { __x318 as homeStackLookInsideActiveLiveRef };
const __x319 = {
  current: {
    x: 0,
    y: 0
  }
};
export { __x319 as homeStackPointerLiveRef };
const __x320 = c;
export { __x320 as homeStackShadowReceiverTuningLiveRef };
const __x321 = {
  current: null
};
export { __x321 as homeStackSunLightLiveRef };
const __x322 = {
  current: null
};
export { __x322 as homeTitlesClearLinePxLiveRef };
const __x323 = {
  current: null
};
export { __x323 as homeWebsitesSectionElLiveRef };
const __x324 = ep;
export { __x324 as lastFeaturedFootprintYawLiveRef };
const __x325 = {
  current: {
    enabled: false,
    samples: []
  }
};
export { __x325 as lightDebugLiveRef };
const __x326 = {
  current: 0
};
export { __x326 as lookInsideBookCenterXLiveRef };
const __x327 = x;
export { __x327 as lookInsideCreasePinLiveRef };
const __x328 = H;
export { __x328 as lookInsideLeftFlipLiveRef };
const __x329 = F;
export { __x329 as lookInsidePageCurlLiveRef };
const __x330 = {
  current: 0
};
export { __x330 as lookInsidePagePushLiveRef };
const __x331 = L;
export { __x331 as lookInsidePhysicsPortalOffsetLiveRef };
const __x332 = {
  current: 0.96
};
export { __x332 as lookInsidePhysicsPortalPageScaleXLiveRef };
const __x333 = {
  current: 1.07
};
export { __x333 as lookInsidePhysicsPortalPageScaleYLiveRef };
const __x334 = {
  current: m
};
export { __x334 as lookInsidePhysicsPortalRotYLiveRef };
const __x335 = {
  current: 1
};
export { __x335 as lookInsidePhysicsPortalScaleLiveRef };
const __x336 = tI;
export { __x336 as lookInsidePhysicsShaderTuningLiveRef };
const __x337 = {
  current: false
};
export { __x337 as lookInsidePushHeldLiveRef };
const __x338 = {
  current: {
    zoom: 1,
    panX: 0,
    panY: 0,
    openP: 0
  }
};
export { __x338 as lookInsideReadAppliedLiveRef };
const __x339 = {
  current: null
};
export { __x339 as lookInsideReadFrameLiveRef };
const __x340 = {
  current: {
    x: 0,
    y: 0
  }
};
export { __x340 as lookInsideReadPanPxLiveRef };
const __x341 = {
  current: null
};
export { __x341 as lookInsideReadViewSideLiveRef };
const __x342 = {
  current: 1
};
export { __x342 as lookInsideReadZoomLiveRef };
const __x343 = {
  current: 0.5
};
export { __x343 as lookInsideReadingProgressLiveRef };
const __x344 = {
  current: {
    left: 0.5,
    right: 0.5
  }
};
export { __x344 as lookInsideSideDroopLiveRef };
const __x345 = {
  current: {
    x: 0,
    y: 0,
    z: 0
  }
};
export { __x345 as lookInsideSpinePivotLiveRef };
const __x346 = b;
export { __x346 as lookInsideStackTuneLiveRef };
const __x347 = f;
export { __x347 as mouseSpotShadowTuningLiveRef };
const __x348 = function (e) {
  let t = eP.current;
  if (!t.dragging || e === 0 || eR.current) {
    return false;
  }
  let n = e_.current.to;
  t.travel += e;
  if (t.curve) {
    let r;
    let o = eC.now();
    let i = Math.max(0, o - t.levelMs);
    let a = Math.abs(e) / (Math.min(50, Math.max(8, i)) / 1000);
    t.speed = t.speed === 0 ? a : t.speed + (a - t.speed) * 0.3;
    t.peakSinceBook = Math.max(t.peakSinceBook, t.speed);
    let s = t.peakSinceBook > 800 ? 0 : Math.min(1, 400 / Math.max(1, t.speed));
    let _ = Math.max(0.01, eN.current);
    t.level *= Math.exp(-(i / 1000 / _) * s);
    t.levelMs = o;
    let u = -t.travel;
    let l = e => {
      let n = ek(t.level);
      return !!eZ(e) && (t.costs.push(n), t.origin += e * n, t.level += 1, t.peakSinceBook = 0, eK(e => {
        e.marks.push(Math.abs(t.travel + t.logBase));
      }), true);
    };
    for (let e = 0; e < 16; e += 1) {
      let e = Math.sign(t.committed);
      if (e === 0) {
        if (Math.abs(u - t.origin) >= ek(t.level) - 1e-9 && l(u > t.origin ? 1 : -1)) {
          continue;
        }
        break;
      }
      let n = (u - t.origin) * e;
      if (n < -1e-9) {
        if (!eZ(-e)) {
          break;
        }
        t.origin -= e * (t.costs.pop() ?? 0);
        eK(e => {
          e.marks.pop();
        });
        continue;
      }
      if (!(n >= ek(t.level) - 1e-9) || !l(e)) {
        break;
      }
    }
    let c = Math.sign(t.committed);
    let d = ek(t.level);
    if (c === 0) {
      r = (u - t.origin) * 0.5 / d;
    } else {
      let e = Math.max(0, Math.min(1, (u - t.origin) * c / d));
      let n = t.costs[t.costs.length - 1] ?? d;
      let o = Math.max(1, (t.costs.length === 1 ? 0.5 / n : eb * 0.5 / n) * 2 * d);
      let i = Math.max(0, (e - 0.7) / 0.30000000000000004);
      r = c * (-0.5 + (1 - (1 - e) ** o) * 0.5 + i * 0.5 * i);
    }
    let f = eU((r = Math.max(-0.5, Math.min(0.5, r))) > 0 ? 1 : -1);
    t.offset = f == null ? 0 : -r * f;
    let p = c === 0 ? Math.abs(u - t.origin) : Math.max(0, (u - t.origin) * c);
    eK(e => {
      e.travel = t.travel + t.logBase;
      e.peak = Math.max(e.peak, Math.abs(e.travel));
      e.books = t.logBooksBase + t.committed;
      e.nextAt = Math.abs(e.travel) + Math.max(0, d - p);
    });
    return e_.current.to !== n;
  }
  t.offset += e * eX(e < 0 ? 1 : -1);
  ez();
  return e_.current.to !== n;
};
export { __x348 as moveSpineDrag };
const __x349 = function () {
  tE.forEach(e => e());
};
export { __x349 as notifyHomeStackLightsTuning };
const __x350 = M;
export { __x350 as pageCurlTuningLiveRef };
const __x351 = ty;
export { __x351 as pageShadowQualityTuningLiveRef };
const __x352 = tP;
export { __x352 as pageStackShaderTuningLiveRef };
const __x353 = w;
export { __x353 as pageStackSpringTuneRef };
const __x354 = {
  current: false
};
export { __x354 as pageTurnActiveLiveRef };
const __x355 = tR;
export { __x355 as physicsPageBounceLiveRef };
const __x356 = {
  current: false
};
export { __x356 as pointerDownLiveRef };
const __x357 = e6;
export { __x357 as poseDebugLiveRef };
const __x358 = () => e6.current.enabled || e4.current.enabled;
export { __x358 as poseTermsWanted };
const __x359 = {
  current: -0.03
};
export { __x359 as postCoverflowBgGapProgressLiveRef };
const __x360 = {
  current: 0
};
export { __x360 as productionSectionEnterProgressLiveRef };
const __x361 = {
  current: false
};
export { __x361 as productionViewerActiveLiveRef };
const __x362 = e2;
export { __x362 as productionViewerTuningLiveRef };
const __x363 = tH;
export { __x363 as rebuildSpineRowTravelLut };
const __x364 = function () {
  if (!Q.current) {
    Q.current = true;
    J.forEach(e => e());
  }
};
export { __x364 as releaseSpineRowCoverBatch };
const __x365 = function (e) {
  let t = (0, _.f)().books;
  if (t != null && e >= t) {
    return;
  }
  let n = tN.current;
  if (!n.cleared.has(e) && !n.queue.includes(e)) {
    n.queue.push(e);
  }
};
export { __x365 as requestSpineBuild };
const __x366 = function () {
  if (e3.current.active || el.current) {
    return;
  }
  let e = e_.current;
  e.to = ej.current ?? a.J;
  e.lastStepMs = 0;
  e.nonce += 1;
  e.settled = false;
  eG();
  ef.current.length = 0;
  em.value = 0;
  em.vel.v = 0;
  ev = false;
  eh.t = -1;
  let t = eS.current;
  t.value = 0;
  t.vel.v = 0;
  t.t = -1;
  t.primed = false;
  t.settleRequested = false;
  t.settle = null;
  let n = eP.current;
  n.offset = 0;
  n.dragging = false;
  eQ.current.startMs = -1;
  eL.pending = 0;
};
export { __x366 as resetSpineSelection };
const __x367 = eG;
export { __x367 as resetSpineSwipeCarry };
const __x368 = function (e, t) {
  let n = t > 1 ? Math.floor((t - 1) / 2) : 0;
  let r = T(e);
  if (r != null) {
    return Math.min(Math.max(0, r), t);
  } else {
    return n;
  }
};
export { __x368 as resolveLookInsideResumeLeaf };
const __x369 = function (e) {
  el.current = true;
  e_.current = {
    ...e.selection,
    nonce: e_.current.nonce + 1,
    lastStepMs: 0
  };
  ef.current = [...e.yaws];
  em.value = e.yaws.reduce((e, t) => e + (t ?? 0), 0);
  em.vel.v = 0;
  eh.t = 0;
  eS.current = {
    value: e.offset,
    vel: {
      v: 0
    },
    t: 0,
    primed: e.primed,
    settleRequested: false,
    settle: null,
    target: e.offset
  };
  eP.current = {
    offset: e.dragOffset,
    dragging: false,
    t: -1,
    stepsLeft: Infinity,
    curve: false,
    travel: 0,
    committed: 0,
    origin: 0,
    costs: [],
    level: 0,
    levelMs: 0,
    speed: 0,
    peakSinceBook: 0,
    logBase: 0,
    logBooksBase: 0,
    startSel: -1
  };
  eQ.current.startMs = -1;
  eL.pending = 0;
};
export { __x369 as restoreSpineView };
const __x370 = {
  current: null
};
export { __x370 as sceneShiftAnimRef };
const __x371 = {
  current: 0
};
export { __x371 as sceneShiftXWorldLiveRef };
const __x372 = {
  current: 0
};
export { __x372 as scrollProgressBridgedLiveRef };
const __x373 = {
  current: 0
};
export { __x373 as scrollProgressDirectLiveRef };
const __x374 = {
  current: 0
};
export { __x374 as scrollProgressEasedLiveRef };
const __x375 = (e, t, n = false) => {
  let r = t ? 0.05 : 0.1;
  return Math.max(0, Math.min(1, (e - r) / ((n ? 1.2 : t ? 0.5 : 0.8) - r)));
};
export { __x375 as scrollRotationProgress };
const __x376 = eE;
export { __x376 as selectSpineBook };
const __x377 = function (e) {
  b.current = {
    ...b.current,
    ...e
  };
  C.forEach(e => e());
};
export { __x377 as setLookInsideStackTune };
const __x378 = function (e, t) {
  try {
    let n = E();
    n[e] = t;
    window.localStorage.setItem(A, JSON.stringify(n));
  } catch {}
};
export { __x378 as setSavedLookInsidePage };
const __x379 = function (e) {
  if (e3.current.active || el.current) {
    return false;
  }
  let t = e_.current;
  return t.settled !== e && (t.settled = e, true);
};
export { __x379 as setSpineSelectionSettled };
const __x380 = {
  current: [0.824, 0.824, 0.816]
};
export { __x380 as shadowCatcherGrainTintLiveRef };
const __x381 = function (e) {
  var t;
  var n;
  var r;
  let o;
  let i;
  let a;
  let s = (a = (i = Math.max(t = (e >> 16 & 255) / 255, n = (e >> 8 & 255) / 255, r = (e & 255) / 255)) - Math.min(t, n, r)) == 0 ? 0 : (o = (i === t ? (n - r) / a % 6 : i === n ? (r - t) / a + 2 : (t - n) / a + 4) / 6) < 0 ? o + 1 : o;
  return {
    mid: tM(s, 0.33, 0.5),
    dark: tM((s + 0.3) % 1, 0.15, 0.3)
  };
};
export { __x381 as shadowGradientColorsFromTheme };
const __x382 = es;
export { __x382 as shadowMapSizeForViewport };
const __x383 = {
  current: -1
};
export { __x383 as shelfReturnRevealLiveRef };
const __x384 = {
  current: -7.5
};
export { __x384 as shelfScrollTargetOffsetVhLiveRef };
const __x385 = {
  current: false
};
export { __x385 as solitaireCartModeLiveRef };
const __x386 = {
  current: 0
};
export { __x386 as solitaireStartTimeLiveRef };
const __x387 = tN;
export { __x387 as spineBuildScheduleLiveRef };
const __x388 = function () {
  let e = ef.current;
  for (let t = 0; t < e.length; t += 1) {
    let n = e[t] ?? 0;
    if (n > 0.0001 && n < 0.9999) {
      return 1;
    }
  }
  return +(Math.abs(eS.current.vel.v) > 0.001);
};
export { __x388 as spineCoverflowAnimating };
const __x389 = function () {
  return 57.2 / 47.2 / (55.2 / 47.2);
};
export { __x389 as spineCoverflowWidthScale };
const __x390 = function (e, t) {
  return e * 8 - (1 - e) * 2 * t;
};
export { __x390 as spineCoverflowZ };
const __x391 = ec;
export { __x391 as spineDisplayOrder };
const __x392 = eV;
export { __x392 as spineDragFracBooks };
const __x393 = eP;
export { __x393 as spineDragLiveRef };
const __x394 = eM;
export { __x394 as spineFlickMaxBooksLiveRef };
const __x395 = ew;
export { __x395 as spinePxPerWorldXLiveRef };
const __x396 = eu;
export { __x396 as spineRowAssembleLiveRef };
const __x397 = Q;
export { __x397 as spineRowCoverBatchReleasedLiveRef };
const __x398 = {
  current: 2.1
};
export { __x398 as spineRowEarlyStartLiveRef };
const __x399 = {
  current: {
    lagMul: 0.4
  }
};
export { __x399 as spineRowFollowTuneLiveRef };
const __x400 = eQ;
export { __x400 as spineRowHintLiveRef };
const __x401 = function (e) {
  let t = Infinity;
  for (let n of tW.current.topEdges) {
    if (n.pxPerWorld > 0) {
      t = Math.min(t, (n.seatTopPx - e) / n.pxPerWorld);
    }
  }
  if (Number.isFinite(t)) {
    return t;
  } else {
    return 0;
  }
};
export { __x401 as spineRowLiftForTopPx };
const __x402 = function (e) {
  let t = e - 135;
  let n = 0;
  for (let e of tW.current.edges) {
    if (e.pxPerWorld > 0) {
      n = Math.max(n, (e.seatBottomPx - t) / e.pxPerWorld);
    }
  }
  var r = n;
  var o = e;
  let i = tW.current.exitTarget;
  if (ea.current || !(i > r)) {
    return r;
  }
  let a = (window.innerHeight || 1) * 0.1;
  let s = a + 100;
  let _ = Math.max(0, Math.min(1, (s - o) / Math.max(1, s - a)));
  return r + (i - r) * _ * _ * (3 - _ * 2);
};
export { __x402 as spineRowLiftForWebsitesTop };
const __x403 = function () {
  return eS.current.value;
};
export { __x403 as spineRowOffset };
const __x404 = eS;
export { __x404 as spineRowOffsetFollowLiveRef };
const __x405 = e5;
export { __x405 as spineRowReleasedLiveRef };
const __x406 = tW;
export { __x406 as spineRowSeatGeomLiveRef };
const __x407 = function (e, t = false) {
  if (t) {
    return -19;
  }
  let n = (t, n) => t.px + (e - t.vh) / (n.vh - t.vh) * (n.px - t.px);
  if (e <= tb[0].vh) {
    return n(tb[0], tb[1]);
  }
  for (let t = 1; t < tb.length; t += 1) {
    if (e <= tb[t].vh) {
      return n(tb[t - 1], tb[t]);
    }
  }
  return n(tb[tb.length - 2], tb[tb.length - 1]);
};
export { __x407 as spineRowSeatTrimPx };
const __x408 = ey;
export { __x408 as spineRowSlotsXLiveRef };
const __x409 = tB;
export { __x409 as spineRowStallHalfWidth };
const __x410 = tC;
export { __x410 as spineRowStallTuneLiveRef };
const __x411 = function () {
  return e5.current || eu.current >= 0.2;
};
export { __x411 as spineRowTakesSwipe };
const __x412 = {
  current: 0
};
export { __x412 as spineRowTitleClearTrimLiveRef };
const __x413 = function (e) {
  let t = Infinity;
  for (let n of tW.current.topEdges) {
    t = Math.min(t, n.seatTopPx - e * n.pxPerWorld);
  }
  return t;
};
export { __x413 as spineRowTopPxAtLift };
const __x414 = {
  current: {
    top: 0,
    bottom: 0
  }
};
export { __x414 as spineRowTouchBandLiveRef };
const __x415 = function (e) {
  let t = Math.max(0, Math.min(1, e)) * 256;
  let n = Math.min(255, Math.floor(t));
  let r = t - n;
  return (tk[n] ?? 0) * (1 - r) + (tk[n + 1] ?? 1) * r;
};
export { __x415 as spineRowTravel };
const __x416 = function (e) {
  let t = Math.max(0, Math.min(1, e));
  for (let e = 1; e <= 256; e += 1) {
    let n = tk[e - 1] ?? 0;
    let r = tk[e] ?? 1;
    if (t <= r) {
      let o = r - n;
      return (e - 1 + (o > 1e-12 ? (t - n) / o : 0)) / 256;
    }
  }
  return 1;
};
export { __x416 as spineRowTravelInverse };
const __x417 = {
  current: 3.8
};
export { __x417 as spineScrollSectionScreensLiveRef };
const __x418 = {
  current: {
    leftPx: 0,
    rightPx: 0,
    centerPx: 0,
    seatDyPx: 0,
    valid: false,
    nonce: -1,
    to: -1
  }
};
export { __x418 as spineSelectedSettledLiveRef };
const __x419 = eR;
export { __x419 as spineSelectionHoldLiveRef };
const __x420 = e_;
export { __x420 as spineSelectionLiveRef };
const __x421 = ej;
export { __x421 as spineSelectionSeedLiveRef };
const __x422 = ed;
export { __x422 as spineSlotForIndex };
const __x423 = function (e) {
  return ef.current[e] ?? 0;
};
export { __x423 as spineSlotYaw };
const __x424 = ek;
export { __x424 as spineSwipeBookCostPx };
const __x425 = eC;
export { __x425 as spineSwipeClock };
const __x426 = eN;
export { __x426 as spineSwipeEaseBackSLiveRef };
const __x427 = eD;
export { __x427 as spineSwipeFirstBookPxLiveRef };
const __x428 = eH;
export { __x428 as spineSwipeLogLiveRef };
const __x429 = ex;
export { __x429 as spineSwipeNextBookPxLiveRef };
const __x430 = function (e) {
  let t = 0;
  for (let n = 0; n < e; n += 1) {
    t += ek(n);
  }
  return t;
};
export { __x430 as spineSwipeThresholdPx };
const __x431 = {
  current: {
    tracking: false,
    horizontal: false,
    startX: 0,
    startY: 0
  }
};
export { __x431 as spineTouchGestureLiveRef };
const __x432 = function (e) {
  let t = Math.max(0, Math.min(1, e - a.J));
  if (e < a.K) {
    return t;
  } else {
    return +(e < a.K + 1);
  }
};
export { __x432 as spineViewProgressFor };
const __x433 = {
  current: 0
};
export { __x433 as spineViewProgressLiveRef };
const __x434 = el;
export { __x434 as spineViewRestoringLiveRef };
const __x435 = {
  current: {
    unlocked: 0,
    lastAdvanceMs: 0
  }
};
export { __x435 as spineWakeGateLiveRef };
const __x436 = ef;
export { __x436 as spineYawBySlotLiveRef };
const __x437 = function (e, t, n) {
  return !eR.current && (eL.count = t, eL.pending !== 0 && Math.sign(eL.pending) !== Math.sign(e) && (eL.pending = 0), (!n?.repeat || eL.pending === 0) && (eL.pending = Math.max(-3, Math.min(3, eL.pending + e)), eJ(), eg()));
};
export { __x437 as stepSpineSelection };
const __x438 = function (e) {
  q.add(e);
  return () => {
    q.delete(e);
  };
};
export { __x438 as subscribeDeferLoadAllowed };
const __x439 = function (e) {
  tE.add(e);
  return () => {
    tE.delete(e);
  };
};
export { __x439 as subscribeHomeStackLightsTuningNotify };
const __x440 = function (e) {
  C.add(e);
  return () => {
    C.delete(e);
  };
};
export { __x440 as subscribeLookInsideStackTune };
const __x441 = function (e) {
  J.add(e);
  return () => {
    J.delete(e);
  };
};
export { __x441 as subscribeSpineRowCoverBatch };
const __x442 = {
  current: {
    valid: false,
    coverQuat: {
      x: 0,
      y: 0,
      z: 0,
      w: 1
    },
    openYLift: 0,
    openForwardZ: 0
  }
};
export { __x442 as zineBookPoseLiveRef };
const __x443 = {
  current: {
    x: 0,
    y: -2,
    z: -18
  }
};
export { __x443 as zineFrontPortalOffsetLiveRef };
const __x444 = {
  current: 0.5
};
export { __x444 as zineFrontPortalScaleLiveRef };
const __x445 = {
  current: null
};
export { __x445 as zineReadAnchorLiveRef };
const __x446 = {
  current: {
    zoom: 1,
    panX: 0,
    panY: 0,
    openP: 0
  }
};
export { __x446 as zineReadAppliedLiveRef };
const __x447 = {
  current: null
};
export { __x447 as zineReadFrameLiveRef };
const __x448 = {
  current: {
    left: false,
    right: true
  }
};
export { __x448 as zineReadPagesLiveRef };
const __x449 = {
  current: {
    x: 0,
    y: 0
  }
};
export { __x449 as zineReadPanPxLiveRef };
const __x450 = {
  current: 1
};
export { __x450 as zineReadZoomLiveRef };
