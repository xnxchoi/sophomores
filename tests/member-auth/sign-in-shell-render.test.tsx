import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { SignInShell } from "@/components/Authentication/member-auth/sign-in-shell";
import { FieldFeedback } from "@/components/Authentication/member-auth/field-feedback";

test("the sign-in shell is one main with one h1, a near-black ground, centred, flat on phones and carded from sm", () => {
  const html = renderToStaticMarkup(<SignInShell title="Sign in" introduction="New here? Continue with Google."><form /></SignInShell>);
  assert.equal(html.match(/<main/g)?.length, 1);
  assert.equal(html.match(/<h1/g)?.length, 1);
  const main = html.match(/<main[^>]*>/)?.[0] ?? "";
  for (const utility of ["bg-carbon-deep", "flex-1", "items-center", "justify-center"]) assert.ok(main.includes(utility), utility);
  assert.match(html, /sm:border sm:border-border sm:bg-card/);
  assert.doesNotMatch(html, /shadow/);
  assert.match(html, /New here\? Continue with Google\./);
  assert.doesNotMatch(renderToStaticMarkup(<SignInShell title="Sign in"><form /></SignInShell>), /<p/);
});

test("field feedback is one row with a mark, our ink, no box, no live region of its own", () => {
  const alert = renderToStaticMarkup(<FieldFeedback detail="Try again in 1:02" action={<button type="button">Retry</button>}>That code didn’t match.</FieldFeedback>);
  assert.match(alert, /data-field-feedback="alert"/);
  assert.match(alert, /<svg[^>]*aria-hidden="true"/);
  assert.match(alert, /text-foreground/);
  assert.match(alert, /tabular-nums[^>]*>Try again in 1:02/);
  assert.match(alert, /<button type="button">Retry<\/button>/);
  assert.doesNotMatch(alert, /role=|aria-live|border|shadow|bg-|text-red|text-destructive|text-danger/);
  const neutral = renderToStaticMarkup(<FieldFeedback tone="neutral">Sign-in didn’t finish.</FieldFeedback>);
  assert.match(neutral, /data-field-feedback="neutral"/);
});
