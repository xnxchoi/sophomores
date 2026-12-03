"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/arc/button/button";

export function MessageConfirmation() {
  const t = useTranslations("PreLaunch");
  const token = useRef("");
  const busy = useRef(false);
  const [state, setState] = useState<"loading" | "ready" | "pending" | "success" | "invalid" | "retry">("loading");
  useEffect(() => {
    const fragment = window.location.hash.slice(1);
    if (fragment) {
      window.history.replaceState(window.history.state, "", window.location.pathname);
      token.current = /^[A-Za-z0-9_-]{43}$/.test(fragment) ? fragment : "";
    }
    setState(token.current ? "ready" : "invalid");
    const clear = (event: PageTransitionEvent) => {
      if (event.persisted) { token.current = ""; setState("invalid"); }
    };
    window.addEventListener("pageshow", clear);
    return () => window.removeEventListener("pageshow", clear);
  }, []);

  async function confirm() {
    if (!token.current || busy.current) return;
    busy.current = true;
    setState("pending");
    try {
      const response = await fetch("/api/pre-launch/confirm-messages", {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token.current }),
      });
      if (response.ok || response.status === 400) {
        token.current = "";
        setState(response.ok ? "success" : "invalid");
      } else setState("retry");
    } catch { setState("retry"); }
    finally { busy.current = false; }
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col items-start gap-5 px-6 py-24">
      <h1 className="text-2xl">{t("messageConfirmationTitle")}</h1>
      {(state === "ready" || state === "pending" || state === "retry") && (
        <Button disabled={state === "pending"} loading={state === "pending"} onClick={confirm}>{t("messageConfirmationAction")}</Button>
      )}
      <p role="status">
        {state === "success" ? t("messageConfirmationSuccess") : state === "invalid" ? t("messageConfirmationInvalid") :
          state === "retry" ? t("messageConfirmationRetry") : null}
      </p>
    </main>
  );
}
