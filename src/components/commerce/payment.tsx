"use client";

import { ArcRoles } from "./arc-roles";
import { ConfirmMorph } from "@/components/arc/confirm-morph/confirm-morph";
import { RadioCards } from "@/components/arc/radio-cards/radio-cards";
import { ToastStack, ToastStackProvider, useToastStack } from "@/components/arc/toast-stack/toast-stack";
import { useTranslations } from "next-intl";


import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { SiteHostLink } from "@/components/shell/shop-host";
import { Link } from "@/components/core/Link/Link";
import { useCart, useEcommerce, usePayments } from "@payloadcms/plugin-ecommerce/client/react";
import Script from "next/script";
import { z } from "zod";
import { nativeEditionQuantity, shippingAddressSchema, TICKET_EMAIL_CONSENT, type GuestCheckoutQuote, type NativeCheckoutQuote, type ShippingAddress } from "@/lib/commerce/contracts";
import { providerPaymentId } from "@/lib/commerce/payments/payment-id";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { ActionButton, Button, CopyButton } from "@/components/core/Button";
import { ArrowRight } from "lucide-react";
import { commercePaymentIntentPrefix } from "@/lib/member-auth/browser-copies";
import { refundTermsSchema, type RefundTerms as Terms } from "@/lib/commerce/refund-policy";
import { RefundTerms } from "./refund-terms";
import { openTossWindow, readTossReturn, tossWindowRequestSchema, type TossFactory, type TossWindowRequest } from "@/lib/commerce/toss/browser";

const identifier = z.string().min(1).max(128);
/** Thrown after every Pay press so the action button returns to idle rather than showing success. */
const settled = new Error("Payment step settled");
const intentSchema = z.strictObject({ version: z.literal(1), attemptID: z.uuid().optional(), cartID: identifier,
  checkoutMethod: z.enum(["card", "bank-transfer"]).optional(),
  transactionID: z.uuid().optional(), paymentID: providerPaymentId.optional() })
  .refine((value) => Boolean(value.transactionID) === Boolean(value.paymentID)
    && Boolean(value.attemptID || value.transactionID));
const preparedSchema = z.object({ transactionID: z.uuid(), paymentID: providerPaymentId,
  outcome: z.enum(["prepared", "resumable", "status-only", "retirable", "terms-changed"]), paymentRequest: tossWindowRequestSchema.optional(),
  refundTerms: refundTermsSchema.optional() });
const confirmedSchema = z.object({ orderID: z.uuid(), transactionID: z.uuid() });
const awaitingSchema = confirmedSchema.extend({ outcome: z.literal("awaiting-transfer") });
const retiredSchema = z.object({ outcome: z.literal("retired"), transactionID: z.uuid(), paymentID: providerPaymentId });
const terminalSchema = z.object({ outcome: z.literal("local-terminal"), status: z.enum(["failed", "cancelled", "refunded"]) });
const paidPendingSchema = z.object({ outcome: z.literal("paid-pending"), transactionID: z.uuid(), paymentID: providerPaymentId, cartID: identifier });
const pendingSchema = z.object({ attempts: z.array(z.object({ transactionID: z.uuid(), paymentID: providerPaymentId,
  cartID: identifier, productID: identifier, quantity: nativeEditionQuantity, totalAmount: z.int().positive(), currency: z.literal("KRW"),
  status: z.string().max(40), reviewHold: z.boolean(), resolutionConflict: z.boolean().default(false),
  awaitingTransfer: z.boolean().optional(), orderID: z.uuid().optional(), legacyProvider: z.boolean().optional(),
  paidPending: z.boolean().optional(),
  orderName: z.string().max(200).nullable().default(null),
  // The refund rule the attempt was bought under, derived by the server from its frozen snapshot. Required: an attempt
  // without it can't be resumed (owner, 25 Nov: told before the sale; Review-B r2).
  refundTerms: refundTermsSchema })).max(100) });
type PaymentIntent = z.infer<typeof intentSchema>;

type CommercePaymentProps = {
  shippingAddress?: ShippingAddress; disabled?: boolean; recovery?: boolean;
  /** The server can't reach the payment adapter now: checking, resuming and cancelling a saved attempt would be refused,
   * so they are disabled and explained up front; discovery and the saved attempt itself are kept (Review-B, 29 Nov). */
  providerUnavailable?: boolean;
  onBusyChange?: (busy: boolean) => void; onAttemptChange?: (retained: boolean) => void;
  requestPayment?: (request: TossWindowRequest) => Promise<unknown>;
  productID?: string;
  guestQuote?: GuestCheckoutQuote;
  /** The native edition quote /shop/checkout showed: Pay runs only for that cart, and prepare refuses any change. */
  nativeQuote?: NativeCheckoutQuote;
  bankTransferAvailable?: boolean;
  inspection?: boolean;
  /** Prepare found the native quote no longer applies (nothing was written); the page re-reads and shows the new one. */
  onNativeQuoteChanged?: () => void;
  offerTicketEmailConsent?: boolean;
  /** The server found different refund terms than the guest quote showed; the page shows these and waits for a new press. */
  onRefundTermsChanged?: (terms: Terms) => void;
};

/** Payment failures show as toasts (owner, for payment failures only); confirmed and cancelled results stay inline. */
export function CommercePayment(props: CommercePaymentProps) {
  const t = useTranslations('Customer.components_commerce_payment');
  return <ArcRoles><ToastStackProvider><PaymentPanel {...props} /><ToastStack label={t('paymentUpdates')} position="bottom-center" /></ToastStackProvider></ArcRoles>;
}

/** No shipping, customer details, cart secrets or SDK requests are stored in browser storage. */
function PaymentPanel({ onRefundTermsChanged, shippingAddress, disabled = false, providerUnavailable = false, onBusyChange, onAttemptChange, recovery = false, productID, guestQuote, nativeQuote, bankTransferAvailable, inspection = false, onNativeQuoteChanged, offerTicketEmailConsent = false, requestPayment }: CommercePaymentProps) {
  const t = useTranslations('Customer.components_commerce_payment');
  const refundCopy = useTranslations('Customer.components_commerce_refund_terms');
  const { toast } = useToastStack();
  const fail = (title: string) => { toast({ type: "error", title }); };
  const { user } = useEcommerce();
  const customerID = user?.id;
  const [ticketEmailConsent, setTicketEmailConsent] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<"card" | "bank-transfer">("card");
  const [transferDeclined, setTransferDeclined] = useState(false);
  const { cart, refreshCart } = useCart();
  // 3.92.1 declares context.cartID but omits it from the runtime provider value.
  // The actual canonical document returned by useCart is the available authority.
  const cartID = cart?.id;
  const { initiatePayment, confirmOrder } = usePayments();
  const storageKey = user ? commercePaymentIntentPrefix + user.id : null;
  const subscribe = useCallback((notify: () => void) => {
    window.addEventListener("storage", notify); window.addEventListener("commerce-payment-update", notify);
    return () => { window.removeEventListener("storage", notify); window.removeEventListener("commerce-payment-update", notify); };
  }, []);
  const stored = useSyncExternalStore(subscribe, useCallback(() => {
    if (!storageKey) return undefined;
    try { return window.sessionStorage.getItem(storageKey) ?? ""; } catch { return null; }
  }, [storageKey]), () => undefined);
  const intent = useMemo(() => {
    if (!stored || stored.length > 1024) return null;
    try { return intentSchema.parse(JSON.parse(stored)); } catch { return null; }
  }, [stored]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [orderID, setOrderID] = useState<string | null>(null);
  const method = intent?.checkoutMethod ?? selectedMethod;
  const bankOpen = bankTransferAvailable === true && !transferDeclined;
  const checkingBankIntent = !bankOpen && intent?.checkoutMethod === "bank-transfer" && !!intent.attemptID && !intent.transactionID;
  const [retirableTransactionID, setRetirableTransactionID] = useState<string | null>(null);
  const [paidPendingResult, setPaidPendingResult] = useState<(z.infer<typeof paidPendingSchema> & { storageKey: string }) | null>(null);
  const [discovery, setDiscovery] = useState<{ state: "loading" | "error" | "ready"; attempts: z.infer<typeof pendingSchema>["attempts"] }>({ state: "loading", attempts: [] });
  const [discoveryRetry, setDiscoveryRetry] = useState(0);
  const pending = useRef(false);
  const active = useRef(true);
  const widgetRun = useRef<AbortController | null>(null);
  const [sdkReady, setSdkReady] = useState(false);
  const [sdkFailed, setSdkFailed] = useState(false);
  const returnSearch = useRef<string | null>(null);
  const [returnReady, setReturnReady] = useState(!recovery);
  useEffect(() => { active.current = true; return () => { active.current = false; widgetRun.current?.abort(); }; }, []);
  useEffect(() => {
    if (!recovery || returnSearch.current !== null) return;
    returnSearch.current = window.location.search;
    // Keep the return proof in memory only, away from subsequent SDK loads and navigation.
    if (returnSearch.current) window.history.replaceState(null, "", window.location.pathname);
    setReturnReady(true);
  }, [recovery]);
  useEffect(() => { onAttemptChange?.(Boolean(intent?.transactionID)); }, [intent?.transactionID, onAttemptChange]);
  useEffect(() => {
    if (!customerID) return;
    const abort = new AbortController();
    setDiscovery({ state: "loading", attempts: [] });
    void fetch("/api/payments/toss/pending" + (productID ? "?productID=" + encodeURIComponent(productID) : ""), { credentials: "include", cache: "no-store", signal: abort.signal })
      .then(async (response) => { if (!response.ok) throw new Error("Recovery unavailable"); return pendingSchema.parse(await response.json()); })
      .then((result) => { if (!abort.signal.aborted) setDiscovery({ state: "ready", attempts: result.attempts }); })
      .catch(() => { if (!abort.signal.aborted) setDiscovery({ state: "error", attempts: [] }); });
    return () => abort.abort();
  }, [customerID, productID, discoveryRetry]);
  // Recovery after a lost response (e.g. a retire that landed before a reload). Auth's rule: clear the saved attempt only after
  // the server confirms terminal evidence for the same transactionID and paymentID; never on a lost response, a timeout or a
  // non-matching id. This applies the strictest part of it: /result must answer local-terminal for exactly the saved pair, and
  // clearMatchingIntent re-checks the pair at clear time. Every other outcome, error or abort keeps the attempt.
  const savedTransactionID = intent?.transactionID, savedPaymentID = intent?.paymentID, savedCartID = intent?.cartID;
  useEffect(() => {
    if (!storageKey || !savedTransactionID || !savedPaymentID || !savedCartID || discovery.state !== "ready" || orderID) return;
    const saved = { version: 1 as const, cartID: savedCartID, transactionID: savedTransactionID, paymentID: savedPaymentID };
    const abort = new AbortController();
    const query = new URLSearchParams({ transactionID: savedTransactionID, paymentID: savedPaymentID, cartID: savedCartID });
    void fetch("/api/payments/toss/result?" + query.toString(), { credentials: "include", cache: "no-store", signal: abort.signal })
      .then(async (response) => {
        if (!response.ok) return null;
        const body: unknown = await response.json();
        const paid = paidPendingSchema.safeParse(body);
        if (!abort.signal.aborted && active.current) setPaidPendingResult(
          paid.success && paid.data.transactionID === savedTransactionID && paid.data.paymentID === savedPaymentID
            && paid.data.cartID === savedCartID ? { ...paid.data, storageKey } : null,
        );
        const confirmed = confirmedSchema.extend({
          outcome: z.literal("confirmed"), paymentID: providerPaymentId, cartID: identifier,
        }).safeParse(body);
        if (confirmed.success && confirmed.data.transactionID === savedTransactionID &&
          confirmed.data.paymentID === savedPaymentID && confirmed.data.cartID === savedCartID &&
          !abort.signal.aborted && active.current && clearMatchingIntent(saved)) {
          returnSearch.current = "";
          setOrderID(confirmed.data.orderID);
          setMessage(t('paymentConfirmedYourOrderHasBeenReceived'));
          return null;
        }
        const awaiting = awaitingSchema.extend({paymentID: providerPaymentId, cartID: identifier}).safeParse(body);
        if (awaiting.success && awaiting.data.transactionID === savedTransactionID && awaiting.data.paymentID === savedPaymentID && awaiting.data.cartID === savedCartID && !abort.signal.aborted && active.current) {
          openTransferOrder(saved, awaiting.data.orderID);
          return null;
        }
        const parsed = terminalSchema.safeParse(body);
        return parsed.success ? parsed.data.status : null;
      })
      .then((status) => {
        if (!status || abort.signal.aborted || !active.current) return;
        // Only the tab whose matching saved attempt was cleared reports the outcome; a newer attempt is kept and stays quiet.
        if (!clearMatchingIntent(saved)) return;
        setRetirableTransactionID(null); setDiscoveryRetry((value) => value + 1);
        setMessage(status === "cancelled" ? t('attemptCancelledYouCanChoosePaymentAgain') : status === "refunded" ? t('attemptRefundedYouCanPayAgain') : t('attemptFailedYouCanPayAgain'));
      })
      .catch(() => {});
    return () => abort.abort();
  }, [storageKey, savedTransactionID, savedPaymentID, savedCartID, discovery.state, orderID]);

  function saveIntent(value: PaymentIntent) {
    if (!storageKey) throw new Error("Account unavailable");
    const intent = intentSchema.parse(value);
    window.sessionStorage.setItem(storageKey, JSON.stringify(intent));
    window.dispatchEvent(new Event("commerce-payment-update"));
  }
  // Feature-local storage ownership: never clear a newer concurrently saved attempt.
  /** Returns true only when the saved attempt was this exact one and is now cleared. */
  function clearMatchingIntent(value: PaymentIntent): boolean {
    if (!storageKey) return false;
    const saved = window.sessionStorage.getItem(storageKey);
    const current = saved ? intentSchema.safeParse(JSON.parse(saved)) : null;
    if (current?.success && (value.transactionID !== undefined || current.data.attemptID === value.attemptID) && current.data.transactionID === value.transactionID
      && current.data.paymentID === value.paymentID && current.data.cartID === value.cartID) {
      window.sessionStorage.removeItem(storageKey);
      window.dispatchEvent(new Event("commerce-payment-update"));
      return true;
    }
    return false;
  }
  function openTransferOrder(value: PaymentIntent, id: string) {
    if (!active.current) return;
    try { clearMatchingIntent(value); }
    finally {
      // Re-enter the member-owned private page; never retain bank details in browser storage.
      window.location.replace("/shop/orders/" + encodeURIComponent(id) + "/receipt");
    }
  }
  async function confirm(value: PaymentIntent) {
    if (!value.transactionID || !value.paymentID) throw new Error("Preparation unresolved");
    const returned = recovery ? readTossReturn(returnSearch.current ?? "", value.paymentID) : null;
    const additionalData = { transactionID: value.transactionID, paymentID: value.paymentID, cartID: value.cartID, ...returned };
    let confirmation: unknown;
    if (cartID) confirmation = await confirmOrder("toss", { additionalData });
    else {
      // 3.92.1's hook refuses all confirmation without its current cartID, even
      // when a retained canonical cartID is supplied. Recovery uses that SAME
      // official endpoint; it does not create another finalizer or authority.
      const response = await fetch("/api/payments/toss/confirm-order", { method: "POST", credentials: "include", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(additionalData) });
      if (!response.ok) throw new Error("Confirmation pending");
      confirmation = await response.json();
    }
    const result = confirmedSchema.parse(confirmation);
    if (result.transactionID !== value.transactionID) throw new Error("Confirmation mismatch");
    if (returned) returnSearch.current = "";
    if (awaitingSchema.safeParse(confirmation).success) { openTransferOrder(value, result.orderID); return; }
    if (active.current) { setOrderID(String(result.orderID)); setMessage(t('paymentConfirmedYourOrderHasBeenReceived')); }
    if (storageKey) {
      try {
        clearMatchingIntent(value);
      } catch {
        if (active.current) setMessage(t('paymentConfirmedYourOrderHasBeenReceivedSavedRecovery'));
      }
    }
    try { await refreshCart(); }
    catch { if (active.current) setMessage(t('paymentConfirmedYourOrderHasBeenReceivedTheCart')); }
  }
  async function openSDK(value: PaymentIntent, rawRequest: unknown) {
    if (!active.current) return;
    const request = tossWindowRequestSchema.parse(rawRequest);
    if (!user || request.metadata.customerID !== String(user.id) || request.metadata.transactionID !== value.transactionID
      || request.orderId !== value.paymentID
      || request.successUrl !== new URL("/shop/payment?result=success", window.location.origin).href
      || request.failUrl !== new URL("/shop/payment?result=fail", window.location.origin).href) throw new Error("Payment request mismatch");
    const response = await fetch("/api/users/me?depth=0&select[id]=true", { credentials: "include", cache: "no-store" });
    const account = z.object({ user: z.object({ id: z.union([identifier, z.number()]) }) }).parse(await response.json());
    if (!active.current) return;
    if (!response.ok || String(account.user.id) !== String(user.id)) throw new Error("Account changed");
    saveIntent(value); // Refuse to open an un-recoverable payment window.
    if (requestPayment) { await requestPayment(request); return; }
    const createToss = (window as Window & { TossPayments?: TossFactory }).TossPayments;
    if (!createToss) throw new Error("Toss Payments widget unavailable");
    const controller = new AbortController();
    widgetRun.current = controller;
    try {
      await openTossWindow(createToss(request.clientKey).widgets({ customerKey: request.customerKey }), request, controller.signal);
    } finally {
      widgetRun.current = null;
    }
  }
  async function resumePayment() {
    if (!intent?.transactionID || !intent.paymentID) throw new Error("Missing attempt");
    const response = await fetch("/api/payments/toss/resume", { method: "POST", credentials: "include", cache: "no-store",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({ transactionID: intent.transactionID, paymentID: intent.paymentID, cartID: intent.cartID, refundTerms: retainedTerms }) });
    if (!response.ok) throw new Error("Resume unavailable");
    const resumed = preparedSchema.parse(await response.json());
    if (resumed.transactionID !== intent.transactionID || resumed.paymentID !== intent.paymentID) throw new Error("Attempt mismatch");
    if (resumed.outcome === "retirable") {
      setRetirableTransactionID(intent.transactionID);
      fail(t('thisPaymentFailedCancelThisAttemptBeforeStartingAnother'));
      return;
    }
    if (resumed.outcome === "terms-changed" && resumed.refundTerms) {
      // The server's terms now differ from the ones on screen: show them; Resume needs a new press (Review-B r3).
      const fresh = resumed.refundTerms, id = intent.transactionID;
      setDiscovery((current) => ({ ...current, attempts: current.attempts.map((attempt) => attempt.transactionID === id ? { ...attempt, refundTerms: fresh } : attempt) }));
      fail(refundCopy('changedBeforeResume'));
      return;
    }
    if (resumed.outcome !== "resumable" || !resumed.paymentRequest) { fail(t('thisAttemptCannotBeReopenedCheckPaymentStatusOr')); return; }
    // Never reopen the payment window for an attempt whose refund terms weren't on screen (Review-B r2). Check and Cancel
    // never open it, so they stay available.
    if (!discovery.attempts.some((attempt) => attempt.transactionID === intent.transactionID &&
      attempt.paymentID === intent.paymentID && attempt.totalAmount === resumed.paymentRequest?.amount.value)) { fail(t('thisAttemptCannotBeReopenedCheckPaymentStatusOr')); return; }
    await openSDK(intent, resumed.paymentRequest);
  }
  async function preparePayment() {
    if (discovery.state !== "ready" || discovery.attempts.length) { fail(t('resolveTheExistingPaymentAttemptBeforeStartingAnother')); return; }
    if (disabled || !cartID || !shippingAddress || !shippingAddressSchema.safeParse(shippingAddress).success) {
      fail(t('completeTheDeliveryAddressBeforePayment')); return;
    }
    if (intent?.transactionID) { fail(t('checkTheSavedAttemptBeforeMakingAnotherPayment')); return; }
    // A native quote belongs to one cart: another current cart (another tab, another account) is never paid for with it.
    if (guestQuote && nativeQuote) throw new Error("Quote kinds mixed");
    if (nativeQuote && nativeQuote.cartID !== String(cartID)) throw new Error("Cart changed");
    if (method === "bank-transfer" && ((!nativeQuote && !guestQuote) || (!bankOpen && !checkingBankIntent))) throw new Error("Bank transfer unavailable");
    const attempt = intent ?? { version: 1 as const, attemptID: crypto.randomUUID(), cartID: String(cartID), checkoutMethod: method };
    if (attempt.cartID !== String(cartID) || !attempt.attemptID) throw new Error("Cart changed");
    saveIntent(attempt); // Same preparation ID survives a lost response; no silent new charge.
    const result = await initiatePayment("toss", { additionalData: { shippingAddress, attemptID: attempt.attemptID, guestQuote, nativeQuote,
      ...(method === "bank-transfer" ? { checkoutMethod: method } : {}),
      ...(offerTicketEmailConsent && ticketEmailConsent ? { ticketEmailConsent: TICKET_EMAIL_CONSENT } : {}),
    } });
    const awaiting = awaitingSchema.safeParse(result);
    if (awaiting.success) { openTransferOrder(attempt, awaiting.data.orderID); return; }
    if (z.strictObject({ message: z.literal("Inspection attempt retired"), outcome: z.literal("inspection-retired") }).safeParse(result).success) {
      if (clearMatchingIntent(attempt) && active.current) {
        setDiscoveryRetry((value) => value + 1);
        setMessage(t("attemptCancelledYouCanChoosePaymentAgain"));
      }
      return;
    }
    if (method === "bank-transfer" && z.strictObject({ message: z.literal("Bank transfer unavailable"), outcome: z.literal("bank-transfer-unavailable") }).safeParse(result).success) {
      if (clearMatchingIntent(attempt) && active.current) {
        setTransferDeclined(true);
        setSelectedMethod("card");
        setMessage(t("bankTransferNotPlaced"));
      }
      return;
    }
    const changed = z.strictObject({ message: z.literal("Guest quote changed"), outcome: z.literal("guest-quote-changed"), refundTerms: refundTermsSchema.optional() }).safeParse(result);
    if (changed.success) {
      clearMatchingIntent(attempt);
      // New refund terms (the cutoff passed, or the event moved): show them; Pay needs a new press (Review-B r3).
      if (changed.data.refundTerms) { onRefundTermsChanged?.(changed.data.refundTerms); fail(refundCopy('changedBeforePay')); }
      else fail(t('guestQuoteChanged'));
      return;
    }
    // Nothing was written for this attempt, so only this intent clears; the page shows the current quote for a new press.
    if (nativeQuote && z.strictObject({ message: z.literal("Native quote changed"), outcome: z.literal("native-quote-changed") }).safeParse(result).success) {
      clearMatchingIntent(attempt);
      fail(t('nativeQuoteChanged'));
      onNativeQuoteChanged?.();
      return;
    }
    const prepared = preparedSchema.parse(result);
    const retained = { ...attempt, transactionID: prepared.transactionID, paymentID: prepared.paymentID };
    saveIntent(retained);
    if (prepared.outcome !== "prepared" || !prepared.paymentRequest) { fail(t('anExistingAttemptWasFoundCheckItsStatusBefore')); return; }
    if (guestQuote && prepared.paymentRequest.amount.value !== guestQuote.totalAmount) throw new Error("Guest quote mismatch");
    if (nativeQuote && prepared.paymentRequest.amount.value !== nativeQuote.totalAmount) throw new Error("Native quote mismatch");
    await openSDK(retained, prepared.paymentRequest);
  }
  /** Resolves true only when a retire landed; every failure has already shown its toast. */
  async function run(action: "start" | "check" | "resume" | "retire"): Promise<boolean> {
    let retired = false;
    if (pending.current || busy || !user || stored === undefined || stored === null || orderID) return false;
    if (discovery.attempts.some((attempt) => attempt.transactionID === intent?.transactionID && attempt.legacyProvider)) {
      fail(t('thisPaymentNeedsReviewContactSupportBeforeTryingAgain')); return false;
    }
    if ((action === "resume" || action === "retire") && reviewHold) {
      fail(t('thisPaymentNeedsReviewContactSupportBeforeTryingAgain')); return false;
    }
    if ((action === "resume" || action === "retire") && paidPending) {
      fail(t('paidConfirmationPending')); return false;
    }
    if (stored && !intent) { fail(t('savedPaymentInformationCouldNotBeReadDoNot')); return false; }
    if (!navigator.locks) { fail(t('thisBrowserCannotSafelyOpenPaymentUseACurrent')); return false; }
    pending.current = true; setBusy(true); onBusyChange?.(true); setMessage("");
    try {
      await navigator.locks.request("sphmrs:commerce-payment:" + user.id, { ifAvailable: true }, async (lock) => {
        if (!lock) { fail(t('paymentIsOpenInAnotherTabFinishOrCheck')); return; }
        // Check the canonical account immediately before displaying any payment UI.
        const accountResponse = await fetch("/api/users/me?depth=0&select[id]=true", { credentials: "include", cache: "no-store" });
        const account = z.object({ user: z.object({ id: z.union([identifier, z.number()]) }) }).parse(await accountResponse.json());
        if (!accountResponse.ok || String(account.user.id) !== String(user.id)) throw new Error("Account changed");
        if (!active.current) return;
        if (action === "retire") {
          if (!intent?.transactionID || !intent.paymentID || retirableTransactionID !== intent.transactionID) throw new Error("Missing failed attempt");
          const response = await fetch("/api/payments/toss/retire", { method: "POST", credentials: "include", cache: "no-store",
            headers: { "Content-Type": "application/json" }, body: JSON.stringify({ transactionID: intent.transactionID, paymentID: intent.paymentID }) });
          if (!response.ok) throw new Error("Retirement unavailable");
          const result = retiredSchema.parse(await response.json());
          if (result.transactionID !== intent.transactionID || result.paymentID !== intent.paymentID) throw new Error("Retirement mismatch");
          clearMatchingIntent(intent);
          if (!active.current) return;
          retired = true;
          setRetirableTransactionID(null); setDiscoveryRetry((value) => value + 1);
          setMessage(t('attemptCancelledYouCanChoosePaymentAgain'));
          try { await refreshCart(); }
          catch { if (active.current) setMessage(t('attemptCancelledReloadToRefreshYourCartBeforePaying')); }
          return;
        }
        if (action === "check") { if (!intent) throw new Error("Missing attempt"); await confirm(intent); return; }
        if (action === "resume") { await resumePayment(); return; }
        await preparePayment();
      });
    } catch {
      if (active.current) {
        if (action !== "start") setDiscoveryRetry((value) => value + 1);
        fail(t('paymentCouldNotBeConfirmedYourAttemptIsRetained'));
      }
    } finally {
      pending.current = false;
      if (active.current) { setBusy(false); onBusyChange?.(false); }
    }
    return retired;
  }
  const retained = Boolean(intent?.transactionID);
  const legacyAttempt = discovery.attempts.some((attempt) => attempt.transactionID === intent?.transactionID && attempt.legacyProvider);
  const reviewHold = discovery.attempts.some((attempt) => attempt.transactionID === intent?.transactionID && (attempt.reviewHold || attempt.resolutionConflict));
  const paidPending = discovery.attempts.some((attempt) => attempt.transactionID === savedTransactionID
    && attempt.paymentID === savedPaymentID && attempt.cartID === savedCartID && attempt.paidPending)
    || Boolean(paidPendingResult && paidPendingResult.storageKey === storageKey && paidPendingResult.transactionID === savedTransactionID
      && paidPendingResult.paymentID === savedPaymentID && paidPendingResult.cartID === savedCartID);
  // Resume can open the payment window, so the saved attempt's refund terms show beside it first.
  const retainedTerms = discovery.attempts.find((attempt) => attempt.transactionID === intent?.transactionID)?.refundTerms;
  const unavailable = busy || !user || stored === undefined || stored === null || Boolean(stored && !intent) || Boolean(orderID);
  const widgetAvailable = Boolean(requestPayment || sdkReady);
  return <section aria-label={t('payment')} className="space-y-6 text-foreground">
    {!requestPayment && user && !providerUnavailable && returnReady && (!recovery || retained) &&
      <Script src="https://js.tosspayments.com/v2/standard" onReady={() => { setSdkReady(true); setSdkFailed(false); }} onError={() => setSdkFailed(true)} />}
    {sdkFailed && method === "card" && !orderID && <p role="status" className="text-sm">{t('paymentWindowCouldNotLoad')}</p>}
    <header className="border-t border-border pt-4"><h2 className="text-[13px] font-medium leading-none">{t(nativeQuote || guestQuote ? 'paymentMethod' : 'payment')}</h2></header>
    <p role="status" aria-live="polite" className="min-h-10 max-w-prose empty:hidden text-sm leading-relaxed wrap-anywhere text-foreground">{message || (stored === null ? t('paymentNeedsBrowserStorageEnableItAndReload') : stored && !intent ? t('savedPaymentInformationIsUnreadableContactSupportBeforeMaking') : reviewHold ? t('thisPaymentNeedsReviewContactSupportBeforeTryingAgain') : discovery.state === "error" ? t('existingPaymentsCouldNotBeCheckedTryAgainBefore') : recovery && !intent && discovery.state === "ready" && !discovery.attempts.length ? t('noUnresolvedPaymentAttemptWasFoundForThisAccount') : retained && providerUnavailable ? t('paymentsCannotBeCheckedNowAttemptKept') : paidPending ? t('paidConfirmationPending') : retained ? t('aPaymentAttemptIsSavedNothingWillReopenAutomatically') : discovery.state === "loading" ? t('checkingExistingPayments') : "")}</p>
    {!retained && discovery.attempts.length > 0 && <div><h3 className="pb-3 text-base">{t('existingPaymentAttempts')}</h3>
      {discovery.attempts.map((attempt) => attempt.awaitingTransfer && attempt.orderID ? <Link key={attempt.transactionID} prefetch={false} href={"/shop/orders/" + attempt.orderID + "/receipt"}
        onClick={() => {
          // One placed order consumes this cart; a lost prepare response may have saved only its original request ID.
          if (intent && !intent.transactionID && intent.cartID === attempt.cartID) clearMatchingIntent(intent);
        }}
        className="flex min-h-12 items-center justify-between gap-4 border-y border-border py-4 text-sm underline underline-offset-4">{t("openTransferOrder")}</Link> : <Button variant="bare" key={attempt.transactionID} type="button" disabled={unavailable}
        onClick={() => { try { saveIntent({ version: 1, cartID: attempt.cartID, transactionID: attempt.transactionID, paymentID: attempt.paymentID }); setMessage(""); } catch { fail(t('paymentNeedsBrowserStorageEnableItAndReload')); } }}
        className="grid min-h-12 w-full grid-cols-1 items-center gap-x-4 gap-y-2 border-t border-border py-4 last:border-b sm:grid-cols-[minmax(0,1fr)_auto] text-left text-sm transition-colors hover:bg-muted focus-visible:bg-muted disabled:opacity-40">
        <span className="min-w-0 tabular-nums">{attempt.orderName && <span className="mb-1 block font-medium wrap-anywhere">{attempt.orderName}</span>}{attempt.totalAmount.toLocaleString("ko-KR")} KRW <RefundTerms as="span" terms={attempt.refundTerms} className="mt-1" /><span className="mt-1 block wrap-anywhere text-xs text-muted-foreground">{t('referenceEnding')}{attempt.paymentID.slice(-6)}</span></span><span className="font-medium">{attempt.reviewHold || attempt.resolutionConflict ? t('reviewNeeded') : t('viewAttempt')}</span>
      </Button>)}
    </div>}
    {offerTicketEmailConsent && !recovery && !retained && !orderID && <label className="flex min-h-11 items-center gap-3 text-sm">
      <input type="checkbox" checked={ticketEmailConsent} disabled={unavailable || disabled}
        onChange={event => setTicketEmailConsent(event.target.checked)} className="size-5 shrink-0 accent-foreground outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground" />
      <span>{t('ticketEmailConsent')}</span>
    </label>}
    {(nativeQuote || (guestQuote && bankTransferAvailable !== undefined)) && !recovery && !retained && !orderID && <RadioCards aria-label={t("paymentMethod")} layout="list" value={method}
      disabled={busy || !!intent} onValueChange={(value) => setSelectedMethod(value === "bank-transfer" ? "bank-transfer" : "card")}
      options={[{ value: "card", label: t("card"), description: inspection ? t(bankOpen ? "inspectionCardDetail" : "inspectionCardDetailsPending") : undefined },
        { value: "bank-transfer", label: t("bankTransfer"), disabled: !bankOpen,
          disabledReason: t("bankTransferUnavailable"), description: t("bankTransferDetail") }]} />}
    {/* Always settles back to idle: a confirmed payment replaces this button with the order, so it never shows a success state. */}
    {!recovery && !retained && !orderID && <ActionButton className="min-h-[42px] w-full text-base font-medium" contentClassName="w-full justify-between" idleIcon={<ArrowRight aria-hidden="true" size={17} />} label={t(checkingBankIntent ? "checkTransferOrder" : method === "bank-transfer" ? "placeTransferOrder" : inspection ? "continueTestCard" : "payByCard")} pendingLabel={t('preparing')} successLabel={t("payment")} resetAfterMs={0}
      disabled={(unavailable && !busy) || disabled || !cartID || (method === "card" && (!widgetAvailable || providerUnavailable)) || (method === "bank-transfer" && !bankOpen && !checkingBankIntent) || (nativeQuote !== undefined && nativeQuote.cartID !== String(cartID)) || discovery.state !== "ready" || discovery.attempts.length > 0}
      onAction={async () => { await run("start"); throw settled; }} onActionError={() => {}} />}
    {retained && !orderID && <div className="grid gap-3">
      {retainedTerms ? <RefundTerms terms={retainedTerms} />
        : discovery.state === "ready" && <p className="text-sm leading-6 text-foreground text-pretty">{refundCopy('unconfirmed')}</p>}
      {legacyAttempt ? <Link href="/help" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">{t('thisPaymentNeedsReviewContactSupportBeforeTryingAgain')}</Link>
      : <ActionButton variant="secondary" disabled={unavailable || providerUnavailable} status={busy ? "pending" : "idle"}
        label={t('checkPayment')} pendingLabel={t('checking')} onClick={() => void run("check")} />}

      <Button variant="bare" type="button" disabled={unavailable || providerUnavailable || !widgetAvailable || reviewHold || paidPending || !retainedTerms} onClick={() => void run("resume")} className="group/focus inline-flex min-h-11 items-center text-xs uppercase tracking-[0.04em] underline decoration-dotted underline-offset-4 hover:decoration-solid disabled:opacity-40"><FocusShape className="outline-offset-4">{t('resumeSamePayment')}</FocusShape></Button>
      {/* Cancelling retires the attempt for good, so it asks first and offers no undo. Its own row, so the question has room. */}
      {retirableTransactionID === intent?.transactionID && <ConfirmMorph key={reviewHold || paidPending ? "held" : "retirable"} className="justify-self-start" label={t('cancelThisAttempt')} prompt={t('cancelThisAttemptQuestion')} confirmLabel={t('cancelAttempt')}
        cancelLabel={t('keepAttempt')} pendingLabel={t('cancellingAttempt')} doneLabel={t('attemptCancelled')} errorLabel={t('couldNotCancelAttempt')} retryLabel={t('tryAgain')}
        disabled={unavailable || providerUnavailable || reviewHold || paidPending} onConfirm={async () => { if (!(await run("retire"))) throw new Error("Attempt not cancelled"); }} />}
    </div>}

    {discovery.state === "error" && <Button variant="bare" type="button" onClick={() => setDiscoveryRetry((value) => value + 1)} className="min-h-12 rounded-full border border-border bg-background px-5 py-3 text-sm outline-offset-4 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-foreground">{t('retryPaymentLookup')}</Button>}
    {orderID && <div className="space-y-3 border-t border-border pt-4"><div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p className="min-w-0 text-sm leading-relaxed text-muted-foreground">
        {t('orderReference')}<span className="wrap-anywhere tabular-nums">{orderID}</span>
      </p>
      <CopyButton value={orderID} label={t('copyOrderReference')} className="min-h-12!" />
    </div><div className="flex flex-wrap items-center gap-x-6 gap-y-2"><Link href={"/shop/orders/" + orderID + "/receipt"} prefetch={false} className="inline-flex h-[42px] items-center justify-center rounded-md bg-foreground px-5 text-base font-medium text-background outline-offset-4 transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-foreground">{t('viewOrder')}</Link><SiteHostLink site="main" href={"/me/orders/" + orderID + "/admissions"} className="group/focus inline-flex min-h-12 items-center text-sm underline decoration-current/40 underline-offset-4 hover:decoration-current"><FocusShape className="outline-offset-4 group-focus-visible/focus:outline-foreground">{t('manageGuestAdmissions')}</FocusShape></SiteHostLink></div></div>}
  </section>;
}
