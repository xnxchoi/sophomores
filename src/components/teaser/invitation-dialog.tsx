"use client";
import { Button } from "@/components/core/Button";
import { useLocale, useTranslations } from "next-intl";

import { useState, type FormEvent, type ReactNode, type RefObject } from "react";
import { BrandMark } from "@/components/core/BrandMark";
import { useTeaserContent } from "./content-provider";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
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
          consent: true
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
      <div className="flex flex-col gap-6 p-7">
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
            <Field label={t("emailLabel")}>
              <input type="email" name="email" autoComplete="email" inputMode="email" required maxLength={254} value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="min-h-12 w-full rounded-md border border-white/40 bg-transparent px-4 text-base text-white outline-none placeholder:text-white/50 focus-visible:border-white" />
            </Field>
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
          <div className="flex flex-col gap-5">
            <h2 id="invitation-dialog-heading" className="font-teaser-serif text-teaser-heading leading-[1.2]">{t("phoneLabel")}</h2>
            {/* Slice 2 wires the SMS code (NCP SENS). Until then the step is visibly unavailable and skippable. */}
            <Field label={t("phoneLabel")} hint={content.preLaunchOtp ? t("phoneHint") : t("phoneUnavailable")}>
              <input type="tel" name="phone" autoComplete="tel" inputMode="tel" disabled={!content.preLaunchOtp} placeholder="010-1234-5678"
                className="min-h-12 w-full rounded-md border border-white/40 bg-transparent px-4 text-base text-white outline-none placeholder:text-white/50 focus-visible:border-white disabled:cursor-not-allowed disabled:opacity-50" />
            </Field>
            <PrimaryButton type="button" onClick={forward}>{t("skipPhone")}</PrimaryButton>
          </div>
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

function PrimaryButton({ children, ...props }: { children: ReactNode; type: "button" | "submit"; disabled?: boolean; onClick?: () => void }) {
  return (
    <Button variant="bare" {...props}
      className="group/focus min-h-12 rounded-full bg-white px-6 font-sans text-teaser-body text-ultramarine uppercase transition-opacity duration-200 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40">
      <FocusShape className="outline-offset-4 group-focus-visible/focus:outline-current">{children}</FocusShape>
    </Button>
  );
}

function TextButton({ children, label, onClick, autoFocus }: { children: ReactNode; label: string; onClick: () => void; autoFocus?: boolean }) {
  return (
    <Button variant="bare" onClick={onClick} autoFocus={autoFocus} aria-label={label}
      className="group/focus inline-flex min-h-11 min-w-11 items-center justify-center bg-transparent p-2 text-white focus-visible:outline-none">
      <FocusShape className="outline-offset-2 group-focus-visible/focus:outline-current">{children}</FocusShape>
    </Button>
  );
}
