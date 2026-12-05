import { correlateUnavailable } from "@/lib/auth/failure-log";
import { createPhoneIdentifierHandlers, identifierUnavailable } from "@/lib/member-auth/identifier-http";
import { getPayloadMemberRuntime } from "@/lib/member-auth/payload-runtime";

export const runtime = "nodejs";
const unavailableLabel = "Member identification unavailable.";

async function handle(request: Request, operation: "start" | "clear"): Promise<Response> {
  try {
    const active = getPayloadMemberRuntime();
    if (!active || (!active.identifier && active.config.verificationSecret !== null))
      return correlateUnavailable(identifierUnavailable(), unavailableLabel);
    const response = await createPhoneIdentifierHandlers({ origin: active.config.origin, identifier: active.identifier })[operation](request);
    return correlateUnavailable(response, unavailableLabel);
  } catch (error) { return correlateUnavailable(identifierUnavailable(), unavailableLabel, error); }
}
export const POST = (request: Request) => handle(request, "start");
export const DELETE = (request: Request) => handle(request, "clear");
