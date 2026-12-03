import { correlateUnavailable } from "@/lib/auth/failure-log";
import {
  createRecoveryHandlers,
  recoveryFailure
} from "@/lib/member-auth/recovery/http";
import { getRecoveryRuntime } from "@/lib/member-auth/recovery/runtime";
import { loadRecoveryConfig } from "@/lib/member-auth/recovery/runtime";
import { RecoveryError } from "@/lib/member-auth/recovery/contracts";
export const runtime = "nodejs";
const unavailableLabel = "Member recovery review unavailable.";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const config = loadRecoveryConfig();
    if (!config) return correlateUnavailable(recoveryFailure(), unavailableLabel);
    const { id } = await params;
    const response = await createRecoveryHandlers({
      origin: config.origin,
      service: {
        submit: async () => {
          throw new RecoveryError("FORBIDDEN");
        },
        review: async (requestId, input, principal) => {
          const active = await getRecoveryRuntime();
          if (!active) throw new RecoveryError("UNAVAILABLE");
          return active.service.review(requestId, input, principal);
        }
      },
      resolveStaff: async (current) => {
        const { getPayload } = await import("@/payload");
        const payload = await getPayload();
        const { user } = await payload.auth({ headers: current.headers });
        return user;
      }
    }).review(request, id);
    return correlateUnavailable(response, unavailableLabel);
  } catch (error) {
    return correlateUnavailable(recoveryFailure(), unavailableLabel, error);
  }
}
