/**
 * Renders the mail images from the owner's source files: the wordmark from public/wordmark-b.svg
 * and the Hideaway crest strip from its shared paths. Email clients can't be trusted with SVG or
 * our fonts, so both ship as @2x PNGs with the paper colour baked in (a transparent mark would
 * vanish when Gmail darkens the background). Run: node --import tsx scripts/mail-assets.ts
 */
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import sharp from "sharp";
import { CRESTS_SVG_MARKUP } from "../src/hideaway/components/UX/Invoice/branding";

// Keep in step with the paper and ink colours in src/components/mail/mail-document.tsx.
const paper = "#FBFAF6";
const ink = "#171614";
const out = resolve("public/mail");

async function main() {
  mkdirSync(out, { recursive: true });

  // 908.3 x 98.51 viewBox; 332 x 36 keeps its ratio to 0.02 % and shows at 166 x 18.
  const wordmark = readFileSync(resolve("public/wordmark-b.svg"));
  await sharp(wordmark, { density: 600 }).resize({ width: 332 }).flatten({ background: paper })
    .png({ compressionLevel: 9 }).toFile(resolve(out, "wordmark@2x.png"));

  // 126 x 14 strip; shown at 1.5x (189 x 21) like the Hideaway certificate, rasterized at 2x of that.
  const crests = Buffer.from(CRESTS_SVG_MARKUP.replace("<g>", `<g fill="${ink}">`));
  await sharp(crests, { density: 1200 }).resize({ width: 378, height: 42, fit: "fill" }).flatten({ background: paper })
    .png({ compressionLevel: 9 }).toFile(resolve(out, "crests@2x.png"));

  for (const name of ["wordmark@2x.png", "crests@2x.png"]) {
    const { width, height } = await sharp(resolve(out, name)).metadata();
    console.log(`public/mail/${name} ${width}x${height} ${readFileSync(resolve(out, name)).byteLength} bytes`);
  }
}

main().catch((error: unknown) => { console.error(error); process.exitCode = 1; });
