/**
 * The first-load curtain (owner, 30 Nov: "I'd like the site - as it does on hideaway - to begin "curtained"; never show
 * content that is "unstyled"").
 *
 * The site starts behind a closed curtain. The curtain is the route-transition frame's own noir (.pt_mask, var(--noir),
 * the same in both themes), so it hands off to that frame without a seam. The frame then opens with the route curtain's
 * entering motion (TransitionProvider entry: progress 1 -> 0).
 *
 * <FirstCurtain /> is the part in the server HTML: it is the first thing in <body>. Its look sits in inline style
 * attributes, and a few rules sit in an inline <style>, so it covers the page from the first byte and never waits for
 * the CSS bundle or for hydration. This is the one place where component CSS has to live outside the stylesheet: an
 * inline style written before the bundle loads is the only thing that can hide the page while the bundle is unstyled.
 *
 * Its state lives on <html data-curtain>:
 * - absent: closed (the first load, before the client takes over);
 * - "lifting": the client has the frame closed over the page; the cover steps away and the frame opens;
 * - "up": open. Set when the frame has opened, or by the failsafe below.
 *
 * Failsafes, so the page is never stuck behind it:
 * - Without JavaScript, a <noscript> rule removes it.
 * - An inline timer stops waiting for the bundle after FAILSAFE_MS: it marks the curtain "up" once fonts are ready,
 *   or at HARD_STOP_MS. CSS animations let go at HARD_STOP_MS too, for a page whose scripts never run.
 * - On the client, the readiness wait is capped at the same hard stop, and the open runs regardless.
 */

/** The noir from the palette (src/styles/sophomores-palette.css --noir, #050507), written out for the first byte. */
const CURTAIN_NOIR = "#050507";
/** When the inline timer stops waiting for the bundle; it then waits for fonts, up to HARD_STOP_MS. */
const FAILSAFE_MS = 6000;
/** The hard stop: by now the curtain is up whatever is still loading (inline timer, and CSS without any script). */
const HARD_STOP_MS = 10000;
export const CURTAIN_UP_EVENT = "sophomores:curtain-up";

const failsafe = `(function () {
  var root = document.documentElement;
  function up() {
    if (root.getAttribute("data-curtain") === "up") return;
    root.setAttribute("data-curtain", "up");
    window.dispatchEvent(new Event(${JSON.stringify(CURTAIN_UP_EVENT)}));
  }
  // Both times count from the navigation's start, not from when this script arrived.
  var now = (window.performance && performance.now()) || 0;
  setTimeout(function () {
    if (root.hasAttribute("data-curtain")) return;
    var fonts = document.fonts && document.fonts.ready;
    if (fonts) fonts.then(up, up);
  }, Math.max(0, ${FAILSAFE_MS} - now));
  setTimeout(up, Math.max(0, ${HARD_STOP_MS} - now));
})();`;

// While closed, the page's own ground is noir too, and everything but the cover is hidden, so nothing paints before the
// cover arrives. The hiding is for script-capable browsers only (scripting: enabled), and each rule lets go at the hard
// stop on its own, so the page is never held by CSS alone.
const release = `${HARD_STOP_MS}ms`;
const rules =
  "html[data-curtain] #first-curtain{display:none}" +
  `#first-curtain{animation:first-curtain-out .3s linear ${release} forwards}` +
  "@keyframes first-curtain-out{to{opacity:0;visibility:hidden}}" +
  "@media (scripting:enabled){" +
  `html:not([data-curtain]){overflow:hidden;background:${CURTAIN_NOIR};animation:first-curtain-release 0s ${release} forwards}` +
  `html:not([data-curtain]) body{background:${CURTAIN_NOIR};animation:first-curtain-release 0s ${release} forwards}` +
  `html:not([data-curtain]) body>:not(#first-curtain){visibility:hidden;animation:first-curtain-show 0s ${release} forwards}` +
  "}" +
  "@keyframes first-curtain-release{to{overflow:visible;background:transparent}}" +
  "@keyframes first-curtain-show{to{visibility:visible}}";

/** For <head>: the rules and the timer, ahead of everything the page loads. */
export function FirstCurtainHead() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: rules }} />
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: "#first-curtain{display:none}" }} />
      </noscript>
      <script dangerouslySetInnerHTML={{ __html: failsafe }} />
    </>
  );
}

/** For the top of <body>: the cover itself. */
export function FirstCurtain() {
  return (
    <div
      id="first-curtain"
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, zIndex: 2147483647, background: CURTAIN_NOIR, pointerEvents: "none" }}
    />
  );
}

/** True while this document's first curtain hasn't been taken over yet (client only). */
export function firstCurtainClosed(): boolean {
  return typeof document !== "undefined" && !document.documentElement.hasAttribute("data-curtain");
}

/** Mark the curtain open and tell anything waiting for it (the Warp opening). */
export function markCurtainUp() {
  const root = document.documentElement;
  if (root.getAttribute("data-curtain") === "up") return;
  root.setAttribute("data-curtain", "up");
  window.dispatchEvent(new Event(CURTAIN_UP_EVENT));
}

/**
 * The route curtain has closed over the page for a long load (TransitionProvider, CURTAIN): anything waiting for the
 * curtain (the Warp opening, the header hint) waits again until it lifts and markCurtainUp runs.
 */
export function markCurtainClosedForRoute() {
  document.documentElement.setAttribute("data-curtain", "route");
}

/** How long the route curtain waits at most for the arriving page before it opens anyway. */
const ROUTE_HARD_STOP_MS = 10000;

/**
 * The arriving page is there: the site's loading fallback ([data-route-loading], (site)/loading.tsx) has gone and its
 * fonts have loaded, then two frames so it is painted. Capped at ROUTE_HARD_STOP_MS, so the curtain never stays shut.
 */
export function routeArrived(): Promise<void> {
  const cap = new Promise<void>((resolve) => window.setTimeout(resolve, ROUTE_HARD_STOP_MS));
  const fallbackGone = new Promise<void>((resolve) => {
    const check = () => {
      if (!document.querySelector("[data-route-loading]")) resolve();
      else requestAnimationFrame(check);
    };
    check();
  });
  const ready = fallbackGone
    .then(() => ("fonts" in document ? document.fonts.ready.then(() => undefined) : undefined))
    .then(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  return Promise.race([ready, cap]);
}

/** Resolves once the curtain is up: at once after the first load, on any later visit or route change. */
export function whenCurtainUp(): Promise<void> {
  if (typeof document === "undefined" || document.documentElement.getAttribute("data-curtain") === "up") {
    return Promise.resolve();
  }
  return new Promise((resolve) => window.addEventListener(CURTAIN_UP_EVENT, () => resolve(), { once: true }));
}

/**
 * Styled and ready: every stylesheet in the document has loaded and every font the page uses has loaded (or failed),
 * then two frames so the result is painted. Capped at the hard stop (counted from the navigation's start), so a slow
 * font never holds the curtain past it.
 */
export function pageStyled(): Promise<void> {
  const sheets = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'))
    .filter((link) => !link.sheet)
    .map((link) => new Promise<void>((resolve) => {
      link.addEventListener("load", () => resolve(), { once: true });
      link.addEventListener("error", () => resolve(), { once: true });
    }));
  const fonts = "fonts" in document ? document.fonts.ready.then(() => undefined) : Promise.resolve();
  const ready = Promise.all([...sheets, fonts]).then(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
  );
  const cap = new Promise<void>((resolve) => window.setTimeout(resolve, Math.max(0, HARD_STOP_MS - performance.now())));
  return Promise.race([ready, cap]);
}
