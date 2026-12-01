import config from "@payload-config";
import { getPayload } from "payload";
import { loadCommerceEditionOffer, loadPublishedCommerceEditions } from "@/lib/commerce/editions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "private, no-store" };

/**
 * Whether a book's page can be shown: the same two server reads its page makes first (products/[id]/page.tsx), which must
 * agree on the product. 204 when it can, 404 when it isn't published or can't be read. The proxy asks this before a book's
 * page renders, so a book that can't be shown is a real redirect to the book list (owner, 2 Dec), never a streamed page
 * ((site)/loading.tsx turns a page's own redirect() into a client-side refresh). No body: nothing about the book is sent.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const payload = await getPayload({ config });
    const [catalogue, edition] = await Promise.all([loadPublishedCommerceEditions(payload, undefined, id), loadCommerceEditionOffer(payload, id)]);
    const shown = catalogue.status === "displayable" && Boolean(edition) && catalogue.product.productID === edition?.productID;
    return new Response(null, { status: shown ? 204 : 404, headers: noStore });
  } catch {
    return new Response(null, { status: 404, headers: noStore });
  }
}

export const HEAD = GET;
