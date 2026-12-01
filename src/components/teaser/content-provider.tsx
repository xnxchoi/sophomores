"use client";

import React, { createContext, useContext, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { RefreshRouteOnSave } from "@payloadcms/live-preview-react";
import { useTranslations } from "next-intl";
import {
  chapters,
  principles as defaultPrinciples,
  story as defaultStory,
  teaser as defaultTeaser
} from "@/lib/teaser/content";
import { PALETTE } from "@/utils/palette";

export type HomePageContent = Record<string, unknown> & {
  brandWordmark?: string;
  openingLine?: string;
  problemCaptionA?: string;
  problemCaptionB?: string;
  orbShrinkLine?: string;
  warpReverseLine?: string;
  preludeTitleLeft?: string;
  preludeTitleRight?: string;
  warpPassageLine1?: string;
  warpPassageLine2?: string;
  /** The featured event's Warp caption; empty hides the line. */
  warpCaption?: string;
  /** The featured event's skip link label; empty uses the catalogue's. */
  skipLabel?: string;
  /** The featured event's chapter menu names, by chapter id; an empty name uses the catalogue's. */
  chapterLabels?: Partial<Record<(typeof chapters)[number]["id"], string>>;
  notice1Sender?: string;
  notice1Time?: string;
  notice1Body?: string;
  notice2Sender?: string;
  notice2Time?: string;
  notice2Body?: string;
  centerHeadline?: string;
  typingNotice?: string;
  /** The orbit's stages. */
  principles?: Array<{ title?: string; body?: string; color?: string }>;
  orbitReturn?: string;
  textMessages?: Array<{ text?: string }>;
  commentaryLine1?: string;
  commentaryLine2?: string;
  closingHeadline?: string;
  lightLine?: string;
  eventPitch?: string;
  ticketsOpenLabel?: string;
  perksLine?: string;
  preRegisterLabel?: string;
  /** The featured event's facts, formatted on the server in this language; '' where the event has none. Null: no event. */
  eventSummary?: { name: string; date: string; place: string; ticketsOpen: string } | null;
  footerCopyright?: string;
  footerDomain?: string;
  modalHeading?: string;
  /** The Teaser sign-up's questions (pre-launch-form global), resolved on the server in this language. */
  preLaunchQuestions?: Array<{ key: string; label: string; placeholder: string; required: boolean }>;
  /** Whether the phone step can verify a number here (mail-here verification; src/lib/pre-launch/phone-proof.server.ts). */
  preLaunchPhone?: boolean;
};

const TeaserContentContext = createContext<HomePageContent | null>(null);

function pick(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim().length > 0
    ? value
    : fallback;
}

function LivePreviewRefreshInner({ serverURL }: { serverURL: string }) {
  const { refresh } = useRouter();
  return (
    <RefreshRouteOnSave
      refresh={refresh}
      serverURL={serverURL}
    />
  );
}

function LivePreviewRefresh({ serverURL }: { serverURL: string }) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  if (!mounted || !serverURL) return null;
  return <LivePreviewRefreshInner serverURL={serverURL} />;
}

/**
 * Payload's server-side live preview (docs: live-preview/server): the page resolves the copy on the server
 * and hands it in, and RefreshRouteOnSave refreshes the route on every save or autosave so the server reads
 * the draft again. The provider renders whatever copy it was last given; it keeps no preview state of its own.
 */
export function TeaserContentProvider({
  initialContent,
  children
}: {
  initialContent?: HomePageContent | null;
  children: React.ReactNode;
}) {
  const content = initialContent ?? null;
  const serverURL = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <TeaserContentContext.Provider value={content}>
      <LivePreviewRefresh serverURL={serverURL} />
      {children}
    </TeaserContentContext.Provider>
  );
}

/**
 * The page's copy: what the server resolved (the CMS copy over the built defaults in this language, see
 * pre-launch/page.tsx), with the English defaults only as a last resort for a field that arrives empty.
 */
export function useTeaserContent() {
  const content = useContext(TeaserContentContext);
  const brandWordmark = pick(content?.brandWordmark, defaultTeaser.name);
  const stages = content?.principles?.length ? content.principles : defaultPrinciples;
  const texts = content?.textMessages?.length ? content.textMessages : defaultStory.texts;

  return {
    brandWordmark,
    openingLine: pick(content?.openingLine, defaultTeaser.openingLine),
    problemCaptionA: pick(content?.problemCaptionA, defaultTeaser.problemCaptionA),
    problemCaptionB: pick(content?.problemCaptionB, defaultTeaser.problemCaptionB),
    orbShrinkLine: pick(content?.orbShrinkLine, defaultTeaser.orbShrinkLine),
    warpReverseLine: pick(content?.warpReverseLine, defaultTeaser.warpReverseLine),
    preludeTitleLeft: pick(
      content?.preludeTitleLeft,
      defaultTeaser.preludeTitleLeft
    ),
    preludeTitleRight: pick(
      content?.preludeTitleRight,
      defaultTeaser.preludeTitleRight
    ),
    warpPassageLine1: pick(
      content?.warpPassageLine1,
      defaultTeaser.warpPassageLine1
    ),
    warpPassageLine2: pick(
      content?.warpPassageLine2,
      defaultTeaser.warpPassageLine2
    ),
    warpCaption: pick(content?.warpCaption, defaultTeaser.warpCaption),
    skipLabel: pick(content?.skipLabel, ""),
    notice1Sender: pick(content?.notice1Sender, brandWordmark),
    notice1Body: pick(content?.notice1Body, defaultTeaser.introduction),
    notice2Sender: pick(content?.notice2Sender, brandWordmark),
    notice2Body: pick(content?.notice2Body, defaultTeaser.notification),
    centerHeadline: pick(content?.centerHeadline, defaultTeaser.headline),
    orbitStages: stages.map((stage, index) => ({
      body: pick(stage.body, defaultPrinciples[index]?.body ?? ""),
      color: pick(stage.color, defaultPrinciples[index]?.color ?? PALETTE.orange600.hex)
    })),
    texts: texts.map((row) => pick(row.text, "")).filter(Boolean),
    commentary: [
      pick(content?.commentaryLine1, defaultStory.commentaryLine1),
      pick(content?.commentaryLine2, defaultStory.commentaryLine2)
    ],
    closingHeadline: pick(content?.closingHeadline, defaultStory.closingHeadline),
    lightLine: pick(content?.lightLine, defaultStory.lightLine),
    eventPitch: pick(content?.eventPitch, defaultStory.eventPitch),
    ticketsOpenLabel: pick(content?.ticketsOpenLabel, defaultStory.ticketsOpenLabel),
    perksLine: pick(content?.perksLine, defaultStory.perksLine),
    preRegisterLabel: pick(content?.preRegisterLabel, defaultStory.preRegisterLabel),
    eventSummary: content?.eventSummary ?? null,
    footerCopyright: pick(content?.footerCopyright, "© sophomores 2026"),
    footerDomain: pick(content?.footerDomain, defaultTeaser.domain),
    modalHeading: pick(content?.modalHeading, "Pre-register"),
    preLaunchQuestions: Array.isArray(content?.preLaunchQuestions) ? content.preLaunchQuestions : [],
    preLaunchPhone: content?.preLaunchPhone === true
  };
}

/** The catalogue key for each chapter's menu name, used when the featured event leaves it empty. */
const chapterKeys = { hero: "home", orbit: "loop", texts: "talk", contacts: "light" } as const;

/** The home chapters with their menu names: the featured event's, else the catalogue's (Navigation). */
export function useTeaserChapters() {
  const t = useTranslations("Navigation");
  const labels = useContext(TeaserContentContext)?.chapterLabels;
  return chapters.map((chapter) => ({ ...chapter, label: pick(labels?.[chapter.id], t(chapterKeys[chapter.id])) }));
}
