import assert from "node:assert/strict";
import test from "node:test";
import { guestPayReady, guestPayState, type GuestPayReadinessSources } from "../../../src/lib/commerce/payments/guest-pay-ready";
import type { PortOneConfig } from "../../../src/lib/tickets/portone/config";

// Guest Pay readiness (Wave 2, Auth msg_031db119ff7a): the mounted adapter's own configuration read, served from the
// origin commerce mutations are held to; every other answer fails closed.
const site = "https://sophomores.example";
const live: PortOneConfig = Object.freeze({ mode: "live", origin: site, storeId: "store-fixture", channelKey: "channel-fixture",
  apiSecret: "fixture-api", webhookSecret: "fixture-webhook", localKpnTestCheckout: false });
const open: GuestPayReadinessSources = { config: () => live, memberOrigin: () => site, siteOrigin: () => site,
  reviewCopy: () => false, previewRuntime: () => undefined, sandbox: () => false, testCard: () => true };
const ready = (over: GuestPayReadinessSources = {}) => guestPayReady({ ...open, ...over });

test("a configured adapter on the member and site origin is ready", () => {
  assert.equal(ready(), true);
  // The pinned sandbox preview reads the same way.
  assert.equal(ready({ previewRuntime: () => "sandbox", sandbox: () => true, config: () => ({ ...live, mode: "test" }) }), true);
  // A TEST channel that can't record a guest card attempt here never offers a new payment (fdd86163b).
  assert.equal(ready({ previewRuntime: () => "sandbox", sandbox: () => true, config: () => ({ ...live, mode: "test" }), testCard: () => false }), false);
});

test("payments off, held or invalid fail closed", () => {
  // adapterConfig throws for a disabled mode, a preview that isn't the pinned sandbox, and an unreadable configuration.
  assert.equal(ready({ config: () => { throw new Error("Payment channel unavailable"); } }), false);
  assert.equal(ready({ previewRuntime: () => "sandbox", sandbox: () => false }), false);
  assert.equal(ready({ previewRuntime: () => "", sandbox: () => false }), false);
  assert.equal(ready({ reviewCopy: () => true }), false);
  assert.equal(ready({ reviewCopy: () => { throw new Error("no request"); } }), false);
});

test("an origin that isn't both the member mutation origin and the site origin fails closed", () => {
  assert.equal(ready({ memberOrigin: () => null }), false, "no member runtime");
  assert.equal(ready({ memberOrigin: () => "https://other.example" }), false);
  assert.equal(ready({ siteOrigin: () => "https://other.example" }), false);
  assert.equal(ready({ config: () => ({ ...live, origin: "http://sophomores.example" }), memberOrigin: () => "http://sophomores.example",
    siteOrigin: () => "http://sophomores.example" }), false, "plain http off localhost");
});

test("localhost is ready only for the local KPN test checkout", () => {
  const local = "http://localhost:3000";
  const at = (over: Partial<PortOneConfig>) => ready({ config: () => ({ ...live, origin: local, mode: "test", ...over }),
    memberOrigin: () => local, siteOrigin: () => local });
  assert.equal(at({ localKpnTestCheckout: true }), true);
  assert.equal(at({ localKpnTestCheckout: false }), false);
  assert.equal(at({ mode: "live", localKpnTestCheckout: true }), false);
});

test("the state separates closed sales from an unreachable adapter", () => {
  const state = (over: GuestPayReadinessSources = {}) => guestPayState({ ...open, ...over });
  assert.equal(state(), "ready");
  // A genuinely fresh-only restriction with every recovery authority on this origin: local http without the KPN test
  // checkout can't start a payment, but Check, Resume and Retire still reach a same-origin adapter.
  const local = { config: () => ({ ...live, mode: "test" as const, origin: "http://localhost:3007", localKpnTestCheckout: false }),
    memberOrigin: () => "http://localhost:3007", siteOrigin: () => "http://localhost:3007" };
  assert.equal(state(local), "closed");
  assert.equal(state({ ...local, config: () => ({ ...live, mode: "test" as const, origin: "http://localhost:3007", localKpnTestCheckout: true }) }), "ready");
  // The review copy: secureCommerceEndpoint denies its payment actions before the adapter.
  assert.equal(state({ reviewCopy: () => true }), "unavailable");
  // A preview that isn't the pinned sandbox.
  assert.equal(state({ previewRuntime: () => "preview", sandbox: () => false }), "unavailable");
  // The adapter on another origin: a resume's redirectUrl would fail the page's own origin check.
  assert.equal(state({ config: () => ({ ...live, origin: "https://other.example" }) }), "unavailable");
  // The adapter's own read refuses (disabled, invalid, unpinned preview): recovery would be refused too.
  assert.equal(state({ config: () => { throw new Error("Payment channel unavailable"); } }), "unavailable");
  // A valid adapter without usable browser mutation authority: assertCommerceBrowserMutation refuses recovery as well.
  assert.equal(state({ memberOrigin: () => undefined }), "unavailable");
  assert.equal(state({ memberOrigin: () => null }), "unavailable");
  assert.equal(state({ memberOrigin: () => { throw new Error("runtime unavailable"); } }), "unavailable");
  assert.equal(state({ memberOrigin: () => "https://other.example" }), "unavailable");
  assert.equal(state({ siteOrigin: () => "https://other.example" }), "unavailable");
  // TEST mode where a guest card attempt can't be recorded: recovery would be refused as well.
  assert.equal(state({ config: () => ({ ...live, mode: "test" as const }), testCard: () => false }), "unavailable");
});
