import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { NextIntlClientProvider } from "next-intl";
import messages from "../../messages/en.json";

test("Vault email requires submit; a full pasted code verifies once", async (t) => {
  const dom = new JSDOM("<!doctype html><body></body>", { url: "https://vault.example.test" });
  t.after(() => dom.window.close());
  for (const [key, value] of Object.entries({
    window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : Reflect.deleteProperty(globalThis, key));
  }
  const operations: string[] = [];
  let finishVerification: ((response: Response) => void) | undefined;
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = new URL(input instanceof Request ? input.url : String(input)).pathname;
    operations.push(path);
    if (path.endsWith("/send-verification-otp")) return Response.json({ delivered: true });
    assert.equal(path, "/api/auth/sign-in/email-otp");
    assert.equal(JSON.parse(init?.body as string).otp, "AB12CD");
    return new Promise<Response>((resolve) => { finishVerification = resolve; });
  });
  const { act, fireEvent, render } = await import("@testing-library/react/pure");
  const { StaffLoginForm } = await import("@/payload/admin/staff-login-form");
  const view = render(
    <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
      <StaffLoginForm nextPath="/vault" available />
    </NextIntlClientProvider>
  );
  try {
    const form = view.container.querySelector("form")!;
    fireEvent.change(view.getByLabelText(messages.Staff.staffLoginForm.email), { target: { value: "staff@example.test" } });
    assert.equal(operations.length, 0);
    await act(async () => { fireEvent.submit(form); });
    const code = view.getByLabelText(messages.Staff.staffLoginForm.signInCode);
    fireEvent.change(code, { target: { value: "AB12CD" } });
    fireEvent.paste(code, { clipboardData: { getData: () => "ab12" } });
    fireEvent.paste(code, { clipboardData: { getData: () => "ab12!d" } });
    assert.deepEqual(operations, ["/api/auth/email-otp/send-verification-otp"]);
    await act(async () => {
      fireEvent.paste(code, { clipboardData: { getData: () => " ab-12 cd " } });
    });
    assert.deepEqual(operations, ["/api/auth/email-otp/send-verification-otp", "/api/auth/sign-in/email-otp"]);
    await act(async () => { fireEvent.submit(form); });
    assert.equal(operations.length, 2);
    await act(async () => { finishVerification?.(Response.json({ code: "INVALID_OTP" }, { status: 400 })); });
    await act(async () => { fireEvent.submit(form); });
    assert.deepEqual([...operations], [
      "/api/auth/email-otp/send-verification-otp", "/api/auth/sign-in/email-otp", "/api/auth/sign-in/email-otp"
    ]);
    await act(async () => { finishVerification?.(Response.json({ code: "INVALID_OTP" }, { status: 400 })); });
  } finally { view.unmount(); }
});
