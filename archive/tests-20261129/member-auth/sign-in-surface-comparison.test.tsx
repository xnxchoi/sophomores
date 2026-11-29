import assert from "node:assert/strict";
import { test } from "node:test";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EnglishMessages } from "../fixtures/english-messages";
import { AccountPhaseViews } from "@/components/Authentication/account-phase-views";
import { SignInSurfaceProvider } from "@/components/Authentication/member-auth/field-feedback";

// Auth asked for the standalone page and the checkout sheet side by side (msg_f49151690d4c): the same entry step, once
// inside the /sign-in surface and once outside it, as the sheet renders it.
const base = {
  phase: "entry",
  flow: "login",
  locale: "en",
  headingId: "h",
  email: "member@example.com",
  code: "",
  phone: "",
  recipient: "",
  message: "",
  remaining: "0:00",
  checked: false,
  copied: false,
  copyFailed: false,
  visible: true,
  busy: false,
  invalid: "email",
  failure: null,
  resendRemaining: 0,
  googleDisabled: true,
  onField: () => {},
  onAction: () => {}
} as unknown as ComponentProps<typeof AccountPhaseViews>;

function render(surface: boolean) {
  const step = <AccountPhaseViews {...base} />;
  return renderToStaticMarkup(
    <EnglishMessages>
      {surface ? <SignInSurfaceProvider value>{step}</SignInSurfaceProvider> : step}
    </EnglishMessages>
  );
}

const liveSpans = (html: string) => html.match(/<span[^>]*aria-live="[^"]*"[^>]*>/g) ?? [];
const emailInput = (html: string) => html.match(/<input[^>]*id="h-email"[^>]*>/)?.[0] ?? "";

test("on /sign-in the email field is outlined and the failure wears the designed row; the sheet keeps both as they were", () => {
  const page = render(true);
  const sheet = render(false);
  // The field: the outlined StudyField on the page, the drawn line in the sheet; the same input attributes in both.
  assert.match(emailInput(page), /rounded-xl/);
  assert.doesNotMatch(page, /data-arc-control/);
  assert.match(sheet, /data-arc-control=""/);
  assert.doesNotMatch(emailInput(sheet), /rounded-xl/);
  for (const html of [page, sheet]) {
    assert.match(emailInput(html), /aria-invalid="true"/);
    assert.match(emailInput(html), /aria-describedby="h-feedback"/);
    assert.match(emailInput(html), /autoComplete="email"|autocomplete="email"/);
  }
  // The failure: the designed row only on the page; the announcing spans are identical in both.
  assert.match(page, /data-field-feedback="alert"/);
  assert.doesNotMatch(sheet, /data-field-feedback/);
  assert.ok(liveSpans(page).length > 0);
  assert.deepEqual(liveSpans(page), liveSpans(sheet));
});
