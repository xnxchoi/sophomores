import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Link } from "@/components/core/Link/Link";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { SubRouteHeader } from "@/components/settings/SubRouteHeader";
import { getPayload } from "@/payload";
import { authenticateCommerceMember } from "@/lib/commerce/access";
import { receiptPrincipal } from "@/lib/commerce/receipt/http";
import { memberMainSignInHref } from "@/lib/member-auth/sign-in-origin.server";
import { SavedAddresses } from "./page.client";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("PageMetadata");
  return {
    title: t("addressesSettings"),
    robots: { index: false, follow: false },
  };
}

export default async function AddressesSettingsPage() {
  // The same member check the order detail uses; its principal pins every address read and write to this account.
  const user = await authenticateCommerceMember(await getPayload(), await headers());
  if (!user) redirect(memberMainSignInHref("/me/settings/addresses"));
  const t = await getTranslations("Customer.app_site_me_settings_addresses_page");

  return (
    <section className="dark space-y-6 text-foreground">
      <SubRouteHeader title={t("title")} className="[&_a]:min-h-11" />
      <p className="max-w-prose text-base leading-relaxed text-muted-foreground">{t("description")}</p>
      <SavedAddresses principal={receiptPrincipal(user)} />
      <div className="flex flex-wrap gap-x-6 gap-y-1 border-t border-border pt-3">
        <Link
          href="/me/orders"
          className="group/focus inline-flex min-h-12 items-center rounded-sm text-sm underline decoration-current/40 underline-offset-4 hover:decoration-current"
        >
          <FocusShape className="outline-offset-4">{t("orders")}</FocusShape>
        </Link>
        <Link
          href="/help/shipping"
          className="group/focus inline-flex min-h-12 items-center rounded-sm text-sm underline decoration-current/40 underline-offset-4 hover:decoration-current"
        >
          <FocusShape className="outline-offset-4">{t("help")}</FocusShape>
        </Link>
      </div>
    </section>
  );
}
