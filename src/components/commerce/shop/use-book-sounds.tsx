"use client";

import { Howl, Howler } from "howler";
import { useEffect } from "react";

/**
 * The shop's book sounds: stripe.press's sound module (63913 in 12s2, mapped in .tmp/stripe-notes/slice-S-sounds.md)
 * with their own files, which the owner supplied (audio/obg, 29 Nov), at their volumes. Their scene calls its eight
 * exports through globalThis.__SPSOUND (vendor change 10); the shop calls the same functions by name.
 *
 * | Their export, role | Where it plays | File (theirs, in obg/, unless noted) |
 * |---|---|---|
 * | `t` hit | a cover slaps shut, a shelf pick settles, a book flips over | turn-3-deep (their lookinside.m4a "hit" sprite isn't supplied) |
 * | `B` crackle | an open starts from shut (200 ms in) | crackle, crackle2, in turn |
 * | `J` settle hit | an open or close settles; a page jump of more than 3 | flip-2-tick (their hover tick, otherwise unused; same: lookinside.m4a) |
 * | `z` page turn | each turn (bar, keys, click, drag) | flip-1, flip-1-light, flip-2, turn-3, turn-3-deep, page-turn-01, page-turn-01-soft (their turn-2 isn't supplied) |
 * | `D` flop | a page let go | page-turn-01-flop |
 * | `X` grab | a page taken | turn-3-half |
 * | `r` shuffle | the pages fanning | shuffle-short-3 |
 * | `G` rub | pointer or page friction | band-passed noise (theirs, no file) |
 *
 * Volumes, rates and throttles are theirs. Nothing plays before the first press, key or touch (browsers allow audio
 * only then; theirs waits the same way). Unlike theirs, every file is fetched while the page is idle after the scene
 * mounts, so the first open or turn after that input isn't late by a fetch.
 *
 * Sounds live only while the working scene is mounted (useBookSounds(active)): leaving it removes the unlock
 * listeners, cancels pending delays and load callbacks (each carries the mount's generation), and stops every voice.
 * Only a trusted input unlocks, or a page that has already had one (navigator.userActivation). A clip is handed to Howler only once its context is running (see `whenPlayable`).
 */
const DIR = "/assets/three/book/audio/";
const FILES = {
  turn: ["obg/flip-1.mp3", "obg/flip-1-light.mp3", "obg/flip-2.mp3", "obg/turn-3.mp3", "obg/turn-3-deep.mp3",
    "obg/page-turn-01.mp3", "obg/page-turn-01-soft.mp3"],
  flop: ["obg/page-turn-01-flop.mp3"], grab: ["obg/turn-3-half.mp3"], shuffle: ["obg/shuffle-short-3.mp3"],
  crackle: ["obg/crackle.m4a", "obg/crackle2.m4a"],
  place: ["obg/turn-3-deep.mp3"], close: ["obg/flip-2-tick.mp3"]
} as const;
type Role = keyof typeof FILES;
// Theirs listens for the first three. pointerup, touchend and click are added because a browser lets audio start only
// on some inputs (Chrome: a mouse press, a key other than Escape, a touch's end, a click; not touchstart), and the
// listeners stay until the context is running, so an input that can't start it doesn't end the wait.
const UNLOCK = ["pointerdown", "keydown", "touchstart", "pointerup", "touchend", "click"] as const;

let unlocked = false, listening = false, mounted = false, generation = 0;
let howls: Record<Role, Howl[]> | null = null;
const timers = new Set<number>();

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

function resume() {
  const context = Howler.ctx;
  if (context?.state === "suspended") context.resume().catch(() => undefined);
}

function load() {
  howls ??= Object.fromEntries((Object.keys(FILES) as Role[]).map((role) =>
    [role, FILES[role].map((name) => new Howl({ src: [DIR + name], format: [name.slice(name.lastIndexOf(".") + 1)], preload: true,
      pool: role === "crackle" ? 2 : 12 }))])) as Record<Role, Howl[]>;
  return howls;
}

// Howler's own audio state ("running" | "suspending" | "suspended"; it suspends after 30 s of quiet) and its resume,
// which moves that state on. Neither is in @types/howler.
const howler = Howler as unknown as { state?: string; _autoResume?: () => void };
const playable = () => howler.state === "running" && Howler.ctx?.state !== "interrupted";

/** Asks the context to run, through Howler (so its own state follows) and directly; stops listening once it does. */
function start() {
  unlocked = true;
  load();
  if (howler._autoResume) howler._autoResume();
  resume();
  const context = Howler.ctx, mount = generation;
  if (context?.state === "running") { stopListening(); return; }
  context?.resume().then(() => { if (mount === generation && Howler.ctx?.state === "running") stopListening(); }, () => undefined);
}
// The generation whose deferred start is scheduled (-1: none). Local to one mount: a mount that ends before its start
// runs leaves nothing latched, so the next mount's first activating input schedules its own.
let starting = -1;
function unlock(event: Event) {
  // Only an input that gives the page user activation (a click, tap or ordinary key; not Escape or a touchstart, Review-B
  // HOLD) may start audio; anything else leaves the listeners armed for the next input.
  if (!event.isTrusted || !mounted || !activated(event)) return;
  if (Howler.ctx) { start(); return; }
  // The first input makes the context, but after that input's frame has painted: making it takes 130–190 ms, and the
  // page has the input's activation by then, so the browser lets it start.
  if (starting === generation) return;
  const mount = generation;
  starting = mount;
  requestAnimationFrame(() => { window.setTimeout(() => {
    if (starting === mount) starting = -1;
    if (mount === generation && mounted) start();
  }, 0); });
}
function listen() {
  if (listening || !mounted || (unlocked && Howler.ctx?.state === "running")) return;
  listening = true;
  UNLOCK.forEach((type) => window.addEventListener(type, unlock, { capture: true, passive: true }));
}
function stopListening() {
  if (!listening) return;
  listening = false;
  UNLOCK.forEach((type) => window.removeEventListener(type, unlock, true));
}

/** Their `d`: true once audio is allowed and the scene is mounted. */
// Also true while this mount's first activating input has its start pending, so a sound that same gesture asks for
// (a grab, a turn, the crackle) isn't dropped: play() holds it until that start has made the context (Review-B).
function ready() { listen(); return mounted && (unlocked || starting === generation); }

/** A step for later that runs only if the same mount is still live. */
function later(run: () => void, delayMs: number) {
  const mount = generation;
  const id = window.setTimeout(() => { timers.delete(id); if (mount === generation && mounted) run(); }, delayMs);
  timers.add(id);
}

/**
 * Runs `run` once Howler can start a clip at once, if the same mount is still live then. Howler's play() on a context
 * that isn't running defers the start to its own resume and holds stop() until then, so a stop at unmount couldn't
 * cancel it; here the resume is asked for without play(), and play() is called only when it starts synchronously.
 */
function whenPlayable(mount: number, run: () => void, frame = 0) {
  if (mount !== generation || !mounted) return;
  if (playable()) { run(); return; }
  if (frame === 0) { if (howler._autoResume) howler._autoResume(); else resume(); }
  if (frame < 120) requestAnimationFrame(() => whenPlayable(mount, run, frame + 1));
}

function play(role: Role, volume: number, rate = 1, waited = false) {
  if (!ready()) return;
  // A sound asked for by the first input itself waits (once) for the context that input makes just after it (see unlock).
  if (!Howler.ctx && !waited) { const mount = generation; requestAnimationFrame(() => { window.setTimeout(() => { if (mount === generation && mounted) play(role, volume, rate, true); }, 0); }); return; }
  // Their crackles take turns; every other role picks at random.
  const list = load()[role], mount = generation, howl = role === "crackle" ? list[crackles++ % list.length] : pick(list);
  const start = () => whenPlayable(mount, () => { const id = howl.play(); howl.volume(volume, id); howl.rate(rate, id); });
  if (howl.state() === "loaded") start(); else howl.once("load", start);
}

let hitUntil = 0, settledAt = 0, crackles = 0;
let noise: AudioBuffer | null = null;
let rubVoice: { source: AudioBufferSourceNode; band: BiquadFilterNode; gain: GainNode; context: AudioContext; endsAt: number } | null = null;

/** Their `G` voice: one looping half-second of white noise through a band-pass and a gain, reused while it rings. */
function rubOn(context: AudioContext) {
  if (rubVoice && rubVoice.context === context && context.currentTime < rubVoice.endsAt) return rubVoice;
  if (rubVoice) { try { rubVoice.source.stop(); } catch { /* already stopped */ } rubVoice.source.disconnect(); }
  if (!noise || noise.sampleRate !== context.sampleRate) {
    const length = Math.floor(0.5 * context.sampleRate);
    noise = context.createBuffer(1, length, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = 2 * Math.random() - 1;
  }
  const source = context.createBufferSource(); source.buffer = noise; source.loop = true;
  const band = context.createBiquadFilter(); band.type = "bandpass"; band.frequency.value = 1200; band.Q.value = 0.9;
  const gain = context.createGain(); gain.gain.value = 0;
  source.connect(band).connect(gain).connect(context.destination); source.start();
  return (rubVoice = { source, band, gain, context, endsAt: Infinity });
}

export const bookSound = {
  /** `t`: a hit, louder and higher with strength; at most one per 150 ms. */
  hit(strength = 0.5) {
    if (!ready()) return;
    const now = performance.now();
    if (now < hitUntil) return;
    hitUntil = now + 150;
    const r = clamp01(strength);
    play("place", (0.02 + 0.98 * r) * (0.5 + 0.5 * Math.random()) * 0.5, 0.8 + 0.5 * r);
  },
  /** `B`: the spine giving as an open starts. */
  crackle(delayMs = 0) {
    if (!ready()) return;
    const go = () => play("crackle", 0.2);
    if (delayMs > 0) later(go, delayMs); else go();
  },
  /** `J`: the book settling open or shut; at most one per 250 ms. */
  settle(delayMs = 0) {
    if (!ready()) return;
    const go = () => { const now = performance.now(); if (now - settledAt < 250) return; settledAt = now; play("close", 0.25); };
    if (delayMs > 0) later(go, delayMs); else go();
  },
  /** `D`: a page let go, pitched up with its speed. */
  flop(speed = 0.5) { play("flop", 0.14, 0.8 + 0.25 * clamp01(speed)); },
  /** `X`: a page taken hold of. */
  grab() { play("grab", 0.1, 0.96 + 0.1 * Math.random()); },
  /** `r`: the pages fanning. */
  shuffle() { play("shuffle", 0.25, 0.98 + 0.08 * Math.random()); },
  /** `z`: a page turn; forward turns run higher, faster turns higher still. */
  turn(direction: "forward" | "backward", speed = 0) {
    const n = clamp01(speed);
    play("turn", 0.25, direction === "forward" ? 1.1 + 0.7 * n : 0.91 + 0.26 * n);
  },
  /** `G`: friction, a short swell of band-passed noise (cover lower and narrower than paper). */
  rub(speed = 0.5, surface: "paper" | "cover" = "paper", tune: { freqMul?: number; gainMul?: number; qMul?: number } = {}) {
    if (!ready()) return;
    const context = Howler.ctx;
    if (!context) return;
    resume();
    const voice = rubOn(context), u = clamp01(speed), now = context.currentTime, cover = surface === "cover";
    const spread = (cover ? 0.5 : 0.6) + Math.random() * (cover ? 1 : 0.8);
    voice.band.Q.setTargetAtTime((cover ? 2 : 0.9) * (tune.qMul ?? 1), now, 0.03);
    voice.band.frequency.setTargetAtTime(((cover ? 55 : 110) + u * (cover ? 240 : 450)) * spread * (tune.freqMul ?? 1), now, 0.03);
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setTargetAtTime((0.015 + 0.05 * u) * 0.196 * (cover ? 1.15 : 1) * (tune.gainMul ?? 1), now, 0.02);
    const off = now + 0.09;
    voice.gain.gain.setTargetAtTime(0, off, 0.06);
    try { voice.source.stop(off + 0.48); voice.endsAt = off + 0.48; } catch { /* already stopped */ }
  }
};

/** Their export letters, as the scene calls them through the forwarder. */
const exports = {
  t: bookSound.hit, B: bookSound.crackle, J: bookSound.settle, D: bookSound.flop,
  X: bookSound.grab, G: bookSound.rub, r: bookSound.shuffle, z: bookSound.turn
};

// Making Howler's AudioContext takes 130–190 ms on the main thread (G14 profile, 27 Nov). Made inside the first input it
// stalled that input (Escape closing a directly loaded cart started ~200 ms late); made at idle, before any input, Chrome
// warns that it was not allowed to start. So it's made just after the first input (see unlock), once that frame has
// painted, and the files are only fetched at idle, so the Howls made then decode cached bytes instead of fetching.
function idle(run: () => void) {
  // Safari has no requestIdleCallback yet; a second's delay stands in for it there.
  if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(run, { timeout: 3000 }); else setTimeout(run, 1000);
}
// At idle only the files are fetched, into the HTTP cache: no audio context or Howl exists before the first input
// (Chrome warns about a context made before a gesture), and the Howls made at that input then read the cached bytes.
let warmed = false;
function prepare() {
  const mount = generation;
  if (warmed || Howler.ctx) return;
  idle(() => {
    if (mount !== generation || !mounted || warmed) return;
    warmed = true;
    for (const name of Object.values(FILES).flat()) fetch(DIR + name).catch(() => undefined);
  });
}
/** A visitor who has already pressed something on this page (the click that brought them here) needs no new input:
 * Chrome and Firefox let a page that has had a user activation start audio at any time. */
/** Whether this input gave the page user activation: the browser's own record where it has one (navigator.userActivation,
 * set before the event is dispatched); elsewhere, every listened input except Escape and a touchstart, which never do. */
function activated(event: Event) {
  const record = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  if (record) return record.hasBeenActive;
  return event.type !== "touchstart" && !(event.type === "keydown" && (event as KeyboardEvent).key === "Escape");
}
function alreadyActive() {
  return typeof navigator !== "undefined" && (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive === true;
}
function mount() {
  mounted = true; generation += 1; listen(); prepare();
  // A context already running from an earlier mount (a client navigation back to the shop) needs no new input.
  if (Howler.ctx?.state === "running") unlocked = true;
  if (alreadyActive()) { const mount = generation; idle(() => { if (mount === generation && mounted) start(); }); }
}
function unmount() {
  mounted = false; generation += 1; stopListening(); unlocked = false;
  timers.forEach((id) => window.clearTimeout(id)); timers.clear();
  if (howls) Object.values(howls).flat().forEach((howl) => howl.stop());
  if (rubVoice) { try { rubVoice.source.stop(); } catch { /* already stopped */ } rubVoice.source.disconnect(); rubVoice = null; }
}

/** While `active` (the working scene is on the page): arms the first-input unlock and hands the scene its sounds. */
export function useBookSounds(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const global = globalThis as unknown as { __SPSOUND?: typeof exports };
    mount();
    global.__SPSOUND = exports;
    return () => { if (global.__SPSOUND === exports) delete global.__SPSOUND; unmount(); };
  }, [active]);
}
