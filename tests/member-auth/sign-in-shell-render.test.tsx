import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { SignInShell } from "@/components/Authentication/member-auth/sign-in-shell";
import { SignInProgress } from "@/components/Authentication/member-auth/sign-in-progress";
import { FieldFeedback } from "@/components/Authentication/member-auth/field-feedback";

const progress = { label: "Sign-up steps", steps: ["Account", "Phone"], current: 1, doneLabel: "done" } as const;

test("the sign-in shell is one main with one h1 on a near-black, centred ground, card-less, with an lg split", () => {
  const html = renderToStaticMarkup(<SignInShell title="Sign in" introduction="New here? Continue with Google."><form /></SignInShell>);
  assert.equal(html.match(/<main/g)?.length, 1);
  assert.equal(html.match(/<h1/g)?.length, 1);
  const main = html.match(/<main[^>]*>/)?.[0] ?? "";
  for (const utility of ["bg-carbon-deep", "flex-1", "justify-center"]) assert.ok(main.includes(utility), utility);
  assert.match(html, /lg:grid-cols-/);
  assert.doesNotMatch(html, /bg-card|shadow|rounded-xl/);
  assert.match(html, /New here\? Continue with Google\./);
  assert.doesNotMatch(renderToStaticMarkup(<SignInShell title="Sign in"><form /></SignInShell>), /<p|<ol/);
});

test("the shell shows the step list only when given one", () => {
  assert.match(renderToStaticMarkup(<SignInShell title="Verify your phone" progress={progress}><form /></SignInShell>), /<ol aria-label="Sign-up steps"/);
});

test("progress marks the current step, ticks finished ones and names them as done", () => {
  const html = renderToStaticMarkup(<SignInProgress {...progress} />);
  assert.equal(html.match(/<li/g)?.length, 2);
  assert.equal(html.match(/aria-current="step"/g)?.length, 1);
  assert.match(html, /aria-current="step"[^>]*>.*Phone/);
  assert.match(html, /Account<span class="sr-only">, done<\/span>/);
  assert.doesNotMatch(html, /text-green|bg-green|text-success/);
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
