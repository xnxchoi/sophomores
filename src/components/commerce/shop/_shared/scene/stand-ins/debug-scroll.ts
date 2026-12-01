// @ts-nocheck -- stand-in: their scroll-debug HUD (97564), off; the same letters, each the HUD's own off behaviour (wrappers return
// the wrapped function, samplers return no-ops).
// Plan and status: docs/stripe-port/PLAN.md.
const noop = () => {};
export const D = false;
export const H = noop, j = noop, l = noop, T = noop, f = noop, o = noop;
export const E = () => null, X = () => undefined;
export const k = () => 0, Y = () => 0;
export const F = () => true;
export const e = () => noop, L = () => noop;
export const N = (_name, fn) => fn, G = N, I = N;
export const $ = { current: { page: "home", slug: null, activeIndex: 0 } };
export const A = { probes: new Map(), disabled: new Set(), counts: new Map(), costs: new Map(), gl: new Map(), events: [] };
