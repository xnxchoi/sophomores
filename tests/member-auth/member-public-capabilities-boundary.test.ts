import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { registerHooks } from "node:module";
import type { ReactElement } from "react";
import { configuredMemberCapabilities, type PayloadMemberConfig } from "@/lib/member-auth/payload-config";

const config: PayloadMemberConfig = Object.freeze({
  origin: "http://localhost:3000", databaseUrl: "postgres://fixture:synthetic@localhost:4141/sopho",
  secret: "a".repeat(64), verificationSecret: "b".repeat(64), emailDelivery: true, google: false
});
const disabled = { emailOtp: false, magicLink: false, google: false, apple: false, kakao: false, passkey: false };
const harness = {
  config: config as PayloadMemberConfig | null,
  error: null as unknown,
  phoneBound: true,
  events: [] as string[],
  flags: Object.freeze({ emailOtp: true, magicLink: true, google: false, apple: false, kakao: false, passkey: true }),
  connect: async () => {},
  project: configuredMemberCapabilities,
  loadConfig() {
    this.events.push("config");
    if (this.error) throw this.error;
    return this.config;
  },
  loadFlags() { this.events.push("flags"); return this.flags; }
};
const key = "__sphmrsPublicCapabilitiesTest";
const previous = Object.getOwnPropertyDescriptor(globalThis, key);
let hooks: ReturnType<typeof registerHooks>;
let serverOnlyImports = 0;
let readPublic: typeof import("@/lib/member-auth/public-capabilities.server").loadPublicMemberCapabilities;
let renderAccount: typeof import("@/app/(site)/account/page").default;
let redirectContinuation: typeof import("@/app/(site)/account/continue/page").default;
let renderTickets: () => ReactElement;
let renderPayment: typeof import("@/app/(site)/shop/payment/page").default;
const moduleUrl = (source: string) => `data:text/javascript,${encodeURIComponent(source)}`;
const state = `globalThis.${key}`;

before(async () => {
  Object.defineProperty(globalThis, key, { value: harness, configurable: true });
  hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      const parent = context.parentURL ?? "";
      if (specifier === "server-only") {
        serverOnlyImports++;
        return { url: moduleUrl("export {};"), shortCircuit: true };
      }
      if (parent.endsWith("/public-capabilities.server.ts") && specifier === "./payload-config") {
        return { url: moduleUrl(`export const loadPayloadMemberConfig=()=>${state}.loadConfig(); export const configuredMemberCapabilities=(config)=>${state}.project(config); export const resolveMemberCapabilities=(config)=>Promise.resolve(${state}.project(config));`), shortCircuit: true };
      }
      if (/\/app\/\(site\)\/(?:account(?:\/continue)?|tickets)\/page\.tsx$/.test(parent)) {
        if (parent.endsWith("/tickets/page.tsx") && specifier === "../shop/editions/page") return { url: moduleUrl("export default function EditionsPage(){return null;}"), shortCircuit: true };
        if (specifier === "next/server") return { url: moduleUrl(`export async function connection(){${state}.events.push("connection"); await ${state}.connect();}`), shortCircuit: true };
        // A signed-out /account redirects to /sign-in (owner, 24 Nov); these tests render the signed-in account.
        if (parent.endsWith("/account/page.tsx") && specifier === "@/lib/auth/server") return { url: moduleUrl("export async function currentUser(){return {id:\"member\"};}"), shortCircuit: true };
        if (/\/account(?:\/continue)?\/page\.tsx$/.test(parent) && specifier === "next/navigation") return { url: moduleUrl("export function redirect(path){throw new Error(\"redirect:\"+path);}"), shortCircuit: true };
        // Importing the request API is safe; disabled checkout must not call it.
        if (parent.endsWith("/tickets/page.tsx") && specifier === "next/headers") return { url: moduleUrl(`export async function headers(){${state}.events.push("headers"); return new Headers();}`), shortCircuit: true };
        if (specifier.endsWith("public-capabilities.server")) return { url: moduleUrl(`export const loadPublicMemberCapabilities=()=>${state}.loadFlags();`), shortCircuit: true };
        if (specifier.endsWith("ticket-account-entry")) return { url: moduleUrl("export function TicketAccountEntry(){return null;}"), shortCircuit: true };
        if (specifier.endsWith("ticket-selection")) return { url: moduleUrl("export function TicketSelection(){return null;}"), shortCircuit: true };
        // The settings view: its request reads (headers, membership) and the client shell are stubbed like the other page inputs.
        if (parent.endsWith("/account/page.tsx") && specifier === "next-intl/server") return { url: moduleUrl("export async function getTranslations(){return key=>key;}"), shortCircuit: true };
        if (parent.endsWith("/account/page.tsx") && specifier === "next/headers") return { url: moduleUrl("export async function headers(){return new Headers();}"), shortCircuit: true };
        // The canonical phone status: phoneBound from the member service, with no legacy phone number on the user.
        if (parent.endsWith("/account/page.tsx") && specifier.endsWith("payload-runtime")) return { url: moduleUrl(`export function getPayloadMemberRuntime(){return {config:{origin:"http://localhost:3000"},toMemberPrincipal:async()=>({userId:"member"}),service:{status:async()=>({phoneBound:${state}.phoneBound})}};}`), shortCircuit: true };
        if (parent.endsWith("/account/page.tsx") && specifier.endsWith("header-state.server")) return { url: moduleUrl(`export async function readHeaderMemberState(){${state}.events.push("membership"); return {state:"signed-in",member:true};}`), shortCircuit: true };
        if (parent.endsWith("/account/page.tsx") && specifier.endsWith("account/account-settings")) return { url: moduleUrl("export function AccountSettings(){return null;}"), shortCircuit: true };
      }
      if (parent.endsWith("/shop/payment/page.tsx")) {
        if (specifier === "next/server") return { url: moduleUrl(`export async function connection(){${state}.events.push("connection"); await ${state}.connect();}`), shortCircuit: true };
        if (specifier === "next-intl/server") return { url: moduleUrl("export async function getTranslations(){return key=>key;}"), shortCircuit: true };
        if (specifier.endsWith("public-capabilities.server")) return { url: moduleUrl(`export const loadPublicMemberCapabilities=()=>${state}.loadFlags();`), shortCircuit: true };
        if (specifier.endsWith("/checkout")) return { url: moduleUrl("export function CommerceAccountGate(){return null;}"), shortCircuit: true };
        if (specifier.endsWith("/payment")) return { url: moduleUrl("export function CommercePayment(){return null;}"), shortCircuit: true };
        if (/(page-frame|Link|FocusShape)$/.test(specifier)) {
          return { url: moduleUrl("export function PageFrame(){return null;} export function Link(){return null;} export function FocusShape(){return null;}"), shortCircuit: true };
        }
      }
      if (specifier === "pg" || /payload-runtime|next\/headers/.test(specifier)) {
        throw new Error("Bootstrap must not load database or session modules.");
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url.startsWith("data:text/javascript,")) {
        return { format: "module", source: decodeURIComponent(url.slice("data:text/javascript,".length)), shortCircuit: true };
      }
      return nextLoad(url, context);
    }
  });
  readPublic = (await import("@/lib/member-auth/public-capabilities.server")).loadPublicMemberCapabilities;
  renderAccount = (await import("@/app/(site)/account/page")).default;
  redirectContinuation = (await import("@/app/(site)/account/continue/page")).default;
  renderTickets = (await import("@/app/(site)/tickets/page")).default;
  renderPayment = (await import("@/app/(site)/shop/payment/page")).default;
  assert.deepEqual(harness.events, [], "module loading must not read runtime config");
});

test("the review profile disables the canonical payment account gate without starting payment", async (t) => {
  t.mock.method(harness, "connect", async () => {});
  const original = process.env.NEXT_PUBLIC_SERVER_URL;
  process.env.NEXT_PUBLIC_SERVER_URL = "https://preview.sophomores.co";
  try {
    harness.events = [];
    const account = await renderAccount({ searchParams: Promise.resolve({}) });
    assert.ok(typeof account.type === "function" && account.type.name === "ReviewCustomerNoticePage");
    assert.deepEqual(account.props, { kind: "account" });
    assert.deepEqual(harness.events, ["connection"]);

    harness.events = [];
    const page = await renderPayment();
    const { children } = page.props as { children: [ReactElement, ReactElement] };
    const gate = children[1];
    assert.ok(typeof gate.type === "function" && gate.type.name === "CommerceAccountGate");
    assert.equal((gate.props as { signInOffInReview: boolean }).signInOffInReview, true);
    assert.deepEqual(harness.events, ["connection", "flags"]);
  } finally {
    if (original === undefined) delete process.env.NEXT_PUBLIC_SERVER_URL;
    else process.env.NEXT_PUBLIC_SERVER_URL = original;
  }
});

after(() => {
  hooks?.deregister();
  if (previous) Object.defineProperty(globalThis, key, previous);
  else Reflect.deleteProperty(globalThis, key);
});

test("server boundary returns fresh validated public flags without creating runtime services", async () => {
  assert.equal(serverOnlyImports, 1, "public configuration stays behind the server-only import guard");
  harness.events = []; harness.error = null; harness.config = config;
  assert.deepEqual(await readPublic(), { emailOtp: true, magicLink: true, google: false, apple: false, kakao: false, passkey: true });
  harness.config = Object.freeze({ ...config, google: true, emailDelivery: false });
  assert.deepEqual(await readPublic(), { emailOtp: false, magicLink: false, google: true, apple: false, kakao: false, passkey: true });
  assert.deepEqual(harness.events, ["config", "config"]);
});

test("disabled membership remains closed without emitting an error", async (t) => {
  harness.config = null; harness.error = null;
  const errorLog = t.mock.method(console, "error", () => undefined);
  assert.deepEqual(await readPublic(), disabled);
  assert.equal(errorLog.mock.callCount(), 0);
});

test("invalid configuration fails closed with only a sanitized static diagnostic", async (t) => {
  harness.error = new Error("private synthetic config: postgres://private:token@localhost/secret");
  const errorLog = t.mock.method(console, "error", () => undefined);
  try {
    const flags = await readPublic();
    assert.deepEqual(flags, disabled);
    assert.ok(Object.isFrozen(flags));
    assert.deepEqual(errorLog.mock.calls.map((call) => call.arguments), [["Member sign-in options are unavailable."]]);
    assert.doesNotMatch(JSON.stringify(flags), /private|token|secret|origin|databaseUrl/);
  } finally { harness.error = null; }
});

test("tickets delegates capabilities and request ownership to the editions shelf page", () => {
  harness.events = [];
  const result = renderTickets();
  assert.ok(typeof result.type === "function" && result.type.name === "EditionsPage");
  assert.deepEqual(result.props, {});
  assert.deepEqual(harness.events, []);
});

test("account awaits the request boundary before projecting props", async () => {
  harness.events = [];
  let release!: () => void;
  harness.connect = () => new Promise<void>((resolve) => { release = resolve; });
  const rendering = renderAccount({ searchParams: Promise.resolve({}) });
  assert.deepEqual(harness.events, ["connection"]);
  release();
  const entry = await rendering;
  // The membership read comes only after the request boundary has resolved.
  assert.deepEqual(harness.events, ["connection", "membership"]);
  const settings = (entry.props as { children: ReactElement }).children;
  assert.ok(typeof settings.type === "function" && settings.type.name === "AccountSettings");
  const props = settings.props as { data: { member: boolean | null; phoneNumberVerified: boolean; phoneLast4?: unknown } };
  assert.equal(props.data.member, true);
  // Bound with no legacy phone number on the user: verified from phoneBound alone, and no digits are passed.
  assert.equal(props.data.phoneNumberVerified, true);
  assert.equal(props.data.phoneLast4, undefined);
  assert.doesNotMatch(JSON.stringify(props), /secret|databaseUrl|verificationSecret|synthetic/);
});

test("legacy continuation redirects to sign-in without loading capabilities or trusting a supplied next", async () => {
  harness.events = [];
  await assert.rejects(redirectContinuation({ searchParams: Promise.resolve({ next: "/account", error: "access_denied" }) }),
    { message: "redirect:/sign-in?next=/shop&error=access_denied" });
  assert.deepEqual(harness.events, []);
});
