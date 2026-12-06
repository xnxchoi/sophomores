import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { JSDOM } from "jsdom";
import { NextIntlClientProvider } from "next-intl";
import { NextRequest } from "next/server";
import { TransitionRouter } from "next-transition-router";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { getURLFromRedirectError } from "next/dist/client/components/redirect";
import { commercePaymentIntentPrefix } from "@/lib/member-auth/browser-copies";
import { proxy } from "@/proxy";
import messages from "../../messages/en.json";

test("hydrated cross-host links let the browser navigate to the configured host in the same tab", async (t) => {
  // Keep the actual navigation components; stub unrelated device UI, persistence and provider inputs.
  const modules: Record<string, string> = {
    "@/components/core/cursorWrapper": "export function useDomCursor() { return {}; }",
    "@/components/UX/Transition/useTransitionSetter": "export function useTransitionSetter() { return { setGenericPageTransition() {} }; }",
    "@payloadcms/plugin-ecommerce/client/react": `
      export const useEcommerce = () => ({ user: { id: "fixture-member" } });
      export const useCart = () => ({ cart: { id: "fixture-cart" } });
      export const usePayments = () => ({});
    `,
    "@/components/core/Button": "export const ActionButton = () => null; export const Button = () => null; export const CopyButton = () => null;",
    "next/server": "export const connection = async () => {};",
    "next-intl/server": 'export const getLocale = async () => "en"; export const getTranslations = async () => key => key;',
    "payload": "export const getPayload = async () => ({}); export const createLocalReq = () => { throw new Error('Signed-out order request'); };",
    "@payload-config": "export default {};",
    "@/lib/commerce/catalogue": `
      export const loadPublishedCommerceShipping = async () => ({ title: "Shipping", shippingFeeKRW: 3000, dispatchSchedule: "Weekdays" });
      export const loadPublishedCommerceDisclosure = async () => null;
    `,
    "@/payload/globals/business-info": "export const parseBusinessInformation = () => ({ policies: {} }); export const loadBusinessInformation = async () => parseBusinessInformation();",
    "@/payload/globals/help-content": "export const parseHelpCopy = () => ({}); export const loadHelpCopy = async () => parseHelpCopy();",
    "../../_long-form/editorial-page": "export const EditorialPage = ({ children }) => children;",
    "../../_long-form/contents-nav": "export const ContentsNav = () => null;",
    "../../_long-form/long-form": "export const editorDocument = () => null; export const LongFormDocument = () => null; export const LongFormSections = () => null; export const documentOutline = () => null; export const sectionsContents = () => [];",
    "../../_commerce/seller-contact": "export const selectHelpContact = () => null; export const HelpContact = () => null;",
    "next/headers": "export const headers = async () => new Headers(document.cookie ? { cookie: document.cookie } : {});",
    "@/payload": `
      export const getPayload = async () => ({ collections: { users: { config: { auth: { strategies: [{
        name: "better-auth",
        authenticate: async ({ headers }) => {
          const cookie = headers.get("cookie");
          if (cookie && cookie !== "session=expired-fixture") throw new Error("Unexpected fixture session");
          return { user: null };
        }
      }] } } } } });
    `,
    "@/lib/commerce/receipt/http": "export const readOrderDetail = () => { throw new Error('Signed-out order read'); }; export const receiptPrincipal = () => null;",
    "@/lib/commerce/bank-transfer": "export const expireOwnedTransfer = () => { throw new Error('Signed-out transfer read'); };",
    "@/components/commerce/receipt": "export const InvoiceCertificate = () => null; export const OrderRecordView = () => null; export const TransferInstructions = () => null;",
    "@/components/commerce/order-after-sale": "export const OrderAfterSale = () => null;",
    "./page.client": "export const SavedAddresses = () => null;"
  };
  const sources = new Map(Object.values(modules).map(source => ["data:text/javascript," + encodeURIComponent(source), source]));
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      const parent = (context.parentURL ?? "").replace(/%5Bid%5D/gi, "[id]");
      if (/\/(?:core\/Link\/Link|commerce\/(?:payment|orders)|help\/shipping\/page|me\/(?:orders(?:\/\[id\])?|settings\/addresses)\/page)\.tsx$/.test(parent) && modules[specifier])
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
  const { CommercePayment } = await import("@/components/commerce/payment");
  const { CommerceOrders } = await import("@/components/commerce/orders");
  const { default: ShippingHelpPage } = await import("@/app/(site)/help/shipping/page");
  const { default: OrderListPage } = await import("@/app/(site)/me/orders/page");
  const { default: OrderDetailPage } = await import("@/app/(site)/me/orders/[id]/page");
  const { default: AddressesSettingsPage } = await import("@/app/(site)/me/settings/addresses/page");
  const { default: ContinuePage } = await import("@/app/(site)/account/continue/page");
  const orderID = "6d6482f3-78c2-49ef-a041-b29e207a409e";
  const attempt = {
    version: 1, cartID: "fixture-cart", transactionID: "f8c813da-9ba4-4d16-9513-d3956348ce4a",
    paymentID: "58fac75e55c1411f8e8768eaaa1b29eb"
  };
  t.mock.method(globalThis, "fetch", async (url: string) => {
    if (url === "/api/payments/toss/pending") return Response.json({ attempts: [] });
    if (url.startsWith("/api/orders?")) return Response.json({ docs: [], page: 1, totalPages: 0, totalDocs: 0, hasNextPage: false });
    assert.match(url, /^\/api\/payments\/toss\/result\?/);
    return Response.json({ ...attempt, orderID, outcome: "confirmed" });
  });
  const mainOrigin = "https://sophomores.co";
  const shopOrigin = "https://shop.sophomores.co";
  for (const [key, value] of Object.entries({ PREVIEW_AUTH_MODE: "public", NEXT_PUBLIC_SERVER_URL: mainOrigin, SHOP_HOST: new URL(shopOrigin).host })) {
    const previous = process.env[key];
    process.env[key] = value;
    t.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key] = previous; });
  }
  const pushes: string[] = [];
  const unexpectedNavigation = () => { assert.fail("Cross-host link used the in-app router"); };
  const router: AppRouterInstance = {
    push: href => { pushes.push(href); }, replace: unexpectedNavigation, prefetch: unexpectedNavigation,
    back: unexpectedNavigation, forward: unexpectedNavigation, refresh: unexpectedNavigation, bfcacheId: "fixture"
  };
  const signedOutPages = [
    { path: "/me/orders", next: "/me/orders", render: OrderListPage },
    { path: "/me/orders/" + orderID, next: "/me/orders", render: () => OrderDetailPage({ params: Promise.resolve({ id: orderID }) }) },
    { path: "/me/settings/addresses", next: "/me/settings/addresses", render: AddressesSettingsPage },
    { path: "/account/continue", next: "/shop", render: () => ContinuePage({ searchParams: Promise.resolve({}) }) }
  ];
  const surfaces = [
    ...["account", "shop", "completed-payment", "orders", "shipping-help"].map(surface => ({ surface, page: null })),
    ...["signed-out", "expired-session"].flatMap(surface => signedOutPages.map(page => ({ surface, page })))
  ];
  for (const { surface, page } of surfaces) {
    const sessionUnavailable = page !== null;
    const commerce = surface === "shop" || surface === "completed-payment" || surface === "orders" || sessionUnavailable;
    const paths = commerce ? ["/", "/me", "/sign-in"] : ["/shop/cart", "/me/orders", "/me/settings/addresses"];
    let hydratedClicks = 0;
    const content = surface === "completed-payment" ? <CommercePayment recovery providerUnavailable />
      : surface === "orders" ? <CommerceOrders customerID="fixture-member" />
      : surface === "shipping-help" ? await ShippingHelpPage()
      : page ? <SiteHostLink site="shop" href={page.path} prefetch={false}>{page.path}</SiteHostLink>
      : paths.map(path => <SiteHostLink key={path} site={commerce ? "main" : "shop"} href={path}
        onClick={() => { hydratedClicks++; }}>{path}</SiteHostLink>);
    const view = <AppRouterContext value={router}><TransitionRouter><ShopHostContext value={{ commerce, mainOrigin, shopOrigin }}>
      <NextIntlClientProvider locale="en" timeZone="Asia/Seoul" messages={messages}>{content}</NextIntlClientProvider>
    </ShopHostContext></TransitionRouter></AppRouterContext>;
    const dom = new JSDOM("<main>" + renderToString(view) + "</main>", {
      url: (commerce ? shopOrigin : mainOrigin) + (surface === "completed-payment" ? "/shop/payment" : commerce ? "/shop" : "/me")
    });
    const originals = new Map<string, PropertyDescriptor | undefined>();
    for (const [key, value] of Object.entries({ window: dom.window, self: dom.window, document: dom.window.document,
      location: dom.window.location, Event: dom.window.Event, IS_REACT_ACT_ENVIRONMENT: true })) {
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
      if (surface === "completed-payment")
        dom.window.sessionStorage.setItem(commercePaymentIntentPrefix + "fixture-member", JSON.stringify(attempt));
      if (surface === "expired-session") dom.window.document.cookie = "session=expired-fixture; Path=/";
      await act(async () => { root = hydrateRoot(container, view); });
      if (page) {
        const link = container.querySelector("a");
        assert.ok(link);
        await act(async () => { link.click(); });
        assert.deepEqual(pushes.splice(0), [page.path]);
        // Run the actual server page a Flight navigation would request, not a substitute redirect.
        await assert.rejects(page.render(), error => {
          assert.ok(error instanceof Error);
          assert.equal(getURLFromRedirectError(error as Parameters<typeof getURLFromRedirectError>[0]), mainOrigin + "/sign-in?next=" + page.next);
          return true;
        });
        assert.deepEqual(browserNavigations, []);
      } else if (surface === "completed-payment") {
        const viewOrder = messages.Customer.components_commerce_payment.viewOrder;
        const link = [...container.querySelectorAll("a")].find(anchor => anchor.textContent === viewOrder);
        assert.ok(link, "the real payment panel recovered a confirmed order");
        const path = "/me/orders/" + orderID;
        assert.equal(link.href, shopOrigin + path);
        await act(async () => { link.click(); });
        assert.deepEqual(pushes.splice(0), [path]);
        assert.deepEqual(browserNavigations, []);
        const response = await proxy(new NextRequest(link.href, {
          headers: { host: new URL(shopOrigin).host, accept: "text/html" }
        }));
        assert.equal(response.status, 200);
        assert.equal(response.headers.get("location"), null);
      } else if (surface === "orders" || surface === "shipping-help") {
        const label = surface === "orders" ? messages.Customer.components_commerce_orders.shop : "shop";
        const link = [...container.querySelectorAll("a")].find(anchor => anchor.textContent === label);
        assert.ok(link, surface + " exposes a Shop link");
        await act(async () => { link.click(); });
        if (commerce) {
          assert.deepEqual(pushes.splice(0), ["/shop"]);
          assert.deepEqual(browserNavigations, []);
        } else {
          assert.deepEqual(pushes.splice(0), []);
          assert.deepEqual(browserNavigations, ["_self " + shopOrigin + "/shop"]);
        }
        const destination = new URL(link.href);
        const response = await proxy(new NextRequest(destination, { headers: { host: destination.host, accept: "text/html" } }));
        assert.equal(response.status, 200);
        assert.equal(response.headers.get("location"), null);
      } else {
        for (const anchor of container.querySelectorAll("a")) anchor.click();
        assert.equal(hydratedClicks, paths.length);
        assert.deepEqual(browserNavigations, paths.map(path => "_self " + (commerce ? mainOrigin : shopOrigin) + path));
      }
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
