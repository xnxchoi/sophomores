"use client";

import { UnsplashCredit } from "@/components/core/UnsplashCredit/UnsplashCredit";
import type { UnsplashCredit as UnsplashCreditData } from "@/lib/content/unsplash.server";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { useTransitionRouter } from "next-transition-router";
import { useLenis } from "lenis/react";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";
import { Link } from "@/components/core/Link/Link";
import { PageInset } from "@/components/core/PageInset/PageInset";
import { cn } from "@/lib/utils";
import { siteLayer } from "@/constants/site-layers";
import { CurContext, useRPStore } from "@/providers/RP_Pro";
import { NoWebglBookLayer } from "./no-webgl-book-layer";
import { NoWebglSpineRow } from "./no-webgl-spine-row";
import { FoilSheen } from "./foil-sheen";
import { lockedProgressFor, sceneFolios, scenePageCount, StripeScene, useStripeScene, type SceneBook, type SceneCover, type Vendored } from "./stripe-scene";
import { useLookInside, type LookInsideSource } from "./use-look-inside";
import { useReadingAddress } from "./use-reading-address";
import { shortcutYields } from "./_shared/shortcut-yield";
import { ScrollCarry } from "./_shared/scroll-carry";
import { useShelfCatch, type ShelfCatchSource } from "./use-shelf-catch";
import { useBookDetail, type BookDetailSource } from "./use-book-detail";
import { DETAIL_TOP, READING_RUN_ON, useReadingScroll, type ReadingSource } from "./use-reading-scroll";
import { useBookSounds } from "./use-book-sounds";
import { LookInsideBar, MagnifierGlyph } from "./look-inside-bar";
import { PaperOverlays } from "./paper-overlays";
import { SafariEdgeTints } from "./safari-edge-tints";
import { useFooterReveal } from "@/components/shell/Footer/footer-visibility";
import { ShelfPager, ShelfPills, type ShelfHub } from "./shelf-controls";
import { useCartMode, type CartConstants, type CartMotion, type CartTiming } from "./use-cart-mode";
import { useCartRoute } from "./use-cart-route";
import { CartFlyContext } from "./cart-fly";
import { CartBehind, CartColumn, cartOwnsInput, ownInput } from "./cart-column";
import { NoWebglCartStack } from "./no-webgl-cart-stack";
import { listGuestCart, subscribeGuestCart } from "@/lib/commerce/browser-cart";
import { useShopViewer } from "./use-shop-viewer";
import { useStackRemoval } from "./use-stack-removal";
import { Button } from "@/components/core/Button";
import { fallbackImagesFor } from "./_shared/fallback-images";
import type { EditionFinish } from "./_shared/edition-finish";
import { FEATURED_MAX } from "./_shared/shelf-order";
import { EditionFinishSwap } from "./use-edition-finish";
import { useBookColours } from "./use-book-colours";

/** A foil book's sheen, as FoilSheen takes it. */
type Sheen = { id: string; swatch: string; normal: { current: { x: number; y: number } } };

/**
 * The shop's home, rebuilt from stripe.press's home code (06w9 module 43181; .tmp/stripe-notes/home-layout-inventory.md,
 * gap list shop-gap-list.md), their 3D scene verbatim (stripe-scene.tsx). Short: the first few books are featured in a
 * vertical stack, each holding on its art card, then one shelf segment where every book stands spine out in a row that
 * only horizontal input moves (their gesture router); vertical scroll passes on. As theirs: the scroll height is
 * computed from their segment extents, scroll maps to progress through their `scrollYToProgress` and `lockedProgressFor`,
 * the scene reads live refs written on every scroll, and React state changes only at thresholds.
 */
// FEATURED_MAX is shared with the shop's server view, which stands Edition I last in the featured run (_shared/shelf-order.ts).
const CARD_GAP = 16, CARD_INSET_BOTTOM = 8;
/** Their header bar's bottom (px), which their section header is laid out under; and the height of our refund line
 * under each rail title (TitleRail: mt-1 + leading-6). */
const THEIR_HEADER_BOTTOM = 49, REFUND_LINE = 28;

type Item = { id: string; title: string; price: string; href: string;
  /** The art card's photo; a photo from the Unsplash feed carries the credit shown on the card. */
  stageArt: { url: string; alt?: string | null; credit?: UnsplashCreditData | null } | null;
  /** The book's details column (server-rendered: ProductInfo + ProductExtras), shown when it opens in the scene. */
  details?: ReactNode;
  /** The book's page images for "Open book", in reading order. */
  pages?: string[];
  /** The edition's page count, for a blank book's length. */
  pageCount?: number;
  /** How many front-matter pages carry Roman folios (stripe.press's `romanCount`); none when unset (no field yet). */
  romanCount?: number;
  /** The cover's maps from Payload (SceneCover); missing ones keep the scene's neutral defaults. */
  cover?: SceneCover;
  /** Its page colours while its details are open (stripe.press's per-book palette, from Payload as hex), or none. */
  colours?: { ground: string; ink: string } | null;
  /** Its refund rule (RefundTerms), a line under its title wherever the shop lists it. */
  refund?: ReactNode;
  /** Where the hidden book list links instead of `href` (a stand-in's event page or outside link). */
  link?: string;
  /** A stand-in (owner, 30 Nov: past events and LOSTINSEOUL pieces as closed books): it never opens to read. */
  closed?: boolean;
  /** Its finish and sticker, swapped onto its own book in the scene (use-edition-finish.tsx). */
  finish?: EditionFinish };
/** The shelf's state the scene can save and restore (their captureSpineView / restoreSpineView, 12s2:1737, 2178). */
type SpineView = { selection: { to: number; settled: boolean } & Record<string, unknown>; yaws: number[]; offset: number; primed: boolean; dragOffset: number };
type Labels = { featured: string; shelf: string; viewDetails: string; toShelf: string; openBook: string; closeBook: string;
  previousPage: string; nextPage: string; titles: string;
  /** "Open {title}" and "Show {title} on the bookshelf": the no-WebGL books' names (theirs, 2548 and 27511). */
  openTitle: string; showOnShelf: string;
  /** The phone pager's buttons on the shelf; also the details' end links, with "Footer" and their group's name. */
  previousProduct: string; nextProduct: string; footer: string; productNavigation: string;
  /** The bar's highlighter swatches: the group and each colour. */
  highlighter: string; pinkHighlighter: string; yellowHighlighter: string;
  /** The magnifier's two names (their aria labels). */
  magnifierOn: string; magnifierOff: string;
  /** The readout's copy link: its tooltip and name, and its name once copied. */
  copySpreadLink: string; spreadLinkCopied: string;
  /** The link to the event's page, in the section after the shelf (the only words there not read from the event). */
  eventLink: string;
  /** Beside a disabled "Open book" while the book's inside pages aren't uploaded. */
  pagesToCome: string };
/** The event the bundle editions admit to, read from Payload (owner, 29 Nov: nothing about it written statically). */
export type ShopEvent = { title: string; startsAt: string; venue: string | null; brief: string | null;
  /** The event's own wording for the shop (its Shop tab) and its ticket's name (its Ticket tab); null when unset. */
  kicker: string | null; blurb: string | null; ticketName: string | null; href: string };
type Geometry = { lvh: number; mobile: boolean; top: number;
  /** How far our header pushes theirs down (px): see `measure`. */
  shift: number;
  /** How much lower our card starts than theirs (the shift plus the refund line under the titles), px. */
  drop: number; height: number; offset: number; extents: number[];
  starts: number[]; lock: number[]; total: number };

export function ShopHome({ items, labels, event, initialOpen, initialFolio, cartPanel, cartOpen = false }: { items: Item[]; labels: Labels;
  /** The event, its start already written out (`when`), for the section after the shelf; none leaves it empty. */
  event?: (ShopEvent & { when: string }) | null;
  /** The product whose address the page was loaded on: it opens in place once the scene is ready. */
  initialOpen?: string;
  /** Loaded on a reading address (/shop/editions/<id>/page/<folio>): that product's pages open on this folio's spread. */
  initialFolio?: string;
  /** Loaded on the cart's address: the cart's steps, shown in the cart mode's column (stripe.press's /cart). */
  cartPanel?: ReactNode;
  /** The page was loaded on the cart's address: the cart is open from the start. Otherwise the cart opens in place. */
  cartOpen?: boolean }) {
  const books = useMemo<SceneBook[]>(() => items.map(({ id, title, stageArt, pages, pageCount, romanCount, cover }) => ({ id, title, stageArt: stageArt?.url ?? null, pages, pageCount, romanCount, cover })), [items]);
  // A direct cart stays under one owner; scene readiness must never remount an active cart form.
  const { vendored, flat, useStaticBooks } = useStripeScene(books, Math.min(FEATURED_MAX, items.length), !cartOpen);
  useBookSounds(vendored != null);
  // While the cart owns input (cart mode), the browse layer under it takes none (Review-B, 27 Nov); a direct load of the
  // cart's address starts that way.
  const [cartOwns, setCartOwns] = useState(cartPanel != null && cartOpen);
  return <section data-lenis-prevent-horizontal aria-label={labels.featured} className="relative min-h-svh">
    {!cartOpen && vendored && items.length > 0
      ? <Home vendored={vendored} noWebgl={flat} onSceneFailure={useStaticBooks} items={items} labels={labels} event={event} initialOpen={initialOpen} initialFolio={initialFolio} cartPanel={cartPanel} cartOpen={cartOpen} onCartOwns={setCartOwns} />
      : <ShopFallback items={items} labels={labels} initialOpen={initialOpen} cartPanel={cartOpen ? cartPanel : undefined} />}
    {/* Every book reachable without the scene (their hidden keyboard listbox of every book). */}
    <ul inert={cartOwns} className="sr-only focus-within:not-sr-only focus-within:fixed focus-within:top-24 focus-within:left-4 focus-within:z-50 focus-within:grid focus-within:gap-1 focus-within:rounded-lg focus-within:bg-background focus-within:p-4 focus-within:text-sm">{items.map((entry) => <li key={entry.id}><Link href={entry.link ?? entry.href} className="outline-offset-2 focus-visible:outline-2 focus-visible:outline-current">{entry.title} {entry.price}</Link> {entry.refund}</li>)}</ul>
  </section>;
}

/** The book a product is shown as: its own (each edition is its own book). */
function bookOf(items: readonly Item[], productID: string) {
  return items.find((entry) => entry.id === productID)?.id ?? null;
}

/** Each product's finish and sticker, on its own book (owner, 2 Dec: each product is a book). Renders nothing. */
function EditionFinishSwaps({ vendored, enabled, items }: { vendored: Vendored; enabled: boolean; items: readonly Item[] }) {
  return <>{items.filter((entry) => entry.finish).map((entry) => <EditionFinishSwap key={entry.id} vendored={vendored} enabled={enabled}
    bookID={entry.id} base={entry.cover ?? noCover} finish={entry.finish!} />)}</>;
}
const noCover = {} as SceneCover;

/**
 * When the scene's code doesn't load: the products as a plain list (title, price, refund rule, a link to each), with a
 * product's own details first on its address. The list is also usable while the scene is preparing.
 */
function ShopFallback({ items, labels, initialOpen, cartPanel }: { items: Item[]; labels: Labels; initialOpen?: string; cartPanel?: ReactNode }) {
  const open = items.find((entry) => entry.id === initialOpen && entry.details);
  return <PageInset as="section" aria-label={labels.featured} className="min-h-svh pt-24 pb-24">
    {cartPanel && <div className="mt-10 max-w-2xl">{cartPanel}</div>}
    {open && <div className="mt-10 max-w-2xl">{open.details}</div>}
    <ul className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((entry) => { const cover = fallbackImagesFor(entry.id)?.cover; return <li key={entry.id} className="min-w-0">
        <Link href={entry.link ?? entry.href} className="group block min-w-0 outline-offset-4 focus-visible:outline-2">
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover.src} width={cover.width} height={cover.height} alt="" className="mb-4 h-40 w-auto" />)}
          <h2 className="text-2xl leading-snug tracking-tight underline-offset-4 [overflow-wrap:anywhere] group-hover:underline">{entry.title}</h2>
          <p className="mt-2 text-[15px] leading-[21px] tabular-nums">{entry.price}</p>
        </Link>
        {entry.refund && <div className="mt-2 text-sm leading-6">{entry.refund}</div>}
      </li>; })}
    </ul>
  </PageInset>;
}

function Home({ vendored, noWebgl, onSceneFailure, items, labels, event, initialOpen, initialFolio, cartPanel, cartOpen, onCartOwns }: { vendored: Vendored; noWebgl: boolean; onSceneFailure: () => void; items: Item[]; labels: Labels;
  event?: (ShopEvent & { when: string }) | null; initialOpen?: string;
  initialFolio?: string; cartPanel?: ReactNode;
  cartOpen: boolean; onCartOwns: (owns: boolean) => void }) {
  const { hub, scroll, catalogue, router, seats, motion: tokens } = vendored;
  const lenis = useLenis();
  // Without WebGL their page shows the 2D layers (no-webgl-book-layer.tsx, no-webgl-spine-row.tsx), and the 2D row
  // reports its seat in module 44870 (`rD.f`), which the seat and the title fade read first (06w9:11117, 11874).
  // Their page tells the scene which theme is on (06w9:13594, `homeStackDarkThemeActiveLiveRef = !light && !colour`), and
  // the scene blends to its dark lights (HOME_STACK_LIGHTS_DARK_TUNING) while it is set. Ours never set it, so our dark
  // page ran their light page's lights. It follows the site's theme attribute.
  useEffect(() => {
    const flag = hub.homeStackDarkThemeActiveLiveRef as { current: boolean } | undefined;
    if (!flag) return;
    const root = document.documentElement;
    // Their colour theme (a third, per-book-colour mode) has no counterpart here: off.
    const colour = hub.homeStackColorThemeActiveLiveRef as { current: boolean } | undefined;
    if (colour) colour.current = false;
    const read = () => { flag.current = root.dataset.theme === "dark"; };
    read();
    const watch = new MutationObserver(read);
    watch.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => { watch.disconnect(); flag.current = false; };
  }, [hub]);
  const flatBooks = useMemo(() => items.map(({ id, title }) => ({ id, title })), [items]);
  // A book's address while its details are open.
  const addressOf = (index: number) => items[index]?.href ?? null;
  // The book rects the scene (or the 2D row) writes each frame (module 50883 `i`), and the row's slot order: what the
  // shelf's pills and pager place themselves by.
  const bookRects = useMemo(() => (vendored.module(50883) as { i: { current: Map<number, { leftPx: number; topPx: number; widthPx: number; heightPx: number }> } }).i, [vendored]);
  const slotOf = useMemo(() => (index: number) => (hub.spineSlotForIndex as unknown as number[] | undefined)?.[index] ?? index, [hub]);
  // Their "page is scrolling" flag (module 50883 `R`), which the no-WebGL layers read: true on each scroll, false 120 ms
  // after the last (06w9:14730-14733).
  useEffect(() => {
    if (!noWebgl) return;
    const flag = (vendored.module(50883) as { R: { current: boolean } }).R;
    let timer = 0;
    const scrolling = () => { flag.current = true; window.clearTimeout(timer); timer = window.setTimeout(() => { flag.current = false; }, 120); };
    window.addEventListener("scroll", scrolling, { passive: true });
    return () => { window.removeEventListener("scroll", scrolling); window.clearTimeout(timer); };
  }, [noWebgl, vendored]);
  const flatRow = () => noWebgl ? (vendored.module(44870) as { f: { current: { visible: boolean; dyPx: number; seatScrollY: number | null } } }).f.current : null;
  const navigate = useTransitionRouter();
  const count = items.length, J = catalogue.J, K = catalogue.K;

  // Canvas geometry and segment extents (06w9:11476-11503, 11634-11667): the card starts where the title rail ends,
  // each featured book gets a canvas height plus its 150 px hold (the last one 0.67 canvas more), the shelf 1.67 canvas
  // heights on desktop (2.3–3.8 on a phone), and every later book 1 px.
  const measure = (): Geometry => {
    // Their section header sits under their 49 px header bar: the label 4 px below it, the title rail 21 px below
    // (14 on a phone), the card at `p(width)` (162 px; 140 on a phone). The site header here is taller and changes with
    // the width (58–70 px, measured), so the label, the rail and the card keep those distances from its bottom instead,
    // and the card also clears the refund line under each title (ours, 28 px: mt-1 + leading-6), which theirs hasn't.
    const headerBottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? THEIR_HEADER_BOTTOM;
    const shift = Math.max(0, Math.ceil(headerBottom - THEIR_HEADER_BOTTOM)), refund = items.some((entry) => entry.refund) ? REFUND_LINE : 0;
    const width = scroll.X(), lvh = scroll.C(), mobile = width < 900, top = scroll.p(width) + shift + refund, height = scroll.$(lvh, top);
    const offset = (top + height / 2 - Math.max(1, lvh) / 2) / Math.max(1, lvh);
    const shelfScreens = mobile ? Math.max(2.3, Math.min(3.8, 2.3 + ((lvh - 650) / 350) * 1.2)) : 1.67;
    const lock = Array.from({ length: catalogue.t }, (_, index) => 150 + (index === J ? Math.round(0.67 * height) : 0));
    const extents = catalogue.F(count, height, lock, shelfScreens), starts = scroll.e(extents);
    return { lvh, mobile, top, shift, drop: shift + refund, height, offset, extents, starts, lock, total: extents.reduce((sum, value) => sum + value, 0) };
  };
  const [geometry, setGeometry] = useState<Geometry>(measure);
  const geo = useRef(geometry);
  useEffect(() => { geo.current = geometry; }, [geometry]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const off = scroll.d(() => setGeometry(measure()));
    // The site header settles after this page mounts and changes size with the window: re-measure when it does.
    const header = document.querySelector("header"), observer = header ? new ResizeObserver(() => setGeometry(measure())) : null;
    if (header) observer?.observe(header);
    return () => { off(); observer?.disconnect(); };
  }, [scroll]);

  // The scene's own refs (06w9:11578-11587, 13660-13662), written whenever the geometry changes.
  useEffect(() => {
    const { lvh, top, height, offset, mobile, extents } = geometry, shelf = extents[K] ?? 1;
    hub.detailCanvasCenterOffsetLiveRef.current = offset;
    hub.heroCardCenterPxLiveRef.current = top + (Math.min(height, scroll.$(scroll.B(), top)) - hub.SCENE_CARD_BOTTOM_INSET_CSS_PX) / 2;
    hub.homeStackIsMobileLiveRef.current = mobile;
    hub.spineScrollSectionScreensLiveRef.current = shelf / Math.max(1, height);
    hub.postCoverflowBgGapProgressLiveRef.current = (-0.1 * lvh) / shelf;
    hub.firstPostArriveLeadProgressLiveRef.current = (0.5 * lvh) / shelf;
    // Their camera sizes the book from the window height for their card; ours starts lower (taller header, refund
    // line), so the book shrinks by our card's share of theirs (vendored change 12) and keeps their fit on short windows.
    (globalThis as { __SPCARDFIT?: number }).__SPCARDFIT = Math.min(1, height / Math.max(1, scroll.$(lvh, scroll.p(scroll.X()))));
    return () => { delete (globalThis as { __SPCARDFIT?: number }).__SPCARDFIT; };
  }, [geometry, hub, scroll, K]);

  // Scroll → progress on every scroll event (their readScroll): raw, locked and spine-row progress go to the scene's
  // refs; React only hears the locked index (±0.65 hysteresis; the rail at once, the rest after a 200 ms debounce), whether the shelf is up, and,
  // 100 ms after the scroll settles, the committed progress.
  // Loaded on a product's address: the scene's first frame already has that book open at its own index, as
  // theirs opens the deep link before its scene mounts (06w9:15177-15183); otherwise it would ease into the detail pose.
  const [landing, setLanding] = useState(() => {
    const index = initialOpen ? items.findIndex((entry) => entry.id === initialOpen && entry.details) : -1;
    if (index >= 0) {
      hub.scrollProgressDirectLiveRef.current = index; hub.spineViewProgressLiveRef.current = hub.spineViewProgressFor(index);
      hub.backgroundSnapScrollLiveRef.current = 6; hub.bookRowSeedLiveRef.current = 3;
    }
    return index >= 0 ? index : null;
  });
  const progressRef = useRef(landing ?? 0);
  // What the art cards follow: the locked progress, on the home and while reading.
  const cardsRef = useRef(landing ?? 0);
  // True while a book is open: the page holds still, so the scroll reader, the idle advance and the shelf catch stand
  // down and the scene keeps the progress the detail pinned (theirs: readScroll and the idle timer skip detail).
  const held = useRef(landing != null);
  const [committed, setCommitted] = useState(landing ?? 0), [active, setActive] = useState(landing ?? 0), [onShelf, setOnShelf] = useState(false);
  // The title rail follows the locked index at once (theirs uF); only the scene and its controls wait out the debounce (uK).
  const [railIndex, setRailIndex] = useState(landing ?? 0);
  const listeners = useRef(new Set<() => void>());
  useEffect(() => {
    // Runs on every scroll and Lenis frame: React state is set only when a value changes (the progress itself goes to refs).
    let settle = 0, debounce = 0, index = 0, rail = Number.NaN, shelf: boolean | null = null;
    const read = () => {
      if (held.current) return;
      const { extents, height, lock, offset } = geo.current;
      const raw = scroll.m(window.scrollY, extents);
      const locked = lockedProgressFor(raw, { bookScrollExtentsPx: extents, canvasHeightPx: height, browseLockScrollPx: lock, canvasCenterOffset: offset }, catalogue);
      progressRef.current = locked; cardsRef.current = locked;
      hub.scrollProgressDirectLiveRef.current = raw;
      hub.spineViewProgressLiveRef.current = hub.spineViewProgressFor(raw);
      listeners.current.forEach((listener) => listener());
      const centred = locked - offset;
      if (Math.abs(centred - index) > 0.65) index = Math.round(centred);
      const book = catalogue.a(index), next = book == null ? J : Math.max(0, Math.min(count - 1, book));
      if (next !== rail) { rail = next; setRailIndex(next); }
      window.clearTimeout(debounce); debounce = window.setTimeout(() => setActive(next), 200);
      const past = raw >= K - 0.5;
      if (past !== shelf) { shelf = past; setOnShelf(past); }
      window.clearTimeout(settle); settle = window.setTimeout(() => setCommitted(locked), 100);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    // Lenis moves the page inside its frame callback, and the window's scroll event for that move only fires at the start
    // of the next frame (HTML: scroll steps run before frame callbacks), so the book would draw one frame behind the page.
    // Lenis's own scroll event fires in the same frame, as it moves the page, before the book's loop runs.
    const offLenis = lenis?.on("scroll", read);
    return () => { window.removeEventListener("scroll", read); offLenis?.(); window.clearTimeout(settle); window.clearTimeout(debounce); };
  }, [catalogue, hub, scroll, J, K, count, lenis]);

  // The locked progress at any scroll offset while browsing (their backgroundScrollAtLiveRef, 06w9:17344-17352): the art
  // cards' compositor carry samples their path with it.
  // A foil book's sheen (FoilSheen): its cover art for the swatch, the scene's cover normal for the tilt.
  const sheenOf = (entry: Item | undefined): Sheen | null => entry?.cover?.foil
    ? { id: entry.id, swatch: entry.cover.diffuse ?? entry.cover.foil, normal: hub.focusBookCoverNormalLiveRef as unknown as Sheen["normal"] } : null;
  const progressAt = useCallback((y: number) => {
    const { extents, height, lock, offset } = geo.current;
    return lockedProgressFor(scroll.m(y, extents), { bookScrollExtentsPx: extents, canvasHeightPx: height, browseLockScrollPx: lock, canvasCenterOffset: offset }, catalogue);
  }, [scroll, catalogue]);

  // Where the page scrolls to bring a featured book onto its card, or the shelf into place (easeInOutSine, as theirs).
  // One drive at a time; the shelf catch can stop it.
  const drive = useRef({ token: 0, active: false });
  /** The idle advance's glide in flight (its own, so a wheel doesn't cut it short; theirs `n`/`o`). */
  const gliding = useRef<{ at: number } | null>(null);
  /** A drag on a no-WebGL hero stops the idle advance for good (their onBookDragStart, 06w9:14928-14934). */
  const idleOff = useRef(false);
  const stopDriving = () => { drive.current.token += 1; drive.current.active = false; };
  /** Their step to a featured book (`p_`, 06w9:16683-16722): sine in-out over 1000·√(distance / viewport) ms, 400-1800. */
  const stepMs = (target: number) => Math.min(1800, Math.max(400, 1000 * Math.sqrt(Math.abs(target - window.scrollY) / Math.max(1, window.innerHeight))));
  const scrollTo = (target: number, ms: number) => {
    const from = window.scrollY, start = performance.now(), token = ++drive.current.token;
    drive.current.active = true;
    const step = (now: number) => {
      if (drive.current.token !== token) return;
      const t = Math.min(1, (now - start) / ms);
      window.scrollTo(0, from + (target - from) * (0.5 - 0.5 * Math.cos(Math.PI * t)));
      if (t < 1) requestAnimationFrame(step); else drive.current.active = false;
    };
    requestAnimationFrame(step);
  };
  // Any input of the visitor's takes the scroll back at once (their scroll owner, 62178: wheel, touch, pointer and the
  // scroll keys release it), so a drive (the idle advance, a title click) never fights a hand on the page. Capture, so
  // it runs before the gesture router, whose own step may start a new drive.
  useEffect(() => {
    const keys = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Spacebar"];
    const release = (event: Event) => {
      if (event instanceof KeyboardEvent && !keys.includes(event.key)) return;
      drive.current.token += 1; drive.current.active = false;
    };
    const events = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    events.forEach((event) => window.addEventListener(event, release, { passive: true, capture: true }));
    return () => events.forEach((event) => window.removeEventListener(event, release, { capture: true }));
  }, []);
  const bookY = (index: number) => {
    const { starts, extents, offset } = geo.current, segment = catalogue.D(index);
    const at = index === 0 || index === J ? 0 : Math.max(0.01, Math.min(0.99, offset));
    return (starts[segment] ?? 0) + at * (extents[segment] ?? 0) + 1;
  };
  // The shelf's seat (their `nH`, 06w9:11116-11160): where the spine row sits seated, lifted clear of the titles.
  const seatY = () => {
    const flat = flatRow()?.seatScrollY;
    if (flat != null) return flat;
    const { starts, extents } = geo.current, width = window.innerWidth || 0, height = window.innerHeight || 1, mobile = width < 900;
    const at = (progress: number) => {
      const segment = Math.floor(progress), start = starts[segment], extent = extents[segment];
      return start != null && extent ? Math.round(start + (progress - segment) * extent) : null;
    };
    if (mobile) { const y = at(seats.d(true)); if (y != null) return y; }
    const seat = hub.spineRowSeatGeomLiveRef.current as { valid?: boolean; exitTarget?: number } | null;
    const line = hub.homeTitlesClearLinePxLiveRef.current as number | null;
    if (seat?.valid && (seat.exitTarget ?? 0) > 0 && line != null) {
      const y = at(seats.h(Math.max(0, hub.spineRowLiftForTopPx(line)) / (seat.exitTarget ?? 1), false));
      if (y != null) return y;
    }
    const start = starts[K], extent = extents[K];
    if (start == null || !extent) return null;
    const into = Math.max(0, Math.min(1, seats.j(mobile) - K)), d = height;
    const vh = d >= 1300 ? -87 : d >= 1100 ? -79.3 + ((d - 1100) / 200) * (-87 - -79.3) : d >= 850 ? -37.4 - ((d - 850) / 250) * 41.9
      : d >= 650 ? -13.6 + ((d - 650) / 200) * (-37.4 - -13.6) : -13.6;
    return Math.round(start + into * extent + ((vh + ((hub.shelfScrollTargetOffsetVhLiveRef.current as number) ?? 0)) * d) / 100);
  };
  const shelfY = () => seatY() ?? (geo.current.starts[K] ?? 0) + 0.3 * (geo.current.extents[K] ?? 0);
  const motion = useRef({ scrollTo, bookY, shelfY });
  useEffect(() => { motion.current = { scrollTo, bookY, shelfY }; });

  // Their shelf catch and the titles' clear line (use-shelf-catch.tsx).
  const titles = useRef<HTMLElement>(null);
  const [seatBottom, setSeatBottom] = useState<number | null>(null);
  const catchSource = useRef<ShelfCatchSource>({ seatY: () => null, driving: () => false, stopDriving: () => undefined, titles: () => null, held: () => false,
    seatBottom: () => undefined });
  useEffect(() => { catchSource.current = { seatY, driving: () => drive.current.active || gliding.current != null, stopDriving, titles: () => titles.current,
    held: () => held.current, seatBottom: setSeatBottom }; });
  useShelfCatch(hub, catalogue, catchSource);

  // Loaded on the cart's address: it starts open (their openInstantly), from the route, with no browse frame first
  // (Review-B, 28 Nov). cartOn (the cart's open through its close) starts on too: the open frame is written at rest (not
  // active), the scene only takes the cart's −20vw shift while the cart is on (G14: the stack sat ~180 px right of the card
  // without it), and the details' own shift writer stands down meanwhile (cartHoldsShift).
  const direct = Boolean(cartPanel && cartOpen);
  const cartOn = useRef(direct);
  // Opening a book into its details inside the scene (use-book-detail.tsx), at every width.
  const detailSource = useRef<BookDetailSource>({ rawProgress: () => 0, hrefOf: () => null, home: "/shop/editions", placeOf: () => 0, shelfAt: () => null,
    pin: () => undefined, unpin: () => undefined, pagesOpen: () => false, cartHoldsShift: () => cartOn.current });
  useEffect(() => { detailSource.current = { rawProgress: () => hub.scrollProgressDirectLiveRef.current as number,
    hrefOf: addressOf, home: "/shop/editions", placeOf: bookY, shelfAt: seatY, pagesOpen: () => lookOpen.current,
    cartHoldsShift: () => cartOn.current,
    // The scene poses an open book by the progress in its details: at the open book's own index, the top of them. As
    // theirs (06w9:15271-15273), the scene's row smoother snaps to it (snap 6 frames, row seed 3) instead of easing
    // through the stack between the shelf and the book's own place.
    pin: (index, arrived, instant) => {
      // Where closing returns to (their origin snapshot `te`): the home scroll the book opened from; none for an address.
      const raw = hub.scrollProgressDirectLiveRef.current as number;
      if (arrived) origin.current = null;
      else if (!held.current) origin.current = { y: window.scrollY, index, fromShelf: raw >= J + 0.5 && raw < K + 1,
        // …and the shelf as it stood (their `tl()` snapshot takes `captureSpineView`, 06w9:10624).
        spine: (hub.captureSpineView as unknown as () => SpineView)() };
      held.current = true; stopDriving();
      progressRef.current = cardsRef.current = index; hub.scrollProgressDirectLiveRef.current = index;
      hub.spineViewProgressLiveRef.current = hub.spineViewProgressFor(index); setCommitted(index);
      hub.backgroundSnapScrollLiveRef.current = 6; hub.bookRowSeedLiveRef.current = 3;
      readingRef.current?.begin(index, instant);
    },
    landingExits: (index) => readingRef.current?.landingExits(index),
    // Back to the home scroll once the reading stack is gone (their `hJ`, 15872-15918): a featured book not opened from
    // the shelf returns onto its own card; the book it opened from returns where it was; any other to the shelf.
    unpin: (index) => {
      const from = origin.current;
      const card = index < catalogue.t && !from?.fromShelf;
      returning.current = { y: card ? bookY(index) : from && from.index === index ? from.y : null, index, spine: card ? undefined : from?.spine ?? null };
    } }; });
  const detail = useBookDetail(hub, catalogue, router, tokens, detailSource);
  // The open book's own page colours (stripe.press's per-book palette), faded in and out with it.
  useBookColours(detail.open != null && !detail.leaving ? items[detail.open]?.colours ?? null : null);
  const openIndex = useRef<number | null>(null);
  useEffect(() => { openIndex.current = detail.open; }, [detail.open]);
  const origin = useRef<{ y: number; index: number; fromShelf: boolean; spine: SpineView } | null>(null);
  /** `spine`: the shelf to restore (null: the shelf as it is now); undefined when the book returns onto its card. */
  const returning = useRef<{ y: number | null; index: number; spine?: SpineView | null } | null>(null);

  // The reading scroll (use-reading-scroll.tsx): while a book is open the page scrolls every book's details, and that
  // scroll moves the scene (the reading book's exit, the next one's arrival) and the cards; the address follows.
  const readingSource = useRef<ReadingSource>({ hrefOf: () => null, onIndex: () => undefined, onProgress: () => undefined, onCommit: () => undefined });
  useEffect(() => { readingSource.current = { hrefOf: addressOf, onIndex: (index) => detail.setReading(index),
    onProgress: (locked) => { progressRef.current = cardsRef.current = locked; listeners.current.forEach((listener) => listener()); },
    onCommit: (locked) => setCommitted(locked) }; });
  const page = useRef<HTMLDivElement>(null);
  const reading = useReadingScroll(hub, scroll, detail.open, geometry, count, readingSource, page);
  // As theirs: the page places itself (a product's address parks on its details); the browser's restore would fight it.
  useEffect(() => {
    const before = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => { window.history.scrollRestoration = before; };
  }, []);
  const readingRef = useRef(reading);
  useEffect(() => { readingRef.current = reading; });
  // "Open book" (use-look-inside.tsx): in the details the open book's pages open in place; on the home the book comes
  // forward first. The home scrolls onto the book (their `ut`, or the shelf's seat) before it comes forward.
  const lookSource = useRef<LookInsideSource>({ place: () => undefined, book: () => null, readable: () => false });
  // A book opens only once its inside pages are uploaded (owner, 29 Nov: the real book's pages, never fake ones); until
  // then every "Open book" shows disabled and marked (disable-unavailable rule).
  const readable = (index: number | null) => index != null && (items[index]?.pages?.length ?? 0) >= 2;
  useEffect(() => { lookSource.current = {
    place: (index) => window.scrollTo({ top: Math.max(0, index < catalogue.t ? bookY(index) : (seatY() ?? shelfY())), behavior: "smooth" }),
    book: (index) => (items[index] ? { pageCount: scenePageCount(items[index].pages, items[index].pageCount), startPage: 1 } : null),
    readable }; });
  const look = useLookInside(hub, detail.open, lookSource);
  useEffect(() => { if (noWebgl && look.open) look.close(); }, [noWebgl, look.open, look.close]);
  // The open spread's address, /shop/editions/<id>/page/<folio> (use-reading-address.tsx); after useLookInside, so a
  // deep link's spread lands after the look inside has reset to a new book's first spread.
  const spreadAddress = useReadingAddress({ hub, look, detailOpen: detail.open, books: items, initialOpen, initialFolio, noWebgl });

  // The cart mode (stripe.press's /cart, a mode of their home): their cart hook on their clock and curves, its frame
  // written as theirs does (06w9 s_.current): three :root variables the page, the column and the backdrop fade by, and
  // on desktop the scene's shift from where it stood to −20vw with the books' slide.
  const cartTiming = useMemo(() => vendored.module(60444) as unknown as CartTiming, [vendored]);
  const cartConstants = useMemo(() => vendored.module(72646) as unknown as CartConstants, [vendored]);
  const cartShiftFrom = useRef(0);
  const cart = useCartMode({ initialOpen: direct, timing: cartTiming, k: cartConstants, coverReady: hub.coverAppliedLiveRef as unknown as { current: Set<number> },
    onFrame: (frame: CartMotion) => {
      const root = document.documentElement.style;
      root.setProperty("--cart-page-opacity", String(frame.pageOpacity));
      root.setProperty("--cart-panel-enter", String(frame.panel));
      root.setProperty("--cart-backdrop-opacity", String(frame.backdropOpacity));
      if (geo.current.mobile || !(frame.active || cartOn.current)) return;
      hub.detailCanvasShiftVwLiveRef.current = cartShiftFrom.current + (-20 - cartShiftFrom.current) * frame.bookSlide;
      hub.canvasShiftAnimatingUntilRef.current = performance.now() + 720; hub.sceneShiftAnimRef.current = null;
    } });
  useEffect(() => { cartOn.current = cart.cartMode; }, [cart.cartMode]);
  // The cart owns input while it is on: the browse layer is inert, the shop's global keys and wheel stand down, the
  // hidden book list too. When it closes, focus lands on the active title, a visible shelf target (Review-B, 27 Nov).
  const wasCart = useRef(false);
  useEffect(() => {
    ownInput(cart.cartMode); onCartOwns(cart.cartMode);
    if (wasCart.current && !cart.cartMode) {
      const target = page.current?.querySelector<HTMLElement>("[data-shelf-return]");
      if (target && !document.activeElement?.closest("aside")) target.focus({ preventScroll: true });
    }
    wasCart.current = cart.cartMode;
  }, [cart.cartMode, onCartOwns]);
  useEffect(() => () => ownInput(false), []);
  useEffect(() => () => { const root = document.documentElement.style; for (const name of ["--cart-page-opacity", "--cart-panel-enter", "--cart-backdrop-opacity"]) root.removeProperty(name); }, []);
  // What the stack shows: each product's quantity in the cart (their cartQuantitiesByBookId; our book ids are product
  // ids). Read from Auth's browser cart in the shop viewer's scope (Review-B HOLD on 0336e57b): nothing while the viewer
  // is unknown; signed in, only lines this member may see.
  const viewer = useShopViewer();
  const guestKey = useSyncExternalStore(subscribeGuestCart,
    () => (viewer === undefined ? "[]" : JSON.stringify(listGuestCart(undefined, viewer ?? undefined))), () => "[]");
  // In the cart column, its lines report what's in the cart (a member's too); until they do, the browser's cart.
  const [panelQuantities, setPanelQuantities] = useState<Record<string, number> | null>(null);
  // By book: each edition is its own book, so its line counts toward that book.
  const cartQuantities = useMemo(() => {
    const byBook: Record<string, number> = {};
    for (const line of panelQuantities ? Object.entries(panelQuantities).map(([productID, quantity]) => ({ productID, quantity }))
      : JSON.parse(guestKey) as { productID: string; quantity: number }[]) {
      const book = bookOf(items, line.productID);
      if (book && line.quantity > 0) byBook[book] = (byBook[book] ?? 0) + line.quantity;
    }
    return byBook;
  }, [guestKey, panelQuantities, items]);
  // The cart's books share the cart's private-page concealment (Review-B HOLD on 38f56878): the lines mark the shop's root
  // the moment their guard conceals, before any paint, and clear it only when the guard shows them again (the same
  // member verified). Under the mark the stack (scene or flat images) is invisible in cart mode.
  const concealCart = useCallback((hidden: boolean) => { page.current?.toggleAttribute("data-cart-concealed", hidden); }, []);
  const itemIds = useMemo(() => items.map((entry) => entry.id), [items]);
  // The books not in the cart are veiled while it is open, from the first render on its own address.
  const [cartVeil, setCartVeil] = useState(direct);
  // How it closes (their c5): with books in the cart and the shelf's book not one of them, the stack leaves first
  // (500 ms) and the page comes back after; on a phone, or without WebGL (no stack to send off), it doesn't.
  const closing = () => ({ exitStackFirst: !geo.current.mobile && !noWebgl && Object.values(cartQuantities).some((count) => count > 0)
    && !((cartQuantities[items[activeRef.current]?.id ?? ""] ?? 0) > 0) });
  // Its address, Escape and Back/Forward (use-cart-route.tsx). Opening in place (their c5 toward the cart): the scene's
  // shift is taken from where it stands, the books not in the cart are veiled, and the cart's books fly into the stack on
  // their entry clock (module 60444 `k`), the shelf's book first.
  const route = useCartRoute({ enabled: Boolean(cartPanel), cart, detailOpen: detail.open != null,
    // One close-and-settle entry for every cart open: a home reading closes and its base address comes back first.
    beforeOpen: () => { if (look.open && look.home) { look.close(); spreadAddress.settle(); } },
    open: () => {
      const inCart = items.flatMap((entry, index) => (cartQuantities[entry.id] ?? 0) > 0 ? [index] : []);
      cartShiftFrom.current = Number(hub.detailCanvasShiftVwLiveRef.current) || 0; cartOn.current = true; ownInput(true);
      setCartVeil(true); return cart.toggle({ entry: cartTiming.k(activeRef.current, inCart) });
    },
    close: () => { if (!cart.toggle(closing())) return false; setCartVeil(false); return true; } });
  const { closeCart } = route;
  const backToShelf = useCallback(() => { closeCart(); }, [closeCart]);
  const lookOpen = useRef(false);
  useEffect(() => { lookOpen.current = look.open; });
  // The scene hears the book being read 200 ms late (their `uK`), the first one at once.
  const [sceneIndex, setSceneIndex] = useState<number | null>(landing);
  useEffect(() => {
    if (detail.open == null) { setSceneIndex(null); return; }
    const timer = window.setTimeout(() => setSceneIndex(detail.open), sceneIndex == null ? 0 : 200);
    return () => window.clearTimeout(timer);
  }, [detail.open]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Closed: the home layout is back in this commit, so the page returns to its home scroll before anything paints.
  useLayoutEffect(() => {
    const back = returning.current;
    if (detail.open != null || !back) return;
    returning.current = null;
    const target = back.y ?? seatY() ?? shelfY();
    if (lenis && !lenis.isStopped) {
      lenis.scrollTo(window.scrollY, { immediate: true });
      lenis.resize();
      lenis.scrollTo(target, { immediate: true });
    } else if (!lenis) window.scrollTo(0, target);
    // Back on the shelf, the shelf is as it was, with the closed book the selected one (their `restoreSpineView(aj(…))`,
    // 06w9:15283, 15291, 15892); without a snapshot the scene settles onto it itself (detailReturnSettleLiveRef).
    if (back.spine !== undefined) {
      const view = back.spine ?? (hub.captureSpineView as unknown as () => SpineView)();
      (hub.restoreSpineView as unknown as (view: SpineView) => void)(view.selection.to === back.index ? view
        : { ...view, selection: { ...view.selection, to: back.index, settled: true }, yaws: [], offset: 0, primed: false, dragOffset: 0 });
      hub.detailReturnSettleLiveRef.current = back.spine ? null : back.index;
    }
    held.current = false;
    hub.backgroundSnapScrollLiveRef.current = 6; hub.bookRowSeedLiveRef.current = 6;
    window.dispatchEvent(new Event("scroll"));
  }, [detail.open]);   // eslint-disable-line react-hooks/exhaustive-deps
  const openRef = useRef((index: number) => { const item = items[index]; if (item) navigate.push(item.href); });
  const arrived = useRef(initialOpen);
  useEffect(() => {
    const index = items.findIndex((entry) => entry.id === arrived.current);
    arrived.current = undefined;
    if (!(index >= 0 && items[index]?.details && detail.openBook(index, true))) { setLanding(null); held.current = false; }
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  // Enter opens the selected book (the shelf's, or the featured one in view), as theirs (06w9 keydown, at 338115 in their
  // build); from the shelf it holds the selection first, so neither a drag nor an arrow moves it during the carry, and
  // lets go once the details close (their `iv` effect). A focused control keeps its own Enter.
  const hold = hub as unknown as { holdSpineSelection: () => void; spineSelectionHoldLiveRef: { current: boolean } };
  useEffect(() => {
    if (detail.open != null || look.open) return;
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || cartOwnsInput()) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("a, button, input, textarea, select, [contenteditable], [role=button], [role=option]")) return;
      const index = onShelf ? (hub.spineSelectionLiveRef.current as { to?: number } | null)?.to : active;
      if (index == null || index < 0) return;
      event.preventDefault();
      if (onShelf) hold.holdSpineSelection();
      openRef.current(index);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [detail.open, look.open, onShelf, active, hub, hold]);
  useEffect(() => { if (detail.open == null) hold.spineSelectionHoldLiveRef.current = false; }, [detail.open, hold]);
  // The magnifier (their e_ / hW, 06w9): toggled by the card's corner lens or the reading bar; it works over the details or
  // a featured book's card, not the shelf (their `hW = e_ && (tx || !hV)`), and never on touch (their e7.t()).
  const [magnifierOn, setMagnifierOn] = useState(false);
  const toggleMagnifier = useCallback(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    setMagnifierOn((value) => !value);
  }, []);
  const magnifying = magnifierOn && (detail.open != null || !onShelf);
  const lensHidden = (onShelf && detail.open == null) || look.open || cart.cartMode;
  // The highlighter (their module 47525, pink and yellow): the bar's swatches pick a colour (picking the active one puts
  // it down), H takes it up or puts it down; it is put down when the book closes. The scene draws the strokes.
  const pencil = useMemo(() => vendored.module(47525) as { C: (color: string) => void; f: (tool: string) => void;
    e: (tool: string | null) => void; s: () => string | null; z: () => string }, [vendored]);
  const [pen, setPen] = useState<string | null>(null);
  const readPen = useCallback(() => setPen(pencil.s() === "highlighter" ? pencil.z() : null), [pencil]);
  useEffect(() => {
    if (!look.open) { if (pencil.s() != null) pencil.e(null); setPen(null); return; }
    const key = (event: KeyboardEvent) => {
      if (shortcutYields(event)) return;
      if ((event.key !== "h" && event.key !== "H") || event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || cartOwnsInput()) return;
      event.preventDefault(); event.stopImmediatePropagation();
      pencil.f("highlighter"); readPen();
    };
    window.addEventListener("keydown", key, { capture: true });
    return () => window.removeEventListener("keydown", key, { capture: true });
  }, [look.open, pencil, readPen]);
  // Space opens the selected book to read, centred (theirs, 06w9 keydown beside openCenteredReading): the shelf's
  // selection (held first) or the featured book in view; Space again closes it. A held key does nothing more; a focused
  // control or field keeps its own Space. Without WebGL there is no book to open.
  const spaceHeld = useRef(false);
  useEffect(() => {
    if (noWebgl || detail.open != null) return;
    const key = (event: KeyboardEvent) => {
      if (shortcutYields(event)) return;
      if ((event.key !== " " && event.key !== "Spacebar") || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.repeat) { if (spaceHeld.current) event.preventDefault(); return; }
      spaceHeld.current = false;
      const target = event.target as HTMLElement | null;
      if (target?.closest("a, button, input, textarea, select, [contenteditable], [role=button], [role=option]") || cartOwnsInput()) return;
      if (look.open) { if (look.home) { event.preventDefault(); look.close(); } return; }
      const index = onShelf ? (hub.spineSelectionLiveRef.current as { to?: number } | null)?.to : active;
      if (index == null || index < 0) return;
      event.preventDefault();
      if (onShelf) hold.holdSpineSelection();
      spaceHeld.current = true;
      look.openOnHome(index);
    };
    window.addEventListener("keydown", key, { passive: false });
    return () => window.removeEventListener("keydown", key);
  }, [noWebgl, detail.open, look, onShelf, active, hub, hold]);
  // Their bookmark keys C (the cart, their toggle `c5`) and ~ (home, their `pP`): one bubble listener with their guard
  // (pages/index.tsx:3816-3872): no Cmd, Ctrl or Alt (Shift is fine), nothing already handled, not in a field; a held
  // key does nothing more. C over an open book's details loads the cart's page, as the site's cart links do there
  // (theirs slides the cart over the details). ~ closes the reading, the details and the cart, waits for them to settle
  // (at most 2.5 s, as theirs; a wheel or touch gives up), then glides to the first featured book.
  const commandKeys = useRef<{ cart: () => void; home: () => void } | null>(null);
  const homeWait = useRef({ frame: 0 }), detailUp = useRef(false);
  useEffect(() => {
    detailUp.current = detail.open != null;
    commandKeys.current = {
      cart: () => {
        if (cart.modeRef.current) { route.toggleCart(); return; }
        // Closing the reading puts its base address back first, so the cart's way back is /shop/editions, not the spread.
        if (look.open && look.home) { look.close(); spreadAddress.settle(); }
        if (!cartPanel || detail.open != null) { navigate.push("/shop/cart"); return; }
        route.toggleCart();
      },
      home: () => {
        if (look.open && look.home) look.close();
        if (detail.open != null) detail.closeBook();
        if (cart.modeRef.current) closeCart();
        cancelAnimationFrame(homeWait.current.frame);
        const since = performance.now();
        const wait = () => {
          const settling = detailUp.current || cart.modeRef.current || cart.phaseRef.current !== "idle";
          if (settling && performance.now() - since < 2500) { homeWait.current.frame = requestAnimationFrame(wait); return; }
          homeWait.current.frame = 0;
          const { scrollTo: glide, bookY: top } = motion.current;
          glide(top(0), stepMs(top(0)));
        };
        homeWait.current.frame = requestAnimationFrame(wait);
      },
    };
  });
  useEffect(() => {
    const wait = homeWait.current;
    const key = (event: KeyboardEvent) => {
      if (shortcutYields(event)) return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      const target = event.target as HTMLElement | null, tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) return;
      const name = event.key.toLowerCase();
      if (name !== "c" && name !== "~") return;
      event.preventDefault();
      if (event.repeat) return;
      if (name === "c") commandKeys.current?.cart(); else commandKeys.current?.home();
    };
    const giveUp = () => { cancelAnimationFrame(wait.frame); wait.frame = 0; };
    window.addEventListener("keydown", key);
    window.addEventListener("wheel", giveUp, { passive: true });
    window.addEventListener("touchstart", giveUp, { passive: true });
    return () => {
      giveUp();
      window.removeEventListener("keydown", key);
      window.removeEventListener("wheel", giveUp); window.removeEventListener("touchstart", giveUp);
    };
  }, []);
  // A phone's rail fades as an open starts, not when the details arrive (their `dO`: `ah && ds != null`, 06w9:13545).
  useEffect(() => { openRef.current = (index: number) => {
    if (items[index]?.details && detail.openBook(index)) return;
    const item = items[index]; if (item) navigate.push(item.href);
  }; });

  // Idle auto-advance (06w9:14528-14582, 14912-14925): from 1.5 s after mount, once the hero intro has settled (checked
  // every 120 ms), one book down every 3 s, counted from the start of the last glide (1 s; 1.83 s into the shelf). A
  // wheel or touch stops the next glides but not the one in flight: theirs runs it to the end on its own token
  // (`lo`), which only opening a book bumps. Measured on stripe.press: first glide 5.9 s after load, 2.0 s pauses.
  // An open look-inside stands it down too: theirs moves the address to /book/<id>/page/<n> and the timer only runs
  // on "/" (14540-14552); ours keeps /shop/editions, so it reads the open pages instead (measured: theirs holds y while open).
  useEffect(() => {
    let timer = 0, stopped = false;
    const stop = () => { stopped = true; window.clearTimeout(timer); };
    // While it glides, a scroll more than 50 px off its own line (a hand on the page) stops the glides after it.
    const glide = (target: number, ms: number) => {
      const from = window.scrollY, start = performance.now();
      gliding.current = { at: from };
      const step = (now: number) => {
        if (held.current || lookOpen.current) { gliding.current = null; return; }
        const t = Math.min(1, (now - start) / ms), y = from + (target - from) * (0.5 - 0.5 * Math.cos(Math.PI * t));
        gliding.current = { at: y };
        window.scrollTo(0, y);
        if (t < 1) requestAnimationFrame(step); else gliding.current = null;
      };
      requestAnimationFrame(step);
    };
    const drift = () => { const g = gliding.current; if (g && Math.abs(window.scrollY - g.at) > 50) stop(); };
    window.addEventListener("scroll", drift, { passive: true });
    const arm = (delay: number) => {
      timer = window.setTimeout(() => {
        if (stopped || idleOff.current) return;
        if (held.current || lookOpen.current) { arm(3000); return; }
        const index = catalogue.a(Math.round(hub.scrollProgressDirectLiveRef.current as number));
        if (index == null || index >= catalogue.t) return;
        const move = motion.current;
        if (index >= J) glide(move.shelfY(), 1833); else glide(move.bookY(index + 1), 1000);
        arm(3000);
      }, delay);
    };
    const wait = () => {
      timer = window.setTimeout(() => {
        if (stopped) return;
        if (!hub.heroIntroSettledLiveRef.current) { wait(); return; }
        arm(3000);
      }, 120);
    };
    timer = window.setTimeout(wait, 1500 - 120);
    // Theirs stops on wheel and touchmove only (a press or key elsewhere scrolls the page, which the drift check sees).
    const events = ["wheel", "touchmove"] as const;
    events.forEach((event) => window.addEventListener(event, stop, { passive: true }));
    return () => { stop(); gliding.current = null; window.removeEventListener("scroll", drift); events.forEach((event) => window.removeEventListener(event, stop)); };
  }, [catalogue, hub, J]);

  // Their gesture scopes (06w9:16955-16998): on the stack a vertical step moves one book and → opens it; on the shelf
  // horizontal wheel, drag, swipe and arrows move the row, and vertical leaves it.
  const activeRef = useRef(active);
  useEffect(() => { activeRef.current = active; }, [active]);
  useEffect(() => {
    const uninstall = router.e();
    const open = (index: number) => openRef.current(index);
    const featuredScope = router.v("featured", {
      acceptsGesture: false,
      horizontal: (step: number) => { if (step === 1 && !lookOpen.current) open(activeRef.current); },
      vertical: (step: number) => {
        if (lookOpen.current) return true;
        const move = motion.current, current = activeRef.current, next = current + step;
        if (next >= catalogue.t) move.scrollTo(move.shelfY(), 1833);
        else if (next >= 0) move.scrollTo(move.bookY(next), stepMs(move.bookY(next)));
        else return false;
        return true;
      },
    });
    const shelfScope = router.v("shelf", {
      horizontal: (step: number, options?: { repeat?: boolean }) => hub.stepSpineSelection(step, count, { repeat: options?.repeat }),
      drag: { begin: hub.beginSpineDrag, move: hub.moveSpineDrag, end: hub.endSpineDrag },
      vertical: (step: number) => {
        const move = motion.current;
        if (step === -1) move.scrollTo(move.bookY(J), stepMs(move.bookY(J))); else move.scrollTo(geo.current.total, 1000);
      },
    });
    return () => { featuredScope(); shelfScope(); if (typeof uninstall === "function") uninstall(); };
  }, [router, hub, catalogue, count, items, navigate, J]);

  // Their BookStack reads the books from its prop; ours are also their catalogue now (change 7): the same list.
  // A product's address opens with its details already up, so the scene skips its intro (theirs: skipIntro for a book
  // address, 06w9:13210, 17840); otherwise the open book would reset and fly in beside its column a second later.
  const skipIntro = useRef(Boolean(initialOpen)).current;
  // Once the detail state itself is open, the landing has done its job (closing must not fall back to it).
  useEffect(() => { if (detail.open != null) setLanding(null); }, [detail.open]);
  // The site footer is showing (their `l4`, footer progress past 0.001; ours, the page's end marker in the window,
  // footer-visibility.tsx): their canvas lifts from 10300 to 20100, over the page's own chrome, and the scene gets it as
  // `footerInView` (recovered/factory-10174.tsx:22). The page cover already stacks the scene over the footer itself.
  // An open product keeps its reading content above the scene all the way to the end.
  const footerRevealed = useFooterReveal((state) => state.revealed);
  const footerInView = footerRevealed && detail.open == null;
  const fadeReadingScene = footerRevealed && detail.open != null;
  const lookProps = look.sceneProps, lookHome = look.home && look.homeIndex != null ? look.homeIndex : null;
  const stageIndex = lookHome ?? (detail.open != null ? (sceneIndex ?? detail.open) : active);
  // The cart's add and remove motion (their cart-motion hook, 06w9:621355-622500): the add row starts a fly of its book
  // into the stack before it adds; outside the cart, the stage's book leaving the cart (its count falling to 0 while it
  // stays the stage's book) sends it off. Both are counters the scene watches, with the book they apply to.
  const [flight, setFlight] = useState({ trigger: 0, index: 0 });
  const flyFor = useCallback((productID: string) => {
    const book = bookOf(items, productID), index = items.findIndex((entry) => entry.id === book);
    if (index >= 0) setFlight((current) => ({ trigger: current.trigger + 1, index }));
  }, [items]);
  // The stage book's removal (use-stack-removal.tsx). Its source is the column's lines, or the browser's cart for the
  // shop's viewer; while that viewer is unknown there is no source, so a recheck never reads as a removal.
  const quantitySource = panelQuantities ? "lines" : viewer === undefined ? null : "browser:" + (viewer ?? "signed-out");
  const removal = useStackRemoval({ cartMode: cart.cartMode, stageIndex, stageID: items[stageIndex]?.id,
    count: items[stageIndex]?.id ? (cartQuantities[items[stageIndex].id] ?? 0) : 0, source: quantitySource });
  // A book under the pointer shows the site cursor's hover, as a pointer would (owner, 30 Nov: hover activation wherever
  // the cursor would have been a pointer). The scene reports it through BookStack's onBookHoverChange; this only sets and
  // clears its own hover, so a control's state is left alone.
  const cursorStore = useContext(CurContext);
  const onBookHoverChange = useCallback((hovered: boolean) => {
    const state = cursorStore?.getState();
    if (!state) return;
    if (hovered) { if (state.cursorState === null) state.setCursorState("FOCUS"); }
    else if (state.cursorState === "FOCUS") state.setCursorState(null);
  }, [cursorStore]);
  const sceneProps = useMemo(() => ({ skipIntro, ...lookProps, onBookHoverChange,
    books: (window as unknown as { __SPBOOKS: unknown }).__SPBOOKS, scrollProgress: committed, scrollProgressLiveRef: progressRef,
    activeBookIndex: stageIndex, stackMode: "browse", onBookOpen: (index: number) => openRef.current(index),
    // Their `isDetailOpen: tx || iv` and `detailBookIndex: iv ? nI : uK`: the home's open book is posed as a detail book.
    isDetailOpen: (detail.open ?? landing ?? lookHome) != null,
    detailBookIndex: lookHome ?? (detail.open != null || landing != null ? (sceneIndex ?? detail.open ?? landing) : -1),
    // The cart mode (their props to BookStack in cart mode, 06w9): the stack's blend and slides, the entry and its clock,
    // the motion ref the scene reads every frame, and the quantities it stacks.
    ...(cart.cartMode || cart.phase !== "idle" ? {
      stackMode: "cart", cartLayoutBlend: cart.layoutBlend, cartNonCartSlideBlend: cart.nonCartSlide, cartStackExitProgress: cart.stackExit,
      cartShelfSlideProgress: cart.shelfSlide, cartReturning: cart.phase === "toBrowse", cartTransitioning: cart.phase !== "idle",
      cartEntry: cart.entry, cartPanelOpen: cart.panelOpen, veilNonCartBooks: cartVeil,
    } : {}),
    cartMotionRef: cart.motion, cartEntryClockRef: cart.clock, onCartMotionRest: cart.settle,
    cartQuantitiesByBookId: cartQuantities, quantities: cartQuantities,
    cartFlyTrigger: flight.trigger, cartFlyBookIndex: flight.index, cartRemoveTrigger: removal.trigger, cartRemoveBookIndex: removal.index,
    // The open book's screen rect for the highlighter (their getPencilBookRect, 06w9: the home's or the details' book,
    // from the live rect map, module 50883); with it the scene draws strokes onto the page it is pointed at.
    magnifierActive: magnifying, footerInView,
    getPencilBookRect: () => {
      const rect = bookRects.current.get(lookHome ?? detail.open ?? -1);
      return rect ? { left: rect.leftPx, top: rect.topPx, width: rect.widthPx, height: rect.heightPx } : null;
    },
  }), [skipIntro, onBookHoverChange, bookRects, magnifying, footerInView, lookProps, lookHome, stageIndex, flight, removal, committed, active, detail.open, landing, sceneIndex, cart.cartMode, cart.phase, cart.layoutBlend,
    cart.nonCartSlide, cart.stackExit, cart.shelfSlide, cart.entry, cart.panelOpen, cart.motion, cart.clock, cart.settle, cartVeil, cartQuantities]);

  // The spine row seats against, and lifts out ahead of, the section after the shelf (their #home-section-films, read
  // through homeWebsitesSectionElLiveRef); without one the scene treats the row as already gone. Theirs places that
  // section by the seat, not by the stack's end (their content top `l_ − lY`, 06w9:11674-11694, 18117): with the seat
  // locked, at the seat's scroll plus 0.3 of a screen, the seated row's bottom and their 135 px gap; before it locks,
  // a screen below the seat's 0.15 lift; on a phone, a screen below a fifth of the shelf. So the row has barely seated
  // when the section comes up and lifts it (measured on stripe.press: their section sits at 4524 px, the formula
  // gives 4524; ours stood 1,500 px further down, leaving the shelf still for a whole screen and more).
  const next = useRef<HTMLElement>(null);
  const sectionTop = useMemo(() => () => next.current?.getBoundingClientRect().top ?? null, []);
  useEffect(() => { hub.homeWebsitesSectionElLiveRef.current = next.current; return () => { hub.homeWebsitesSectionElLiveRef.current = null; }; }, [hub]);
  const nextTop = useMemo(() => {
    const { extents, starts, lvh, mobile, total } = geometry;
    const at = (progress: number) => { const segment = Math.floor(progress); return (starts[segment] ?? total) + (progress - segment) * (extents[segment] ?? 0); };
    if (seatBottom != null) return Math.round(at(seats.d(mobile)) + 0.3 * lvh + seatBottom + hub.SPINE_ROW_WEBSITES_GAP_PX);
    if (!mobile) return Math.round(at(seats.h(0.15, false)) + lvh);
    return Math.round((starts[K] ?? total) + 0.2 * (extents[K] ?? 0) + lvh);
  }, [geometry, seatBottom, seats, hub, K]);

  // The title rail's fade, written straight onto the rail as --rail-fade (no React state: it changes every scroll frame).
  // Two inputs are sampled on scroll: how far the rising row covers the titles (their header sampler's `rowOverTitles`,
  // 06w9:11870-11895: the rail's share under the row's top at the lift the next section gives it; −1 while the seat isn't
  // locked; without WebGL it's the 2D row's rise over its seat, `rD.f`, module 44870, written by no-webgl-spine-row.tsx),
  // and how far the pinned footer has risen (their footerProgressLiveRef, 06w9:14839: 0 at the page's end, 1 with the
  // whole footer in view). The rail fades by max(footer, rowOver / 2) (their footerFade), at every width; before the row
  // locks, by the committed progress past the featured books; not at all while a book is open.
  const railFade = useRef({ rowOver: -1, footer: 0, open: landing != null, committed: landing ?? 0, written: Number.NaN });
  const writeRailFade = useCallback(() => {
    const state = railFade.current, rail = titles.current;
    const fade = state.open ? 0 : Math.max(state.footer, state.rowOver >= 0 ? 0.5 * state.rowOver : Math.max(0, Math.min(1, (state.committed - K - 0.2) / 0.3)));
    if (!rail || fade === state.written) return;
    state.written = fade; rail.style.setProperty("--rail-fade", String(fade));
  }, [K]);
  useLayoutEffect(() => {
    railFade.current.open = detail.open != null; railFade.current.committed = committed;
    writeRailFade();
  }, [detail.open, committed, writeRailFade]);
  useEffect(() => {
    let frame = 0;
    const sample = () => {
      frame = 0;
      const geom = hub.spineRowSeatGeomLiveRef.current as { valid?: boolean; lock?: boolean } | null;
      const rail = titles.current, section = next.current;
      let over = -1;
      const flat = flatRow();
      if (flat && flat.seatScrollY != null && rail) {
        const box = rail.getBoundingClientRect();
        over = box.height < 1 ? 0 : Math.max(0, Math.min(1, -flat.dyPx / box.height));
      } else if (geom?.valid && geom.lock && rail && section) {
        const lift = hub.spineRowLiftForWebsitesTop(section.getBoundingClientRect().top), box = rail.getBoundingClientRect();
        over = lift <= 0 || box.height < 1 ? 0 : Math.max(0, Math.min(1, (box.bottom - hub.spineRowTopPxAtLift(lift)) / box.height));
      }
      const end = useFooterReveal.getState().pageEnd, span = document.documentElement.scrollHeight - end;
      const footer = Number.isFinite(end) && span > 1 ? Math.max(0, Math.min(1, (window.scrollY + window.innerHeight - end) / span)) : 0;
      railFade.current.rowOver = over; railFade.current.footer = footer;
      writeRailFade();
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(sample); };
    sample();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", request); window.removeEventListener("resize", request); };
  }, [hub, writeRailFade]);

  // On the shelf the rail names the selected spine (their rail follows the spine selection there). While the selection
  // is settled the active title also stands over the face-out book, 2.5vw left of its centre (their `getActiveBookRect`,
  // 06w9:17748, read once per settle in 21ix's coverflow loop: centerPx + j(width)); at the row's ends, where the row
  // stops sliding, that is off-centre. Otherwise it is centred as on the stack.
  const [selected, setSelected] = useState<number | null>(null);
  const [anchor, setAnchor] = useState<number | null>(null);
  useEffect(() => {
    if (!onShelf) { setSelected(null); setAnchor(null); return; }
    // Reads the scene's refs every frame but only sets state when the selection or its settle changes, so a still shelf
    // doesn't re-render the page.
    let frame = 0, key = "", last: number | null = null, unsettled = false;
    const follow = () => {
      const selection = hub.spineSelectionLiveRef.current as { to?: number; settled?: boolean } | null;
      const settled = hub.spineSelectedSettledLiveRef.current as { valid: boolean; to: number; nonce: number; centerPx: number };
      const to = selection?.to;
      if (typeof to === "number" && to !== last) { last = to; setSelected(to); }
      if (!selection?.settled || !settled.valid || settled.to !== to) { if (!unsettled) { unsettled = true; key = ""; setAnchor(null); } }
      else if (key !== to + "|" + settled.nonce) {
        unsettled = false;
        key = to + "|" + settled.nonce;
        setAnchor(Math.round(settled.centerPx - 0.025 * window.innerWidth));
      }
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [onShelf, hub]);

  const item = items[active] ?? items[0];
  const readingOpen = detail.open != null;
  const phoneDetail = geometry.mobile && readingOpen && !detail.leaving;
  // While reading, the page is the stack of every book's details (their sections, then half a screen); otherwise the
  // home's own scroll.
  const readingHeight = READING_RUN_ON ? reading.layout.total + Math.round(geometry.lvh / 2) : reading.documentHeight;
  return <CartFlyContext value={flyFor}><EditionFinishSwaps vendored={vendored} enabled={!noWebgl} items={items} /><div ref={page} data-shop-root="" className="group/shop relative overflow-x-clip" style={{ "--shop-shift": geometry.shift + "px", "--shop-drop": geometry.drop + "px", "--detail-top": DETAIL_TOP + "px" } as CSSProperties}>
    <CartBehind open={cart.cartMode} art={items[active]?.stageArt} cardTop={geometry.top} />
    {/* Without WebGL the cart's books are images (theirs: NoWebglCartStack, desktop only). */}
    {cart.cartMode && noWebgl && !geometry.mobile && <div className="contents group-data-[cart-concealed]/shop:invisible">
      <NoWebglCartStack ids={itemIds} quantities={cartQuantities} cardTop={geometry.top} /></div>}
    {cartPanel && <CartColumn open={cart.cartMode} shown={cart.panelOpen} back={labels.toShelf} onBack={backToShelf} onLines={setPanelQuantities} onConceal={concealCart}>{cartPanel}</CartColumn>}
    {/* The browse layer: the scene stays mounted, but takes no input while the cart owns it. */}
    <div inert={cart.cartMode} className="contents">
    <div aria-hidden="true" className="h-(--page-height)" style={{ "--page-height": (readingOpen ? readingHeight : Math.max(0, nextTop)) + "px" } as CSSProperties} />
    {/* The section after the shelf (their Multimedia's place): the event the editions are tied to, linking to its page
        (owner, 29 Nov: "say something about the event, and then a small link … to view the details"). Every word about the
        event is read from Payload (owner, 29 Nov: "Don't ever statically put in anything about the event"); without one the
        section stays empty. At least a screen tall, so the page scrolls on until its top passes the window's: their row
        lift (spineRowLiftForWebsitesTop) only takes the row fully off once the section's top is ~100 px from the window's
        (G5). Its top is the anchor the seat and the lift read: nothing may go above it inside it, so the content sits at
        its foot, under the lifted row. */}
    <section ref={next} aria-labelledby={event ? "shop-event-title" : undefined} aria-hidden={event ? undefined : true} className={cn("relative min-h-lvh w-screen", readingOpen && !READING_RUN_ON && "hidden")}>
      {event && <div className="flex min-h-lvh flex-col justify-end gap-6 px-4 pt-[35vh] pb-20 max-[900px]:pb-28">
        {event.kicker && <p className="text-[11px] uppercase leading-4 tracking-[0.06em] text-muted-foreground">[ {event.kicker} ]</p>}
        <div className="grid grid-cols-12 items-end gap-x-4 gap-y-6 border-t border-dotted border-foreground/45 pt-6">
          <h2 id="shop-event-title" className="col-span-12 font-display text-[length:calc(40px+32*(100vw-375px)/1353)] leading-[1.04] font-medium tracking-[-0.1rem] text-balance text-foreground [overflow-wrap:anywhere] min-[900px]:col-span-7">
            {event.title}</h2>
          <div className="col-span-12 flex flex-col items-start gap-3 text-[15px] leading-[1.4] min-[900px]:col-span-4 min-[900px]:col-start-9">
            <p className="tabular-nums text-foreground">{event.when}{event.venue && <><br />{event.venue}</>}</p>
            {(event.blurb ?? event.brief) && <p className="whitespace-pre-line text-pretty text-muted-foreground">{event.blurb ?? event.brief}</p>}
            <Link href={event.href} className="group/focus -ml-1 inline-flex min-h-11 items-center px-1 text-xs uppercase tracking-[-0.02em] text-foreground transition-opacity hover:opacity-70">
              <FocusShape>{labels.eventLink} [+]</FocusShape></Link>
          </div>
        </div>
      </div>}
    </section>
    <div inert={fadeReadingScene} className={cn("transition-opacity duration-200", fadeReadingScene && "pointer-events-none opacity-0")}>
    <Cards narrow={readingOpen && !detail.leaving} items={items} featured={catalogue.t} geometry={geometry} progressRef={cardsRef} listeners={listeners} reading={held} J={J}
      hub={hub} openRef={openIndex} progressAt={progressAt} />
    {noWebgl ? (
      // Without WebGL their page draws the books as pre-rendered images (06w9:17921-17935): the hero layer instead of
      // BookStack, the 2D spine row instead of the 3D shelf. In their own stacking layer, as the scene is.
      <div className={cn("relative isolate", footerInView ? "z-[20100]" : "z-10")}>
        <NoWebglBookLayer vendored={vendored} books={flatBooks} detailOpen={detail.open != null}
          detailBookIndex={detail.open != null ? (sceneIndex ?? detail.open) : null} stackDetailOpen={detail.open != null || look.open}
          hidden={look.open} isMobile={geometry.mobile} raised={footerInView} onBookOpen={(index) => openRef.current(index)}
          onFirstBookReady={() => undefined} onBookDragStart={() => { idleOff.current = true; }} onBookDragEnd={() => undefined}
          openLabel={(title) => labels.openTitle.replace("{title}", title)} />
        <NoWebglSpineRow vendored={vendored} books={flatBooks} hidden={detail.open != null || look.open}
          onBookOpen={(index) => openRef.current(index)} labels={{ open: labels.openTitle, show: labels.showOnShelf }} />
      </div>
    ) : <StripeScene vendored={vendored} props={sceneProps} onFailure={onSceneFailure}
      className={cn("pointer-events-none fixed inset-0 isolate", footerInView ? "z-[20100]" : "z-10", cart.cartMode && "group-data-[cart-concealed]/shop:invisible")} />}
    </div>
    {/* On a phone the return link takes the label's place while a book is open (their Nav__FeaturedSlot: the label slides
        −10 px and fades, the link comes in from +10 px 100 ms later, 300 ms each). */}
    <div data-themed="color" style={{ opacity: "var(--cart-page-opacity, 1)" }} className="fixed top-[calc(53px+var(--shop-shift,0px))] left-4 z-20 grid text-[11px] uppercase leading-4 tracking-[0.06em] text-muted-foreground">
      <p className={cn("pointer-events-none col-start-1 row-start-1 transition-[opacity,translate] duration-300 ease-[ease]", phoneDetail ? "-translate-x-2.5 opacity-0" : "delay-100")}>
        {/* Theirs reads the label from the first section at the nav (header.sampler, 06w9:11821-11922); with details open
            no section is there, so it shows the default (traced 26 Nov). */}
        [ {onShelf && detail.open == null ? labels.shelf : labels.featured} ]
      </p>
      <Button variant="bare" type="button" tabIndex={phoneDetail ? 0 : -1} aria-hidden={!phoneDetail} onClick={() => detail.closeBook()}
        className={cn("group/focus col-start-1 row-start-1 -my-3.5 inline-flex min-h-11 min-w-11 items-center self-start text-left uppercase transition-[opacity,translate,color] duration-300 ease-[ease] hover:text-foreground",
          phoneDetail ? "pointer-events-auto delay-100" : "pointer-events-none translate-x-2.5 opacity-0")}>
        <FocusShape className="inline-flex items-center"><ArrowLeftIcon aria-hidden="true" className="mr-1.5 size-3.5" />{labels.toShelf}</FocusShape>
      </Button>
    </div>
    <TitleRail railRef={titles} label={labels.titles} titles={items.map((entry) => entry.title)} refunds={items.map((entry) => entry.refund)} active={detail.open ?? selected ?? railIndex}
      shelf={committed >= J}
      detail={detail.shifted} anchor={detail.open != null ? null : anchor}
      hidden={fadeReadingScene || phoneDetail || (geometry.mobile && detail.pending != null)}
      onPick={(index) => detail.open != null ? openRef.current(index) : index < catalogue.t ? scrollTo(bookY(index), stepMs(bookY(index))) : scrollTo(shelfY(), 1833)} />
    {item && <ViewDetails href={item.href} label={labels.viewDetails} onOpen={() => openRef.current(active)}
      // In the details: shown until the book is opened there (the reading bar and its own close take over), never without WebGL.
      hidden={fadeReadingScene || (onShelf && detail.open == null && !look.home) || (detail.open != null && !look.home && (detail.leaving || noWebgl || look.open))}
      inDetail={detail.open != null && !look.home}
      // A stand-in never opens to read, so it has no "Open book" at all.
      book={noWebgl || (items[detail.open ?? active]?.closed && !look.open) ? undefined : { label: look.open ? labels.closeBook : labels.openBook, open: look.open,
        unavailable: look.open || readable(detail.open ?? active) ? undefined : labels.pagesToCome,
        onToggle: () => (look.open ? look.close() : detail.open != null ? look.openInDetail() : look.openOnHome(active)) }} />}
    {/* The peek pill (their "+ Open book +", left 30 %): while the open book in the details is hovered, or the pill is.
      * Without WebGL there is no open book, so theirs leaves out the pill and the corner's "Open book" (06w9:17936, 18224). */}
    {!noWebgl && <OpenBookPill label={labels.openBook} shown={detail.open != null && readable(detail.open) && !detail.leaving && !look.open && (look.peek || look.pillHover)}
      onHover={look.setPillHover} onOpen={() => { look.setPillHover(false); look.openInDetail(); }} />}
    {!noWebgl && <OpenBookPill closing centred={look.home} label={labels.closeBook}
      shown={look.open && (look.page <= 0 || look.page >= Math.ceil(scenePageCount(items[lookHome ?? detail.open ?? 0]?.pages, items[lookHome ?? detail.open ?? 0]?.pageCount) / 2))} onOpen={look.close} />}
    {/* On the shelf, over the face-out book: the pills on desktop, the pager on a phone (their HomeBookCornerButtons and
        CoverflowPager, 06w9:17969-18042), while nothing is open. */}
    {!geometry.mobile && <ShelfPills shown={onShelf && detail.open == null && !look.open} hub={hub as unknown as ShelfHub} rects={bookRects}
      labels={{ details: labels.viewDetails, openBook: labels.openBook, pagesToCome: labels.pagesToCome }} onDetails={(index) => openRef.current(index)}
      openBookReadable={readable} openBookShown={(index) => !items[index]?.closed} onOpenBook={noWebgl ? undefined : (index) => look.openOnHome(index)} />}
    {geometry.mobile && <ShelfPager shown={onShelf && detail.open == null && !look.open} hub={hub as unknown as ShelfHub} rects={bookRects} count={count}
      slotOf={slotOf} sectionTop={sectionTop} labels={{ group: labels.shelf, previous: labels.previousProduct, next: labels.nextProduct }} />}
    {/* Out of the way while the cart has the page (their cart panel sits over it). */}
    <LookInsideBar shown={look.open && !cart.cartMode} wide={look.home} page={look.page} link={spreadAddress.address}
      folios={sceneFolios(items[lookHome ?? detail.open ?? 0]?.pages, items[lookHome ?? detail.open ?? 0]?.pageCount, items[lookHome ?? detail.open ?? 0]?.romanCount)}
      leaves={Math.ceil(scenePageCount(items[lookHome ?? detail.open ?? 0]?.pages, items[lookHome ?? detail.open ?? 0]?.pageCount) / 2)} labels={labels}
      onBack={() => look.turnBy(-1, Math.ceil(scenePageCount(items[lookHome ?? detail.open ?? 0]?.pages, items[lookHome ?? detail.open ?? 0]?.pageCount) / 2))}
      onForward={() => look.turnBy(1, Math.ceil(scenePageCount(items[lookHome ?? detail.open ?? 0]?.pages, items[lookHome ?? detail.open ?? 0]?.pageCount) / 2))}
      highlighter={noWebgl ? undefined : { active: pen, onPick: (color) => { pencil.C(color); readPen(); } }}
      magnifier={noWebgl ? undefined : { active: magnifierOn, onToggle: toggleMagnifier, on: labels.magnifierOn, off: labels.magnifierOff }}
      measure={{ exit: () => look.home ? 0 : Number(hub.detailPraiseExitProgressLiveRef.current) || 0,
        canvasHeight: () => scroll.$(window.innerHeight, scroll.p(window.innerWidth)) }}
      onClose={look.close} />
    {/* The card's corner lens (pages__FloatingMagnifier, the card's cornerControl, 1jyk:117-121): 42 px in from the card's
        right edge and 4 px under its top, following the card as the details narrow it; out of the way on the shelf. */}
    {!noWebgl && !fadeReadingScene && <Button variant="bare" type="button" aria-pressed={magnifierOn} aria-label={magnifierOn ? labels.magnifierOff : labels.magnifierOn}
      // Faded out (the shelf, an open book, the cart) means out of reach too: no focus and no hit (Review-B HOLD).
      tabIndex={lensHidden ? -1 : 0} aria-hidden={lensHidden || undefined} inert={lensHidden} onClick={(event) => { event.stopPropagation(); toggleMagnifier(); }}
      style={{ top: geometry.top + 4 }}
      className={cn("group/focus group/mag fixed z-20 flex size-9 items-center justify-center text-foreground right-[calc(1rem+6px)] transition-[translate,opacity] duration-300 max-[900px]:hidden pointer-coarse:hidden",
        detail.open != null && "-translate-x-[calc(0.4*(100vw-2rem))]",
        lensHidden ? "pointer-events-none opacity-0" : "opacity-100")}>
      <FocusShape><MagnifierGlyph active={magnifierOn} className="block size-[17px]" /></FocusShape>
    </Button>}
    <PaperOverlays />
    <SafariEdgeTints />
    <DetailStack shown={readingOpen && !detail.leaving} height={readingOpen ? readingHeight : 0} toShelf={labels.toShelf} onClose={() => detail.closeBook()}
      sheen={detail.open != null ? sheenOf(items[detail.open]) : null}>
      {readingOpen && items.map((entry, index) => <DetailSlot key={entry.id} index={index} top={(reading.layout.tops[index] ?? 0) - reading.detailOffset}
        active={READING_RUN_ON || index === detail.open}
        onMeasured={reading.measured} anchors={reading.anchors}
        sheen={sheenOf(entry)} end={<EndLinks items={items} index={index} labels={labels}
          onOpen={(next) => openRef.current(next)} onShelf={() => detail.closeBook()} />}>
        {entry.details}</DetailSlot>)}
    </DetailStack>
    </div>
  </div></CartFlyContext>;
}

/**
 * The art cards (BackgroundScene, 1jyk:291-622): one canvas-sized card per featured book in a column, 16 px apart (8 on
 * a phone), sliding with the locked progress, so a book's hold is its card's pause; the photo counter-moves 70 % and
 * zooms to ~1.06 one book away; the last card lifts out as the shelf arrives. Written per scroll, outside React.
 */
function Cards({ narrow, items, featured, geometry, progressRef, listeners, reading, J, hub, openRef, progressAt }: {
  /** Details open: the card narrows to 60 % of its box on desktop (theirs, never on a phone). */
  narrow: boolean; items: Item[]; featured: number; geometry: Geometry;
  progressRef: { current: number }; listeners: { current: Set<() => void> };
  /** True while reading: the cards follow the reading progress (the last card does not lift away). */
  reading: { current: boolean }; J: number;
  /** The scene's refs (a phone's card exits) and the open book. */
  hub: Vendored["hub"]; openRef: { current: number | null };
  /** The locked progress at a scroll offset while browsing: each card's path for its compositor carry. */
  progressAt: (scrollY: number) => number }) {
  const plates = useRef<(HTMLDivElement | null)[]>([]), photos = useRef<(HTMLImageElement | null)[]>([]);
  // Each card and photo rides the scroll on the compositor between writes (their carry/photoCarry, 1jyk:230-231, 534-546).
  const carries = useRef<{ plate: ScrollCarry; photo: ScrollCarry }[]>([]);
  const [shown, setShown] = useState(false);
  useEffect(() => { const timer = window.setTimeout(() => setShown(true), 50); return () => window.clearTimeout(timer); }, []);
  useEffect(() => {
    const { height, mobile } = geometry, set = listeners.current, box = height - (mobile ? 25 : CARD_INSET_BOTTOM);
    // A phone (0wim:331-470): 8 px apart while browsing, 16 in the details; there each card leaves upward with its book's
    // card exit, linearly (1.3 cards plus the gap at 1), books already read fully gone; during the carry it rides the
    // landing's exit with the open book.
    const exitOf = (index: number) => {
      const open = openRef.current, transition = hub.bookOpenTransitionLiveRef.current as { active?: boolean; returning?: boolean;
        activeProgress?: number; landingExits?: { bg?: number } } | null;
      if (open != null && reading.current) {
        const at = (hub.detailBgExitAtByIndexLiveRef.current as (((y: number) => number) | undefined)[])[index];
        const value = at ? at(window.scrollY) : (hub.detailBgExitByIndexLiveRef.current as (number | undefined)[])[index];
        return value ?? (index < open ? 1 : 0);
      }
      return transition?.active && !transition.returning && transition.landingExits
        ? (transition.landingExits.bg ?? 0) * Math.max(0, Math.min(1, transition.activeProgress ?? 0)) : 0;
    };
    // A phone's gap eases 8 <-> 16 px (exp, tau 0.2 s; 0wim) instead of switching.
    let phoneGap = reading.current ? 16 : 8, last = performance.now();
    const write = () => {
      const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      phoneGap += ((reading.current ? 16 : 8) - phoneGap) * (1 - Math.exp(-dt / 0.2));
      const locked = progressRef.current, gap = mobile ? phoneGap : CARD_GAP;
      const opening = (hub.bookOpenTransitionLiveRef.current as { active?: boolean } | null)?.active === true;
      // Carried only while browsing (theirs: no carry in the details, an open, an exit or a snap), along the card's
      // browsing position: its row slot less the last card's lift, at the progress for each scroll offset.
      const still = reading.current || opening || hub.detailExitAnimatingLiveRef.current === true || Number(hub.backgroundSnapScrollLiveRef.current) > 0;
      const scrollY = window.scrollY;
      const browsing = (index: number, at: number) => (index - at) * (height + gap)
        - (index !== J ? 0 : 1.25 * height * Math.max(0, Math.min(1, (at - J) / (0.35 / 0.6))));
      for (let index = 0; index < featured; index += 1) {
        const plate = plates.current[index], photo = photos.current[index];
        if (!plate) continue;
        // The last featured card (0wim:431-444): while browsing it lifts 1.25 cards as the shelf arrives; in the details
        // it lifts 0.72 of a card over the reading progress past it.
        const lift = index !== J ? 0 : reading.current ? 0.72 * height * Math.max(0, Math.min(1, locked - J))
          : 1.25 * height * Math.max(0, Math.min(1, (locked - J) / (0.35 / 0.6)));
        // The card rises with its details' exit (0wim:446): linear on a phone, smoothstep on desktop.
        const out = exitOf(index), exit = (mobile ? out : out * out * (3 - 2 * out)) * (1.3 * height + gap);
        let y = (index - locked) * (height + gap) - lift - exit;
        // A phone's small overshoot once a card is more than a quarter up (0wim:456, `y += 0.022·max(0, y − 0.5)` in
        // their half-card units).
        if (mobile && (reading.current || opening)) {
          const up = -y / (height / 2);
          if (up > 0.5) y -= 0.022 * (up - 0.5) * (height / 2);
        }
        // The details: the card gives way to its rising slot (their clamp `L`): within 0.35 of a card above the box,
        // its top may not climb above the slot's top + 24 px (16 on desktop), eased out as the slot passes the box's top.
        const tops = hub.detailSectionTopsLiveRef.current as number[] | null, slot = tops?.[index];
        if (reading.current && openRef.current != null && slot != null) {
          const edge = slot - window.scrollY + (mobile ? 24 : 16) - geometry.top, room = 0.35 * box;
          if (edge > -room && y < edge) {
            const n = Math.max(0, Math.min(1, -edge / room)), smooth = n * n * (3 - 2 * n);
            y += (edge - y) * (1 - smooth);
          }
        }
        plate.style.transform = "translate3d(0," + y + "px,0)";
        const c = Math.max(0, Math.min(1, (locked - index + 1) / 2)), e = (0.48 * (1 + Math.cos(2 * Math.PI * c))) / 2;
        if (photo) photo.style.transform = "translate3d(0," + -0.7 * y + "px,0) scale(" + 1 / (0.5 / 2 ** (0.38 * e) + 0.5) + ")";
        const carry = (carries.current[index] ??= { plate: new ScrollCarry(), photo: new ScrollCarry() });
        const path = still ? null : (at: number) => browsing(index, progressAt(at));
        carry.plate.update(plate, y, scrollY, still, path);
        if (photo) carry.photo.update(photo, -0.7 * y, scrollY, still, path && ((at: number) => -0.7 * path(at)));
      }
    };
    write();
    set.add(write);
    // On a phone the carry, the open's 450 ms blend and the gap's ease move the cards without a scroll: they follow every
    // frame there.
    let frame = 0;
    const follow = () => { write(); frame = requestAnimationFrame(follow); };
    if (mobile) frame = requestAnimationFrame(follow);
    return () => { set.delete(write); cancelAnimationFrame(frame); };
  }, [geometry, featured, progressRef, listeners, reading, J, hub, openRef, progressAt]);
  useEffect(() => () => { carries.current.forEach((carry) => { carry.plate.cancel(); carry.photo.cancel(); }); carries.current = []; }, []);
  // The card's box: 8 px off the bottom on desktop, 25 on a phone (theirs, 1jyk:64-77, without the URL-bar terms). With
  // details open on desktop it narrows to 60 % of that box (their CardViewport mask, 1jyk:325-328): in over 480 ms after
  // 100 ms on their ease-in-quad/ease-out-cubic split (sampled into linear()), back over 640 ms easeInOutCubic.
  return <div aria-hidden="true" style={{ top: geometry.top, height: geometry.height - (geometry.mobile ? 25 : CARD_INSET_BOTTOM), opacity: "var(--cart-page-opacity, 1)" }}
    className={cn("pointer-events-none fixed inset-x-4 z-0 overflow-hidden rounded-[8px] transition-[clip-path] max-[900px]:z-[2] max-[900px]:[clip-path:none]",
      narrow ? "[clip-path:inset(0_40%_0_0_round_8px)] delay-100 duration-480 ease-[linear(0,0.008,0.031,0.07,0.125,0.195,0.281,0.383,0.5,0.665,0.789,0.878,0.938,0.974,0.992,0.999,1)]"
        : "[clip-path:inset(0_0_0_0_round_8px)] duration-640 ease-[cubic-bezier(0.65,0,0.35,1)]")}>
    {/* data-bg-index: the no-WebGL hero layer finds the plates by it and follows their translate (theirs, 0jause). */}
    {items.slice(0, featured).map((entry, index) => <div key={entry.id} data-bg-index={index} ref={(plate) => { plates.current[index] = plate; }}
      className={cn("absolute inset-0 overflow-hidden rounded-[8px] bg-muted transition-opacity duration-[450ms] will-change-transform",
        shown ? "opacity-100" : "opacity-0", index === 0 ? "delay-[1100ms]" : "delay-[1600ms]")}>
      {entry.stageArt && (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={(photo) => { photos.current[index] = photo; }} src={entry.stageArt.url} alt={entry.stageArt.alt ?? ""} draggable={false}
          className="absolute inset-0 size-full object-cover will-change-transform" />)}
      {entry.stageArt?.credit && <UnsplashCredit credit={entry.stageArt.credit}
        className="pointer-events-auto absolute top-3 left-3 z-1 rounded-full bg-background/75 px-2 text-foreground/80" />}
    </div>)}
  </div>;
}

/**
 * Easings here are their CSS keywords written as ease-[keyword]: Tailwind's named ease-* utilities and its default
 * transition curve are cubic-bezier(0.4,0,0.2,1) variants, not the CSS keywords (the rail measured front-loaded, G9).
 * The title rail (FeaturedTitleList, 21ix): fixed at 70 px (63 on a phone), every title (three times over) in one line, the active one
 * upright and centred at 47.5 % of the width (500 ms ease-in-out), the rest italic at 0.8; each title's refund rule on a
 * line under it (owner, 25 Nov); the titles fade in 1.2 s after load and fade out as the shelf takes the screen.
 */
function TitleRail({ railRef, label, titles, refunds, active, shelf, detail, anchor, hidden, onPick }: { railRef: Ref<HTMLElement>; label: string; titles: string[];
  /** Each title's refund rule, a line under it. */
  refunds: ReactNode[]; active: number;
  /** Past the featured books: the rail fades with the rising row over 350 ms (theirs: opacity 350 ms ease on the shelf). */
  shelf: boolean;
  detail: boolean;
  /** Where the active title's centre stands while the shelf's selection is settled (px), or null for the usual 47.5vw. */
  anchor: number | null;
  /** A phone's open book: the rail fades out over 300 ms (theirs `footerFade`, no delay). */
  hidden: boolean; onPick: (index: number) => void }) {
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const [shift, setShift] = useState(0), [shown, setShown] = useState(false);
  useEffect(() => { const timer = window.setTimeout(() => setShown(true), 1200); return () => window.clearTimeout(timer); }, []);
  useEffect(() => {
    const place = () => {
      const item = items.current[titles.length + active];
      // Centred at 47.5vw, or 27.5vw over the shifted scene while a book is open (their centerOffsetVw −20), or over the
      // shelf's face-out book.
      const centre = anchor != null && !detail ? anchor : (detail ? 0.275 : 0.475) * window.innerWidth;
      if (item) setShift(centre - 20 - (item.offsetLeft + item.offsetWidth / 2));
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [active, titles, detail, anchor]);
  return <nav ref={railRef} aria-label={label} aria-hidden={hidden || undefined} inert={hidden} style={{ opacity: shown && !hidden ? "calc(var(--cart-page-opacity, 1) * (1 - 2 * var(--rail-fade, 0)))" : 0 }}
    className={cn("pointer-events-none fixed inset-x-0 top-[calc(70px+var(--shop-shift,0px))] z-20 overflow-hidden px-5 pt-5 pb-3 transition-[opacity,clip-path] duration-[1600ms] max-[900px]:top-[calc(63px+var(--shop-shift,0px))]",
      hidden ? "duration-300" : detail ? "[clip-path:inset(0_40%_0_0)] [transition-duration:1600ms,600ms] [transition-timing-function:ease,cubic-bezier(0.16,1,0.3,1)]" : "[clip-path:inset(0_0_0_0)] ease-[ease]",
      shown && shelf && !detail && !hidden && "duration-[350ms]")}>
    <ul style={{ transform: "translateX(" + shift + "px)" }}
      className="relative z-0 flex w-max gap-x-[72px] transition-transform duration-500 ease-[ease-in-out] max-[900px]:gap-x-[30px]">
      {/* Three copies, the middle one active, so the active title always has neighbours on both sides (theirs: 21ix). */}
      {[...titles, ...titles, ...titles].map((title, slot) => { const index = slot % titles.length, middle = slot >= titles.length && slot < 2 * titles.length;
        return <li key={slot} aria-hidden={middle ? undefined : true}>
        <Button variant="bare" data-themed="color" ref={(item) => { items.current[slot] = item; }} type="button" tabIndex={middle ? undefined : -1} onClick={() => onPick(index)}
          data-shelf-return={middle && index === active ? "" : undefined}
          className="pointer-events-auto relative font-display text-[length:calc(40px+16*(100vw-375px)/1353)] leading-[1.12] font-medium tracking-[-0.1rem] whitespace-nowrap text-foreground outline-offset-4 focus-visible:outline-2 max-[900px]:text-[length:calc(44px+17.6*(100vw-375px)/1353)]">
          {/* Theirs (FeaturedTitle): both faces skew from 0 78 %, over 448 ms into the active title and 400 ms out of it. The
              unfocused (italic) face is our palette's muted ink, where theirs is the ink at 0.8 (owner, 27 Nov). */}
          <span className={cn("block origin-[0_78%] italic transition-[opacity,transform] ease-[ease]",
            middle && index === active ? "opacity-0 duration-[448ms] [transform:skewX(9deg)]" : "text-muted-foreground duration-[400ms]")}>{title}</span>
          <span className={cn("absolute inset-0 origin-[0_78%] not-italic transition-[opacity,transform] ease-[ease]",
            middle && index === active ? "opacity-100 duration-[448ms]" : "opacity-0 duration-[400ms] [transform:skewX(-5deg)]")}>{title}</span>
          {refunds[index] && <span className="mt-1 block font-sans text-sm leading-6 font-normal tracking-normal not-italic">{refunds[index]}</span>}
        </Button>
      </li>; })}
    </ul>
    {/* Their TitleBandAbyss pair (21ix:230-280), desktop only: page-coloured plates over the strip, opaque on the outer 8 %
        of each side, so the clipped titles fade out at the edges; the left one stops at the details column while it's open,
        scaled from its left edge rather than resized (its mask is all percentages, so it draws as the narrower plate did). */}
    <div aria-hidden="true" data-themed="background-color" className="pointer-events-none absolute inset-x-0 top-0 bottom-2 z-1 bg-background [mask-image:linear-gradient(270deg,transparent_0%,transparent_92%,#000_100%)] max-[900px]:hidden" />
    <div aria-hidden="true" className={cn("pointer-events-none absolute top-0 bottom-2 left-0 z-1 bg-background [mask-image:linear-gradient(90deg,transparent_0%,transparent_92%,#000_100%)] -right-px origin-left transition-[scale] max-[900px]:hidden",
      detail ? "scale-x-[0.601] duration-[600ms] ease-[cubic-bezier(0.16,1,0.3,1)]" : "duration-[400ms] ease-[cubic-bezier(0.32,0,0.67,0)]")} />
  </nav>;
}

/**
 * The corner (HomeViewDetailsCorner): desktop only, fixed bottom right, in 2 s after load (500 ms): "Open book [+]" (or
 * "Close book [-]" while it is open) and "View details [+]". Raised off the window's edge, and kept while a product's
 * details are open (owner, 29 Nov: "Raise it."; theirs hides it there): beside the details column, with the book toggle
 * only, so a product page always has a visible way to open its book.
 * It renders at the end of the body in the frame's foot strip (siteLayer.shopCorner): inside the page it sat under the
 * FXFrame band's blur and the closed menu's frame paint, so it was there but unreadable. Hidden while the menu is open.
 */
function ViewDetails({ href, label, hidden, inDetail, onOpen, book }: { href: string; label: string; hidden: boolean; inDetail: boolean;
  onOpen: () => void; book?: { label: string; open: boolean; onToggle: () => void;
    /** Shown beside a disabled "Open book" while the book's pages aren't uploaded. */
    unavailable?: string } }) {
  const [shown, setShown] = useState(false);
  useEffect(() => { const timer = window.setTimeout(() => setShown(true), 2000); return () => window.clearTimeout(timer); }, []);
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const menuOpen = useRPStore((state) => state.navIsOpen);
  if (!mounted) return null;
  // The details column is 40 % of the window (scrollbars are hidden site-wide, so that is 40vw): the corner eases across
  // it by translate, not right. Its show and hide stay on an inner row that snaps, as before.
  return createPortal(<div style={{ zIndex: siteLayer.shopCorner }} className={cn("fixed right-4 bottom-3 transition-[translate] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] max-[900px]:hidden",
    inDetail && "-translate-x-[40vw]")}>
  <div className={cn("flex h-[30px] items-center gap-3 text-foreground pointer-coarse:h-11", shown && !hidden && !menuOpen ? "translate-y-0" : "translate-y-[calc(100%+36px)]")}>
    {book && <>
      {book.unavailable
        ? <Button variant="bare" type="button" disabled className="text-xs uppercase tracking-[-0.02em] opacity-45 cursor-not-allowed pointer-coarse:min-h-11">
            {book.label} · {book.unavailable}</Button>
        : <Button variant="bare" type="button" onPointerDown={(event) => event.stopPropagation()} onClick={book.onToggle}
            className="group/focus text-xs uppercase tracking-[-0.02em] transition-opacity hover:opacity-70 pointer-coarse:min-h-11 pointer-coarse:min-w-11"><FocusShape>{book.label} {book.open ? "[-]" : "[+]"}</FocusShape></Button>}
      {!inDetail && <span aria-hidden="true" className="text-xs">·</span>}
    </>}
    {!inDetail && <Link href={href} onClick={(event) => { if (event.metaKey || event.ctrlKey || event.shiftKey) return; event.preventDefault(); onOpen(); }}
      className="group/focus inline-flex items-center text-xs uppercase tracking-[-0.02em] transition-opacity hover:opacity-70 pointer-coarse:min-h-11 pointer-coarse:min-w-11"><FocusShape>{label} [+]</FocusShape></Link>}
  </div></div>, document.body);
}

/** Their peek pill ("+ Open book +", 06w9:17934-17957): over the open book in the details, at 30 % of the width. */
function OpenBookPill({ label, shown, onHover, onOpen, closing = false, centred = false }: { label: string; shown: boolean;
  onHover?: (hovered: boolean) => void; onOpen: () => void;
  /** Their "- Close book -" twin of the pill (06w9:18049-18055): at the cover or the last page; centred on the home. */
  closing?: boolean; centred?: boolean }) {
  return <Button variant="bare" type="button" tabIndex={shown ? 0 : -1} aria-hidden={!shown} aria-label={closing ? label : undefined}
    onMouseEnter={() => onHover?.(true)} onMouseLeave={() => onHover?.(false)}
    onClick={(event) => { event.stopPropagation(); onOpen(); }}
    className={cn("fixed bottom-[14%] z-30 -translate-x-1/2", centred ? "left-1/2" : "left-[30%]", "rounded-full bg-background px-3 py-1.5 text-xs pointer-coarse:min-h-11 uppercase tracking-[-0.02em] text-foreground transition-opacity duration-300 max-[900px]:hidden outline-offset-2 focus-visible:outline-2 focus-visible:outline-current",
      shown ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0")}>{closing ? <>- {label} -</> : <>+ {label} +</>}</Button>;
}

/**
 * The details stack (DetailPanelBackdrop + BookDetailPanel, 0ckg:145-205; ReturnToShelfWrap 1imu:851-867): the right
 * 40 % of the page, as tall as the reading scroll, sliding in from the right over 600 ms (out over 300 ms), its text
 * from 5vw over 810 ms; every book's details stand in it at their section tops; the return link ("← All products", as
 * the product page's) stays at its top under the site header; Escape and Back close it too.
 */
function DetailStack({ shown, height, toShelf, onClose, sheen, children }: { shown: boolean; height: number; toShelf: string; onClose: () => void;
  /** The open book's foil sheen: the return link and its scrim sit on a band of it, in the slot's dark text. */
  sheen: Sheen | null; children: ReactNode }) {
  // Held to the measured product end, clipped so the other products' panels below it
  // don't extend the page (overflow: clip keeps the sticky return link working).
  // The scrim behind the return link shows only once a book's details reach under it: at rest every product parks its
  // first rule below the link, so nothing is dimmed or cut (owner, 29 Nov: the description looked cut under a short,
  // hard-edged band). Measured per panel, not from the stack's top, because a later product parks at its own section
  // offset with the stack's top far above the screen (Review-B HOLD, 29 Nov). Re-read on scroll, on resize, and when the
  // stack's held height changes (a product opens or the next one takes over).
  const stack = useRef<HTMLElement>(null), bar = useRef<HTMLDivElement>(null), [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const element = stack.current;
    if (!element) return;
    // The link's band: from the window's top down to the link's foot (its bar's bottom), where the scrim is opaque.
    const read = () => { const foot = bar.current?.getBoundingClientRect().bottom ?? 0;
      setScrolled([...element.querySelectorAll<HTMLElement>("[data-detail-panel-index]")].some((panel) => {
        const box = panel.getBoundingClientRect(); return box.top < foot && box.bottom > 0; })); };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => { window.removeEventListener("scroll", read); window.removeEventListener("resize", read); observer.disconnect(); };
  }, []);
  return <aside ref={stack} data-reading-details="" aria-hidden={!shown} inert={!shown} style={{ height }}
    className={cn("absolute top-0 right-0 z-30 w-[40%] rounded-l-[8px] bg-background text-foreground [overflow:clip]",
      // On phones, details sit above both the card and the book (z-10). The clear book window still passes input through.
      "max-[900px]:pointer-events-none max-[900px]:z-[11] max-[900px]:bg-transparent max-[900px]:w-full max-[900px]:rounded-none max-[900px]:translate-x-0 max-[900px]:transition-opacity max-[900px]:duration-300",
      shown ? "translate-x-0 transition-transform duration-600 ease-[cubic-bezier(0.16,1,0.3,1)]" : "translate-x-full transition-transform duration-300 ease-[cubic-bezier(0.32,0,0.67,0)] max-[900px]:opacity-0")}>
    {/* flow-root: the link bar's negative top margin stays inside this box. Without it the margin collapsed through it
        and lifted every product's details 72 px above the card's top edge (owner, 30 Nov: "the product detail layout
        STILL looks wrong"); the slots are placed from this box's top. */}
    <div className={cn("relative flow-root h-full transition-transform duration-[810ms] ease-[ease-out] max-[900px]:translate-x-0", shown ? "translate-x-0" : "translate-x-[5vw]")}>
      {/* In the label row, as theirs ("← [ESC] To home" beside "[ New & featured releases ]", ReturnToShelfWrap): centred on
          the label's line (top calc(53px + shift), 16 px tall). On a phone the link sits in the label's slot instead. Behind
          it, their DetailSlotTopAbyss (46831:34): the page's ground, opaque to the link's foot and fading over 56 px; the
          details scroll under the link and the header instead of through them. */}
      <div ref={bar} className={cn("pointer-events-none sticky top-0 z-10 -mt-[72px] px-6 pt-[calc(45px+var(--shop-shift,0px))] max-[900px]:hidden",
        sheen && "text-foreground [--foreground:var(--noir)] [--muted-foreground:var(--gris-600)]")}>
        {/* Their DetailSlotTopAbyss shape: opaque to the link's foot, then a long fade (56 px), so text passes under it
            softly instead of being sliced at a hard edge. */}
        <div aria-hidden="true" data-themed="background-color" className={cn("absolute inset-x-0 top-0 h-[calc(133px+var(--shop-shift,0px))] [mask-image:linear-gradient(#000_calc(100%-56px),transparent)] transition-opacity duration-300 ease-[ease]",
          sheen ? "overflow-hidden" : "bg-background", scrolled ? "opacity-100" : "opacity-0")}>
          {sheen && <FoilSheen {...sheen} band className="absolute inset-0" />}
        </div>
        <Button variant="bare" type="button" onClick={onClose}
          className={cn("group/focus pointer-events-auto relative inline-flex min-h-8 items-center text-[11px] uppercase", "pointer-coarse:min-h-11 pointer-coarse:min-w-11 tracking-[0.04em] text-muted-foreground transition-colors hover:text-foreground",
            sheen ? "bg-transparent" : "bg-background")}>
          <FocusShape className="inline-flex items-center"><ArrowLeftIcon aria-hidden="true" className="mr-1.5 size-3.5" />{toShelf}</FocusShape>
        </Button>
      </div>
      {children}
    </div>
  </aside>;
}

/**
 * One book's details in the stack (BookDetailSlot, 06w9:7348-7366): placed at its section top, 118 px down (on desktop
 * plus however much lower our card starts than theirs, so its first rule meets the card's top edge as theirs does) and 260 px
 * of tail; its content measured (height + 300, theirs) for the reading scroll's sections, and its exit anchor
 * registered: the top of its full-width section (praise, details), when it has one.
 */
function DetailSlot({ index, top, active, onMeasured, anchors, sheen, end, children }: { index: number; top: number;
  /** False for the other products' panels while the run-on is off: measured, but out of reach (inert). */
  active: boolean; onMeasured: (index: number, px: number) => void;
  anchors: { current: Map<number, HTMLElement> };
  /** A foil book's sheen (their slot gradient), behind its details; on a phone it starts below the book window. */
  sheen: Sheen | null;
  /** The end links, over the slot's bottom edge (outside the measured content, so they never move a book). */
  end?: ReactNode; children: ReactNode }) {
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = content.current;
    if (!element) return;
    const anchor = element.querySelector<HTMLElement>("[data-book-exit-anchor]");
    if (anchor) anchors.current.set(index, anchor);
    const report = () => onMeasured(index, Math.round(element.getBoundingClientRect().height + 300));
    report();
    const observer = new ResizeObserver(report);
    observer.observe(element);
    return () => { observer.disconnect(); anchors.current.delete(index); };
  }, [index, onMeasured, anchors]);
  // The phone slot paints only from the end of the book window. Inert slots stay measured without painting over it.
  return <div data-detail-slot="" inert={!active} aria-hidden={!active || undefined} className={cn(
    // On a foil sheen the slot keeps the light ground's dark text, in either theme (theirs: the book's own ink).
    sheen && "text-foreground [--foreground:var(--noir)] [--muted-foreground:var(--gris-600)]",
    "absolute inset-x-0 top-0 px-6 pt-[calc(var(--detail-top)+var(--shop-drop,0px))] pb-[260px] max-[900px]:px-4 max-[900px]:pt-(--detail-top) max-[900px]:[--book-window:max(0px,calc(94vh-185px))]",
    active ? "max-[900px]:bg-[linear-gradient(to_bottom,transparent_calc(var(--detail-top)+var(--book-window)),var(--color-background)_calc(var(--detail-top)+var(--book-window)))]" : "invisible"
  )} style={{ transform: "translateY(" + top + "px)" }}>
    {sheen && <FoilSheen {...sheen} className="pointer-events-none absolute inset-0 -z-1 overflow-hidden max-[900px]:top-[calc(var(--detail-top)+var(--book-window))]" />}
    <div ref={content} data-detail-panel-index={index} className="max-[900px]:min-h-[100vh]">
      <div aria-hidden="true" className="hidden h-(--book-window) max-[900px]:block" />
      <div className="contents max-[900px]:pointer-events-auto">{children}</div>
    </div>
    {end}
  </div>;
}

/** A plain left click; a modified or middle click keeps the link's own behaviour (a new tab, say). */
const plainClick = (event: MouseEvent) => !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0);

/**
 * stripe.press's BookEndLinks (06w9:7022-7134): a skip-link row at the foot of each product's details — the previous and
 * next products, back to all products, and the footer — out of sight until one of its links has keyboard focus, then
 * floating over the slot's bottom edge (it takes no space, so the books placed from the measured panels never move).
 * A plain click on Previous or Next opens that product's details in place and moves focus to its title, as theirs does.
 * Sans, not their mono (owner, 21 Nov: no mono by default).
 */
function EndLinks({ items, index, labels, onOpen, onShelf }: { items: readonly Item[]; index: number;
  labels: Pick<Labels, "previousProduct" | "nextProduct" | "toShelf" | "footer" | "productNavigation">;
  onOpen: (index: number) => void; onShelf: () => void }) {
  const previous = items[index - 1], next = items[index + 1];
  const go = (target: number) => (event: MouseEvent) => {
    if (!plainClick(event)) return;
    event.preventDefault();
    onOpen(target);
    // Focus the opened product's title once its slot is live (it is inert until the details switch to it).
    let tries = 0;
    const focus = () => {
      const title = document.querySelector<HTMLElement>(`[data-detail-panel-index="${target}"] h2`);
      if (title && !title.closest("[inert]")) { title.tabIndex = -1; title.focus({ preventScroll: true }); return; }
      if (++tries < 40) window.setTimeout(focus, 50);
    };
    window.setTimeout(focus, 50);
  };
  const toFooter = (event: MouseEvent) => {
    event.preventDefault();
    const footer = document.querySelector<HTMLElement>("footer");
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });
    footer?.querySelector<HTMLElement>("a[href], button:not([disabled]), input:not([disabled])")?.focus({ preventScroll: true });
  };
  return <nav aria-label={labels.productNavigation} className="absolute inset-x-6 bottom-0 z-1 grid grid-cols-[1fr_auto] gap-x-6 gap-y-3 py-2.5 text-[11px] tracking-[0.04em] uppercase max-[900px]:inset-x-4 not-focus-within:size-px not-focus-within:overflow-hidden not-focus-within:p-0 not-focus-within:whitespace-nowrap not-focus-within:[clip-path:inset(50%)]">
    {previous && <EndLink href={previous.href} className="col-start-1 row-start-1 justify-self-start" onClick={go(index - 1)}>← {labels.previousProduct}</EndLink>}
    {next && <EndLink href={next.href} className="col-start-2 row-start-1 justify-self-end" onClick={go(index + 1)}>{labels.nextProduct} →</EndLink>}
    <EndLink href="/shop/editions" className="col-start-1 row-start-2 justify-self-start" onClick={(event) => { if (plainClick(event)) { event.preventDefault(); onShelf(); } }}>↙ {labels.toShelf}</EndLink>
    <EndLink href="#footer" className="col-start-2 row-start-2 justify-self-end" onClick={toFooter}>{labels.footer} ↓</EndLink>
  </nav>;
}

function EndLink({ href, className, onClick, children }: { href: string; className: string; onClick: (event: MouseEvent) => void; children: ReactNode }) {
  return <a href={href} onClick={(event) => onClick(event.nativeEvent)}
    className={cn("whitespace-nowrap text-foreground no-underline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-current", className)}>{children}</a>;
}
