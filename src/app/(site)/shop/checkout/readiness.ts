import "server-only";
import { headers } from "next/headers";
import { adapterConfig } from "@/lib/commerce/portone/adapter";
import { nativeLiveCheckoutReady } from "@/lib/commerce/portone/native-live";

export async function readNativeCheckoutHref(): Promise<"/shop/checkout" | undefined> {
  try {
    const config = adapterConfig({});
    if (!nativeLiveCheckoutReady(config)) return undefined;
    const incoming = await headers();
    const host = new URL(config.origin).host;
    if (incoming.get("host") !== host || (incoming.has("x-forwarded-host") && incoming.get("x-forwarded-host") !== host)) return undefined;
    return "/shop/checkout";
  } catch { return undefined; }
}
