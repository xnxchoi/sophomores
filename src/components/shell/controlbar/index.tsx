"use client";
import { Button } from "@/components/core/Button";

import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { Bell, Languages, Moon, Search, Sun, UserRound } from "lucide-react";
import { Suspense, use, useEffect, useRef, type ComponentProps, type MouseEvent, type ReactNode, type RefObject } from "react";
import { Link } from "@/components/core/Link/Link";
import { useAccountSheetTrigger } from "@/components/auth/use-account-sheet";
import { useNotificationInbox } from "@/components/notifications/notification-inbox";
import { siteLayer } from "@/constants/site-layers";
import type { Notification } from "@/lib/content/slots";
import { cn } from "@/lib/utils";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { useIsMobile } from "@/providers/MiddleMan";
import { useRPStore } from "@/providers/RP_Pro";
import { useTheme, useThemeLocked } from "@/providers/Theme";
import type { ControlbarView } from "@/stores/RP_Ui";
import { BodyLayer } from "../body-layer";
import { useLocaleToggle } from "../locale-toggle";
import { ReadingAccountButton, type SiteHeaderActions } from "../header-actions";
import { ControlbarDrawer } from "./drawer";
import { SearchSheet } from "./search-sheet";
import { controlbarCentreRef, controlbarHelpRef, useControlbarCentreFilled } from "./slot";

/** The header's member state, as the header's account entry reads it. */
type Member = ComponentProps<typeof SiteHeaderActions>["member"];
type SearchPost = { slug: string; title: string; dek: string };
type Select = (next: ControlbarView, event: MouseEvent<HTMLButtonElement>) => void;

/**
 * The Hideaway's touch-phone bottom bar (Shells/Controlbar, UX/SideDrawer, UX/SearchSheet), on touch phones
 * only: the same trigger as The Hideaway's header hand-over (HeaderClient.tsx:99-102), `isMobile && isTouch`
 * from the shared MobileProvider (narrower than 640px, and `hover: none`).
 *
 * Zones, left | centre | right (the full matrix is in the v8c2 handoff):
 *   Left:   the theme button (The Hideaway's no-radio fallback; owner: keep it). Absent on a page that holds
 *           its theme (owner rule), and the row then has two columns, with no empty slot.
 *   Centre: a slot a page can fill with its own control (slot.tsx; the home teaser puts its chapter pill
 *           there). Otherwise the Search pill in the reading view, or nothing.
 *   Right:  as each page's own header does it. Reading view: the bell, then Account when signed in, or
 *           Sign in otherwise (The Hideaway's signed-out branch, with its fingerprint pill). Elsewhere:
 *           Account, or Sign in when signed out.
 *
 * Tapping a view's button opens the drawer at that view; tapping the active one returns the drawer to its
 * default view, the site's menu links. The strip is fixed to the foot of the screen and the drawer opens
 * behind it, a non-modal drawer placed before the strip (drawer.tsx).
 *
 * Rendered by SiteHeader, which holds the page's posts, notifications and member state (the frame's
 * HeaderMemberContext, so the reading view has it too). All of it goes to the body: the header pill clips
 * and contains fixed children (BodyLayer). Search and the bell need the reading view's posts and
 * notifications, as in the header: ordinary pages pass none and show neither, rather than sample content.
 */
export function Controlbar({
  posts,
  notifications,
  member
}: {
  posts?: SearchPost[];
  notifications?: Notification[];
  member?: Member;
}) {
  const { isMobile, isTouch } = useIsMobile();
  const owns = isMobile && isTouch;
  const menuOpen = useRPStore((state) => state.navIsOpen);
  const themeLocked = useThemeLocked();
  const pathname = usePathname();
  const setSideDrawerOpen = useRPStore((state) => state.setSideDrawerOpen);
  const setSearchSheetOpen = useRPStore((state) => state.setSearchSheetOpen);
  // The button that opened the drawer or the sheet; focus goes back to it when that closes.
  const drawerTrigger = useRef<HTMLElement | null>(null);
  const searchTrigger = useRef<HTMLButtonElement>(null);
  // The drawer is portalled here, just before the strip.
  const drawerHost = useRef<HTMLDivElement>(null);

  // Opening the site menu closes the drawer and the sheet (Rule A, as for the header panels), and so does
  // leaving touch-phone layout: otherwise the page's sidebar scale (UX/Transition) would apply on a wider
  // screen with no drawer to close.
  useEffect(() => {
    if (owns && !menuOpen) return;
    setSideDrawerOpen(false);
    setSearchSheetOpen(false);
  }, [owns, menuOpen, setSideDrawerOpen, setSearchSheetOpen]);
  // A new page closes them too.
  useEffect(() => {
    setSideDrawerOpen(false);
    setSearchSheetOpen(false);
  }, [pathname, setSideDrawerOpen, setSearchSheetOpen]);

  return (
    <BodyLayer>
      <div ref={drawerHost} />
      {/* Before the strip in the tree too: Base UI's non-modal portal puts its Tab guards where the portal
          sits in the tree, and a guard sends Tab on to the next tabbable after it, the strip's first
          control (FloatingPortal). */}
      {owns ? <ControlbarDrawer notifications={notifications ?? []} member={member} returnFocus={drawerTrigger} container={drawerHost} /> : null}
      <AnimatePresence>
        {owns ? (
          <Strip
            key="controlbar"
            notifications={notifications}
            reading={posts !== undefined || notifications !== undefined}
            search={posts !== undefined}
            member={member}
            drawerTrigger={drawerTrigger}
            searchTrigger={searchTrigger}
          />
        ) : null}
      </AnimatePresence>
      {owns && posts ? <SearchSheet posts={posts} returnFocus={searchTrigger} /> : null}
      {/* Keep the switch above the closed rail without raising it over dialogs. */}
      {posts === undefined && (
        <div
          inert={menuOpen}
          className="fixed right-4 bottom-[calc(var(--frame-bottom)+0.5rem)] hidden items-center rounded-full bg-(--noir) text-foreground [--foreground:var(--n-s-menu-i)] [@media(width<480px)_and_(hover:hover)_and_(pointer:fine)]:flex"
          style={{ zIndex: siteLayer.controlbar }}
        >
          {themeLocked ? null : <ThemeButton className="[&>*]:translate-y-0" />}
          <LocaleButton className="[&>*]:translate-y-0" />
        </div>
      )}
    </BodyLayer>
  );
}

function Strip({
  notifications,
  reading,
  search,
  member,
  drawerTrigger,
  searchTrigger
}: {
  notifications?: Notification[];
  reading: boolean;
  search: boolean;
  member?: Member;
  drawerTrigger: RefObject<HTMLElement | null>;
  searchTrigger: RefObject<HTMLButtonElement | null>;
}) {
  const t = useTranslations("Customer.components_shell_header_actions");
  const menuOpen = useRPStore((state) => state.navIsOpen);
  const view = useRPStore((state) => state.controlbarView);
  const toggleView = useRPStore((state) => state.toggleControlbarView);
  const sidebarOpen = useRPStore((state) => state.sidebarOpen);
  const setSideDrawerOpen = useRPStore((state) => state.setSideDrawerOpen);
  const searchSheetOpen = useRPStore((state) => state.searchSheetOpen);
  const toggleSearchSheetOpen = useRPStore((state) => state.toggleSearchSheetOpen);
  const themeLocked = useThemeLocked();
  const centreFilled = useControlbarCentreFilled();
  // The view showing now: a closed drawer shows none.
  const shown = sidebarOpen ? view : null;

  // Closed: open at the requested view. Open: the active button returns to the default view (and stays
  // open), another button swaps the view.
  const select: Select = (next, event) => {
    drawerTrigger.current = event.currentTarget;
    toggleView(next);
    if (!sidebarOpen) setSideDrawerOpen(true);
  };

  return (
    <m.nav
      aria-label={t("controlbar")}
      // Under the open site menu it takes no focus or taps, like the page behind the menu.
      inert={menuOpen}
      // It fades in and out in place: the band is the frame's foot, and sliding it would carry the tap targets into the
      // safe area (Santa review, r6).
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ type: "spring", bounce: 0.1, duration: 0.35 }}
      // It is the frame's bottom side (owner, 22 Nov: "it should take over the frame ... it should either be fucking
      // black, as the frames are, or it should not be there at all. And it's too fucking fat"): no surface of its own,
      // just the controls' row, drawn in the frame's own black (--noir) as its foot (RP_Pro sizes the foot to
      // this row plus the safe area; Menu keeps its rail below the viewport here), in the frame's ink (--n-s-menu-i).
      // The row is the frame's bottom side, --frame-bottom (36 px on touch phones; owner, 22 Nov: "Bottom frame should be
      // the bottom bar"; "Maybe make it like 4 pixels taller"). Its controls are plain (owner: "no outline ... It should not
      // have the shape. It should not have the background either ... just the icon or just the button text"): bare 16 px
      // icons and words, dimmed when pressed, full ink for the active view. Each keeps a --bar-target (42 px, the owner's
      // exception) target standing on the band's foot, so it reaches up beyond the band (6 px), never into the safe area
      // or below the screen; its visible part is moved down to the band's middle by its own class.
      // Help's list, portalled into the row's Help place, sets its own surface and ink (the faded tokens, help-pill.tsx).
      className="fixed inset-x-0 bottom-0 hidden bg-(--noir) pb-[env(safe-area-inset-bottom)] text-foreground [--foreground:var(--n-s-menu-i)] phone:block"
      style={{ zIndex: siteLayer.controlbar }}
    >
      <div
        className="mx-auto grid h-(--frame-bottom) max-w-[640px] grid-cols-[auto_1fr_auto] grid-rows-[var(--frame-bottom)] items-end gap-1 px-1.5"
      >
        {/* Left: the theme switch (unless the page holds its theme) and Help, which the Help pill renders here in
            the row on touch phones (slot.tsx). */}
        <div className="flex items-center gap-1">
          {themeLocked ? null : <ThemeButton />}
          <LocaleButton />
          <div ref={controlbarHelpRef} className="flex items-center" />
        </div>

        {/* The centre slot: a page's own control lands here (slot.tsx); otherwise the strip's own. */}
        <div ref={controlbarCentreRef} className="grid min-w-0">
          {!centreFilled && search ? (
            <Button variant="bare"
              ref={searchTrigger}
              type="button"
              aria-label={t("search")}
              aria-pressed={searchSheetOpen}
              onClick={() => toggleSearchSheetOpen()}
              // The button is the target (--bar-target); only the icon and the word show.
              className="group group/focus inline-flex h-(--bar-target) items-center justify-self-center rounded-full touch-manipulation [&>*]:translate-y-[calc((var(--bar-target)_-_var(--frame-bottom))/2)]"
            >
              <FocusShape
                className={cn(
                  "inline-flex items-center gap-1.5 px-1 transition-[color,opacity] group-active:opacity-60 group-focus-visible/focus:outline-current",
                  searchSheetOpen ? "text-foreground" : "text-foreground/65"
                )}
              >
                <Search aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
                <span className="font-sans text-[11px] font-normal">{t("search")}</span>
              </FocusShape>
            </Button>
          ) : null}
        </div>

        {member ? (
          <Suspense fallback={<RightZone reading={reading} notifications={notifications} state={null} view={shown} select={select} />}>
            <MemberRightZone member={member} reading={reading} notifications={notifications} view={shown} select={select} />
          </Suspense>
        ) : (
          <RightZone reading={reading} notifications={notifications} state={null} view={shown} select={select} />
        )}
      </div>
    </m.nav>
  );
}

function MemberRightZone({
  member,
  ...props
}: Omit<ComponentProps<typeof RightZone>, "state"> & { member: NonNullable<Member> }) {
  const state = use(member);
  return <RightZone {...props} state={state.state} />;
}

/**
 * The right zone, as each page's own header does it (Review-B, v8). `state` is the header's member state;
 * null while it is unread (the Suspense fallback) or when there is none.
 *
 * Reading view (its header: Sign in or Account, the bell, Search and the mode switch):
 *   signed out: the bell and Sign in (The Hideaway's signed-out branch, its fingerprint pill);
 *   otherwise, including a state still loading or unreadable: the bell and Account, as on desktop.
 * Elsewhere (its header: Cart and Account, or Sign in): Sign in when signed out, otherwise Account.
 */
export function RightZone({
  reading,
  notifications,
  state,
  view,
  select
}: {
  reading: boolean;
  notifications?: Notification[];
  state: "signed-in" | "signed-out" | "unavailable" | null;
  view: ControlbarView | null;
  select: Select;
}) {
  const t = useTranslations("Customer.components_shell_header_actions");
  // Log in opens the in-place sign-in sheet; the href is the no-JS and modifier-click path (owner, 24 Nov).
  const signIn = useAccountSheetTrigger();
  const account = <AccountTrigger active={view === "account"} onClick={(event) => select("account", event)} />;
  if (!reading) {
    if (state !== "signed-out") return account;
    if (signIn.onSignInPage) return null;
    return (
      <Link
        href={signIn.href}
        onClick={signIn.onClick}
        aria-label={t("logIn")}
        className="group/focus inline-flex size-(--bar-target) items-center justify-center relative rounded-full text-foreground/75 [&>*]:translate-y-[calc((var(--bar-target)_-_var(--frame-bottom))/2)] touch-manipulation transition-[color,opacity] active:opacity-60"
      >
        <FocusShape className="flex group-focus-visible/focus:outline-current"><UserRound aria-hidden="true" className="size-4" strokeWidth={1.5} /></FocusShape>
      </Link>
    );
  }
  return (
    <Zone>
      {notifications ? (
        <NotificationsTrigger
          notifications={notifications}
          active={view === "notifications"}
          onClick={(event) => select("notifications", event)}
        />
      ) : null}
      {state === "signed-out" ? <ReadingAccountButton bar /> : account}
    </Zone>
  );
}

function Zone({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-1">{children}</div>;
}

/** The bar's zone button: a 42px target (--bar-target) around a bare 16px icon. Pressed, it dims; the active view takes full ink. */
function ZoneButton({ active, className, ...props }: ComponentProps<"button"> & { active?: boolean }) {
  return (
    <Button variant="bare"
      type="button"
      {...props}
      className={cn(
        "group/focus inline-flex size-(--bar-target) items-center justify-center relative rounded-full text-foreground/75 [&>*]:translate-y-[calc((var(--bar-target)_-_var(--frame-bottom))/2)] touch-manipulation transition-[color,opacity] active:opacity-60",
        active && "text-foreground",
        className
      )}
    />
  );
}

/** Light and dark. Not rendered while the page holds its own theme (owner rule; the Strip drops its column). */
function ThemeButton({ className }: { className?: string }) {
  const t = useTranslations("Customer.themeControl");
  const theme = useTheme((store) => store.theme);
  const toggleTheme = useTheme((store) => store.toggleTheme);
  return (
    <ZoneButton className={className} aria-label={theme === "light" ? t("lightModeActive") : t("darkModeActive")} onClick={() => toggleTheme()}>
      {theme === "light" ? (
        <FocusShape className="flex group-focus-visible/focus:outline-current"><Sun aria-hidden="true" className="size-4" strokeWidth={1.5} /></FocusShape>
      ) : (
        <FocusShape className="flex group-focus-visible/focus:outline-current"><Moon aria-hidden="true" className="size-4" strokeWidth={1.5} /></FocusShape>
      )}
    </ZoneButton>
  );
}

/**
 * The language (owner, 4 Dec: "language should be much better accessible"): the language it switches to, by its own
 * name, beside a glyph, in the bar's icon-and-word style. Shown on held-theme pages too.
 */
function LocaleButton({ className }: { className?: string }) {
  const { target, name, label, pending, toggle } = useLocaleToggle();
  return (
    <Button variant="bare"
      type="button"
      lang={target}
      aria-label={label}
      aria-busy={pending}
      aria-disabled={pending}
      onClick={toggle}
      className={cn(
        "group/focus inline-flex h-(--bar-target) min-w-(--bar-target) items-center justify-center rounded-full px-1 text-foreground/75 touch-manipulation transition-[color,opacity] active:opacity-60 aria-disabled:opacity-60 [&>*]:translate-y-[calc((var(--bar-target)_-_var(--frame-bottom))/2)]",
        className
      )}
    >
      <FocusShape className="inline-flex items-center gap-1 group-focus-visible/focus:outline-current">
        <Languages aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
        <span className="font-sans text-[11px] font-normal">{name}</span>
      </FocusShape>
    </Button>
  );
}

function NotificationsTrigger({
  notifications,
  active,
  onClick
}: {
  notifications: Notification[];
  active: boolean;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const t = useTranslations("Customer.components_shell_header_actions");
  const unread = useNotificationInbox(notifications).unread.length;
  return (
    <ZoneButton aria-label={t("notifications")} aria-pressed={active} active={active} onClick={onClick} className="relative">
      <FocusShape className="flex group-focus-visible/focus:outline-current"><Bell aria-hidden="true" className="size-4" strokeWidth={1.5} /></FocusShape>
      {/* The count stands just right of the 16 px bell, top-aligned with it, so even "99+" clears the icon. */}
      {unread > 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[calc(50%_-_8px)] left-[calc(50%_+_9px)] font-sans text-[10px] leading-none text-foreground tabular-nums"
        >
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </ZoneButton>
  );
}

/** No avatar: the header's member state carries no profile (see the account view). */
function AccountTrigger({ active, onClick }: { active: boolean; onClick: (event: MouseEvent<HTMLButtonElement>) => void }) {
  const t = useTranslations("Customer.components_shell_header_actions");
  return (
    <Button variant="bare"
      type="button"
      aria-label={t("account")}
      aria-pressed={active}
      onClick={onClick}
      className="group group/focus inline-flex size-(--bar-target) items-center justify-center rounded-full touch-manipulation [&>*]:translate-y-[calc((var(--bar-target)_-_var(--frame-bottom))/2)]"
    >
      <FocusShape className="flex group-focus-visible/focus:outline-current">
        <UserRound
          aria-hidden="true"
          className={cn("size-4 transition-[color,opacity] group-active:opacity-60", active ? "text-foreground" : "text-foreground/75")}
          strokeWidth={1.5}
        />
      </FocusShape>
    </Button>
  );
}
