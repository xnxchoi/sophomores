import { z } from "zod";
import { MemberError, type MemberPrincipal } from "./contracts";
import { acceptMemberRequest, memberJson, memberRequestFailure, readMemberBody } from "./http";
import { hitWindow, windowTable } from "@/utils/server/fixed-window";

const profileInput = z.strictObject({
  name: z.string().refine((value) => !/\p{Cc}/u.test(value)).pipe(z.string().trim().min(1).max(60)),
  expectedUserId: z.uuid().optional(),
});

export function createMemberProfileHandler(deps: {
  origin: string;
  resolvePrincipal: (request: Request) => Promise<Pick<MemberPrincipal, "userId" | "emailVerified"> | null>;
  updateName: (userId: string, name: string) => Promise<string>;
}) {
  return async (request: Request): Promise<Response> => {
    try {
      acceptMemberRequest(request, deps.origin, "PATCH");
      const principal = await deps.resolvePrincipal(request);
      if (!principal) throw new MemberError("UNAUTHENTICATED");
      if (!principal.emailVerified) throw new MemberError("EMAIL_REQUIRED");
      const retryAfter = hitWindow(windowTable("member-profile-write"), principal.userId,
        { max: 10, windowMs: 60_000, maxKeys: 1024, now: Date.now() });
      if (retryAfter !== null) throw new MemberError("RATE_LIMITED");
      const input = profileInput.safeParse(await readMemberBody(request, 5000));
      if (!input.success) throw new MemberError("INVALID_INPUT");
      if (input.data.expectedUserId !== undefined && input.data.expectedUserId !== principal.userId) {
        return memberJson(409, { success: false, error: {
          code: "ACCOUNT_CHANGED", message: "The signed-in account changed.",
        } });
      }
      const name = await deps.updateName(principal.userId, input.data.name);
      return memberJson(200, { success: true, data: { name } });
    } catch (error) { return memberRequestFailure(error); }
  };
}
