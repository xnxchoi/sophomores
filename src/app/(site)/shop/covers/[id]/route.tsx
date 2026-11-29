import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { ImageResponse } from "next/og";
import { getPayload } from "payload";
import config from "@payload-config";
import { createTranslator } from "next-intl";
import english from "../../../../../../messages/en.json";
import korean from "../../../../../../messages/ko.json";
import { loadShelfStandIn } from "../../shop-shelf";

/**
 * A shelf stand-in's closed-book cover (owner, 30 Nov: past events as closed books, "cover = event name + date"), drawn
 * from its CMS record into the 3D book's cover atlas (1920 × 1300: back 0–875, spine 875–1044, front 1044–1920, as the
 * product's cover art fields describe). The scene loads it like any cover map. No wordmark: the brand mark is the
 * BrandMark component's alone. Pretendard carries the Korean titles. Colours are the palette's (utils/palette.ts:
 * titanium board, carbon ink, singer stone spine), written out because Satori's `tw` takes literal classes only. Only a stand-in on the shelf now has a cover.
 */
const font = readFile(resolve("public/fonts/Pretendard/Pretendard-Regular.otf"));

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const locale = new URL(request.url).searchParams.get("locale") === "ko" ? "ko" : "en";
  const standIn = await loadShelfStandIn(await getPayload({ config }), id, locale).catch(() => null);
  if (!standIn) return new Response(null, { status: 404 });
  // An empty Korean string shows the English (the shared catalogue's fallback).
  const label = (key: "pastEvent" | "lostInSeoul") => createTranslator({ locale, messages: locale === "ko" ? korean : english,
    namespace: "Customer.components_commerce_book_offer" })(key) || english.Customer.components_commerce_book_offer[key];
  const line = standIn.startsAt ? new Intl.DateTimeFormat(locale, { timeZone: "Asia/Seoul", dateStyle: "long" }).format(new Date(standIn.startsAt))
    : standIn.line;
  return new ImageResponse(
    <div tw="flex h-full w-full bg-[#E4E6EA] text-[#141518]">
      <div tw="flex h-full w-[875px]" />
      <div tw="flex h-full w-[169px] items-center justify-center bg-[#CED4D8]">
        <div tw="flex w-[1100px] rotate-90 justify-center text-[44px]">{standIn.title}</div>
      </div>
      <div tw="flex h-full w-[876px] flex-col justify-between px-[88px] py-[110px]">
        <div tw="flex text-[30px] uppercase tracking-[0.06em]">{label(standIn.kind === "event" ? "pastEvent" : "lostInSeoul")}</div>
        <div tw="flex flex-col">
          <div tw="flex text-[104px] leading-[1.05] tracking-[-0.02em]">{standIn.title}</div>
          {line && <div tw="mt-[36px] flex text-[40px] leading-[1.3]">{line}</div>}
        </div>
      </div>
    </div>,
    { width: 1920, height: 1300, fonts: [{ name: "Pretendard", data: await font, weight: 400, style: "normal" }],
      // Its record can change in the CMS: a short shared cache, never an immutable one.
      headers: { "Cache-Control": "public, max-age=300" } },
  );
}
