import type { ReactNode } from "react";
import { Button, Column, Heading, Hr, Row, Section, Text } from "react-email";
import { cn } from "@/lib/utils";

/** Certificate heading: serif, generous, centred like the Hideaway invoice title. */
export function MailHeading({ children }: { children: ReactNode }) {
  return (
    <Heading as="h1" className="m-0 mb-5 text-center [word-break:keep-all] [text-wrap:balance] font-serif text-[32px] leading-[38px] font-normal tracking-[-0.01em] text-ink">
      {children}
    </Heading>
  );
}

export function MailText({ children }: { children: ReactNode }) {
  return <Text className="m-0 mb-4 text-center [word-break:keep-all] [text-wrap:balance] font-sans text-[15px] leading-[24px] text-ink">{children}</Text>;
}

/** Secondary facts: security notes, deadlines, fallbacks. */
export function MailNote({ children }: { children: ReactNode }) {
  return <Text className="m-0 mt-4 text-center [word-break:keep-all] [text-wrap:balance] font-sans text-[13px] leading-[20px] text-quiet">{children}</Text>;
}

export function MailButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Section className="my-7 text-center">
      <Button href={href} className="box-border bg-ink px-8 py-[14px] font-sans text-[14px] leading-[20px] font-medium tracking-[0.04em] text-paper no-underline">
        {children}
      </Button>
    </Section>
  );
}

/** A one-time value set between fine rules, as the invoice sets its totals. */
export function MailCode({ children }: { children: string }) {
  return (
    <Section className="my-7">
      <Hr className="m-0 border-0 border-t border-solid border-rule" />
      <Text className="m-0 py-6 text-center font-sans text-[34px] leading-[40px] font-medium tracking-[0.32em] text-ink">
        {children}
      </Text>
      <Hr className="m-0 border-0 border-t border-solid border-rule" />
    </Section>
  );
}

/** Ledger of label/value rows with quiet small-caps labels and hairline rules. */
export function MailFacts({ children }: { children: ReactNode }) {
  return (
    <Section className="my-7">
      <Hr className="m-0 border-0 border-t border-solid border-rule" />
      {children}
    </Section>
  );
}

export function MailFact({ label, value, strong = false }: { label: string; value: ReactNode; strong?: boolean }) {
  return (
    <>
      <Row>
        <Column className="w-[42%] py-[13px] align-top font-sans text-[11px] leading-[20px] tracking-[0.16em] text-quiet uppercase">
          {label}
        </Column>
        <Column className={cn("py-[13px] text-right align-top text-ink",
          strong ? "font-serif text-[22px] leading-[24px]" : "font-sans text-[14px] leading-[20px]")}>
          {value}
        </Column>
      </Row>
      <Hr className="m-0 border-0 border-t border-solid border-rule" />
    </>
  );
}

/** Multi-line address or similar block under a quiet label. */
export function MailBlock({ label, lines }: { label: string; lines: string[] }) {
  return (
    <Section className="mb-2">
      <Text className="m-0 mb-1 font-sans text-[11px] leading-[20px] tracking-[0.16em] text-quiet uppercase">{label}</Text>
      {lines.map((line, index) => (
        <Text key={index} className="m-0 font-sans text-[14px] leading-[21px] text-ink">{line}</Text>
      ))}
    </Section>
  );
}
