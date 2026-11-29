import type { ReactNode } from "react";
import { Body, Container, Head, Html, Img, Link, Preview, Section, Tailwind, pixelBasedPreset } from "react-email";
import type { Locale } from "@/i18n/locales";

/**
 * The paper card every Sophomores email sits on, after the Hideaway invoice: a calm ground, a
 * light paper sheet with a fine rule, the wordmark, and the five-crest strip as the divider.
 * Email clients drop web fonts and SVG, so the mark and crests are PNGs with the paper colour
 * baked in (see scripts/mail-assets.ts) and the type uses system stacks in the site's roles:
 * serif for headings, Helvetica for text.
 */
export type MailAssets = { origin: string; assets: string };

export function MailDocument({ locale, preview, assets, wordmark, children }: {
  locale: Locale; preview: string; assets: MailAssets; wordmark: string; children: ReactNode;
}) {
  return (
    <Html lang={locale} dir="ltr">
      <Tailwind config={{
        presets: [pixelBasedPreset],
        theme: { extend: {
          colors: { ground: "#E9E6DF", paper: "#FBFAF6", ink: "#171614", quiet: "#68645D", rule: "#D9D4C9" },
          fontFamily: {
            serif: ["'Instrument Serif'", "'Iowan Old Style'", "'Baskerville'", "Georgia", "'Nanum Myeongjo'",
              "'AppleMyungjo'", "'Batang'", "serif"],
            sans: ["'Helvetica Neue'", "Helvetica", "Arial", "'Apple SD Gothic Neo'", "'Malgun Gothic'", "sans-serif"],
          },
        } },
      }}>
        <Head>
          {/* Light paper only: Apple Mail keeps it as designed; Gmail's forced inversion still
              reads because the mark and crests carry their own paper. */}
          <meta name="color-scheme" content="light only" />
          <meta name="supported-color-schemes" content="light only" />
          <meta name="format-detection" content="telephone=no, date=no, address=no, email=no" />
        </Head>
        <Preview>{preview}</Preview>
        <Body lang={locale} className="m-0 bg-ground px-0 py-10 font-sans text-ink">
          <Container className="mx-auto w-full max-w-[560px] border border-solid border-rule bg-paper">
            <Section className="px-10 pt-12 pb-2 text-center">
              <Img src={`${assets.assets}/wordmark@2x.png`} width="166" height="18" alt={wordmark}
                className="mx-auto block" />
            </Section>
            <CrestDivider assets={assets} />
            <Section className="px-10 pt-2 pb-4">{children}</Section>
            <CrestDivider assets={assets} />
            <Section className="px-10 pb-12 text-center">
              <Link href={assets.origin} className="font-sans text-[12px] tracking-[0.16em] text-quiet uppercase no-underline">
                {new URL(assets.origin).host}
              </Link>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}

export function CrestDivider({ assets }: { assets: MailAssets }) {
  return (
    <Section className="px-10 py-8 text-center">
      <Img src={`${assets.assets}/crests@2x.png`} width="189" height="21" alt="" className="mx-auto block" />
    </Section>
  );
}
