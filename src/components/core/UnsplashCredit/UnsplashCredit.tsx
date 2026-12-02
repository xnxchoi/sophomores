import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { UnsplashCredit as Credit } from "@/lib/content/unsplash.server";
import { cn } from "@/lib/utils";

/**
 * The credit Unsplash's API guidelines require wherever a feed photo shows (lib/content/unsplash.server.ts): the
 * photographer and Unsplash, each linked, with the referral parameters already on the links.
 */
export function UnsplashCredit({ credit, className }: { credit: Credit; className?: string }) {
  const t = useTranslations("Customer.unsplash");
  return <p className={cn("text-[11px] leading-[1.5] text-foreground/60", className)}>
    {t.rich("credit", {
      name: credit.name,
      profile: (chunks) => <CreditLink href={credit.profileURL}>{chunks}</CreditLink>,
      unsplash: (chunks) => <CreditLink href={credit.unsplashURL}>{chunks}</CreditLink>,
    })}
  </p>;
}

function CreditLink({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer"
    className="underline decoration-current/40 underline-offset-2 transition-colors hover:text-foreground">{children}</a>;
}
