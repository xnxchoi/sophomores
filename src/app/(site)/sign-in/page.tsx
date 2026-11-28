import messages from "../../../../messages/en.json";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { MemberSignInPage } from "@/components/Authentication/member-auth/account-study";
import { ReviewCustomerNoticePage } from "@/components/commerce/review-customer-notice";
import { isReviewCopyRequest } from "@/lib/auth/review-editor-policy";
import { getPayloadMemberRuntime } from "@/lib/member-auth/payload-runtime";
import { purchaseDecision } from "@/lib/commerce/purchase-eligibility";
import { MEMBER_SIGN_IN_PATH, memberCleanCallbackQuery, memberSignInNext } from "@/lib/member-auth/paths";
import { loadPublicMemberCapabilities } from "@/lib/member-auth/public-capabilities.server";

export const metadata = {
  title: messages.PageMetadata.account,
  robots: { index: false, follow: false }
};

/**
 * The sign-in page (owner, 24 Nov: a signed-out /account redirects here; no modal; 26 Nov: a real page, every way in
 * visible). `next` comes from a closed list (MEMBER_SIGN_IN_RETURNS); without a listed one, sign-in ends at shop home.
 * A complete member goes straight on; an account still in setup stays here and finishes it inline.
 */
export default async function SignInPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  await connection();
  const query = await searchParams;
  // A provider's raw error and error_description never stay in the URL: redirect to the clean query first.
  const cleaned = memberCleanCallbackQuery(MEMBER_SIGN_IN_PATH, query, true);
  if (cleaned) redirect(cleaned);
  if (isReviewCopyRequest()) return <ReviewCustomerNoticePage kind="account" />;
  const next = memberSignInNext(query?.next);
  let complete = false;
  if (query.error === undefined) {
    try {
      const runtime = getPayloadMemberRuntime();
      if (runtime) {
        const principal = await runtime.toMemberPrincipal(new Request(runtime.config.origin, { headers: await headers() }));
        complete = await purchaseDecision(principal, runtime.pool) === "eligible";
      }
    } catch { /* The inline flow rechecks status and can report an unavailable service. */ }
  }
  if (complete) redirect(next);
  // Signed in but still in setup (a new social member back from the provider): the flow resumes at the setup step.
  return <MemberSignInPage next={next} initialCapabilities={await loadPublicMemberCapabilities()} />;
}
