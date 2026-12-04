import { NextResponse } from "next/server";
import { shopOrigin } from "./shop-host";

/** A book's page address (/shop/products/<id>, /shop/editions/<id>) or its reading address (/shop/editions/<id>/page/<folio>). */
const BOOK_PAGE = /^\/shop\/(products|editions)\/([A-Za-z0-9_-]{1,100})(?:\/page\/[^/]+)?$/;

/** How long a page load waits for the check before the page itself decides (its own redirect, client-side). */
const CHECK_MS = 3000;

/**
 * A book that can't be shown goes back to the book list (owner, 2 Dec: "maybe we should just go back to the book list
 * page"). For a page load of a book's address, the proxy asks the server itself (products/[id]/shown) whether the book
 * can be shown, forwarding the visitor's cookie so the preview gate applies as usual; on 404 the answer is a real 307 to
 * /shop/editions, the book list, before any page renders. Any other answer, or no answer in time, lets the page load and decide for itself.
 *
 * The check goes to this server's own listener, 127.0.0.1:PORT (the container sets PORT=3000, which the deploy swap's
 * health check uses too), never to the request's Host.
 */
export async function bookRedirect(pathname: string, cookie: string | null, fallbackOrigin: string): Promise<NextResponse | null> {
  const match = BOOK_PAGE.exec(pathname);
  if (!match) return null;
  try {
    const check = await fetch(`http://127.0.0.1:${process.env.PORT || 3000}/shop/products/${match[2]}/shown`, {
      headers: cookie ? { cookie } : {}, cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(CHECK_MS),
    });
    if (check.status !== 404) return null;
  } catch {
    return null;
  }
  // Back to where it was listed: the shelf for an edition's page, the shop for a product page (owner, 4 Dec). On the shop
  // host when there is one, otherwise on `fallbackOrigin` (the proxy's choice). Always absolute: Next's proxy adapter
  // rejects a relative Location ("Invalid URL", a 500).
  const list = match[1] === "editions" ? "/shop/editions" : "/shop";
  return new NextResponse(null, { status: 307, headers: { Location: new URL(list, shopOrigin() ?? fallbackOrigin).toString(), "Cache-Control": "private, no-store" } });
}
