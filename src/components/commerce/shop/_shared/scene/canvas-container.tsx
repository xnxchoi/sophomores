"use client";

import { forwardRef, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Flags = {
  /** The settled cart's receipt card (desktop): the scene is cropped to the cart's 60 % column. */
  $receiptCard?: boolean;
  $productionViewer?: boolean;
  $footerInView?: boolean;
  $isDetailOpen?: boolean;
  $stackAboveCartBackdrop?: boolean;
  $hologramActive?: boolean;
};

/**
 * BookStack's canvas container (their `BookStack.styles__CanvasContainer`, styled-components in their build, bundle
 * module 10174 `f`), in Tailwind: fixed over the window, shifted up by the mobile cart's `--cart-canvas-y-shift`, cropped
 * on wide screens to the cart split (`--cart-scene-clip-blend`, set by BookStack's inline style, which also overrides the
 * crop with `clipPath: none` while the cart enters or leaves), transparent, never taking pointer input, and layered by
 * the same z-indexes. Their four-up light instrument rule (a dev tool) is not carried.
 */
export const CanvasContainer = forwardRef<HTMLDivElement, ComponentProps<"div"> & Flags>(function CanvasContainer(
  { $receiptCard, $productionViewer, $footerInView, $isDetailOpen, $stackAboveCartBackdrop, $hologramActive, className, ...rest }, ref) {
  return <div ref={ref} {...rest} className={cn(
    "pointer-events-none fixed top-[calc(-1*var(--cart-canvas-y-shift,0px))] left-0 h-lvh w-screen bg-transparent transition-opacity duration-400 ease-in-out [&_*]:pointer-events-none!",
    $receiptCard ? "min-[900px]:[clip-path:inset(76px_calc(100vw-16px-(100vw-32px)*0.6)_24px_16px_round_8px)]"
      : "min-[900px]:[clip-path:inset(0_calc(40vw*var(--cart-scene-clip-blend,0))_0_0)]",
    $productionViewer ? "z-[20200]" : $footerInView ? "z-[20100]" : $isDetailOpen ? "z-[10300]" : $stackAboveCartBackdrop ? "z-[10050]" : "z-[10300]",
    $hologramActive ? "opacity-90" : "opacity-100", className)} />;
});
