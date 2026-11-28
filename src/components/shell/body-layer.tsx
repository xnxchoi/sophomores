"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Header panels render on the body, not inside the header: the reading header is a clipped, blurred pill
 * (`overflow: hidden`, `backdrop-filter`), which contains and clips anything fixed or absolute inside it,
 * so a panel there would be invisible yet reachable by Tab. After hydration only, like other portals. The
 * Controlbar (controlbar/) renders on the body through it for the same reason.
 */
export function BodyLayer({ children }: { children: ReactNode }) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  return mounted ? createPortal(children, document.body) : null;
}
