"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";
import { useTheme } from "@/providers/Theme";

// OpenFreeMap's public styles (owner via Courtney, 7 Dec: OpenFreeMap is the default tiles source): the grey Positron
// in light, its dark counterpart in dark, so the map takes the page's mode.
const STYLES = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark"
} as const;

/**
 * A venue on a map, from the coordinates staff enter on the event (Payload). MapLibre loads only when the map is on
 * the page. Cooperative gestures keep the page's scroll: Ctrl/⌘ + scroll zooms, two fingers move it on touch. The
 * venue is a ringed dot in the page's ink, larger than the style's own place dots; the tiles' credit stays one tap away in the compact attribution button. The copy
 * comes from the page (server), so the site's client catalogue needn't carry the events namespace.
 */
export function VenueMap({ label, latitude, longitude, copy }: {
  label: string;
  latitude: number;
  longitude: number;
  copy: { zoomHintWindows: string; zoomHintMac: string; moveHintTouch: string; credits: string };
}) {
  const theme = useTheme((store) => store.theme);
  const style = theme === "dark" ? STYLES.dark : STYLES.light;
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const shownStyle = useRef<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  // Read at creation only; later mode changes go through setStyle below, and the hints don't change on the page.
  const startingOptions = useEffectEvent(() => ({
    style,
    locale: {
      "CooperativeGesturesHandler.WindowsHelpText": copy.zoomHintWindows,
      "CooperativeGesturesHandler.MacHelpText": copy.zoomHintMac,
      "CooperativeGesturesHandler.MobileHelpText": copy.moveHintTouch,
      "AttributionControl.ToggleAttribution": copy.credits
    }
  }));

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let cancelled = false;
    let instance: MapLibreMap | null = null;
    void import("maplibre-gl").then(({ Map, Marker, setWorkerUrl }) => {
      if (cancelled) return;
      // MapLibre 6 finds its worker beside its own file at run time, which a bundle doesn't have; this literal lets
      // Turbopack emit the worker (MapLibre's documented Next.js setup).
      setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());
      // Read when MapLibre arrives, so a mode switch while it loads is not lost.
      const options = startingOptions();
      shownStyle.current = options.style;
      instance = new Map({
        container: element,
        style: options.style,
        center: [longitude, latitude],
        zoom: 15,
        cooperativeGestures: true,
        attributionControl: { compact: true },
        locale: options.locale
      });
      const dot = document.createElement("span");
      dot.className = "block size-4 rounded-full bg-foreground ring-[3px] ring-background shadow-[0_1px_6px_rgb(0_0_0/0.35)]";
      new Marker({ element: dot }).setLngLat([longitude, latitude]).addTo(instance);
      instance.once("load", () => { if (!cancelled) setLoaded(true); });
      map.current = instance;
    });
    return () => {
      cancelled = true;
      instance?.remove();
      map.current = null;
    };
  }, [latitude, longitude]);

  // The page's mode changes: swap the style in place (the marker is a DOM element and stays).
  useEffect(() => {
    if (!map.current || shownStyle.current === style) return;
    shownStyle.current = style;
    map.current.setStyle(style);
  }, [style]);

  return (
    <div
      ref={container}
      role="region"
      aria-label={label}
      data-loaded={loaded}
      className="mt-3 aspect-[4/3] max-h-80 w-full overflow-hidden rounded-[2px] bg-foreground/[0.06] outline outline-1 -outline-offset-1 outline-current/10 [&_canvas]:opacity-0 [&_canvas]:transition-opacity [&_canvas]:duration-500 data-[loaded=true]:[&_canvas]:opacity-100"
    />
  );
}
