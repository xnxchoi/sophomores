// @ts-nocheck -- mechanical port of stripe.press modules 69444, 48180, 49322, 28137, 14013, 47525, 12312 (shader chunks),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import * as m78424 from "../lib/three-renderer";
import * as m50016 from "../hub";
import * as m32369 from "../lib/three-core";

export const m69444 = {};
export const m48180 = {};
export const m49322 = {};
export const m28137 = {};
export const m14013 = {};
export const m47525 = {};
export const m12312 = {};

let t = `
vec3 occlusionLightHue() {
	vec3 c = vec3( 0.0 );
	#if NUM_DIR_LIGHTS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		c += directionalLights[ i ].color;
	}
	#pragma unroll_loop_end
	#endif
	float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
	return l > 1e-4 ? c / l : vec3( 1.0 );
}
`;
const _x = t;
Object.defineProperties(m48180, {
  f: {
    enumerable: true,
    get: () => _x
  }
});
var A = m78424;
let a = `
uniform float uPhysicsShadowPcfRadiusMul;
uniform float uPhysicsShadowPasses;
uniform vec3 uPhysicsShadowColorDark;
uniform vec3 uPhysicsShadowColorMid;
uniform vec3 uPhysicsShadowColorLight;

float physicsPageRand01( vec2 p ) {
	return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
}

// Map the shadow visibility (0 = full shadow … 1 = lit) through a 3-stop color gradient. Multiplies the directional
// light, so it both darkens (via the colors' luminance) and TINTS the shadow. Black/grey/white → plain grayscale.
// (The COLORED FILM GRAIN lives in the page fragment shaders' uShadowGrain block, not here.)
vec3 physicsPageShadowTint( float vis ) {
	float v = clamp( vis, 0.0, 1.0 );
	return ( v < 0.5 )
		? mix( uPhysicsShadowColorDark, uPhysicsShadowColorMid, v * 2.0 )
		: mix( uPhysicsShadowColorMid, uPhysicsShadowColorLight, ( v - 0.5 ) * 2.0 );
}

// Jittered shadow coord: a small FIXED penumbra dither (independent of the grain control) so passes>1 decorrelate
// and banding softens; the tap arg offsets each super-sample pass. litUnjit scales it off where fully lit.
vec4 physicsPageJitteredDirShadowCoordFromVec4( vec4 sc, float litUnjit, float tap ) {
	float jw = 0.35 * 0.00055 * clamp( 1.4 * ( 1.0 - litUnjit ), 0.0, 1.0 );
	vec2 seed = sc.xy + vec2( tap * 1.7, tap * 2.3 );
	vec2 j = ( vec2( physicsPageRand01( seed ), physicsPageRand01( seed + vec2( 3.13, 9.17 ) ) ) - 0.5 ) * jw;
	vec2 uvd = sc.xy + j * sc.w;
	return vec4( uvd.x, uvd.y, sc.z, sc.w );
}

// Average up to PHYSICS_PAGE_SHADOW_MAX_PASSES super-samples of the shadow map, each offset by a rotated poisson
// step (radius grows with the PCF blur) plus its own UV jitter. passes=1 → the original single tap.
#define PHYSICS_PAGE_SHADOW_MAX_PASSES 8
#if defined( SHADOWMAP_TYPE_PCF )
	#define PHYSICS_PAGE_SHADOW_SAMPLER sampler2DShadow
#else
	#define PHYSICS_PAGE_SHADOW_SAMPLER sampler2D
#endif
float physicsPageMultiTapShadow( PHYSICS_PAGE_SHADOW_SAMPLER smap, vec2 mapSize, float intensity, float bias, float radius, vec4 sc, float litUnjit ) {
	int passes = int( clamp( uPhysicsShadowPasses, 1.0, float( PHYSICS_PAGE_SHADOW_MAX_PASSES ) ) + 0.5 );
	float sum = 0.0;
	float wsum = 0.0;
	float spread = radius * 0.75;
	for ( int t = 0; t < PHYSICS_PAGE_SHADOW_MAX_PASSES; t ++ ) {
		if ( t >= passes ) break;
		float a = ( float( t ) + 0.5 ) * 2.3999632; // golden-angle spiral
		float rr = ( passes > 1 ) ? ( sqrt( ( float( t ) + 0.5 ) / float( passes ) ) * spread ) : 0.0;
		vec2 off = vec2( cos( a ), sin( a ) ) * rr;
		vec4 jc = physicsPageJitteredDirShadowCoordFromVec4( sc, litUnjit, float( t ) );
		jc.xy += off * jc.w * ( 1.0 / max( 1.0, mapSize.x ) );
		sum += getShadow( smap, mapSize, intensity, bias, radius, jc );
		wsum += 1.0;
	}
	return sum / max( 1.0, wsum );
}
#undef PHYSICS_PAGE_SHADOW_SAMPLER
`;
let i = /directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \], directionalLightShadow\.shadowMapSize, directionalLightShadow\.shadowIntensity, directionalLightShadow\.shadowBias, directionalLightShadow\.shadowRadius, vDirectionalShadowCoord\[ i \] \) : 1\.0;/;
let o = `		float _ppUnjit_UNROLLED_LOOP_INDEX = getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] );
		directLight.color *= ( directLight.visible && receiveShadow ) ? physicsPageShadowTint( physicsPageMultiTapShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius * max( 0.25, uPhysicsShadowPcfRadiusMul ), vDirectionalShadowCoord[ i ], _ppUnjit_UNROLLED_LOOP_INDEX ) ) : vec3( 1.0 );`;
const _x2 = a;
const _x3 = function (e) {
  e.fragmentShader = function (e) {
    if (!e.includes("#include <lights_fragment_begin>")) {
      return e;
    }
    let t = A.Y.lights_fragment_begin;
    if (i.test(t)) {
      t = t.replace(i, o);
      return e.replace("#include <lights_fragment_begin>", t);
    } else {
      return e;
    }
  }(e.fragmentShader);
};
Object.defineProperties(m49322, {
  T: {
    enumerable: true,
    get: () => _x2
  },
  d: {
    enumerable: true,
    get: () => _x3
  }
});
let r = `
uniform float uHologramIntensity;
uniform float uHologramTime;
uniform vec2 uHologramMouse;
uniform float uHologramScanlineFreq;
uniform float uHologramScanlineSpeed;
uniform float uHologramScanlineStrength;
uniform float uHologramChromaticStrength;
uniform float uHologramLightBoost;
uniform float uHologramWaveAmpMul;
uniform float uHologramChromaticTimeMul;
uniform vec3 uHologramTint;
uniform float uRadioIntensity;
uniform float uRadioTime;
uniform float uRadioRingFreq;
uniform float uRadioRingSpeed;
uniform float uRadioRingStrength;
uniform float uRadioNormalAmp;
uniform vec2 uRadioCenter;
uniform vec3 uRadioTint;
uniform float uRadioNoiseScale;
uniform float uRadioNoiseSpeed;
`;
let n = `
float radioHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float radioValueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = radioHash(i);
  float b = radioHash(i + vec2(1.0, 0.0));
  float c = radioHash(i + vec2(0.0, 1.0));
  float d = radioHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float radioGlitch(vec2 uvIn) {
  float c1 = radioValueNoise(uvIn * uRadioNoiseScale);
  float c2 = radioValueNoise(uvIn * uRadioNoiseScale * 0.37 + 11.3);
  float f1 = sin(uRadioTime * uRadioNoiseSpeed + c1 * 6.2831853) * 0.5 + 0.5;
  float f2 = sin(uRadioTime * uRadioNoiseSpeed * 1.7 + c2 * 6.2831853) * 0.5 + 0.5;
  return pow(c1 * f1, 3.0) * 0.7 + pow(c2 * f2, 2.0) * 0.3;
}
// Speech-like burst envelope (matches RadioWaveEffect): irregular phrase gating \xd7 syllable flutter.
float radioTalkEnv(float t) {
  float phrase = 0.55 * sin(t * 3.1) + 0.45 * sin(t * 1.7 + 1.4);
  float speaking = max(0.0, phrase);
  float syllable = 0.65 + 0.35 * sin(t * 9.0);
  return clamp(speaking * 1.8, 0.0, 1.0) * syllable;
}

float radioRingField(vec2 uvIn) {
  vec2 rUv = uvIn - uRadioCenter;
  float dist = length(rUv);
  float TAU = 6.2831853;
  // One carrier only — evenly spaced rings (detuned partials beat into uneven gaps).
  float rings = sin(dist * uRadioRingFreq - uRadioTime * uRadioRingSpeed * TAU) * 0.5 + 0.5;
  rings = pow(rings, 2.0);
  float edgeFade = 1.0 - smoothstep(0.0, 1.2, dist);
  // Each ring carries the loudness of its birth moment (talk env sampled at now − travel time to this
  // radius): a ring born during a word grows outward and only dies at the edge; pauses emit dim gaps —
  // the field never fades as a whole between words.
  float travelSpeed = max(1e-4, uRadioRingSpeed * TAU / max(1.0, uRadioRingFreq));
  float tBirth = uRadioTime - dist / travelSpeed;
  return rings * edgeFade * radioTalkEnv(tBirth);
}
`;
let l = `
  if (uRadioIntensity > 0.001 && uRadioNormalAmp > 0.0) {
    float _eps = 0.004;
    float _rC = radioRingField(vUv);
    float _rX = radioRingField(vUv + vec2(_eps, 0.0));
    float _rY = radioRingField(vUv + vec2(0.0, _eps));
    vec2 _grad = vec2(_rX - _rC, _rY - _rC) / _eps;
    normal = normalize(normal - vec3(_grad, 0.0) * uRadioNormalAmp * uRadioIntensity);
  }
`;
let s = `
  {
    vec2 _effUv = vec2(vUv.x, 1.0 - vUv.y);
    if (uHologramIntensity > 0.001) {
      float hI = uHologramIntensity;
      float wavePhase = vUv.y * uHologramScanlineFreq * 0.5 + uHologramTime * uHologramScanlineSpeed;
      float waveShift = sin(wavePhase) * 0.003 * hI * uHologramWaveAmpMul;
      float wavePhase2 = vUv.y * uHologramScanlineFreq * 0.0833 + uHologramTime * uHologramScanlineSpeed * 0.37;
      float waveShift2 = sin(wavePhase2) * 0.006 * hI * uHologramWaveAmpMul;
      vec2 shiftedUv = (_effUv + vec2(waveShift + waveShift2, 0.0)) * uPageMapRepeat;
      vec3 shiftedColor = texture2D(uPageMap, shiftedUv).rgb;
      outgoingLight = mix(outgoingLight, shiftedColor, 0.5 * hI);
      float scanline = sin(vUv.y * uHologramScanlineFreq + uHologramTime * uHologramScanlineSpeed) * uHologramScanlineStrength * hI;
      float scanline2 = sin(vUv.y * uHologramScanlineFreq / 6.0 + uHologramTime * uHologramScanlineSpeed * 0.61) * uHologramScanlineStrength * 0.7 * hI;
      outgoingLight += scanline + scanline2;
      float chromTime = sin(uHologramTime * 1.3 + 2.1) * 0.6 + sin(uHologramTime * 2.7) * 0.4;
      vec2 abDir = (uHologramMouse + vec2(chromTime * 0.3, chromTime * 0.2) * uHologramChromaticTimeMul) * uHologramChromaticStrength * hI;
      vec3 rSample = texture2D(uPageMap, shiftedUv + abDir * uPageMapRepeat).rgb;
      vec3 bSample = texture2D(uPageMap, shiftedUv - abDir * uPageMapRepeat).rgb;
      outgoingLight.r = mix(outgoingLight.r, rSample.r, 0.3 * hI);
      outgoingLight.b = mix(outgoingLight.b, bSample.b, 0.3 * hI);
      vec2 grainCoord = floor(gl_FragCoord.xy / 4.0);
      float grainSeed = fract(sin(dot(grainCoord, vec2(12.9898, 78.233)) + floor(uHologramTime * 12.0)) * 43758.5453);
      outgoingLight += (grainSeed - 0.5) * 0.08 * hI;
      outgoingLight *= 1.0 + uHologramLightBoost;
      outgoingLight += uHologramTint * hI;
    }
    if (uRadioIntensity > 0.001) {
      float wave = radioRingField(vUv) * uRadioIntensity;
      outgoingLight += uRadioTint * wave * (uRadioRingStrength / 0.16);
      outgoingLight *= 1.0 + wave * 0.35;
    }
  }
`;
let g = `
uniform float uRadioIntensity;
uniform float uRadioTime;
uniform float uRadioRingFreq;
uniform float uRadioRingSpeed;
uniform float uRadioDisplaceAmp;
uniform vec2 uRadioCenter;
uniform float uRadioNoiseAmp;
uniform float uRadioNoiseScale;
uniform float uRadioNoiseSpeed;
`;
let u = `
float radioHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float radioValueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = radioHash(i);
  float b = radioHash(i + vec2(1.0, 0.0));
  float c = radioHash(i + vec2(0.0, 1.0));
  float d = radioHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float radioGlitch(vec2 uvIn) {
  float c1 = radioValueNoise(uvIn * uRadioNoiseScale);
  float c2 = radioValueNoise(uvIn * uRadioNoiseScale * 0.37 + 11.3);
  float f1 = sin(uRadioTime * uRadioNoiseSpeed + c1 * 6.2831853) * 0.5 + 0.5;
  float f2 = sin(uRadioTime * uRadioNoiseSpeed * 1.7 + c2 * 6.2831853) * 0.5 + 0.5;
  return pow(c1 * f1, 3.0) * 0.7 + pow(c2 * f2, 2.0) * 0.3;
}
float radioNoiseSpikes(vec2 uvIn) {
  float cell = radioValueNoise(uvIn * uRadioNoiseScale);
  float flick = sin(uRadioTime * uRadioNoiseSpeed + cell * 6.2831853) * 0.5 + 0.5;
  return pow(cell * flick, 3.0);
}
// Speech-like burst envelope (matches RadioWaveEffect): irregular phrase gating \xd7 syllable flutter.
float radioTalkEnv(float t) {
  float phrase = 0.55 * sin(t * 3.1) + 0.45 * sin(t * 1.7 + 1.4);
  float speaking = max(0.0, phrase);
  float syllable = 0.65 + 0.35 * sin(t * 9.0);
  return clamp(speaking * 1.8, 0.0, 1.0) * syllable;
}

float radioRingField(vec2 uvIn) {
  vec2 rUv = uvIn - uRadioCenter;
  float dist = length(rUv);
  float TAU = 6.2831853;
  // One carrier only — evenly spaced rings (detuned partials beat into uneven gaps).
  float rings = sin(dist * uRadioRingFreq - uRadioTime * uRadioRingSpeed * TAU) * 0.5 + 0.5;
  rings = pow(rings, 2.0);
  float edgeFade = 1.0 - smoothstep(0.0, 1.2, dist);
  // Each ring carries the loudness of its birth moment (talk env sampled at now − travel time to this
  // radius): a ring born during a word grows outward and only dies at the edge; pauses emit dim gaps —
  // the field never fades as a whole between words.
  float travelSpeed = max(1e-4, uRadioRingSpeed * TAU / max(1.0, uRadioRingFreq));
  float tBirth = uRadioTime - dist / travelSpeed;
  return rings * edgeFade * radioTalkEnv(tBirth);
}
`;
let c = `
  if (uRadioIntensity > 0.001) {
    float _rw = radioRingField(vUv);
    worldPos += N * (_rw * uRadioDisplaceAmp) * uRadioIntensity;
  }
`;
const _x4 = n;
const _x5 = r;
const _x6 = s;
const _x7 = l;
const _x8 = c;
const _x9 = u;
const _x0 = g;
Object.defineProperties(m28137, {
  m: {
    enumerable: true,
    get: () => _x4
  },
  w: {
    enumerable: true,
    get: () => _x5
  },
  K: {
    enumerable: true,
    get: () => _x6
  },
  H: {
    enumerable: true,
    get: () => _x7
  },
  p: {
    enumerable: true,
    get: () => _x8
  },
  S: {
    enumerable: true,
    get: () => _x9
  },
  b: {
    enumerable: true,
    get: () => _x0
  }
});
var f = m50016;
let d = {
  value: 0
};
if (new URLSearchParams(window.location.search).has("stretchdbg")) {
  d.value = 1;
}
window.__stretchDebug = (e = true) => {
  d.value = +!!e;
  return d.value;
};
let h = `
uniform float uStretchDebug;
uniform float uPageWidth;
varying vec3 vStretchPos;
`;
let I = `
  if (uStretchDebug > 0.5) {
    vec3 dpx = dFdx(vStretchPos);
    vec3 dpy = dFdy(vStretchPos);
    vec2 dux = dFdx(vUv);
    vec2 duy = dFdy(vUv);
    float det = dux.x * duy.y - duy.x * dux.y;
    float su = abs(det) > 1e-12 ? length((dpx * duy.y - dpy * dux.y) / det) / max(uPageWidth, 1e-4) : 1.0;
    float band = mod(floor(vUv.x * 32.0), 2.0);
    vec3 dbg = mix(vec3(0.93), vec3(0.80), band);
    float e = su - 1.0;
    vec3 tint = e > 0.0 ? vec3(1.0, 0.12, 0.12) : vec3(0.12, 0.35, 1.0);
    dbg = mix(dbg, tint, clamp(abs(e) * 8.0, 0.0, 1.0));
    vec2 gq = vUv * 16.0;
    vec2 g = abs(fract(gq - 0.5) - 0.5) / max(fwidth(gq), vec2(1e-5));
    dbg = mix(dbg, vec3(0.0), (1.0 - clamp(min(g.x, g.y), 0.0, 1.0)) * 0.85);
    outgoingLight = dbg;
  }
`;
let p = {
  enabled: d.value > 0,
  frame: null,
  camera: null,
  pages: new Map(),
  blocks: new Map()
};
function C(e, t, A, a) {
  let i = e[3] * t + e[7] * A + e[11] * a + e[15] || 1;
  return [(e[0] * t + e[4] * A + e[8] * a + e[12]) / i, (e[1] * t + e[5] * A + e[9] * a + e[13]) / i, (e[2] * t + e[6] * A + e[10] * a + e[14]) / i];
}
function m(e) {
  let t = e[0];
  let A = e[4];
  let a = e[8];
  let i = e[1];
  let o = e[5];
  let r = e[9];
  let n = e[2];
  let l = e[6];
  let s = e[10];
  let g = o * s - r * l;
  let u = -(i * s - r * n);
  let c = i * l - o * n;
  let f = t * g + A * u + a * c || 1e-12;
  let d = [g / f, u / f, c / f, 0, -(A * s - a * l) / f, (t * s - a * n) / f, -(t * l - A * n) / f, 0, (A * r - a * o) / f, -(t * r - a * i) / f, (t * o - A * i) / f, 0, 0, 0, 0, 1];
  let h = e[12];
  let I = e[13];
  let p = e[14];
  d[12] = -(d[0] * h + d[4] * I + d[8] * p);
  d[13] = -(d[1] * h + d[5] * I + d[9] * p);
  d[14] = -(d[2] * h + d[6] * I + d[10] * p);
  return d;
}
if (p.enabled) {
  window.__pageProbe = {
    probe: p,
    tune: e => (0, f.setLookInsideStackTune)(e),
    hingeInset: e => {
      f.coverOpenHingeInsetLiveRef.current = e;
    },
    renderState: () => {
      let e = e => ({
        name: e.name,
        renderOrder: e.renderOrder,
        mats: [].concat(e.material ?? []).map(e => ({
          type: e.type,
          depthTest: e.depthTest,
          depthWrite: e.depthWrite,
          po: e.polygonOffset ? [e.polygonOffsetFactor, e.polygonOffsetUnits] : null,
          transparent: e.transparent,
          opacity: e.opacity,
          side: e.side
        }))
      });
      let t = null;
      for (let e = p.frame; e; e = e.parent) {
        if (e.name === "book") {
          t = e;
          break;
        }
      }
      let A = [];
      let a = t => {
        if (t.isSkinnedMesh) {
          A.push(e(t));
        }
        t.children.forEach(a);
      };
      if (t) {
        a(t);
      }
      return {
        covers: A,
        pages: [...p.pages.values()].slice(0, 2).map(t => e(t.mesh))
      };
    },
    coverOrigin: e => {
      let t = null;
      for (let e = p.frame; e; e = e.parent) {
        if (e.name === "book") {
          t = e;
          break;
        }
      }
      let A = t;
      while (A && A.parent && !A.parent.children.some(e => e.isBone)) {
        A = A.parent;
      }
      let a = {};
      let i = t => {
        if (t.isBone && (t.name === "frontcover1" || t.name === "backcover1")) {
          if (t.userData.probeBaseX === undefined) {
            t.userData.probeBaseX = t.position.x;
          }
          t.position.x = t.userData.probeBaseX * e;
          t.updateMatrix();
          a[t.name] = t.position.x;
        }
        t.children.forEach(i);
      };
      for (let e = t; e && (i(e), !(Object.keys(a).length >= 2)); e = e.parent);
      return a;
    },
    bones: () => {
      let e = null;
      for (let t = p.frame; t; t = t.parent) {
        if (t.name === "book") {
          e = t;
          break;
        }
      }
      let t = p.frame;
      t.updateWorldMatrix(true, false);
      let A = m(t.matrixWorld.elements);
      let a = {};
      let i = [];
      let o = e => {
        if (!i.length && e.isSkinnedMesh && e.skeleton) {
          i = e.skeleton.bones;
        }
        e.children.forEach(e => o(e));
      };
      if (e) {
        o(e);
      }
      let r = new Set();
      let n = e => {
        if (!r.has(e)) {
          r.add(e);
          if (i.length && !i.includes(e)) {
            e.children.forEach(n);
            return;
          }
          if (e.isBone && /cover|spine|endfold/.test(e.name)) {
            e.updateWorldMatrix(true, false);
            let t = e.matrixWorld.elements;
            let i = C(A, t[12], t[13], t[14]).map(e => +e.toFixed(3));
            a[e.name] = {
              parent: e.parent?.name,
              local: [e.position.x, e.position.y, e.position.z].map(e => +e.toFixed(4)),
              scale: [e.scale.x, e.scale.y, e.scale.z].map(e => +e.toFixed(3)),
              frame: i
            };
          }
          e.children.forEach(n);
        }
      };
      i.forEach(n);
      return a;
    },
    hide: (e, t = true) => {
      let A = e => {
        if (e) {
          e.visible = !t;
        }
      };
      if (e === "leftBlock" || e === "rightBlock") {
        for (let t of p.blocks.values()) {
          if (t.label === (e === "leftBlock" ? "left" : "right")) {
            A(t.mesh);
          }
        }
      } else if (e === "pages") {
        for (let e of p.pages.values()) {
          A(e.mesh);
        }
      } else if (e === "cover") {
        let e = null;
        for (let t = p.frame; t; t = t.parent) {
          if (t.name === "book") {
            e = t;
            break;
          }
        }
        let A = e => {
          if (e.isSkinnedMesh && /cover/i.test(e.name)) {
            e.visible = !t;
          }
          e.children.forEach(A);
        };
        if (e) {
          A(e);
        }
      }
    },
    dump: e => {
      let t = p.frame;
      if (!t) {
        return null;
      }
      if (e === "book") {
        for (let e = t; e; e = e.parent) {
          if (e.name === "book") {
            t = e;
            break;
          }
        }
      }
      t.updateWorldMatrix(true, false);
      let A = m(t.matrixWorld.elements);
      let a = (e, t, a, i) => {
        let o = C(e.matrixWorld.elements, t, a, i);
        return C(A, o[0], o[1], o[2]).map(e => +e.toFixed(5));
      };
      let i = [...p.pages.values()].filter(e => e.mesh && e.visible()).map(e => {
        e.mesh.updateWorldMatrix(true, false);
        let t = [];
        for (let A = 0; A < 33; A += 1) {
          t.push(a(e.mesh, e.data[A * 4], 0, e.data[A * 4 + 1]));
        }
        return {
          leaf: e.leaf,
          stackOff: e.stackOff,
          angle: +e.angle.toFixed(4),
          pts: t
        };
      });
      let o = [...p.blocks.values()].filter(e => e.mesh && (e => {
        let A = false;
        for (let a = e; a; a = a.parent) {
          if (!a.visible) {
            return false;
          }
          if (a === t) {
            A = true;
          }
        }
        return A;
      })(e.mesh)).map(e => {
        e.mesh.updateWorldMatrix(true, false);
        let t = e.geometry.groups[e.topGroup];
        let A = e.geometry.index.array;
        let i = new Set();
        for (let e = t.start; e < t.start + t.count; e += 1) {
          i.add(A[e]);
        }
        let o = e.geometry.attributes.position.array;
        let r = e.geometry.attributes.uv.array;
        let n = [...i];
        let l = Math.max(...n.map(e => o[e * 3 + 1]));
        let s = n.filter(e => Math.abs(o[e * 3 + 1] - l) < 0.0001).map(t => ({
          u: r[t * 2],
          p: a(e.mesh, o[t * 3], 0, o[t * 3 + 2])
        }));
        s.sort((e, t) => e.u - t.u);
        let g = e.geometry.groups[e.topGroup === 4 ? 5 : 4];
        let u = new Set();
        for (let e = g.start; e < g.start + g.count; e += 1) {
          u.add(A[e]);
        }
        let c = [...u];
        let f = Math.max(...c.map(e => o[e * 3 + 1]));
        let d = c.filter(e => Math.abs(o[e * 3 + 1] - f) < 0.0001).map(t => ({
          u: r[t * 2],
          p: a(e.mesh, o[t * 3], 0, o[t * 3 + 2])
        }));
        d.sort((e, t) => e.u - t.u);
        return {
          label: e.label,
          topLeaf: e.topLeaf,
          bottomLeaf: e.bottomLeaf,
          leaves: e.leaves,
          row: s,
          back: d
        };
      });
      let r = p.camera ? a(p.camera, 0, 0, 0) : null;
      let n = null;
      for (let e = t; e; e = e.parent) {
        if (e.name === "book") {
          n = e;
          break;
        }
      }
      let l = [];
      let s = e => {
        if (e.isSkinnedMesh && /cover/i.test(e.name) && e.getVertexPosition && e.geometry) {
          e.updateWorldMatrix(true, false);
          let t = new e.position.constructor();
          let A = [];
          for (let i = 0; i < e.geometry.attributes.position.count; i += 1) {
            e.getVertexPosition(i, t);
            let o = a(e, t.x, t.y, t.z);
            A.push(o);
          }
          let i = e.geometry.index;
          l.push({
            name: e.name,
            pts: A,
            tris: i ? Array.from(i.array) : []
          });
        }
        for (let t of e.children ?? []) {
          s(t);
        }
      };
      if (n) {
        s(n);
      }
      return {
        camera: r,
        pages: i,
        blocks: o,
        covers: l
      };
    }
  };
}
const _x1 = I;
const _x10 = h;
const _x11 = d;
const _x12 = "varying vec3 vStretchPos;";
const _x13 = p;
Object.defineProperties(m14013, {
  T: {
    enumerable: true,
    get: () => _x1
  },
  h: {
    enumerable: true,
    get: () => _x10
  },
  x: {
    enumerable: true,
    get: () => _x11
  },
  r: {
    enumerable: true,
    get: () => _x12
  },
  m: {
    enumerable: true,
    get: () => _x13
  }
});
let B = `
#define PHONG

varying vec2 vUv;
${h}
varying vec3 vNormal;

uniform sampler2D uPageMap;
uniform sampler2D uPageMapBack;
uniform sampler2D uBuckramMap;
uniform sampler2D uMarkerMap; // pencil black ink layer for this leaf/side (transparent where unmarked)
uniform sampler2D uHighlightMap; // highlighter layer: rgb = multiply color (yellow), a = coverage
uniform vec2 uPageMapRepeat; // albedo tiling (1,1 = normal page art; >1 tiles, e.g. the repeated Press-logo endpaper page)
uniform float uBackBleedScale; // 1 = normal show-through of the back page; 0 = opaque (thick endpaper leaves: first/last)
uniform float uPageTurnProgress;
uniform vec3 specular;
uniform float shininess;
uniform float reflectiveness;
uniform float uOpacity;
uniform float uBounceScale;
uniform float uBounceIntensity;
uniform float uBounceVariation;
uniform vec3 uBounceColor;
uniform float uUvFlipX; // 1 on turned (mirrored) pages — flips vUv.x, so recover the true spine coord below
uniform sampler2D uFoilMap; // foil stamp mask for this face (white = foil); only read when uFoilAmount > 0
uniform float uFoilAmount;  // 0 = no foil on this face (every page but a foil-stamped zine cover)

#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
${t}
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
${a}

uniform float bumpScaleBase;
uniform float uShadowGrain;
uniform float uTime;
${r}
${n}

vec3 perturbNormalBuckram( vec3 surfPos, vec3 surfNorm, vec2 uv ) {
  vec2 dSTdx = dFdx( uv );
  vec2 dSTdy = dFdy( uv );
  float Hll = bumpScaleBase * texture2D( uBuckramMap, uv ).x;
  float dBx = bumpScaleBase * texture2D( uBuckramMap, uv + dSTdx ).x - Hll;
  float dBy = bumpScaleBase * texture2D( uBuckramMap, uv + dSTdy ).x - Hll;
  vec3 vSigmaX = vec3( dFdx( surfPos.x ), dFdx( surfPos.y ), dFdx( surfPos.z ) );
  vec3 vSigmaY = vec3( dFdy( surfPos.x ), dFdy( surfPos.y ), dFdy( surfPos.z ) );
  vec3 R1 = cross( vSigmaY, surfNorm );
  vec3 R2 = cross( surfNorm, vSigmaX );
  float fDet = dot( vSigmaX, R1 );
  vec3 vGrad = sign( fDet ) * ( dBx * R1 + dBy * R2 );
  return normalize( abs( fDet ) * surfNorm - vGrad );
}

void main() {
  vec2 pageUv = vec2(vUv.x, 1.0 - vUv.y);
  // Paper bump: confine sampling to the bottom 3/4 of the shared texture — the top 1/4 of the source is
  // blank, so scale the sampled region up by 25% to crop it out. (Albedo still uses the full pageUv.)
  vec2 bumpUv = pageUv * 0.75;
  vec3 normal = perturbNormalBuckram( -vViewPosition, normalize(vNormal), bumpUv );
${l}

  vec3 albedo = texture2D(uPageMap, pageUv * uPageMapRepeat).rgb;
  float p = uPageTurnProgress;
  float edgeFade = 1.0 - clamp((p - 0.85) / 0.15, 0.0, 1.0);
  float outerBleed = mix(0.1, 0.3, clamp(p / 0.5, 0.0, 1.0)) * edgeFade * clamp(p * 50.0, 0.0, 1.0);
  float innerRise = clamp(p / 0.5, 0.0, 1.0) * 0.3;
  float innerFall = clamp((p - 0.5) / 0.2, 0.0, 1.0);
  float innerBleed = innerRise * (1.0 - innerFall) * edgeFade;
  float bleedStrength = mix(innerBleed, outerBleed, pageUv.x) * uBackBleedScale;
  vec2 backUv = vec2(1.0 - pageUv.x, pageUv.y);
  vec3 backBleed = texture2D(uPageMapBack, backUv, 1.0).rgb;
  albedo = mix(albedo, backBleed * 0.5 + albedo * 0.5, bleedStrength);
  // Ghost the mirrored back-page image faintly over the front, as if it shows through the paper — a little
  // when laying flat, more at the half-turn apex (where light can reach both sides). Pages stay fully opaque.
  // uBackBleedScale is 0 on the thick endpaper leaves (first/last) so nothing ghosts through them.
  // Blur the ghost: sample a lower-res mip (bias 2.5) and average a few jittered taps so the previous page reads
  // as a soft, scattered impression rather than a crisp mirror. Applied at 60% of the old opacity (40% less).
  // Blur reduced ~50% (mip bias 3.5→2.5 = half the footprint radius; jitter offsets halved).
  vec3 ghostBleed = (
      texture2D(uPageMapBack, backUv, 2.5).rgb
    + texture2D(uPageMapBack, backUv + vec2( 0.005,  0.0035), 2.5).rgb
    + texture2D(uPageMapBack, backUv + vec2(-0.004,  0.0045), 2.5).rgb
    + texture2D(uPageMapBack, backUv + vec2( 0.0035, -0.005), 2.5).rgb
    + texture2D(uPageMapBack, backUv + vec2(-0.0045, -0.0035), 2.5).rgb
  ) * 0.2;
  float ghostMix = (0.0672 + 0.126 * sin(p * PI)) * uBackBleedScale * 0.6;
  albedo = mix(albedo, ghostBleed, ghostMix);
  // Marker-tool ink: composite black over the page art where the user drew (alpha = ink coverage).
  vec4 highlightInk = texture2D(uHighlightMap, pageUv);
  albedo *= mix(vec3(1.0), highlightInk.rgb, highlightInk.a); // highlighter MULTIPLIES onto the art
  vec4 markerInk = texture2D(uMarkerMap, pageUv);
  albedo = mix(albedo, vec3(0.0), markerInk.a); // pencil ink over the top
  vec4 diffuseColor = vec4(albedo, uOpacity);
  float foilCov = uFoilAmount > 0.0 ? texture2D(uFoilMap, pageUv).r * uFoilAmount : 0.0;

  float specularStrength = reflectiveness;

  ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );

  #include <lights_phong_fragment>
  #include <lights_fragment_begin>
  #include <lights_fragment_maps>
  #include <lights_fragment_end>

  vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
                     + reflectedLight.directSpecular + reflectedLight.indirectSpecular;

  /**
   * FOIL STAMP (a zine cover — Built to Grow's silver pattern). A matte, gritty silver rather than a mirror: the stamp
   * sits on uncoated stock, so it reads as pale metal with a soft sheen that slides across as the zine tilts, broken up
   * by the paper's tooth. Cousin of the Nomad cover's foil (Book FragmentShader "FOIL GLINT") with the rainbow turned
   * down to a trace and the grain turned up.
   *   irr      what the lights put on the page here (the lit albedo with the albedo taken back out), so the foil keeps
   *            the scene's light colour and falls into the same shadows as the paper around it.
   *   band     the sheen: a broad highlight placed by the surface normal and the position on the page, both in view
   *            space, so tilting the zine or moving across it walks the bright band over the stamp.
   *   nA / nB  grit at two sizes, fixed to the page. The fine one fades out as its cells shrink under a pixel, so a
   *            small or distant cover holds a steady silver instead of crawling.
   */
  if (foilCov > 0.001) {
    vec3 irr = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(albedo, vec3(0.05));
    vec2 gA = floor(pageUv * vec2(540.0, 810.0));
    vec2 gB = floor(pageUv * vec2(230.0, 345.0));
    float gFade = clamp(1.0 / max(1e-4, fwidth(pageUv.x) * 540.0), 0.0, 1.0);
    float nA = mix(0.5, fract(sin(dot(gA, vec2(12.9898, 78.233))) * 43758.5453), gFade);
    float nA2 = mix(0.5, fract(sin(dot(gA, vec2(39.3467, 11.1357))) * 24634.6345), gFade);
    float nB = fract(sin(dot(gB, vec2(63.7264, 92.1234))) * 19928.1863);
    vec3 fN = normalize(normal + vec3(nA - 0.5, nA2 - 0.5, 0.0) * 0.04);
    float band = 0.5 + 0.5 * sin(fN.x * 9.0 - fN.y * 6.0 + vViewPosition.x * 0.22 - vViewPosition.y * 0.15);
    float sheen = band * band;
    // What it reflects: satin silver that picks up the room — cool where it faces the sky side of the sweep, a warm
    // peach where it faces the other — in one smooth gradient across the stamp (Nick's photo, 2026-11-16), plus a trace
    // of the Nomad foil's rainbow.
    float envT = smoothstep(0.15, 0.95, 0.5 + 0.5 * sin(fN.x * 7.0 + fN.y * 4.0 + vViewPosition.x * 0.14 + vViewPosition.y * 0.2 + 1.3));
    vec3 foilCol = mix(vec3(0.86, 0.89, 0.94), vec3(1.0, 0.76, 0.6), envT * 0.6) * (1.0 + 0.55 * sheen);
    vec3 irid = 0.5 + 0.5 * cos(6.2831853 * (band * 0.9 + fN.x * 1.5 + vec3(0.0, 0.33, 0.67)));
    foilCol *= mix(vec3(1.0), 0.6 + 0.8 * irid, 0.08);
    // Grit: the stock's tooth showing through the stamp — a fine, low-contrast grain, not glitter. Finer cells, half the
    // contrast and a little less metal over the paper than the first pass, which read gritty and too foily on the
    // Scaling Era cover (Nick, 2026-11-16).
    foilCol *= 0.97 + 0.05 * (nA - 0.5) + 0.03 * (nB - 0.5);
    outgoingLight = mix(outgoingLight, foilCol * irr + reflectedLight.directSpecular, foilCov * (0.86 + 0.03 * nB));
  }

  // Soft inter-page bounce: a smooth warm gradient glowing from the gutter outward on BOTH facing pages
  // (radiosity-style fill) — brightest at the spine, fading toward the fore-edge, with a gentle extra lift on the
  // curl (surfaces tilted away from view). Uses only the UV gradient + the analytic vNormal (no screen-space
  // derivatives), so it reads as a clean gradient with no texture striping. uBounce*: Intensity = strength,
  // Scale = reach, Variation = falloff shape (soft↔tight, never zero), Color = tint.
  vec3 Nb = normalize(vNormal);
  vec3 viewDirB = normalize(vViewPosition);
  // Distance from the spine, flip-independent: turned pages mirror vUv.x, so the spine sits at x=1 there.
  float spineCoord = mix(pageUv.x, 1.0 - pageUv.x, uUvFlipX);
  float gutterFall = pow(1.0 - smoothstep(0.0, max(0.05, uBounceScale), spineCoord), max(0.25, uBounceVariation));
  float curlLift = pow(clamp(1.0 - abs(dot(Nb, viewDirB)), 0.0, 1.0), 1.5);   // extra on the tilted/curled surface
  float refl = gutterFall * (0.8 + 0.6 * curlLift);
  outgoingLight += uBounceColor * refl * uBounceIntensity * 0.6;
  // Gutter contact shade: a narrow band where the spread dives into the spine, deeper where the page curls away from
  // view. Quadratic falloff so it stays a crease shade rather than a wash over the bounce glow above; it leans toward
  // the lights' hue as it deepens so it isn't grey.
  float gutterBand = 1.0 - smoothstep(0.0, 0.14, spineCoord);
  float gutterShade = 0.18 * gutterBand * gutterBand * (0.6 + 0.4 * curlLift);
  // The crease itself: a much narrower, darker core down the very middle of the gutter, on top of the band, so the
  // spread reads as diving into the spine rather than just dimming toward it (Nick, 2026-11-13). Cubed, so it is gone
  // within a few percent of the page width and never reaches the text column.
  float gutterCore = 1.0 - smoothstep(0.0, 0.045, spineCoord);
  gutterShade = min(0.6, gutterShade + 0.34 * gutterCore * gutterCore * gutterCore);
  outgoingLight *= (1.0 - gutterShade) * mix(vec3(1.0), occlusionLightHue(), clamp(gutterShade * 3.3, 0.0, 0.6));

  // Film grain — stronger in shadows, animated like shadow catcher. COLORED (not monochromatic): each channel gets
  // its own independent noise (different seeds) so it reads like real film grain, not a grey luminance dither.
  vec2 grainCoord = gl_FragCoord.xy + fract(uTime * 7.13) * 100.0;
  vec3 grain = vec3(
    fract(sin(dot(grainCoord, vec2(12.9898, 78.233))) * 43758.5453),
    fract(sin(dot(grainCoord, vec2(39.3467, 11.1357))) * 24634.6345),
    fract(sin(dot(grainCoord, vec2(63.7264, 92.1234))) * 19928.1863)
  ) - 0.5;
  float grainLum = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
  float grainShadowMask = 0.3 + 0.7 * (1.0 - smoothstep(0.3, 1.2, grainLum));
  outgoingLight += grain * grainShadowMask * uShadowGrain * 0.75;
${s}

  // Page-edge thickness illusion: only reveals when that specific edge rotates toward the camera (silhouette).
  // Each edge has an outward direction perpendicular to the page face; the effect strength is gated by how much
  // that edge direction faces the view (dot > 0 = visible edge, dot ≤ 0 = edge faces away = no effect).
  {
    float edgeBand = 0.006;
    vec3 viewDir = normalize(vViewPosition);
    vec3 N = normalize(vNormal);
    // Approximate the page's local tangent (along width/U) and bitangent (along height/V) from screen derivatives.
    vec3 T = normalize(dFdx(vViewPosition));
    vec3 B = normalize(dFdy(vViewPosition));
    // Each edge's outward normal (perpendicular to page face, pointing OUT from that edge):
    // fore-edge (+U direction = T), top (+V = B), bottom (-V = -B)
    float foreVis = max(0.0, dot(viewDir, T));   // visible when fore-edge faces camera
    float topVis = max(0.0, dot(viewDir, B));    // visible when top edge faces camera
    float botVis = max(0.0, dot(viewDir, -B));   // visible when bottom edge faces camera
    float foreEdge = smoothstep(1.0 - edgeBand, 1.0, vUv.x) * foreVis;
    float topEdge = smoothstep(1.0 - edgeBand, 1.0, vUv.y) * topVis;
    float botEdge = smoothstep(edgeBand, 0.0, vUv.y) * botVis;
    float edge = max(foreEdge, max(topEdge, botEdge));
    // Fresnel on the edge: edge-on to camera = bright catch; face-on = darken (absorption).
    float facingCamera = abs(dot(N, viewDir));
    float edgeLighting = mix(1.4, 0.7, facingCamera);
    outgoingLight = mix(outgoingLight, outgoingLight * edgeLighting, edge);
  }

${I}
  gl_FragColor = vec4( outgoingLight, diffuseColor.a );
}
`;
const _x14 = B;
Object.defineProperties(m69444, {
  f: {
    enumerable: true,
    get: () => _x14
  }
});
var E = m32369;
let v = ["highlighter"];
let Q = {
  pink: {
    body: "#ff5fa8",
    collar: "#e8458c",
    nib: "#ff8fc1",
    ink: [255, 150, 200],
    inkAlpha: 0.48
  },
  yellow: {
    body: "#f4e400",
    collar: "#e6b800",
    nib: "#f0a83c",
    ink: [255, 240, 130],
    inkAlpha: 0.8
  }
};
function y(e, t, A, a) {
  return `${e}:${t}:${A}:${a}`;
}
let w = {
  current: null
};
let S = null;
let x = new Set();
function D(e) {
  if (S !== e) {
    S = e;
    w.current = e;
    x.forEach(e => e());
  }
}
let M = "yellow";
let b = new Map();
let R = new Map();
let F = "pressPageMarks";
let k = false;
function L() {
  if (!k) {
    k = true;
    try {
      let e = window.localStorage.getItem(F);
      if (!e) {
        return;
      }
      let t = JSON.parse(e);
      if (!t || typeof t != "object") {
        return;
      }
      for (let e of Object.keys(t)) {
        for (let A of Object.keys(t[e])) {
          let a = t[e][A];
          ["front", "back"].forEach(t => {
            let i = a[t];
            if (i) {
              v.forEach(a => {
                let o = i[a];
                if (Array.isArray(o) && o.length) {
                  b.set(y(e, Number(A), t, a), o);
                }
              });
            }
          });
        }
      }
    } catch {}
  }
}
let U = null;
function N(e) {
  R.get(e)?.forEach(e => e());
}
function P(e) {
  L();
  return b.get(e) ?? [];
}
function _(e, t) {
  let A = R.get(e);
  if (!A) {
    A = new Set();
    R.set(e, A);
  }
  A.add(t);
  return () => {
    A.delete(t);
  };
}
function T(e, t, A, a = "yellow") {
  L();
  let i = b.get(e) ?? [];
  i.push({
    pts: [{
      u: t,
      v: A
    }],
    color: a
  });
  b.set(e, i);
  N(e);
}
function G(e, t, A) {
  let a = t.x - e.x;
  let i = t.y - e.y;
  let o = Math.hypot(a, i);
  if (o <= A || o < 0.000001) {
    return t;
  }
  let r = A / o;
  return {
    x: e.x + a * r,
    y: e.y + i * r
  };
}
const _x15 = ["pink", "yellow"];
const _x16 = Q;
const _x17 = function (e, t, A) {
  let a = b.get(e);
  if (a && a.length) {
    a[a.length - 1].pts.push({
      u: t,
      v: A
    });
    N(e);
  } else {
    T(e, t, A);
  }
};
const _x18 = T;
const _x19 = function (e) {
  let t = b.get(e);
  if (t && t.length && t[t.length - 1].pts.length < 2) {
    t.pop();
    if (!t.length) {
      b.delete(e);
    }
    N(e);
  }
  if (U != null) {
    clearTimeout(U);
  }
  U = setTimeout(() => {
    U = null;
    try {
      let e = {};
      b.forEach((t, A) => {
        if (!t.length) {
          return;
        }
        let a = function (e) {
          let t = e.split(":");
          if (t.length < 4) {
            return null;
          }
          let A = t.pop();
          let a = t.pop();
          let i = t.pop();
          return {
            bookId: t.join(":"),
            leaf: i,
            side: a,
            tool: A
          };
        }(A);
        if (a) {
          e[a.bookId] ??= {};
          e[a.bookId][a.leaf] ??= {};
          e[a.bookId][a.leaf][a.side] ??= {};
          e[a.bookId][a.leaf][a.side][a.tool] = t;
        }
      });
      window.localStorage.setItem(F, JSON.stringify(e));
    } catch {}
  }, 400);
};
const _x20 = function () {
  return S;
};
const _x21 = function () {
  return M;
};
const _x22 = P;
const _x23 = y;
const _x24 = w;
const _x25 = function (e) {
  if (S === "highlighter" && M === e) {
    D(null);
  } else {
    if (M !== e) {
      M = e;
      x.forEach(e => e());
    }
    D("highlighter");
  }
};
const _x26 = D;
const _x27 = _;
const _x28 = function (e) {
  x.add(e);
  return () => {
    x.delete(e);
  };
};
const _x29 = function (e) {
  D(S === e ? null : e);
};
Object.defineProperties(m47525, {
  w: {
    enumerable: true,
    get: () => _x15
  },
  u: {
    enumerable: true,
    get: () => _x16
  },
  g: {
    enumerable: true,
    get: () => _x17
  },
  Z: {
    enumerable: true,
    get: () => _x18
  },
  $: {
    enumerable: true,
    get: () => _x19
  },
  s: {
    enumerable: true,
    get: () => _x20
  },
  z: {
    enumerable: true,
    get: () => _x21
  },
  E: {
    enumerable: true,
    get: () => _x22
  },
  l: {
    enumerable: true,
    get: () => _x23
  },
  m: {
    enumerable: true,
    get: () => _x24
  },
  C: {
    enumerable: true,
    get: () => _x25
  },
  e: {
    enumerable: true,
    get: () => _x26
  },
  i: {
    enumerable: true,
    get: () => _x27
  },
  t: {
    enumerable: true,
    get: () => _x28
  },
  f: {
    enumerable: true,
    get: () => _x29
  }
});
let H = {
  highlighter: {
    widthPx: 21
  }
};
let O = new Map();
let q = null;
function Y() {
  if (!q) {
    (q = new E.U7(new Uint8Array([0, 0, 0, 0]), 1, 1, E.W1)).needsUpdate = true;
  }
  return q;
}
function J(e, t) {
  return {
    x: e * 1024,
    y: (1 - t) * 1024
  };
}
function W(e, t, A) {
  let a = e.canvas.getContext("2d");
  if (!a) {
    return;
  }
  let i = H[A];
  a.clearRect(0, 0, 1024, 1024);
  a.lineWidth = i.widthPx;
  a.lineJoin = "round";
  a.lineCap = "round";
  for (let e of P(t)) {
    let t = e.pts;
    if (!t.length) {
      continue;
    }
    let A = Q[e.color ?? "yellow"];
    let o = `rgba(${A.ink.join(",")},${A.inkAlpha})`;
    a.strokeStyle = o;
    a.fillStyle = o;
    if (t.length === 1) {
      let e = J(t[0].u, t[0].v);
      a.beginPath();
      a.arc(e.x, e.y, i.widthPx / 2, 0, Math.PI * 2);
      a.fill();
      continue;
    }
    let r = {
      last: J(t[0].u, t[0].v),
      prev: null
    };
    a.beginPath();
    a.moveTo(r.last.x, r.last.y);
    for (let e = 1; e < t.length; e++) {
      let A = J(t[e].u, t[e].v);
      let i = function (e, t, A = 0.5, a = 0.45) {
        let i = e.last;
        if (!i) {
          return null;
        }
        let o = t.x - i.x;
        let r = t.y - i.y;
        let n = Math.hypot(o, r);
        if (n < A) {
          return null;
        }
        let l = e.prev;
        let s = l ?? {
          x: i.x - o,
          y: i.y - r
        };
        let g = {
          x: t.x + o,
          y: t.y + r
        };
        let u = a;
        if (l) {
          let e = i.x - l.x;
          let t = i.y - l.y;
          let A = Math.hypot(e, t);
          if (A > 0.001) {
            let a = Math.acos(Math.min(1, Math.max(-1, e / A * (o / n) + t / A * (r / n))));
            if (a > Math.PI / 5) {
              u *= 1 - Math.min(1, Math.max(0, (a - Math.PI / 5) / (Math.PI - Math.PI / 5))) * 0.65;
            }
          }
        }
        let c = n * u;
        return {
          p1: i,
          cp1: G(i, {
            x: i.x + (t.x - s.x) / 6,
            y: i.y + (t.y - s.y) / 6
          }, c),
          cp2: G(t, {
            x: t.x - (g.x - i.x) / 6,
            y: t.y - (g.y - i.y) / 6
          }, c),
          p2: t
        };
      }(r, A, 0.5);
      if (i) {
        a.bezierCurveTo(i.cp1.x, i.cp1.y, i.cp2.x, i.cp2.y, i.p2.x, i.p2.y);
        if (r.last) {
          r.prev = r.last;
          r.last = A;
        }
      }
    }
    a.stroke();
  }
  e.texture.needsUpdate = true;
}
const _x30 = function (e, t, A, a) {
  let i = y(e, t, A, a);
  let o = O.get(i);
  if (o) {
    return o;
  }
  if (P(i).length === 0) {
    return {
      texture: Y()
    };
  }
  let r = document.createElement("canvas");
  r.width = 1024;
  r.height = 1024;
  let n = new E.Nk(r);
  n.colorSpace = E.nj;
  n.minFilter = E.VV;
  n.magFilter = E.VV;
  let l = {
    texture: n,
    canvas: r,
    unsub: () => {}
  };
  l.unsub = _(i, () => W(l, i, a));
  W(l, i, a);
  O.set(i, l);
  return l;
};
const _x31 = Y;
const _x32 = function (e) {
  return H[e].widthPx / 1024;
};
Object.defineProperties(m12312, {
  t: {
    enumerable: true,
    get: () => _x30
  },
  E: {
    enumerable: true,
    get: () => _x31
  },
  F: {
    enumerable: true,
    get: () => _x32
  }
});
