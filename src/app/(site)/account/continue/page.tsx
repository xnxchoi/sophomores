import { redirect } from "next/navigation";
import { memberMainSignInHref } from "@/lib/member-auth/sign-in-origin.server";

/** Old bookmarks and issued links have no trustworthy caller. Continue through ordinary sign-in, never a separate setup page. */
export default async function MemberAccountContinuationPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { error } = await searchParams;
  redirect(memberMainSignInHref(undefined, error));
}
