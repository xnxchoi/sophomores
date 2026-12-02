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
| 10174 | 194 KB | group of 20 ids: mostly HUDs and effects (first read as the book; the book is 2449) |
| 2449 | 108 KB | `Book`: one book on the shelf, with its spine-row seat, hero fit and zine fan (106 live-ref uses) |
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

- 1 Dec: stage 2 converted, not yet wired. Every factory BookStack reaches is in `_shared/scene/`: 42 of theirs in
  `modules/` (one file per factory; a scope-hoisted group stays one file, so its members keep sharing state), the libraries
  as adapters in `lib/` (three through the bundle's 55146 name table, 441 names, one constant three dropped after r185
  kept as its value; r3f, drei, three addons by letter, each named from its definition), and stand-ins in `stand-ins/`
  for what is refused or dropped: their merch, zines, catalogue accessors and home props (their content), their debug
  HUD and probe (off), stats.js, and styled-components (every styled part is a dev HUD except BookStack's canvas container,
  which is written in Tailwind when the canvas is wired). 3055 (their scroll sampler) and their KTX2 wrapper were cut by
  hand from factories they shared with drei's Html and three's KTX2Loader. The cover registry keeps their 8 shared maps
  as ours and none of their covers; their origin and share text are ours. The stage-1 seats, book-rects, gestures,
  gesture-idle and stubs files are replaced by their groups' files. Checked: all 74 files parse; every relative import
  resolves; no content of theirs is left (their dev-HUD labels remain, tooling text behind their debug flags). Not yet
  checked: typecheck and a Node load of the whole graph (memory pressure held the guard). Next: the host renders
  `modules/m76489` BookStack in place of the vendored one behind a switch, with the canvas on TickerFrameloop.

- 1 Dec: stage 2 wired behind `?scene=port`. `shop/ported-scene.tsx` builds the same `Vendored` object from
  `_shared/scene/` (our React, three and r3f), and `stripe-scene.tsx`'s loader returns it when the address has
  `?scene=port`; without it nothing changes. The vendor changes that still apply are carried into the ported code:
  no KTX2 conversion and path names (1, 2), our blank print and our model (4, 5), one shared decoded model (11, loader
  `loadBookModel` on 76246), the card fit (12, on the numeric spine-row progress in scope). The no-WebGL check (16909)
  and spine slots (11899) are converted for the shop's reads. BookStack's canvas container is Tailwind
  (`_shared/scene/canvas-container.tsx`). Not yet checked: typecheck, and the page with `?scene=port` (memory pressure
  held the guard). Not yet done: the canvas on TickerFrameloop (their own rAF still drives it), and the side-by-side
  comparison with the vendored scene.
- 1 Dec: `?scene=port` renders. Loading the whole graph in Node (jsdom) found two faults, both fixed: the styled stand-in
  must also answer `styled(Component)`, and import cycles (the book reads BookStack's exports while BookStack loads) need
  exports that exist before a module runs, as Turbopack registers them first. `scripts/stripe-press-port/lazy-exports.js`
  (run after convert-group.js) makes each module's exports a hoisted accessor, `m<id>$(name)`, read through `__ns`. Checked
  on a local build: typecheck clean (apart from the checkout page error on main); every export the shop reads resolves;
  headless Chromium draws the book on `/shop?scene=port` at 1280 and 390 with no page errors (390 matches the vendored
  frame; 1280 caught the book mid-turn where the vendored one was face-on: timing or settle, to compare side by side).
  Next: side-by-side comparison of scroll, open, look-inside and cart; the canvas on TickerFrameloop.
- 2 Dec: compared side by side (headless Chromium, 1280 and 390, scroll, details, open-book step): once settled the
  ported scene is identical to the vendored one (shelf, face-out book, pager, titles, details panel), with no page
  errors; frames caught mid-motion differ only in phase. BookStack's own requestAnimationFrame loop now runs on
  gsap.ticker after Lenis, so the book draws in the same tick as the scroll it reads (the mobile jitter); it still
  draws at both widths. Taken back off gsap.ticker the same day: main's Lenis runs on its own frame loop (the 1 Dec
  revert 4784dd26c, then the Blink/Analogue port 6a593b3ac), so the book loop stays on its own, as theirs. A Tempus page
  clock (owner agreed, 2 Dec) is proposed to the teaser/shell lane that owns site-scroll. Next: measure whether the
  book trails the scroll by a frame before any clock change.
- 2 Dec: on Tempus. main's page clock is Tempus (3bb8283c2: Lenis at order -10, every other loop folded in at 0), and
  BookStack's loop runs on it at order 1, so the book draws after the scroll has moved in that frame. The shop also reads
  the scroll on Lenis's own scroll event (6ceeac4f6): the window's scroll event for a Lenis move fires a frame late,
  which put the book one frame behind the page on every Lenis-driven scroll, on both scenes.
- 2 Dec: stage 4, the port is the shop's scene. stripe-scene.tsx's loader sets our catalogue and loads ported-scene.tsx;
  their runtime, chunks and the SPTURBOPACK/__SPTHREE globals are no longer loaded. Checked on a local build: /shop and the
  five edition pages draw on our code at 1280 and 390, no page errors, the book redirect walks 307/307/200. Left:
  delete public/vendor/stripe-press and scripts/stripe-press-vendor/patch.py (make-textures, render-fallback,
  chunks.json and VENDOR-CHANGES.md stay: ours, or read by the port's tools and notes).
- 2 Dec: readable modules, step 1. BookStack (76489) has real names: props, imports (React, fiber, THREE, the scene's
  own modules), its helpers, BookStack's state and handlers, and the modules it reads by role. Done by script
  (rename.js: props | imports | map), every pass checked with normalize.js, whose canonical print of the module (imports
  read through to the export they reach, locals renamed $1…) must not change. Types and the other modules' letters come
  with steps 2 (the book, 2449, and its model, materials and lights, 41585) and 3 (the scene group, 91519).
- 2 Dec: readable modules, step 2. The book (2449, `Book`) and its model, mesh and lights (41585: `BookMesh`,
  `HomeStackLights`) have real names, by the same script and check. Their 2449 names: the zine fan, spine-row maths, the
  row gate / assemble / exit state and the `?copydbg` logging helpers. Left as found: exports nothing imports
  (spineRowEndProgress, …Live, …At), duplicate helpers (two angle wraps, two quaternion resets) and a `* 0` no-op.
## Stage 2 map: what BookStack (76489) pulls in

BookStack reaches 144 module ids in 81 factories. Each factory was classed as theirs or a library by fingerprint (its long
strings, object keys and method names searched in the installed packages: a library matches nearly all of them) and by
import direction (a factory that imports their code is theirs; a library never imports app code). Bundled three.js is r185;
ours is 0.187. Factory 55146 is the bundle's own name table (minified export letter to real three name, 434 + 7 names), so
their `o.H5`-style calls map onto `three` exactly.

- Libraries, imported from packages, never converted: three core 32369 and renderer 78424 (via the 55146 table); three
  addons GLTFLoader 50453, KTX2Loader 99891, BufferGeometryUtils/DRACO 63142; r3f 82936 with its re-export shims 92381,
  31810, 77964, 75907; drei `useGLTF` 6597 and `Html` 65675; react-use-measure 66817; howler 43469; stats.js 86011;
  styled-components 60814 (their UI styling; ours is Tailwind); buffer polyfill 21168; CommonJS shims for react, react-dom,
  jsx-runtime and process (91398, 91788, 68489, 52659, 91604, 81912, 30943, 50461).
- Their data, refused (stand-ins): cover asset registry 48585, catalogue 62202 and its accessors 78480, home 3D assets 82297.
- Their debug HUDs, dropped: 65249, 97564.
- Theirs, to convert (about 40): BookStack 76489; the group 10174 (20 ids, mostly HUDs and effects); the book 2449; the scene group 91519 (22 ids; 11743 and
  15124 already split out); shaders 41585, 69444, 23736, 95516; leaves and page geometry 11566, 63320, 67291, 76471, 73726;
  and the small helpers (64691, 28810, 55946, 19592, 1364, 62178, 60444, 72646, 94086, 97967, 88739, 72889, 43612, 32770,
  63862, 64284, 92209, 39123, 79211, 17667, 36205, 68529, 98203, 82747, 70841, 84856).

## How to port a module (tooling)

Their original chunks are in the coordinator checkout (`scripts/stripe-press-vendor/patch.py` SRC). In a scratch folder:
`npm i webcrack --ignore-scripts` (its native sandbox is not needed), then `scripts/stripe-press-port/unminify-chunks.js` writes
readable copies of all chunks, and `scripts/stripe-press-port/convert-module.js <unminified chunk> <module id> <out.ts>
'<id->path import map>' '<note>'` turns one module factory into an ES module (imports `e.i(id)` become imports, `e.s([...])`
becomes exports). For a scope-hoisted group (several ids, one factory) use `scripts/stripe-press-port/convert-group.js`
(`BABEL_DIR=<scratch>/node_modules node convert-group.js <chunk> <id> <out.ts> <map.json> '<note>'`): it keeps Turbopack's
export objects (`m<id>`) and evaluation order, and refuses an id missing from the map. Their book data and copy are not taken: the catalogue is ours.
