"use client";

import { useEffect, useRef } from "react";
import { THEME_ANIMATING_CLASS } from "@/utilities/applyDocumentTheme";

/** Their colour fade (module 72646: `m` 500 ms, `J` ease-out), longer than the mode switch's 0.2 s. */
const FADE_MS = 500;
const TOKENS = ["--background", "--foreground", "--muted-foreground", "--border"] as const;

/**
 * stripe.press's per-book page colours (owner, 30 Nov: "They take on different colors per book. I'd like to keep that."):
 * while a book's details are open, the whole page takes its palette (theirs: `backgroundColor` for the ground, `color` for
 * the ink, 06w9:290016), header text included. Here the open book's two colours override the theme's own ground, ink,
 * muted ink and rules on the document, in light and dark mode alike (theirs only in their "color" mode; this site has no
 * such mode). Muted ink and rules are the ink mixed into the ground. A book without colours, or none open, leaves the
 * theme as it is.
 *
 * The change rides the mode switch's own fade (html.theme-animating on the [data-themed] surfaces, globals.css), held for
 * their 500 ms instead of its 0.2 s.
 */
export function useBookColours(colours: { ground: string; ink: string } | null) {
  const ground = colours?.ground ?? null, ink = colours?.ink ?? null;
  const shown = useRef<string | null>(null);
  useEffect(() => {
    const key = ground && ink ? ground + ink : null;
    if (key === shown.current) return;
    shown.current = key;
    const root = document.documentElement;
    root.style.setProperty("--theme-transition-duration", FADE_MS + "ms");
    root.classList.add(THEME_ANIMATING_CLASS);
    if (ground && ink) {
      root.style.setProperty("--background", ground);
      root.style.setProperty("--foreground", ink);
      root.style.setProperty("--muted-foreground", "color-mix(in oklab, " + ink + " 68%, " + ground + ")");
      root.style.setProperty("--border", "color-mix(in oklab, " + ink + " 24%, " + ground + ")");
    } else TOKENS.forEach((token) => root.style.removeProperty(token));
    const timer = window.setTimeout(() => {
      root.classList.remove(THEME_ANIMATING_CLASS);
      root.style.removeProperty("--theme-transition-duration");
    }, FADE_MS + 20);
    return () => window.clearTimeout(timer);
  }, [ground, ink]);
  // Leaving the shop puts the theme back at once.
  useEffect(() => () => {
    const root = document.documentElement;
    TOKENS.forEach((token) => root.style.removeProperty(token));
    root.style.removeProperty("--theme-transition-duration");
  }, []);
}
