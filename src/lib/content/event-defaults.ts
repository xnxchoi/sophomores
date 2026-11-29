import english from "../../../messages/en.json";
import korean from "../../../messages/ko.json";
import { buildDefaultLocaleData } from "@/lib/teaser/home-page-defaults";

/**
 * The event captions' defaults (owner, 29 Nov: the texts the pages already had become the default and fallback of the
 * matching event fields). Each comes from where the page took it before: the home copy's built-in teaser
 * (lib/teaser/home-page-defaults), the chapter names (Navigation) and the skip link (System). A caption with no text
 * before (warp caption, shop kicker and blurb, ticket note) has no default and shows nothing when empty.
 * Shared by the events collection (admin defaults) and the reader (fallback for an empty field).
 */
export type EventCaptionDefaults = {
  warp: Record<string, string>;
  chapterLabels: Record<string, string>;
  shop: Record<string, string>;
  ticket: Record<string, string>;
};

/** A Korean catalogue value left empty falls back to English, as the site's next-intl catalogue does. */
const ko = (value: string, fallback: string) => (value.trim() ? value : fallback);

function build(locale: "en" | "ko"): EventCaptionDefaults {
  const home = buildDefaultLocaleData(locale);
  const nav = locale === "ko" ? korean.Navigation : english.Navigation;
  const pick = (key: keyof typeof english.Navigation) => (locale === "ko" ? ko(nav[key], english.Navigation[key]) : english.Navigation[key]);
  return {
    warp: {
      preludeLeft: home.preludeTitleLeft,
      preludeRight: home.preludeTitleRight,
      passage1: home.warpPassageLine1,
      passage2: home.warpPassageLine2,
      notice1Sender: home.notice1Sender,
      notice1Body: home.notice1Body,
      notice2Sender: home.notice2Sender,
      notice2Time: home.notice2Time,
      notice2Body: home.notice2Body,
      centerHeadline: home.centerHeadline,
      skipLabel: locale === "ko" ? ko(korean.System.skipToStory, english.System.skipToStory) : english.System.skipToStory
    },
    chapterLabels: {
      hero: pick("home"),
      origin: pick("origin"),
      strategy: pick("firstNight"),
      people: pick("people"),
      contacts: pick("invitation")
    },
    shop: {},
    // A name, so it is not translated (AGENTS.md: names and functional labels stay as they are).
    ticket: { name: "Member Ticket" }
  };
}

export const eventCaptionDefaults: Record<"en" | "ko", EventCaptionDefaults> = { en: build("en"), ko: build("ko") };
