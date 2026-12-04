import assert from "node:assert/strict";
import { test } from "node:test";
import { addSavedCartLine, readSavedCart } from "@/lib/commerce/browser-cart";
import { CART_EXPECTED_MEMBER_HEADER, CART_MERGE_BROWSER_HEADER, cartRefusalMessage } from "@/lib/commerce/cart-refusal";

test("signed-in add uses the owner-pinned quantity merge before any cart panel opens", async () => {
  let reads = 0;
  let writes = 0;
  let current = true;
  let deny = false;
  const other = { id: "existing-item", product: "another-product", quantity: 2 };
  const added = { id: "edition-item", product: "edition", quantity: 1 };
  let items = [other];
  const fetcher: typeof fetch = async (input, init) => {
    assert.equal(init?.cache, "no-store");
    if (String(input).startsWith("/api/users/me?")) {
      reads++;
      return Response.json({ user: { id: "member", cart: { docs: ["cart"] } } });
    }
    assert.match(String(input), /^\/api\/carts\/cart(?:\?|$)/);
    if (init?.method !== "PATCH") return Response.json({ id: "cart", customer: "member", items });
    writes++;
    const headers = new Headers(init.headers);
    assert.equal(headers.get(CART_EXPECTED_MEMBER_HEADER), "member");
    assert.equal(headers.get(CART_MERGE_BROWSER_HEADER), "1");
    assert.deepEqual(JSON.parse(String(init.body)), { items: [{ product: "edition", quantity: 1 }] });
    if (deny) return Response.json({ errors: [{ message: cartRefusalMessage("offer-unavailable") }] }, { status: 409 });
    items = [other, added];
    return Response.json({ doc: { id: "cart", customer: "member", items } });
  };
  const options = { fetcher, stillCurrent: () => current };
  assert.equal((await addSavedCartLine("member", "edition", options)).outcome, "written");
  assert.equal((await addSavedCartLine("member", "edition", options)).outcome, "written");
  assert.deepEqual(await readSavedCart("member", { fetcher }), {
    cartID: "cart", lines: [{ itemID: "existing-item", productID: "another-product", quantity: 2 },
      { itemID: "edition-item", productID: "edition", quantity: 1 }],
  });
  deny = true;
  assert.equal((await addSavedCartLine("member", "edition", options)).outcome, "refused");
  current = false;
  assert.equal((await addSavedCartLine("member", "edition", options)).outcome, "account-changed");
  assert.equal(await readSavedCart("different-member", { fetcher }), undefined);
  assert.equal(reads, 5);
  assert.equal(writes, 3);
});
