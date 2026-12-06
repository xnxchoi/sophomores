import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { NextIntlClientProvider } from "next-intl";
import messages from "../../messages/en.json";

test("an acknowledged definitive refund refusal survives a failed document refresh without offering retry", async (t) => {
  const dom = new JSDOM("<!doctype html><body></body>", { url: "https://vault.example.test" });
  t.after(() => dom.window.close());
  for (const [key, value] of Object.entries({ window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true })) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => before ? Object.defineProperty(globalThis, key, before) : Reflect.deleteProperty(globalThis, key));
  }
  const { createElement } = await import("react");
  const mockUI = {
    Button: (props: React.ComponentProps<"button">) => createElement("button", props),
    TextInput: ({ label, path, ...props }: React.ComponentProps<"input"> & { label: string; path: string }) =>
      createElement("label", { htmlFor: path }, label, createElement("input", { ...props, id: path })),
    CheckboxInput: () => null, FieldLabel: () => null, ReactSelect: () => null,
    useDocumentInfo: () => ({ id: "fixture-order", data: {
      commerceVersion: "commerce-v1", commerceSnapshot: { eventID: null, quantity: 1 },
      latestOrderRequest: { id: "33e4d56b-e915-4b58-8718-80ed5e5859df", kind: "cancel", state: "approved",
        reason: "changed-mind", received: false, inspected: false, refundRecorded: false, canDecline: false, defectInspectionRequired: false },
    }, setData: () => assert.fail("Failed refresh must not overwrite the saved snapshot") }),
    useFormModified: () => false,
    useConfig: () => ({ config: { routes: { api: "/api" } } }),
  };
  const key = "__orderRefundPanelFixture";
  Object.defineProperty(globalThis, key, { value: mockUI, configurable: true });
  t.after(() => Reflect.deleteProperty(globalThis, key));
  const url = new URL("./fixtures/order-refund-ui.cjs", import.meta.url).href;
  const css = new URL("../support/empty-font.cjs", import.meta.url).href;
  const hook = registerHooks({
    resolve(specifier, context, next) {
      if (context.parentURL?.includes("/payload/admin/commerce/")) {
        if (specifier === "@payloadcms/ui") return { url, shortCircuit: true };
        if (specifier.endsWith(".css")) return { url: css, shortCircuit: true };
      }
      return next(specifier, context);
    },
  });
  t.after(() => hook.deregister());
  const calls: string[] = [];
  t.mock.method(globalThis, "fetch", async (_: unknown, init: RequestInit) => {
    calls.push(init.method ?? "GET");
    return init.method === "POST"
      ? Response.json({ outcome: "refused", providerType: "NOT_CANCELABLE_PAYMENT", definitive: true, fenceRelease: "unconfirmed" })
      : new Response(null, { status: 503 });
  });
  const { act, fireEvent, render } = await import("@testing-library/react/pure");
  const { OperationPanel } = await import("@/payload/admin/commerce/operation-panel");
  const view = render(<NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
    <OperationPanel kind="order" operatorID="staff" />
  </NextIntlClientProvider>);
  try {
    fireEvent.change(view.getByLabelText(messages.Staff.orderControls.requestDecisionReason), { target: { value: "Audited fixture" } });
    await act(async () => { fireEvent.click(view.getByRole("button", { name: messages.Staff.orderControls.retryApprovedRefund })); });
    assert.deepEqual(calls, ["POST", "GET"]);
    assert.match(view.getByRole("status").textContent ?? "", /Toss refused the refund \(NOT_CANCELABLE_PAYMENT\)/);
    assert.ok(view.getByRole("status").textContent?.includes(messages.Staff.operationPanel.refundFenceReleaseUnconfirmed));
    assert.ok(!view.getByRole("status").textContent?.includes("Toss didn't answer"));
    assert.equal(view.queryByRole("button", { name: messages.Staff.operationPanel.retryExactOperation }), null);
    assert.equal(view.queryByRole("button", { name: messages.Staff.orderControls.retryApprovedRefund }), null);
  } finally { view.unmount(); }
});
