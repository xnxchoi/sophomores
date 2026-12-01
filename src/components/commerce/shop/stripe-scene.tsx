"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PALETTE, paletteRGB } from "@/utils/palette";
import type { Folios } from "./_shared/folios";

/**
 * stripe.press's book scene, copied verbatim (owner, 25 Nov: "only copy over the 3D parts verbatim … Dont build webgl
 * stuff from ground up"). Their shipped chunks live in public/vendor/stripe-press with nine recorded changes
 * (scripts/stripe-press-vendor/VENDOR-CHANGES.md) and run in their own Turbopack runtime and React copy, beside the
 * site's. `useStripeScene` loads them once with our catalogue and hands the page (shop-home.tsx, ours) what their home
 * page itself uses: BookStack to render, the live-ref hub (module 50016), the scroll helpers (73900), the catalogue
 * helpers (67168), the gesture router (11743) and the spine-row seat helpers (2449).
 */
const BASE = "/vendor/stripe-press/", DIR = BASE + "static/immutable/chunks/", RUNTIME = "turbopack-2_04ewhudzrza.js";
const CHUNKS = ["04ud9hjinltfg.js", "0o8wbxikbqj64.js", "02r0qv9ged3vb.js", "14l5yxhvu5ecr.js", "0_xwvg_h93t1m.js", "0al_0m9d4_k3k.js",
  "1hkd3mo7rce98.js", "18l0ksfy0ov6e.js", "12s2cqzsl56ip.js", "3aodgiaju4hkl.js", "29c537hi0sbmc.js", "0bl3vphd9w8zl.js", "3fe65qr7ey8j5.js",
  "248-_vgnwste3.js", "0zqma92wkm7ei.js", "1imu45qukg0dp.js", "0is2w5i_ynjyj.js", "06y4cpdp__u2p.js", "1gsquroxu5z89.js", "0-gkbk5su9wr9.js"];
const TEX = "/assets/three/book/";

type Props = Record<string, unknown>;
type SceneNode = object | null;
type Ref<T> = { current: T };
/** Their live-ref hub (module 50016): the refs and spine-row handlers their home page writes and calls. */
export type SceneHub = Record<string, Ref<unknown>> & {
  spineViewProgressFor: (progress: number) => number;
  stepSpineSelection: (step: number, count: number, options?: { repeat?: boolean }) => void;
  beginSpineDrag: unknown; moveSpineDrag: unknown; endSpineDrag: unknown;
  spineRowLiftForTopPx: (topPx: number) => number; hintSpineRow: () => void;
  /** The spine row's lift for the next section's top (px from the viewport top), and the row's top at a lift. */
  spineRowLiftForWebsitesTop: (topPx: number) => number; spineRowTopPxAtLift: (lift: number) => number;
  SCENE_CARD_BOTTOM_INSET_CSS_PX: number;
  /** The gap their next section keeps under the seated spine row. */
  SPINE_ROW_WEBSITES_GAP_PX: number;
};
/** Their spine-row seat helpers (module 2449): the shelf progress at which the row seats, for a phone (`d`), for a lift
 * fraction of the row's exit travel (`h`), and the seated progress without a lift (`j`). */
export type SceneSeats = { d: (mobile: boolean) => number; h: (liftFraction: number, mobile: boolean) => number; j: (mobile: boolean) => number };
/** Their scroll helpers (module 73900): lvh/width probes, canvas geometry, scrollYToProgress (m), prefix sums (e). */
export type SceneScroll = {
  d: (listener: () => void) => () => void; C: () => number; X: () => number; B: () => number;
  p: (viewportWidth: number) => number; $: (viewportHeight: number, canvasTop: number) => number;
  m: (scrollY: number, extents: number[]) => number; e: (extents: number[]) => number[];
};
/** Their catalogue helpers (module 67168), built from our catalogue (change 7). */
export type SceneCatalogue = {
  t: number; J: number; K: number; a: (segment: number) => number | null; D: (index: number) => number; E: (progress: number) => boolean;
  F: (count: number, canvasHeight: number, lockPx: number[], shelfScreens: number) => number[];
};
/** Their gesture router (module 11743): `e()` installs it, `v(scope, handlers)` registers a scope. */
export type SceneRouter = { e: () => (() => void) | void; v: (scope: string, handlers: Props) => () => void;
  /** The router's surface state (`td`): which scope wins (book-detail while a book is open). */
  _: { current: { bookDetail: boolean; transitioning: boolean } } };
/** Their motion tokens (module 72646): `P` and `i` time the close (the column fades, then the book returns). */
export type SceneMotion = { P: number; i: number };
export type Vendored = { mount: (element: HTMLElement, onFailure: () => void) => { render: (props: Props) => void; unmount: () => void };
  hub: SceneHub; scroll: SceneScroll; catalogue: SceneCatalogue; router: SceneRouter; seats: SceneSeats; motion: SceneMotion;
  /** True when the browser has no WebGL2 (their module 16909 `t`, also forced by ?nowebgl=1): the page shows their
   * no-WebGL layers instead of BookStack. */
  noWebgl: () => boolean;
  prepareModel: () => Promise<unknown>;
  /** Any of their shipped modules by id, for the no-WebGL ports' helpers (spine slots 11899, the mobile seat 44870). */
  module: (id: number) => unknown };
type Context = { i: (id: number) => unknown };

let loaded: Promise<Vendored> | null = null;
let sceneDisabled = false;

function script(src: string) {
  return new Promise<void>((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = src; tag.async = false; tag.onload = () => resolve(); tag.onerror = () => reject(new Error("vendored chunk failed: " + src));
    document.head.appendChild(tag);
  });
}

/** How long their code may take to load and register before the page gives up on the scene and shows its list. */
const READY_MS = 20000;

/** Their runtime, their chunks, then our one module (990001). Our catalogue goes in first: their modules read it once.
 * Fails (and the page shows its plain list) when a chunk doesn't load, our module's imports throw, or nothing is ready
 * within READY_MS (a chunk that loads but never registers); also when one of our books can't be built. */
function load(books: SceneBook[], featured: number) {
  loaded ??= Promise.race([(async () => {
    // Built in here, so a book that can't be built rejects like a chunk that fails and the page shows its list.
    const built = books.map(stripeBook);
    const global = window as unknown as Record<string, unknown>;
    global.SPTURBOPACK_CHUNK_BASE_PATH = BASE;
    global.__SPBOOKS = built; global.__SPFEATURED = featured;
    // The ported scene (ported-scene.tsx; docs/stripe-port/PLAN.md), chosen with ?scene=port until it matches this one.
    if (new URLSearchParams(window.location.search).get("scene") === "port") return (await import("./ported-scene")).loadPortedScene();
    // Their three is ours (vendored change 13): their two three modules are shims that export this namespace, so the
    // page holds one three.js, the same module the frame and footer import (owner, 30 Nov: "multiple instances of
    // three.js are being imported").
    global.__SPTHREE = await import("three");
    await script(DIR + RUNTIME);
    await Promise.all(CHUNKS.map((file) => script(DIR + file)));
    return new Promise<Vendored>((resolve, reject) => {
      const queue = global.SPTURBOPACK as { push: (item: unknown) => void };
      const entry = "static/immutable/chunks/sophomores-entry.js";
      queue.push([entry, 990001, (context: Context) => { try {
        const jsx = context.i(91398) as { jsx: (type: unknown, props: Props) => SceneNode };
        // This root uses its own React runtime. The app's boundary cannot catch its render errors.
        const { Component, Suspense } = context.i(91788) as typeof import("react");
        const dom = context.i(57647) as { createRoot: (element: HTMLElement, options: Pick<import("react-dom/client").RootOptions, "onCaughtError" | "onUncaughtError">) => { render: (node: SceneNode) => void; unmount: () => void } };
        const stack = context.i(76489) as { I: unknown };
        const { loadBookModel } = context.i(76246) as { loadBookModel: () => Promise<unknown> };
        class SceneBoundary extends Component<{ children: import("react").ReactNode }, { failed: boolean }> {
          state = { failed: false };
          static getDerivedStateFromError() { return { failed: true }; }
          render() { return this.state.failed ? null : this.props.children; }
        }
        resolve({
          mount: (element, onFailure) => {
            const root = dom.createRoot(element, { onCaughtError: onFailure, onUncaughtError: onFailure });
            return { render: (props) => root.render(jsx.jsx(SceneBoundary, { children: jsx.jsx(Suspense, { fallback: null, children: jsx.jsx(stack.I, props) }) })), unmount: () => root.unmount() };
          },
          hub: context.i(50016) as SceneHub, scroll: context.i(73900) as SceneScroll,
          catalogue: context.i(67168) as SceneCatalogue, router: context.i(11743) as SceneRouter, seats: context.i(2449) as SceneSeats,
          motion: context.i(72646) as SceneMotion,
          noWebgl: () => Boolean((context.i(16909) as { t: () => boolean }).t()), prepareModel: loadBookModel, module: (id) => context.i(id),
        });
      } catch (error) { reject(error); } }]);
      queue.push([entry, { otherChunks: [], runtimeModuleIds: [990001] }]);
    });
  })(), new Promise<never>((_, reject) => { window.setTimeout(() => reject(new Error("vendored scene not ready in " + READY_MS + " ms")), READY_MS); })]);
  return loaded;
}

export type SceneBook = { id: string; title: string; stageArt: string | null;
  /** The book's page images in reading order (Payload: the product's book pages, front then back of each leaf). */
  pages?: string[];
  /** The edition's page count (Payload: details.pages), for a book whose page images aren't in yet. */
  pageCount?: number;
  /** How many front-matter pages carry Roman folios (their `folios.romanCount`); none (0) when unset. */
  romanCount?: number;
  /** The cover's maps (Payload: the product's book.cover* uploads), in their material's slots; a missing one keeps the
   * neutral default. Their glitter map is one shared tile (3fe65: glitterMap is always shared_glitter), so not per book. */
  cover?: SceneCover };
export type SceneCover = { diffuse?: string; bumpBase?: string; bumpCustom?: string; foil?: string; gloss?: string };
/** A blank book's length when the edition gives none: about theirs (their open blocks measure ~140 leaves deep). */
const BLANK_PAGES = 288;
/** Pages for their look inside: ours when the product has them, otherwise a blank book of plain paper as long as the
 * edition (their `blank.png` is the endpaper texture, tiled, so blank interior pages need a plain image of their own).
 * The open book's page blocks are as deep as its leaves: 48 blank pages made them a sixth of theirs, too thin to see. */
export function scenePages(pages: string[] | undefined, pageCount?: number) {
  const count = scenePageCount(pages, pageCount);
  return pages && pages.length >= 2 ? pages.slice(0, count) : Array.from({ length: count }, () => TEX + "shared/page_plain.png");
}
/** The most pages a scene book carries: the edition's page count comes from Payload unbounded (Review-B G). */
const MAX_PAGES = 1000;
/** How many pages {@link scenePages} gives, without building them. */
export function scenePageCount(pages: string[] | undefined, pageCount?: number) {
  if (pages && pages.length >= 2) return Math.min(pages.length, MAX_PAGES);
  return pageCount != null && Number.isFinite(pageCount) && pageCount >= 2 ? Math.min(Math.floor(pageCount), MAX_PAGES) : BLANK_PAGES;
}

/** A book's folios (their `folios`, read by _shared/folios.ts): Roman for its first `romanCount` pages, Arabic up to
 * its page count. The scene, the reading bar and the reading address all take them from here, so they agree. */
export function sceneFolios(pages: string[] | undefined, pageCount?: number, romanCount?: number): Folios {
  const roman = romanCount != null && Number.isFinite(romanCount) && romanCount > 0 ? Math.floor(romanCount) : 0;
  return { romanCount: roman, lastFolio: scenePageCount(pages, pageCount) };
}

/** One of our products in their built book shape: its cover maps from Payload, else our placeholder and neutral maps.
 * The strengths for a supplied map are theirs (3aod's book registry: bump .055/.05, foil opacity 1.01). */
function stripeBook({ id, title, stageArt, pages, pageCount, romanCount, cover = {} }: SceneBook) {
  const blank = TEX + "shared/blank.png", pageImages = scenePages(pages, pageCount);
  return {
    id, title, author: "", type: "book", shaderType: "sophomores", backgroundColor: PALETTE.gris200.hex, chordSku: "",
    pageCount: pageImages.length, pageImages, folios: sceneFolios(pages, pageCount, romanCount),
    startPage: 1, stackThicknessPct: 0.8, pageColor: PALETTE.blanc.hex, images: { background: stageArt ?? blank },
    material: {
      id, title, author: "", slug: id,
      palette: { backgroundColor: PALETTE.gris200.hex, color: PALETTE.gris900.hex, coverColor: PALETTE.blanc.hex, gradientSwatch: TEX + "shared/diffuse_none.png" },
      material: {
        shininess: 8, reflectiveness: 0.2, thickness: 3, diffuseMapCustom: cover.diffuse ?? TEX + "cover-placeholder.png", diffuseBaseColor: paletteRGB("blanc"),
        bumpMapBase: cover.bumpBase ?? TEX + "shared/bump_paper.png", bumpScaleBase: cover.bumpBase ? 0.055 : 0.03,
        bumpMapCustom: cover.bumpCustom ?? TEX + "shared/bump_none.png", bumpScaleCustom: cover.bumpCustom ? 0.05 : 0,
        foilMap: cover.foil ?? TEX + "shared/foil_none.png", foilSpecular: 0, foilDetail: 1, foilOpacity: cover.foil ? 1.01 : 0, foilOffset: 0, foilSilver: 0,
        ...(cover.gloss ? { glossMap: cover.gloss, glossOpacity: 0.06, glossSpecular: 0.6 } : {}),
      },
    },
  };
}

/** Loads their code once with our books (first `featured` of them featured, as their `isFeatured`): `vendored` once
 * ready, `failed` when a chunk did not load (the page then shows its plain list; a reload tries again). */
export function useStripeScene(books: SceneBook[], featured: number, enabled: boolean) {
  const [vendored, setVendored] = useState<Vendored | null>(null);
  const [flat, setFlat] = useState(sceneDisabled);
  const first = useRef({ books, featured });
  const useStaticBooks = useCallback(() => { sceneDisabled = true; setFlat(true); }, []);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    void load(first.current.books, first.current.featured).then(async (value) => {
      const noWebgl = sceneDisabled || value.noWebgl();
      // Do not create a canvas until the shared model has actually decoded. A missing model uses the flat shelf.
      const modelFailed = !noWebgl && !(await value.prepareModel().then(() => true, () => false));
      if (live) {
        setFlat(noWebgl || modelFailed || sceneDisabled);
        setVendored(value);
      }
    }).catch(() => { /* the plain product list is already available */ });
    return () => { live = false; };
  }, [enabled]);
  return { vendored, flat, useStaticBooks };
}

/** Their BookStack, rendered into our element: their canvas container is fixed over the window (100vw × 100lvh), and
 * `isolate` on our element keeps their z-indexes (10050–20200) inside this layer, under the site header. The shop lifts
 * the layer itself over its own chrome while the footer shows (their `$footerInView`, 20100). */
export function StripeScene({ vendored, props, className, onFailure }: { vendored: Vendored; props: Props; className?: string; onFailure: () => void }) {
  const host = useRef<HTMLDivElement>(null), scene = useRef<ReturnType<Vendored["mount"]> | null>(null);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    element.addEventListener("webglcontextlost", onFailure, true);
    try { scene.current = vendored.mount(element, onFailure); }
    catch { onFailure(); }
    return () => {
      element.removeEventListener("webglcontextlost", onFailure, true);
      const root = scene.current;
      scene.current = null;
      // Nested roots must unmount outside the app root's commit.
      if (root) queueMicrotask(() => root.unmount());
    };
  }, [vendored, onFailure]);
  useEffect(() => { scene.current?.render(props); }, [props]);
  return <div ref={host} aria-hidden="true" className={className} />;
}

type LockContext = { bookScrollExtentsPx: number[]; canvasHeightPx: number; browseLockScrollPx: number[]; canvasCenterOffset: number };

/**
 * Their `lockedProgressFor` (06w9 `aZ`, with `aX` and `aJ`; 06w9880t9_kp9.js:10338-10406), browse branch, verbatim
 * apart from names: each featured book holds on its card for about `browseLockScrollPx` of scroll, then a raised-cosine
 * catch-up carries progress to the next book's anchor. Shelf and later segments pass through unchanged.
 */
export function lockedProgressFor(progress: number, context: LockContext, catalogue: SceneCatalogue) {
  const anchor = (segment: number, offset: number) => (0 === segment || segment === catalogue.J ? 0 : Math.max(0.01, Math.min(0.99, offset)));
  const creep = (segment: number, extent: number) => {
    const rate = 0.15 / Math.max(1, context.canvasHeightPx), at = anchor(segment, context.canvasCenterOffset);
    return at > 0 ? Math.min(rate, 0.25 / (at * extent)) : rate;
  };
  const segment = Math.floor(Math.max(0, progress)), fraction = progress - segment, book = catalogue.a(segment);
  if (null == book || book >= catalogue.t) return progress;
  const height = Math.max(1, context.canvasHeightPx), extent = Math.max(1, context.bookScrollExtentsPx[segment] ?? height);
  const a = creep(book, extent), l = anchor(book, context.canvasCenterOffset);
  if (fraction <= l) return segment - a * (l - fraction) * extent;
  const nextSegment = segment + 1, next = catalogue.a(nextSegment);
  const nextExtent = Math.max(1, context.bookScrollExtentsPx[nextSegment] ?? height), featuredNext = null != next && next < catalogue.t;
  const h = featuredNext ? creep(next, nextExtent) : 0;
  const target = featuredNext ? nextSegment - h * anchor(next, context.canvasCenterOffset) * nextExtent : nextSegment;
  const m = (1 - l) * extent, g = Math.max(0.001, target - segment);
  let v = (a * m) / g, w = ((featuredNext ? h : 1 / nextExtent) * m) / g;
  if (v + w > 1.6) { const scale = 1.6 / (v + w); v *= scale; w *= scale; }
  const x = context.browseLockScrollPx[book] ?? 150;
  const b = 0.5 * Math.max(0, Math.min(0.95, (Math.min(0.985, Math.max(0.01, Math.min(0.99, context.canvasCenterOffset)) + x / extent) - l) / (1 - l)));
  const y = (2 - v - w) / (1 - b), k = (fraction - l) / (1 - l);
  const S = k <= b ? 0 : (k - b) / 2 - ((1 - b) / (4 * Math.PI)) * Math.sin((2 * Math.PI * (k - b)) / (1 - b));
  return segment + g * (v * k + ((w - v) * k * k) / 2 + y * S);
}
