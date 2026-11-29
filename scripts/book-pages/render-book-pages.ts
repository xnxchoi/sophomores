// Draft inside pages for the shop's Open book (Courtney, 29 Nov, item 3: "a reader who opens it sees real spreads, not
// placeholders. Draft from the brand docs; mark anything that needs the owner's words").
//
// Renders one PNG per page at the leaf's aspect (stripe.press maps a page image across the whole leaf, w:h ≈ 0.656, with
// no fitting: .tmp/stripe-notes/slice-D-look-inside.md). Staff upload them in admin, Products → 3D book → Inside pages,
// front then back of each leaf, in file order. These are drafts: the essay adapts docs/design/identity.md (an internal
// working reference whose public use needs the owner's approval), and every fact only the owner can give is printed on
// the page as a bracketed [Owner: …] placeholder, so no draft can pass for final.
//
//   python3 scripts/resource-guard.py --max-gib 4 --timeout 300 --log <log> -- node --import tsx scripts/book-pages/render-book-pages.ts [outDir]

import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const WIDTH = 1312, HEIGHT = 2000;
const root = path.resolve(import.meta.dirname, "../..");
const outDir = path.resolve(process.argv[2] ?? path.join(root, ".tmp/book-pages"));

type Page =
  | { kind: "plain" }
  | { kind: "half-title" }
  | { kind: "title"; title: string; place: string }
  | { kind: "colophon"; lines: string[] }
  | { kind: "heading"; heading: string; lines: string[] }
  | { kind: "epigraph"; text: string }
  | { kind: "prose"; heading?: string; paragraphs: string[]; folio: string; draft: boolean };

const OWNER = (what: string) => `[Owner: ${what}]`;

// Reading order: image 2k is the front of leaf k, 2k+1 its back. Front matter i–x carries no printed folio; set the
// product's Roman pages (details.romanCount) to 10 so the reading bar numbers them i–x and the essay from 1.
const pages: Page[] = [
  { kind: "plain" },
  { kind: "plain" },
  { kind: "half-title" },
  { kind: "plain" },
  { kind: "title", title: OWNER("the book's title"), place: "Seoul" },
  { kind: "colophon", lines: ["© Sophomores", OWNER("year, publisher, printer, edition and ISBN"), "sophomores.co"] },
  { kind: "heading", heading: "Contents", lines: [OWNER("the contents")] },
  { kind: "plain" },
  { kind: "epigraph", text: "Pursuing a life of your own does not mean wanting to pursue it alone." },
  { kind: "plain" },
  { kind: "prose", heading: "Lives of their own", folio: "1", draft: true, paragraphs: [
    "The people who come to Sophomores are living on their own terms. Their interests, work and ambitions may take them somewhere quite different from the life others expect of them. They are following something that matters to them, even while its shape is still becoming clear.",
    "There is a particular energy to having begun to find your footing while there is still so much you want to experience. You can take initiative, make choices, and follow an interest far enough to find out where it leads.",
  ] },
  { kind: "prose", folio: "2", draft: true, paragraphs: [
    "A self-directed life keeps returning you to that feeling. New possibilities bring new decisions, unfamiliar work, and questions you have to answer for yourself. There is excitement in that, alongside slow progress, uncertainty, fear and absurdity.",
    "Living this way takes energy. Frustration and disappointment can wear down your confidence in something you care about. The wish to keep discovering things of your own needs somewhere to be renewed.",
  ] },
  { kind: "prose", heading: "Somewhere to return to", folio: "3", draft: true, paragraphs: [
    "People arrive with different histories, interests and ambitions. Their lives may look very little alike. What they share is a belief in their own selves and the wish to live on their own terms.",
    "Each person is at the centre of their own life, and can also become a deeply invested audience for someone else's: listening, asking, following what happens next.",
  ] },
  { kind: "prose", folio: "4", draft: true, paragraphs: [
    "Sophomores brings these people together, again and again. Lives carry on between gatherings: pursuits change, work develops, plans go awry, and there is more to tell when you meet again.",
    "The hope is that you leave eager to return to your own life, with renewed courage, and with people you are glad to come back and tell about it.",
  ] },
  { kind: "heading", heading: OWNER("the first chapter's title"), lines: [OWNER("the book's own text begins here")] },
  { kind: "plain" },
];

const PAPER = "#f8f4ea", INK = "#1d1d1b", MUTED = "#6f6a60";

function body(page: Page, mark: string): string {
  const owner = (text: string) => text.startsWith("[Owner:") ? `<span style="color:${MUTED}">${text}</span>` : text;
  switch (page.kind) {
    case "plain": return "";
    case "half-title":
      return `<div style="position:absolute;top:30%;left:0;right:0;text-align:center;color:${INK}">${mark.replace("<svg", '<svg style="height:34px;width:auto"')}</div>`;
    case "title":
      return `<div style="position:absolute;top:22%;left:150px;right:150px;color:${INK}">
        ${mark.replace("<svg", '<svg style="height:52px;width:auto"')}
        <p style="margin-top:72px;font-size:64px;line-height:1.1;letter-spacing:-0.02em">${owner(page.title)}</p></div>
        <p style="position:absolute;bottom:170px;left:150px;font-size:26px;letter-spacing:0.04em;text-transform:uppercase;color:${INK}">${page.place}</p>`;
    case "colophon":
      return `<div style="position:absolute;bottom:170px;left:150px;right:150px;font-size:24px;line-height:1.6;color:${INK}">
        ${page.lines.map((line) => `<p>${owner(line)}</p>`).join("")}</div>`;
    case "heading":
      return `<div style="position:absolute;top:22%;left:150px;right:150px;color:${INK}">
        <p style="font-size:26px;letter-spacing:0.06em;text-transform:uppercase">[ ${owner(page.heading)} ]</p>
        ${page.lines.map((line) => `<p style="margin-top:56px;font-size:34px;line-height:1.5">${owner(line)}</p>`).join("")}</div>`;
    case "epigraph":
      return `<p style="position:absolute;top:36%;left:200px;right:200px;font-size:44px;line-height:1.35;letter-spacing:-0.01em;font-style:italic;color:${INK}">${page.text}</p>`;
    case "prose":
      return `<div style="position:absolute;top:${page.heading ? "16%" : "12%"};left:150px;right:150px;color:${INK}">
        ${page.heading ? `<p style="margin-bottom:80px;font-size:26px;letter-spacing:0.06em;text-transform:uppercase">[ ${page.heading} ]</p>` : ""}
        ${page.paragraphs.map((text, index) => `<p style="font-size:36px;line-height:1.5;${index ? "text-indent:1.5em" : ""}">${text}</p>`).join("")}</div>
        ${page.draft ? `<p style="position:absolute;bottom:110px;left:150px;font-size:20px;letter-spacing:0.06em;text-transform:uppercase;color:${MUTED}">Draft · ${OWNER("approve or replace")}</p>` : ""}
        <p style="position:absolute;bottom:110px;right:150px;font-size:24px;color:${INK}">${page.folio}</p>`;
  }
}

async function main() {
  const component = await readFile(path.join(root, "src/components/core/BrandMark/index.tsx"), "utf8");
  // The mark itself, read from BrandMark (never redrawn): its viewBox and path.
  const viewBox = /viewBox="([^"]+)"/.exec(component)?.[1], d = /<path d="([^"]+)"/.exec(component)?.[1];
  if (!viewBox || !d) throw new Error("BrandMark's viewBox or path not found.");
  const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill="currentColor"><path d="${d}"/></svg>`;
  await mkdir(outDir, { recursive: true });
  // The installed Google Chrome, so no browser download is needed.
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const tab = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
    for (const [index, page] of pages.entries()) {
      await tab.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { width: ${WIDTH}px; height: ${HEIGHT}px; position: relative; overflow: hidden; background: ${PAPER};
          font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; text-wrap: pretty; }
      </style></head><body>${body(page, mark)}</body></html>`, { waitUntil: "load" });
      await tab.evaluate(() => document.fonts.ready);
      await tab.screenshot({ path: path.join(outDir, `page-${String(index + 1).padStart(2, "0")}.png`), type: "png" });
    }
    console.log(`Rendered ${pages.length} pages to ${outDir}: leaf k is page ${"2k-1"} (front) and page ${"2k"} (back).`);
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
