import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { NextRequest } from "next/server";
import { gateCookie, issueSession, validateConfig } from "@/lib/preview-auth/session";
import { proxy } from "@/proxy";

test("documents use the configured purchase or account host in production and admitted preview", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "shop-host-routing-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const preview = validateConfig({
    origin: "https://preview.sophomores.co", username: "team",
    passwordSalt: "1".repeat(32), passwordHash: "2".repeat(128), signingSecret: "3".repeat(64)
  });
  const config = join(dir, "preview.json");
  writeFileSync(config, JSON.stringify(preview), { mode: 0o600 });
  const env = {
    PREVIEW_AUTH_CONFIG: config, PREVIEW_AUTH_MODE: "public",
    SHOP_HOST: "shop.sophomores.co", NEXT_PUBLIC_SERVER_URL: "https://sophomores.co"
  };
  for (const [key, value] of Object.entries(env)) {
    const before = process.env[key];
    process.env[key] = value;
    t.after(() => { if (before === undefined) delete process.env[key]; else process.env[key] = before; });
  }
  // The independent book-publication check is not a host redirect.
  t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 200 }));

  const id = "6d6482f3-78c2-49ef-a041-b29e207a409e";
  const groups = [
    { owner: "shop", paths: ["/shop", "/shop/cart", "/shop/editions/cart", "/shop/checkout", "/shop/payment",
      "/tickets", "/account/continue", "/shop/orders/" + id, "/me/orders", "/me/orders/" + id, "/me/settings/addresses"] },
    { owner: "main", paths: ["/", "/account", "/sign-in", "/me", "/me/settings", "/me/settings/account",
      "/me/settings/security", "/welcome", "/events/edition-i", "/shopper", "/tickets-and-more"] },
    { owner: "either", paths: ["/terms", "/privacy", "/refund", "/help", "/help/shipping"] }
  ];
  for (const apex of ["sophomores.co", "preview.sophomores.co"]) {
    const shop = "shop." + apex;
    process.env.SHOP_HOST = shop;
    process.env.NEXT_PUBLIC_SERVER_URL = "https://" + apex;
    const cookie = apex === "preview.sophomores.co"
      ? gateCookie().name + "=" + issueSession(preview, false, Math.floor(Date.now() / 1000)) : "";
    for (const [host, role] of [[apex, "main"], [shop, "shop"]]) {
      for (const { owner, paths } of groups) for (const path of paths) {
        const suffix = path + "?source=menu&next=%2Fme";
        const request = new NextRequest("https://0.0.0.0:3000" + suffix, {
          headers: { host, cookie, accept: "text/html", "x-forwarded-host": "untrusted.example" }
        });
        const response = await proxy(request);
        const target = path === "/" && role === "shop" ? "https://" + shop + "/shop" + request.nextUrl.search
          : owner === "either" || owner === role ? null : "https://" + (owner === "shop" ? shop : apex) + suffix;
        assert.equal(response.status, target ? 307 : 200, host + path);
        assert.equal(response.headers.get("location"), target, host + path);
        if (target) {
          assert.equal(response.headers.get("cache-control"), "private, no-store");
          assert.equal(response.headers.get("referrer-policy"), "no-referrer");
        }
      }
    }
    for (const [path, method, headers] of [
      ["/api/member/status", "GET", { accept: "text/html" }],
      ["/_next/static/a.css", "GET", { accept: "text/html" }],
      ["/me?_rsc=abcde", "GET", { rsc: "1" }],
      ["/me/settings", "POST", { accept: "text/html" }],
    ] as const) {
      const request = new NextRequest("https://" + shop + path, { method, headers: { host: shop, cookie, ...headers } });
      assert.equal((await proxy(request)).headers.get("location"), null, method + " " + path);
    }
  }
  const unauthenticated = await proxy(new NextRequest("https://shop.preview.sophomores.co/me", {
    headers: { host: "shop.preview.sophomores.co", accept: "text/html" }
  }));
  assert.equal(new URL(unauthenticated.headers.get("location")!).pathname, "/enter");

  process.env.SHOP_HOST = "shop.sophomores.co";
  process.env.NEXT_PUBLIC_SERVER_URL = "https://sophomores.co";
  const head = await proxy(new NextRequest("https://sophomores.co/me/orders/" + id + "?from=email", {
    method: "HEAD", headers: { host: "sophomores.co", accept: "text/html" }
  }));
  assert.equal(head.status, 307);
  assert.equal(head.headers.get("location"), "https://shop.sophomores.co/me/orders/" + id + "?from=email");
  delete process.env.SHOP_HOST;
  const single = await proxy(new NextRequest("https://sophomores.co/shop/checkout", {
    headers: { host: "sophomores.co", accept: "text/html" }
  }));
  assert.equal(single.status, 200);
  assert.equal(single.headers.get("location"), null);
});
