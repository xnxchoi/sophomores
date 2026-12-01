// @ts-nocheck -- mechanical port of stripe.press module 67291 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.

export const m67291 = {};

let t = Math.PI * 1.1;
function A(e, a = t) {
  return Math.min(a, e * 6);
}
function a(e, t, A, i, o = 0, r) {
  let n = 1 - Math.pow(1 - e, t) - A * Math.pow(e, i);
  if (o <= 0 || !r) {
    return n;
  } else {
    return n + (r.headStart + (1 - A - r.headStart) * l(r.turnStart, r.turnEnd, e) - n) * o;
  }
}
let i = new Float64Array(193);
let o = new Float64Array(193);
let r = new Float64Array(193);
function n(e, t, A, a, n) {
  let l = t / 192;
  let s = e(0);
  let g = 0;
  let u = s;
  for (let t = 1; t <= 192; t += 1) {
    let a = e(t / 192);
    let i = (a - u) / l;
    if (A * i > g) {
      g = A * i;
    }
    u = a;
  }
  let c = g > 0.9 ? A * 0.9 / g : A;
  let f = 0;
  let d = 0;
  i[0] = -Math.sin(s) * c;
  o[0] = Math.cos(s) * c;
  r[0] = 0;
  for (let t = 1; t <= 192; t += 1) {
    let A = e((t - 0.5) / 192);
    f += Math.cos(A) * l;
    d += Math.sin(A) * l;
    let a = e(t / 192);
    i[t] = f - Math.sin(a) * c;
    o[t] = d + Math.cos(a) * c;
    r[t] = t * l - c * (a - s);
  }
  let h = e(1);
  let I = r[192];
  let p = 0;
  for (let e = 0; e < n; e += 1) {
    let A = e / (n - 1) * t;
    if (A >= I) {
      let t = A - I;
      a[e * 2] = i[192] + Math.cos(h) * t;
      a[e * 2 + 1] = o[192] + Math.sin(h) * t;
      continue;
    }
    while (p < 191 && r[p + 1] < A) {
      p += 1;
    }
    let l = r[p + 1] - r[p];
    let s = l > 1e-9 ? (A - r[p]) / l : 0;
    a[e * 2] = i[p] + (i[p + 1] - i[p]) * s;
    a[e * 2 + 1] = o[p] + (o[p + 1] - o[p]) * s;
  }
}
function l(e, t, A) {
  if (e === t) {
    if (A < e) {
      return 0;
    } else {
      return 1;
    }
  }
  let a = Math.min(1, Math.max(0, (A - e) / (t - e)));
  return a * a * (3 - a * 2);
}
function s(e, t) {
  let i = t / Math.PI;
  let o = i * Math.PI;
  let r = e.stiffness;
  let n = -Math.cos(o);
  let s = A(r, e.curlSweepMax);
  let g = Math.max(0.2, e.curlFrontPower ?? 2);
  let u = Math.max(0, e.curlEndReverse ?? 0);
  let c = Math.max(0.2, e.curlReversePower ?? 3);
  let f = e.liveTurn ? e.liveTurnRoll ?? 0 : o;
  let d = e.liveTurn ? e.liveCurl ?? 0 : n;
  let h = (e.liveTurn ? e.liveFlop ?? 0 : 0) * Math.max(0, (Math.sin(Math.PI * i) - 0.6) / 0.4);
  let I = -Math.tanh(d * 8);
  let p = Math.min(0.98, Math.max(0, e.liveTipFlopFromU ?? 0.5));
  let C = Math.max(0.05, e.liveTipFlopFalloff ?? 1);
  let m = e.liveTurn ? e.liveTipFlop ?? 0 : 0;
  let B = Math.min(1, Math.max(0, e.curlThin ?? 0));
  let E = e.curlThinShape;
  let v = e.liveTurn ? e.liveLift ?? 0 : 0;
  let Q = Math.max(0.01, e.liveLiftSpanU ?? 0.2);
  return e => f + d * s * a(e, g, u, c, B, E) + I * h * (e * e) + m * Math.pow(l(p, 1, e), C) + (v !== 0 ? v * l(0, Q, e) : 0);
}
const _x = 2;
const _x2 = function (e) {
  let {
    nodeCount: t,
    pageWidth: A
  } = e;
  let a = A / (t - 1);
  let i = new Float32Array(t * 2);
  let o = new Float32Array(t * 2);
  let r = new Float32Array(t * 2);
  for (let e = 0; e < t; e++) {
    i[e * 2] = e * a;
    i[e * 2 + 1] = 0;
    r[e * 2] = i[e * 2];
    r[e * 2 + 1] = 0;
  }
  return {
    positions: i,
    velocities: o,
    prevPositions: r,
    nodeCount: t,
    segmentLength: a,
    totalLength: A,
    initialized: false
  };
};
const _x3 = a;
const _x4 = A;
const _x5 = s;
const _x6 = n;
const _x7 = function (e, t) {
  let A = Math.cos(t);
  let a = Math.sin(t);
  for (let t = 0; t < e.nodeCount; t++) {
    let i = t * e.segmentLength;
    e.positions[t * 2] = A * i;
    e.positions[t * 2 + 1] = a * i;
    e.prevPositions[t * 2] = e.positions[t * 2];
    e.prevPositions[t * 2 + 1] = e.positions[t * 2 + 1];
    e.velocities[t * 2] = 0;
    e.velocities[t * 2 + 1] = 0;
  }
  e.initialized = false;
};
const _x8 = l;
const _x9 = function (e, t, i, o, r, g) {
  let {
    nodeCount: u,
    segmentLength: c
  } = e;
  let {
    stiffness: f,
    gravity: d,
    bendFalloff: h,
    flatRest: I,
    curlTurn: p
  } = t;
  let C = Math.PI / 180 * d;
  let m = o / Math.PI;
  let B = m * Math.PI;
  e.initialized = true;
  e.positions[0] = 0;
  e.positions[1] = 0;
  let E = Array(u);
  if (p) {
    let e = Math.max(0.01, t.curlWidth ?? 0.25);
    let i = Math.max(0.05, t.curlFrontBias ?? 1);
    let o = t.curlOvershoot ?? 0.5;
    let r = 1 - Math.min(1, Math.max(0, t.curlReadingFade ?? 1)) * Math.min(1, Math.max(0, t.readingProgress ?? 0));
    let n = -e + (1 + e * 2) * Math.pow(m, i);
    let s = A(f, t.curlSweepMax);
    let g = Math.max(0.2, t.curlFrontPower ?? 2);
    let c = Math.max(0, t.curlEndReverse ?? 0);
    let d = Math.max(0.2, t.curlReversePower ?? 3);
    for (let t = 0; t < u; t++) {
      let A = t / (u - 1);
      let i = a(A, g, c, d);
      let f = -s * i;
      let h = Math.PI + s * i;
      let I = 1 - l(n - e, n + e, A);
      let p = (A - n) / e;
      let C = Math.abs(p) < 1 ? (1 + Math.cos(Math.PI * p)) * 0.5 : 0;
      E[t] = (1 - I) * f + I * h + r * o * C;
    }
  } else {
    if (I) {
      n(s(t, o), (u - 1) * c, t.leafOffset ?? 0, e.positions, u);
      return;
    }
    let A = Math.PI / 2 + (m - 0.5) * C;
    E[0] = A;
    for (let e = 1; e < u; e++) {
      let t = Math.pow(e / (u - 1), h);
      let a = Math.min(1, (t < 0.5 ? t * 2 * t : 1 - (1 - t) * 2 * (1 - t)) * f);
      E[e] = A + (B - A) * a;
    }
  }
  for (let t = 1; t < u; t++) {
    let A = E[t];
    e.positions[t * 2] = e.positions[(t - 1) * 2] + Math.cos(A) * c;
    e.positions[t * 2 + 1] = e.positions[(t - 1) * 2 + 1] + Math.sin(A) * c;
  }
  let v = t.nestOffset ?? 0;
  if (v !== 0) {
    for (let t = 1; t < u; t++) {
      let A = 0.25 + t / (u - 1) * 0.75;
      let a = E[t];
      e.positions[t * 2] += -Math.sin(a) * v * A;
      e.positions[t * 2 + 1] += Math.cos(a) * v * A;
    }
  }
};
const _x0 = function (e, t = 0.5) {
  return l(Math.min(0.99, t), 1, Math.min(1, Math.abs(e)));
};
const _x1 = function (e, t, A) {
  return Math.max(1, t * (1 - Math.min(1, Math.max(0, A)) * l(0.5, 0.8, Math.min(1, Math.abs(e)))));
};
Object.defineProperties(m67291, {
  k: {
    enumerable: true,
    get: () => _x
  },
  K: {
    enumerable: true,
    get: () => _x2
  },
  u: {
    enumerable: true,
    get: () => _x3
  },
  l: {
    enumerable: true,
    get: () => _x4
  },
  J: {
    enumerable: true,
    get: () => _x5
  },
  t: {
    enumerable: true,
    get: () => _x6
  },
  Q: {
    enumerable: true,
    get: () => _x7
  },
  j: {
    enumerable: true,
    get: () => _x8
  },
  P: {
    enumerable: true,
    get: () => _x9
  },
  m: {
    enumerable: true,
    get: () => _x0
  },
  M: {
    enumerable: true,
    get: () => _x1
  }
});
