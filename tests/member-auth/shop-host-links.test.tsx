import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { JSDOM } from "jsdom";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
test("hydrated cross-host links let the browser navigate to the configured host in the same tab", async (t) => {
  // Use the real site Link and router link; omit the cursor and animation providers.
  const modules: Record<string, string> = {
    "@/components/core/cursorWrapper": "export function useDomCursor() { return {}; }",
    "@/components/UX/Transition/useTransitionSetter": "export function useTransitionSetter() { return { setGenericPageTransition() {} }; }"
  };
  const sources = new Map(Object.values(modules).map(source => ["data:text/javascript," + encodeURIComponent(source), source]));
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (context.parentURL?.endsWith("/core/Link/Link.tsx") && modules[specifier])
        return { url: "data:text/javascript," + encodeURIComponent(modules[specifier]), shortCircuit: true };
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      const source = sources.get(url);
      return source ? { format: "module", source, shortCircuit: true } : nextLoad(url, context);
    }
  });
  t.after(() => hooks.deregister());
  const { ShopHostContext, SiteHostLink } = await import("@/components/shell/shop-host");
  const mainOrigin = "https://preview.sophomores.co";
  const shopOrigin = "https://shop.preview.sophomores.co";
  const unexpectedNavigation = () => { assert.fail("Cross-host link used the in-app router"); };
  const router: AppRouterInstance = {
    push: unexpectedNavigation, replace: unexpectedNavigation, prefetch: unexpectedNavigation,
    back: unexpectedNavigation, forward: unexpectedNavigation, refresh: unexpectedNavigation, bfcacheId: "fixture"
  };
  for (const commerce of [false, true]) {
    const paths = commerce ? ["/", "/me/orders"] : ["/shop/cart", "/shop", "/shop/invitations"];
    let hydratedClicks = 0;
    const view = <AppRouterContext value={router}><ShopHostContext value={{ commerce, mainOrigin, shopOrigin }}>
      {paths.map(path => <SiteHostLink key={path} site={commerce ? "main" : "shop"} href={path}
        onClick={() => { hydratedClicks++; }}>{path}</SiteHostLink>)}
    </ShopHostContext></AppRouterContext>;
    const dom = new JSDOM("<main>" + renderToString(view) + "</main>", {
      url: (commerce ? shopOrigin : mainOrigin) + (commerce ? "/shop" : "/me")
    });
    const originals = new Map<string, PropertyDescriptor | undefined>();
    for (const [key, value] of Object.entries({ window: dom.window, self: dom.window, document: dom.window.document,
      location: dom.window.location, IS_REACT_ACT_ENVIRONMENT: true })) {
      originals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
      Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    }
    let root: Root | undefined;
    try {
      const container = dom.window.document.querySelector("main")!;
      const browserNavigations: string[] = [];
      dom.window.document.addEventListener("click", event => {
        const link = event.target;
        if (event.defaultPrevented || !(link instanceof dom.window.HTMLAnchorElement)) return;
        browserNavigations.push(link.target + " " + link.href);
        // jsdom has no cross-document navigation; observe the browser default action, then stop it.
        event.preventDefault();
      });
      await act(async () => { root = hydrateRoot(container, view); });
      for (const anchor of container.querySelectorAll("a")) anchor.click();
      assert.equal(hydratedClicks, paths.length);
      assert.deepEqual(browserNavigations, paths.map(path => "_self " + (commerce ? mainOrigin : shopOrigin) + path));
    } finally {
      await act(async () => { root?.unmount(); });
      for (const [key, previous] of originals) {
        if (previous) Object.defineProperty(globalThis, key, previous);
        else Reflect.deleteProperty(globalThis, key);
      }
      dom.window.close();
    }
  }
});
