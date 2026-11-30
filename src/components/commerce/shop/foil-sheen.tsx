"use client";

import { useEffect, useRef } from "react";

/**
 * Their foil gradient behind a foil book's details (FoilGradient, role "slot": 06w9:3801-4098, mounted by BookDetailSlot
 * at 7366-7386). A 1-px-wide canvas, one row per 6 px of the slot, each row an OKLCH colour whose hue turns once every
 * 1.7 screens (at least 700 px) of document height, shifted by the focused cover's tilt; lightness and chroma come from
 * the book's swatch (averaged, clamped to their 0.80–0.93 and 0.07–0.12). Theirs gates on a gradient swatch; every book
 * of ours carries a placeholder there, so ours shows only for a book with a foil cover, sampling its cover art.
 *
 * Checked first (AGENTS.md, library-first): `color` 5.0.3 converts OKLab at runtime, but its types don't declare it and
 * it builds an object per call, here per row per redraw. The conversion below is theirs, line for line.
 */
type Swatch = { L: number; C: number; h0: number };
type Params = { offset: number; silver: number; tilt: number; origin: number };

const swatches = new Map<string, Promise<Swatch | null>>();
/** Per book: how far its slot starts below the first slot, so every book's gradient starts on the same hue (their `rx`). */
const origins = new Map<string, number>();
const span = () => 1.7 * Math.max(700, window.innerHeight);
const TILT_STEP = 1 / 128, TILT_HUE = 60, SILVER = { chroma: 0.012, hue: 250, lift: 0.025, cycles: 2, base: 30, sweep: 150 };

const linear = (value: number) => { const t = value / 255; return t <= 0.04045 ? t / 12.92 : ((t + 0.055) / 1.055) ** 2.4; };
const gamma = (value: number) => Math.max(0, Math.min(255, 255 * (value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055)));

function oklabToRgb(L: number, a: number, b: number, out: number[]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3,
    s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  out[0] = gamma(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  out[1] = gamma(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  out[2] = gamma(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
}

/** The swatch's mean OKLab lightness and chroma (theirs reads a small swatch; ours reads the cover at 64 × 64). */
function readSwatch(url: string): Promise<Swatch | null> {
  let pending = swatches.get(url);
  if (pending) return pending;
  pending = new Promise((resolve) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 64;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return resolve(null);
      context.drawImage(image, 0, 0, 64, 64);
      const { data } = context.getImageData(0, 0, 64, 64);
      let lightness = 0, chroma = 0, count = 0;
      for (let i = 0; i < data.length; i += 4) {
        const r = linear(data[i]), g = linear(data[i + 1]), b = linear(data[i + 2]);
        const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
          m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
          s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
        lightness += 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
        chroma += Math.hypot(1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s);
        count++;
      }
      resolve({ L: Math.min(0.93, Math.max(0.8, lightness / count)), C: Math.min(0.12, Math.max(0.07, chroma / count)), h0: 350 });
    };
    image.onerror = () => resolve(null);
    image.src = url;
  });
  swatches.set(url, pending);
  return pending;
}

/** The colour at document position `t` (in spans), theirs (`ru`): a hue turn without silver, a silver sweep with it. */
function sample(swatch: Swatch, position: number, { offset, silver, tilt, origin }: Params, out: number[]) {
  const t = origin ? position - origin / span() : position, amount = Math.max(0, Math.min(1, silver));
  if (amount <= 0) {
    const hue = ((((swatch.h0 - 360 * t + tilt * TILT_HUE + (180 * offset) / Math.PI) % 360) + 360) % 360) * Math.PI / 180;
    oklabToRgb(swatch.L, swatch.C * Math.cos(hue), swatch.C * Math.sin(hue), out);
    return;
  }
  const mix = (0.5 - 0.5 * Math.cos(t * Math.PI * 2 + tilt * SILVER.cycles)) * amount + (1 - amount),
    hue = (Math.PI / 180) * (SILVER.base - (t - 0.5) * SILVER.sweep + tilt * TILT_HUE * 0.4), grey = (SILVER.hue * Math.PI) / 180;
  oklabToRgb(swatch.L + SILVER.lift * mix * amount, SILVER.chroma * Math.cos(grey) * (1 - mix) + swatch.C * Math.cos(hue) * mix,
    SILVER.chroma * Math.sin(grey) * (1 - mix) + swatch.C * Math.sin(hue) * mix, out);
}

export function FoilSheen({ id, swatch, normal, offset = 0, silver = 0, band = false, className }: {
  /** The book (their material id): origins are kept per book. */
  id: string; swatch: string;
  /** A band over the details (their `data-surface-band` sheet): painted from its own position every frame, so a sticky
   * bar matches the slot under it; it reads the slot's origin and never sets one. */
  band?: boolean;
  /** The scene's focused cover normal (hub `focusBookCoverNormalLiveRef`): the gradient follows the cover's tilt. */
  normal: { current: { x: number; y: number } };
  offset?: number; silver?: number; className?: string;
}) {
  const box = useRef<HTMLDivElement>(null), paint = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = box.current, canvas = paint.current, context = canvas?.getContext("2d");
    if (!element || !canvas || !context) return;
    let colours: Swatch | null = null, visible = false, dirty = true, frame = 0, ticks = 0, docTop = 0;
    let drawn = { top: NaN, span: NaN, key: "" };
    const rgb = [0, 0, 0];
    const params = (): Params => {
      const { x, y } = normal.current;
      return { offset, silver, tilt: Math.round((-y - 0.5 * x) / TILT_STEP) * TILT_STEP, origin: origins.get(id) ?? 0 };
    };
    const measure = () => {
      const rect = element.getBoundingClientRect();
      docTop = rect.top + window.scrollY;
      if (band) return rect;
      const first = document.querySelector("[data-detail-slot]");
      origins.set(id, Math.round(docTop - (first ? first.getBoundingClientRect().top + window.scrollY : docTop)));
      return rect;
    };
    const draw = (swatchColours: Swatch, values: Params) => {
      const { height } = measure(), rows = Math.max(2, Math.min(8192, Math.round(height / 6)));
      if (canvas.height !== rows) canvas.height = rows;
      canvas.width = 1;
      canvas.style.height = height + "px";
      const image = context.createImageData(1, rows), step = height / rows;
      for (let row = 0; row < rows; row++) {
        sample(swatchColours, (docTop + (row + 0.5) * step) / span(), values, rgb);
        image.data.set([rgb[0], rgb[1], rgb[2], 255], row * 4);
      }
      context.putImageData(image, 0, 0);
      canvas.dataset.drawn = "";
    };
    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (!visible || !colours) return;
      if (band || ++ticks % 30 === 0) measure();
      const values = params(), key = values.offset + "|" + values.silver + "|" + values.tilt + "|" + values.origin;
      if (Math.abs(docTop - drawn.top) > 0.5 || span() !== drawn.span) dirty = true;
      if (!dirty && key === drawn.key) return;
      dirty = false;
      draw(colours, values);
      drawn = { top: docTop, span: span(), key };
    };
    let live = true;
    void readSwatch(swatch).then((result) => { if (live) { colours = result; dirty = true; } });
    const seen = new IntersectionObserver((entries) => { visible = entries.some((entry) => entry.isIntersecting); if (visible) dirty = true; });
    seen.observe(element);
    const resized = new ResizeObserver(() => { dirty = true; });
    resized.observe(element);
    frame = requestAnimationFrame(tick);
    return () => { live = false; cancelAnimationFrame(frame); seen.disconnect(); resized.disconnect(); if (!band) origins.delete(id); };
  }, [id, swatch, normal, offset, silver, band]);
  return <div ref={box} aria-hidden="true" data-foil-gradient={band ? "band" : "slot"} className={className}>
    <canvas ref={paint} width={1} height={2}
      className="absolute top-0 left-0 block h-0 w-full opacity-0 transition-opacity duration-[420ms] ease-[ease] data-drawn:opacity-100" />
  </div>;
}
