import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import { JSDOM } from "jsdom";
import type { MemberClient, MemberStatus } from "@/lib/member-auth/client";
import { saveTicketSelectionDraft } from "@/lib/tickets/selection-draft";

let MemberAuthProviders: typeof import("./fixtures/providers").MemberAuthProviders;
let dom: JSDOM;
let ui: typeof import("@testing-library/react/pure");
let Study: typeof import("@/components/Authentication/member-auth/account-study").MemberAccountStudy;
let SignIn: typeof import("@/components/Authentication/member-auth/account-study").MemberSignInPage;
let Flow: typeof import("@/components/Authentication/member-auth/account-study").MemberAccountFlow;
let Tickets: typeof import("@/components/tickets/ticket-selection").TicketSelection;
const previous = new Map<string, PropertyDescriptor | undefined>();
const configured: MemberStatus["capabilities"] = Object.freeze({ apple: false, kakao: false, emailOtp: true, magicLink: true, google: true, passkey: true });
const anonymous: MemberStatus = { authenticated: false, phoneBindingAuth: "anonymous" as const, emailVerified: false, phoneBound: false, member: false, capabilities: configured };
const noop = async () => {};
const actions: Omit<MemberClient, "status"> = { clearPhoneIdentifier: noop, identifyPhone: noop, sendEmailCode: noop, sendMagicLink: noop, signInSocial: noop, verifyEmailCode: noop, signInPasskey: noop, addPasskey: noop, bindPhone: noop, signOut: noop };

before(async () => {
  dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/account", pretendToBeVisual: true });
  const win = dom.window;
  win.document.elementFromPoint = () => null;
  win.matchMedia = (query) => ({ matches: query.includes("min-width"), media: query, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } });
  win.scrollTo = () => {};
  for (const key of ["scrollIntoView", "setPointerCapture", "releasePointerCapture"]) Object.defineProperty(win.HTMLElement.prototype, key, { value() {} });
  Object.defineProperty(win.HTMLElement.prototype, "hasPointerCapture", { value() { return false; } });
  for (const key of ["window", "self", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLButtonElement", "SVGElement", "Element", "Node", "NodeList", "NodeFilter", "MutationObserver", "CustomEvent", "Event", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame", "ResizeObserver", "IS_REACT_ACT_ENVIRONMENT"]) {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    const raw = (key === "window" || key === "self") ? win : key === "IS_REACT_ACT_ENVIRONMENT" ? true : key === "ResizeObserver" ? class { observe() {} unobserve() {} disconnect() {} } : win[key as keyof typeof win];
    const value = typeof raw === "function" && ["getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame"].includes(key) ? raw.bind(win) : raw;
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  MemberAuthProviders = (await import("./fixtures/providers")).MemberAuthProviders;
  ui = await import("@testing-library/react/pure");
  Study = (await import("@/components/Authentication/member-auth/account-study")).MemberAccountStudy;
  ({ MemberSignInPage: SignIn, MemberAccountFlow: Flow } = await import("@/components/Authentication/member-auth/account-study"));
  Tickets = (await import("@/components/tickets/ticket-selection")).TicketSelection;
});
afterEach(() => { ui.cleanup(); dom.window.localStorage.clear(); });
after(async () => {
  await new Promise((resolve) => setTimeout(resolve, 60));
  dom.window.close();
  for (const [key, descriptor] of previous) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  }
});

for (const surface of ["sign-in page", "inline cart", "sheet"] as const) {
  for (const provider of ["google", "apple", "kakao"] as const) {
    test(surface + " starts " + provider + " with an empty email before status returns", async () => {
      const caps = { ...configured, apple: true, kakao: true, emailOtp: false };
      let finishStatus!: (value: MemberStatus) => void;
      let finishSocial!: () => void;
      const status = new Promise<MemberStatus>(resolve => { finishStatus = resolve; });
      const pending = new Promise<void>(resolve => { finishSocial = resolve; });
      const calls: string[] = [];
      const client: MemberClient = { ...actions, status: () => status,
        lookupEmail: async () => { calls.push("lookup"); return { account: "existing" }; },
        sendEmailCode: async () => { calls.push("code"); },
        signInSocial: async selected => { calls.push(selected); await pending; } };
      ui.render(surface === "sign-in page" ? <SignIn next="/shop" client={client} initialCapabilities={caps} />
        : surface === "inline cart" ? <Flow headingId="cart-sign-up" presentation="ticket-checkout" flow="signup" client={client} initialCapabilities={caps} />
        : <Study initialFlow="login" client={client} initialCapabilities={caps} />, { wrapper: MemberAuthProviders });
      const email = ui.screen.getByRole("textbox", { name: "Email address" }) as HTMLInputElement;
      assert.equal(email.value, "");
      assert.equal(email.disabled, true);
      await ui.screen.findByText("Email sign-in is unavailable. Try again shortly.");
      const button = ui.screen.getByRole("button", { name: new RegExp((provider === "kakao" ? "Login with " : "Continue with ") + provider, "i") }) as HTMLButtonElement;
      assert.equal(button.disabled, false);
      ui.fireEvent.click(button);
      ui.fireEvent.click(button);
      assert.deepEqual(calls, [provider]);
      assert.equal(button.disabled, true);
      await ui.act(async () => { finishStatus({ ...anonymous, capabilities: caps }); });
      assert.equal(button.disabled, true, "the status read does not release an in-flight OAuth");
      ui.fireEvent.submit(email.closest("form")!);
      await ui.act(async () => { finishSocial(); });
      assert.deepEqual(calls, [provider]);
      assert.equal(email.disabled, true);
      assert.equal(button.disabled, false);
      assert.equal(ui.screen.queryByRole("heading", { name: "Account ready" }) === null, true);
    });
  }
}

test("inline Google failure is shown instead of unrelated email guidance when mail is off", async () => {
  const { MemberAuthActionError } = await import("@/lib/member-auth/client");
  const caps = { ...configured, emailOtp: false };
  const client: MemberClient = { ...actions, status: async () => ({ ...anonymous, capabilities: caps }),
    signInSocial: async () => { throw new MemberAuthActionError("provider-denied"); } };
  const view = ui.render(<Flow headingId="cart-google" presentation="ticket-checkout" flow="signup"
    initialCapabilities={caps} client={client} />, { wrapper: MemberAuthProviders });
  const feedback = view.container.querySelector("[data-ticket-email-feedback]")!;
  await ui.waitFor(() => assert.match(feedback.textContent ?? "", /Email sign-in is unavailable/));
  ui.fireEvent.click(ui.screen.getByRole("button", { name: "Continue with Google" }));
  await ui.waitFor(() => assert.match(feedback.textContent ?? "", /Sign-in didn.t finish/));
  assert.doesNotMatch(feedback.textContent ?? "", /Email sign-in is unavailable/);
  assert.equal((ui.screen.getByRole("textbox", { name: "Email address" }) as HTMLInputElement).disabled, true);
});

for (const google of [false, true]) {
test(`a signup seed excludes passkey and keeps Google ${google ? "available" : "hidden"}`, () => {
  const status = new Promise<MemberStatus>(() => {});
  ui.render(<Study client={{ ...actions, status: () => status }} initialFlow="signup" initialCapabilities={{ ...configured, google }} />, { wrapper: MemberAuthProviders });
  assert.ok(!ui.screen.queryByRole("button", { name: "Sign in with a passkey" }));
  const option = ui.screen.queryByRole("button", { name: "Continue with Google" }) as HTMLButtonElement | null;
  assert.equal(Boolean(option), google);
  if (option) assert.equal(option.disabled, false);
  assert.equal(ui.screen.queryByRole("button", { name: "Continue" }) === null, true);
});
}

for (const authoritative of [false, true]) {
  test(`returned capabilities are authoritative over a stale ${authoritative ? "hidden" : "visible"} public seed`, async () => {
    let resolve!: (value: MemberStatus) => void;
    const status = new Promise<MemberStatus>((done) => { resolve = done; });
    ui.render(<Study client={{ ...actions, status: () => status }} initialFlow="login" initialCapabilities={{ ...configured, passkey: !authoritative, google: !authoritative }} />, { wrapper: MemberAuthProviders });
    assert.equal(Boolean(ui.screen.queryByRole("button", { name: "Sign in with a passkey" })), !authoritative);
    assert.equal(Boolean(ui.screen.queryByRole("button", { name: "Continue with Google" })), !authoritative);
    await ui.act(async () => resolve({ ...anonymous, capabilities: { ...configured, passkey: authoritative, google: authoritative } }));
    await ui.waitFor(() => assert.equal((ui.screen.getByRole("button", { name: "Continue" }) as HTMLButtonElement).disabled, false));
    assert.equal(Boolean(ui.screen.queryByRole("button", { name: "Sign in with a passkey" })), authoritative);
    assert.equal(Boolean(ui.screen.queryByRole("button", { name: "Continue with Google" })), authoritative);
  });
}

test("a failed status seed exposes no identity and only permits configured social initiation", async () => {
  const calls: string[] = [];
  ui.render(<Study client={{ ...actions, status: async () => { throw new Error("Private readiness failure"); }, signInPasskey: async () => { calls.push("passkey"); }, signInSocial: async () => { calls.push("google"); }, sendEmailCode: async () => { calls.push("code"); } }} initialFlow="login" initialCapabilities={configured} />, { wrapper: MemberAuthProviders });
  await ui.screen.findByRole("button", { name: "Refresh account status" });
  for (const name of ["Sign in with a passkey", "Continue"]) {
    const button = ui.screen.getByRole("button", { name }) as HTMLButtonElement;
    assert.equal(button.disabled, true);
    ui.fireEvent.click(button);
  }
  const email = ui.screen.getByLabelText("Email address");
  ui.fireEvent.change(email, { target: { value: "member@example.com" } });
  ui.fireEvent.submit(email.closest("form")!);
  await ui.act(async () => { ui.fireEvent.click(ui.screen.getByRole("button", { name: "Continue with Google" })); });
  assert.deepEqual(calls, ["google"]);
  assert.ok(!ui.screen.queryByRole("heading", { name: "Account ready" }));
  assert.ok(!ui.screen.queryByRole("heading", { name: "Finish setting up your account" }));
  assert.ok(!ui.screen.queryByText("member@example.com"));
  assert.doesNotMatch(document.body.textContent!, /Private readiness failure/);
});

test("identifier cleanup failure keeps seeded options locked after a successful anonymous status response", async () => {
  let rejectCleanup!: (error: Error) => void;
  const cleanup = new Promise<void>((_resolve, reject) => { rejectCleanup = reject; });
  ui.render(<Study client={{ ...actions, status: async () => anonymous, clearPhoneIdentifier: () => cleanup }} initialFlow="login" initialCapabilities={configured} />, { wrapper: MemberAuthProviders });
  const passkey = ui.screen.getByRole("button", { name: "Sign in with a passkey" }) as HTMLButtonElement;
  assert.equal(passkey.disabled, true);
  await ui.act(async () => rejectCleanup(new Error("Private cleanup failure")));
  await ui.screen.findByRole("button", { name: "Refresh account status" });
  assert.ok(ui.screen.getByRole("button", { name: "Sign in with a passkey" }) === passkey);
  assert.equal(passkey.disabled, true);
  assert.equal((ui.screen.getByRole("button", { name: "Continue" }) as HTMLButtonElement).disabled, true);
  assert.ok(!ui.screen.queryByRole("heading", { name: "Account ready" }));
  assert.doesNotMatch(document.body.textContent!, /Private cleanup failure/);
});

test("typed email does not affect independent provider or passkey availability", async () => {
  const view = ui.render(<Study client={{ ...actions, status: async () => anonymous }} initialFlow="login" initialCapabilities={configured} />, { wrapper: MemberAuthProviders });
  const email = await ui.screen.findByRole("textbox", { name: "Email address" }) as HTMLInputElement;
  await ui.waitFor(() => assert.equal(email.disabled, false));
  for (const value of ["customer@example.com", "customer@googlemail.com"]) {
    ui.fireEvent.change(email, { target: { value } });
    assert.equal((ui.screen.getByRole("button", { name: "Sign in with a passkey" }) as HTMLButtonElement).disabled, false);
    assert.equal((ui.screen.getByRole("button", { name: "Continue with Google" }) as HTMLButtonElement).disabled, false);
  }
  view.rerender(<Study client={{ ...actions, status: async () => ({ ...anonymous, capabilities: { ...configured, google: false } }) }} initialFlow="login" initialCapabilities={{ ...configured, google: false }} />);
  await ui.waitFor(() => assert.equal(ui.screen.queryByRole("button", { name: "Continue with Google" }) === null, true));
  assert.ok(ui.screen.getByRole("button", { name: "Sign in with a passkey" }));
});

test("inline ticket entry seeds public options while pending and retains quantity through authoritative registration", async () => {
  let requests = 0;
  let lookups = 0;
  let deliveries = 0;
  let resolveInitial!: (value: MemberStatus) => void;
  const pending = new Promise<MemberStatus>((resolve) => { resolveInitial = resolve; });
  let current = anonymous;
  const client: MemberClient = { ...actions, lookupEmail: async () => { lookups++; return { account: "existing" }; }, sendEmailCode: async () => { deliveries++; }, status: () => ++requests === 1 ? pending : Promise.resolve(current) };
  saveTicketSelectionDraft(dom.window.localStorage, [{ ticketTypeId: "first-night-preview", quantity: 3 }]);
  const view = ui.render(<Tickets memberClient={client} initialCapabilities={{ ...configured, google: false }} />, { wrapper: MemberAuthProviders });
  const email = await ui.screen.findByRole("textbox", { name: "Email address" }) as HTMLInputElement;
  const continuation = ui.screen.getByRole("button", { name: "Continue" }) as HTMLButtonElement;
  assert.equal(email.disabled, true);
  assert.equal(continuation.disabled, true);
  assert.equal(ui.screen.queryByRole("button", { name: "Continue with Google" }) === null, true);
  assert.equal(ui.screen.queryByRole("dialog") === null, true);
  assert.equal(ui.screen.queryByRole("heading", { name: "Welcome" }) === null, true);
  assert.equal(ui.screen.queryByRole("textbox", { name: "Ticket quantity" }) === null, true);
  const retainedQuantity = view.container.querySelector<HTMLInputElement>('input[aria-label="Ticket quantity"]')!;
  assert.equal(retainedQuantity.value, "3");
  await ui.act(async () => resolveInitial(anonymous));
  await ui.waitFor(() => assert.equal(email.disabled, false));
  const google = await ui.screen.findByRole("button", { name: "Continue with Google" }) as HTMLButtonElement;
  assert.equal(google.disabled, false);
  assert.equal(ui.screen.getByRole("textbox", { name: "Email address" }) === email, true);
  assert.equal(continuation.disabled, false, "status readiness allows explicit lookup, not code delivery");
  ui.fireEvent.change(email, { target: { value: "member@example.com" } });
  assert.equal(lookups, 0, "typing does not query account existence");
  ui.fireEvent.click(continuation);
  const classifiedAction = await ui.screen.findByRole("button", { name: "Send sign-in code" }) as HTMLButtonElement;
  assert.equal(classifiedAction.disabled, false);
  assert.equal(lookups, 1);
  assert.equal(deliveries, 0, "classification cannot deliver a code");
  assert.equal(requests, 1, "the inline session alone owns initial status");
  current = { ...anonymous, authenticated: true, phoneBindingAuth: "ready" as const, emailVerified: true, phoneBound: true, member: true };
  await ui.act(async () => document.dispatchEvent(new Event("visibilitychange")));
  const quantity = await ui.screen.findByRole("textbox", { name: "Ticket quantity" }) as HTMLInputElement;
  assert.equal(quantity === retainedQuantity, true);
  assert.equal(quantity.value, "3");
  assert.equal(ui.screen.queryByRole("dialog") === null, true);
  assert.equal(ui.screen.queryByRole("heading", { name: "Welcome" }) === null, true);
  assert.equal((ui.screen.getByRole("button", { name: "Checkout unavailable" }) as HTMLButtonElement).disabled, true);
});
