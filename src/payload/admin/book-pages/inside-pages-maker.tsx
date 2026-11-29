"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button, useConfig, useDocumentInfo, useForm, useFormFields, useFormModified } from "@payloadcms/ui";
import { formatAdminURL } from "payload/shared";
import "@/styles/staff-login.css";

/**
 * Make the book's inside pages (owner, 29 Nov: "I want PDF upload directly … Draft page generator should be inside. We
 * can choose between PDF or draft. And we can style it"). Both sources are drawn in this staff member's browser, one page
 * at a time, at the leaf's size (1312 × 2000, w:h ≈ 0.656: stripe.press maps a page across the whole leaf) and uploaded
 * as JPEG to media; then the product's draft gets the new page list (book.pages) and the page reloads.
 * - PDF: read from the staff member's disk with pdf.js (pdfjs-dist, loaded only here); the PDF itself is never uploaded,
 *   so the unreleased book is not public. pdf.js runs on the main thread (its worker module imported directly).
 * - Draft: the draft rows and style in this form (book.draft), with the logo from public/wordmark-b.svg in the ink colour.
 *   Text is set in the machine's Helvetica Neue, as the site's sans is.
 * A run that fails deletes the images it uploaded; a run that succeeds deletes the previous run's images (named
 * `book-<product>-…`). The form must be saved first: the reload would drop unsaved edits.
 */
const WIDTH = 1312, HEIGHT = 2000, QUALITY = 0.85;
const SANS = `"Helvetica Neue", Helvetica, Arial, sans-serif`;
type Source = "pdf" | "draft";
type DraftPage = { kind?: string; heading?: string | null; body?: string | null; folio?: string | null };
type DraftStyle = { paper?: string | null; ink?: string | null; typeSize?: number | null; leading?: number | null; margin?: number | null };
type Pages = { count: number; draw: (index: number) => Promise<Blob> };

export function InsidePagesMaker() {
  const t = useTranslations("Staff.schema");
  const { id } = useDocumentInfo();
  const source = useFormFields(([fields]) => fields["page.book.insideSource"]?.value);
  if (source !== "pdf" && source !== "draft") return <p className="staff:my-4 staff:text-(--theme-elevation-600)">{t("bookMakerImagesMode")}</p>;
  if (!id) return <p className="staff:my-4">{t("bookMakerSaveDocFirst")}</p>;
  return <Maker id={String(id)} source={source} />;
}

function Maker({ id, source }: { id: string; source: Source }) {
  const t = useTranslations("Staff.schema");
  const { config } = useConfig();
  const { getDataByPath } = useForm();
  const modified = useFormModified();
  const [file, setFile] = useState<File | null>(null);
  const [from, setFrom] = useState(""), [to, setTo] = useState("");
  const [status, setStatus] = useState<string | null>(null), [failed, setFailed] = useState(false), [busy, setBusy] = useState(false);
  const api = (path: `/${string}`) => formatAdminURL({ apiRoute: config.routes.api, path });

  async function run() {
    setBusy(true); setFailed(false);
    const uploaded: string[] = [];
    const prefix = `book-${id}-`, stamp = Date.now().toString(36);
    try {
      const pages = source === "pdf" ? await pdfPages() : await draftPages();
      if (!pages) return;
      for (let index = 0; index < pages.count; index++) {
        setStatus(t("bookMakerRendering", { current: index + 1, total: pages.count }));
        const blob = await pages.draw(index);
        setStatus(t("bookMakerUploading", { current: index + 1, total: pages.count }));
        uploaded.push(await upload(blob, `${prefix}${stamp}-${String(index + 1).padStart(4, "0")}.jpg`, index + 1));
      }
      setStatus(t("bookMakerSaving"));
      await savePages(uploaded);
      await deleteOlder(prefix, uploaded).catch(() => undefined);
      setStatus(t("bookMakerDone", { count: uploaded.length }));
      window.location.reload();
    } catch (error) {
      await deleteMedia(uploaded).catch(() => undefined);
      setFailed(true);
      setStatus(t("bookMakerFailed", { reason: error instanceof Error ? error.message : String(error) }));
    } finally {
      setBusy(false);
    }
  }

  /** The chosen PDF's pages in range, each fitted (contained) on a white leaf. */
  async function pdfPages(): Promise<Pages | null> {
    if (!file) { setFailed(true); setStatus(t("bookMakerNoPdf")); return null; }
    setStatus(t("bookMakerReading"));
    const pdfjs = await import("pdfjs-dist");
    // The worker module run on this thread (pdf.js's own fallback, globalThis.pdfjsWorker), so no worker URL to bundle.
    // @ts-expect-error The worker build ships no type declarations; it is imported only for its side effect.
    await import("pdfjs-dist/build/pdf.worker.min.mjs");
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const first = from ? Number(from) : 1, last = to ? Number(to) : pdf.numPages;
    if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1 || last > pdf.numPages || first > last) {
      setFailed(true); setStatus(t("bookMakerBadRange", { total: pdf.numPages })); return null;
    }
    return { count: last - first + 1, draw: async (index) => {
      const page = await pdf.getPage(first + index);
      const natural = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(WIDTH / natural.width, HEIGHT / natural.height) });
      const canvas = leaf();
      const dx = (WIDTH - viewport.width) / 2, dy = (HEIGHT - viewport.height) / 2;
      await page.render({ canvas, viewport, background: "#ffffff", transform: [1, 0, 0, 1, dx, dy] }).promise;
      page.cleanup();
      return jpeg(canvas);
    } };
  }

  /** The draft rows as laid-out pages, in the draft's style. */
  async function draftPages(): Promise<Pages | null> {
    const draft = (getDataByPath("page.book.draft") ?? {}) as { pages?: DraftPage[] | null; style?: DraftStyle | null };
    const rows = draft.pages ?? [];
    if (rows.length === 0) { setFailed(true); setStatus(t("bookMakerNoDraft")); return null; }
    const style = resolveStyle(draft.style ?? {});
    const logo = await loadLogo(style.ink);
    return { count: rows.length, draw: async (index) => {
      const canvas = leaf(style.paper);
      drawDraftPage(canvas.getContext("2d")!, rows[index]!, style, logo);
      return jpeg(canvas);
    } };
  }

  async function upload(blob: Blob, name: string, number: number) {
    const form = new FormData();
    form.append("file", new File([blob], name, { type: "image/jpeg" }));
    form.append("_payload", JSON.stringify({ alt: `Book page ${number}` }));
    const response = await fetch(api("/media"), { method: "POST", body: form, credentials: "same-origin" });
    if (!response.ok) throw new Error(`upload ${response.status}`);
    const body = await response.json() as { doc?: { id?: string | number } };
    if (body.doc?.id == null) throw new Error("upload without id");
    return String(body.doc.id);
  }

  /** Writes the new list onto the product's draft, keeping every other page field as saved. */
  async function savePages(mediaIDs: string[]) {
    const url = api(`/products/${encodeURIComponent(id)}?draft=true&depth=0`);
    const current = await fetch(url, { credentials: "same-origin", cache: "no-store" });
    if (!current.ok) throw new Error(`read ${current.status}`);
    const doc = await current.json() as { page?: { book?: Record<string, unknown> } & Record<string, unknown> };
    const page = { ...(doc.page ?? {}), book: { ...(doc.page?.book ?? {}), insideSource: source, pages: mediaIDs.map((image) => ({ image })) } };
    const response = await fetch(url, { method: "PATCH", credentials: "same-origin", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ page }) });
    if (!response.ok) throw new Error(`save ${response.status}`);
  }

  /** The earlier runs' images for this product, now unused. */
  async function deleteOlder(prefix: string, keep: string[]) {
    const query = new URLSearchParams({ "where[filename][like]": prefix, limit: "1000", depth: "0" });
    const response = await fetch(api(`/media?${query}`), { credentials: "same-origin", cache: "no-store" });
    if (!response.ok) return;
    const { docs } = await response.json() as { docs: { id: string | number; filename?: string }[] };
    await deleteMedia(docs.filter((doc) => doc.filename?.startsWith(prefix) && !keep.includes(String(doc.id))).map((doc) => String(doc.id)));
  }

  async function deleteMedia(ids: string[]) {
    for (let start = 0; start < ids.length; start += 50) {
      const query = new URLSearchParams();
      ids.slice(start, start + 50).forEach((mediaID, index) => query.append(`where[id][in][${index}]`, mediaID));
      await fetch(api(`/media?${query}`), { method: "DELETE", credentials: "same-origin" });
    }
  }

  return <div className="staff:my-6 staff:flex staff:flex-col staff:gap-4 staff:rounded staff:border staff:border-solid staff:border-(--theme-elevation-150) staff:p-5">
    <p className="staff:m-0 staff:font-medium">{t("bookMakerTitle")}</p>
    {source === "pdf" && <>
      <label className="staff:flex staff:flex-col staff:gap-1">
        <span>{t("bookMakerPdfFile")}</span>
        <input type="file" accept="application/pdf" disabled={busy} onChange={(event) => setFile(event.currentTarget.files?.[0] ?? null)} />
        <span className="staff:text-(--theme-elevation-600)">{t("bookMakerPdfHelp")}</span>
      </label>
      <div className="staff:flex staff:flex-wrap staff:items-end staff:gap-3">
        <label className="staff:flex staff:flex-col staff:gap-1">{t("bookMakerFrom")}
          <input type="number" min={1} inputMode="numeric" value={from} disabled={busy} onChange={(event) => setFrom(event.currentTarget.value)} className="staff:min-h-[44px] staff:w-28" /></label>
        <label className="staff:flex staff:flex-col staff:gap-1">{t("bookMakerTo")}
          <input type="number" min={1} inputMode="numeric" value={to} disabled={busy} onChange={(event) => setTo(event.currentTarget.value)} className="staff:min-h-[44px] staff:w-28" /></label>
        <span className="staff:text-(--theme-elevation-600)">{t("bookMakerRangeHelp")}</span>
      </div>
    </>}
    {modified && <p className="staff:m-0">{t("bookMakerSaveFirst")}</p>}
    <div><Button buttonStyle="primary" size="medium" disabled={busy || modified} onClick={() => void run()} className="staff:m-0 staff:min-h-[44px]">{t("bookMakerButton")}</Button></div>
    {status && <p role="status" aria-live="polite" className={failed ? "staff:m-0 staff:text-(--theme-error-500)" : "staff:m-0"}>{status}</p>}
  </div>;
}

function leaf(paper = "#ffffff") {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH; canvas.height = HEIGHT;
  const context = canvas.getContext("2d")!;
  context.fillStyle = paper; context.fillRect(0, 0, WIDTH, HEIGHT);
  return canvas;
}

function jpeg(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("image")), "image/jpeg", QUALITY));
}

type Style = { paper: string; ink: string; size: number; leading: number; margin: number };
function resolveStyle(style: DraftStyle): Style {
  const colour = (value: string | null | undefined, fallback: string) => value && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
  return { paper: colour(style.paper, "#f8f4ea"), ink: colour(style.ink, "#1d1d1b"), size: style.typeSize ?? 36,
    leading: style.leading ?? 1.5, margin: style.margin ?? 150 };
}

/** The logo file (public/wordmark-b.svg), recoloured to the ink. */
async function loadLogo(ink: string) {
  const svg = (await (await fetch("/wordmark-b.svg")).text()).replace(/fill="#[0-9a-fA-F]{3,8}"/g, `fill="${ink}"`);
  const image = new Image();
  image.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  await image.decode();
  return image;
}

function drawDraftPage(context: CanvasRenderingContext2D, page: DraftPage, style: Style, logo: HTMLImageElement) {
  const { margin: m, size, ink } = style, width = WIDTH - 2 * m;
  const heading = page.heading?.trim() ?? "", body = page.body?.trim() ?? "";
  const font = (px: number, italic = false) => { context.font = `${italic ? "italic " : ""}${px}px ${SANS}`; };
  // The bracketed, tracked section label ("[ CONTENTS ]").
  const label = (text: string, y: number) => {
    font(size * 0.72); context.letterSpacing = `${size * 0.04}px`;
    context.fillText(`[ ${text.toUpperCase()} ]`, m, y); context.letterSpacing = "0px";
  };
  const logoAt = (y: number, height: number, centred: boolean) => {
    const w = height * (logo.naturalWidth / logo.naturalHeight);
    context.drawImage(logo, centred ? (WIDTH - w) / 2 : m, y, w, height);
  };
  context.textBaseline = "top"; context.fillStyle = ink;
  switch (page.kind) {
    case "logo": logoAt(HEIGHT * 0.3, size * 0.95, true); break;
    case "title":
      logoAt(HEIGHT * 0.22, size * 1.45, false);
      if (heading) { font(size * 1.78); wrap(context, heading, m, HEIGHT * 0.22 + size * 3.4, width, size * 1.96, false); }
      if (body) { font(size * 0.72); context.letterSpacing = `${size * 0.03}px`; context.fillText(body.toUpperCase(), m, HEIGHT - 170 - size); context.letterSpacing = "0px"; }
      break;
    case "colophon": {
      font(size * 0.67); const lines = body.split("\n"), step = size * 0.67 * 1.6;
      lines.forEach((line, index) => context.fillText(line, m, HEIGHT - 170 - (lines.length - index) * step));
      break;
    }
    case "contents": case "heading":
      if (heading) label(heading, HEIGHT * 0.22);
      font(size * 0.94);
      body.split("\n").reduce((y, line) => wrap(context, line, m, y, width, size * 0.94 * style.leading, false), HEIGHT * 0.22 + size * 2.2);
      break;
    case "epigraph":
      font(size * 1.22, true); wrap(context, body || heading, m + 50, HEIGHT * 0.36, width - 100, size * 1.22 * 1.35, false);
      break;
    case "prose": {
      let y = heading ? HEIGHT * 0.16 : HEIGHT * 0.12;
      if (heading) { label(heading, y); y += size * 2.4; }
      font(size);
      body.split(/\n\s*\n/).forEach((paragraph, index) => { y = wrap(context, paragraph.replace(/\s*\n\s*/g, " "), m, y, width, size * style.leading, index > 0); });
      break;
    }
    default: break;   // plain: the paper alone
  }
  if (page.folio?.trim()) {
    font(size * 0.67); context.textAlign = "right";
    context.fillText(page.folio.trim(), WIDTH - m, HEIGHT - 110 - size * 0.67); context.textAlign = "left";
  }
}

/** Word-wraps `text` into `width` from (x, y); the first line indented 1.5em when `indent`. Returns the next line's y. */
function wrap(context: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, lineHeight: number, indent: boolean) {
  const em = Number.parseFloat(/(\d+(?:\.\d+)?)px/.exec(context.font)?.[1] ?? "16");
  let line = "", first = true, cursor = y;
  const flush = () => { context.fillText(line, x + (first && indent ? em * 1.5 : 0), cursor); cursor += lineHeight; line = ""; first = false; };
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > width - (first && indent ? em * 1.5 : 0)) { flush(); line = word; } else line = candidate;
  }
  if (line) flush();
  return cursor;
}
