// @ts-nocheck -- mechanical port of stripe.press modules 64284, 99205 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import * as m91788 from "react";
import * as m82936 from "../lib/r3f-use-frame";
import * as m92381 from "../lib/r3f-use-three";
import * as m32369 from "../lib/three-core";
var t = m91788;
var A = m82936;
var a = m92381;
var i = m32369;
let o = {
  chromaticStrength: 0.0147,
  chromaticRadialFalloff: 0.96,
  scanlineFrequency: 817,
  scanlineSpeed: 10,
  scanlineStrength: 0.055,
  waveFrequency: 38.2,
  waveAmplitude: 0.0127,
  waveSpeed: 12,
  waveDirection: 6.2832,
  tintR: 0.004,
  tintG: 0.015,
  tintB: 0.087,
  fadeInSpeed: 6,
  fadeOutSpeed: 6,
  mouseLerpSpeed: 11.5
};
let r = {
  current: {
    ...o
  }
};
let n = {
  intensity: 0,
  time: 0,
  mouse: new i.wq(0, 0),
  lightBoost: 0,
  waveAmpMul: 1,
  chromaticTimeMul: 0
};
const _x = o;
const _x2 = ({
  active: e
}) => {
  let o = (0, t.useRef)(false);
  let l = (0, t.useRef)(null);
  let s = (0, t.useRef)(new i.wq(0, 0));
  let {
    size: g
  } = (0, a.f)();
  t.default.useEffect(() => {
    if (e) {
      l.current = setTimeout(() => {
        o.current = true;
      }, 50);
    } else {
      if (l.current) {
        clearTimeout(l.current);
        l.current = null;
      }
      o.current = false;
    }
    return () => {
      if (l.current) {
        clearTimeout(l.current);
      }
    };
  }, [e]);
  t.default.useEffect(() => {
    let e = e => {
      s.current.set(e.clientX / g.width * 2 - 1, -(e.clientY / g.height * 2 - 1));
    };
    window.addEventListener("pointermove", e);
    return () => window.removeEventListener("pointermove", e);
  }, [g]);
  (0, A.f)((e, t) => {
    let A = r.current;
    let a = +!!o.current;
    let i = a > n.intensity ? A.fadeInSpeed : A.fadeOutSpeed;
    n.intensity += (a - n.intensity) * Math.min(1, t * i);
    n.time += t;
    n.mouse.lerp(s.current, Math.min(1, t * A.mouseLerpSpeed));
    let l = n.time;
    let g = n.intensity;
    n.lightBoost = g * 0.3 * ((Math.sin(l * 1.7) * 0.5 + Math.sin(l * 2.9) * 0.3 + Math.sin(l * 0.7) * 0.2) * 0.5 + 0.5);
    n.waveAmpMul = 0.6 + ((Math.sin(l * 0.8) * 0.4 + Math.sin(l * 1.3 + 2.1) * 0.35 + Math.sin(l * 2.7 + 0.5) * 0.25) * 0.5 + 0.5) * 0.8;
    n.chromaticTimeMul = Math.sin(l * 1.3 + 2.1) * 0.5 + 0.5;
  });
  return null;
};
const _x3 = n;
const _x4 = r;
let l = {
  current: {
    ringFrequency: 69.8,
    ringSpeed: 1.53,
    ringStrength: 0.32,
    centerX: 1,
    centerY: 0,
    displaceAmp: 0.92,
    normalAmp: 0.09,
    noiseAmp: 0.28,
    noiseScale: 84,
    noiseSpeed: 6.5,
    tintR: 0.065,
    tintG: 0.064,
    tintB: 0.062,
    fadeInSpeed: 20,
    fadeOutSpeed: 10
  }
};
let s = {
  intensity: 0,
  time: 0
};
const _x5 = ({
  active: e
}) => {
  let a = (0, t.useRef)(false);
  let i = (0, t.useRef)(null);
  t.default.useEffect(() => {
    if (e) {
      i.current = setTimeout(() => {
        a.current = true;
      }, 50);
    } else {
      if (i.current) {
        clearTimeout(i.current);
        i.current = null;
      }
      a.current = false;
    }
    return () => {
      if (i.current) {
        clearTimeout(i.current);
      }
    };
  }, [e]);
  (0, A.f)((e, t) => {
    let A = l.current;
    s.time += t;
    let i = +!!a.current;
    let o = i > s.intensity ? A.fadeInSpeed : A.fadeOutSpeed;
    s.intensity += (i - s.intensity) * Math.min(1, t * o);
  });
  return null;
};
const _x6 = s;
const _x7 = l;

export function m64284$(name) {
  switch (name) {
    case "_":
      return _x;
    case "U":
      return _x2;
    case "e":
      return _x3;
    case "V":
      return _x4;
  }
  return undefined;
}

export const m64284 = __ns(m64284$);

export function m99205$(name) {
  switch (name) {
    case "U":
      return _x5;
    case "l":
      return _x6;
    case "V":
      return _x7;
  }
  return undefined;
}

export const m99205 = __ns(m99205$);
