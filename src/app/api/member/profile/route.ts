import { correlateUnavailable } from "@/lib/auth/failure-log";
import { denyReviewCustomerOperation, staffAuthOrigin } from "@/lib/auth/review-editor-policy";
import { memberUnavailable } from "@/lib/member-auth/http";
import { createMemberProfileHandler } from "@/lib/member-auth/profile";
import { getPayload } from "@/payload";

export const runtime = "nodejs";
const unavailableLabel = "Member profile update unavailable.";

export async function PATCH(request: Request): Promise<Response> {
  try {
    const denied = denyReviewCustomerOperation(request);
    if (denied) return denied;
    const payload = await getPayload();
    const response = await createMemberProfileHandler({
      origin: staffAuthOrigin(),
      async resolvePrincipal(incoming) {
        const result = await payload.betterAuth.api.getSession({
          headers: incoming.headers, query: { disableCookieCache: true, disableRefresh: true },
        });
        if (!result?.user || !(new Date(result.session.expiresAt).getTime() > Date.now())) return null;
        return {
          userId: result.user.id, emailVerified: result.user.emailVerified === true,
          sessionCreatedAt: new Date(result.session.createdAt),
        };
      },
      async updateName(userId, name) {
        // The canonical member session (including for staff) supplies the only user ID.
        const updated = await payload.update({
          collection: "users", id: userId, user: { id: userId, collection: "users" } as never,
          overrideAccess: false, depth: 0, select: { name: true }, data: { name },
        });
        return updated.name;
      },
    })(request);
    return correlateUnavailable(response, unavailableLabel);
  } catch (error) { return correlateUnavailable(memberUnavailable(), unavailableLabel, error); }
}
