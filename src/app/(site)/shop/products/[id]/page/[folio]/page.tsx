import ShopProductPage from "@/app/(site)/shop/products/[id]/page";

export { generateMetadata } from "@/app/(site)/shop/products/[id]/page";

/**
 * A reading address, /shop/products/<id>/page/<folio>: the same shop page as the product's address, with that product's
 * pages opened on the folio's spread (stripe.press's /book/<slug>/page/<folio>, rendered by their home page factory).
 * Our products have no slug, so the product ID stands in (components/commerce/shop/use-reading-address.tsx). The
 * address bar reaches it in place while reading; this route makes a reload or a copied link render it instead of a 404.
 */
export default function ShopProductSpreadPage({ params }: { params: Promise<{ id: string; folio: string }> }) {
  return <ShopProductPage params={params} />;
}
