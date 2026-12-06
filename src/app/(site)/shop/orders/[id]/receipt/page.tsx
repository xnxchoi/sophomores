import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { OrderDetail } from "../../../../_commerce/order-detail";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("PageMetadata");
  return {
    title: t("order"),
    robots: { index: false, follow: false },
    referrer: "no-referrer" as const
  };
}

export default async function PurchaseReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  return <OrderDetail id={(await params).id} purchase />;
}
