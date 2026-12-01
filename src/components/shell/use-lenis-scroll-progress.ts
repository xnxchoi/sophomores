"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { useLenis } from "lenis/react";
import { useTempus } from "tempus/react";
import { cancelFrame, frame, useMotionValue } from "motion/react";

/** Motion's offset grammar as the call sites use it: `"<target edge> <viewport edge>"`, each a keyword, % or px. */
export type ScrollEdge = `${string} ${string}`;

/** The scroll positions where progress is 0 and 1, measured from layout (not per frame). */
export type ScrollRange = { from: number; to: number };

const edgeAt = (token: string, size: number) => {
  if (token === "start") return 0;
  if (token === "center") return size / 2;
  if (token === "end") return size;
  if (token.endsWith("%")) return (parseFloat(token) / 100) * size;
  if (token.endsWith("px")) return parseFloat(token);
  return parseFloat(token) * size;
};

const scrollAt = (edge: ScrollEdge, top: number, height: number, viewport: number) => {
  const [target, container] = edge.trim().split(/\s+/);
  return top + edgeAt(target, height) - edgeAt(container ?? target, viewport);
};

/**
 * An element's scroll progress read from Lenis, in Motion's `useScroll({ target, offset })` terms.
 *
 * The position is `lenis.scroll`, never `window.scrollY` or the window's `scroll` event. Lenis moves the page inside its
 * Tempus frame (shell/site-scroll, order -10); the window's `scroll` event for that move only fires in the next frame,
 * so anything driven by it runs a frame behind.
 * - The value is read in a Tempus callback right after Lenis (order -5), so it is current in the frame Lenis moved,
 *   whatever else is running. State that follows it (section steps, chapter activity) updates in that frame.
 * - What Motion paints from it depends on Motion's own loop. Motion keeps the native requestAnimationFrame it captured
 *   at load, so `<ReactTempus patch />` does not fold it into the Tempus flush: it runs after Tempus only when its
 *   rAF was registered after Tempus's. A loop woken from inside the flush registers first and paints a frame late, so
 *   this keeps Motion's loop alive (frame.read, keepAlive) from a React effect, outside the flush. Measured 2 Dec at
 *   390x844: 0 of 120 moving frames late. Running Motion from Tempus outright (motion-dom processFrame) would make that
 *   order-proof, but it changes shell/site-scroll, which this hook leaves alone.
 * Lenis updates `scroll` for keyboard, anchor and other native scrolls too. Until Lenis exists (or on a page without
 * SiteScroll) the window's scroll event stands in. The element's offsets are measured on mount, on resize and when the
 * element or the page changes size (ResizeObserver), never per frame. Motion's `useScroll` can't take another source,
 * hence this hook.
 */
export function useLenisScrollProgress(
  target: RefObject<HTMLElement | null>,
  offset: readonly [ScrollEdge, ScrollEdge] = ["start end", "end start"]
) {
  const scrollYProgress = useMotionValue(0);
  const range = useRef<ScrollRange>({ from: 0, to: 1 });
  // No value until the element has been measured, so nothing reads a progress against an unmeasured range.
  const measured = useRef(false);
  const [startEdge, endEdge] = offset;

  const apply = useCallback(
    (position: number) => {
      if (!measured.current) return;
      const { from, to } = range.current;
      const value = to === from ? (position >= to ? 1 : 0) : (position - from) / (to - from);
      scrollYProgress.set(Math.min(Math.max(value, 0), 1));
    },
    [scrollYProgress]
  );

  const lenis = useLenis();
  const lenisRef = useRef(lenis);
  useEffect(() => {
    lenisRef.current = lenis;
  }, [lenis]);

  useTempus(
    () => {
      if (lenisRef.current) apply(lenisRef.current.scroll);
    },
    { order: -5, label: "scroll-progress" }
  );

  useEffect(() => {
    if (lenis) {
      // Kept alive so Motion's loop never has to be woken from inside the Tempus flush (see above).
      const read = () => apply(lenis.scroll);
      frame.read(read, true);
      return () => cancelFrame(read);
    }
    const read = () => apply(window.scrollY);
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, [lenis, apply]);

  useEffect(() => {
    const measure = () => {
      const element = target.current;
      if (!element) return;
      // Layout and the window's own position are read together, so this holds whatever Lenis is doing.
      const top = element.getBoundingClientRect().top + window.scrollY;
      const height = element.offsetHeight;
      const viewport = window.innerHeight;
      range.current = {
        from: scrollAt(startEdge, top, height, viewport),
        to: scrollAt(endEdge, top, height, viewport)
      };
      measured.current = true;
      apply(lenis?.scroll ?? window.scrollY);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (target.current) observer.observe(target.current);
    observer.observe(document.body);
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [target, startEdge, endEdge, lenis, apply]);

  return { scrollYProgress, range };
}
