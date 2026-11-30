import assert from "node:assert/strict";
import test from "node:test";
import { authShopOrigin, sharedAuthCookieOptions } from "@/lib/auth/shop-host";
import { configuredRequestOrigin } from "@/lib/phone-verification/server/local-request";

test("one sign-in cookie covers the app host and SHOP_HOST, named per environment", () => {
  assert.deepEqual(sharedAuthCookieOptions("https://preview.sophomores.co", {}), {});
  assert.deepEqual(sharedAuthCookieOptions("https://preview.sophomores.co", { SHOP_HOST: " Shop.Preview.Sophomores.co. " }), {
    crossSubDomainCookies: { enabled: true, domain: "preview.sophomores.co" },
    cookiePrefix: "better-auth-preview-sophomores-co"
  });
  assert.deepEqual(sharedAuthCookieOptions("https://sophomores.co", { SHOP_HOST: "shop.sophomores.co" }), {
    crossSubDomainCookies: { enabled: true, domain: "sophomores.co" },
    cookiePrefix: "better-auth-sophomores-co"
  });
  for (const [app, shop] of [
    ["https://sophomores.co", "shop.example.com"], ["https://preview.sophomores.co", "shop.sophomores.co"],
    ["https://sophomores.co", "sophomores.co"], ["https://sophomores.co", "evilsophomores.co"],
    ["https://sophomores.co", "shop.sophomores.co:444"], ["https://sophomores.co", "shop.sophomores.co/x"],
    ["http://localhost:3000", "shop.localhost"]
  ] as const) assert.throws(() => authShopOrigin(app, { SHOP_HOST: shop }), /SHOP_HOST/);
});

test("a request to the shop host passes only with the shop host's own authority", () => {
  const env = { SHOP_HOST: "shop.sophomores.co" };
  const at = (url: string, host: string) => new Request(url, { headers: { host } });
  assert.equal(configuredRequestOrigin(at("https://sophomores.co/api/x", "sophomores.co"), "https://sophomores.co", env), "https://sophomores.co");
  assert.equal(configuredRequestOrigin(at("https://shop.sophomores.co/api/x", "shop.sophomores.co"), "https://sophomores.co", env), "https://shop.sophomores.co");
  assert.equal(configuredRequestOrigin(at("https://shop.sophomores.co/api/x", "sophomores.co"), "https://sophomores.co", env), null);
  assert.equal(configuredRequestOrigin(at("https://shop.sophomores.co/api/x", "shop.sophomores.co"), "https://sophomores.co", {}), null);
});
