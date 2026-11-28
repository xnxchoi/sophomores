import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import type { ReactNode } from "react";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import type { SiteNotice } from "@/lib/content/site-notices";
import { setupCartDom } from "../fixtures/commerce/cart-dom";
import { NextIntlClientProvider } from "next-intl";
import messages from "../../messages/en.json";
import { EnglishMessages, SiteContexts } from "../fixtures/english-messages";

// The site notices (owner, 28 Nov: the bell fused with Osklen's notifiers): "does it work?" only.
let env: Awaited<ReturnType<typeof setupCartDom>>;
let SiteNoticesProvider: typeof import("@/components/shell/site-notices").SiteNoticesProvider;
let SiteNoticesBell: typeof import("@/components/shell/site-notices").SiteNoticesBell;
let isNewerNotice: typeof import("@/components/shell/site-notices").isNewerNotice;
let normalizeNoticeHref: typeof import("@/lib/content/site-notices").normalizeNoticeHref;
let collection: typeof import("@/payload/collections/site-notices");
// The open stack follows its bell each frame (cards render on the body); this DOM has no frame clock of its own.
const hadFrames = "requestAnimationFrame" in globalThis;
before(async () => {
  if (!hadFrames) {
    globalThis.requestAnimationFrame = ((step: FrameRequestCallback) => setTimeout(() => step(performance.now()), 16) as unknown as number) as typeof requestAnimationFrame;
    globalThis.cancelAnimationFrame = ((frame: number) => clearTimeout(frame)) as typeof cancelAnimationFrame;
  }
  env = await setupCartDom();
  ({ SiteNoticesProvider, SiteNoticesBell, isNewerNotice } = await import("@/components/shell/site-notices"));
  ({ normalizeNoticeHref } = await import("@/lib/content/site-notices"));
  collection = await import("@/payload/collections/site-notices");
});
afterEach(() => { env.ui.cleanup(); env.dom.window.localStorage.clear(); });
after(async () => {
  await env.restore();
  if (!hadFrames) {
    delete (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame;
    delete (globalThis as { cancelAnimationFrame?: unknown }).cancelAnimationFrame;
  }
});

const notices: SiteNotice[] = [
  { id: "2", title: "Shipping", text: "Free shipping this week", href: "/shop", publishedAt: "2026-11-28T09:00:00.000Z" },
  { id: "1", title: "Seoul", text: "Doors open at 8", href: null, publishedAt: "2026-11-20T09:00:00.000Z" },
];
const SEEN = "sophomores:site-notices:seen";

const settle = () => env.ui.act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
const at = (pathname: string, children: ReactNode) => <PathnameContext.Provider value={pathname}>{children}</PathnameContext.Provider>;

async function mount(list: SiteNotice[], pathname = "/") {
  const served = Promise.resolve(list);
  const tree = (path: string) => at(path, <EnglishMessages><SiteNoticesProvider notices={served}><SiteNoticesBell /></SiteNoticesProvider></EnglishMessages>);
  let view!: ReturnType<typeof env.ui.render>;
  await env.ui.act(async () => { view = env.ui.render(tree(pathname)); });
  await settle();
  return { goTo: async (path: string) => { await env.ui.act(async () => { view.rerender(tree(path)); }); await settle(); } };
}

/** Replaces fetch for one test; each call takes the next answer, which the test settles when it likes. */
function answers() {
  const real = globalThis.fetch;
  const pending: ((notices: SiteNotice[]) => void)[] = [];
  globalThis.fetch = (() => new Promise<Response>((resolve) => {
    // Ignores the abort signal on purpose: the latest-read check alone must keep an older answer out.
    pending.push((notices) => resolve(Response.json({ notices })));
  })) as typeof fetch;
  return { pending, restore: () => { globalThis.fetch = real; } };
}
const comeBack = () => env.ui.act(async () => { env.dom.window.dispatchEvent(new env.dom.window.Event("focus")); });
const bell = () => env.dom.window.document.querySelector("button[aria-expanded]");
const cardTexts = () => [...env.dom.window.document.querySelectorAll("span.truncate")].map((node) => node.textContent);

test("a notice newer than this browser saw opens the stack; folding it marks it seen", async () => {
  await mount(notices);
  assert.equal(bell()?.getAttribute("aria-expanded"), "true");
  assert.deepEqual(cardTexts(), ["Free shipping this week", "Doors open at 8"]);
  assert.equal(env.dom.window.document.querySelector('a[href="/shop"]') !== null, true);
  await env.ui.act(async () => { (bell() as HTMLButtonElement).click(); });
  assert.equal(bell()?.getAttribute("aria-expanded"), "false");
  assert.equal(env.dom.window.localStorage.getItem(SEEN), notices[0].publishedAt);
});

test("seen notices stay folded in the bell until it is pressed; closing every card folds it", async () => {
  env.dom.window.localStorage.setItem(SEEN, notices[0].publishedAt);
  await mount(notices);
  assert.equal(bell()?.getAttribute("aria-expanded"), "false");
  assert.equal(bell()?.getAttribute("aria-label"), "Show 2 notices");
  await env.ui.act(async () => { (bell() as HTMLButtonElement).click(); });
  assert.equal(bell()?.getAttribute("aria-expanded"), "true");
  const closes = () => [...env.dom.window.document.querySelectorAll('button[aria-label="Close"]')] as HTMLButtonElement[];
  assert.equal(closes().length, 2);
  await env.ui.act(async () => { closes()[0].click(); });
  await env.ui.act(async () => { closes().at(-1)?.click(); });
  assert.equal(bell()?.getAttribute("aria-expanded"), "false");
});

test("an open tab re-reads the notices when it comes back, and a newer one opens the stack", async () => {
  env.dom.window.localStorage.setItem(SEEN, notices[0].publishedAt);
  await mount(notices);
  assert.equal(bell()?.getAttribute("aria-expanded"), "false");
  const realFetch = globalThis.fetch;
  const asked: { url: string; credentials?: RequestCredentials }[] = [];
  const fresh = { id: "3", title: "Tonight", text: "Doors at 9", href: null, publishedAt: "2026-11-28T12:00:00.000Z" };
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    asked.push({ url: String(url), credentials: init?.credentials });
    return Response.json({ notices: [fresh, ...notices] });
  }) as typeof fetch;
  try {
    await env.ui.act(async () => { env.dom.window.dispatchEvent(new env.dom.window.Event("focus")); });
    await env.ui.act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.equal(asked.length, 1);
  assert.match(asked[0].url, /^\/api\/site-notices\/live\?locale=en$/);
  assert.equal(asked[0].credentials, "same-origin");
  assert.equal(bell()?.getAttribute("aria-expanded"), "true");
  assert.equal(cardTexts()[0], "Doors at 9");
});

test("a slow older re-read never replaces a newer one, even if it ignores the abort", async () => {
  env.dom.window.localStorage.setItem(SEEN, "2099-01-01T00:00:00.000Z");
  await mount(notices);
  const fetches = answers();
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    await comeBack();
    now += 20_000;
    await comeBack();
    assert.equal(fetches.pending.length, 2);
    await env.ui.act(async () => { fetches.pending[1]([notices[0]]); });
    await settle();
    await env.ui.act(async () => { fetches.pending[0]([{ ...notices[0], id: "9", title: "Old", text: "Switched off since" }, ...notices]); });
    await settle();
  } finally {
    Date.now = realNow;
    fetches.restore();
  }
  assert.equal(bell()?.getAttribute("aria-label"), "Show 1 notice");
});

/** Mounts with a served list and a language that the test can both change later, as a server render would. */
async function mountServed(list: SiteNotice[], locale: "en" | "ko") {
  const tree = (served: Promise<SiteNotice[]>, lang: "en" | "ko") => at("/", (
    <NextIntlClientProvider locale={lang} timeZone="Asia/Seoul" messages={messages}>
      <SiteContexts><SiteNoticesProvider notices={served}><SiteNoticesBell /></SiteNoticesProvider></SiteContexts>
    </NextIntlClientProvider>
  ));
  let view!: ReturnType<typeof env.ui.render>;
  await env.ui.act(async () => { view = env.ui.render(tree(Promise.resolve(list), locale)); });
  await settle();
  return {
    serve: async (next: SiteNotice[], lang: "en" | "ko") => {
      await env.ui.act(async () => { view.rerender(tree(Promise.resolve(next), lang)); });
      await settle();
    },
  };
}
const card = (id: string, text: string) => ({ id, title: "Notice", text, href: null, publishedAt: "2026-11-28T09:00:00.000Z" });

test("a re-read gives way to a fresher server list", async () => {
  env.dom.window.localStorage.setItem(SEEN, "2099-01-01T00:00:00.000Z");
  const page = await mountServed([card("1", "Served first")], "en");
  const fetches = answers();
  try {
    await comeBack();
    await env.ui.act(async () => { fetches.pending[0]([card("2", "Polled")]); });
    await settle();
    await env.ui.act(async () => { (bell() as HTMLButtonElement).click(); });
    assert.deepEqual(cardTexts(), ["Polled"]);
    await page.serve([card("3", "Served again")], "en");
    assert.deepEqual(cardTexts(), ["Served again"]);
  } finally {
    fetches.restore();
  }
});

test("switching language retires an English re-read, even one still on its way", async () => {
  env.dom.window.localStorage.setItem(SEEN, "2099-01-01T00:00:00.000Z");
  const page = await mountServed([card("1", "English served")], "en");
  const fetches = answers();
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    await comeBack();
    await env.ui.act(async () => { fetches.pending[0]([card("2", "English polled")]); });
    await settle();
    now += 20_000;
    await comeBack();
    await page.serve([card("1", "Korean served")], "ko");
    // The English read that was still out lands after the switch.
    await env.ui.act(async () => { fetches.pending[1]([card("4", "English late")]); });
    await settle();
    await env.ui.act(async () => { (bell() as HTMLButtonElement).click(); });
    assert.deepEqual(cardTexts(), ["Korean served"]);
  } finally {
    Date.now = realNow;
    fetches.restore();
  }
});

test("a stack the visitor opened stays theirs through a new notice and into checkout; an automatic one folds there", async () => {
  env.dom.window.localStorage.setItem(SEEN, notices[0].publishedAt);
  const visitor = await mount(notices, "/shop");
  await env.ui.act(async () => { (bell() as HTMLButtonElement).click(); });
  const fetches = answers();
  try {
    await comeBack();
    await env.ui.act(async () => {
      fetches.pending[0]([{ id: "3", title: "Tonight", text: "Doors at 9", href: null, publishedAt: "2026-11-29T09:00:00.000Z" }, ...notices]);
    });
    await settle();
  } finally {
    fetches.restore();
  }
  assert.equal(cardTexts()[0], "Doors at 9");
  await visitor.goTo("/shop/checkout");
  assert.equal(bell()?.getAttribute("aria-expanded"), "true");
  env.ui.cleanup();
  env.dom.window.localStorage.clear();

  const automatic = await mount(notices, "/shop");
  assert.equal(bell()?.getAttribute("aria-expanded"), "true");
  await automatic.goTo("/shop/checkout");
  assert.equal(bell()?.getAttribute("aria-expanded"), "false");
  assert.equal(env.dom.window.localStorage.getItem(SEEN), notices[0].publishedAt);
});

test("an editor's invalid link is kept for validation to refuse; a valid one is stored canonical", () => {
  type HookArgs = Parameters<typeof collection.normalizeNoticeHrefOnSave>[0];
  const save = (value: unknown) => collection.normalizeNoticeHrefOnSave({ value } as HookArgs);
  const validate = (value: string) => collection.validateNoticeHref(value, {} as Parameters<typeof collection.validateNoticeHref>[1]);
  for (const bad of ["javascript:alert(1)", "/a/..//evil.test", "https:evil.test", "https://u:p@example.com"]) {
    assert.equal(save(bad), bad, bad);
    assert.equal(typeof validate(bad), "string", bad);
  }
  assert.equal(save(" HTTPS://EXAMPLE.COM/a "), "https://example.com/a");
  assert.equal(save("/a/../shop"), "/shop");
  assert.equal(save("  "), null);
  assert.equal(validate("/shop"), true);
  assert.equal(validate(""), true);
});

test("no notices, no bell", async () => {
  await mount([]);
  assert.equal(bell() === null, true);
});

test("newer is by time, and links pass one parsed policy: a site path or https, canonical, no credentials", () => {
  assert.equal(isNewerNotice("2026-11-28T09:00:00.000Z", null), true);
  assert.equal(isNewerNotice("2026-11-28T09:00:00.000Z", "2026-11-28T09:00:00.000Z"), false);
  assert.equal(isNewerNotice("2026-11-28T09:00:00.000Z", "2026-11-20T09:00:00.000Z"), true);
  const kept: [string, string][] = [
    ["/shop", "/shop"], ["/tickets?x=1#top", "/tickets?x=1#top"], ["/a/../shop", "/shop"],
    ["https://example.com/a", "https://example.com/a"], ["HTTPS://EXAMPLE.COM", "https://example.com/"],
  ];
  for (const [input, out] of kept) assert.equal(normalizeNoticeHref(input), out, input);
  for (const bad of ["//evil.test", "/\\evil.test", "/\\/evil.test", "javascript:alert(1)", "http://example.com", "shop", "",
    "https://user:pw@example.com", "https://user@example.com", "/sh op", " /shop", "/shop\n", "/shop\t", "https://exa mple.com",
    "/a/..//evil.test", "/./..//evil.test", "https:evil.test", "https:/evil.test", "https:\\\\evil.test"]) {
    assert.equal(normalizeNoticeHref(bad), null, JSON.stringify(bad));
  }
});
