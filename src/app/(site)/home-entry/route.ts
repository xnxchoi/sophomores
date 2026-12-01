import config from "@payload-config";
import { getPayload } from "payload";
import { cookies } from "next/headers";
import { homeGateResponse, readHomeEntry } from "@/lib/content/home-entry.server";
import { warpEntryCookie } from "@/lib/content/home";
import { authMode } from "@/lib/preview-auth/runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Where a "/" without the Warp cookie (or a staff draft preview) is decided. next.config.ts rewrites "/" here before
 * any page renders, so the answer is a real redirect, never a page that streams and then hops ((site)/loading.tsx
 * would turn a page's redirect() into a client-side meta refresh; Next 16 docs, redirect). Inside the owner's window:
 * a window pass and one way back to "/?entry", which this gate never catches. Otherwise: the default home
 * (src/lib/content/home.ts).
 */
export async function GET() {
  const entry = await readHomeEntry(() => getPayload({ config }));
  // The team preview (passcode gate) opens the Teaser by default, as /pre-launch already allows it; the public site keeps
  // the window and the shop default (owner, 1 Dec: "teaser by default - on preview only for now").
  const teamPreview = (() => { try { return authMode() === "protected"; } catch { return false; } })();
  return homeGateResponse({ entry, now: Date.now(), passCookie: (await cookies()).get(warpEntryCookie)?.value, teamPreview });
}

export const HEAD = GET;
