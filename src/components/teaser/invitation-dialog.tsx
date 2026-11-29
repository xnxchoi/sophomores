"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, type FormEvent, type ReactNode, type RefObject } from "react";
import { Button } from "@/components/arc/button/button";
import { Input } from "@/components/arc/input/input";
import { OtpInput } from "@/components/arc/otp-input/otp-input";
import { BrandMark } from "@/components/core/BrandMark";
import { useTeaserContent } from "./content-provider";
import { cn } from "@/lib/utils";

type Step = { kind: "email" } | { kind: "phone" } | { kind: "question"; index: number } | { kind: "done" };

/**
 * The Teaser's sign-up at the end of the sequence (owner, 29 Nov: "Lead them sign up email and phone number, and just
 * ask few questions"): email and consent, phone, the admin-editable questions, then done. Closing keeps everything
 * typed so far in memory (never browser storage); reopening resumes the same step. Close and Back sit on the left.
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
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const phone = usePhoneCode(locale);

  const order: Step[] = [{ kind: "email" }, { kind: "phone" }, ...questions.map((_, index) => ({ kind: "question" as const, index }))];
  const position = order.findIndex((entry) =>
    entry.kind === step.kind && (entry.kind !== "question" || (step.kind === "question" && entry.index === step.index)));
  const close = () => dialogRef.current?.close();
  const go = (next: Step) => { setError(null); setStep(next); };
  const back = position > 0 ? () => go(order[position - 1]) : null;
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
          ...(phone.proof ? { phone: phone.number, phoneProof: phone.proof } : {})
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

  return (
    <dialog
      className="m-auto max-h-[calc(100svh-48px)] w-[min(480px,calc(100vw-32px))] overflow-y-auto rounded-teaser-card border-0 bg-ultramarine p-0 text-white backdrop:bg-black/80 backdrop:backdrop-blur-md"
      aria-labelledby="invitation-dialog-heading"
      data-lenis-prevent
      ref={dialogRef}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      {/* Arc's fields and buttons on the Teaser's ultramarine: its semantic tokens mapped to white, the way the sign-in
          sheet maps them to its monochrome (account-phase-views.tsx). data-arc-control keeps the legacy global input rule
          off Arc's inputs. */}
      <div data-arc-control="" className="flex flex-col gap-6 p-7 [--accent-strong:white] [--accent-subtle:transparent] [--accent:white] [--background:var(--color-ultramarine)] [--border-strong:white] [--border:rgb(255_255_255/0.4)] [--foreground:white] [--leading-body:1.25rem] [--surface-muted:rgb(255_255_255/0.08)] [--surface:transparent] [--text-muted:var(--color-titanium)] [--text-secondary:var(--color-titanium)]">
        <div className="flex items-center gap-1 font-sans text-teaser-caption leading-[1.1] text-titanium uppercase">
          <TextButton onClick={close} autoFocus label={t("close")}>×</TextButton>
          {back && step.kind !== "done" && <TextButton onClick={back} label={t("back")}>←</TextButton>}
          <span className="ml-auto">
            {t("from")} <BrandMark className="h-[0.72em] align-baseline" />
            <span className="sr-only">{content.brandWordmark}</span>
          </span>
        </div>

        {step.kind !== "done" && (
          <p className="font-sans text-teaser-label text-titanium tabular-nums" aria-live="polite">
            {t("step", { current: position + 1, total: order.length })}
          </p>
        )}

        {step.kind === "email" && (
          <form className="flex flex-col gap-5" onSubmit={onEmail} noValidate>
            <h2 id="invitation-dialog-heading" className="font-teaser-serif text-teaser-heading leading-[1.2]">{content.modalHeading}</h2>
            <p className="font-sans text-teaser-body leading-[1.3]">{content.modalLead}</p>
            <Input label={t("emailLabel")} type="email" name="email" autoComplete="email" inputMode="email" required maxLength={254}
              value={email} onChange={(event) => setEmail(event.target.value)} />
            <label className="flex min-h-11 items-start gap-3 font-sans text-teaser-label leading-[1.5]">
              <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 size-4 shrink-0 accent-white" />
              <span>{t("consent")}</span>
            </label>
            <p className="font-sans text-teaser-label leading-[1.5] text-titanium">
              {t("consentDetails")}{" "}
              <a href="/privacy" target="_blank" rel="noopener" className="underline underline-offset-4">{t("privacy")}</a>
            </p>
            <Feedback message={error} />
            <PrimaryButton type="submit" disabled={!consent || !email.trim()}>{t("continue")}</PrimaryButton>
          </form>
        )}

        {step.kind === "phone" && (
          <PhoneStep available={content.preLaunchOtp === true} state={phone} onNext={forward} />
        )}

        {step.kind === "question" && questions[step.index] && (
          <QuestionStep
            question={questions[step.index]}
            last={step.index === questions.length - 1}
            value={answers[questions[step.index].key] ?? ""}
            onChange={(value) => setAnswers((current) => ({ ...current, [questions[step.index].key]: value }))}
            onNext={forward}
            busy={busy}
            error={error}
          />
        )}

        {step.kind === "done" && (
          <div className="flex flex-col gap-5">
            <h2 id="invitation-dialog-heading" className="font-teaser-serif text-teaser-heading leading-[1.2]">{t("doneTitle")}</h2>
            <p className="font-sans text-teaser-body leading-[1.3]">{t("doneBody")}</p>
            <PrimaryButton type="button" onClick={close}>{t("close")}</PrimaryButton>
          </div>
        )}
      </div>
    </dialog>
  );
}

function QuestionStep({ question, last, value, onChange, onNext, busy, error }: {
  question: { key: string; label: string; placeholder: string; required: boolean };
  last: boolean;
  value: string;
  onChange: (value: string) => void;
  onNext: () => void;
  busy: boolean;
  error: string | null;
}) {
  const t = useTranslations("PreLaunch");
  return (
    <form className="flex flex-col gap-5" onSubmit={(event) => { event.preventDefault(); onNext(); }}>
      <h2 id="invitation-dialog-heading" className="font-teaser-serif text-teaser-heading leading-[1.2]">{question.label}</h2>
      <Field label={question.required ? question.label : `${question.label} · ${t("optional")}`} hideLabel>
        <textarea name={question.key} rows={4} maxLength={1000} required={question.required} placeholder={question.placeholder}
          value={value} onChange={(event) => onChange(event.target.value)}
          className="w-full resize-none rounded-md border border-white/40 bg-transparent px-4 py-3 text-base text-white outline-none placeholder:text-white/50 focus-visible:border-white" />
      </Field>
      <Feedback message={error} />
      <PrimaryButton type="submit" disabled={busy || (question.required && !value.trim())}>{last ? t("submit") : t("continue")}</PrimaryButton>
    </form>
  );
}

function Field({ label, hint, hideLabel, children }: { label: string; hint?: string; hideLabel?: boolean; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-2 font-sans text-teaser-label">
      <span className={cn("text-titanium uppercase", hideLabel && "sr-only")}>{label}</span>
      {children}
      {hint && <span className="leading-[1.5] text-titanium">{hint}</span>}
    </label>
  );
}

function Feedback({ message }: { message: string | null }) {
  return (
    <p role="status" className="min-h-6 border-l-2 border-white/70 pl-3 font-sans text-teaser-label leading-6 empty:border-transparent">
      {message ?? ""}
    </p>
  );
}

function PrimaryButton({ children, ...props }: { children: ReactNode; type: "button" | "submit"; disabled?: boolean; loading?: boolean; onClick?: () => void }) {
  return <Button variant="primary" size="lg" className="w-full" {...props}>{children}</Button>;
}

function TextButton({ children, label, onClick, autoFocus }: { children: ReactNode; label: string; onClick: () => void; autoFocus?: boolean }) {
  return <Button variant="ghost" size="md" onClick={onClick} autoFocus={autoFocus} aria-label={label} className="min-h-11 min-w-11">{children}</Button>;
}

type PhoneState = ReturnType<typeof usePhoneCode>;

/**
 * The phone step's state, kept with the dialog so closing and reopening resumes it. A verified number holds a
 * single-use proof the sign-up sends with that same number; editing the number drops the proof and the code.
 */
function usePhoneCode(locale: "ko" | "en") {
  const t = useTranslations("PreLaunch");
  const [input, setInput] = useState("");
  const [number, setNumber] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [proof, setProof] = useState<string | null>(null);
  const [waitUntil, setWaitUntil] = useState(0);
  const [now, setNow] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<"send" | "verify" | null>(null);
  const wait = Math.max(0, Math.ceil((waitUntil - now) / 1000));

  useEffect(() => {
    if (waitUntil <= Date.now()) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [waitUntil]);

  async function post(action: "send" | "verify", body: Record<string, string>) {
    const response = await fetch(`/api/pre-launch/otp/${action}`, {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
    });
    return { ok: response.ok, body: (await response.json().catch(() => ({}))) as { status?: string; error?: string; retryAfter?: number; proof?: string } };
  }

  return {
    input, number, sentTo, code, proof, wait, message, pending,
    edit(value: string) {
      setInput(value);
      setNumber(koreanMobile(value));
      if (proof || sentTo) { setProof(null); setSentTo(null); setCode(""); }
      setMessage(null);
    },
    async send() {
      const target = koreanMobile(input);
      if (!target) return setMessage(t("phoneInvalid"));
      if (pending || wait > 0) return;
      setPending("send");
      setMessage(null);
      try {
        const { body } = await post("send", { phone: target, locale });
        if (typeof body.retryAfter === "number") setWaitUntil(Date.now() + body.retryAfter * 1000);
        if (body.status === "sent") { setSentTo(target); setCode(""); }
        else if (body.status === "cooldown") setSentTo((current) => current ?? target);
        else setMessage(body.error === "phone" ? t("phoneInvalid") : body.status === "rate" ? t("tooMany") : t("sendFailed"));
      } catch {
        setMessage(t("sendFailed"));
      } finally {
        setPending(null);
      }
    },
    async verify(value: string) {
      setCode(value);
      if (value.length !== 6 || !sentTo || pending) return;
      setPending("verify");
      setMessage(null);
      try {
        const { body } = await post("verify", { phone: sentTo, code: value });
        if (body.status === "verified" && body.proof) setProof(body.proof);
        else setMessage(body.status === "expired" ? t("codeExpired") : body.status === "wrong" ? t("codeWrong") : t("tooMany"));
      } catch {
        setMessage(t("sendFailed"));
      } finally {
        setPending(null);
      }
    }
  };
}

/** The same rule the server applies (koreanMobileE164): a Korean mobile number, as digits only. */
function koreanMobile(value: string): string | null {
  const digits = value.replace(/[\s().-]/g, "");
  const local = digits.startsWith("+82") ? `0${digits.slice(3)}` : digits.startsWith("82") ? `0${digits.slice(2)}` : digits;
  return /^01[016789]\d{7,8}$/.test(local) ? local : null;
}

/**
 * Number, then the 6-digit code, then on. Without SMS configured the step is visibly unavailable and the only action is
 * to continue without a phone (owner, 29 Nov: unavailable actions are disabled and marked up front).
 */
function PhoneStep({ available, state, onNext }: { available: boolean; state: PhoneState; onNext: () => void }) {
  const t = useTranslations("PreLaunch");
  const verified = Boolean(state.proof);
  return (
    <form className="flex flex-col gap-5" noValidate onSubmit={(event) => {
      event.preventDefault();
      if (verified) onNext();
      else if (available && !state.sentTo) void state.send();
    }}>
      <h2 id="invitation-dialog-heading" className="font-teaser-serif text-teaser-heading leading-[1.2]">{t("phoneLabel")}</h2>
      <Input label={t("phoneLabel")} type="tel" name="phone" autoComplete="tel-national" inputMode="tel" placeholder="010-1234-5678"
        maxLength={16} disabled={!available} value={state.input} onChange={(event) => state.edit(event.target.value)}
        description={!available ? t("phoneUnavailable") : verified ? t("phoneVerified") : state.sentTo ? t("codeSent", { phone: state.input.trim() }) : t("phoneHint")} />
      {available && state.sentTo && !verified && (
        <OtpInput label={t("codeLabel")} value={state.code} onChange={(value) => void state.verify(value)} autoFocus
          disabled={state.pending === "verify"} error={state.message ?? undefined} />
      )}
      {available && !verified && (
        state.sentTo ? (
          <Button variant="secondary" size="lg" type="button" className="w-full" disabled={state.wait > 0}
            loading={state.pending === "send"} onClick={() => void state.send()}>
            {state.wait > 0 ? t("resendIn", { seconds: state.wait }) : t("resend")}
          </Button>
        ) : (
          <PrimaryButton type="submit" disabled={!state.number || state.wait > 0} loading={state.pending === "send"}>
            {state.wait > 0 ? t("resendIn", { seconds: state.wait }) : t("sendCode")}
          </PrimaryButton>
        )
      )}
      {!state.sentTo && <Feedback message={state.message} />}
      {verified
        ? <PrimaryButton type="submit">{t("continue")}</PrimaryButton>
        : <Button variant="ghost" size="lg" type="button" className="w-full" onClick={onNext}>{t("skipPhone")}</Button>}
    </form>
  );
}
