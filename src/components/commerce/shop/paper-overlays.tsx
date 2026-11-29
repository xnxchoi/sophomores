"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { shortcutYields } from "./_shared/shortcut-yield";

/**
 * stripe.press's two page-wide layers over the shop (pages__FilmGrain and pages__InvertOverlay, 06w9 styles sc-32752341-2/3,
 * mounted after the reading bar): a paper grain at 5 % over the whole viewport, and a white difference layer that "i"
 * fades in and out over 500 ms (an inverted page). The blend is set only while inverted: theirs notes a standing
 * difference layer, even at opacity 0, makes the browser composite everything beneath it every frame. Neither shows on
 * a phone (no keyboard to press "i"; theirs hides the grain there too). The grain is our own paper texture.
 */
export function PaperOverlays() {
  const [inverted, setInverted] = useState(false);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (shortcutYields(event)) return;
      if (event.key !== "i" || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      setInverted((value) => !value);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return <>
    <div aria-hidden="true" className="pointer-events-none fixed top-0 left-0 z-[2147483645] h-lvh w-full bg-[url(/assets/textures/paper.jpg)] bg-size-[200px_200px] opacity-5 max-[900px]:hidden" />
    <div aria-hidden="true" data-invert-overlay={inverted ? "on" : "off"}
      className={cn("pointer-events-none fixed top-0 left-0 z-[2147483646] h-lvh w-full bg-blanc transition-opacity duration-500 max-[900px]:hidden",
        inverted ? "opacity-100 mix-blend-difference" : "opacity-0 mix-blend-normal")} />
  </>;
}
