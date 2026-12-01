"use client";

import { useEffect, useRef } from "react";
import type { SceneCover, Vendored } from "./stripe-scene";
import type { EditionFinish, EditionFinishName, EditionSticker } from "./_shared/edition-finish";

/**
 * The Edition I book swapping its finish and sticker when another edition is chosen (owner, 30 Nov: one design, told
 * apart "via things like texture difference and adding sticker"). It drives stripe.press's own per-book overrides, the
 * live maps their material reads every frame (04ud: `__bookMaterialOverrideLiveRef` for the surface numbers,
 * `__bookTextureOverrideLiveRef` for the maps, the pair their material tuner writes), with their three.js loader
 * (module 32369 `H5`, `Nk` for a canvas map, their cover filters) and their render wake (76489 `J`). Nothing in the
 * vendored files changes. One coherent motion per change: the surface eases to the new finish while the sticker
 * cross-fades on the cover, about half a second, no pause. Without WebGL there is no material, so nothing runs.
 */
const TEX = "/assets/three/book/";
type Texture = { colorSpace: unknown; minFilter: unknown; magFilter: unknown; needsUpdate: boolean; isCanvasTexture?: boolean;
  userData: Record<string, unknown>; dispose: () => void };
type Three = { H5: new () => { load: (url: string, onLoad: (texture: Texture) => void, onProgress?: unknown, onError?: () => void) => void };
  Nk: new (canvas: HTMLCanvasElement) => Texture; Ik: unknown; Q4: unknown; VV: unknown };
type Overrides = { current: Map<string, Record<string, unknown>> };

/** The surface numbers their material takes (stripe-scene.tsx's stripeBook for the defaults), per finish. */
type Surface = Record<"shininess" | "reflectiveness" | "bumpScaleBase" | "bumpScaleCustom" | "foilOpacity" | "glossOpacity"
  | "glossSpecular" | "clothGloss" | "clothSheen" | "clothWeave" | "clothFibre", number>;
function surfaceOf(finish: EditionFinishName, cover: SceneCover): Surface {
  // stripeBook's own numbers (their book registry's strengths) for a book with these maps.
  const base: Surface = { shininess: 8, reflectiveness: 0.2, bumpScaleBase: cover.bumpBase ? 0.055 : 0.03,
    bumpScaleCustom: cover.bumpCustom ? 0.05 : 0, foilOpacity: cover.foil ? 1.01 : 0,
    glossOpacity: cover.gloss ? 0.06 : 0, glossSpecular: cover.gloss ? 0.6 : 0,
    // Their cloth numbers for a base bump they don't name (77368 `c`): no weave.
    clothGloss: 1, clothSheen: 0, clothWeave: 0, clothFibre: 0 };
  // Cloth: their buckram numbers (77368 `u.shared_bump_buckram`) over our buckram grain, a softer, duller board.
  if (finish === "cloth") return { ...base, shininess: 4, reflectiveness: 0.12, bumpScaleBase: 0.09,
    clothGloss: 0.3, clothSheen: 0.6, clothWeave: 0.3, clothFibre: 0.05 };
  // Gloss: a laminated board, the whole cover glossed unless the edition has its own gloss mask.
  if (finish === "gloss") return { ...base, shininess: 22, reflectiveness: 0.45, glossOpacity: 0.08, glossSpecular: 0.9 };
  return base;
}

/** The maps a finish puts in their slots beyond the book's own: the buckram grain for cloth, a full gloss mask for gloss. */
function mapsOf(finish: EditionFinishName, cover: SceneCover, base: SceneCover) {
  return {
    bumpMapBase: finish === "cloth" ? TEX + "shared/bump_buckram.png" : cover.bumpBase !== base.bumpBase ? cover.bumpBase : undefined,
    glossMap: cover.gloss ?? (finish === "gloss" ? TEX + "shared/diffuse_none.png" : undefined),
    foilMap: cover.foil !== base.foil ? cover.foil : undefined,
    bumpMapCustom: cover.bumpCustom !== base.bumpCustom ? cover.bumpCustom : undefined,
    // The edition's own cover art (a sticker, when it has one, is drawn onto this same art instead).
    diffuseMapCustom: cover.diffuse !== base.diffuse ? cover.diffuse : undefined,
  };
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const SWAP_MS = 520;

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = "async"; image.onload = () => resolve(image); image.onerror = () => reject(new Error("cover image"));
    image.src = url;
  });
}

/** A round sticker on the front board (the atlas's front is x 1044–1920 of 1920; it sits high on the fore-edge side). */
function drawSticker(context: CanvasRenderingContext2D, sticker: EditionSticker, image: HTMLImageElement | null, alpha: number) {
  if (alpha <= 0) return;
  const { width, height } = context.canvas, radius = 0.052 * width, x = 0.9 * width, y = 0.15 * height;
  context.save();
  context.globalAlpha = alpha;
  context.beginPath(); context.arc(x, y, radius, 0, 2 * Math.PI); context.closePath();
  if ("image" in sticker && image) {
    context.clip();
    const scale = Math.max((2 * radius) / image.width, (2 * radius) / image.height);
    context.drawImage(image, x - (image.width * scale) / 2, y - (image.height * scale) / 2, image.width * scale, image.height * scale);
  } else if ("text" in sticker) {
    context.fillStyle = "#f5f2ea"; context.fill();
    context.lineWidth = Math.max(1, radius * 0.03); context.strokeStyle = "#1d1d1b"; context.stroke();
    context.fillStyle = "#1d1d1b"; context.textAlign = "center"; context.textBaseline = "middle";
    let size = radius * 0.9;
    const font = (px: number) => `500 ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
    context.font = font(size);
    while (size > 8 && context.measureText(sticker.text).width > radius * 1.5) { size -= 2; context.font = font(size); }
    context.fillText(sticker.text, x, y + size * 0.04);
  }
  context.restore();
}

const sameSticker = (a: EditionSticker | null, b: EditionSticker | null) =>
  a === b || (!!a && !!b && ("text" in a ? "text" in b && a.text === b.text : "image" in b && a.image === b.image));

export function useEditionFinish({ vendored, enabled, bookID, base, finish }: { vendored: Vendored; enabled: boolean;
  /** The book in the scene (its id in their catalogue). */
  bookID: string | null;
  /** The shared book's own cover maps (as the scene built it). */
  base: SceneCover; finish: EditionFinish | null }) {
  const state = useRef<{ surface: Surface | null; sticker: EditionSticker | null; diffuse: string | null }>({ surface: null, sticker: null, diffuse: null });
  const textures = useRef(new Map<string, Promise<Texture | null>>());
  const drawn = useRef<Texture | null>(null);
  useEffect(() => {
    if (!enabled || !bookID || !finish) return;
    const global = globalThis as { __bookMaterialOverrideLiveRef?: Overrides; __bookTextureOverrideLiveRef?: Overrides };
    const material = global.__bookMaterialOverrideLiveRef, maps = global.__bookTextureOverrideLiveRef;
    let three: Three, wake: () => void;
    try {
      three = vendored.module(32369) as Three;
      const stack = vendored.module(76489) as { J?: () => void };
      wake = () => stack.J?.();
    } catch { return; }
    if (!material || !maps || typeof three?.H5 !== "function" || typeof three.Nk !== "function") return;
    let live = true, frame = 0;
    const own = (texture: Texture) => { texture.colorSpace = three.Ik; texture.minFilter = three.Q4; texture.magFilter = three.VV; return texture; };
    const load = (url: string) => {
      let found = textures.current.get(url);
      if (!found) {
        found = new Promise<Texture | null>((resolve) => { new three.H5().load(url, (texture) => resolve(own(texture)), undefined, () => resolve(null)); });
        textures.current.set(url, found);
      }
      return found;
    };
    const from = state.current.surface ?? surfaceOf("paper", base), to = surfaceOf(finish.finish, finish.cover);
    const before = state.current.sticker, after = finish.sticker;
    const diffuse = finish.cover.diffuse ?? base.diffuse ?? TEX + "cover-placeholder.png";
    const plain = finish.finish === "paper" && !after && finish.cover.diffuse === base.diffuse && Object.values(mapsOf(finish.finish, finish.cover, base)).every((url) => !url);
    void (async () => {
      const wanted = mapsOf(finish.finish, finish.cover, base);
      const loaded = Object.fromEntries(await Promise.all(Object.entries(wanted).map(async ([slot, url]) => [slot, url ? await load(url) : null])));
      // The cover with its sticker: drawn into one canvas map (their diffuse slot), cross-faded frame by frame.
      const stickerChanges = !sameSticker(before, after) || state.current.diffuse !== diffuse;
      let canvas: HTMLCanvasElement | null = null, cover: HTMLImageElement | null = null, art: [HTMLImageElement | null, HTMLImageElement | null] = [null, null];
      let canvasMap: Texture | null = null;
      if (stickerChanges && (before || after)) {
        try {
          cover = await loadImage(diffuse);
          art = await Promise.all([before, after].map((sticker) => sticker && "image" in sticker ? loadImage(sticker.image).catch(() => null) : null)) as typeof art;
          canvas = document.createElement("canvas"); canvas.width = cover.naturalWidth; canvas.height = cover.naturalHeight;
          canvasMap = own(new three.Nk(canvas));
          if (!canvasMap.isCanvasTexture) canvasMap = null;
        } catch { canvas = null; canvasMap = null; }
      }
      if (!live) return;
      const context = canvas?.getContext("2d") ?? null;
      const start = performance.now();
      const step = (now: number) => {
        if (!live) return;
        const t = Math.min(1, (now - start) / SWAP_MS), k = ease(t);
        const surface = Object.fromEntries(Object.keys(to).map((key) => [key, from[key as keyof Surface] + (to[key as keyof Surface] - from[key as keyof Surface]) * k])) as Surface;
        state.current.surface = surface;
        material.current.set(bookID, surface);
        const slots: Record<string, unknown> = {};
        for (const [slot, texture] of Object.entries(loaded)) if (texture) slots[slot] = texture;
        if (context && canvasMap && cover) {
          context.clearRect(0, 0, context.canvas.width, context.canvas.height);
          context.drawImage(cover, 0, 0, context.canvas.width, context.canvas.height);
          if (before) drawSticker(context, before, art[0], 1 - k);
          if (after) drawSticker(context, after, art[1], k);
          canvasMap.needsUpdate = true;
          slots.diffuseMapCustom = canvasMap;
        } else if (!stickerChanges && !slots.diffuseMapCustom) {
          const current = maps.current.get(bookID)?.diffuseMapCustom;
          if (current) slots.diffuseMapCustom = current;
        }
        if (Object.keys(slots).length) maps.current.set(bookID, slots); else maps.current.delete(bookID);
        wake();
        if (t < 1) { frame = requestAnimationFrame(step); return; }
        state.current.sticker = after; state.current.diffuse = diffuse;
        // The cover map the last swap drew is replaced now: free it.
        if (canvasMap && drawn.current && drawn.current !== canvasMap) drawn.current.dispose();
        if (canvasMap) drawn.current = canvasMap;
        // Back to the shared book exactly as built: their material returns to its own numbers and maps.
        if (plain) {
          material.current.delete(bookID); maps.current.delete(bookID); state.current.surface = null; wake();
          drawn.current?.dispose(); drawn.current = null;
        }
      };
      frame = requestAnimationFrame(step);
    })();
    return () => { live = false; cancelAnimationFrame(frame); };
  }, [enabled, bookID, finish, base, vendored]);
  // Leaving the shop: the book's overrides go with it.
  useEffect(() => () => {
    const global = globalThis as { __bookMaterialOverrideLiveRef?: Overrides; __bookTextureOverrideLiveRef?: Overrides };
    if (bookID) { global.__bookMaterialOverrideLiveRef?.current.delete(bookID); global.__bookTextureOverrideLiveRef?.current.delete(bookID); }
  }, [bookID]);
}

/** One edition's finish swap on its own book (owner, 1 Dec: five books), mounted once per edition. Renders nothing. */
export function EditionFinishSwap({ vendored, enabled, bookID, base, finish }: { vendored: Vendored; enabled: boolean;
  bookID: string; base: SceneCover; finish: EditionFinish }) {
  useEditionFinish({ vendored, enabled, bookID, base, finish });
  return null;
}
