import { correlateUnavailable } from "@/lib/auth/failure-log";
import {
  createRecoveryHandlers,
  recoveryFailure
} from "@/lib/member-auth/recovery/http";
import { getRecoveryRuntime } from "@/lib/member-auth/recovery/runtime";
import { loadRecoveryConfig } from "@/lib/member-auth/recovery/runtime";
import { RecoveryError } from "@/lib/member-auth/recovery/contracts";
export const runtime = "nodejs";
const unavailableLabel = "Member recovery submission unavailable.";
export async function POST(request: Request): Promise<Response> {
  try {
    const config = loadRecoveryConfig();
    if (!config) return correlateUnavailable(recoveryFailure(), unavailableLabel);
    const response = await createRecoveryHandlers({
      origin: config.origin,
      service: {
        submit: async (input) => {
          const active = await getRecoveryRuntime();
          if (!active) throw new RecoveryError("UNAVAILABLE");
          return active.service.submit(input);
        }
      }
    }).submit(request);
    return correlateUnavailable(response, unavailableLabel);
  } catch (error) {
    return correlateUnavailable(recoveryFailure(), unavailableLabel, error);
  }
}
