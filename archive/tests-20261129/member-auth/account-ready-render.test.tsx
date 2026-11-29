import messages from "../../messages/en.json";
import { EnglishMessages } from "../fixtures/english-messages";
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { AccountReady, type AccountReadyPasskey } from "@/components/Authentication/member-auth/account-ready";

const noop = () => {};
const passkey: AccountReadyPasskey = { pending: false, checking: false, disabled: false, notice: null, onClick: noop };
const render = (props: Partial<Parameters<typeof AccountReady>[0]> = {}) => renderToStaticMarkup(
  <EnglishMessages><AccountReady busy={false} onSignOut={noop} {...props} /></EnglishMessages>
);

test("account ready shows the signed-in email, the caller's one action, a quiet passkey and Sign out; no setup copy", () => {
  const html = render({
    email: "member@example.com",
    completionAction: <button type="button" data-caller-primary="">Back to tickets</button>,
    passkey
  });
  assert.match(html, /data-account-ready-identity=""[\s\S]*member@example\.com/);
  assert.equal(html.match(/data-caller-primary=""/g)?.length, 1);
  assert.match(html, new RegExp(`data-account-ready-passkey=""[^>]*>[\\s\\S]*?${messages.MemberAuth.addAPasskey}`));
  assert.doesNotMatch(html.match(/<button[^>]*data-account-ready-passkey=""[^>]*>/)?.[0] ?? "", /border-border|bg-foreground/,
    "the passkey offer is a text action, never a stacked full button");
  assert.match(html, new RegExp(`data-account-ready-sign-out=""[^>]*>[\\s\\S]*?${messages.MemberAuth.signOut}<`));
  assert.equal(html.includes(messages.MemberAuth.emailAndPhoneConfirmed), false);
  assert.equal(html.includes("transfer to the hosted site"), false);
});

test("without an email the row is absent, and without a passkey only Sign out remains", () => {
  const html = render();
  assert.doesNotMatch(html, /data-account-ready-identity|data-account-ready-passkey/);
  assert.match(html, /data-account-ready-sign-out=""/);
});

const passkeyButton = (html: string) => html.match(/<button[^>]*data-account-ready-passkey=""[^>]*>/)?.[0] ?? "";

test("a passkey without a handler, or while busy, is disabled; with a handler it is enabled", () => {
  assert.match(passkeyButton(render({ passkey: { ...passkey, onClick: undefined } })), / disabled=""/);
  assert.match(passkeyButton(render({ passkey: { ...passkey, pending: true, onClick: undefined } })), / disabled=""/);
  assert.match(passkeyButton(render({ passkey, busy: true })), / disabled=""/);
  assert.doesNotMatch(passkeyButton(render({ passkey })), / disabled=""/);
});

test("both text controls keep a 44px minimum width for short locales", () => {
  const html = render({ passkey });
  assert.match(passkeyButton(html), /min-w-11/);
  assert.match(html.match(/<button[^>]*data-account-ready-sign-out=""[^>]*>/)?.[0] ?? "", /min-w-11/);
});

test("an added passkey says so without claiming a local-only account", () => {
  const html = render({ passkey: { ...passkey, notice: "added" } });
  assert.match(html, new RegExp(`role="status"[^>]*>${messages.MemberAuth.passkeyAdded}<`));
  assert.equal(html.includes(messages.MemberAuth.notices["passkey-added"]), false);
  assert.equal(/local account/i.test(html), false);
});

test("an unconfirmed passkey offers the session check and says why", () => {
  const html = render({ passkey: { ...passkey, pending: true } });
  assert.match(html, new RegExp(`data-account-ready-passkey=""[^>]*>[\\s\\S]*?${messages.MemberAuth.checkPasskeySession}`));
  assert.ok(html.includes(messages.MemberAuth.passkeyRegistrationUnconfirmed.replaceAll("'", "&#x27;")));
});
