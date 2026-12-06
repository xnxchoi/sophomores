"use client";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode, type RefObject } from "react";
import { Button } from "@/components/arc/button/button";
import { ActionButton } from "@/components/core/Button";
import { Checkbox } from "@/components/arc/checkbox/checkbox";
import { Input } from "@/components/arc/input/input";
import { Textarea } from "@/components/arc/textarea/textarea";
import { ChallengeCard, PrimaryLink } from "@/components/Authentication/phone-verification/verification-ui";
import { VerificationCountdown } from "@/components/Authentication/phone-verification/verification-countdown";
import { BrandMark } from "@/components/core/BrandMark";
import { createTrialSession, createVerificationClient } from "@/lib/phone-verification/client";
import type { TrialChallenge, TrialSnapshot } from "@/lib/phone-verification/client-contracts";
import { buildMessageHref, messagingPlatform, normalizeKoreanMobile, type MessagingPlatform } from "@/lib/phone-verification/model";
import { useTeaserContent } from "./content-provider";
import { motion } from "motion/react";
import { invitationDialogMotion } from "@/lib/motion-tokens";

type Step = { kind: "email" } | { kind: "phone" } | { kind: "question"; index: number } | { kind: "messages" } | { kind: "done" };

/**
 * The Teaser's pre-registration at the end of the sequence (owner, 29 Nov: "Lead them sign up email and phone number,
 * and just ask few questions"; 30 Nov: as many sign-ups, answers and message opt-ins as possible): email with the
 * required privacy consent, phone (skippable), the admin-editable questions one per screen with their own count, then
 * the message opt-in on its own screen, unticked (promotional messages need a separate consent, 정보통신망법 §50), then
 * done, which says what we will send and when. Closing keeps everything typed so far in memory (never browser
 * storage); reopening resumes the same step. Close and Back sit on the left.
 */
export function InvitationDialog({
  dialogRef,
  onClose
}: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  onClose: () => void;
}) {
  const t = useTranslations("PreLaunch");
  const locale = useLocale() === "en" ? "en" : "ko";
  const content = useTeaserContent();
  const questions = content.preLaunchQuestions;
  const [step, setStep] = useState<Step>({ kind: "email" });
  // Which way the last step change went (1 forward, -1 Back), so the arriving step comes from that side.
  const [direction, setDirection] = useState<1 | -1>(1);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [messageConsent, setMessageConsent] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const phone = useMailHerePhone();
  const advancedFor = useRef<string | null>(null);
  // Texts go only to a verified number; without one, email only.
  const channel = phone.proof ? "both" : "email";
  const opensOn = content.eventSummary?.ticketsOpen ?? "";

  const order: Step[] = [{ kind: "email" }, { kind: "phone" }, ...questions.map((_, index) => ({ kind: "question" as const, index })),
    { kind: "messages" }];
  const position = order.findIndex((entry) =>
    entry.kind === step.kind && (entry.kind !== "question" || (step.kind === "question" && entry.index === step.index)));
  // Leaving (owner, 6 Dec): easy until the phone check's message is issued; from then until done, Escape and backdrop
  // clicks stay put and × asks once, in this dialog ("Leave now?"), before it closes.
  const [leaving, setLeaving] = useState(false);
  const guarded = phone.snapshot.challenge !== null && step.kind !== "done";
  const closeButton = useRef<HTMLButtonElement | null>(null);
  const close = () => dialogRef.current?.close();
  // Back from "Leave now?" to the step, with focus on × again (the focused button leaves with the view).
  const stay = () => { setLeaving(false); requestAnimationFrame(() => closeButton.current?.focus({ preventScroll: true })); };
  // × asks once; on "Leave now?" it goes back, like Escape. Only Leave closes.
  const requestClose = () => (!guarded ? close() : leaving ? stay() : setLeaving(true));
  const go = (next: Step, towards: 1 | -1 = 1) => { setError(null); setLeaving(false); setDirection(towards); setStep(next); };
  const back = position > 0 ? () => go(order[position - 1], -1) : null;
  const forward = () => (position + 1 < order.length ? go(order[position + 1]) : void submit());

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/pre-launch/signup", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          answers: questions.map(({ key }) => ({ key, answer: answers[key] ?? "" })).filter(({ answer }) => answer.trim()),
          locale,
          consent: true,
          messageConsent,
          ...(phone.proof ? { phone: phone.proof.phone, phoneProof: phone.proof.token } : {})
        })
      });
      if (!response.ok) throw new Error("signup");
      go({ kind: "done" });
    } catch {
      setError(t("submitFailed"));
    } finally {
      setBusy(false);
    }
  }

  function onEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError(t("emailInvalid"));
    if (consent) forward();
  }

  // A verified number moves on by itself, once per token: coming Back to the step later shows it verified instead.
  useEffect(() => {
    const token = phone.proof?.token;
    if (!token || advancedFor.current === token || step.kind !== "phone") return;
    advancedFor.current = token;
    forward();
  });

  return (
    // Opens with a short fade and a slight scale from the centre (@starting-style), the backdrop fading with it; the
    // timing is invitationDialogMotion.open, passed in as CSS variables.
    <dialog
      className="m-auto max-h-[calc(100svh-48px)] w-[min(480px,calc(100vw-32px))] overflow-y-auto rounded-teaser-card border border-blanc/15 bg-noir p-0 text-blanc backdrop:cursor-none backdrop:bg-card/80 backdrop:backdrop-blur-md transition-[opacity,scale] duration-(--dialog-open-duration) ease-(--dialog-open-ease) starting:open:scale-(--dialog-open-scale) starting:open:opacity-0 backdrop:transition-opacity backdrop:duration-(--dialog-open-duration) backdrop:ease-(--dialog-open-ease) starting:open:backdrop:opacity-0"
      style={{
        ["--dialog-open-duration" as string]: `${invitationDialogMotion.open.duration}s`,
        ["--dialog-open-ease" as string]: `cubic-bezier(${invitationDialogMotion.open.ease.join(",")})`,
        ["--dialog-open-scale" as string]: `${invitationDialogMotion.openScale}`
      }}
      aria-labelledby="invitation-dialog-heading"
      data-lenis-prevent
      ref={dialogRef}
      onClose={() => { setLeaving(false); onClose(); }}
      // Escape never closes once the check is under way; on "Leave now?" it goes back to the step. Handled on keydown:
      // Chrome makes a second cancel in a row uncancelable without a click between (close watcher), so preventing only
      // the cancel event would let a double Escape close the dialog. onCancel stays as the fallback.
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !guarded) return;
        event.preventDefault();
        if (leaving) stay();
      }}
      onCancel={(event) => {
        if (!guarded) return;
        event.preventDefault();
        if (leaving) stay();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !guarded) close();
      }}
    >
      {/* Monochrome like the rest of the site (owner, 6 Dec: "why was the modal blue?"; was bleu-800): the sign-in
          page's noir ground with a faint rule. Arc's fields and buttons have their semantic tokens mapped to white, the way
          the sign-in sheet maps them to its monochrome (account-phase-views.tsx). data-arc-control keeps the legacy global
          input rule off Arc's inputs. */}
      <div data-arc-control="" className="flex flex-col gap-6 p-7 [--accent-strong:white] [--accent-subtle:transparent] [--accent:white] [--background:var(--noir)] [--border-strong:white] [--border:rgb(255_255_255/0.4)] [--foreground:white] [--leading-body:1.25rem] [--muted-foreground:var(--blanc)] [--muted:rgb(255_255_255/0.08)] [--surface-muted:rgb(255_255_255/0.08)] [--surface:transparent] [--text-muted:var(--blanc)] [--text-secondary:var(--blanc)]">
        <div className="flex items-center gap-1 font-sans text-teaser-caption leading-[1.1] text-blanc uppercase">
          <TextButton ref={closeButton} onClick={requestClose} autoFocus label={t("close")}>×</TextButton>
          {back && step.kind !== "done" && !leaving && <TextButton onClick={back} label={t("back")}>←</TextButton>}
          <span className="ml-auto">
            {t("from")} <BrandMark className="h-[0.72em] align-baseline" />
            <span className="sr-only">{content.brandWordmark}</span>
          </span>
        </div>

        {/* Each step arrives from the side it was asked for: forward from the right, Back from the left. */}
        <motion.div
          key={leaving ? "leave" : step.kind === "question" ? `question-${step.index}` : step.kind}
          className="flex flex-col gap-6"
          initial={{ opacity: 0, x: invitationDialogMotion.stepX * direction }}
          animate={{ opacity: 1, x: 0 }}
          transition={invitationDialogMotion.step}
        >
        {leaving ? (
          <div className="flex flex-col gap-5">
            <h2 id="invitation-dialog-heading" className="font-teaser-serif text-teaser-heading leading-[1.2]">{t("leaveTitle")}</h2>
            <p className="font-sans text-teaser-body leading-[1.3]">{t("leaveDetails")}</p>
            {/* Leave on the left, the way forward on the right. */}
            <div className="grid grid-cols-2 gap-3">
              <ActionButton className="w-full" variant="secondary" status="idle" label={t("leave")} type="button" onClick={close} />
              <ActionButton className="w-full" status="idle" label={t("keepGoing")} type="button" autoFocus onClick={stay} />
            </div>
          </div>
        ) : <>
        {step.kind === "question" && (
          <p className="font-sans text-teaser-label text-blanc tabular-nums" aria-live="polite">
            {t("questionStep", { current: step.index + 1, total: questions.length })}
          </p>
        )}

        {step.kind === "email" && (
          <form className="flex flex-col gap-5" onSubmit={onEmail} noValidate>
            <h2 id="invitation-dialog-heading" className="font-teaser-serif text-teaser-heading leading-[1.2]">{content.modalHeading}</h2>
            <Input label={t("emailLabel")} type="email" name="email" autoComplete="email" inputMode="email" required maxLength={254}
              value={email} onChange={(event) => setEmail(event.target.value)} />
            <Checkbox label={t("privacyConsent")} checked={consent} onCheckedChange={(next) => setConsent(next === true)} />
            <p className="font-sans text-teaser-label leading-[1.5] text-blanc">
              {t("privacyDetails")}{" "}
              <a href="/privacy" target="_blank" rel="noopener" className="underline underline-offset-4">{t("privacy")}</a>
            </p>
            <Feedback message={error} />
            <PrimaryButton type="submit" disabled={!consent || !email.trim()}>{t("continue")}</PrimaryButton>
          </form>
        )}

        {step.kind === "phone" && (
          <PhoneStep available={content.preLaunchPhone === true} state={phone} onNext={forward} />
        )}

        {step.kind === "question" && questions[step.index] && (
          <QuestionStep
            question={questions[step.index]}
            value={answers[questions[step.index].key] ?? ""}
            onChange={(value) => setAnswers((current) => ({ ...current, [questions[step.index].key]: value }))}
            onNext={forward}
          />
        )}

        {step.kind === "messages" && (
          <form className="flex flex-col gap-5" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
            <h2 id="invitation-dialog-heading" className="font-teaser-serif text-teaser-heading leading-[1.2]">{t("messagesTitle")}</h2>
            <Checkbox label={t("messagesConsent", { channel })} checked={messageConsent}
              onCheckedChange={(next) => setMessageConsent(next === true)} />
            <p className="font-sans text-teaser-label leading-[1.5] text-blanc">{t("messagesDetails")}</p>
            <Feedback message={error} />
            <PrimaryButton type="submit" loading={busy} pendingLabel={t("registering")} disabled={busy}>{t("register")}</PrimaryButton>
          </form>
        )}

        {step.kind === "done" && (
          <div className="flex flex-col gap-5">
            <h2 id="invitation-dialog-heading" className="font-teaser-serif text-teaser-heading leading-[1.2]">{t("doneRegistered")}</h2>
            <p className="font-sans text-teaser-body leading-[1.3]">
              {messageConsent
                ? t("messageConfirmationPending")
                : opensOn ? t("doneQuietDated", { date: opensOn }) : t("doneQuiet")}
            </p>
            <PrimaryButton type="button" onClick={close}>{t("close")}</PrimaryButton>
          </div>
        )}
        </>}
        </motion.div>
      </div>
    </dialog>
  );
}

function QuestionStep({ question, value, onChange, onNext }: {
  question: { key: string; label: string; placeholder: string; required: boolean };
  value: string;
  onChange: (value: string) => void;
  onNext: () => void;
}) {
  const t = useTranslations("PreLaunch");
  return (
    <form className="flex flex-col gap-5" onSubmit={(event) => { event.preventDefault(); onNext(); }}>
      <h2 id="invitation-dialog-heading" className="font-teaser-serif text-teaser-heading leading-[1.2]">{question.label}</h2>
      <Textarea label={question.required ? t("answerLabel") : `${t("answerLabel")} · ${t("optional")}`} name={question.key} rows={4}
        maxLength={1000} required={question.required} placeholder={question.placeholder} value={value}
        onChange={(event) => onChange(event.target.value)} />
      <PrimaryButton type="submit" disabled={question.required && !value.trim()}>{t("continue")}</PrimaryButton>
    </form>
  );
}

function Feedback({ message }: { message: string | null }) {
  return (
    <p role="status" className="min-h-6 border-l-2 border-blanc/70 pl-3 font-sans text-teaser-label leading-6 empty:border-transparent">
      {message ?? ""}
    </p>
  );
}

/** The dialog's primary action as the site's status button: while loading the spinner joins the label in place
 *  (pendingLabel when the wait has its own words, else the same label), and presses are cancelled until it settles. */
function PrimaryButton({ children, loading = false, pendingLabel, ...props }: { children: string; type: "button" | "submit"; disabled?: boolean; loading?: boolean; pendingLabel?: string; onClick?: () => void }) {
  return <ActionButton className="w-full" status={loading ? "pending" : "idle"} label={children} pendingLabel={pendingLabel ?? children} announce={Boolean(pendingLabel)} {...props} />;
}

function TextButton({ children, label, onClick, autoFocus, ref }: { children: ReactNode; label: string; onClick: () => void; autoFocus?: boolean; ref?: RefObject<HTMLButtonElement | null> }) {
  return <Button ref={ref} variant="ghost" size="md" onClick={onClick} autoFocus={autoFocus} aria-label={label} className="min-h-11 min-w-11">{children}</Button>;
}

type PhoneState = ReturnType<typeof useMailHerePhone>;

const emptySnapshot: TrialSnapshot = { challenge: null, status: null, busy: false, error: null };

/**
 * The phone step's mail-here session (src/lib/phone-verification/client.ts: the visitor texts a one-time message to our
 * address, the receiver checks the carrier). It lives with the dialog, so closing, going Back or moving on never
 * cancels a pending check. Once the check passes, the consumer route trades it straight away (the challenge lives
 * 5 minutes) for the sign-up's single-use token, bound to that number.
 */
function useMailHerePhone() {
  const [input, setInput] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [snapshot, setSnapshot] = useState<TrialSnapshot>(emptySnapshot);
  const [platform, setPlatform] = useState<MessagingPlatform>("manual");
  const [issuedFor, setIssuedFor] = useState<string | null>(null);
  const [proof, setProof] = useState<{ phone: string; token: string } | null>(null);
  const [claimFailed, setClaimFailed] = useState(false);
  const client = useRef<ReturnType<typeof createVerificationClient> | null>(null);
  const session = useRef<ReturnType<typeof createTrialSession> | null>(null);
  const claimed = useRef<string | null>(null);

  useEffect(() => {
    const verification = createVerificationClient();
    const current = createTrialSession(verification, setSnapshot);
    client.current = verification;
    session.current = current;
    return () => {
      current.dispose();
      session.current = null;
    };
  }, []);

  const challengeId = snapshot.challenge?.id ?? null;
  const verified = snapshot.status?.state === "verified";
  useEffect(() => {
    if (!verified || !challengeId || !issuedFor || !client.current || claimed.current === challengeId) return;
    claimed.current = challengeId;
    client.current.preLaunchProof(challengeId, issuedFor, AbortSignal.timeout(10_000)).then(
      ({ proof: token }) => { if (claimed.current === challengeId) setProof({ phone: issuedFor, token }); },
      () => { if (claimed.current === challengeId) setClaimFailed(true); }
    );
  }, [verified, challengeId, issuedFor]);

  const expire = useCallback(() => session.current?.expire(), []);
  return {
    input, invalid, snapshot, platform, proof, claimFailed, expire,
    edit(value: string) {
      setInput(value);
      setInvalid(false);
    },
    start() {
      const phone = normalizeKoreanMobile(input);
      if (!phone) return setInvalid(true);
      setPlatform(messagingPlatform(navigator.userAgent, navigator.maxTouchPoints));
      setIssuedFor(phone);
      setClaimFailed(false);
      void session.current?.start(phone);
    },
    refresh() {
      void session.current?.refresh();
    },
    reset() {
      claimed.current = null;
      setProof(null);
      setClaimFailed(false);
      void session.current?.reset();
    }
  };
}

/**
 * Number, then the message to text, then on by itself once it is verified. When the check can't run here the step
 * is visibly unavailable and the only action is to continue without a phone (owner, 29 Nov: unavailable actions are
 * disabled and marked up front).
 */
function PhoneStep({ available, state, onNext }: { available: boolean; state: PhoneState; onNext: () => void }) {
  const t = useTranslations("PreLaunch");
  const { snapshot, proof } = state;
  const challenge = snapshot.challenge;
  // The issue answering that the service or its receiver is down is the same state: unavailable, never a retry loop.
  const unavailable = !available || (!challenge && (snapshot.error === "create" || snapshot.error === "receiver"));
  const verified = Boolean(proof);
  return (
    <form className="flex flex-col gap-5" noValidate onSubmit={(event) => {
      event.preventDefault();
      if (verified) onNext();
      else if (!unavailable && !challenge) state.start();
    }}>
      <h2 id="invitation-dialog-heading" className="font-teaser-serif text-teaser-heading leading-[1.2]">{t("phoneLabel")}</h2>
      <Input label={t("phoneLabel")} type="tel" name="phone" autoComplete="tel-national" inputMode="tel" placeholder="010-1234-5678"
        maxLength={16} disabled={unavailable || Boolean(challenge) || snapshot.busy} value={state.input}
        onChange={(event) => state.edit(event.target.value)}
        error={state.invalid ? t("phoneInvalid") : undefined}
        description={unavailable ? t("phoneUnavailable") : verified ? t("phoneVerified") : challenge ? undefined : t("messageHint")} />
      {!unavailable && !verified && challenge && <ChallengeProgress state={state} challenge={challenge} />}
      {verified ? (
        <>
          <PrimaryButton type="submit">{t("continue")}</PrimaryButton>
          <Button variant="ghost" size="lg" type="button" className="w-full" onClick={state.reset}>{t("changeNumber")}</Button>
        </>
      ) : unavailable ? (
        <PrimaryButton type="button" onClick={onNext}>{t("skipPhone")}</PrimaryButton>
      ) : (
        <>
          {!challenge && <PrimaryButton type="submit" disabled={!state.input.trim()} loading={snapshot.busy}>{t("continue")}</PrimaryButton>}
          <Button variant="ghost" size="lg" type="button" className="w-full" onClick={onNext}>{t("skipPhone")}</Button>
        </>
      )}
    </form>
  );
}

/** The message to send and its wait, or why this check ended and how to start again. */
function ChallengeProgress({ state, challenge }: { state: PhoneState; challenge: TrialChallenge }) {
  const t = useTranslations("PreLaunch");
  const verification = useTranslations("Verification");
  const { snapshot } = state;
  const phase = snapshot.status?.state ?? "pending";
  if (phase === "pending") {
    const composer = buildMessageHref(challenge.recipient, challenge.body, state.platform);
    const checkFailed = snapshot.error === "status" || snapshot.error === "receiver";
    return (
      <div className="flex flex-col gap-4">
        <p className="font-sans text-teaser-body leading-[1.3]">{t("textOnly", { phone: state.input.trim() })}</p>
        <ChallengeCard recipient={challenge.recipient} body={challenge.body} />
        {composer && <PrimaryLink href={composer} className="mt-0 justify-center">{verification("openMessages")}</PrimaryLink>}
        <div className="flex items-center justify-between gap-3 font-sans text-teaser-label leading-[1.5] text-blanc">
          <span aria-live="polite">{checkFailed ? t("checkFailed") : t("waiting")}</span>
          <VerificationCountdown compact visible expiresAt={Date.parse(challenge.expiresAt)} onExpire={state.expire}
            labelKey="verificationCountdownLabel" />
        </div>
        {checkFailed && (
          <ActionButton variant="secondary" className="w-full" status={snapshot.busy ? "pending" : "idle"}
            label={t("checkAgain")} pendingLabel={t("checking")} onClick={state.refresh} />
        )}
        <Button variant="ghost" size="lg" type="button" className="w-full" onClick={state.reset}>{t("changeNumber")}</Button>
      </div>
    );
  }
  // Verified: the token is being claimed; the step moves on as soon as it arrives.
  if (phase === "verified" && !state.claimFailed) return <PrimaryButton type="button" disabled loading>{t("continue")}</PrimaryButton>;
  const message = phase === "review" ? t("messageUnverified")
    : phase === "expired" || phase === "cancelled" ? t("messageExpired") : t("confirmFailed");
  return (
    <div className="flex flex-col gap-4">
      <Feedback message={message} />
      <PrimaryButton type="button" loading={snapshot.busy} onClick={state.reset}>{t("startAgain")}</PrimaryButton>
    </div>
  );
}
