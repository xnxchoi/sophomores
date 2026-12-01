// @ts-nocheck -- mechanical port of stripe.press modules 32770, 1895 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import * as m50016 from "../hub";
import * as m32369 from "../lib/three-core";
var t = m50016;
var o = m32369;
let a = {
  current: {
    array: new Float32Array(1024),
    count: 0
  }
};
let r = new o.cE();
const _x = 16;
const _x2 = function (e) {
  let {
    array: t
  } = a.current;
  let n = 0;
  e.traverse(e => {
    if (n >= 256) {
      return;
    }
    let a = e.geometry;
    if (!a?.attributes?.position) {
      return;
    }
    let i = a.attributes.position;
    let l = i.count;
    if (l <= 0) {
      return;
    }
    let u = e instanceof o.mN ? e : null;
    let c = Math.max(1, Math.ceil(l / Math.min(120, 256 - n + 8)));
    for (let o = 0; o < l && n < 256; o += c) {
      if (u && a.attributes.skinIndex && a.attributes.skinWeight) {
        r.fromBufferAttribute(i, o);
        u.applyBoneTransform(o, r);
        r.applyMatrix4(u.matrixWorld);
      } else {
        r.fromBufferAttribute(i, o);
        r.applyMatrix4(e.matrixWorld);
      }
      let l = n * 4;
      t[l] = r.x;
      t[l + 1] = r.y;
      t[l + 2] = r.z;
      t[l + 3] = 1;
      n += 1;
    }
  });
  for (let e = n * 4; e < t.length; e += 1) {
    t[e] = 0;
  }
  a.current.count = n;
  return n;
};
const _x3 = a;
let n = `
float bookStackRand01( vec2 p ) {
	return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
}

#if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF ) && NUM_DIR_LIGHT_SHADOWS > 0
/*
 * The catcher's own PCF. three's getShadow() spends FIVE hardware-filtered taps on the whole kernel, rotated per pixel —
 * fine at a few texels, but the catcher runs it at ~10–15 texels of radius (shadow.radius \xd7 the HUD blur), where five
 * samples per pixel read as speckle across the whole penumbra. Same Vogel disk and per-pixel rotation, BOOK_STACK_PCF_TAPS
 * taps: the noise drops to under half its amplitude and is fine enough to read as a smooth falloff.
 */
#define BOOK_STACK_PCF_TAPS 16
float bookStackSoftShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
	shadowCoord.xyz /= shadowCoord.w;
	shadowCoord.z += shadowBias;
	bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
	if ( ! inFrustum || shadowCoord.z > 1.0 ) return 1.0;
	float radius = shadowRadius / shadowMapSize.x;
	float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
	float lit = 0.0;
	for ( int i = 0; i < BOOK_STACK_PCF_TAPS; i ++ ) {
		lit += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, BOOK_STACK_PCF_TAPS, phi ) * radius, shadowCoord.z ) );
	}
	return mix( 1.0, lit / float( BOOK_STACK_PCF_TAPS ), shadowIntensity );
}
#define bookStackCatcherShadow bookStackSoftShadow
#else
#define bookStackCatcherShadow getShadow
#endif

float bookStackReceiverLit() {
// USE_SHADOWMAP: with the renderer's shadow pass off (the low-power tier, the perf HUD's toggle) the lights still count
// as casters but three declares none of the shadow structs or samplers, so every branch but the last must drop out.
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2
	if ( ! receiveShadow ) {
		return 1.0;
	}
	DirectionalLightShadow bookStackDL0 = directionalLightShadows[ 0 ];
	DirectionalLightShadow bookStackDL1 = directionalLightShadows[ 1 ];
	vec4 bookStackC0 = vDirectionalShadowCoord[ 0 ];
	vec4 bookStackC1 = vDirectionalShadowCoord[ 1 ];
	// No per-pixel UV jitter any more: it was white noise on top of the PCF's own, i.e. more grain (see bookStackSoftShadow).
	float bookStackRm = max( 0.25, uShadowRecvPcfRadiusMul );
	float bookStackL0 = bookStackCatcherShadow( directionalShadowMap[ 0 ], bookStackDL0.shadowMapSize, bookStackDL0.shadowIntensity, bookStackDL0.shadowBias, bookStackDL0.shadowRadius * bookStackRm, bookStackC0 );
	float bookStackL1 = bookStackCatcherShadow( directionalShadowMap[ 1 ], bookStackDL1.shadowMapSize, bookStackDL1.shadowIntensity, bookStackDL1.shadowBias, bookStackDL1.shadowRadius * bookStackRm, bookStackC1 );
	float bookStackWsum = max( 1e-5, uBookStackShadowKeyWeight + uBookStackShadowSunWeight );
	float dirLit = ( uBookStackShadowKeyWeight * bookStackL0 + uBookStackShadowSunWeight * bookStackL1 ) / bookStackWsum;
	// The catcher backdrop shows ONLY the key/sun directional grounding shadow. The mouse spotlight casts onto
	// the book + pages (their standard materials handle it), but is deliberately excluded here — a moving hard
	// spot shadow on the soft backdrop plane reads wrong, and pulling spot shadows into this custom ShadowMaterial
	// shader broke the catcher entirely.
	return dirLit;
#elif defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 1
	// Single caster — the artifacts scene, where only the key casts (the sun is fill/rim only). Same jittered,
	// radius-scaled tap as above, with no weighted mean to take. Without this branch a one-caster scene falls through
	// to the plain getShadowMask() path below and loses the HUD's blur + grain jitter entirely, so its backdrop shadow
	// reads hard-edged and ungrained next to the books' catcher.
	if ( ! receiveShadow ) {
		return 1.0;
	}
	DirectionalLightShadow bookStackDLS = directionalLightShadows[ 0 ];
	vec4 bookStackCS = vDirectionalShadowCoord[ 0 ];
	float bookStackRmS = max( 0.25, uShadowRecvPcfRadiusMul );
	return bookStackCatcherShadow( directionalShadowMap[ 0 ], bookStackDLS.shadowMapSize, bookStackDLS.shadowIntensity, bookStackDLS.shadowBias, bookStackDLS.shadowRadius * bookStackRmS, bookStackCS );
#else
	return getShadowMask();
#endif
}
`;
let i = `
varying vec3 vBookStackRecvWorldPos;
uniform sampler2D uBookVertPositionsTex;
uniform int uBookVertCount;
uniform float uBookVertDistNear;
uniform float uBookVertDistFar;
`;
let l = "varying vec3 vBookStackRecvWorldPos;";
let u = "vBookStackRecvWorldPos = worldPosition.xyz;";
let c = `uniform float opacity;
uniform float uShadowRecvOpacityDistMul;
uniform float uBookStackShadowKeyWeight;
uniform float uBookStackShadowSunWeight;
uniform float uShadowRecvPcfRadiusMul;
uniform float uShadowRecvUvJitter;
uniform vec3 uGrainTint;
uniform float uGrainAmount;
uniform float uGrainAlphaAmount;
uniform float uTime;
`;
let s = `float bookStackLit = bookStackReceiverLit();
	// Tinted grain on the shadow catcher (same formula as the background scene grain — book color blended
	// 75% toward warm neutral). Adds texture to the shadow plane.
	float scGrain = bookStackRand01( gl_FragCoord.xy + fract( uTime * 7.13 ) * 100.0 );
	vec3 grainedColor = color + ( scGrain - 0.5 ) * uGrainAmount * uGrainTint;
	// Grain the shadow's DENSITY, not just its tint. The catcher is a near-black ShadowMaterial, so nudging its RGB
	// is invisible in practice — the alpha speckle is what actually reads as grain inside the shadow. Books leave
	// uGrainAlphaAmount at 0 (their look is tint-grain only); the artifacts HUD's "Grain" slider drives it.
	float scAlpha = opacity * uShadowRecvOpacityDistMul * ( 1.0 - bookStackLit );
	scAlpha = clamp( scAlpha * ( 1.0 + ( scGrain - 0.5 ) * uGrainAlphaAmount ), 0.0, 1.0 );
	gl_FragColor = vec4( grainedColor, scAlpha );`;
let d = `float bookStackLit = bookStackReceiverLit();
	float shadowVis = 1.0 - bookStackLit;
	vec3 outRgb = color;
	if ( uBookVertCount > 0 ) {
		float dMin = 1e8;
		for ( int i = 0; i < 256; i ++ ) {
			float fi = float( i );
			vec2 st = ( vec2( mod( fi, float( 16 ) ), floor( fi / float( 16 ) ) ) + 0.5 ) / float( 16 );
			vec3 vp = texture2D( uBookVertPositionsTex, st ).xyz;
			float take = 1.0 - step( float( uBookVertCount ), fi );
			float di = distance( vBookStackRecvWorldPos, vp );
			dMin = min( dMin, mix( 1e8, di, take ) );
		}
		float tHeat = smoothstep( uBookVertDistNear, uBookVertDistFar, dMin );
		vec3 heat = mix( vec3( 1.0, 0.06, 0.05 ), vec3( 0.06, 0.18, 1.0 ), tHeat );
		outRgb = mix( color, heat, shadowVis );
	}
	gl_FragColor = vec4( outRgb, opacity * uShadowRecvOpacityDistMul * ( 1.0 - bookStackLit ) );`;
const _x4 = function (e, o, a, r) {
  let h = t.homeStackLightsTuningLiveRef.current;
  let f = t.homeStackShadowReceiverTuningLiveRef.current;
  e.uniforms.uShadowRecvOpacityDistMul = {
    value: 1
  };
  e.uniforms.uBookStackShadowKeyWeight = {
    value: Math.max(0.001, h.keyIntensity)
  };
  e.uniforms.uBookStackShadowSunWeight = {
    value: Math.max(0.001, h.sunIntensity)
  };
  e.uniforms.uShadowRecvPcfRadiusMul = {
    value: 1 + f.shadowReceiverBlurTexels * 0.06
  };
  e.uniforms.uShadowRecvUvJitter = {
    value: f.shadowReceiverNoiseTexels
  };
  e.uniforms.uGrainTint = {
    value: [0.824, 0.824, 0.816]
  };
  e.uniforms.uGrainAmount = {
    value: 0.03
  };
  e.uniforms.uGrainAlphaAmount = {
    value: 0
  };
  e.uniforms.uTime = {
    value: 0
  };
  if (r) {
    e.uniforms.uBookVertPositionsTex = {
      value: a
    };
    e.uniforms.uBookVertCount = {
      value: 0
    };
    e.uniforms.uBookVertDistNear = {
      value: t.BOOK_STACK_SHADOW_CATCHER_VERT_DIST_NEAR
    };
    e.uniforms.uBookVertDistFar = {
      value: t.BOOK_STACK_SHADOW_CATCHER_VERT_DIST_FAR
    };
  }
  e.vertexShader = function (e, t) {
    if (!t || !e.includes("#include <shadowmap_pars_vertex>")) {
      return e;
    }
    let o = e;
    if (!o.includes(l)) {
      o = o.replace("#include <shadowmap_pars_vertex>", `#include <shadowmap_pars_vertex>

${l}`);
    }
    if (!o.includes(u)) {
      o = o.replace("#include <shadowmap_vertex>", `#include <shadowmap_vertex>
	${u}`);
    }
    return o;
  }(e.vertexShader, r);
  e.fragmentShader = function (e, t) {
    let o = t ? `${c.trimEnd()}
${i}` : c;
    let a = e.replace("uniform float opacity;", o);
    let r = "#include <shadowmask_pars_fragment>";
    if (!a.includes(r)) {
      return e;
    }
    let l = `${r}

${n}
`;
    if (a.includes(`${r}

void main()`)) {
      a = a.replace(`${r}

void main()`, `${l}
void main()`);
    } else {
      if (!a.includes(`${r}
void main()`)) {
        return e;
      }
      a = a.replace(`${r}
void main()`, `${l}
void main()`);
    }
    return a.replace("gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );", t ? d : s);
  }(e.fragmentShader, r);
};

export function m32770$(name) {
  switch (name) {
    case "f":
      return _x4;
  }
  return undefined;
}

export const m32770 = __ns(m32770$);

export function m1895$(name) {
  switch (name) {
    case "R":
      return _x;
    case "r":
      return _x2;
    case "W":
      return _x3;
  }
  return undefined;
}

export const m1895 = __ns(m1895$);
