// @ts-nocheck -- mechanical port of stripe.press module 64691 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import * as m91788 from "react";
import * as m82936 from "../lib/r3f-use-frame";
import * as m92381 from "../lib/r3f-use-three";
import * as m77964 from "../lib/r3f-use-loader";
import { m72889$ } from "./m72889";
import * as m99891 from "../lib/ktx2";
import * as m32369 from "../lib/three-core";
import * as m78424 from "../lib/three-renderer";
import { m69444$ } from "./m69444";
import { m48180$ } from "./m69444";
import { m12312$ } from "./m69444";
import { m49322$ } from "./m69444";
import { m28137$ } from "./m69444";
import { m14013$ } from "./m69444";
import { m48585$ } from "./m48585";
import { m55946$ } from "./m55946";
import { m28810$ } from "./m28810";
import * as m50016 from "../hub";
var t = m91788;
var A = m82936;
var a = m92381;
var i = m77964;
var o = __ns(m72889$);
var r = m99891;
var n = m32369;
var l = m78424;
var s = __ns(m69444$);
var g = __ns(m48180$);
var u = __ns(m12312$);
var c = __ns(m49322$);
var f = __ns(m28137$);
var d = __ns(m14013$);
var h = __ns(m48585$);
var I = __ns(m55946$);
var p = __ns(m28810$);
var C = m50016;
let m = `
uniform float uUvFlipX;
uniform float uNormalSign; // −1 for the mirror-reflected (negative-scale) left block, so its page faces light outward
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;
${d.r}
${f.b}

#include <common>
#include <shadowmap_pars_vertex>
${f.S}

void main() {
  vUv = vec2(mix(uv.x, 1.0 - uv.x, uUvFlipX), 1.0 - uv.y);
  vec3 N = normalize(normal) * uNormalSign;
  vec3 worldPos = position;
  vStretchPos = position;
  vNormal = normalize(normalMatrix * N);
  ${f.p}
  vec4 mvPosition = modelViewMatrix * vec4(worldPos, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  vViewPosition = -mvPosition.xyz;
  vec3 transformedNormal = vNormal;
  vec4 worldPosition = modelMatrix * vec4(worldPos, 1.0);
  #include <shadowmap_vertex>
}
`;
function B(e, t) {
  (0, p.o)(e, t);
}
let E = null;
function v(e) {
  let t = e ? parseInt(e.replace("#", ""), 16) : 0 / 0;
  if (Number.isFinite(t)) {
    return t;
  } else {
    return 16777215;
  }
}
function Q(e, t) {
  let A = Math.imul(e, 374761393) + Math.imul(t, 668265263);
  return (((A = Math.imul(A ^ A >>> 13, 1274126177)) ^ A >>> 16) >>> 0) / 4294967296;
}
function y(e, t) {
  let A = Math.floor(e);
  let a = Math.floor(t);
  let i = e - A;
  let o = t - a;
  let r = i * i * (3 - i * 2);
  let n = o * o * (3 - o * 2);
  let l = Q(A, a);
  let s = Q(A + 1, a);
  let g = Q(A, a + 1);
  return l + (s - l) * r + (g - l) * n + (l - s - g + Q(A + 1, a + 1)) * r * n;
}
let w = null;
let S = `
  float edgeAoCover = 1.0 - 0.33 * uEdgeCoverOcc * edgeAoBand(vEdgeAo.x, 0.56);
  float edgeAoSpine = 1.0 - 0.21 * edgeAoBand(vEdgeAo.y, 1.0);
  float edgeAoEnds = 1.0 - 0.12 * edgeAoBand(min(vEdgeAo.z, vEdgeAo.w), 0.32);
  float edgeAoMul = edgeAoCover * edgeAoSpine * edgeAoEnds;
  diffuseColor.rgb *= edgeAoMul * mix(vec3(1.0), occlusionLightHue(), clamp((1.0 - edgeAoMul) * 2.0, 0.0, 0.6));
`;
let x = `
varying vec4 vEdgeAo;
uniform float uEdgeCoverOcc;
float edgeAoBand(float d, float r) {
  float k = 1.0 - smoothstep(0.0, r, d);
  return k * k;
}
`;
let D = `
  vec2 edgeArtDx = dFdx(vEdgeArtUv.xy);
  vec2 edgeArtDy = dFdy(vEdgeArtUv.xy);
  // Texel j holds leaf j − 1, and leaf k spans [k − \xbd, k + \xbd), so texel j spans [j, j + 1) of tintL.
  float tintL = vEdgeArtUv.w + 1.5;
  float tintDx = dFdx(tintL);
  float tintDy = dFdy(tintL);
  float tintW = max(abs(tintDx) + abs(tintDy), 1e-4);
  if (vEdgeArtUv.z > 0.5) {
    int tintN = textureSize(uLeafTints, 0).x;
    float tintI = floor(tintL);
    float tintF = tintL - tintI;
    float tintMix = clamp(0.5 - min(tintF, 1.0 - tintF) / tintW, 0.0, 0.5);
    int tintJ = int(tintI);
    int tintNb = tintJ + (tintF < 0.5 ? -1 : 1);
    vec4 tint = mix(texelFetch(uLeafTints, ivec2(clamp(tintJ, 0, tintN - 1), 0), 0), texelFetch(uLeafTints, ivec2(clamp(tintNb, 0, tintN - 1), 0), 0), tintMix);
    float tintInvN = 1.0 / float(tintN);
    vec4 tintAvg = textureGrad(uLeafTints, vec2(tintL * tintInvN, 0.5), vec2(tintDx * tintInvN, 0.0), vec2(tintDy * tintInvN, 0.0));
    tint = mix(tint, tintAvg, smoothstep(0.75, 2.0, tintW));
    diffuseColor.rgb *= mix(vec3(1.0), sRGBTransferEOTF(vec4(tint.rgb, 1.0)).rgb, tint.a);
  }
  if (uEdgeArtOn > 0.5 && vEdgeArtUv.z > 0.5) {
    // Cap the sample footprint at ~4 texels (mip ≤ 2): an edge-on face is a sliver on screen, and a full-size footprint
    // averages the band into its neighbouring atlas cells.
    vec2 edgeArtSize = vec2(textureSize(uEdgeArtMap, 0));
    float edgeArtFoot = max(length(edgeArtDx * edgeArtSize), length(edgeArtDy * edgeArtSize));
    float edgeArtK = min(1.0, 4.0 / max(edgeArtFoot, 1e-4));
    vec3 edgeArt = textureGrad(uEdgeArtMap, vEdgeArtUv.xy, edgeArtDx * edgeArtK, edgeArtDy * edgeArtK).rgb;
    float edgeArtChroma = max(edgeArt.r, max(edgeArt.g, edgeArt.b)) - min(edgeArt.r, min(edgeArt.g, edgeArt.b));
    diffuseColor.rgb *= mix(vec3(1.0), sRGBTransferEOTF(vec4(edgeArt, 1.0)).rgb, smoothstep(0.03, 0.12, edgeArtChroma));
  }
`;
let M = `
varying vec4 vEdgeArtUv;
uniform sampler2D uEdgeArtMap;
uniform float uEdgeArtOn;
uniform sampler2D uLeafTints;
`;
let b = new WeakMap();
let R = null;
function F(e, t) {
  let A = new Uint8Array(e * 4).fill(255);
  for (let e = 3; e < A.length; e += 4) {
    A[e] = 0;
  }
  t(A);
  let a = new n.U7(A, e, 1, n.W1);
  a.colorSpace = n.Ik;
  a.magFilter = n.r8;
  a.minFilter = n.Q4;
  a.generateMipmaps = true;
  a.needsUpdate = true;
  return a;
}
function k(e) {
  if (!e || e.length === 0) {
    return R ??= F(1, () => {});
  }
  let t = b.get(e);
  if (!t) {
    t = F(Math.max(...e.map(e => e.to)) + 3, t => {
      for (let A of e) {
        let e = parseInt(A.color.slice(1), 16);
        for (let a = Math.max(0, A.from); a <= A.to; a++) {
          t.set([e >> 16 & 255, e >> 8 & 255, e & 255, 255], (a + 1) * 4);
        }
      }
    });
    b.set(e, t);
  }
  return t;
}
let L = () => "pressBlockEdgeArtAo";
let U = () => "pressBlockEdgeArt";
let N = new n.Es();
let P = null;
let _ = new Map();
const _x = function (e) {
  return !e || !!(0, I.k)() && e !== "/assets/three/book/shared/blank.png" || (0, p.g)(e);
};
const _x2 = B;
const _x3 = function (e = 1, a = false, i, o = true, r, l) {
  let s = (0, t.useMemo)(() => ({
    map: {
      value: null
    },
    on: {
      value: 0
    },
    tints: {
      value: k(undefined)
    }
  }), []);
  let u = !!l && l.length > 0;
  (0, A.f)(() => {
    let e = r?.value ?? null;
    s.map.value = e;
    s.on.value = e && !u ? 1 : 0;
    s.tints.value = k(l);
  });
  let c = (0, t.useMemo)(() => {
    var e;
    let t = function () {
      if (w) {
        return w;
      }
      if (typeof document === "undefined") {
        return null;
      }
      let e = function () {
        let e;
        e = 24301;
        let t = () => {
          let t = e = e + 1831565813 >>> 0;
          t = Math.imul(t ^ t >>> 15, t | 1);
          return (((t ^= t + Math.imul(t ^ t >>> 7, t | 61)) ^ t >>> 14) >>> 0) / 4294967296;
        };
        let A = new Float32Array(4096);
        let a = new Float32Array(4096);
        let i = new Float32Array(4096);
        let o = [];
        let r = [];
        let n = [];
        let l = [];
        for (let e = 0; e < 1032;) {
          o.push(e);
          r.push(0.08 + t() * t() * 0.32);
          n.push((t() - 0.5) * 0.04);
          let A = t();
          let a = t();
          l.push(A < 0.1 ? [a * -0.012, a * -0.006, a * 0.014] : A < 0.15 ? [a * 0.01, a * 0.004, a * -0.01] : [0, 0, 0]);
          e += 2.4 + t() * 2.4 + (t() < 0.05) * 2.5;
        }
        let s = 0;
        for (let e = 0; e < 4096; e++) {
          let t = e / 4;
          while (s + 1 < o.length && o[s + 1] <= t) {
            s++;
          }
          let g = o[s];
          let u = o[s + 1] ?? g + 3.5;
          let c = t - g;
          let f = u - t;
          let d = c < f ? r[s] * Math.exp(-(c * c) / 0.8450000000000001) : (r[s + 1] ?? 0.05) * Math.exp(-(f * f) / 0.8450000000000001);
          let h = Math.sin(Math.PI * Math.min(1, Math.max(0, c / (u - g)))) * 0.026;
          let I = (y(t / 37, 3.1) - 0.5) * 0.05 + (y(t / 160, 9.7) - 0.5) * 0.04;
          let p = 0.93 + n[s] + I + h - d;
          A[e] = p + l[s][0];
          a[e] = p + l[s][1];
          i[e] = p + l[s][2];
        }
        let g = new Uint8ClampedArray(1048576);
        for (let e = 0; e < 256; e++) {
          for (let t = 0; t < 1024; t++) {
            let o = (y(t / 28, e / 48) - 0.5) * 2 + (y(t / 90 + 7.3, e / 110 + 2.1) - 0.5) * 1.6;
            let r = Math.min(4094.999, Math.max(0, (t + o) * 4));
            let n = Math.floor(r);
            let l = r - n;
            let s = (y(t * 0.9, e / 7) - 0.5) * 0.03 + (Q(t + 9173, e) - 0.5) * 0.022;
            let u = (e * 1024 + t) * 4;
            g[u] = (A[n] + (A[n + 1] - A[n]) * l + s) * 255;
            g[u + 1] = (a[n] + (a[n + 1] - a[n]) * l + s) * 255;
            g[u + 2] = (i[n] + (i[n + 1] - i[n]) * l + s) * 255;
            g[u + 3] = 255;
          }
        }
        return g;
      }();
      let t = document.createElement("canvas");
      t.width = 1024;
      t.height = 256;
      t.getContext("2d")?.putImageData(new ImageData(e, 1024, 256), 0, 0);
      let A = new Uint8ClampedArray(e.length);
      for (let t = 0; t < 256; t++) {
        for (let a = 0; a < 1024; a++) {
          let i = (t * 1024 + a) * 4;
          let o = (a * 256 + t) * 4;
          A[o] = e[i];
          A[o + 1] = e[i + 1];
          A[o + 2] = e[i + 2];
          A[o + 3] = 255;
        }
      }
      let a = document.createElement("canvas");
      a.width = 256;
      a.height = 1024;
      a.getContext("2d")?.putImageData(new ImageData(A, 256, 1024), 0, 0);
      return w = {
        x: new n.Nk(t),
        y: new n.Nk(a)
      };
    }();
    let A = {
      value: 1
    };
    e = o ? A : null;
    let a = t => {
      t.uniforms.uEdgeArtMap = s.map;
      t.uniforms.uEdgeArtOn = s.on;
      t.uniforms.uLeafTints = s.tints;
      let A = "attribute vec4 edgeArtUv;\nvarying vec4 vEdgeArtUv;";
      let a = "  vEdgeArtUv = edgeArtUv;";
      let i = M;
      let o = D;
      if (e) {
        t.uniforms.uEdgeCoverOcc = e;
        A += "\nattribute vec4 edgeAo;\nvarying vec4 vEdgeAo;";
        a += "\n  vEdgeAo = edgeAo;";
        i += x;
        o += S;
        t.fragmentShader = t.fragmentShader.replace("#include <lights_pars_begin>", `#include <lights_pars_begin>
${g.f}`);
      }
      t.vertexShader = t.vertexShader.replace("#include <common>", `#include <common>
${A}`).replace("#include <begin_vertex>", `#include <begin_vertex>
${a}`);
      t.fragmentShader = t.fragmentShader.replace("#include <common>", `#include <common>
${i}`).replace("#include <map_fragment>", `#include <map_fragment>
${o}`);
    };
    let i = e => {
      let t = new n.aV({
        roughness: 0.85,
        metalness: 0,
        side: n.Vs
      });
      if (e) {
        let A = e.clone();
        A.wrapS = n.Jr;
        A.wrapT = n.Jr;
        A.colorSpace = n.nj;
        A.anisotropy = 8;
        A.needsUpdate = true;
        t.map = A;
      }
      t.onBeforeCompile = a;
      t.customProgramCacheKey = o ? L : U;
      return t;
    };
    return {
      edgeX: i(t?.x),
      edgeY: i(t?.y),
      coverOcc: A
    };
  }, [o, s]);
  let f = 0.125 + (e < 0 ? 0 : e > 1 ? 1 : e) * 0.875;
  let d = c.edgeX.map;
  if (d) {
    d.repeat.set(a ? -f : f, 1);
    d.offset.set(a ? f : 0, 0);
  }
  let h = c.edgeY.map;
  if (h) {
    h.repeat.set(1, a ? -f : f);
    h.offset.set(0, a ? f : 0);
  }
  let I = v(i);
  (0, t.useLayoutEffect)(() => {
    c.edgeX.color.setHex(14276045).multiply(N.setHex(I));
    c.edgeY.color.copy(c.edgeX.color);
  }, [c, I]);
  return c;
};
const _x4 = function (e) {
  let A = (0, a.f)(e => e.gl);
  let i = (0, o.f)("/assets/three/book/shared/blank.png");
  let r = v(e);
  let l = (0, t.useMemo)(() => function (e, t) {
    let A = _.get(t);
    if (A) {
      return A;
    }
    if (!P) {
      let t = e.clone();
      t.wrapS = n.FP;
      t.wrapT = n.FP;
      t.colorSpace = n.nj;
      t.repeat.set(25, 15);
      t.needsUpdate = true;
      P = t;
    }
    let a = new n.aV({
      map: P,
      color: t,
      roughness: 0.9,
      metalness: 0,
      side: n.Vs
    });
    _.set(t, a);
    return a;
  }(i, r), [i, r]);
  (0, t.useEffect)(() => {
    let e = l.map;
    if (e) {
      A.initTexture(e);
    }
  }, [A, l]);
  return l;
};
const _x5 = function (e = n.de, o = 1, g, f) {
  let {
    gl: Q
  } = (0, a.f)();
  let y = (0, t.useCallback)(e => {
    e.setTranscoderPath("/basis/");
    (0, r.w)(Q);
  }, [Q]);
  let w = (0, i.f)(r.R, (0, h.K)("shared_bump_paper"), y);
  let S = (0, t.useMemo)(() => function (e) {
    if (E) {
      return E;
    }
    let t = e.clone();
    t.wrapS = n.FP;
    t.wrapT = n.FP;
    t.colorSpace = n.Ik;
    t.needsUpdate = true;
    E = t;
    return t;
  }(w), [w]);
  let x = (0, t.useMemo)(() => {
    let e = new n.U7(new Uint8Array([255, 255, 255, 255]), 1, 1, n.W1);
    e.needsUpdate = true;
    return e;
  }, []);
  let D = (0, t.useMemo)(() => {
    var t;
    var A;
    let a = C.lookInsidePhysicsShaderTuningLiveRef.current;
    let i = new n.Es(a.specularR, a.specularG, a.specularB);
    let o = new n.Zg({
      vertexShader: m,
      fragmentShader: s.f,
      uniforms: (t = a.shininess, A = a.reflectiveness, {
        uUvFlipX: {
          value: 0
        },
        uChainData: {
          value: null
        },
        uPageWidth: {
          value: 1
        },
        uPageHeight: {
          value: 1
        },
        uStretchDebug: d.x,
        uNormalSign: {
          value: 1
        },
        uPageMap: {
          value: x
        },
        uPageMapBack: {
          value: x
        },
        uPageMapRepeat: {
          value: new n.wq(1, 1)
        },
        uFoilMap: {
          value: null
        },
        uFoilAmount: {
          value: 0
        },
        uBuckramMap: {
          value: x
        },
        uMarkerMap: {
          value: (0, u.E)()
        },
        uHighlightMap: {
          value: (0, u.E)()
        },
        bumpScaleBase: {
          value: 0.0416
        },
        uShadowGrain: {
          value: 0.15
        },
        uTime: {
          value: 0
        },
        uPageTurnProgress: {
          value: 0
        },
        uCurlAmount: {
          value: 0
        },
        uCurlPower: {
          value: 0.77
        },
        uCurlAngle: {
          value: 0
        },
        uCurlPivotU: {
          value: 0.25
        },
        uCurlPivotV: {
          value: 0.5
        },
        uCurlSpan: {
          value: 40
        },
        uCurlStretch: {
          value: 0
        },
        uCurlLiftSign: {
          value: 1
        },
        specular: {
          value: i.clone()
        },
        shininess: {
          value: t
        },
        reflectiveness: {
          value: A
        },
        uOpacity: {
          value: 1
        },
        uBounceScale: {
          value: 0.23
        },
        uBounceIntensity: {
          value: 0.34
        },
        uBounceVariation: {
          value: 0.85
        },
        uBounceColor: {
          value: new n.Es(100 / 255, 96 / 255, 99 / 255)
        },
        uPhysicsShadowPcfRadiusMul: {
          value: 1
        },
        uPhysicsShadowPasses: {
          value: 1
        },
        uPhysicsShadowColorDark: {
          value: new n.Es(0, 0, 0)
        },
        uPhysicsShadowColorMid: {
          value: new n.Es(0.5, 0.5, 0.5)
        },
        uPhysicsShadowColorLight: {
          value: new n.Es(1, 1, 1)
        },
        uHologramIntensity: {
          value: 0
        },
        uHologramTime: {
          value: 0
        },
        uHologramMouse: {
          value: new n.wq(0, 0)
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
          value: new n.cE(0.004, 0.015, 0.087)
        },
        uRadioIntensity: {
          value: 0
        },
        uRadioTime: {
          value: 0
        },
        uRadioRingFreq: {
          value: 44
        },
        uRadioRingSpeed: {
          value: 1.6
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
          value: new n.wq(0.78, 0.72)
        },
        uRadioTint: {
          value: new n.cE(0.02, 0.06, 0.09)
        },
        ...l.O.lights
      }),
      side: e,
      lights: true,
      defines: {
        USE_UV: ""
      },
      extensions: {
        derivatives: true
      },
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 4
    });
    o.onBeforeCompile = c.d;
    return o;
  }, [x, e]);
  D.uniforms.uNormalSign.value = o;
  (0, t.useEffect)(() => {
    D.uniforms.uBuckramMap.value = S;
    D.uniforms.uPageMap.value = x;
    D.uniforms.uPageMapBack.value = x;
  }, [D, S, x]);
  (0, t.useEffect)(() => {
    if (!g || (0, I.k)() && g !== "/assets/three/book/shared/blank.png") {
      D.uniforms.uPageMap.value = x;
      D.uniforms.uPageMapBack.value = x;
      D.uniforms.uPageMapRepeat.value.set(1, 1);
      return;
    }
    let e = g === "/assets/three/book/shared/blank.png";
    D.uniforms.uPageMapRepeat.value.set(e ? 25 : 1, e ? 15 : 1);
    let t = false;
    let A = (0, p.p)(g);
    B(g, A => {
      if (!t) {
        if (e) {
          A.wrapS = n.FP;
          A.wrapT = n.FP;
          A.needsUpdate = true;
        }
        D.uniforms.uPageMap.value = A;
        D.uniforms.uPageMapBack.value = A;
      }
    });
    return () => {
      t = true;
      A();
    };
  }, [D, x, g]);
  let M = v(f);
  (0, t.useEffect)(() => {
    let e = x.image.data;
    e[0] = M >> 16 & 255;
    e[1] = M >> 8 & 255;
    e[2] = M & 255;
    x.needsUpdate = true;
  }, [x, M]);
  (0, A.f)(e => {
    let t = C.lookInsidePhysicsShaderTuningLiveRef.current;
    let A = D.uniforms;
    A.uTime.value = e.clock.elapsedTime;
    A.shininess.value = t.shininess;
    A.reflectiveness.value = t.reflectiveness;
    A.bumpScaleBase.value = t.bumpScale;
    A.uShadowGrain.value = t.shadowGrain;
    let a = C.pageShadowQualityTuningLiveRef.current;
    A.uPhysicsShadowPcfRadiusMul.value = a.blurMul;
    A.uPhysicsShadowPasses.value = a.passes;
    let i = (0, C.shadowGradientColorsFromTheme)(C.activeBookThemeColorLiveRef.current);
    A.uPhysicsShadowColorMid.value.setRGB(i.mid[0], i.mid[1], i.mid[2]);
    A.uPhysicsShadowColorDark.value.setRGB(i.dark[0], i.dark[1], i.dark[2]);
    let o = a.colorLight;
    A.uPhysicsShadowColorLight.value.setRGB((o >> 16 & 255) / 255, (o >> 8 & 255) / 255, (o & 255) / 255);
    A.specular.value.setRGB(t.specularR, t.specularG, t.specularB);
  });
  return D;
};

export function m64691$(name) {
  switch (name) {
    case "F":
      return _x;
    case "l":
      return _x2;
    case "C":
      return _x3;
    case "n":
      return _x4;
    case "J":
      return _x5;
  }
  return undefined;
}

export const m64691 = __ns(m64691$);
