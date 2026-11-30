"use client";
import { Link } from "@/components/core/Link/Link";
import { type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import { motion, stagger, useAnimate, useInView, useScroll, useMotionValueEvent } from "motion/react";
import { chapters } from "@/lib/teaser/content";
import type { ChapterId } from "@/lib/teaser/choreography";
import { useHomeNavigation } from "@/hooks/use-home-navigation";
import { BlurText } from "../blur-text";
import { sectionHeightVh } from "@/lib/teaser/step-motion";
import { useFooterPlayback } from "@/hooks/use-footer-playback";
import { useTeaserContent } from "./content-provider";
import { Button } from "@/components/core/Button";

export { Hero } from "./hero";
export { Orbit } from "./orbit";
export { Conversation } from "./conversation";

/** Reports `id` as the current chapter while the section crosses 40% of the viewport. */
function useChapterActivity(ref: RefObject<HTMLElement | null>, id: ChapterId, onActive: (id: ChapterId) => void) {
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 40%", "end 40%"] });
  useMotionValueEvent(scrollYProgress, "change", (value) => {
    if (value > 0 && value < 1) onActive(id);
  });
}

/** After the texts: the two lines of commentary, each resolving as it comes into view. Still the texts' chapter. */
export function Commentary({ onActive }: { onActive: (id: ChapterId) => void }) {
  const ref = useRef<HTMLElement>(null);
  const content = useTeaserContent();
  useChapterActivity(ref, "texts", onActive);
  return (
    <section ref={ref} className="flex flex-col bg-gris-900 px-3 md:px-6">
      {content.commentary.map((line, index) => (
        <div key={index} className="flex min-h-svh items-center py-16">
          <p className="max-w-300 font-teaser-serif text-teaser-heading md:tall:text-teaser-display">
            <BlurText text={line} />
          </p>
        </div>
      ))}
    </section>
  );
}

/** The closing heading before the light. */
export function Closing({ onActive }: { onActive: (id: ChapterId) => void }) {
  const ref = useRef<HTMLElement>(null);
  const content = useTeaserContent();
  useChapterActivity(ref, "texts", onActive);
  return (
    <section
      ref={ref}
      className="flex min-h-svh items-center bg-gris-900 px-3 py-16 md:p-6"
      aria-labelledby="closing-heading"
    >
      <h2
        id="closing-heading"
        className="max-w-300 font-teaser-serif text-teaser-heading md:tall:text-teaser-display teaser-wide:tall:text-[80px]"
      >
        <BlurText text={content.closingHeadline} />
      </h2>
    </section>
  );
}

/** How long the flame's ignition reads before the event appears in its light, and the button after that. */
const SUMMARY_DELAY = 1.6;
const ACTION_DELAY = 1;

/**
 * Take a light (owner storyline, 30 Nov). Once the section is in view the line types out; when it is done the flame
 * lights (the footer field's ignition, held dark until then); in its light the featured event's name, date and place,
 * the pitch and the ticket opening appear; then the one bright control, the pre-registration. The chapter nav has left
 * by now (Warp removes it on this chapter), so nothing competes with the button. Event facts the record lacks are left
 * out. Once lit it stays lit.
 */
export function Invitation({
  onOpen,
  onActive,
  renderBackdrop
}: {
  onOpen: () => void;
  onActive: (id: ChapterId) => void;
  renderBackdrop?: (active: boolean) => ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const content = useTeaserContent();
  const footerPlayback = useFooterPlayback(ref);
  const navigateHome = useHomeNavigation();
  useChapterActivity(ref, "contacts", onActive);
  const [typeScope, animateType] = useAnimate<HTMLSpanElement>();
  const inView = useInView(typeScope, { amount: 0.6, once: true });
  const [lit, setLit] = useState(false);
  const characters = Array.from(content.lightLine);
  const summary = content.eventSummary;
  const eventLine = summary ? [summary.name, summary.date, summary.place].filter(Boolean).join(" · ") : "";
  const ticketsLine = summary?.ticketsOpen ? `${content.ticketsOpenLabel} ${summary.ticketsOpen}.` : "";

  useEffect(() => {
    if (!inView || lit) return;
    const typing = animateType(
      "[data-light-char]",
      { opacity: [0, 1] },
      { duration: 0.01, delay: stagger(0.09, { startDelay: 0.4 }) }
    );
    void typing.then(() => setLit(true));
    return () => typing.stop();
  }, [inView, lit, animateType]);

  const reveal = (delay: number) => ({
    initial: { opacity: 0, y: 16, filter: "blur(8px)" },
    animate: lit ? { opacity: 1, y: 0, filter: "blur(0px)" } : undefined,
    transition: { duration: 1.2, delay, ease: [0.25, 0.35, 0.35, 1] as const }
  });

  return (
    <motion.section
      ref={ref}
      id="contacts"
      className="relative isolate flex min-h-svh flex-col bg-gris-900/15 px-3 pt-3 pb-16 md:p-6"
      aria-labelledby="invitation-heading"
      style={{ minHeight: `${sectionHeightVh(0)}svh` }}
    >
      <div data-footer-backdrop aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-clip opacity-85 [clip-path:inset(0)]">
        <div data-footer-viewport className="fixed inset-0">
          {/* Mounted early so the field is ready; it stays dark until the line has typed out. */}
          {footerPlayback.visited && renderBackdrop?.(footerPlayback.active && lit)}
          <div className="absolute inset-0 bg-gris-900/15" />
        </div>
      </div>
      <div className="mx-auto my-auto flex w-full max-w-160 flex-col items-center gap-10 py-20 text-center md:gap-12 md:py-25">
        <h2
          id="invitation-heading"
          className="font-teaser-serif text-teaser-heading leading-[1.2] md:text-teaser-display teaser-wide:text-[80px]"
        >
          <span className="sr-only">{content.lightLine}</span>
          <span ref={typeScope} aria-hidden="true" className="whitespace-pre-wrap">
            {characters.map((character, index) => (
              <span key={index} data-light-char="" className="opacity-0">
                {character}
              </span>
            ))}
            <motion.span
              className="ml-1 inline-block h-[0.9em] w-[0.06em] bg-current align-[-0.1em]"
              animate={lit ? { opacity: 0 } : { opacity: [1, 1, 0, 0] }}
              transition={lit ? { duration: 0.4 } : { duration: 1, repeat: Infinity, times: [0, 0.5, 0.5, 1] }}
            />
          </span>
        </h2>
        <motion.div className="flex flex-col items-center gap-6" {...reveal(SUMMARY_DELAY)}>
          {eventLine && (
            <p className="font-sans text-teaser-caption leading-[1.4] text-os uppercase">{eventLine}</p>
          )}
          <p className="font-sans text-teaser-body leading-[1.5] text-blanc/75 [text-wrap:pretty]">{content.eventPitch}</p>
          {ticketsLine && (
            <p className="font-sans text-teaser-caption leading-[1.4] text-os uppercase tabular-nums">{ticketsLine}</p>
          )}
        </motion.div>
        <motion.div className="flex flex-col items-center gap-4" {...reveal(SUMMARY_DELAY + ACTION_DELAY)}>
          <p className="font-sans text-teaser-label leading-[1.5] text-blanc/60">{content.perksLine}</p>
          <Button
            variant="bare"
            disabled={!lit}
            onClick={onOpen}
            className="min-h-12 rounded-full bg-blanc px-10 font-sans text-[18px] leading-none text-gris-900 shadow-[0_0_48px_rgb(255_190_120/0.45),0_0_12px_rgb(255_255_255/0.35)] transition-[box-shadow,transform] duration-300 hover:shadow-[0_0_72px_rgb(255_190_120/0.6),0_0_16px_rgb(255_255_255/0.45)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blanc"
          >
            {content.preRegisterLabel}
          </Button>
        </motion.div>
      </div>
      <footer className="flex flex-wrap justify-between gap-5 font-sans text-teaser-fine text-gris-200 uppercase md:flex-nowrap md:text-teaser-caption">
        <span>{content.footerCopyright}</span>
        <Link
          className="order-3 basis-full md:order-none md:basis-auto"
          href={`#${chapters[0].id}`}
          onClick={navigateHome}
        >
          Back to the beginning ↑
        </Link>
        <span>{content.footerDomain}</span>
      </footer>
    </motion.section>
  );
}
