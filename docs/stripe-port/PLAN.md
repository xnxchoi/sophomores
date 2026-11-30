# Stripe Press scene port: plan and status

Kept in the repo on purpose: the 28 Nov decompile and notes lived in a git-ignored `.tmp/` and unmerged branches, so a day
of mapping never reached the shop (owner, 1 Dec). Update the status log in the commit that moves the work.

## What this is

The shop's book scene is stripe.press's own compiled code, run as shipped: `public/vendor/stripe-press` (21 chunks, 2.0 MB),
patched by `scripts/stripe-press-vendor/patch.py` (changes in `VENDOR-CHANGES.md`) and loaded by
`src/components/commerce/shop/stripe-scene.tsx` into its own runtime, with its own React and 3D library, beside ours.

The owner's 25 Nov instruction "copy over the 3D parts verbatim" meant: port their 3D code into our source. It was read as
"ship their compiled files". The port is that instruction carried out: the same behaviour, as TypeScript we own, on our React,
three, drei and R3F, drawn on the page clock (gsap.ticker, `src/components/gl/ticker-frameloop.tsx`).

## Where the source is

- Decompile (readable reference, not original source): `/Users/seanschoi/orca/workspaces/sphmrs/_reference/stripe-press-src`
  (88 MB; `recovered/factory-<module id>.ts(x)`, `FEATURE_INDEX*.md`, `GAPS-*.md`, `VERIFICATION.md`). Module ids match the
  vendored chunks. Names are inferred and the code is dense; it is a map, not a copy-paste.
- Teardown notes (local only): `ui-commerce/.tmp/stripe-notes` (`modmap.json`, slice notes).

## What the host takes from the vendored runtime today

`stripe-scene.tsx` and `shop-home.tsx` read these modules through `vendored.module(id)`: the live-ref hub (50016), scroll helpers
(73900), catalogue helpers (67168), gesture router (11743), spine-row seat helpers (2449), book rects and the scrolling flag
(50883), the flat row (44870), and `BookStack` (76489) to render.

## Size of the core (recovered modules)

| id | size | what |
|---|---|---|
| 36604 | 510 KB | shaders and geometry data (375 GLSL hits) |
| 67168 | 416 KB | catalogue and book data |
| 91519 | 227 KB | scene part with live refs and shaders |
| 10174 | 194 KB | the book component |
| 2449 | 108 KB | spine-row seat helpers (106 live-ref uses) |
| 76509 | 82 KB | canvas-side scene part |
| 41585 | 80 KB | scene part with shaders |
| 76489 | 70 KB | BookStack: owns the canvas (`frameloop: "never"`) and its render driver (`books.advance`) |
| 50016 | 50 KB | the hub: live refs, spine-row stepping and drag |

## Constraint that sets the order

The scene's modules read each other's live refs inside one runtime, so the replacement swaps at the scene boundary, not one
module at a time. Our scene is built beside the vendored one (a switch on the shop page) until it matches, then the vendored
one is deleted.

## Stages

1. State: the hub (50016), scroll helpers (73900), seat helpers (2449) and catalogue helpers (67168) as plain TypeScript in
   `src/components/commerce/shop/_shared/scene/`. The host reads them from there.
2. Canvas and render loop (76489, 76509): our Canvas with `frameloop="never"` and `TickerFrameloop`, so the book draws in the same
   tick as Lenis and the scroll read.
3. The book and its shaders (10174, 36604, 91519, 41585), with the features already built around the scene (menu, keys,
   highlighters, magnifier, grain, invert) re-pointed at the new state.
4. Delete `public/vendor/stripe-press`, `scripts/stripe-press-vendor`, and the loader in `stripe-scene.tsx`.

## Status log

- 1 Dec: plan written; vendor change 14 (render clock via the ticker) tried and reverted (saved outside the repo); the five
  `stripe-port-*-20261129` branches are not in main (see `git branch --no-merged main`).
- 1 Dec: stage 1, hub done. `_shared/scene/hub.ts` is module 50016 whole (451 exports, 3,141 lines), loaded and read back in Node;
  `scene-math.ts` (87736), `scene-flags.ts` (54990) and our `catalogue.ts` (their index maths over our books, none of their
  data) and `sound-bridge.ts` (forwards to our sounds) are its four dependencies. Our change 9 (spine-row order) is in hub.ts.
  `hub.ts` and the two small modules are mechanical (webcrack-unminified, `@ts-nocheck`); typing and renaming come as each
  part is rewritten. Nothing reads them yet. Remaining in stage 1: scroll helpers (73900), seat helpers (2449), gesture
  router, book rects (50883), flat row (44870).
- 1 Dec: stage 1 continued. Converted `scroll.ts` (73900), `seats.ts` (2449), `gestures.ts` (11743), `book-rects.ts` (50883), `flat-row.ts` (44870) and dependencies `responsive-sizing.ts` (94787), `velocity-tracker.ts` (44535), `gesture-idle.ts` (15124), `artifacts-tuning.ts` (45312), `stubs.ts` (stubs for unresolved stage 2/3 BookStack 76489, shaders 41585, and refused catalogue module 59915). All modules verified in Node smoke test and guarded typecheck. `stubs.ts` is not a port: it holds placeholder values (zeros, empty functions) for the stage 2/3 modules (BookStack 76489, shaders 41585, and others) and for catalogue data we refused to take (59915). Each stand-in is replaced when its module is ported. Nothing reads these files yet, so the stand-ins cannot reach the page; they must be gone before the host switches to `_shared/scene/`.

## How to port a module (tooling)

Their original chunks are in the coordinator checkout (`scripts/stripe-press-vendor/patch.py` SRC). In a scratch folder:
`npm i webcrack --ignore-scripts` (its native sandbox is not needed), then `scripts/stripe-press-port/unminify-chunks.js` writes
readable copies of all chunks, and `scripts/stripe-press-port/convert-module.js <unminified chunk> <module id> <out.ts>
'<id->path import map>' '<note>'` turns one module factory into an ES module (imports `e.i(id)` become imports, `e.s([...])`
becomes exports). Their book data and copy are not taken: the catalogue is ours.
