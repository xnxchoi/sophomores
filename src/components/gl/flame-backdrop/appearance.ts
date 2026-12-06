import { LinearFilter } from 'three';

/**
 * Single tuning location for flame clarity and visibility. Values are the current
 * appearance, not a new preset. Ranges below are practical starting guidance, not
 * new validation/clamps. Change one group at a time and compare at matched time.
 *
 * LIVE = changes generated/runtime rendering after reload. MASK BUILD = changes
 * procedural exports/editor defaults only; regenerate the PNG before shipping.
 * LEGACY = inactive in the current footer; never enable it implicitly.
 * Noise, color, ignition choreography and silhouette geometry are not blur knobs.
 */
export const FLAME_APPEARANCE = Object.freeze({
  front: Object.freeze({
    /** LIVE, reaction units. Lower narrows/sharpens luminous fronts; too low becomes thin lines. Useful .02–.10; accepted config bounds .005–.20. */
    softness: .045,
    /** LIVE, reaction units. Maximum pixel-size anti-alias widening. Useful 0–.05; larger smooths small renders, not the mask. */
    pixelSoftnessCap: .030,
    /** LIVE, unitless. Pixel-size widening strength before its cap. Useful 0–.60; higher reduces aliasing but softens fine detail. */
    pixelSoftnessScale: .30,
    /** LIVE, reaction units at full pointer weight. Useful 0–.03; hover broadens fronts. Current image-backed footer has zero pointer weight. */
    pointerSoftness: .012,
  }),
  originalMaterial: Object.freeze({
    /** LIVE, softness multiplier. OG front width before local backlight. Useful .4–1.2; lower sharpens OG edges. */
    frontWidthBase: .85,
    /** LIVE, added softness multiplier. Useful 0–1; higher makes bright patches broader. */
    frontWidthBacklight: .55,
    /** LIVE, radiance multiplier. Useful 0–.6; brighter front even in dark local backlight. */
    emissionFloor: .24,
    /** LIVE, radiance multiplier. Useful 0–1.5; increases local light contrast, not geometric sharpness. */
    emissionBacklight: .95,
    /** LIVE, softness multiplier. Useful 1–4; larger spreads the OG diffuse glow farther from fronts. */
    diffusionWidth: 2.6,
    /** LIVE, radiance multiplier. Useful 0–.4; lower reduces fog, zero removes this diffuse contribution. */
    diffusionGain: .22,
    /** LIVE, normalized local-backlight gate start. Useful 0–.5; keep below diffusionBacklightHigh. */
    diffusionBacklightLow: .18,
    /** LIVE, normalized local-backlight gate end. Useful .4–1; keep above diffusionBacklightLow. */
    diffusionBacklightHigh: .72,
    /** LIVE, diffuse fuel baseline. Useful 0–.5; higher keeps more glow between fuel-rich patches. */
    diffusionFuelFloor: .25,
    /** LIVE, fuel-dependent diffuse gain. Useful 0–1; larger concentrates glow in fuel-rich areas. */
    diffusionFuel: .75,
    /** LIVE, softness multiplier. OG interior fade starts here. Useful .3–1.5; keep below interiorEnd. */
    interiorStart: .7,
    /** LIVE, softness multiplier. OG interior fade reaches full strength here. Useful 1.5–5; keep above interiorStart. */
    interiorEnd: 3.5,
    /** LIVE, radiance multiplier. Useful 0–.15; adds faint OG interior fill instead of edge-only contours. */
    interiorGain: .055,
    /** LIVE, normalized noise gate start. Useful .1–.4; lower admits more material coverage. Keep below fuelHigh. */
    fuelLow: .24,
    /** LIVE, normalized noise gate end. Useful .5–.9; higher gives more gradual fuel coverage. Keep above fuelLow. */
    fuelHigh: .70,
  }),
  bodyMaterial: Object.freeze({
    /** LIVE, reaction units. Useful .05–.25; lower fills the NG body earlier/more continuously. */
    bodyThreshold: .1,
    /** LIVE, local-body radiance baseline. Useful .2–.8; higher keeps dark patches visible. */
    bodyFloor: .6,
    /** LIVE, local-backlight gain. Useful 0–1; increases NG patch illumination/contrast. */
    bodyBacklight: .74,
    /** LIVE, independent interior gain. Useful .5–1; higher favors a filled body over contours. These gains need not sum to one; output is clamped. */
    bodyWeight: .9,
    /** LIVE, softness multiplier. Useful .7–2; lower makes the NG edge narrower/sharper. */
    edgeWidth: 1.25,
    /** LIVE, independent edge gain. Useful 0–.3; higher emphasizes defined contours. */
    edgeWeight: .18,
    /** LIVE, softness multiplier. Useful 1.5–4; larger spreads the faint NG halo. */
    haloWidth: 2.6,
    /** LIVE, independent halo gain. Useful 0–.1; lower reduces the surrounding haze. */
    haloWeight: .02,
  }),
  materialMix: Object.freeze({
    /** LIVE, normalized OG share, 0–1. Preserve original + next = 1; more OG retains the original luminous surface. */
    original: .75,
    /** LIVE, normalized NG share, 0–1. More NG fills interiors; this is material identity, not a blur slider. */
    next: .25,
  }),
  /**
   * The strike on Take a light. Owner, 5 Dec: "too dim", no "lighting" moment; the owner then delegated the call ("do
   * the rest", relayed in msg_6d0e71cc02f3), and Courtney's brief (6 Dec) asks for a harder, warmer strike ported from source, not by feel. The
   * light follows the flame's own ignition reference, docs/design/flame-envelope/ignition-sequence.mov, measured frame
   * by frame (method, tables and script: docs/qa/flame-strike-20261206.md): a dim blue pilot, warm white within two
   * frames, a warm hold, a cool dip, a warm second flare, then the resting blue glow. Reference time t maps to ignition
   * progress (t - .17 s) / 3.28 s.
   *
   * Each key, measured at that time: `core`, the brightest 1 % of pixels' brightness over the settled core; `warmth`
   * and `tint`, how far that core's colour has moved from the settled blue toward the strike's (0–1) and its colour;
   * `bandWarmth` and `bandTint`, the same for the 90–99 % brightness band (the body, which the core's clipping does
   * not wash out); `body`, the field's height share on the entry clock: the reference's lit area over its settled area
   * until it first reaches 1 (p .131), then held at 1. **Assumption, not measured:** the reference's area maps to height
   * (the catch sweep owns width); its later overshoot (up to 2x) and its dip are not ported.
   * The last key is rest (core 1, body 1, no warmth; the reference reads .96 / .99 and band warmth .19 there).
   */
  ignitionCatch: Object.freeze({
    /**
     * Not measured: emission gain per unit of core brightness above settled. The reference's core clips at 254 from the
     * strike on, so its 1.46 is a floor; 3.5 puts the strike (x2.6) above #40's x2.2 peak.
     */
    coreGainScale: 3.5,
    /**
     * The catch sweep's reach, right to left, in ignition progress (was .30, agent-set 25 Oct): the reference reaches
     * its settled area at p .131, so the sweep plus its .055 feather completes there.
     */
    catchSweep: .076,
    /**
     * The plume rise's floor (the field's smallest height share, 25 Oct). On the entry clock the height follows `body`
     * above this floor, replacing the 25 Oct rise (full height from p .131 instead of rising to p .95; Courtney,
     * 6 Dec: port the measured size at the strike into the rise). Scroll scrubbing keeps the 25 Oct rise.
     */
    heightFloor: .14,
    /** Not measured: the pilot's alpha fade-in, in ignition progress, up to the reference's first key after first light. */
    pilotFade: .040,
    /**
     * Not measured: the pixel luminance range, before the strike's gain, over which a pixel takes the core's warmth
     * instead of the band's.
     */
    coreLuminance: Object.freeze({ from: .5, to: .9 }),
    keys: Object.freeze([
      { progress: 0, core: .29, body: .06, warmth: .14, tint: [.16, .19, .27], bandWarmth: 0, bandTint: [.22, .3, 1] },
      { progress: .040, core: .98, body: .3, warmth: .64, tint: [.63, .66, .72], bandWarmth: .47, bandTint: [.77, .77, 1] },
      { progress: .061, core: 1.43, body: .69, warmth: 1, tint: [.98, .96, .92], bandWarmth: 1, bandTint: [1, .93, .89] },
      { progress: .070, core: 1.46, body: .83, warmth: .97, tint: [1, .99, .95], bandWarmth: 1, bandTint: [1, .94, .87] },
      { progress: .131, core: 1.37, body: 1, warmth: 1, tint: [.95, .93, .78], bandWarmth: .63, bandTint: [.88, .95, 1] },
      { progress: .223, core: 1.35, body: 1, warmth: 1, tint: [.94, .92, .67], bandWarmth: .41, bandTint: [.73, .84, 1] },
      { progress: .284, core: 1.29, body: 1, warmth: .95, tint: [.87, .87, .84], bandWarmth: .35, bandTint: [.69, .78, 1] },
      { progress: .375, core: 1.39, body: 1, warmth: 1, tint: [.97, .94, .78], bandWarmth: .89, bandTint: [1, .97, .95] },
      { progress: .436, core: 1.3, body: 1, warmth: 1, tint: [.9, .89, .68], bandWarmth: .98, bandTint: [1, .96, .9] },
      { progress: .497, core: 1.14, body: 1, warmth: .26, tint: [.6, .8, .89], bandWarmth: .61, bandTint: [.87, .91, 1] },
      { progress: .588, core: 1.02, body: 1, warmth: .1, tint: [.5, .72, .85], bandWarmth: .07, bandTint: [.51, .7, 1] },
      { progress: .680, core: 1.41, body: 1, warmth: 1, tint: [.98, .96, .77], bandWarmth: .88, bandTint: [1, .99, .96] },
      { progress: .741, core: 1.33, body: 1, warmth: 1, tint: [.97, .91, .54], bandWarmth: .98, bandTint: [1, .97, .9] },
      { progress: .832, core: 1.04, body: 1, warmth: .45, tint: [.59, .73, .76], bandWarmth: .85, bandTint: [1, .96, .98] },
      { progress: .924, core: 1.19, body: 1, warmth: .94, tint: [.75, .82, .73], bandWarmth: .44, bandTint: [.76, .86, 1] },
      { progress: 1, core: 1, body: 1, warmth: 0, tint: [.42, .69, .85], bandWarmth: 0, bandTint: [.59, .75, 1] },
    ] as const),
  }),
  exposure: Object.freeze({
    /**
     * LIVE, overall linear-light gain. Useful .4–1.2; current accepted config bounds 0–3. Affects visibility, not sharpness.
     * Read only by the footer flame (footer-config.ts). Was .65; 1 (the shader's neutral gain) so the teaser's flame reads
     * clearly under its lightened layers (owner, 2 Dec: "fix everything"; motion-tokens footerFlameLayers).
     */
    brightness: 1,
    /** LIVE, flame-only radiance gain. Useful .5–1.5; affects brightness, not front width. */
    intensity: 1,
    /** LIVE, final material radiance scale. Useful .1–.4; raising it brightens all material contributions together. */
    baseGain: .22,
    /** LIVE, extra radiance at full pointer weight. Useful 0–.1; current image-backed footer has zero pointer weight. */
    pointerGain: .06,
    /** LIVE, lower stem-strand gain. Useful 0–.2; high values can introduce a hard burner-like base. */
    stemStrength: .10,
    breathing: Object.freeze({
      /** LIVE active-time seconds per brightness cycle. Useful 12–40; this is exposure variation, not blur or ignition duration. */
      periodSeconds: 24,
      /** LIVE, dimmest emission multiplier. Useful .5–1.5; keep at or below maximumGain. */
      // Owner, 5 Dec: Take a light is "too dim" with no lighting moment; the field's resting glow rises (was 1 / 1.9).
      minimumGain: 1.35,
      /** LIVE, brightest emission multiplier. Useful 1–2.5; keep at or above minimumGain. */
      maximumGain: 2.3,
    }),
  }),
  rendering: Object.freeze({
    /** LIVE, device-pixel-ratio floor/ceiling. Useful [1,1] to [1,2]; pixel cost grows quadratically. Higher improves sampling, not procedural softness. */
    dpr: Object.freeze([1, 1.5] as const),
    /** LIVE, MSAA boolean. false/true; false preserves the current full-screen shader path. Not a Gaussian blur control. */
    antialias: false,
    /** LIVE, transparent canvas boolean. Keep true so the mask can reveal the page beneath. */
    alpha: true,
    /** LIVE, compositing contract boolean. Keep false with the current shader/output pipeline. */
    premultipliedAlpha: false,
    /** LIVE, R3F flat boolean. Keep true: shader performs its own color conversion rather than extra tone mapping. */
    flat: true,
    /** LIVE, material tone-mapping boolean. Keep false with the explicit shader sRGB conversion. */
    toneMapped: false,
    /** LIVE, Three filter enum. LinearFilter is smooth; NearestFilter would produce hard mask sampling. Does not remove baked feathering. */
    maskMinFilter: LinearFilter,
    /** LIVE, Three filter enum. LinearFilter/NearestFilter; keep LinearFilter for the current translucent alpha mask. */
    maskMagFilter: LinearFilter,
    /** LIVE, mipmap boolean. Keep false with the current non-mipmapped mask filtering. */
    generateMipmaps: false,
  }),
  mask: Object.freeze({
    /** LIVE source URL. Alpha defines the silhouette; RGB is ignored. Selecting another source can change apparent sharpness. */
    url: '/masks/flame-envelope.png',
    /** MASK BUILD, raster pixels. Useful 1440–4096 with matching aspect; changing this does not regenerate the shipped PNG. */
    exportWidth: 2880,
    /** MASK BUILD, raster pixels. Useful 900–2560 with matching aspect; preserve export aspect when comparing. */
    exportHeight: 1800,
    /** MASK BUILD, normalized viewBox percent [x,y]. Useful near [50,62]; shifts the opacity field, not the outline. */
    origin: Object.freeze([50, 62] as const),
    /** MASK BUILD, nested opacity contours. Useful 64–256; higher reduces gradient banding at added export complexity. */
    layers: 128,
    /** MASK BUILD, percent of viewport height. Useful 0–2; lower sharpens the outer alpha silhouette, not internal flame detail. */
    smoothing: 1.39,
    /** MASK BUILD/editor limit, percent of viewport height. Current practical range 0–2; not a runtime blur cap. */
    maxSmoothing: 2,
    /** MASK BUILD, contour-opacity exponent. Useful 1–4; higher reduces opacity toward the outskirts. */
    falloff: 1.2,
    /** MASK BUILD/editor lower exponent bound; current supported range 1–4. */
    minFalloff: 1,
    /** MASK BUILD/editor upper exponent bound; current supported range 1–4. */
    maxFalloff: 4,
    /** MASK BUILD, normalized inner-opacity lift. Useful 0–.4; raises the center without changing outer-edge opacity or RGB. */
    centerLift: .18,
    /** MASK BUILD/editor upper lift bound, normalized 0–.4. */
    maxCenterLift: .4,
  }),
  presentation: Object.freeze({
    /** LIVE, vertical geometry multiplier. Useful 1–1.8; changes apparent proportions/detail spacing, not actual shader blur. */
    verticalStretch: 1.45,
  }),
  legacy: Object.freeze({
    /** INACTIVE footer token, normalized 0–1. No consumer; the live footer layers are motion-tokens footerFlameLayers. */
    footerOpacity: .85,
    /** INACTIVE rejected visibility experiment, multiplier. Former .15 sharply narrowed fronts; do not silently apply. */
    visibilitySoftnessScale: .15,
    /** INACTIVE rejected visibility experiment, gain. Former 4x brightness; do not silently apply. */
    visibilityBrightnessGain: 4,
    /** BEFORE-only mask smoothing, percent. Historical editor range 0–8; not the saved PNG's smoothing value. */
    beforeFeather: 6.5,
    /** BEFORE-only mask exponent. Historical editor range 1–4; not the saved PNG's falloff value. */
    beforeFalloff: 2.2,
    /** Non-substance fire body fill, normalized 0–.15. The current image-backed substance footer does not emit this raw body variable. */
    rawBodyOpacity: .15,
  }),
});
