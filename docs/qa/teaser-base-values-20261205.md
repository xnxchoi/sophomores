# Teaser base values: blink.capital and analogueagency.com, as ported (5 Dec)

Owner, 5 Dec: "First, for the blank part, just port it over as it is, exactly as it is from blank. Analog, do the same.
Now, when you put them together, things will have to be altered. But at least now we know what the base values were."
("blank" is Blink, dictated.) This file records those base values, what is now ported, what is kept because the owner
chose it, and the joins still to work out. Visual identity (fonts, colours, the wordmark) is ours throughout; this is
about how things move.

## Blink (blink.capital): SectionHero, SectionHow, SectionStrategy
Sources: Blink's shipped bundle (tToSm3dq.js, lock DuULU8RX.js) and its live CSS (_nuxt/index.cTofM0tm.css), read 5 Dec.
Live side-by-side (1532x988, scripted wheels): docs in the orbit commit d19cb2635.

| Part | Blink base | Ours now | Kept / join |
|---|---|---|---|
| Lenis | duration 1.2, expo | same | - |
| Step hook X | one step per tick; lock(3000, grace 200) on reaching the last step; snap off-section | same (d19cb2635) | - |
| Lock | Lenis stop + overflow clip; after grace a wheel unlocks and carries its delta; a touch unlocks | same | ours also skips a lock outside a wheel/touch gesture |
| Hero steps / locks | 3 steps over 200vh; lock(2500,1500) on a one-step advance, lock(1000,500) on the last | same (one-step only since 6d2e783e9) | - |
| Hero notices | bounce 0 -> 1.1 -> 1, 0.4 s ease-in-out; second on step 1; both fade 0.35 s at the last step; sender bounce-in-text 0.3 s after 0.1 s; words text-animation-alt 0.2 s, word n at n x 0.05 s | same | kept: site-notice glass look (owner 2 Dec). join: first notice arrives with the hero (Blink: 5 s after load at the top of its page) |
| Hero title | shown 350 ms after the last step, hidden at once; words text-animation (blur 12px, 20px), all start together, word n over (n-1) x 0.2 s, ease-in-out | same (BlurText, also the closing heading) | - |
| Orbit (How) | 1300 ms step clock; ring 1.2 s cubic-bezier(.33,1,.68,1); stage line slide-fade out 0.6 s after 0.2 s (-60px), in 1.2 s (+40px), cubic-bezier(.5,0,0,1), out-in | same | kept: 3 stages at 120 deg as a loop (30 Nov storyline; Blink 90 deg), no return step (owner 2 Dec) |
| Texts (Strategy) | 300vh, 1200 ms clock; cards up to the step, bounce-alt 0.8 s in/out; place transform 0.8 s cubic-bezier(.5,0,0,1) on the position table (desktop staircase, phone centre climb <768px); away text 50 %, far-away 20 %, 0.35 s; first card never active; typing line 0.8 s, dots 0.8 s 0.2 s apart | same | kept: dark card + orange active dot (owner 2 Dec). join: our 4th text adds one stair (desktop -155%/-555%, phone -420%); section 500vh (owner 5 Dec, "Longer section"; 400vh measured 13 ms short) |

Blink desktop positions (translate % of the card, scale): text 1 at its step (-50,-50); one back (-75,-105) .85; two
back (-115,-330) .7225. Text 2 (-20,-20); one back (-70,-265) .85. Text 3 (-20,-50). Phone: x -50 throughout; y -50,
then -100 (text 1) / -220 (others), then -260.

## Analogue (analogueagency.com): the entry section

Sources. Local: `~/Projects/sphmrs/references/Analogue_Files/` (committed 17 Nov, 9ae2d35b4). It is checked against today's live
bundles from `https://framerusercontent.com/sites/1DmwE0ToC5YBDb3UHvwmDC/`: page `eTgp2l2I6nt3JYC9cihgWs3Ff2gtVo_fxRfN_snRp3g.CmdGnRvO.mjs`,
`shared.b5B6HHZg.mjs`, runtime `framer.DzInVl4a.mjs`, `motion.CcvR0RLT.mjs`, and module `SmoothScroll_Prod.js`.
Every load-bearing number below is found in the live page bundle too (speed .4, scrollBoost 3, x ±320/±310, scale .8/.01/.5,
thresholds .5/1, spring 500/60, `delay:.05,duration:.5`, `data-warp-version` 10). **The local copy is current.**
Labels: **V** = verified in source (snippet or line given); **D** = derived from the source geometry (formula given);
**I** = inferred; **NF** = not found. Base viewport = the test window, 1532×988 = Framer "Large" variant (≥1500px).

### 0. Headline finding
In Analogue, scroll position scrubs only (a) the side words and (b) the card shrink with its four corners.
- The warp intro runs on a 2 s clock from the first drawn frame.
- The streaks are ambient time with a decaying scroll-speed impulse.
- The headline words play once, on a clock, triggered by inView.
The shader's ray `travel` (WarpV2_1.js:80) has no scroll term.

So the warp's scroll-scrubbing is **not** Analogue's: the reversed run, the scroll-driven opening, `uTravel*4` and the
ring/point channels. Analogue's warp runs on clocks plus a scroll-speed impulse.

What did come from Analogue:
- the Lenis options
- the shader's visual loop (the 25 Oct study reused Warp_v2_1.js), including the quintic ray reveal formula, hover τ 0.26/0.32 and the heartbeat shape
- the spring 500/60/1
- scale 0.5
- the word appear: 0.5 s, [0.44,0,0,1], from opacity 0.001 and scale 0.9

Two records say the scrubbed warp itself is Analogue's; this report does not edit them:
- 0848d42e0: "the warp switches to Analogue's"
- The "Open (2026-12-05)" conflict line added in 3afac4d96 and removed in 4d18813be: "scrubbed by the scroll, as ported from analogueagency.com"

### 1. Analogue's scroll library (V)
| Item | Value | Locator |
|---|---|---|
| Component | Framer "Smooth Scroll", `intensity: 8` | framer-analogue-main.js:551-557 |
| Construction | `new Lenis({duration:(intensity\|\|10)/10})` → `{duration: 0.8}`, nothing else passed | SmoothScroll_Prod.js |
| Version | Lenis **1.1.2** | shared.b5B6HHZg.mjs: ``S.lenisVersion=`1.1.2` `` |
| Defaults in force | `easing: e=>Math.min(1,1.001-2**(-10*e))`; `lerp: !duration&&.1` (so lerp is **off**); `smoothWheel: true`; `syncTouch: false` (native touch); `touchMultiplier: 1`; `wheelMultiplier: 1`; `touchInertiaMultiplier: 35`; `infinite: false`; `orientation`/`gestureOrientation`: vertical; `autoResize: true` | shared.b5B6HHZg.mjs: `yt=class{constructor({wrapper:e=S,...smoothWheel:i=!0,syncTouch:a=!1` |
| Loop | Its own `requestAnimationFrame` → `lenis.raf(time)` | SmoothScroll_Prod.js |
| Extras | On mount, `scrollTo(0,{immediate:true})`. `stop()` while `[data-frameruni-stop-scroll]` exists or `html` has overflow hidden. `data-lenis-prevent` on every `overflow:auto` element. Hash links go through `lenis.scrollTo(href,{offset:-scrollMarginTop})`. | SmoothScroll_Prod.js |
| Scope | The whole page, always | — |

### 2. Analogue's entry section, element by element (Large variant)
**Layout (V, CSS at framer-analogue-main.js:3582-3605; live CSS matches):**
- "Scroll section" `.framer-1owes3n`: absolute, top 0, 100vh. This is ref1.
- "Main" `.framer-jx0221` (ref2) is in flow at top 0. It holds:
  - Title `.framer-5vt3ms`: sticky, top 0, 100vh, z2. Contains the side words.
  - "space" `.framer-1fvufyr`: 100vh.
  - "zoom trigger" `.framer-vvseui` (ref4): 100vh.
  - **Main = 300vh; pinned travel = 200vh.**
- "Animation Container" `.framer-1flkuve`: absolute over Main, inset 0. It holds:
  - "Sticky" `.framer-kix29z`: sticky, 100vh. Contains the warp card.
  - The headline box `.framer-1imfk8c` (ref5): 500px tall at doc y = 100vh. The text is 600px wide at ≥1500 and 40% wide at 1200–1499.

**How a scroll transform is driven (V, framer.mjs):**
- `onScrollTarget` transforms: `Hu(...)` → `Bu(r,a*t.containerLength)` → `Mu`. The value is interpolated linearly from the
  scroll position, set on every scroll frame.
- Formula (D): `start = docTop(ref) − 1 − threshold·vh`, `end = start + ref.clientHeight`, both clamped to ≥0.
  Between them the value goes from target[0] to target[1].
- Optional `__framer__spring` → `zu()` makes every set follow on a spring (V). Its options include stiffness/damping/mass,
  so Motion's resolver uses physics and ignores `duration:0.3` (V, motion.CcvR0RLT.mjs `isTimeDefined:(t??n??r)===void 0&&...`).
  Spring = stiffness 500, damping 60, mass 1 → damping ratio 1.34, overdamped (D).
- Text effects: trigger `onScrollTarget` = `inView(ref,{amount})` (V, `Te(t,e,{amount:d??0,root:document`), played once.
  Per-token `transition.delay` is a **stagger** (V, `delay:he(r?.delay??0,{startDelay:i})`).

| Element | Driver | Exact values | Locator |
|---|---|---|---|
| Side words, outer wrappers "Text Move Left/Right" (`1uzyaru`/`8016s`) | **scroll-scrubbed, no spring** | target[0] x 0, scale 1 → ref1 target x **−320 / +320**, scale **0.5**, threshold **0.5**. Range (D): scrollY **0 → 493px** (≈0.5vh), linear | main.js:612-645, 775-811 |
| Side words, inner RichText | **scroll-scrubbed + spring** | x 0 → ref4 x **−310 / +310**, threshold **1**, spring 500/60/1. Range (D): scrollY **987 → 1975** (1vh→2vh). Visual shift ≈155px, because it sits inside the 0.5-scaled wrapper (D) | main.js:676-711, 837-879 |
| Side words, appearance | **clock, on mount** | per **character**, from opacity 0.001 + scale 0.9; each 1 s, ease [0.44,0,0,1], stagger 0.05 s. Left `startDelay 0`, right `startDelay 1` s. Spaces are not tokens (framer.mjs `function mv(`), so left has 17 chars and lands by ≈1.8 s, right has 15 and lands by ≈2.7 s (D) | main.js:111-145 (`textEffect`, `textEffect1`) |
| Card shrink "Main Wrap - Desktop" (`kho94g`, black, 100vh) | **scroll-scrubbed + spring** | scale 1 → **0.8** at ref4, threshold 1, spring 500/60/1, scrollY 987 → 1975 (D). Parent wrapper `overflow:hidden` | main.js:919-965 |
| Card corners (4 vectors RCTL/RCTR/RCBL/RCBR, 19px wide, colour token #ededed, origin at each corner) | **scroll-scrubbed + spring** | scale **0.01 → 1** at ref4, same range and spring. They make the rounded inset corners | main.js:1058-1261, CSS 3595-3598 |
| Warp card opacity | **clock on mount** + **scroll** | Appear: opacity 0.001 → **0.9** over **2 s** linear, delay 0. Scroll: 0.8 → 1 at ref2 (Main), threshold 1, scrollY 0 → 1975 (D). How the two combine: **not verified** | main.js:971-1008; `transition2`, `animation1`, `animation2` at 146-172 |
| Warp intro (rays, centre, background) | **clock, 2 s from first visible draw** | `introProgress = min(1,(now−introStarted)/2e3)`. Ray k reveal: quintic ease over [0.42·rank/(N−1), +0.58]. Centre over [0.12, 1]; background over [0, 0.6] | WarpV2_1.js:462-469, 97-100, 105, 112 |
| Warp streaks | **ambient time + scroll-speed impulse** | `elapsed += min(dt,0.1)·speed·(1+scrollAmount·scrollBoost)`, with **speed 0.4** and **scrollBoost 3**, start 2.4. Impulse: energy decays exp(−Δt/**550 ms**); each event adds min(\|Δ\|/**180**, 0.8), capped at **1.6** (max ×5.8). Wheel and scroll both count; scroll is ignored within 120 ms of a wheel. Ray phase `log(r)·1.8 − time·(1.5+h·1.3)` has **no scroll term** | WarpV2_1.js:354-381, 470-476, 80; page props main.js:1022-1051 |
| Warp hover beam | pointer, timed | hoverDelay **0.5 s**, hoverStrength **0.2**, attack τ 0.26 s, release τ 0.32 s, pointer follow τ = max(0.1, delay) = **0.5 s**, heartbeat **0.04** at 64 bpm, oppositeGlow **0.09**, focusWidth mix(1.65, **0.075**) | WarpV2_1.js:477-526, 55; props main.js:1032-1041 |
| Warp click/touch lens | press, timed | warpStrength **0.75**, held + 400 ms; energy τ 0.16 (rising) / 0.28; warp τ 0.18 / 0.36; position follow τ 0.22 | WarpV2_1.js:496-516 |
| Warp look (page instance) | — | density 0.8, glow 0.6, intensity 1.1, centerBrightness 1.2, centerColor rgb(110,115,120), color rgb(0,68,255), bg rgb(1,6,23), centre 50/51 %. Quality 2 at ≥1500 (else 1.5); DPR ≤ √(2.6e6/area) | main.js:1020-1051; WarpV2_1.js:528-532 |
| Headline "Whether it's a product…" | **clock, triggered at a scroll threshold**. The box itself scrolls up in normal flow over the pinned card | per **word**, from opacity 0.001 + scale 0.9; each **0.5 s**, ease [0.44,0,0,1], stagger **0.05 s**, once. Fires at inView **amount 0.5** of the 500px box, i.e. ≈ scrollY **250px** (D). 24 words → done ≈1.65 s after the trigger (D) | main.js:1616-1684, `getTextEffect` at 193-205 |
| Pinning / section length | sticky | Main 300vh. Title and warp card pinned for 200vh (scrollY 0 → 1976). Then the card scrolls away | CSS above |
| Snap / JumpTo | **NF** as a scroll mechanic | "Jump to" (main.js:1802+) is a list of link cards (JumpTo.js: variants, 0.2 s hover transitions). No snap or lock exists anywhere | — |
| Cursor | not entry motion | custom cursor variants via `useCustomCursors` (main.js:513); Cursor.js transition 0.3 s [0.44,0,0,0.99] | — |
| TextWave | **not in the entry** | used only in "Success cases" (main.js:2526) and a later "Intro" (3519) | — |
| Next block after Main | clock, onInView | "Analogue is a brand…" per **line**: opacity 0.001, y 10, spring bounce 0 0.4 s, stagger 0.075, threshold 0.5 | main.js:1701-1790, `textEffect2` 207-217 |

Other breakpoints (V):
- Desktop 1200–1499: same as Large, except Warp quality 1.5 and headline width 40%.
- Tablet: outer side-word move ±190.
- Phone: a looping video replaces the Warp, and the wrap scales to 0.9.
- The second Warp (main.js:1577, inside the phone wrap but hidden on phone) never renders.

### 3. Our counterparts (repo ui-shell, read only)
| Piece | Driver | Values | file:line |
|---|---|---|---|
| Scroll library | Lenis **1.3.28** installed (comments cite Blink's 1.3.16), raf from Tempus | Effective lerp: 1.3.28 defaults `lerp = .1`, but `advance()` takes the duration+easing branch first, and wheel scrolls pass both, so wheel motion is duration-based, as in Analogue (node_modules/lenis/dist/lenis.mjs:77, 431, 635-638). Site: duration 1.2, expo, smoothWheel, syncTouch, touch ×2. **Only while 0<runway<1** the options are rewritten to `warpScroll` = duration 0.8, expo, syncTouch false (deferred until the touch ends), wheel ×1. touchMultiplier stays 2 (unused with syncTouch off). Anchors and allowNestedScroll stay on | motion-tokens.ts:24-49; site-scroll.tsx:176-182; Warp/index.tsx:580-600, 637-640 |
| Runway / pin | sticky 100svh in one runway | 200 (reversed) + 120 (reveal) + 300 (forward) = 620svh travel, 720svh tall, starting −100svh. `sectionLengths.preWarpRunwayVh: 400` is **unused in src** | motion-tokens.ts:100, 111-114; step-motion.ts:33-49; index.tsx:1012-1021 |
| Headline halves (↔ side words) | **scroll-scrubbed + spring** | Spread = 15·(1−scale)·2 + 7·split **vw** (=22vw ≈337px at 1532). Split 0→1 and scale 1→**0.5** over overall **1%→12%** (= forward 4.3→51.4svh), cubic(0.3,0.1,0.5,1). Both on spring 500/60/1 | sequence-editor.ts:157-158; sequence.ts:287-298; index.tsx:156, 487-499 |
| Headline appearance | **scroll-scrubbed** opacity wipe | per char, opacity only (no scale). Window start = (i/n)·0.65, length 0.35, inside reveal-window fraction [0.1, 0.75] | index.tsx:191-215, 453-461; motion-tokens.ts:147 |
| Headline fade | scroll-scrubbed | 1→0 over overall 10.5%→14% | sequence-editor.ts:159; index.tsx:476-485 |
| Passage (↔ "Whether it's…") | trigger at a progress threshold + clock; lift **scroll-scrubbed + spring** | Words: 0.5 s, [0.44,0,0,1], stagger **0.035**. Line 1 at 3.5%, line 2 at 5%. They **reset when scrolling back** above 3%. Fixed layer lifted 100svh→… over travel 3%→28%, springed 500/60/1. Opacity fade-in 3→5%, fade-out 60→61% | index.tsx:159-163, 501-569, 935-954; sequence-editor.ts:160-164 |
| Warp streaks | ambient time **+ scroll position** | `elapsed += min(dt,0.05)·motionSpeed`, **motionSpeed 1**, no scroll boost. Shader phase `… − uTime·(1.5+h·1.3) − uTravel·4.0`, where uTravel comes from scroll | warp-field.tsx:186; tuning.ts:35; warp-shaders.ts:83 |
| Warp opening reveal | **scroll-scrubbed** | Analogue's ray-reveal formula on `uOpening`, driven by reveal-window fraction [0.12, 0.9] | warp-shaders.ts:99-100; index.tsx:345-353; motion-tokens.ts:148 |
| Warp scene opacity | instant | `ready` jumps 0→1 on the 2nd rendered frame (no 2 s fade) | index.tsx:433-435, 678-683 |
| Hover beam | pointer | delay **0.06 s**, strength **.24**, τ 0.26/0.32, pointer damp λ 5 (τ≈0.2 s), heartbeat **0.025**, opposite **0.05** fixed, focusWidth floor **.13** | warp-field.tsx:23-26, 240-258; warp-shaders.ts:57, 91 |
| Look | — | rayDensity .85, rayIntensity 1.35, colour `bleu800` | tuning.ts:31-35; warp-field.tsx:174 |
| Card shrink + corners | **none** | — | NF |

### 4. Differences, with who asked
Attribution key:
- **OV** = owner verbatim in a commit message.
- **OA** = owner-accepted, with no quote.
- **OC** = owner quote only in a code comment.
- **AG** = agent choice, no owner record.
- **SB** = Option 2 storyboard. The owner chose it 30 Nov; 0848d42e0 quotes the owner, 1 Dec: "Why haven't we done [the storyboard doc]?". The storyboard doc is not in the repo, so its wording is not verified.

| # | Item | Analogue base | Ours | Who |
|---|---|---|---|---|
| 1 | Lenis version and scope | 1.1.2, page-wide | 1.3.28, warp options only while 0<runway<1 | OV 6a593b3ac (1 Dec): "Port the mechanics, but we don't need to keep our section lengths. Yeah, port it exactly." Scope switch: SB/AG 0848d42e0 |
| 2 | Lenis options | duration 0.8, expo, lerp off, syncTouch off, touch ×1 | duration 0.8, expo, syncTouch off, wheel ×1; lerp .1 present but unused for wheel (duration branch wins); touch ×2 left, unused | OV 6a593b3ac. The 0.45 wheel gain was dropped in 98067ac48 |
| 3 | Section length | Main 300vh, 200vh pinned | runway 720svh (620 travel); forward part 300 + 100 | OV 6a593b3ac allows our lengths. The token comment "Analogue: 400vh runway" (motion-tokens.ts:91, 0848d42e0) **has no basis in Analogue's source** |
| 4 | Side-word split, stage 1 | x ±320px, scale 0.5, scrollY 0→0.5vh, linear, **no spring** | ±22vw with scale 0.5, over ≈47svh, cubic(0.3,0.1,0.5,1), **springed** | Timing: OC f5689465fe "check analogue's timing for the two". Half size: OA f1821db3e8 ("owner-accepted option A"); comment says "owner 16 Nov: Analogue's headline settles before the passage reaches it". Spring on stage 1 and the vw unit: AG |
| 5 | Side-word stage 2 | +310 inner (≈155px visual) with the card, springed, at 1–2vh | **none** | AG (not ported) |
| 6 | Side-word appearance | timed per char, 1 s, 0.05 stagger, opacity+scale 0.9, right half +1 s | scroll-scrubbed opacity wipe, no scale | SB/AG 0848d42e0 ("opening lights play from scroll as the reveal"; the text wipe is in the same commit) |
| 7 | Side words fade | no fade; they stay pinned, then scroll off | fade 10.5→14% | OC f5689465fe "begin fading out" |
| 8 | Card shrink 1→0.8 + corners 0.01→1 | scrubbed + spring, 1–2vh | **none** | AG (not ported) |
| 9 | Headline words: trigger | inView amount 0.5 (≈250px into the scroll) | progress 3.5% / 5%, per line | OA f1821db3e8 |
| 10 | Headline words: stagger | 0.05 s | 0.035 s | OA f1821db3e8 (value AG) |
| 11 | Headline words: repeat | once | reset and replay on scroll-back | AG |
| 12 | Headline block motion | normal page flow (Lenis only) | fixed layer, scrubbed lift with spring, opacity fades | OC f5689465fe "faster too". Spring: agent, in the 2 Dec motion audit, done under the owner's "fix everything" (index.tsx:506-508) |
| 13 | Warp intro | 2 s clock from first draw | scrubbed by scroll (reveal window) | SB/AG 0848d42e0 |
| 14 | Warp card fade | 0.001→0.9 over 2 s, plus scroll 0.8→1 | instant `ready` | AG |
| 15 | Streak speed | speed 0.4 | motionSpeed 1 (the component's default, not the page's 0.4) | AG d02e00470 (25 Oct) |
| 16 | Scroll impulse | ×(1 + energy·3), 550 ms decay, /180, cap 1.6 | none | AG |
| 17 | Scroll in ray phase | none | `−uTravel·4.0` | AG 6a9a0cb8a (25 Oct) |
| 18 | Frame dt cap | 0.1 | 0.05 | AG |
| 19 | Hover delay / strength | 0.5 s / 0.2 | 0.06 s / .24 | AG d02e00470 |
| 20 | Pointer follow | τ 0.5 s | damp λ 5 (τ≈0.2 s) | AG |
| 21 | Heartbeat / opposite glow | 0.04 / 0.09 | 0.025 / 0.05 | AG |
| 22 | focusWidth floor | 0.075 | .13 | AG |
| 23 | Density / brightness | 0.8 / 1.1 | .85 / 1.35 | AG d02e00470 |
| 24 | Click/touch lens | warpStrength 0.75 | none | AG |
| 25 | Colours / centre | rgb(0,68,255) on rgb(1,6,23), centre 50/51 | palette `bleu800` | Owner-rules 171 (1 Dec). Its owner-verbatim part is only "just take from the source code of the websites"; "keeping our storyboard and visuals" is the ledger's wording, not a quote |

Rows 15-25 are visual parameters. The 1 Dec ledger entry kept our visuals (ledger wording). The 5 Dec rule (owner-rules, commit 4d18813be; owner: "Analog, do the same. … But at least now we know what the base
values were.") asks for the base values recorded above.

### 5. Ours with no Analogue counterpart
These are our own storyboard (SB) or agent (AG) parts:
- **Reversed run into a point** (SB): field 0.74 → 0 over 200svh on ease [0.45,0,0.15,1]. Ray reach 1.85 → 0.015, feather 0.45, point gain 3.4, dim 0.55 (motion-tokens.ts:111-148; index.tsx:317-410).
- **Reveal window** (SB): 120svh holding the point, scrolled lights, scrolled text wipe (index.tsx:345-461).
- **Forward warp ring trajectory and settlement into the aurora/corona** (AG, 25 Oct study, pre-dates the Analogue scroll port):
  ringScale/travel/point channels and the 0.7 handoff (sequence.ts:28-146, 203-208, 338-345).
- **Orb → warp hand-over** (SB): orbToWarpVh 200, field 0.74 + 0.02 span (index.tsx:317-322, 437-440).
- **Reverse line** and **Part 1-2 subdued aurora** (SB): index.tsx:412-450.
- **Dev sequence editor, tour (TOR 9.8 s), and seek** (AG): sequence.ts:185-200; index.tsx:714-834.
- **Header hold over the runway** (`data-header-hold`) and the chapter-nav hide while in the warp (AG): index.tsx:1015, 1088-1096.

### 6. Not verified / not found
- How Framer combines the warp card's appear opacity and its scroll opacity (withFX combiner): not verified.
- Pixel ranges are D for 1532×988 only. Recompute with the formula in §2 for other viewports (they scale with vh;
  the headline box is a fixed 500px).
- No snap, lock or scroll hijack exists anywhere on Analogue's entry (NF). JumpTo is navigation cards only.
- Storyboard doc wording for "opening lights play from scroll": not in the repo (NF); the claim is quoted from commit 0848d42e0 only.

## Port status (5 Dec)
Ported to Analogue's base (agent choices undone; rows refer to the difference table above):
- 15-18: streak speed 0.4, scroll impulse (x(1 + energy x 3), 550 ms decay, /180, cap 1.6, wheel/scroll de-dup 120 ms), no scroll term in the ray phase (uTravel removed), frame dt cap 0.1.
- 19-23: hover delay 0.5 s and strength 0.2, pointer follow on 0.5 s, heartbeat 0.04, opposite glow 0.09, focus floor 0.075, density 0.8, intensity 1.1.
- 4 (agent part): side words move -/+320 px (tablet and phone 190) with scale 0.5, linear, no spring.
- 10-11: headline words 0.05 s apart, played once.
- 12 (agent part): the headline block's lift follows the scroll without a spring.
- 3: the "Analogue: 400vh runway" note is corrected; the unused preWarpRunwayVh token is gone.
- The ring keeps its own speed (1): it is ours, not Analogue's.

Kept (owner decisions or our storyboard): 1-2 Lenis scope (Analogue's options only inside the warp; Blink's elsewhere),
3 our runway lengths (owner 1 Dec), 4/9 timing windows and half size (owner-accepted), 7 the side-word fade (owner
"begin fading out"), 6/13 scroll-driven opening and text wipe (storyboard), 25 colours, and every part in "Ours with no
Analogue counterpart".

Joins still open (need a decision where the two references meet):
- 5 and 8: Analogue's stage 2 (side words +/-310 on a spring) and the card shrinking to 0.8 with grown corners. Our warp
  carries on into the corona instead of shrinking into a card.
- 14: Analogue's 2 s card fade-in on load (to 0.9, combined with a scroll fade whose combination is not verified).
- 24: Analogue's click/touch lens (warpStrength 0.75) is not built.
- Lenis: Blink's 1.2 s and Analogue's 0.8 s switch at the runway edge.
