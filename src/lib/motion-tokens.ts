import type { LenisOptions } from "lenis";

export const motionTokens = {
  duration: { instant: 0.08, fast: 0.18, normal: 0.35, slow: 0.6, crawl: 1 },
  easing: { smooth: [0.22, 1, 0.36, 1], linear: [0, 0, 1, 1] },
  distance: { sm: 8, md: 16, lg: 24, xl: 48 },
  scale: { hidden: 0.85, press: 0.95, pop: 1.04 }
} as const;

export const springs = {
  snappy: { type: "spring", stiffness: 300, damping: 30 },
  gentle: { type: "spring", stiffness: 120, damping: 24 }
} as const;

/** Lenis's own default easing (exponential ease-out), which both reference sites use. */
const lenisEaseOut = (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t));

/**
 * The site's scroll: blink.capital's Lenis, as its app.vue starts it (Lenis 1.3.16, NmUm-x2B.js):
 * `initLenis({duration:1.2,easing:u=>Math.min(1,1.001-Math.pow(2,-10*u)),smoothWheel:!0,syncTouch:!0,wheelMultiplier:1,touchMultiplier:2})`
 * over its defaults (orientation and gestures vertical, not infinite, autoResize). syncTouchLerp and
 * touchInertiaExponent are Lenis's defaults there too; they are written out so they can be tuned here.
 */
export const siteScroll = {
  duration: 1.2,
  easing: lenisEaseOut,
  smoothWheel: true,
  syncTouch: true,
  syncTouchLerp: 0.075,
  touchInertiaExponent: 1.7,
  wheelMultiplier: 1,
  touchMultiplier: 2,
  orientation: "vertical",
  gestureOrientation: "vertical",
  infinite: false,
  autoResize: true
} as const satisfies LenisOptions;

/**
 * The Warp intro's scroll: analogueagency.com's Framer "Smooth Scroll" (intensity 8), which starts
 * `new Lenis({duration:(intensity||10)/10})` = `{ duration: 0.8 }` on Lenis 1.1.2 defaults: the same easing, wheel
 * ×1, and touch left to the browser (syncTouch off). Applied by Warp until the handoff.
 */
export const warpScroll = {
  duration: 0.8,
  easing: lenisEaseOut,
  syncTouch: false,
  wheelMultiplier: 1
} as const satisfies LenisOptions;

/** How long a beat lock holds the page (ms), and after how long a new wheel or touch may release it. */
export type BeatLockTiming = Readonly<{ duration: number; grace: number }>;

/**
 * blink.capital's beat locks (tToSm3dq.js, DuULU8RX.js): when the scroll reaches a new pose, Lenis stops and the
 * page holds still for `duration`; after `grace` a wheel (which carries on from where it was going) or a touch
 * releases it early. Only wheel and touch crossings lock; keyboard and navigation never do.
 * - hero ← SectionHero: every one-step advance `lock(2500, 1500)`, the last pose `lock(1000, 500)`.
 * - orbit ← SectionHow, texts ← SectionStrategy: reaching the last pose `lock(3e3)` (Blink default grace 200ms).
 */
export const beatLocks = {
  hero: {
    advance: { duration: 2500, grace: 1500 },
    last: { duration: 1000, grace: 500 }
  },
  orbit: { last: { duration: 3000, grace: 200 } },
  texts: { last: { duration: 3000, grace: 200 } }
} as const satisfies Record<
  string,
  Readonly<{ advance?: BeatLockTiming; last: BeatLockTiming }>
>;

/** Step advance durations (ms) for chapters driven by Blink's Hook X (useDisplayedStep). */
export const chapterStepTokens = {
  orbit: 2100, // Blink SectionHow: 1300ms per step; slowed with the ring (owner, 2 Dec: "It spins too fast")
  texts: 1200  // SectionStrategy: 1200ms per step
} as const;

/** Orbit ring rotation motion tokens (from Blink's SectionHow CSS). */
export const orbitRotationTokens = {
  duration: 2, // Blink: 1.2 s; owner, 2 Dec: "It spins too fast". Keep below chapterStepTokens.orbit.
  ease: [0.33, 1, 0.68, 1] as const
} as const;

/** Lock lockout durations (ms) during keyboard and menu navigation (Blink's navigating / teleporting). */
export const navigationTiming = {
  keyboardNavigationMs: 1400,
  teleportMs: 150
} as const;

/** Reference section lengths in vh (Blink: 200vh hero, 300vh for the rest; Analogue: 400vh runway) plus Option 2 handoff tokens. */
export const sectionLengths = {
  problemOpeningVh: 100,
  problemCaptionAVh: 100,
  orbitVh: 300,
  problemCaptionBVh: 100,
  orbToWarpVh: 200,
  heroVh: 200,
  textsVh: 300,
  preWarpRunwayVh: 400
} as const;

/** Part 1 problem aurora look: static and subdued on load before the turn into Part 6. */
export const auroraProblemLook = {
  motionSpeed: 0,
  brightness: 0.42,
  saturation: 0.55
} as const;

/** Option 2 reversed-warp runway travel (svh) and progress sub-windows (open timing items). */
export const warpReversedTiming = {
  reverseTravelVh: 200,
  revealTravelVh: 120,
  forwardTravelVh: 300,
  /**
   * The reversed run's ease, on the field's streaming travel (not on its raw progress). The field's curves were
   * authored for the forward warp, which eases in; read backwards at a linear rate they put all the narrowing in the
   * first sixth and leave the rest still. This picks up gently, then decelerates into the point (2 Dec, slice 2b).
   */
  reverseEase: [0.45, 0, 0.15, 1] as const,
  /** The field progress the reversed run starts from: where the orb hands over (it eases in over the last `span`). */
  reverseFieldStart: 0.74,
  orbHandoffFieldSpan: 0.02,
  /** Samples for the travel curve's inverse, spaced quadratically so they are dense near the point. */
  reverseInverseSamples: 160,
  /**
   * How far out the streaks reach, as a fraction of the distance to the screen's corner, from the start to the end of
   * the reversed run (same ease). They fade out over the outer `reverseRaysFeather` of that reach, so they draw in
   * toward the point instead of standing at full length and dimming. The start keeps the fade beyond the corners
   * (1.85 × (1 − 0.45) > 1), so the hand-over from the unlimited reach is invisible.
   */
  reverseRaysReach: [1.85, 0.015] as const,
  reverseRaysFeather: 0.45,
  /** Reach outside the reversed run: far past the corners, so it has no effect. */
  raysReachUnlimited: 100,
  reversePointIntensity: 0.55,
  reversePointDimWindow: [0.55, 1] as const,
  reverseRaysFadeWindow: [0.85, 1] as const,
  /** The point of light never draws smaller than this radius (CSS px), so it still reads on a phone. */
  pointMinRadiusPx: 4,
  /**
   * Gain on the point's core through the reversed run, hold and reveal (eased in with the pixel floor), so the held
   * point reads white: its centre alpha is .55 × (.51 × gain + .18 bloom), clamped at the shader's .96.
   */
  reversePointGain: 3.4,
  revealPointWindow: [0, 0.35] as const,
  revealTextWindow: [0.1, 0.75] as const,
  revealLightsWindow: [0.12, 0.9] as const
} as const;

/**
 * Blur-word headings (hero statement, closing heading): the words resolve out of a blur as one wave, reading order, each
 * on the same ease-out, each starting a little after the one before. The gaps shrink along the line (`staggerEase`), so
 * the wave reads as one gesture rather than a metronome, and the whole line has landed by `stagger` × words.
 * Was: every word started together and later words just moved more slowly (0.2 s per word, up to 2.2 s, ease-in-out),
 * which read late and smeared (motion audit, 2 Dec; owner: "fix everything").
 */
export const blurWordTiming = {
  hiddenBlurPx: 12,
  hiddenY: 20,
  duration: 0.9,
  stagger: 0.07,
  staggerEase: "easeOut",
  exitDuration: 0.55,
  ease: motionTokens.easing.smooth
} as const;

/**
 * The orbit's stage line (one grid cell, AnimatePresence "wait"). The old line leaves as the ring starts to turn (no
 * delay) and the new one lands while the ring settles. Both move on the ring's own ease-out, so line and ring read as
 * one motion. The exit's opacity runs linearly over the whole exit, so the old line is still fading when the "wait"
 * hands over and no empty beat opens between the two lines (an ease-out fade was invisible well before the slot freed).
 */
export const orbitTextTiming = {
  enterY: 40,
  exitY: -60,
  enter: { duration: 1.2, ease: orbitRotationTokens.ease },
  exit: {
    duration: 0.45,
    delay: 0,
    ease: orbitRotationTokens.ease,
    opacity: { duration: 0.45, ease: motionTokens.easing.linear }
  }
} as const;

/**
 * The site header's tweens and timers (src/components/shell/site-header.tsx), as The Hideaway sets them
 * (src/hideaway/components/Shells/Header/HeaderClient.tsx). Their eases stay The Hideaway's TWEEN_EASE curves at the
 * call sites (settle power1.out, toFull power3.inOut).
 * - `settle`: the scrub's tween to the scroll's position. On mount it runs from 0 (the header's entrance, as The
 *   Hideaway); on a later resize it runs from where the scrub is, so a resize (or a phone's toolbar changing the
 *   height) no longer snaps the scrolled header to full first.
 * - `toFull`: the scrub's tween to full (menu open, leaving a page).
 * - `lerpPerFrame`: the scroll-back lerp's share per 60 Hz frame (scaled by the frame delta).
 */
export const headerTiming = {
  settle: { duration: 0.6 },
  toFull: { duration: 0.96 },
  lerpPerFrame: 0.08,
  lerpMaxMs: 1000,
  doneDelayMs: 20,
  leaveDelayMs: 50,
  typedLeaveReleaseMs: 720,
  hoverDelayMs: 200
} as const;

/**
 * The two layers over the Invitation's footer flame (teaser/narrative.tsx): the backdrop's opacity and the grey veil
 * over the canvas. The owner keeps both (2 Dec: "decrease their opacity if need be"); they dim less so the flame reads
 * (was 0.85 and 0.15, which left about 72 % of the flame's contrast and lifted its blacks to grey).
 */
export const footerFlameLayers = {
  backdropOpacity: 0.95,
  veilOpacity: 0.05
} as const;

/**
 * The texts (teaser/conversation.tsx). `move` is each step's re-pose (unchanged, 0.45 s); the sender dot's colour
 * hand-over rides the same move, so the orange leaves one text as it reaches the next.
 */
export const conversationTiming = {
  move: { duration: 0.45, ease: [0.25, 1, 0.5, 1] as const },
  dot: { duration: 0.45, ease: [0.25, 1, 0.5, 1] as const }
} as const;

/**
 * How a notice enters and leaves: the site notices' own motion (shell/site-notices.tsx, the stack's cards: in from
 * -100 % over 0.5 s on [0,0,0.2,1] after 0.06 s, 0.05 s per later card; out to -60 % over 0.2 s on [0.4,0,0.2,1]).
 * The teaser's hero notices use it so a teaser notice and a real one move as one system.
 */
export const noticeMotion = {
  enterY: "-100%",
  exitY: "-60%",
  enter: { duration: 0.5, delay: 0.06, stagger: 0.05, ease: [0, 0, 0.2, 1] as const },
  exit: { duration: 0.2, ease: [0.4, 0, 0.2, 1] as const }
} as const;

/** The hero's step position tween (teaser/hero.tsx), which the statement's reveal reads; unchanged values. */
export const heroStepTiming = { duration: 0.5, ease: [0.25, 1, 0.5, 1] as const } as const;

/**
 * The completion hold (teaser/section-steps.ts useCompletionHold): when the scroll reaches a chapter's end step before
 * the display has, the page holds there until the display has caught up and settled (`settleMs` after the last step
 * change). A new wheel or touch gesture after `gestureGraceMs` skips what is left of the step clock's wait (owner,
 * 2 Dec: "fix everything"); the settle itself always plays before the page moves on.
 * Orbit: the settle is the ring's own turn, which also covers the stage line's exit and entrance.
 */
export const orbitCompletion = {
  settleMs: orbitRotationTokens.duration * 1000,
  gestureGraceMs: 200,
  /** A wheel is a new gesture only after this much quiet (a trackpad flick's own momentum keeps streaming). */
  wheelGapMs: 120
} as const;

/**
 * The texts' line typing (teaser/conversation.tsx): each character fades in on a stagger after `startDelay`, the whole
 * line taking at most `lineMax` (unchanged values, moved here from the component).
 */
export const conversationTyping = {
  startDelay: 0.15,
  perCharacterMax: 0.03,
  lineMax: 0.9,
  characterFade: 0.01
} as const;

/**
 * The texts' completion hold (see orbitCompletion): the settle is the card's re-pose plus the arriving line's typing,
 * so the last text has typed out before the page moves on (motion audit, 2 Dec: the section left at 2.2 s with text 3
 * of 4 still typing). A text already typed (texts never retype) waits only for the re-pose (`moveMs`).
 */
export const textsCompletion = {
  settleMs: Math.round(
    Math.max(conversationTiming.move.duration, conversationTyping.startDelay + conversationTyping.lineMax) * 1000
  ),
  moveMs: Math.round(conversationTiming.move.duration * 1000),
  gestureGraceMs: orbitCompletion.gestureGraceMs,
  wheelGapMs: orbitCompletion.wheelGapMs
} as const;

/**
 * Take a light (teaser/narrative.tsx Invitation): the line types out, the flame lights, and the event summary and the
 * button follow in its light. The summary starts during the flame's ignition and the button overlaps the summary's
 * reveal (was 1.6 s after the typing, then 1 s more: about 6–7 s before the button; motion audit, 2 Dec).
 */
export const invitationTiming = {
  typeStagger: 0.09,
  typeStartDelay: 0.4,
  summaryDelay: 0.5,
  actionDelay: 0.5,
  reveal: { duration: 1.2, ease: [0.25, 0.35, 0.35, 1] as const },
  revealY: 16,
  revealBlurPx: 8
} as const;

/**
 * The pre-registration dialog (teaser/invitation-dialog.tsx): it opens with a short fade and a slight scale from the
 * centre (a modal, so centred), and each step arrives from the side it was asked for (forward from the right, Back from
 * the left), where it used to swap with no motion.
 */
export const invitationDialogMotion = {
  open: { duration: motionTokens.duration.normal, ease: motionTokens.easing.smooth },
  openScale: 0.97,
  step: { duration: motionTokens.duration.normal, ease: motionTokens.easing.smooth },
  stepX: motionTokens.distance.sm
} as const;

/**
 * The site menu's close (UX/Menu, UX/Transition, UX/MediaPreview), the open left as The Hideaway's. The close used the
 * open's 1.2 s slow-start curve and snapped the preview card away in one frame, so the shrunken page showed in the card
 * for a beat on the open surface before it began to grow (motion audit, 2 Dec; owner: "fix everything"). Now the
 * preview fades out where it sits (`previewFade`, GSAP ease name), and the page's grow-back, the frame rails and
 * corners, the menu body's fade and the surround's colour all run on one close (`duration`, `ease`): shorter than the
 * open, starting at speed, so it reads as the open in reverse. Values are tuned frame by frame, not copied from the open.
 */
export const menuCloseMotion = {
  // The Hideaway's close, exactly (owner, 4 Dec: the open and close must be faithful to The Hideaway; ours was too
  // fast): 1.2 s on power3.inOut, as its Menu (TWEEN_EASE power3.inOut on close) and its Transition (baseConfig,
  // 1.2 s) run it. The 2 Dec shorter ease-out (0.8 s, smooth) is gone.
  duration: 1.2,
  ease: [0.77, 0, 0.175, 1] as const,
  // The preview card leaves in one frame on close, as The Hideaway's does (owner, 4 Dec: faithful to The Hideaway). The
  // 2 Dec 0.22 s fade is gone; duration 0 keeps the card's DOM layer and WebGL field going together, instantly.
  previewFade: { duration: 0, ease: "power2.out", motionEase: [0.25, 0.46, 0.45, 0.94] as const }
} as const;

/**
 * An event page's hero image ((site)/events/[slug]/event-image.tsx). It used to pop in as a flat box a second after the
 * page faded in (motion audit, 2 Dec, item 6); its slot now holds the page's tone and the image fades in where it sits
 * once it has loaded, on the site's ease-out.
 */
export const eventImageMotion = {
  fade: { duration: motionTokens.duration.slow, ease: motionTokens.easing.smooth }
} as const;

/**
 * The site's sheet curve: Osklen's floating panels and the drawer sheets (owner, 29 Nov: Osklen for the notices'
 * animation). It was typed out by hand in each surface (motion audit, 2 Dec, item 24); `duration` is the notice strip's
 * and help pill's, `drawer` the controlbar drawer's longer travel.
 */
export const sheetMotion = {
  ease: [0.32, 0.72, 0, 1] as const,
  duration: 0.3,
  drawer: 0.45
} as const;

/**
 * The header's hanging panels (shell/header-panels.tsx): the account menu and the bell panel grow slightly from the
 * corner they hang from, top right, instead of stretching out of a sliver from their centre (motion audit, 2 Dec,
 * item 11). The search dialog is a centred modal, so it keeps its centre.
 */
export const headerPanelMotion = {
  scale: 0.96,
  enter: { duration: 0.2, ease: motionTokens.easing.smooth },
  exit: { duration: motionTokens.duration.fast, ease: [0.4, 0, 1, 1] as const }
} as const;

/**
 * The cursor's hover caption (UX/Cursor): it starts from a visible size and its label arrives with it, easing out,
 * where it grew from nothing and the label waited 0.15 s on a slow-starting curve (motion audit, 2 Dec, item 12).
 */
export const cursorCaptionMotion = {
  hiddenScale: motionTokens.scale.hidden,
  enter: { duration: motionTokens.duration.fast, ease: motionTokens.easing.smooth },
  exit: { duration: motionTokens.duration.fast, ease: [0.4, 0, 1, 1] as const }
} as const;

/** A header pill's press (motion audit, 2 Dec, item 21): a light dip while held, quick in and out. */
export const pillPressMotion = {
  scale: motionTokens.scale.press,
  transition: { duration: motionTokens.duration.instant, ease: motionTokens.easing.smooth }
} as const;
