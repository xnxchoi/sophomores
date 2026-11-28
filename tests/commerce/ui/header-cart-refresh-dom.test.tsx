import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import { Suspense, useState } from "react";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { setupCartDom } from "../../fixtures/commerce/cart-dom";
import { HeaderCartRefresh, useHeaderCartRefresh, useHideHeaderCartCount, useHeaderCartViewer, useVerifiedHeaderCart } from "../../../src/components/auth/header-cart-refresh";

import type { HeaderCartSnapshot } from "../../../src/lib/commerce/header-cart-count.server";

const realFetch = globalThis.fetch;
let env: Awaited<ReturnType<typeof setupCartDom>>;
before(async () => { env = await setupCartDom(); });
afterEach(() => { env.ui.cleanup(); globalThis.fetch = realFetch; });
after(async () => { await env.restore(); });

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}

function Count({ count, viewer }: { count: Promise<HeaderCartSnapshot>; viewer: string | null }) {
  const snapshot = useVerifiedHeaderCart(count, viewer);
  return <>Cart count: {snapshot?.count ?? "none"}</>;
}

function Entry({ count }: { count: Promise<HeaderCartSnapshot> }) {
  const hide = useHideHeaderCartCount();
  const viewer = useHeaderCartViewer();
  const refresh = useHeaderCartRefresh();
  return <>
    <button onClick={() => refresh?.("cart", "a")}>Cart saved</button>
    <button onClick={() => refresh?.("viewer")}>Account changed</button>
    {hide || viewer === undefined ? <span>Count hidden</span>
      : <Suspense fallback={<span>Count loading</span>}><Count count={count} viewer={viewer} /></Suspense>}
  </>;
}

const countOf = (viewer: string, count: number) => ({ viewer, count });
const sessionOf = (id: string) => Response.json({ user: { id } });

function fixture({ replace = true, initialViewer = Promise.resolve(sessionOf("a")) } = {}) {
  const replies: ReturnType<typeof deferred<HeaderCartSnapshot>>[] = [];
  const initial = Promise.resolve(countOf("a", 2));
  let session = initialViewer;
  globalThis.fetch = () => session;
  let arrive!: (response: Promise<HeaderCartSnapshot>) => void;
  function Layout() {
    const [count, setCount] = useState<Promise<HeaderCartSnapshot>>(initial);
    arrive = setCount;
    return <AppRouterContext.Provider value={router}>
      <HeaderCartRefresh cart={count}><Entry count={count} /></HeaderCartRefresh>
    </AppRouterContext.Provider>;
  }
  const router: AppRouterInstance = {
    back() {}, forward() {}, push() {}, replace() {}, prefetch() {}, bfcacheId: "header-count-test",
    refresh() {
      const reply = deferred<HeaderCartSnapshot>();
      replies.push(reply);
      if (replace) arrive(reply.promise);
    },
  };
  env.ui.render(<Layout />);
  const screen = env.ui.screen;
  const click = (name: string) => env.ui.fireEvent.click(screen.getByRole("button", { name }));
  const change = (id: string) => { session = Promise.resolve(sessionOf(id)); click("Account changed"); };
  const land = async (index: number, snapshot: HeaderCartSnapshot) => {
    await env.ui.waitFor(() => assert.ok(replies[index]));
    await env.ui.act(async () => { replies[index].resolve(snapshot); });
  };
  return { replies, screen, click, change, land, arrive };
}

test("initial unknown does not show even a settled layout count", async () => {
  const pending = deferred<Response>();
  const { screen } = fixture({ initialViewer: pending.promise });
  assert.ok(screen.getByText("Count hidden"));
  assert.equal(screen.queryByText("Cart count: 2") === null, true);
  await env.ui.act(async () => { pending.resolve(sessionOf("a")); });
  assert.ok(await screen.findByText("Cart count: 2"));
});

test("a same-viewer refresh leaves the server count visible until its replacement is ready", async () => {
  const { screen, click, land } = fixture();
  assert.ok(await screen.findByText("Cart count: 2"));
  click("Cart saved");
  assert.ok(screen.getByText("Cart count: 2"));
  await land(0, countOf("a", 3));
  assert.ok(await screen.findByText("Cart count: 3"));
});

test("a pending cart refresh for A cannot reveal its count once B is confirmed", async () => {
  const { screen, click, change, land } = fixture();
  assert.ok(await screen.findByText("Cart count: 2"));
  click("Cart saved");
  change("b");
  assert.equal(screen.queryByText("Cart count: 2") === null, true);
  await land(0, countOf("a", 3));
  assert.equal(screen.queryByText("Cart count: 3") === null, true);
  await land(1, countOf("b", 0));
  assert.ok(await screen.findByText("Cart count: 0"));
});

test("an unrelated layout arrival cannot unmask A after the viewer switches to B", async () => {
  const { screen, change, land, arrive } = fixture({ replace: false });
  assert.ok(await screen.findByText("Cart count: 2"));
  change("b");
  assert.equal(screen.queryByText("Cart count: 2") === null, true);
  // A replacement promise alone (even after the refresh settles) is not proof.
  await land(0, null);
  await env.ui.act(async () => { arrive(Promise.resolve(countOf("a", 4))); });
  assert.ok(await screen.findByText("Cart count: none"));
  assert.equal(screen.queryByText("Cart count: 4") === null, true);
  await env.ui.act(async () => { arrive(Promise.resolve(null)); });
  assert.ok(await screen.findByText("Cart count: none"));
  await env.ui.act(async () => { arrive(Promise.resolve(countOf("b", 0))); });
  assert.ok(await screen.findByText("Cart count: 0"));
});

test("A to B to C never reveals a delayed B count to C", async () => {
  const { screen, change, land, arrive } = fixture({ replace: false });
  assert.ok(await screen.findByText("Cart count: 2"));
  change("b");
  await land(0, null);
  change("c");
  await land(1, null);
  await env.ui.act(async () => { arrive(Promise.resolve(countOf("b", 6))); });
  assert.ok(await screen.findByText("Cart count: none"));
  assert.equal(screen.queryByText("Cart count: 6") === null, true);
  assert.equal(screen.queryByText("Cart count: 2") === null, true);
  await env.ui.act(async () => { arrive(Promise.resolve(countOf("c", 1))); });
  assert.ok(await screen.findByText("Cart count: 1"));
});
