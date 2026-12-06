// Liveness probe for the VPS swap (deployment/ops/deploy-swap.sh): the server is up, and which build it is. The release
// is the image's commit (RELEASE_ID at build, SOPHOMORES_RELEASE_ID in the image), so the swap can tell the candidate
// from the old container behind the same alias. During a cutover it also reports whether the operator-only gate is still active (no member identifier).
import { liveCheckoutRestricted } from "@/lib/commerce/payments/cutover-access";

export const dynamic = "force-dynamic";

export function GET() {
  const release = process.env.SOPHOMORES_RELEASE_ID ?? "unknown";
  const cutoverRestricted = process.env.TOSS_LIVE_CUTOVER_OPERATOR_ID === undefined ? undefined : liveCheckoutRestricted();
  return Response.json({ ok: true, release, cutoverRestricted }, { headers: { "Cache-Control": "no-store" } });
}
