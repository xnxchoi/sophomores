import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { IDENTIFIER_COOKIE, IdentifierError } from "@/lib/member-auth/identifier";

test("phone-off sign-in can clear its host's cookie without enabling phone identification", async (t) => {
  const origin = "https://members.example.test";
  const shop = "shop.members.example.test";
  const shopBefore = process.env.SHOP_HOST;
  process.env.SHOP_HOST = shop;
  t.after(() => {
    if (shopBefore === undefined) delete process.env.SHOP_HOST;
    else process.env.SHOP_HOST = shopBefore;
  });
  const source = "export const getPayloadMemberRuntime = () => globalThis.__memberIdentifyRouteRuntime()";
  const url = "data:text/javascript," + encodeURIComponent(source);
  const hook = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === "@/lib/member-auth/payload-runtime" &&
          context.parentURL?.endsWith("/api/member/identify/route.ts")) {
        return { url, shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
    load(resolved, context, nextLoad) {
      if (resolved === url) return { format: "module", source, shortCircuit: true };
      return nextLoad(resolved, context);
    }
  });
  t.after(() => hook.deregister());
  const key = "__memberIdentifyRouteRuntime";
  const setRuntime = (value: () => unknown) =>
    Object.defineProperty(globalThis, key, { value, configurable: true });
  t.after(() => { Reflect.deleteProperty(globalThis, key); });
  t.mock.method(console, "error", () => {});

  const { DELETE, POST } = await import("@/app/api/member/identify/route");
  const token = "A".repeat(43);
  const request = (hostOrigin = origin, browserOrigin = hostOrigin, body?: string, method = "DELETE") =>
    new Request(hostOrigin + "/api/member/identify", {
      method, headers: { origin: browserOrigin, cookie: IDENTIFIER_COOKIE + "=" + token }, body
    });
  setRuntime(() => ({ config: { origin, verificationSecret: null }, identifier: null }));
  for (const host of [origin, "https://" + shop]) {
    const response = await DELETE(request(host));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.equal(response.headers.get("set-cookie"),
      IDENTIFIER_COOKIE + "=; Path=/api; HttpOnly; SameSite=Lax; Max-Age=0; Secure");
    assert.deepEqual(await response.json(), { success: true, data: { identified: false } });
  }
  for (const [input, status] of [
    [request("https://" + shop, origin), 403],
    [request(origin, "https://foreign.example.test"), 403],
    [request(origin, origin, "{}"), 400],
  ] as const) {
    const response = await DELETE(input);
    assert.equal(response.status, status);
    assert.equal(response.headers.has("set-cookie"), false);
  }
  assert.equal((await POST(request(origin, origin, undefined, "POST"))).status, 503);

  for (const runtime of [
    () => null,
    () => { throw new Error("invalid configuration"); },
    () => ({ config: { origin, verificationSecret: "enabled" }, identifier: {
      clear: async (value: string) => {
        assert.equal(value, token);
        throw new IdentifierError("UNAVAILABLE");
      }
    } })
  ]) {
    setRuntime(runtime);
    const response = await DELETE(request());
    assert.equal(response.status, 503);
    assert.equal(response.headers.has("set-cookie"), false);
    assert.ok(response.headers.get("x-correlation-id"));
  }
});
