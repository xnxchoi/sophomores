import { phoneReplacementResponse } from "@/lib/member-auth/phone-replacement";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, context: Context): Promise<Response> {
  return phoneReplacementResponse("status", request, (await context.params).id);
}
export async function DELETE(request: Request, context: Context): Promise<Response> {
  return phoneReplacementResponse("cancel", request, (await context.params).id);
}
