import { phoneReplacementResponse } from "@/lib/member-auth/phone-replacement";

export const runtime = "nodejs";
export function POST(request: Request): Promise<Response> {
  return phoneReplacementResponse("replace", request);
}
