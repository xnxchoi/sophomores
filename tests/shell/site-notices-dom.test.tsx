import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import type { SiteNotice } from "@/lib/content/site-notices";
import { setupCartDom } from "../fixtures/commerce/cart-dom";
import { EnglishMessages } from "../fixtures/english-messages";

// The site notices (owner, 28 Nov: the bell fused with Osklen's notifiers): "does it work?" only.
let env: Awaited<ReturnType<typeof setupCartDom>>;
let SiteNotices: typeof import("@/components/shell/site-notices").SiteNotices;
let isNewerNotice: typeof import("@/components/shell/site-notices").isNewerNotice;
let normalizeNoticeHref: typeof import("@/lib/content/site-notices").normalizeNoticeHref;
before(async () => {
  env = await setupCartDom();
  ({ SiteNotices, isNewerNotice } = await import("@/components/shell/site-notices"));
  ({ normalizeNoticeHref } = await import("@/lib/content/site-notices"));
});
afterEach(() => { env.ui.cleanup(); env.dom.window.localStorage.clear(); });
after(async () => { await env.restore(); });

const notices: SiteNotice[] = [
  { id: "2", title: "Shipping", text: "Free shipping this week", href: "/shop", publishedAt: "2026-11-28T09:00:00.000Z" },
  { id: "1", title: "Seoul", text: "Doors open at 8", href: null, publishedAt: "2026-11-20T09:00:00.000Z" },
];
const SEEN = "sophomores:site-notices:seen";

async function mount(list: SiteNotice[]) {
  await env.ui.act(async () => {
    env.ui.render(<EnglishMessages><SiteNotices notices={Promise.resolve(list)} /></EnglishMessages>);
  });
  await env.ui.act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
}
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
    "https://user:pw@example.com", "https://user@example.com", "/sh op", " /shop", "/shop\n", "/shop\t", "https://exa mple.com"]) {
    assert.equal(normalizeNoticeHref(bad), null, JSON.stringify(bad));
  }
});
