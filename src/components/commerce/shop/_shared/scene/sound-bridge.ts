// The scene's eight sound calls (stripe.press module 63913), each forwarding to the shop's own sounds, which the page sets as
// globalThis.__SPSOUND (use-book-sounds.tsx); nothing happens while it is unset, as before their first unlock. Their audio engine
// is not ported: the sounds are ours (Kenney, CC0). Export names are theirs. Plan and status: docs/stripe-port/PLAN.md.
type SoundCall = (...args: unknown[]) => unknown;
const sounds = () => (globalThis as unknown as { __SPSOUND?: Record<string, SoundCall | undefined> }).__SPSOUND;
const forward = (name: string): SoundCall => (...args) => sounds()?.[name]?.(...args);

export const t = forward("t");
export const B = forward("B");
export const J = forward("J");
export const D = forward("D");
export const X = forward("X");
export const G = forward("G");
export const r = forward("r");
export const z = forward("z");
