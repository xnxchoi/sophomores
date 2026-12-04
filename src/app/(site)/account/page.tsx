/**
 * Why the fuck are we using search params here?
 * Is this really the right way?
 */
import messages from "../../../../messages/en.json";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/server";
import { memberCleanCallbackQuery, memberSignInHref } from "@/lib/member-auth/paths";
import { readHeaderMemberState } from "@/lib/member-auth/header-state.server";
import { getPayloadMemberRuntime } from "@/lib/member-auth/payload-runtime";
import { isReviewCopyRequest } from "@/lib/auth/review-editor-policy";
import { ReviewCustomerNoticePage } from "@/components/commerce/review-customer-notice";
import { AccountSettings, type AccountSettingsLabels } from "@/components/account/account-settings";

export const metadata = {
  title: messages.PageMetadata.account,
  robots: { index: false, follow: false }
};

const labelKeys = ["title", "accountLabel", "accountDescription", "name", "email", "membership", "member", "notMember", "phoneLabel", "phoneDescription", "phoneVerified", "phoneNotVerified", "registrationLabel", "registrationDescription", "registrationTier", "notProvided", "ordersLabel","ordersDescription", "viewOrders", "securityLabel", "securityDescription", "signOut", "switchAccount", "signingOut", "signOutFailed"] as const;

/** Canonical phone status: the member service's phoneBound, read as the header reads membership. Unknown reads as not verified. */
async function readPhoneBound(requestHeaders: Headers): Promise<boolean> {
  try {
    const runtime = getPayloadMemberRuntime();
    if (!runtime) return false;
    const principal = await runtime.toMemberPrincipal(new Request(runtime.config.origin, { headers: requestHeaders }));
    if (!principal) return false;
    return (await runtime.service.status(principal)).phoneBound;
  } catch {
    return false;
  }
}

export default async function MemberAccountStudyPage({
  searchParams
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await connection();
  if (isReviewCopyRequest()) return <ReviewCustomerNoticePage kind="account" />;
  // A failed provider sign-in returns here with ?error=…; log in shows why.
  const query = await searchParams;
  // Provider failures for other flows return here (errorCallbackURL): only a listed next and a recognised code stay.
  const cleaned = memberCleanCallbackQuery("/account", query, true);
  if (cleaned) redirect(cleaned);
  // Owner, 24 Nov: a signed-out visitor is redirected to the sign-in page, never shown the sign-in modal.
  if (!(await currentUser())) redirect(memberSignInHref(query?.next, query?.error));
  // currentUser is cached per request, so this read is the same session check, not a second lookup.
  const user = await currentUser();
  if (!user) redirect(memberSignInHref(query?.next, query?.error));
  // Membership comes from the existing header helper. Owner, 26 Nov: the signed-in account still shows when that check
  // is unavailable; the membership row is left out then, not guessed.
  const requestHeaders = await headers();
  const membership = await readHeaderMemberState(requestHeaders);
  const phoneBound = await readPhoneBound(requestHeaders);
  const t = await getTranslations("AccountSettings");
  const labels: AccountSettingsLabels = Object.fromEntries(labelKeys.map(key => [key, t(key)])) as Record<(typeof labelKeys)[number], string>;
  return (
    <main className="px-4 py-8 md:px-8">
      <AccountSettings
        labels={labels}
        data={{
          name: user.name,
          email: user.email,
          phoneLast4: user.phoneNumber ? user.phoneNumber.replace(/\D/g, "").slice(-4) || null : null,
          phoneNumberVerified: phoneBound,
          ticketTier: user.ticketTier ?? null,
          member: membership.state === "signed-in" ? membership.member : null,
        }}
      />
    </main>
  );
}
