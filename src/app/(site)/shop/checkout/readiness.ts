import "server-only";

// No customer entry while the mounted native Pay adapter is held. Evaluate per request, never via a client flag.
export async function readNativeCheckoutHref(): Promise<"/shop/checkout" | undefined> {
  return undefined;
}
