import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { isReviewCopyRequest } from "@/lib/auth/review-editor-policy";
import { authenticateCommerceMember } from "@/lib/commerce/access";
import { getPayload } from "@/payload";
import { PageFrame } from "@/components/commerce/page-frame";
import { CommerceOrders } from "@/components/commerce/orders";
import { memberMainSignInHref } from "@/lib/member-auth/sign-in-origin.server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("PageMetadata");
  return {
    title: t("orders"),
    robots: { index: false, follow: false }
  };
}

export default async function OrderListPage() {
  const user = isReviewCopyRequest() ? null : await authenticateCommerceMember(await getPayload(), await headers());
  if (!user) redirect(memberMainSignInHref("/me/orders"));
  const t = await getTranslations("Customer.app_site_me_orders_page");
  return <PageFrame title={t("title")} displayTitle>
    <CommerceOrders key={String(user.id)} customerID={String(user.id)} />
  </PageFrame>;
}
