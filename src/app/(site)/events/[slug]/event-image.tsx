"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { eventImageMotion } from "@/lib/motion-tokens";

type EventImageProps = { src: string; alt: string; width: number; height: number };

/**
 * The event's hero image. Its slot keeps the page's tone while the image loads, and the image fades in where it sits,
 * so the page doesn't arrive in pieces (motion audit, 2 Dec, item 6). An image that fails leaves the quiet slot.
 * next/image has no fade of its own (and The Hideaway's Media/Image none either), so this is the page's own.
 */
export function EventImage({ src, alt, width, height }: EventImageProps) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div
      className="mt-10 overflow-hidden rounded-[2px] bg-foreground/[0.06] outline outline-1 -outline-offset-1 outline-current/10"
      style={
        {
          "--event-image-fade": `${eventImageMotion.fade.duration}s`,
          "--event-image-ease": `cubic-bezier(${eventImageMotion.fade.ease.join(",")})`
        } as CSSProperties
      }
    >
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes="(min-width: 1280px) 60vw, 100vw"
        data-loaded={loaded}
        onLoad={() => setLoaded(true)}
        className="block h-auto w-full opacity-0 transition-opacity duration-(--event-image-fade) ease-(--event-image-ease) data-[loaded=true]:opacity-100"
      />
    </div>
  );
}
