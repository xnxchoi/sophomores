// @ts-nocheck -- mechanical port of stripe.press module 45312 (artifacts tuning), unminified with webcrack; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import * as m73900 from "./scroll";

var t = m73900;
let o = Math.tan(Math.PI * 18 / 180 / 2) * 108;
function a(e, t, o, a, r) {
  if (r <= 0) {
    return e;
  }
  let n = 2 / Math.max(0.0001, a);
  let i = n * r;
  let l = 1 / (1 + i + i * 0.48 * i + i * 0.235 * i * i);
  let u = e - t;
  let c = (o.v + n * u) * r;
  o.v = (o.v - n * c) * l;
  let s = t + (u + c) * l;
  if (t - e > 0 == s > t) {
    o.v = ((s = t) - t) / r;
  }
  return s;
}
let r = Math.PI * -80 / 180;
let n = {
  8: Math.PI * 40 / 180
};
let i = {
  selected: 3,
  unselected: -12
};
let l = {
  selected: 0,
  unselected: -3
};
function u(e) {
  if (R(e)) {
    return l;
  } else {
    return i;
  }
}
let c = {
  current: {
    to: 0,
    lastStepMs: 0,
    nonce: 0
  }
};
let s = {
  current: {
    width: 0,
    slotX: [],
    w: [],
    camZ: 60,
    selectedRowY: -15
  }
};
function d(e, t) {
  if (t <= 0) {
    return e;
  }
  let o = t / 2;
  return ((e + o) % t + t) % t - o;
}
let h = {
  target: 0,
  value: 0,
  vel: {
    v: 0
  },
  appliedSel: -1,
  stamp: -1
};
let f = {
  current: false
};
let p = null;
let m = [];
let w = [];
function S() {
  return h.value;
}
function k(e, t, o) {
  if (t <= 0) {
    return false;
  }
  let a = c.current;
  let r = (Math.round(e) % t + t) % t;
  if (r === a.to) {
    return false;
  }
  let n = performance.now();
  return (!!o?.force || !(n - a.lastStepMs < 150)) && (a.to = r, a.lastStepMs = n, a.nonce += 1, true);
}
function g(e, t) {
  return k(c.current.to + e, t);
}
let v = {
  lastStep: null
};
let b = Math.PI * 8 / 180 * (7 / 6);
let x = {
  dx: 0,
  dy: 0,
  dz: 0,
  scale: 1,
  frameW: 1,
  frameH: 1,
  boxDx: 0,
  boxDy: 0,
  boxDz: 0,
  gapMul: 1
};
let M = {
  0: {
    scale: 1.325,
    frameW: 3.566,
    frameH: 3.71,
    dx: -3
  },
  1: {
    dx: -2,
    scale: 0.9375
  },
  2: {
    frameW: 2.534,
    frameH: 1.238,
    dx: -2
  },
  3: {
    scale: 1.278,
    frameW: 4.28,
    frameH: 4.256,
    dx: -1
  },
  4: {
    frameW: 1.451,
    frameH: 0.862,
    dx: 1.4
  },
  5: {
    scale: 0.917,
    frameW: 1.18,
    frameH: 0.702,
    dx: -3
  },
  6: {
    frameW: 3.478,
    frameH: 1.249,
    dx: -4
  },
  7: {
    scale: 1.115,
    frameW: 3.138,
    frameH: 1.666,
    dx: -5
  },
  8: {
    frameW: 3.192,
    frameH: 1.377,
    scale: 1,
    dx: -4
  },
  9: {
    scale: 1.158,
    dx: -4
  }
};
let D = {
  current: Object.fromEntries(Object.entries(M).map(([e, t]) => [e, {
    ...x,
    ...t
  }]))
};
let C = {
  current: new Map()
};
let y = {
  current: new Map()
};
let _ = {
  current: false
};
function B() {
  _.current = true;
}
let R = e => e < 900;
let P = t.k;
let L = {
  current: 0
};
function T(e) {
  let t = Math.max(0, Math.min(1, e));
  return t * t * (3 - t * 2);
}

const __x0 = r;
export { __x0 as Ic };
const __x1 = 16;
export { __x1 as vl };
const __x2 = P;
export { __x2 as f5 };
const __x3 = 2.2;
export { __x3 as ST };
const __x4 = 5;
export { __x4 as QT };
const __x5 = 0.5;
export { __x5 as XP };
const __x6 = 1.25;
export { __x6 as wO };
const __x7 = 450;
export { __x7 as Os };
const __x8 = 159;
export { __x8 as Lw };
const __x9 = 1.35;
export { __x9 as nx };
const __x10 = 1.5;
export { __x10 as Qr };
const __x11 = 34;
export { __x11 as zn };
const __x12 = 9 / 16;
export { __x12 as wc };
const __x13 = 0.75;
export { __x13 as rG };
const __x14 = "#ffffff";
export { __x14 as Dy };
const __x15 = 4;
export { __x15 as mU };
const __x16 = 6;
export { __x16 as W_ };
const __x17 = 10;
export { __x17 as FB };
const __x18 = 3;
export { __x18 as hb };
const __x19 = 1;
export { __x19 as Mb };
const __x20 = 6;
export { __x20 as SP };
const __x21 = 1;
export { __x21 as lW };
const __x22 = 9;
export { __x22 as mz };
const __x23 = 1;
export { __x23 as tE };
const __x24 = 0;
export { __x24 as Yb };
const __x25 = 4;
export { __x25 as mS };
const __x26 = 0;
export { __x26 as WN };
const __x27 = 2;
export { __x27 as WS };
const __x28 = 900;
export { __x28 as T5 };
const __x29 = 1.5625;
export { __x29 as J2 };
const __x30 = 0.75;
export { __x30 as PK };
const __x31 = x;
export { __x31 as GC };
const __x32 = {
  0: {
    scale: 0.79625,
    gapBeforeMul: 0.5,
    detailScale: 0.5625
  },
  1: {
    detailScale: 0.6375,
    detailScaleMobileMul: 0.75
  },
  2: {
    scale: 0.85,
    gapBeforeMul: 0.5,
    detailScale: 0.6825
  },
  3: {
    scale: 0.7875,
    gapBeforeMul: 0.5,
    detailScale: 0.5625
  },
  4: {
    scale: 0.637,
    gapBeforeMul: 0.7,
    detailScale: 0.5
  },
  5: {
    scale: 0.7,
    gapBeforeMul: 1.2,
    detailScale: 0.5
  },
  6: {
    scale: 0.85,
    gapBeforeMul: 0.5,
    detailScale: 0.6825
  },
  7: {
    scale: 0.875,
    gapBeforeMul: 1.2,
    detailScale: 0.5625
  },
  8: {
    scale: 0.85,
    detailScale: 0.525
  },
  9: {
    detailScale: 0.6375,
    detailScaleMobileMul: 0.75
  }
};
export { __x32 as gO };
const __x33 = n;
export { __x33 as lL };
const __x34 = 4;
export { __x34 as o2 };
const __x35 = 0.1;
export { __x35 as Cs };
const __x36 = 0.16;
export { __x36 as EU };
const __x37 = 0.8;
export { __x37 as En };
const __x38 = 1;
export { __x38 as bX };
const __x39 = 200;
export { __x39 as FI };
const __x40 = 600;
export { __x40 as On };
const __x41 = 0.35;
export { __x41 as CF };
const __x42 = 1.25;
export { __x42 as Hc };
const __x43 = 5;
export { __x43 as U3 };
const __x44 = 420;
export { __x44 as oj };
const __x45 = 15;
export { __x45 as VR };
const __x46 = 1.5;
export { __x46 as k_ };
const __x47 = 0.9;
export { __x47 as aT };
const __x48 = 32;
export { __x48 as dA };
const __x49 = 0.09;
export { __x49 as $H };
const __x50 = 150;
export { __x50 as a1 };
const __x51 = 100;
export { __x51 as Gj };
const __x52 = [{
  key: "front",
  label: "Front",
  yawDeg: 0,
  pitchDeg: 0
}, {
  key: "three-quarter",
  label: "3/4",
  yawDeg: 40,
  pitchDeg: 0
}, {
  key: "profile",
  label: "Profile",
  yawDeg: 90,
  pitchDeg: 0
}, {
  key: "top",
  label: "Top",
  yawDeg: 0,
  pitchDeg: -65
}];
export { __x52 as r5 };
const __x53 = 6;
export { __x53 as SA };
const __x54 = o;
export { __x54 as uQ };
const __x55 = 1;
export { __x55 as dp };
const __x56 = 0.3;
export { __x56 as IR };
const __x57 = 1.25;
export { __x57 as IZ };
const __x58 = 0.12;
export { __x58 as q3 };
const __x59 = 1.35;
export { __x59 as p8 };
const __x60 = -0.05;
export { __x60 as D };
const __x61 = 0.82;
export { __x61 as SX };
const __x62 = 0.92;
export { __x62 as x9 };
const __x63 = 0.6;
export { __x63 as F6 };
const __x64 = 1;
export { __x64 as R3 };
const __x65 = -0.2;
export { __x65 as L9 };
const __x66 = 0;
export { __x66 as mw };
const __x67 = 0.9;
export { __x67 as SU };
const __x68 = 1.5;
export { __x68 as dz };
const __x69 = 0.9;
export { __x69 as dM };
const __x70 = 0.3;
export { __x70 as TV };
const __x71 = 0.2;
export { __x71 as fk };
const __x72 = 1.35;
export { __x72 as Qt };
const __x73 = function (e, t, o) {
  if (h.stamp === e) {
    return;
  }
  h.stamp = e;
  let r = s.current;
  let n = c.current.to;
  if (!f.current && r.slotX.length > 0) {
    let e = r.slotX[n] ?? 0;
    if (h.appliedSel < 0) {
      h.target = e;
      h.value = e;
    } else if (r.width > 0) {
      h.target = e + r.width * Math.round((h.value - e) / r.width);
    } else {
      h.target = e;
    }
    h.appliedSel = n;
  }
  if (!f.current || p?.input === "wheel") {
    h.value = a(h.value, h.target, h.vel, p?.input === "wheel" ? 0.12 : 0.16, t);
  }
  for (let e = 0; e < o; e += 1) {
    let o = +(e === n);
    if (m[e] === undefined) {
      m[e] = o;
    }
    w[e] ||= {
      v: 0
    };
    m[e] = a(m[e], o, w[e], 0.18, t);
    if (Math.abs(o - m[e]) < 0.0001) {
      m[e] = o;
      w[e].v = 0;
    }
  }
};
export { __x73 as WJ };
const __x74 = function (e, t) {
  if (t) {
    return Math.PI / 2 + r + (n[e] ?? 0);
  } else {
    return 0;
  }
};
export { __x74 as If };
const __x75 = u;
export { __x75 as rl };
const __x76 = f;
export { __x76 as J };
const __x77 = function (e) {
  let t = s.current.camZ;
  let o = u(e);
  let a = t - o.selected;
  let r = t - o.unselected;
  if (a > 0.001) {
    return r / a;
  } else {
    return 1;
  }
};
export { __x77 as P$ };
const __x78 = function (e) {
  return T(m[e] ?? 0);
};
export { __x78 as Je };
const __x79 = function (e, t) {
  let o = Math.max(0, e + 159 + 80 - t);
  return t + o;
};
export { __x79 as tw };
const __x80 = {
  current: 0
};
export { __x80 as nc };
const __x81 = L;
export { __x81 as TH };
const __x82 = {
  current: 0
};
export { __x82 as Na };
const __x83 = {
  current: 0
};
export { __x83 as B_ };
const __x84 = {
  current: false
};
export { __x84 as LU };
const __x85 = y;
export { __x85 as iw };
const __x86 = {
  current: 2
};
export { __x86 as Fq };
const __x87 = function (e) {
  return (0.4 + Math.max(0, Math.min(1, (e - 500) / 1228)) * 0.7000000000000001) * (R(e) ? 0.6 : 1);
};
export { __x87 as dJ };
const __x88 = function (e) {
  return -((P - 16) / 2) / Math.max(1, e);
};
export { __x88 as wB };
const __x89 = function (e) {
  let t = Math.max(1, e);
  return Math.max(0.2, (t - P - 16) / t);
};
export { __x89 as yz };
const __x90 = R;
export { __x90 as JK };
const __x91 = C;
export { __x91 as Ys };
const __x92 = {
  current: false
};
export { __x92 as kG };
const __x93 = {
  current: -1
};
export { __x93 as it };
const __x94 = function (e) {
  return {
    ...x,
    ...M[e]
  };
};
export { __x94 as wa };
const __x95 = D;
export { __x95 as Lt };
const __x96 = s;
export { __x96 as f4 };
const __x97 = function (e) {
  return Math.max(0, Math.min(1, L.current - e));
};
export { __x97 as Jc };
const __x98 = {
  current: {
    active: false,
    index: -1,
    progress: 0,
    activeProgress: 0,
    closing: false
  }
};
export { __x98 as B9 };
const __x99 = {
  current: {
    x: 0,
    y: 0
  }
};
export { __x99 as S2 };
const __x100 = function (e, t) {
  if (t <= 0) {
    return false;
  }
  let o = e - c.current.to;
  return Math.abs(o -= t * Math.round(o / t)) <= 1;
};
export { __x100 as w7 };
const __x101 = {
  current: {
    p1: 0,
    p2: 0,
    q1: 0.5,
    q2: 0.5,
    visible: false,
    sceneY: 0
  }
};
export { __x101 as te };
const __x102 = {
  current: {
    p1: 0,
    p2: 0,
    sceneY: 0
  }
};
export { __x102 as Zl };
const __x103 = {
  current: {
    p1: 0,
    p2: 0,
    q1: 0.5,
    q2: 0.5
  }
};
export { __x103 as wt };
const __x104 = S;
export { __x104 as IQ };
const __x105 = _;
export { __x105 as ci };
const __x106 = c;
export { __x106 as IY };
const __x107 = {
  current: {
    index: -1,
    angle: 0,
    nonce: 0
  }
};
export { __x107 as P8 };
const __x108 = function (e, t) {
  return `/images/artifacts/views/${e}-${t}.jpg`;
};
export { __x108 as tU };
const __x109 = d;
export { __x109 as PY };
const __x110 = {
  current: false
};
export { __x110 as jZ };
const __x111 = function (e, t = "drag") {
  return !(s.current.slotX.length < 2) && !(e <= 0) && (p = {
    start: h.value,
    selection: c.current.to,
    unitsPerPixel: e,
    travel: 0,
    input: t
  }, f.current = true, t === "drag" && (h.vel.v = 0), true);
};
export { __x111 as IM };
const __x112 = function (e, t, o) {
  if (!o || t <= 1 || f.current) {
    v.lastStep = null;
    return;
  }
  let a = Math.round(e / 220);
  if (v.lastStep === null) {
    v.lastStep = a;
    return;
  }
  if (a === v.lastStep) {
    return;
  }
  let r = a > v.lastStep ? 1 : -1;
  if (g(r, t)) {
    v.lastStep += r;
  }
};
export { __x112 as BV };
const __x113 = T;
export { __x113 as hZ };
const __x114 = function (e, t = false) {
  let o = p;
  if (!o) {
    return;
  }
  p = null;
  f.current = false;
  let a = s.current;
  let r = o.selection;
  let n = o.input === "wheel";
  if (!t && (!n || !(Math.abs(o.travel) < e))) {
    let t = n ? h.target : S();
    let i = Infinity;
    for (let e = 0; e < a.slotX.length; e += 1) {
      let o = Math.abs(d(a.slotX[e] - t, a.width));
      if (o < i) {
        i = o;
        r = e;
      }
    }
    if (!n && r === o.selection && Math.abs(o.travel) >= e) {
      r += Math.sign(o.travel);
    }
  }
  k(r, a.slotX.length, {
    force: true
  });
  B();
};
export { __x114 as zQ };
const __x115 = function (e) {
  return D.current[e] ?? x;
};
export { __x115 as $v };
const __x116 = B;
export { __x116 as uh };
const __x117 = function (e) {
  if (p) {
    p.travel += e;
    h.target = p.start + p.travel * p.unitsPerPixel;
    if (p.input === "drag") {
      h.value = h.target;
    }
    B();
  }
};
export { __x117 as pO };
const __x118 = function (e, t) {
  let o = s.current;
  if (e == null || h.appliedSel < 0) {
    return;
  }
  let a = o.slotX[c.current.to] ?? e;
  let r = t > 0 ? Math.round((h.value - e) / t) : 0;
  let n = a - e + r * (o.width - t);
  h.value += n;
  h.target += n;
  if (p) {
    p.start += n;
  }
};
export { __x118 as u };
const __x119 = function (e, t) {
  let o = b * 6;
  let a = Math.min(e * -1, b * 0.999);
  let r = Math.min((a > 0 ? Math.min(a / Math.max(0.000001, 1 - a / b), o) : a) + t * -1, o);
  return -((r > 0 ? r / (1 + r / b) : r) * 1);
};
export { __x119 as Ar };
const __x120 = function (e) {
  let t = c.current.to;
  h.value = h.target = s.current.slotX[t] ?? 0;
  h.vel.v = 0;
  h.appliedSel = t;
  for (let o = 0; o < e; o += 1) {
    m[o] = +(o === t);
    (w[o] ??= {
      v: 0
    }).v = 0;
  }
};
export { __x120 as sU };
const __x121 = k;
export { __x121 as CQ };
const __x122 = a;
export { __x122 as IG };
const __x123 = g;
export { __x123 as Oa };
