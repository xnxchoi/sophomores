// @ts-nocheck -- mechanical port of stripe.press module 23736 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import { m14013$ } from "./m69444";
import { m28137$ } from "./m69444";
var t = __ns(m14013$);
var A = __ns(m28137$);
function a(e, t, A) {
  return `
vec4 ${e}(float uu) {
  float cp = clamp(uu, 0.0, 1.0) * (NODE_COUNT_F - 1.0);
  float i0 = min(floor(cp), NODE_COUNT_F - 2.0);
  float i1 = i0 + 1.0;
  float f = cp - i0;
  vec2 q0 = ${t}(i0);
  vec2 q1 = ${t}(i1);
  vec2 m0 = ${A}(i0) * (uPageWidth / (NODE_COUNT_F - 1.0));
  vec2 m1 = ${A}(i1) * (uPageWidth / (NODE_COUNT_F - 1.0));
  float f2 = f * f;
  float f3 = f2 * f;
  vec2 pos = (2.0*f3 - 3.0*f2 + 1.0)*q0 + (f3 - 2.0*f2 + f)*m0 + (-2.0*f3 + 3.0*f2)*q1 + (f3 - f2)*m1;
  vec2 tng = (6.0*f2 - 6.0*f)*q0 + (3.0*f2 - 4.0*f + 1.0)*m0 + (-6.0*f2 + 6.0*f)*q1 + (3.0*f2 - 2.0*f)*m1;
  float tl = length(tng);
  return vec4(pos, tl > 0.0001 ? tng / tl : vec2(1.0, 0.0));
}
`;
}
function i(e) {
  return `
    float landX = Xspine + dAlong * ca;
    float landU = clamp(landX / uPageWidth, 0.0, 1.0);
    vec4 land = ${e}(landU);
    vec3 TL = normalize(vec3(land.z, 0.0, land.w));
    vec3 NoutL = normalize(cross(TL, B)) * uCurlLiftSign;
    vec3 dirL = ca * TL + sa * B;
    worldPos = vec3(land.x, Yc + dAlong * sa, land.y) + TL * (landX - landU * uPageWidth) + dOut * NoutL;
`;
}
let o = `
uniform sampler2D uChainData; // 33x2 texture: row 0 = positions, row 1 = tangents
uniform float uPageWidth;
uniform float uPageHeight;
uniform float uNormalSign;
uniform float uUvFlipX;
// Analytic drag-curl roll (ported from /page-curl), applied on top of the physics base.
uniform float uCurlAmount;   // total roll (radians) at a full drag; 0 = flat (identity, base untouched)
uniform float uCurlPower;    // fore-edge falloff exponent: angle(s) = uCurlAmount * s^uCurlPower
uniform float uCurlAngle;    // fold-direction rotation (rad) about the pivot — the drag-angle tilt
uniform float uCurlPivotU;   // pivot across width (0 = spine, 1 = fore-edge); roll develops from here outward
uniform float uCurlPivotV;   // pivot across height (0 = bottom, 1 = top)
uniform float uCurlSpan;     // length over which the roll fully develops from the pivot
uniform float uCurlStretch;  // extra arc length toward the fore-edge (0 = length-preserving)
uniform float uCurlLiftSign; // +1 right of the apex, −1 once turned past it — keeps the lift pointing up/out
${A.b}


varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;
${t.r}

#include <common>
#include <shadowmap_pars_vertex>
${A.S}

#define NODE_COUNT 33
#define NODE_COUNT_F 33.0

vec2 getChainPosition(float nodeIdx) {
  return texture2D(uChainData, vec2((nodeIdx + 0.5) / NODE_COUNT_F, 0.25)).xy;
}

vec2 getChainTangent(float nodeIdx) {
  return texture2D(uChainData, vec2((nodeIdx + 0.5) / NODE_COUNT_F, 0.75)).xy;
}
${a("pageChainAt", "getChainPosition", "getChainTangent")}

void main() {
  vUv = vec2(mix(uv.x, 1.0 - uv.x, uUvFlipX), 1.0 - uv.y);

  float halfW = uPageWidth * 0.5;
  float halfH = uPageHeight * 0.5;

  float u = (position.x + halfW) / uPageWidth;
  float v = (position.y + halfH) / uPageHeight;

  // Sample the physics base (turn + gravity + bend + tip-fold). The drag curl is added analytically below.
  // Cubic Hermite interpolation along chain
  float chainParam = u * (NODE_COUNT_F - 1.0);
  float idx = floor(chainParam);
  float nextIdx = min(idx + 1.0, NODE_COUNT_F - 1.0);
  float t = chainParam - idx;

  vec2 p0 = getChainPosition(idx);
  vec2 p1 = getChainPosition(nextIdx);
  vec2 t0 = getChainTangent(idx) * (uPageWidth / (NODE_COUNT_F - 1.0));
  vec2 t1 = getChainTangent(nextIdx) * (uPageWidth / (NODE_COUNT_F - 1.0));

  // Hermite basis functions
  float t2 = t * t;
  float t3 = t2 * t;
  float h00 = 2.0*t3 - 3.0*t2 + 1.0;
  float h10 = t3 - 2.0*t2 + t;
  float h01 = -2.0*t3 + 3.0*t2;
  float h11 = t3 - t2;

  vec2 pos2D = h00*p0 + h10*t0 + h01*p1 + h11*t1;

  // Tangent from Hermite derivative
  float dh00 = 6.0*t2 - 6.0*t;
  float dh10 = 3.0*t2 - 4.0*t + 1.0;
  float dh01 = -6.0*t2 + 6.0*t;
  float dh11 = 3.0*t2 - 2.0*t;

  vec2 tangent2D = dh00*p0 + dh10*t0 + dh01*p1 + dh11*t1;
  float tLen = length(tangent2D);
  if (tLen > 0.0001) {
    tangent2D /= tLen;
  } else {
    tangent2D = vec2(1.0, 0.0);
  }

  // Physics base position + local frame. Ngeo is the geometric (unsigned) normal, shared by both faces so the
  // sheet doesn't inflate; T = base tangent along the width, B = height axis.
  vec3 worldPos = vec3(pos2D.x, (v - 0.5) * uPageHeight, pos2D.y);
  vec3 T = normalize(vec3(tangent2D.x, 0.0, tangent2D.y));
  vec3 B = vec3(0.0, 1.0, 0.0);
  vec3 Ngeo = normalize(cross(T, B));
  vec3 N = Ngeo * uNormalSign;

  // Analytic developable roll (mirrors /page-curl), added ON TOP of the base. The roll direction d rotates
  // about the pivot by uCurlAngle; the roll develops from the pivot along d, integrating the same
  // angle(s) = uCurlAmount * s^uCurlPower. Each vertex is placed on the base where its flap lands, lifted only
  // outward along the normal there (never into the stack — see curlLandGlsl), and it is exact identity when
  // uCurlAmount = 0 — the gravity base is untouched.
  {
    float ca = cos(uCurlAngle);
    float sa = sin(uCurlAngle);
    vec2 d = vec2(ca, sa);
    float Xspine = position.x + halfW;                     // 0 spine → uPageWidth fore-edge
    float Yc = position.y;                                 // centered height
    vec2 pivot = vec2(uCurlPivotU * uPageWidth, (uCurlPivotV - 0.5) * uPageHeight);
    float xi = dot(vec2(Xspine, Yc) - pivot, d);           // distance from the pivot line along the curl dir

    float stepLen = uCurlSpan / 64.0;
    float nsteps = xi / stepLen;
    float an = abs(nsteps);
    float sgn = nsteps < 0.0 ? -1.0 : 1.0;
    vec2 roll = vec2(0.0);                                  // (along d, out of plane); flat behind pivot → (xi, 0)
    for (int i = 0; i < 128; i++) {
      float fi = float(i);
      if (fi >= an) break;
      float w = clamp(an - fi, 0.0, 1.0);
      float tt = (fi + 0.5) * stepLen * sgn;
      float s = tt / uCurlSpan;
      // Capped at π: past half a turn the roll would start coming back DOWN, and since the angle keeps rising more
      // slowly than it began (power < 1), the descent outruns the climb — the flap lands back on the page and is
      // clamped flat into it, under the page beneath. At π the flap runs straight back, parallel and above the page.
      float a = min(uCurlAmount * pow(clamp(s, 0.0, 1.0), uCurlPower), 3.14159265);
      float sl = stepLen * (1.0 + uCurlStretch * clamp(s, 0.0, 1.0));
      roll += vec2(cos(a), sin(a)) * sl * sgn * w;
    }

    // Ngeo flips when the page turns past the apex; uCurlLiftSign (inside curlLandGlsl) keeps "out" pointing up off the
    // stack so a left-side page still curls UP, not down.
    float dAlong = roll.x - xi;                            // ≤ 0: rolls toward the pivot (in-plane, curl "in")
    float dOut = max(roll.y, 0.0);                         // OUTWARD only — never push a vertex into the stack
${i("pageChainAt")}
    // Shading normal: tilt the base normal by the local roll angle about the fold. Identity at uCurlAmount = 0.
    float av = min(uCurlAmount * pow(clamp(xi / uCurlSpan, 0.0, 1.0), uCurlPower), 3.14159265);
    N = normalize(cos(av) * NoutL - sin(av) * dirL) * (uNormalSign * uCurlLiftSign);
  }

  worldPos.z += position.z;
  vStretchPos = worldPos;

  vNormal = normalize(normalMatrix * N);
${A.p}
  vec4 mvPosition = modelViewMatrix * vec4(worldPos, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  vViewPosition = -mvPosition.xyz;

  // Unit view-space normal so directional shadow normal-bias + shadowmap_vertex stay stable on bent pages.
  vec3 transformedNormal = normalize(normalMatrix * N);
  vec4 worldPosition = modelMatrix * vec4(worldPos, 1.0);
  #include <shadowmap_vertex>
}
`;
const _x = 33;
const _x2 = function (e, t, A) {
  let o = `
uniform sampler2D uChainData;
uniform float uPageWidth;
uniform float uPageHeight;
uniform float uCurlAmount;
uniform float uCurlPower;
uniform float uCurlAngle;
uniform float uCurlPivotU;
uniform float uCurlPivotV;
uniform float uCurlSpan;
uniform float uCurlStretch;
uniform float uCurlLiftSign;

#define NODE_COUNT 33
#define NODE_COUNT_F 33.0

vec2 physicsPageDepth_getChainPosition(float nodeIdx) {
  return texture2D(uChainData, vec2((nodeIdx + 0.5) / NODE_COUNT_F, 0.25)).xy;
}

vec2 physicsPageDepth_getChainTangent(float nodeIdx) {
  return texture2D(uChainData, vec2((nodeIdx + 0.5) / NODE_COUNT_F, 0.75)).xy;
}
${a("physicsPageDepth_chainAt", "physicsPageDepth_getChainPosition", "physicsPageDepth_getChainTangent")}
`;
  let r = `
	// Physics page chain + analytic curl (must match pageVertexShader)
	float halfW = uPageWidth * 0.5;
	float halfH = uPageHeight * 0.5;
	float pu = (position.x + halfW) / uPageWidth;
	float pv = (position.y + halfH) / uPageHeight;
	float chainParam = pu * (NODE_COUNT_F - 1.0);
	float idx = floor(chainParam);
	float nextIdx = min(idx + 1.0, NODE_COUNT_F - 1.0);
	float t = chainParam - idx;
	vec2 p0 = physicsPageDepth_getChainPosition(idx);
	vec2 p1 = physicsPageDepth_getChainPosition(nextIdx);
	vec2 t0 = physicsPageDepth_getChainTangent(idx) * (uPageWidth / (NODE_COUNT_F - 1.0));
	vec2 t1 = physicsPageDepth_getChainTangent(nextIdx) * (uPageWidth / (NODE_COUNT_F - 1.0));
	float t2 = t * t;
	float t3 = t2 * t;
	float h00 = 2.0*t3 - 3.0*t2 + 1.0;
	float h10 = t3 - 2.0*t2 + t;
	float h01 = -2.0*t3 + 3.0*t2;
	float h11 = t3 - t2;
	vec2 pos2D = h00*p0 + h10*t0 + h01*p1 + h11*t1;
	// Tangent for curl direction
	float dh00 = 6.0*t2 - 6.0*t;
	float dh10 = 3.0*t2 - 4.0*t + 1.0;
	float dh01 = -6.0*t2 + 6.0*t;
	float dh11 = 3.0*t2 - 2.0*t;
	vec2 tangent2D = dh00*p0 + dh10*t0 + dh01*p1 + dh11*t1;
	float tLen = length(tangent2D);
	tangent2D = tLen > 0.0001 ? tangent2D / tLen : vec2(1.0, 0.0);
	vec3 worldPos = vec3(pos2D.x, (pv - 0.5) * uPageHeight, pos2D.y);
	vec3 T = normalize(vec3(tangent2D.x, 0.0, tangent2D.y));
	vec3 B = vec3(0.0, 1.0, 0.0);
	vec3 Ngeo = normalize(cross(T, B));
	// Analytic curl deformation (same loop as the lit vertex shader)
	{
		float ca = cos(uCurlAngle);
		float sa = sin(uCurlAngle);
		vec2 d = vec2(ca, sa);
		float Xspine = position.x + halfW;
		float Yc = position.y;
		vec2 pivot = vec2(uCurlPivotU * uPageWidth, (uCurlPivotV - 0.5) * uPageHeight);
		float xi = dot(vec2(Xspine, Yc) - pivot, d);
		float stepLen = uCurlSpan / 64.0;
		float nsteps = xi / stepLen;
		float an = abs(nsteps);
		float sgn = nsteps < 0.0 ? -1.0 : 1.0;
		vec2 roll = vec2(0.0);
		for (int i = 0; i < 128; i++) {
			float fi = float(i);
			if (fi >= an) break;
			float w = clamp(an - fi, 0.0, 1.0);
			float tt = (fi + 0.5) * stepLen * sgn;
			float s = tt / uCurlSpan;
			float a = min(uCurlAmount * pow(clamp(s, 0.0, 1.0), uCurlPower), 3.14159265); // capped at π — see the lit shader
			float sl = stepLen * (1.0 + uCurlStretch * clamp(s, 0.0, 1.0));
			roll += vec2(cos(a), sin(a)) * sl * sgn * w;
		}
		float dAlong = roll.x - xi;
		float dOut = max(roll.y, 0.0);
${i("physicsPageDepth_chainAt")}	}
	worldPos.z += position.z;
	vec4 mvPosition = modelViewMatrix * vec4(worldPos, 1.0);
	gl_Position = projectionMatrix * mvPosition;
`;
  return a => {
    Object.assign(a.uniforms, {
      uChainData: {
        value: e
      },
      uPageWidth: {
        value: t
      },
      uPageHeight: {
        value: A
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
      }
    });
    a.vertexShader = a.vertexShader.replace("#include <common>", `#include <common>
${o}`);
    a.vertexShader = a.vertexShader.replace(/#include <begin_vertex>\s*#include <morphtarget_vertex>\s*#include <skinning_vertex>\s*#include <displacementmap_vertex>\s*#include <project_vertex>/, r);
  };
};
const _x3 = function (e, t, A) {
  let o = `
uniform sampler2D uChainData;
uniform float uPageWidth;
uniform float uPageHeight;
uniform float uCurlAmount;
uniform float uCurlPower;
uniform float uCurlAngle;
uniform float uCurlPivotU;
uniform float uCurlPivotV;
uniform float uCurlSpan;
uniform float uCurlStretch;
uniform float uCurlLiftSign;

#define NODE_COUNT 33
#define NODE_COUNT_F 33.0

vec2 physicsPageDist_getChainPosition(float nodeIdx) {
  return texture2D(uChainData, vec2((nodeIdx + 0.5) / NODE_COUNT_F, 0.25)).xy;
}

vec2 physicsPageDist_getChainTangent(float nodeIdx) {
  return texture2D(uChainData, vec2((nodeIdx + 0.5) / NODE_COUNT_F, 0.75)).xy;
}
${a("physicsPageDist_chainAt", "physicsPageDist_getChainPosition", "physicsPageDist_getChainTangent")}
`;
  let r = `
	#include <begin_vertex>
	{
		float halfW = uPageWidth * 0.5;
		float halfH = uPageHeight * 0.5;
		float pu = (position.x + halfW) / uPageWidth;
		float pv = (position.y + halfH) / uPageHeight;
		float chainParam = pu * (NODE_COUNT_F - 1.0);
		float idx = floor(chainParam);
		float nextIdx = min(idx + 1.0, NODE_COUNT_F - 1.0);
		float tt = chainParam - idx;
		vec2 p0 = physicsPageDist_getChainPosition(idx);
		vec2 p1 = physicsPageDist_getChainPosition(nextIdx);
		vec2 tan0 = physicsPageDist_getChainTangent(idx) * (uPageWidth / (NODE_COUNT_F - 1.0));
		vec2 tan1 = physicsPageDist_getChainTangent(nextIdx) * (uPageWidth / (NODE_COUNT_F - 1.0));
		float t2 = tt * tt;
		float t3 = t2 * tt;
		float h00 = 2.0*t3 - 3.0*t2 + 1.0;
		float h10 = t3 - 2.0*t2 + tt;
		float h01 = -2.0*t3 + 3.0*t2;
		float h11 = t3 - t2;
		vec2 pos2D = h00*p0 + h10*tan0 + h01*p1 + h11*tan1;
		// Tangent for curl
		float dh00 = 6.0*t2 - 6.0*tt;
		float dh10 = 3.0*t2 - 4.0*tt + 1.0;
		float dh01 = -6.0*t2 + 6.0*tt;
		float dh11 = 3.0*t2 - 2.0*tt;
		vec2 tangent2D = dh00*p0 + dh10*tan0 + dh01*p1 + dh11*tan1;
		float tLen = length(tangent2D);
		tangent2D = tLen > 0.0001 ? tangent2D / tLen : vec2(1.0, 0.0);
		vec3 worldPos = vec3(pos2D.x, (pv - 0.5) * uPageHeight, pos2D.y);
		vec3 T = normalize(vec3(tangent2D.x, 0.0, tangent2D.y));
		vec3 B = vec3(0.0, 1.0, 0.0);
		vec3 Ngeo = normalize(cross(T, B));
		// Curl deformation
		{
			float ca = cos(uCurlAngle);
			float sa = sin(uCurlAngle);
			vec2 d = vec2(ca, sa);
			float Xspine = position.x + halfW;
			float Yc = position.y;
			vec2 pivot = vec2(uCurlPivotU * uPageWidth, (uCurlPivotV - 0.5) * uPageHeight);
			float xi = dot(vec2(Xspine, Yc) - pivot, d);
			float stepLen = uCurlSpan / 64.0;
			float nsteps = xi / stepLen;
			float an = abs(nsteps);
			float sgn = nsteps < 0.0 ? -1.0 : 1.0;
			vec2 roll = vec2(0.0);
			for (int i = 0; i < 128; i++) {
				float fi = float(i);
				if (fi >= an) break;
				float w = clamp(an - fi, 0.0, 1.0);
				float ttt = (fi + 0.5) * stepLen * sgn;
				float s = ttt / uCurlSpan;
				float a = min(uCurlAmount * pow(clamp(s, 0.0, 1.0), uCurlPower), 3.14159265); // capped at π — see the lit shader
				float sl = stepLen * (1.0 + uCurlStretch * clamp(s, 0.0, 1.0));
				roll += vec2(cos(a), sin(a)) * sl * sgn * w;
			}
			float dAlong = roll.x - xi;
			float dOut = max(roll.y, 0.0);
${i("physicsPageDist_chainAt")}		}
		worldPos.z += position.z;
		transformed = worldPos;
	}
`;
  return a => {
    Object.assign(a.uniforms, {
      uChainData: {
        value: e
      },
      uPageWidth: {
        value: t
      },
      uPageHeight: {
        value: A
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
      }
    });
    a.vertexShader = a.vertexShader.replace("#include <common>", `#include <common>
${o}`);
    a.vertexShader = a.vertexShader.replace("#include <begin_vertex>", r);
  };
};
const _x4 = o;

export function m23736$(name) {
  switch (name) {
    case "c":
      return _x;
    case "g":
      return _x2;
    case "N":
      return _x3;
    case "I":
      return _x4;
  }
  return undefined;
}

export const m23736 = __ns(m23736$);
