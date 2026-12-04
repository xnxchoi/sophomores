import { writeSharedCookie } from "@/utils/browser/shared-cookie";
import { enteredCookie, entryGateEnabled, entryGateSkippedPrefixes } from "@/lib/content/entry-gate";

export type PortTheme = "light" | "dark";

export const themeStorageKey = "sophomores-theme";

// Pages that hold their own theme while open (owner, 2026-11-16; ADR 0002). A page theme wins over
// the global theme and is never saved; leaving the page releases it. The boot script reads this too,
// so a locked page paints in its own theme from the first frame.
// Home (owner); /the-team is The Hideaway's team page, which holds dark there (RPage theme="dark"); /sign-in stands on
// Carbon Darker (owner, 29 Nov: "background should be much darker"), so its ink must be the dark theme's. The Teaser
// holds dark (owner, 2 Dec: "We will lock the theme to darkmode").
export const pageThemes: Readonly<Record<string, PortTheme>> = {
  "/": "dark",
  "/pre-launch": "dark",
  "/the-team": "dark",
  "/sign-in": "dark"
};

export function pageThemeFor(pathname: string | null): PortTheme | null {
  return (pathname && pageThemes[pathname]) || null;
}

// The global theme: the visitor's pick, or their device setting until they pick.
export function deviceTheme(): PortTheme {
  try {
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  } catch {
    return "dark";
  }
}

// The pick is a cookie shared by the main host and the shop host (writeSharedCookie), so both agree (owner, 4 Dec:
// theme is chosen once, on the entry gate). A pick saved only in this origin's localStorage, from before, still counts
// and moves into the cookie the first time it is read.
export function readPick(): PortTheme | null {
  const cookie = /(?:^|;\s*)sophomores-theme=(light|dark)(?:;|$)/.exec(document.cookie)?.[1];
  if (cookie === "light" || cookie === "dark") return cookie;
  try {
    const saved = localStorage.getItem(themeStorageKey);
    if (saved !== "light" && saved !== "dark") return null;
    writeSharedCookie(themeStorageKey, saved);
    return saved;
  } catch {
    return null;
  }
}

export function savePick(theme: PortTheme | null) {
  writeSharedCookie(themeStorageKey, theme);
  try {
    localStorage.removeItem(themeStorageKey);
  } catch {
    /* storage can be blocked */
  }
}

// Same order as above, before first paint: a page theme, else the saved pick (the shared cookie, then this origin's
// older localStorage pick), else the device setting.
// A pick saved under the old Hideaway keys carries over to the one key once.
export const themeBoot = `(function () {
  var theme = null;
  var shared = /(?:^|;\\s*)${themeStorageKey}=(light|dark)(?:;|$)/.exec(document.cookie);
  if (shared) theme = shared[1];
  if (!theme) try {
    var saved = localStorage.getItem("${themeStorageKey}");
    if (saved !== "light" && saved !== "dark") {
      var keys = ["__RP__THEME__", "__RP_THEME__"];
      for (var i = 0; i < keys.length; i++) {
        var old = localStorage.getItem(keys[i]);
        if (saved !== "light" && saved !== "dark" && (old === "light" || old === "dark")) saved = old;
        localStorage.removeItem(keys[i]);
      }
      if (saved === "light" || saved === "dark") localStorage.setItem("${themeStorageKey}", saved);
    }
    if (saved === "light" || saved === "dark") theme = saved;
  } catch (error) {}
  if (!theme) {
    try {
      theme = window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    } catch (error) {
      theme = "dark";
    }
  }
  var page = ${JSON.stringify(pageThemes)}[location.pathname];
  // While the entry gate is up (first visit, not a skipped page), it previews the visitor's theme over the page, so
  // the page's own hold waits until they enter (lib/content/entry-gate.ts).
  var path = location.pathname;
  var gate = ${JSON.stringify(entryGateEnabled)} && !/(?:^|;\\s*)${enteredCookie}=1(?:;|$)/.test(document.cookie) && !${JSON.stringify(entryGateSkippedPrefixes)}.some(function (prefix) {
    return path === prefix || path.indexOf(prefix + "/") === 0;
  });
  if (!gate && (page === "light" || page === "dark")) theme = page;
  var root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.classList.toggle("dark", theme === "dark");
})();`;

// For a page the boot script can't know by its path (the 404): rendered as an inline script at the top of
// the page, it applies the page's hold before the page paints. Nothing is saved.
export function holdThemeBoot(theme: PortTheme) {
  return `(function () {
  var root = document.documentElement;
  root.setAttribute("data-theme", ${JSON.stringify(theme)});
  root.classList.toggle("dark", ${JSON.stringify(theme === "dark")});
})();`;
}
