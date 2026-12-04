"use client";

import { useTranslations } from "next-intl";
import { Progress } from "@/components/arc/progress/progress";

/**
 * Free-shipping progress (owner, 4 Dec: build now, connect the threshold later from Payload). Arc's progress bar carries
 * the bar; the line above it says what is left, and says so once the threshold is reached.
 */
export function ShippingProgress({ subtotalKRW, thresholdKRW }: { subtotalKRW: number; thresholdKRW: number }) {
  const t = useTranslations("Customer.components_commerce_cart");
  if (!(thresholdKRW > 0)) return null;
  const remaining = Math.max(0, thresholdKRW - subtotalKRW);
  return <div className="mt-3 pl-3.5">
    <p className="text-[12px] leading-[1.5]">{remaining > 0 ? t("shippingRemaining", { amount: remaining.toLocaleString("ko-KR") }) : t("shippingReached")}</p>
    <Progress className="mt-2" value={Math.min(subtotalKRW, thresholdKRW)} max={thresholdKRW} label={t("shippingProgressLabel")} />
  </div>;
}
