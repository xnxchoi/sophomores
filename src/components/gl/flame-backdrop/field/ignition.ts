import { MathUtils } from 'three';
import { FLAME_APPEARANCE } from '../appearance';

/** Reference opening is approximately .2s; hold it 50% longer before the gas catches. */
export const IGNITION_TIMING = {
  blackHoldSeconds: .3,
  durationSeconds: 3,
  pilotProgress: .18,
  scrubResponse: 14,
} as const;

export interface IgnitionState {
  readonly elapsed: number;
  readonly progress: number;
  readonly hasLit: boolean;
  readonly scrubbing: boolean;
}

export const INITIAL_IGNITION: IgnitionState = { elapsed: 0, progress: 0, hasLit: false, scrubbing: false };

/** Resize/scroll may queue an exit and reentry in the same observer delivery. */
export function latestViewportIntersection(entries: ReadonlyArray<{ readonly isIntersecting: boolean }>): boolean | undefined {
  return entries.at(-1)?.isIntersecting;
}

function finite(value: number, nonnegative = false): void {
  if (!Number.isFinite(value) || (nonnegative && value < 0)) throw new RangeError('Ignition values must be finite and clocks nonnegative.');
}

export interface IgnitionLight {
  /** Emission multiplier over the resting glow. */
  readonly gain: number;
  /** The field's height share on the entry clock (the reference's lit area until it first reaches settled size). */
  readonly body: number;
  /** Share of the core's warm tint on the brightest pixels, luminance kept (0 = resting colour). */
  readonly warmth: number;
  readonly tint: readonly [number, number, number];
  /** The same for the body (the reference's 90–99 % brightness band). */
  readonly bandWarmth: number;
  readonly bandTint: readonly [number, number, number];
}

export const RESTING_LIGHT: IgnitionLight = { gain: 1, body: 1, warmth: 0, tint: [1, 1, 1], bandWarmth: 0, bandTint: [1, 1, 1] };

/** The strike's light at an ignition progress, linear between the measured keys (FLAME_APPEARANCE.ignitionCatch). */
export function ignitionLight(progress: number): IgnitionLight {
  const { coreGainScale, keys } = FLAME_APPEARANCE.ignitionCatch;
  if (!(progress < 1)) return RESTING_LIGHT;
  const p = Math.max(0, progress);
  const next = keys.findIndex(key => key.progress > p);
  const to = keys[next];
  const from = keys[next - 1];
  const t = (p - from.progress) / (to.progress - from.progress);
  const core = MathUtils.lerp(from.core, to.core, t);
  const mixTint = (a: readonly number[], b: readonly number[]) =>
    [MathUtils.lerp(a[0], b[0], t), MathUtils.lerp(a[1], b[1], t), MathUtils.lerp(a[2], b[2], t)] as const;
  return {
    // Below the settled core (the pilot) the light dims in proportion; above it the strike's gain scales up.
    gain: core < 1 ? core : 1 + coreGainScale * (core - 1),
    body: MathUtils.lerp(from.body, to.body, t),
    warmth: MathUtils.lerp(from.warmth, to.warmth, t),
    tint: mixTint(from.tint, to.tint),
    bandWarmth: MathUtils.lerp(from.bandWarmth, to.bandWarmth, t),
    bandTint: mixTint(from.bandTint, to.bandTint),
  };
}

/** The 25 Oct plume rise, the height share scroll scrubbing draws from progress (the gas shader's ignition UV). */
export function riseHeight(progress: number): number {
  const floor = FLAME_APPEARANCE.ignitionCatch.heightFloor;
  return floor + (1 - floor) * MathUtils.smoothstep(progress, .18, .95);
}

/** Linear reference time; the shader owns the catch, rapid base spread and plume rise. */
export function ignitionProgressAt(seconds: number): number {
  finite(seconds, true);
  return MathUtils.clamp((seconds - IGNITION_TIMING.blackHoldSeconds) / (IGNITION_TIMING.durationSeconds - IGNITION_TIMING.blackHoldSeconds), 0, 1);
}

/** Fixed canvas rectangles do not move: measure the enclosing footer section instead. */
export function viewportExposure(top: number, height: number, viewportHeight: number): number {
  [top, height, viewportHeight].forEach(value => finite(value));
  if (height <= 0 || viewportHeight <= 0) return 0;
  return MathUtils.clamp((viewportHeight - top) / Math.min(height, viewportHeight), 0, 1);
}

/** A down event cannot erase a reverse that has not reached an advancing render yet. */
export function latchReverseIntent(pending: boolean, previousScrollY: number, nextScrollY: number): boolean {
  finite(previousScrollY);
  finite(nextScrollY);
  return pending || nextScrollY < previousScrollY;
}

/** Keep the first-light frame on a fast upward exit without advancing either clock. */
export function retainPilotOnExit(state: IgnitionState, sectionTop: number, viewportHeight: number, reversing: boolean): IgnitionState {
  finite(sectionTop);
  finite(viewportHeight, true);
  if (!state.hasLit || (!reversing && !state.scrubbing) || sectionTop < viewportHeight) return state;
  return { ...state, progress: IGNITION_TIMING.pilotProgress, scrubbing: true };
}

/** A one-time entry clock yields permanently to scroll scrubbing after the first reverse. */
export function advanceIgnition(state: IgnitionState, delta: number, playing: boolean, exposure: number, reversing: boolean): IgnitionState {
  finite(state.elapsed, true);
  finite(state.progress, true);
  finite(delta, true);
  finite(exposure);
  if (!playing) return state;
  const frameDelta = Math.min(delta, .1);
  const elapsed = Math.min(IGNITION_TIMING.durationSeconds, state.elapsed + frameDelta);
  const scrubbing = state.scrubbing || (state.hasLit && reversing);
  const target = IGNITION_TIMING.pilotProgress + MathUtils.clamp(exposure, 0, 1) * (1 - IGNITION_TIMING.pilotProgress);
  const progress = scrubbing
    ? Math.max(IGNITION_TIMING.pilotProgress, MathUtils.damp(state.progress, target, IGNITION_TIMING.scrubResponse, frameDelta))
    : ignitionProgressAt(elapsed);
  return { elapsed, progress, hasLit: state.hasLit || progress >= IGNITION_TIMING.pilotProgress, scrubbing };
}
