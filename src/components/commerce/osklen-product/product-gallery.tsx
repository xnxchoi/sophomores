"use client";
import { useRef, useState, type RefObject } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowDownIcon, ArrowsOutSimpleIcon, XIcon } from "@phosphor-icons/react";
import { Button } from "@/components/core/Button";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { UnsplashCredit } from "@/components/core/UnsplashCredit/UnsplashCredit";
import type { ProductMedia } from "../product-page/_shared/content";

/**
 * Osklen's product gallery (teardown 4 Dec, measured at 1440): full-bleed, a horizontal row of 3:4 photos the full window
 * tall (675×900 there, about two showing), free scroll with no snap, dragged with the mouse (grab cursor, no momentum),
 * a round "scroll down" control at the bottom centre. Theirs loops by cloning the row; ours ends with the last photo.
 * The row takes keyboard focus, so arrow keys scroll it; on a phone each photo snaps to the full width.
 * Their viewer (phone teardown, 4 Dec evening): an expand control opens the photos full screen on a flat grey, one photo
 * at a time, with a column of thumbnails on the left. Ours puts close at top left (our interaction rule; theirs is
 * top right). On desktop a click on a photo opens it too, unless the click ended a drag.
 */
/** The top's own shape per edition (owner, 6 Dec: a different top for each): `short` is Osklen's 80svh default, `standard` the
 * window tall, `tall` Osklen's xl class (the window plus 10 rem), `framed` an inset row of rounded photos. */
export type GalleryTop = "short" | "standard" | "tall" | "framed";

export function ProductGallery({ photos, label, top = "standard" }: { photos: ProductMedia[]; label: string; top?: GalleryTop }) {
  const t = useTranslations("Customer.components_commerce_storefront");
  const row = useRef<HTMLUListElement>(null);
  const drag = useRef<{ x: number; left: number; moved: number } | null>(null);
  const dragged = useRef(false);
  const [viewing, setViewing] = useState<number | null>(null);
  // The viewer opens from the expand control or (desktop) a click on a photo; either way closing returns focus here.
  const expand = useRef<HTMLButtonElement>(null);
  const inView = () => { const first = row.current?.firstElementChild as HTMLElement | null; return first && row.current ? Math.min(photos.length - 1, Math.round(row.current.scrollLeft / first.offsetWidth)) : 0; };
  return <div className="relative">
    <ul ref={row} aria-label={label} role="list" tabIndex={0}
      onPointerDown={(event) => { dragged.current = false; if (event.pointerType === "mouse" && row.current) drag.current = { x: event.clientX, left: row.current.scrollLeft, moved: 0 }; }}
      onPointerMove={(event) => { if (!drag.current || !row.current) return; const moved = event.clientX - drag.current.x; row.current.scrollLeft = drag.current.left - moved; if (Math.abs(moved) > 6) dragged.current = true; }}
      onPointerUp={() => { drag.current = null; }} onPointerLeave={() => { drag.current = null; }}
      data-top={top}
      className={cn("flex cursor-grab overflow-x-auto overscroll-x-contain select-none [scrollbar-width:none] active:cursor-grabbing max-md:snap-x max-md:snap-mandatory [&::-webkit-scrollbar]:hidden",
        // Each tier's top, on a phone and from md up: Book only a square on a phone and Osklen's 80svh above; personnelle 4:3 and
        // the window tall; privée the whole screen and the window plus 10 rem; sur mesure an inset row on both, the next photo showing.
        top === "short" && "h-[min(60svh,100vw)] md:h-[80svh]",
        top === "standard" && "h-[min(80svh,calc(100vw*4/3))] md:h-[calc(100dvh-4.5rem)]",
        top === "tall" && "h-[calc(100svh-4.5rem)] md:h-[calc(100dvh+10rem)]",
        top === "framed" && "h-[min(80svh,calc(100vw*4/3))] gap-2 px-4 max-md:scroll-px-4 md:h-[calc(100dvh-4.5rem)] md:gap-3 md:px-[30px]")}>
      {photos.map((photo, index) => <li key={photo.url + index} className={cn("relative h-full shrink-0 max-md:snap-start md:aspect-[3/4]", top === "framed" ? "max-md:w-[86%]" : "max-md:w-full")}>
        <img src={photo.url} alt={photo.alt ?? ""} draggable={false} loading={index < 2 ? "eager" : "lazy"}
          onClick={() => { if (!dragged.current) setViewing(index); }}
          className={cn("size-full bg-muted object-cover md:cursor-zoom-in", top === "framed" ? "rounded-[20px] max-md:rounded-md" : "rounded-md")} />
        {photo.credit && <UnsplashCredit credit={photo.credit} className="absolute bottom-3 left-3 rounded-full bg-background/75 px-2 text-foreground/80" />}
      </li>)}
    </ul>
    <div className="absolute bottom-3 flex max-md:right-3 md:left-1/2 md:-translate-x-1/2">
      <Button ref={expand} variant="bare" type="button" aria-label={t("enlargePhoto")} onClick={() => setViewing(inView())}
        className="group/focus flex size-11 items-center justify-center">
        <FocusShape className="flex size-8 items-center justify-center rounded-full bg-background text-foreground transition-colors duration-200 hover:bg-muted md:size-7">
          <ArrowsOutSimpleIcon aria-hidden="true" className="size-3.5" />
        </FocusShape>
      </Button>
      <Button variant="bare" type="button" aria-label={t("scrollDown")}
        onClick={() => window.scrollBy({ top: window.innerHeight * 0.8, behavior: "smooth" })}
        className="group/focus hidden size-11 items-center justify-center md:flex">
        <FocusShape className="flex size-7 items-center justify-center rounded-full bg-background text-foreground transition-colors duration-200 hover:bg-muted">
          <ArrowDownIcon aria-hidden="true" className="size-3.5" />
        </FocusShape>
      </Button>
    </div>
    <PhotoViewer photos={photos} label={label} index={viewing} onIndex={setViewing} returnTo={expand} />
  </div>;
}

/** The full-screen viewer: one photo, thumbnails down the left, arrow keys step through, Escape or × closes. */
function PhotoViewer({ photos, label, index, onIndex, returnTo }: { photos: ProductMedia[]; label: string; index: number | null; onIndex: (index: number | null) => void; returnTo: RefObject<HTMLButtonElement | null> }) {
  const t = useTranslations("Customer.components_commerce_storefront");
  const [shown, setShown] = useState(0);
  if (index !== null && index !== shown) setShown(index);
  const photo = photos[shown];
  const step = (by: number) => onIndex((shown + by + photos.length) % photos.length);
  return <Dialog.Root open={index !== null} onOpenChange={(open) => { if (!open) onIndex(null); }}>
    <Dialog.Portal>
      <Dialog.Popup aria-label={label} finalFocus={returnTo}
        onKeyDown={(event) => { if (event.key === "ArrowRight" || event.key === "ArrowDown") { event.preventDefault(); step(1); } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") { event.preventDefault(); step(-1); } }}
        className="fixed inset-0 z-[1000] bg-muted text-foreground transition-opacity duration-200 ease-out outline-none data-[ending-style]:opacity-0 data-[starting-style]:opacity-0">
        <Dialog.Title className="sr-only">{label}</Dialog.Title>
        {photo && <figure className="absolute inset-y-0 right-0 left-[4.5rem] flex items-center justify-center p-4 md:left-28 md:p-8">
          <img src={photo.url} alt={photo.alt ?? ""} className="max-h-full max-w-full object-contain" />
          {photo.credit && <UnsplashCredit credit={photo.credit} className="absolute right-4 bottom-4 rounded-full bg-background/75 px-2 text-foreground/80 md:right-8 md:bottom-8" />}
        </figure>}
        <Dialog.Close aria-label={t("closePhotos")} className="group/focus absolute top-3 left-3 z-10 flex size-12 items-center justify-center outline-none">
          <FocusShape className="flex size-10 items-center justify-center rounded-full bg-background transition-colors duration-200 hover:bg-background/70">
            <XIcon aria-hidden="true" className="size-4" />
          </FocusShape>
        </Dialog.Close>
        {photos.length > 1 && <ul className="absolute top-1/2 left-3 flex max-h-[70dvh] -translate-y-1/2 flex-col gap-2 overflow-y-auto [scrollbar-width:none] md:left-6">
          {photos.map((item, at) => <li key={item.url + at}>
            <button type="button" aria-label={t("photoOf", { index: at + 1, count: photos.length })} aria-current={at === shown || undefined}
              onClick={() => onIndex(at)}
              className="block aspect-[3/4] w-12 overflow-hidden rounded-sm opacity-45 transition-opacity duration-200 outline-offset-2 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-current aria-[current]:opacity-100 md:w-16">
              <img src={item.url} alt="" loading="lazy" className="size-full object-cover" />
            </button>
          </li>)}
        </ul>}
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}
