import "server-only";
import { headers } from "next/headers";
import { authShopOrigin } from "@/lib/auth/shop-host";
import { adapterConfig } from "@/lib/commerce/payments/adapter";
import { nativeProductionCheckoutState } from "@/lib/commerce/payments/native-live";
import { allowsLiveCheckout } from "@/lib/commerce/payments/cutover-access";

export async function readNativeCheckoutState(memberID?: string) {
  try {
    const config = adapterConfig({});
    const state = nativeProductionCheckoutState(config);
    if (state === "disabled" || !allowsLiveCheckout(config.mode, memberID)) return "disabled";
    const incoming = await headers();
    const host = new URL(config.origin).host;
    const shop = state === "live" || state === "inspection" || (state === "test" && host === "preview.sophomores.co")
      ? authShopOrigin(config.origin) : null;
    const requestHost = incoming.get("host");
    if ((requestHost !== host && (!shop || requestHost !== new URL(shop).host)) ||
      (incoming.has("x-forwarded-host") && incoming.get("x-forwarded-host") !== requestHost)) return "disabled";
    return state;
  } catch { return "disabled" as const; }
}

export async function readNativeCheckoutHref(memberID?: string): Promise<"/shop/checkout" | undefined> {
  return (await readNativeCheckoutState(memberID)) === "disabled" ? undefined : "/shop/checkout";
}
