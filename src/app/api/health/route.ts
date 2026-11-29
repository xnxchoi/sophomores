// Liveness probe for the VPS swap (deployment/ops/deploy-swap.sh): the server is up, and which build it is. The release
// is the image's commit (RELEASE_ID at build, SOPHOMORES_RELEASE_ID in the image), so the swap can tell the candidate
// from the old container behind the same alias. It reads nothing else and returns no other data.
export const dynamic = "force-dynamic";

export function GET() {
  const release = process.env.SOPHOMORES_RELEASE_ID ?? "unknown";
  return Response.json({ ok: true, release }, { headers: { "Cache-Control": "no-store" } });
}
