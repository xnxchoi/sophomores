"use client";

import { useTranslations } from "next-intl";

/**
 * The cart's loading state, drawn as the cart itself (owner, 4 Dec: no loading words on screen): one row per line with a
 * thumbnail, two text bars and a price bar, then the totals rows, so the real lines arrive into the same heights. Neutral
 * token fills with a pulse. The loading words stay for screen readers only.
 */
export function CartSkeleton({ rows = 2 }: { rows?: number }) {
  const t = useTranslations("Customer.components_commerce_cart");
  return <div aria-busy="true" role="status" className="animate-pulse">
    <span className="sr-only">{t("loading")}</span>
    <ul aria-hidden="true" className="divide-y divide-border border-y border-border">
      {Array.from({ length: rows }, (_, index) => <li key={index} className="flex items-start gap-4 py-4">
        <div className="size-14 shrink-0 bg-muted" />
        <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
          <div className="h-3 w-3/4 bg-muted" />
          <div className="h-3 w-1/3 bg-muted" />
        </div>
        <div className="h-3 w-12 shrink-0 bg-muted" />
      </li>)}
    </ul>
    <div aria-hidden="true" className="mt-4 flex flex-col gap-3">
      <div className="h-3 w-1/2 bg-muted" />
      <div className="h-3 w-1/3 bg-muted" />
    </div>
  </div>;
}
