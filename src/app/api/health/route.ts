// Liveness probe for the VPS swap (deployment/ops/deploy-swap.sh): the server is up and answering requests.
// It reads nothing and returns no data.
export const dynamic = "force-dynamic";

export function GET() {
  return new Response("ok", { headers: { "Cache-Control": "no-store", "Content-Type": "text/plain" } });
}
