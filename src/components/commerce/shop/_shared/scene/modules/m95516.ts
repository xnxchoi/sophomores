// @ts-nocheck -- mechanical port of stripe.press modules 95516, 70665 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
let t = `
#include <common>
#include <uv_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>

varying vec3 vViewPosition;

/** thickness / spineArtThickness (1 = the art was cut for this thickness): see the spine remap in main(). */
uniform float uSpineUvScale;

uniform float uCoverWipe;
uniform float uCoverWipeTime;
uniform float uCoverWipeThickFrom;
uniform float uCoverWipeThickTo;

uniform float uRadioIntensity;
uniform float uRadioTime;
uniform float uRadioRingFreq;
uniform float uRadioRingSpeed;
uniform float uRadioDisplaceAmp;
uniform vec2 uRadioCenter;
uniform float uRadioNoiseAmp;
uniform float uRadioNoiseScale;
uniform float uRadioNoiseSpeed;

float radioHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

/** Smooth value noise (bilinear-interpolated hash) so glitch cells are localized, not per-vertex chaos. */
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

/** Randomized glitch: two noise cell fields flickering at different rates — irregular, beat-like. 0..1. */
float radioGlitch(vec2 uvIn) {
  float c1 = radioValueNoise(uvIn * uRadioNoiseScale);
  float c2 = radioValueNoise(uvIn * uRadioNoiseScale * 0.37 + 11.3);
  float f1 = sin(uRadioTime * uRadioNoiseSpeed + c1 * 6.2831853) * 0.5 + 0.5;
  float f2 = sin(uRadioTime * uRadioNoiseSpeed * 1.7 + c2 * 6.2831853) * 0.5 + 0.5;
  return pow(c1 * f1, 3.0) * 0.7 + pow(c2 * f2, 2.0) * 0.3;
}

/** Sharp per-cell spikes (extra vertex-only jut, driven by uRadioNoiseAmp). 0..1. */
float radioNoiseSpikes(vec2 uvIn) {
  float cell = radioValueNoise(uvIn * uRadioNoiseScale);
  float flick = sin(uRadioTime * uRadioNoiseSpeed + cell * 6.2831853) * 0.5 + 0.5;
  return pow(cell * flick, 3.0);
}

/** Radio ring field: evenly spaced concentric rings + randomized
 * glitch, faded from the tunable origin. Shared by vertex displacement + fragment normal ripple. */
float radioRingField(vec2 uvIn) {
  vec2 rUv = uvIn - uRadioCenter;
  float dist = length(rUv);
  float TAU = 6.2831853;
  // One carrier only — evenly spaced rings (detuned partials beat into uneven gaps).
  float rings = sin(dist * uRadioRingFreq - uRadioTime * uRadioRingSpeed * TAU) * 0.5 + 0.5;
  rings = pow(rings, 2.0);
  float edgeFade = 1.0 - smoothstep(0.0, 1.2, dist);
  return rings * edgeFade;
}

void main() {
  // Do not use three.js uv_vertex here — it expects MAP_UV / BUMPMAP_UV when USE_MAP / USE_BUMPMAP
  // are defined on the material; this shader only needs mesh uv -> book atlas vUv.
  vUv = vec2(uv.x, 1.0 - uv.y);
  // The atlas spine strip (x 875-1044 of 1920, always 169px) is cut for one thickness, and the geometry squeezes it to
  // the book's: a book drawn thinner than its art was cut for samples a narrower band of the strip about its centre,
  // so the spine type and mark keep the size they were cut at and only the margins are cropped (spineArtThickness).
  // The spine panel's faces lie wholly inside the strip and the boards' wholly outside, so the per-vertex remap is exact.
  {
    const float spineU0 = 875.0 / 1920.0;
    const float spineU1 = 1044.0 / 1920.0;
    float spineScale = uSpineUvScale > 0.0 ? uSpineUvScale : 1.0;
    if (vUv.x > spineU0 && vUv.x < spineU1) {
      float spineC = 0.5 * (spineU0 + spineU1);
      vUv.x = spineC + (vUv.x - spineC) * spineScale;
    }
  }

#ifdef USE_SKINNING
  // Bone-blended normals (object space); view-space + vNormal after position skinning so lighting
  // matches rotated rig geometry when bones animate the cover.
  #include <beginnormal_vertex>
  #include <morphnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
#endif

  #include <begin_vertex>

  #include <morphtarget_vertex>

  // Cover wipe: thickness transition at the wipe edge
  if (uCoverWipe > 0.001 && uCoverWipe < 0.999) {
    float wipeEdge = uCoverWipe;
    float thickMix = smoothstep(wipeEdge - 0.01, wipeEdge + 0.01, vUv.y);
    float thickDelta = mix(uCoverWipeThickFrom, uCoverWipeThickTo, thickMix) - uCoverWipeThickFrom;
    transformed.z += thickDelta * 0.08;
  }

  // Radio-wave music-visualizer displacement: push vertices out along the object normal by the ring
  // field. Applied pre-skinning so it rides along with any bone/morph transforms.
  if (uRadioIntensity > 0.001 && uRadioDisplaceAmp > 0.0) {
    float _rw = radioRingField(vUv);
    transformed += normalize(normal) * (_rw * uRadioIntensity * uRadioDisplaceAmp);
  }
#ifdef USE_SKINNING
  #include <skinning_vertex>

  #include <defaultnormal_vertex>
  #include <normal_vertex>
#else
  #include <beginnormal_vertex>
  #include <morphnormal_vertex>
  vec3 transformedNormalNs = normalMatrix * objectNormal;
  vec3 transformedNormal = transformedNormalNs;
  vNormal = normalize( transformedNormalNs );
#endif

  #include <project_vertex>

  vViewPosition = -mvPosition.xyz;

  #include <worldpos_vertex>
  #include <shadowmap_vertex>
}
`;
const _x = t;
const _x2 = function (e) {
  return e.replace("varying vec3 vViewPosition;", `varying vec3 vViewPosition;
uniform float uPageFanAngle;
uniform float uPageSpineX;
uniform float uPageForeX;
uniform float uPageHingeX;
uniform float uPageHingeZ;
uniform vec3 uPageFanAxis;
uniform vec3 uPageFanAxisWorld;
uniform mat4 uPageFanInverseModelMatrix;`).replace("  #include <morphtarget_vertex>", `  {
    float _denom = uPageForeX - uPageSpineX;
    float _t = abs(_denom) > 1e-6
      ? clamp((transformed.x - uPageSpineX) / _denom, 0.0, 1.0)
      : 1.0;
    float _ang = uPageFanAngle * _t;
    vec3 _kw = uPageFanAxisWorld;
    float _kwl = length(_kw);
    if (_kwl > 1e-6 && abs(_ang) > 1e-8) {
      _kw /= _kwl;
      vec4 _hingeL = vec4(uPageHingeX, transformed.y, uPageHingeZ, 1.0);
      vec4 _hingeW = modelMatrix * _hingeL;
      vec4 _posW = modelMatrix * vec4(transformed, 1.0);
      vec3 _v = _posW.xyz - _hingeW.xyz;
      float _co = cos(_ang);
      float _si = sin(_ang);
      vec3 _vr = _v * _co + cross(_kw, _v) * _si + _kw * dot(_kw, _v) * (1.0 - _co);
      vec3 _posWn = _hingeW.xyz + _vr;
      vec4 _local = uPageFanInverseModelMatrix * vec4(_posWn, 1.0);
      transformed.xyz = _local.xyz;
      // Rotate the normal by the same Rodrigues rotation so lighting follows the curl
      vec3 _nw = mat3(modelMatrix) * normal;
      vec3 _nwr = _nw * _co + cross(_kw, _nw) * _si + _kw * dot(_kw, _nw) * (1.0 - _co);
      normal = mat3(uPageFanInverseModelMatrix) * _nwr;
    }
  }
  #include <morphtarget_vertex>`);
};
let A = `
/*
 * BOOK COVER FRAGMENT SHADER
 *
 * This shader creates realistic book cover materials with multiple layers:
 * - Base diffuse textures (shared + custom)
 * - Bump mapping for surface detail
 * - Foil effects with animated reflections
 * - Gloss effects with procedural colors
 * - Glitter effects with tiled patterns
 * - Phong lighting with dynamic specularity
 */

// Enable Phong lighting model from Three.js
#define PHONG

// Inputs from vertex shader
varying vec2 vUv;        // UV coordinates for texture sampling
varying vec3 vNormal;     // Surface normal vector

// Basic material properties
uniform vec3 specular;     // Specular color (usually white)
uniform float shininess;   // How sharp specular highlights are
uniform float reflectiveness; // Base reflectivity of the material
uniform float uOpacity;    // Overall alpha (cart fly fade, etc.)
// Softens Blinn–Phong highlights (Book.tsx onBeforeCompile inlines ShaderChunk patch).
uniform float uBookBlinnSpecSpread;

// Diffuse texture system - two layers that can be blended
uniform sampler2D diffuseMapBase;   // Shared base texture (e.g., paper grain)
uniform sampler2D diffuseMapCustom; // Custom texture (e.g., book cover design)
uniform vec3 diffuseBaseColor;      // Fallback color when textures are black
uniform float uDiffuseReady;       // 0 = deferred placeholder (use diffuseBaseColor), 1 = real texture loaded

// Bump mapping system - creates surface detail without geometry
uniform sampler2D bumpMapBase;      // Base bump map (e.g., paper texture)
uniform sampler2D bumpMapCustom;    // Custom bump map (e.g., embossed text)
uniform float bumpScaleBase;        // Intensity of base bump mapping
uniform float bumpScaleCustom;      // Intensity of custom bump mapping

// Foil effect system - creates metallic, reflective areas
uniform sampler2D foilMap;         // Mask defining where foil appears
uniform float foilDetail;          // Controls foil animation speed/detail
uniform float foilOffset;          // Phase added to the swatch lookup: slides where the colour bands sit at rest
uniform float foilOpacity;         // Overall foil effect strength
uniform float foilEmissive;        // How much foil glows
uniform float foilSpecular;        // How reflective foil areas are
uniform float foilSilver;          // 0 = pure swatch colour, 1 = bare silver: pulls an iridescent foil toward polished metal
const vec2 foilUvSize = vec2(0.14, -0.19); // Size of foil texture tiles

// Gloss effect system - creates shiny, wet-looking areas
uniform sampler2D glossMap;        // Mask defining where gloss appears
uniform float glossOpacity;        // Overall gloss effect strength
uniform float glossSpecular;       // How reflective gloss areas are
uniform float glossEmissive;       // How much gloss glows

// Glitter effect system - creates sparkly, metallic particles
uniform sampler2D glitterMap;     // Glitter pattern texture
uniform float glitterOpacity;      // Overall glitter effect strength
uniform float glitterSpecular;     // How reflective glitter particles are
uniform float glitterEmissive;     // How much glitter glows

// Cover wipe: bottom-to-top texture reveal of an incoming book's cover
uniform float uCoverWipe;              // 0 = current only, 1 = fully incoming
uniform sampler2D diffuseMapCustom2;   // incoming book diffuse
uniform sampler2D bumpMapCustom2;      // incoming book bump
uniform sampler2D foilMap2;            // incoming book foil
uniform float foilOpacity2;
uniform float foilSpecular2;
uniform float foilDetail2;
uniform float bumpScaleBase2;
uniform float bumpScaleCustom2;

// Page stack isolation — only set on pages1/pages2 cloned materials
uniform float uIsPageStack;
uniform float uPageDarken;
uniform float uShadowGrain;
uniform float uBounceScale;
uniform float uBounceIntensity;
uniform float uBounceVariation;
uniform vec3 uBounceColor;
uniform sampler2D uPageDiffuseMap;

// Hologram effect — driven from HologramEffect shared state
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
/** Randomized glitch: two noise cell fields flickering at different rates — irregular, beat-like. */
float radioGlitch(vec2 uvIn) {
  float c1 = radioValueNoise(uvIn * uRadioNoiseScale);
  float c2 = radioValueNoise(uvIn * uRadioNoiseScale * 0.37 + 11.3);
  float f1 = sin(uRadioTime * uRadioNoiseSpeed + c1 * 6.2831853) * 0.5 + 0.5;
  float f2 = sin(uRadioTime * uRadioNoiseSpeed * 1.7 + c2 * 6.2831853) * 0.5 + 0.5;
  return pow(c1 * f1, 3.0) * 0.7 + pow(c2 * f2, 2.0) * 0.3;
}
/** Radio ring field: evenly spaced concentric rings + randomized
 * glitch, faded from the tunable origin. Must match the vertex shader so lighting tracks displacement. */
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
  // Uniform, continuous rings — same speed and amount everywhere (no speech/talk-envelope modulation).
  return rings * edgeFade;
}

// Include Three.js shader chunks for lighting and common functions
#include <common>                    // Common GLSL functions and constants
#include <packing>
#include <bsdfs>                     // Bidirectional Scattering Distribution Functions
#include <lights_pars_begin>         // Light parsing functions
#include <lights_phong_pars_fragment> // Phong lighting model functions
#include <shadowmap_pars_fragment>

/*
 * CLOTH — the bare bookcloth is lit as fabric, not as glossy plastic (Nick, 2026-10-18: "these covers feel like they are
 * made of plastic"). Stock Blinn-Phong put a broad highlight on everything and a glint on every weave crest. Over cloth
 * (gClothMask: 1 on bare cloth, 0 under foil/gloss/glitter, which keep their metal look):
 *  - Phong specular is scaled by clothGloss (matte cloth);
 *  - a Charlie sheen lobe (Estevez & Kulla 2017, Neubelt visibility) brightens toward grazing light and view — the soft
 *    fuzzy lift fibres give folds, board edges and the spine joint;
 *  - diffuse wraps a little (clothWrap) for fabric's soft light-to-shadow roll-off.
 * Defaults are per grain (components/Book/clothDefaults.ts); every value is tunable in the Shift+C "cloth" cluster.
 */
uniform float clothGloss;      // multiplier on Phong specular over cloth (1 = the old plastic look)
uniform float clothSheen;      // fibre sheen strength
uniform float clothSheenRough; // sheen lobe width (0.3 tight … 1 broad)
uniform float clothWrap;       // diffuse wrap over cloth (0 = Lambert)
uniform float clothWeave;      // how much the weave's gaps darken the cloth colour
uniform float clothFibre;      // directional fibre noise in the cloth colour
float gClothMask = 0.0;

/*
 * FOIL GLINT — with foilSilver > 0 the foil is shiny silver where it reflects little light and shows its swatch rainbow
 * where it catches a highlight, as holographic foil does. gFoilMask is the foil's coverage (0 when foilSilver is off);
 * gFoilGlint sums a broad Blinn lobe of every direct light (the key, the sun and the mouse spot), so the rainbow follows
 * the lights and the cursor as the book turns.
 */
const vec3 FOIL_SILVER = vec3( 0.86, 0.88, 0.92 );
float gFoilMask = 0.0;
float gFoilGlint = 0.0;
vec3 gFoilRainbow = vec3( 0.0 );
vec3 gFoilBase = vec3( 1.0 );

void RE_Direct_Cloth( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
  float rawNL = dot( geometryNormal, directLight.direction );
  float dotNL = saturate( rawNL );
  float w = clothWrap * gClothMask;
  vec3 diffuseIrradiance = saturate( ( rawNL + w ) / ( 1.0 + w ) ) * directLight.color;
  reflectedLight.directDiffuse += diffuseIrradiance * BRDF_Lambert( material.diffuseColor );

  vec3 irradiance = dotNL * directLight.color;
  float specScale = mix( 1.0, clothGloss, gClothMask );
  reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess / max( 1.0, 1.0 + uBookBlinnSpecSpread ) ) * material.specularStrength * specScale;

  if ( gFoilMask > 0.001 ) {
    float foilNoH = saturate( dot( geometryNormal, normalize( directLight.direction + geometryViewDir ) ) );
    gFoilGlint += pow( foilNoH, 8.0 ) * dotNL * dot( directLight.color, vec3( 0.2126, 0.7152, 0.0722 ) );
  }

  if ( gClothMask > 0.001 && clothSheen > 0.0 ) {
    vec3 H = normalize( directLight.direction + geometryViewDir );
    float NoH = saturate( dot( geometryNormal, H ) );
    float NoV = saturate( dot( geometryNormal, geometryViewDir ) );
    float r = max( clothSheenRough, 0.07 );
    float invR = 1.0 / r;
    float sin2h = max( 1.0 - NoH * NoH, 0.0078125 );
    float D = ( 2.0 + invR ) * pow( sin2h, invR * 0.5 ) / ( 2.0 * PI );
    float V = 1.0 / ( 4.0 * ( dotNL + NoV - dotNL * NoV ) + 0.05 );
    vec3 sheenColor = mix( material.diffuseColor, vec3( 1.0 ), 0.35 );
    reflectedLight.directSpecular += irradiance * sheenColor * D * V * clothSheen * gClothMask;
  }
}
#undef RE_Direct
#define RE_Direct RE_Direct_Cloth

/* Value noise for the fibre streaks. */
float clothHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float clothNoise( vec2 p ) {
  vec2 i = floor( p );
  vec2 f = fract( p );
  vec2 u = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( clothHash( i ), clothHash( i + vec2( 1.0, 0.0 ) ), u.x ), mix( clothHash( i + vec2( 0.0, 1.0 ) ), clothHash( i + vec2( 1.0, 1.0 ) ), u.x ), u.y );
}

//
// UTILITY FUNCTIONS
//

/*
 * Pseudo-random number generator
 * Creates deterministic "random" values from 2D coordinates
 * Used for procedural effects and noise generation
 */
float randy(vec2 co){
  return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
}

/*
 * OVERLAY BLENDING MODE
 *
 * Overlay blending combines two values using Photoshop's overlay mode:
 * - If base < 0.5: Multiply blend (darkens)
 * - If base >= 0.5: Screen blend (lightens)
 *
 * This creates contrast enhancement - dark areas get darker,
 * light areas get lighter, mid-tones stay similar.
 */
float blendOverlay(float base, float blend) {
  return base < 0.5
    ? 2.0 * base * blend                    // Multiply: darkens
    : 1.0 - 2.0 * (1.0 - base) * (1.0 - blend); // Screen: lightens
}

/*
 * Overlay blending with opacity control
 * Blends between overlay result and original base value
 */
float blendOverlay(float base, float blend, float opacity) {
  return blendOverlay(base, blend) * opacity + base * (1.0 - opacity);
}

/*
 * Vector version of overlay blending for RGBA colors
 * Applies overlay blending to each color channel separately
 */
vec4 blendOverlay(vec4 base, vec4 blend) {
  return vec4(
    blendOverlay(base.r, blend.r),
    blendOverlay(base.g, blend.g),
    blendOverlay(base.b, blend.b),
    (base.a + blend.a) / 2.0  // Average alpha channels
  );
}

/*
 * Vector overlay blending with opacity control
 * Allows fine-tuning of blend strength
 */
vec4 blendOverlay(vec4 base, vec4 blend, float opacity) {
  return vec4(
    blendOverlay(base.r, blend.r, opacity),
    blendOverlay(base.g, blend.g, opacity),
    blendOverlay(base.b, blend.b, opacity),
    (base.a + blend.a) / 2.0
  );
}

//
// BUMP MAPPING SYSTEM
//

/*
 * CALCULATE HEIGHT GRADIENTS FOR BUMP MAPPING
 *
 * This function calculates the gradient of the height field (bump map)
 * in screen space. It uses finite differences to compute how the
 * surface height changes in X and Y directions.
 *
 * The function combines multiple bump maps using overlay blending
 * and modulates their influence based on other effects (foil, gloss, glitter).
 */
vec2 dHdxy_fwd() {
  vec2 dSTdx = dFdx( vUv );
  vec2 dSTdy = dFdy( vUv );

  float inverseFoilCoverage = 1.0 - texture2D( foilMap, vUv ).r * foilOpacity;
  float inverseGlossCoverage = 1.0 - texture2D( glossMap, vUv ).r * (glossOpacity * 10.);
  float inverseGlitterCoverage = 1.0 - texture2D( glitterMap, vUv ).r * (glitterOpacity);

  float scaleMax = max(bumpScaleBase, bumpScaleCustom);
  float scaleBaseNorm = bumpScaleBase / scaleMax;
  float scaleCustomNorm = bumpScaleCustom / scaleMax;

  // Sample current book bump
  float bumpC  = texture2D( bumpMapCustom, vUv ).x;
  float bumpCx = texture2D( bumpMapCustom, vUv + dSTdx ).x;
  float bumpCy = texture2D( bumpMapCustom, vUv + dSTdy ).x;

  // Blend with incoming book bump when wipe is active
  if (uCoverWipe > 0.001) {
    float wm = smoothstep(uCoverWipe - 0.008, uCoverWipe + 0.008, vUv.y);
    float b2  = texture2D( bumpMapCustom2, vUv ).x;
    float b2x = texture2D( bumpMapCustom2, vUv + dSTdx ).x;
    float b2y = texture2D( bumpMapCustom2, vUv + dSTdy ).x;
    // wm=1 at top (current book), wm=0 at bottom (incoming)
    bumpC  = mix(b2,  bumpC,  wm);
    bumpCx = mix(b2x, bumpCx, wm);
    bumpCy = mix(b2y, bumpCy, wm);

    float scaleMax2 = max(bumpScaleBase2, bumpScaleCustom2);
    scaleMax = mix(scaleMax2, scaleMax, wm);
    scaleBaseNorm = mix(bumpScaleBase2 / max(scaleMax2, 0.001), scaleBaseNorm, wm);
    scaleCustomNorm = mix(bumpScaleCustom2 / max(scaleMax2, 0.001), scaleCustomNorm, wm);
  }

  float invMask = inverseFoilCoverage * inverseGlossCoverage * inverseGlitterCoverage;
  float Hll = scaleMax * blendOverlay(
    0.5 + (texture2D( bumpMapBase, vUv ).x - 0.5) * scaleBaseNorm * invMask,
    0.5 + (bumpC - 0.5) * scaleCustomNorm
  );
  float dBx = scaleMax * blendOverlay(
    0.5 + (texture2D( bumpMapBase, vUv + dSTdx ).x - 0.5) * scaleBaseNorm * invMask,
    0.5 + (bumpCx - 0.5) * scaleCustomNorm
  ) - Hll;
  float dBy = scaleMax * blendOverlay(
    0.5 + (texture2D( bumpMapBase, vUv + dSTdy ).x - 0.5) * scaleBaseNorm * invMask,
    0.5 + (bumpCy - 0.5) * scaleCustomNorm
  ) - Hll;

  return vec2( dBx, dBy );
}

vec2 dHdxy_buckramOnly() {
  // Match the look-inside turning pages (PhysicsPageFragmentShader): sample the shared paper bump on the
  // flipped UV cropped to the bottom 3/4 (pageUv * 0.75) so the grain scale / shading reads identically.
  vec2 bumpUv = vec2( vUv.x, 1.0 - vUv.y ) * 0.75;
  vec2 dSTdx = dFdx( bumpUv );
  vec2 dSTdy = dFdy( bumpUv );
  float Hll = bumpScaleBase * texture2D( bumpMapBase, bumpUv ).x;
  float dBx = bumpScaleBase * texture2D( bumpMapBase, bumpUv + dSTdx ).x - Hll;
  float dBy = bumpScaleBase * texture2D( bumpMapBase, bumpUv + dSTdy ).x - Hll;
  return vec2( dBx, dBy );
}

/*
 * PERTURB SURFACE NORMAL USING BUMP MAPPING
 *
 * This function modifies the surface normal based on bump map gradients.
 * It implements arbitrary surface perturbation, which works on any
 * surface orientation (not just flat surfaces).
 *
 * The algorithm:
 * 1. Calculate tangent vectors from surface position derivatives
 * 2. Create a coordinate system using the surface normal
 * 3. Apply bump gradients to perturb the normal
 * 4. Return the new, perturbed normal vector
 */
vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {

  // Workaround for Adreno 3XX GPU bug with dFdx/dFdy on vec3
  // See Three.js issue #9988 for details

  // Calculate tangent vectors from surface position derivatives
  // These represent how the surface changes in screen space
  vec3 vSigmaX = vec3( dFdx( surf_pos.x ), dFdx( surf_pos.y ), dFdx( surf_pos.z ) );
  vec3 vSigmaY = vec3( dFdy( surf_pos.x ), dFdy( surf_pos.y ), dFdy( surf_pos.z ) );
  vec3 vN = surf_norm;		// Original surface normal (normalized)

  // Create coordinate system vectors using cross products
  // R1 and R2 form a basis for the tangent space
  vec3 R1 = cross( vSigmaY, vN );  // Tangent vector 1
  vec3 R2 = cross( vN, vSigmaX );  // Tangent vector 2

  // Calculate determinant to check orientation
  // This ensures we maintain correct surface orientation
  float fDet = dot( vSigmaX, R1 ) * faceDirection;

  // Apply bump gradients to perturb the normal
  // dHdxy contains the height gradients from bump mapping
  vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );

  // Combine original normal with perturbation and normalize
  return normalize( abs( fDet ) * surf_norm - vGrad );
}

//
// MAIN FRAGMENT SHADER FUNCTION
//

void main() {

  // STEP 1: CALCULATE PERTURBED SURFACE NORMAL
  vec2 bumpGrad = uIsPageStack > 0.5 ? dHdxy_buckramOnly() : dHdxy_fwd();
  // Page stacks normalize the base normal first (matches the turning pages' perturbNormalBuckram).
  vec3 baseNormalForBump = uIsPageStack > 0.5 ? normalize( vNormal ) : vNormal;
  vec3 normal = perturbNormalArb( -vViewPosition, baseNormalForBump, bumpGrad, 1.0 );

  // Radio-wave surface ripple: tilt the normal by the ring field gradient so lighting reacts like the
  // surface is rippling outward from the center (music-visualizer feel).
  if (uRadioIntensity > 0.001 && uRadioNormalAmp > 0.0) {
    float eps = 0.004;
    float rC = radioRingField(vUv);
    float rX = radioRingField(vUv + vec2(eps, 0.0));
    float rY = radioRingField(vUv + vec2(0.0, eps));
    vec2 grad = vec2(rX - rC, rY - rC) / eps;
    normal = normalize(normal - vec3(grad, 0.0) * uRadioNormalAmp * uRadioIntensity);
  }

  // STEP 2: COMBINE DIFFUSE TEXTURES
  vec4 diffuseColor;
  if (uIsPageStack > 0.5) {
    vec2 pageUv = vec2(vUv.x, 1.0 - vUv.y);
    diffuseColor = texture2D( uPageDiffuseMap, pageUv );
  } else {
    if (uDiffuseReady < 0.5) {
      diffuseColor = vec4(diffuseBaseColor, 1.0);
    } else {
      // Blend base texture (paper grain) with custom texture (book cover design)
      diffuseColor = blendOverlay(
        texture2D( diffuseMapBase, vUv ),    // Shared base texture
        texture2D( diffuseMapCustom, vUv )   // Custom cover texture
      );

      // Fallback to base color if textures are completely black
      if (diffuseColor.rgb == vec3(0.0, 0.0, 0.0)) {
        diffuseColor = vec4(diffuseBaseColor, 1.0);
      }
    }
  }

  float foilCoverage = 0.0;
  vec4 foilColor = vec4(0.0);
  float glossCoverage = 0.0;
  vec4 glossColor = vec4(0.0);
  float glitterCoverage = 0.0;
  float specularStrength = reflectiveness;

  if (uIsPageStack < 0.5) {
    // STEP 3: APPLY FOIL EFFECT
    vec2 foilIndex = vec2(
      sin(-normal.y * foilDetail  +  vViewPosition.y * foilDetail / 10.0 + foilOffset),
      cos(-normal.x * foilDetail  +  vViewPosition.x * foilDetail / 10.0 + foilOffset)
    ) / 2.0;
    foilIndex = vec2(0.0, 1.0) + foilUvSize / 2.0 + foilIndex * foilUvSize;
    foilColor = texture2D( diffuseMapCustom, foilIndex );
    foilCoverage = texture2D( foilMap, vUv ).r;
    if (foilSilver > 0.0 && foilColor.rgb != vec3(0.0)) {
      // Lit as silver; the lighting pass measures how much light the foil throws back (gFoilGlint) and turns it back to
      // the swatch's rainbow where it catches a highlight — see "FOIL GLINT" after the lights.
      gFoilRainbow = foilColor.rgb;
      foilColor.rgb = mix(foilColor.rgb, FOIL_SILVER, foilSilver);
      gFoilBase = foilColor.rgb;
      gFoilMask = clamp(foilCoverage * foilOpacity, 0.0, 1.0);
    }
    diffuseColor = mix(diffuseColor, foilColor, foilCoverage * foilOpacity);
    if (foilColor.rgb == vec3(0.0, 0.0, 0.0)) {
      foilColor = vec4(diffuseBaseColor, 1.0);
      foilCoverage = foilColor.r;
    }

    // STEP 4: APPLY GLOSS EFFECT
    glossColor = vec4(
      0.5 * (0.5 + 0.5 * (sin(-normal.y * vViewPosition.y * 2. + normal.x * vViewPosition.x * 2.))),
      0.5 * (0.5 + 0.5 * (sin(normal.y * vViewPosition.x * 2.))),
      0.5 * (0.5 + 0.5 * (sin(normal.x * vViewPosition.x * 2.))), 1.);
    glossCoverage = texture2D( glossMap, vUv ).r;
    diffuseColor = mix(diffuseColor, glossColor, glossCoverage * glossOpacity);

    // STEP 5: APPLY GLITTER EFFECT
    glitterCoverage = texture2D( glitterMap, fract(vUv * 30.) ).r;
    vec4 glitterColor = texture2D( glitterMap, fract(vUv * 30.) );
    diffuseColor = mix(diffuseColor, glitterColor * 0.3, glitterCoverage * 0.3);

    specularStrength = reflectiveness + foilCoverage * foilSpecular + glossCoverage * glossSpecular + glitterCoverage * glitterSpecular * glitterOpacity;

    // COVER WIPE: incoming cover slides in from bottom, over top of current
    if (uCoverWipe > 0.001) {
      float wipeEdge = uCoverWipe;
      float wipeMask = smoothstep(wipeEdge - 0.008, wipeEdge + 0.008, vUv.y);

      // Incoming book diffuse (same overlay blend with shared base)
      vec4 diffuseColor2 = blendOverlay(
        texture2D(diffuseMapBase, vUv),
        texture2D(diffuseMapCustom2, vUv)
      );
      if (diffuseColor2.rgb == vec3(0.0)) diffuseColor2 = vec4(diffuseBaseColor, 1.0);

      // Incoming foil
      vec2 foilIndex2 = vec2(
        sin(-normal.y * foilDetail2 + vViewPosition.y * foilDetail2 / 10.0),
        cos(-normal.x * foilDetail2 + vViewPosition.x * foilDetail2 / 10.0)
      ) / 2.0;
      foilIndex2 = vec2(0.0, 1.0) + foilUvSize / 2.0 + foilIndex2 * foilUvSize;
      vec4 foilColor2 = texture2D(diffuseMapCustom2, foilIndex2);
      float foilCoverage2 = texture2D(foilMap2, vUv).r;
      diffuseColor2 = mix(diffuseColor2, foilColor2, foilCoverage2 * foilOpacity2);

      diffuseColor = mix(diffuseColor2, diffuseColor, wipeMask);
      foilCoverage = mix(foilCoverage2, foilCoverage, wipeMask);
      foilColor = mix(foilColor2, foilColor, wipeMask);
      gFoilMask *= wipeMask;
      specularStrength = mix(
        reflectiveness + foilCoverage2 * foilSpecular2,
        specularStrength,
        wipeMask
      );
    }
  }

  // CLOTH SURFACE — bare cloth only (foil, gloss and glitter keep their metal), covers only (not the page stacks).
  if ( uIsPageStack < 0.5 ) {
    gClothMask = clamp( 1.0 - foilCoverage * foilOpacity - glossCoverage * glossOpacity * 10.0 - glitterCoverage * glitterOpacity, 0.0, 1.0 );
    // Atlas texels per screen pixel: the weave and fibres fade out where they are too fine to resolve, so a small or
    // distant cover reads as smooth cloth instead of shimmering grain.
    float texelsPerPx = length( fwidth( vUv ) ) * 1920.0;
    float weaveVis = 1.0 - smoothstep( 1.0, 3.0, texelsPerPx );
    // Weave: the grain map's low points are the gaps between threads; darken them (occlusion, not glints).
    float grain = texture2D( bumpMapBase, vUv ).x;
    float gap = smoothstep( 0.0, 0.3, 0.52 - grain );
    float weave = 1.0 - clothWeave * gap * weaveVis;
    // Fibres: faint streaks along warp and weft.
    float fib = clothNoise( vUv * vec2( 1100.0, 55.0 ) ) + clothNoise( vUv * vec2( 55.0, 1100.0 ) ) - 1.0;
    float fibre = 1.0 + fib * clothFibre * weaveVis;
    diffuseColor.rgb *= mix( 1.0, weave * fibre, gClothMask );
  }

  // Initialize lighting accumulator
  ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );

  // Apply Three.js Phong lighting model
  #include <lights_phong_fragment>    // Calculate Phong lighting
  #include <lights_fragment_begin>    // Initialize light calculations
  #include <lights_fragment_maps>      // Apply texture maps to lighting
  #include <lights_fragment_end>      // Finalize light calculations

  // Combine all lighting contributions
  vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
                      + reflectedLight.directSpecular + reflectedLight.indirectSpecular;

  // FOIL GLINT: where the foil catches light, swap its silver albedo for the rainbow (highlight included, so the glint
  // itself is coloured); elsewhere it stays silver.
  if (gFoilMask > 0.001) {
    float glint = smoothstep(0.15, 1.5, gFoilGlint);
    outgoingLight *= mix(vec3(1.0), gFoilRainbow / max(gFoilBase, vec3(0.05)), glint * gFoilMask);
  }

  // STEP 7: APPLY EMISSIVE EFFECTS
  // Add glow from foil, gloss, and glitter effects
  // This creates the "self-illuminated" appearance of metallic materials
  outgoingLight = mix(outgoingLight, foilColor.rgb * glossColor.rgb, foilCoverage * foilEmissive * foilOpacity * glossCoverage * glossEmissive * glossOpacity * glitterCoverage * glitterEmissive * glitterOpacity);

  if (uIsPageStack > 0.5) {
    outgoingLight *= (1.0 - uPageDarken);
    // Bounce light blobs (match PhysicsPage turning pages)
    vec2 puv = vec2(vUv.x, 1.0 - vUv.y);
    float bScale = max(0.1, uBounceScale);
    float blob1 = 1.0 - clamp(length(puv - vec2(0.3, 0.7)) / bScale, 0.0, 1.0);
    float blob2 = 1.0 - clamp(length(puv - vec2(0.7, 0.3)) / (bScale * 0.9), 0.0, 1.0);
    float blob3 = 1.0 - clamp(length(puv - vec2(0.5, 0.5)) / (bScale * 1.1), 0.0, 1.0);
    float blob4 = 1.0 - clamp(length(puv - vec2(0.2, 0.4)) / (bScale * 0.8), 0.0, 1.0);
    blob1 *= blob1; blob2 *= blob2; blob3 *= blob3; blob4 *= blob4;
    vec3 bounceBase = uBounceColor;
    vec3 bounce = vec3(0.0);
    bounce += blob1 * bounceBase * vec3(1.0, 0.85, 0.7);
    bounce += blob2 * bounceBase * vec3(0.7, 0.85, 1.0);
    bounce += blob3 * bounceBase * vec3(0.9, 1.0, 0.8);
    bounce += blob4 * bounceBase * vec3(0.8, 0.7, 1.0);
    outgoingLight += bounce * uBounceIntensity * 0.06;
  }

  // Hologram: wave displacement + chromatic aberration + scanlines + grain
  if (uHologramIntensity > 0.001) {
    float hI = uHologramIntensity;
    // Horizontal pixel shift in striped waves synced with scanline scroll (amplitude modulated by noise)
    float wavePhase = vUv.y * uHologramScanlineFreq * 0.5 + uHologramTime * uHologramScanlineSpeed;
    float waveShift = sin(wavePhase) * 0.003 * hI * uHologramWaveAmpMul;
    // Second pass: 6x larger waves at a different frequency
    float wavePhase2 = vUv.y * uHologramScanlineFreq * 0.0833 + uHologramTime * uHologramScanlineSpeed * 0.37;
    float waveShift2 = sin(wavePhase2) * 0.006 * hI * uHologramWaveAmpMul;
    float combinedShift = waveShift + waveShift2;
    vec2 shiftedUv = vUv + vec2(combinedShift, 0.0);
    // Re-sample the diffuse with shifted UVs and blend into outgoing light
    vec3 shiftedColor = (uIsPageStack > 0.5)
      ? texture2D(uPageDiffuseMap, shiftedUv).rgb
      : texture2D(diffuseMapCustom, shiftedUv).rgb;
    outgoingLight = mix(outgoingLight, shiftedColor, 0.5 * hI);
    // Scanlines: fine + coarse (6x scale, different speed)
    float scanline = sin(vUv.y * uHologramScanlineFreq + uHologramTime * uHologramScanlineSpeed) * uHologramScanlineStrength * hI;
    float scanline2 = sin(vUv.y * uHologramScanlineFreq / 6.0 + uHologramTime * uHologramScanlineSpeed * 0.61) * uHologramScanlineStrength * 0.7 * hI;
    outgoingLight += scanline + scanline2;
    // Chromatic aberration: mouse + time-animated component in phase with waves
    float chromTime = sin(uHologramTime * 1.3 + 2.1) * 0.6 + sin(uHologramTime * 2.7) * 0.4;
    vec2 abDir = (uHologramMouse + vec2(chromTime * 0.3, chromTime * 0.2) * uHologramChromaticTimeMul) * uHologramChromaticStrength * hI;
    vec3 rSample = (uIsPageStack > 0.5)
      ? texture2D(uPageDiffuseMap, shiftedUv + abDir).rgb
      : texture2D(diffuseMapCustom, shiftedUv + abDir).rgb;
    vec3 bSample = (uIsPageStack > 0.5)
      ? texture2D(uPageDiffuseMap, shiftedUv - abDir).rgb
      : texture2D(diffuseMapCustom, shiftedUv - abDir).rgb;
    outgoingLight.r = mix(outgoingLight.r, rSample.r, 0.3 * hI);
    outgoingLight.b = mix(outgoingLight.b, bSample.b, 0.3 * hI);
    // Large-pixel animated grain
    vec2 grainCoord = floor(gl_FragCoord.xy / 4.0);
    float grainSeed = fract(sin(dot(grainCoord, vec2(12.9898, 78.233)) + floor(uHologramTime * 12.0)) * 43758.5453);
    outgoingLight += (grainSeed - 0.5) * 0.08 * hI;
    // Light intensity boost (+30% pulsing)
    outgoingLight *= 1.0 + uHologramLightBoost;
    // Tint
    outgoingLight += uHologramTint * hI;
  }

  // Radio waves: concentric rings emanating from uRadioCenter (audiobook hover). Uses the shared
  // radioRingField so the visible rings emanate from the SAME origin as the vertex displacement and
  // normal ripple (previously this used a separate hardcoded center, giving two misaligned signals).
  if (uRadioIntensity > 0.001) {
    float wave = radioRingField(vUv) * uRadioIntensity;
    outgoingLight += uRadioTint * wave * (uRadioRingStrength / 0.16);
    outgoingLight *= 1.0 + wave * 0.35;
  }

  // Film grain weighted toward shadows (page stack face)
  if (uIsPageStack > 0.5) {
    vec2 pgGrainCoord = gl_FragCoord.xy;
    float pgGrain = fract(sin(dot(pgGrainCoord, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    float pgLum = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
    float pgShadowMask = 0.3 + 0.7 * (1.0 - smoothstep(0.3, 1.2, pgLum));
    outgoingLight += pgGrain * pgShadowMask * uShadowGrain;
  }

  // Transparent gap at the cover wipe edge — fragments near the boundary fade out
  float wipeAlpha = 1.0;
  if (uCoverWipe > 0.001 && uCoverWipe < 0.999 && uIsPageStack < 0.5) {
    float distToEdge = abs(vUv.y - uCoverWipe);
    float gapHalf = 0.04;
    wipeAlpha = smoothstep(0.0, gapHalf, distToEdge);
  }

  gl_FragColor = vec4( outgoingLight, uOpacity * wipeAlpha );
}`;
const _x3 = A;

export function m95516$(name) {
  switch (name) {
    case "C":
      return _x;
    case "k":
      return _x2;
  }
  return undefined;
}

export const m95516 = __ns(m95516$);

export function m70665$(name) {
  switch (name) {
    case "f":
      return _x3;
  }
  return undefined;
}

export const m70665 = __ns(m70665$);
