"use client";
import { useTranslations } from "next-intl";


import type { Notification } from "@/lib/content/slots";
import { useNotificationInbox } from "@/components/notifications/notification-inbox";
import { DarkmodeButton } from "@/components/UX/DarkMode/Darkmode";
import { AccountPanel, NotificationPanel, SearchPanel } from "./header-panels";
import { BellGlyph } from "./bell-glyph";
import { BodyLayer } from "./body-layer";
import { SiteNoticesBell } from "./site-notices";
import { escapeLayer, readEscape } from "./_shared/escape-layers";
import { useTourStore } from "@/components/UX/Tour";
import { useRPStore } from "@/providers/RP_Pro";
import { useIsMobile } from "@/providers/MiddleMan";
import { cn } from "@/lib/utils";
import { AnimatePresence } from "motion/react";
import { Link } from "@/components/core/Link/Link";
import { useAccountSheetTrigger } from "@/components/auth/use-account-sheet";
import { useHeaderCartViewer, useHideHeaderCartCount, useVerifiedHeaderCart } from "@/components/auth/header-cart-refresh";
import { usePathname } from "next/navigation";
import { ShoppingBagIcon, UserIcon } from "@phosphor-icons/react";
import { Suspense, use, type MouseEvent, type ReactNode } from "react";
import type { HeaderMemberState } from "@/lib/member-auth/header-state.server";
import type { HeaderCartSnapshot } from "@/lib/commerce/header-cart-count.server";
import { readGuestCartCount, subscribeGuestCart, type GuestCartCount } from "@/lib/commerce/browser-cart";
import { openBagFromLink } from "@/components/commerce/osklen-bag/_shared/bag-store";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { siteLayer } from "@/constants/site-layers";
import { Button } from "@/components/core/Button";
import { useMainHref, useShopHref, useShowsCommerce } from "./shop-host";

const ARC_PATHS = [
  "M6.23454 19.3052C6.42429 18.8483 6.59884 18.3835 6.75758 17.9114",
  "M14.4235 21.0018C14.6981 20.2273 14.9417 19.4381 15.1528 18.6357C15.3443 17.9077 15.5091 17.1689 15.646 16.4204",
  "M19.6893 17.2526C20.0652 15.2266 20.2617 13.1377 20.2617 11.0028C20.2617 6.44492 16.5668 2.75 12.0089 2.75C10.7138 2.75 9.48836 3.04832 8.39758 3.57999",
  "M3.26172 15.1545C3.58481 13.8235 3.75605 12.4332 3.75605 11.0028C3.75605 9.20753 4.32931 7.54611 5.30276 6.19165",
  "M12.0093 11.0028C12.0093 13.8505 11.5478 16.5903 10.6955 19.1517C10.4762 19.8107 10.231 20.458 9.9611 21.0922",
  "M7.67682 14C7.8124 13.0204 7.88247 12.0198 7.88247 11.0028C7.88247 8.72388 9.72993 6.87642 12.0089 6.87642C14.2878 6.87642 16.1353 8.72388 16.1353 11.0028C16.1353 11.5049 16.1229 12.004 16.0985 12.5"
] as const;
const STAGGER_ORDER = [5, 4, 0, 1, 3, 2] as const;

/**
 * The fingerprint from the Hideaway's header control, whose arcs scan when the pointer enters its link and settle when
 * it leaves; without hover (touch) it scans once as it appears. The reading header's account pill wears it, and so does
 * Sign in in the site header and the phone bar (owner, 7 Dec: "why is it just sign in the boring version"). In the phone
 * bar it is 16 px, the mode switch's size, so the two sit flush at either end (owner, 7 Dec: "nice and flush in the bottom").
 */
export function FingerprintScan({ className }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const paths = Array.from(svg.querySelectorAll<SVGPathElement>("[data-arc]"));
    const lengths = paths.map((element) => element.getTotalLength());
    paths.forEach((element, index) => {
      element.style.strokeDasharray = `${lengths[index]}`;
      element.style.strokeDashoffset = "0";
    });
    const button = svg.closest("a");
    if (!button) return;
    let running: Animation[] = [];
    // Each arc's drawn offset right now, read before its animations are cancelled, so a new scan or reset carries on
    // from where the strokes are instead of snapping them back (motion audit, 2 Dec, item 23).
    const currentOffsets = () => paths.map((element) => getComputedStyle(element).strokeDashoffset);
    const scan = () => {
      const from = currentOffsets();
      running.forEach((animation) => animation.cancel());
      running = STAGGER_ORDER.flatMap((arcIndex, index) => {
        const element = paths[arcIndex];
        const length = lengths[arcIndex];
        if (!element) return [];
        return [
          element.animate(
            [
              { strokeDashoffset: from[arcIndex], offset: 0 },
              { strokeDashoffset: length, offset: 0.4 },
              { strokeDashoffset: length, offset: 0.6 },
              { strokeDashoffset: 0, offset: 1 }
            ],
            // "both": through its stagger delay each arc holds where it was, not its resting offset.
            { duration: 1600, delay: index * 120, iterations: 1, fill: "both", easing: "ease-in-out" }
          )
        ];
      });
    };
    const reset = () => {
      const from = currentOffsets();
      running.forEach((animation) => animation.cancel());
      // Tracked with the scan, so hovering again mid-reset cancels it from where it is.
      running = paths.map((element, index) =>
        element.animate(
          [{ strokeDashoffset: from[index] }, { strokeDashoffset: 0 }],
          { duration: 250, easing: "ease-out", fill: "forwards" }
        )
      );
    };
    const hoverCapable = window.matchMedia("(hover: hover)").matches;
    if (hoverCapable) {
      button.addEventListener("pointerenter", scan);
      button.addEventListener("pointerleave", reset);
    } else {
      scan();
    }
    return () => {
      running.forEach((animation) => animation.cancel());
      if (hoverCapable) {
        button.removeEventListener("pointerenter", scan);
        button.removeEventListener("pointerleave", reset);
      }
    };
  }, []);
  return (
    <svg ref={svgRef} width={14} height={14} viewBox="0 0 24 24" aria-hidden="true" className={cn("size-3.5 shrink-0", className)}>
      {ARC_PATHS.map((path, index) => (
        <path key={path} data-arc={index} d={path} strokeWidth="1.5" className="fill-none stroke-current" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

/**
 * The reading header's account pill, with the fingerprint scan from the Hideaway's header control. It says what the
 * main header's account link says (AccountEntry): Sign in (/account) when signed out, Account (/me) otherwise. It no
 * longer says "Check In": the owner dropped that label because it clashes with door check-in. `setup`: signed in but
 * registration isn't finished, so Account goes to /account, where Continue registration is (Review-B); /me has no
 * way back to it.
 * `bar`: in the touch-phone bar (signed-out readers only), the target is the bar's (--bar-target, standing on the band's foot) and only the
 * visible part is moved down to the band's middle (Review-A, r4). There it is plain, with no pill, border, background or
 * blur (owner, 22 Nov: "just the icon or just the button text"); the `!` marks win over the legacy unlayered .rp_btn.
 */
export function ReadingAccountButton({ bar = false, signedIn = false, setup = false }: { bar?: boolean; signedIn?: boolean; setup?: boolean }) {
  const t = useTranslations('Customer.components_shell_header_actions');
  const nav = useTranslations("Customer.navigation");
  const label = signedIn ? nav("account") : t("logIn");
  const pathName = usePathname() ?? "";
  const hidden = pathName.includes("check-in") || pathName.includes("sign-in");
  const open = useRPStore((state) => state.navIsOpen);
  // A plain click closes the menu as the page changes, like the menu's own items and the header links, so
  // the page it opens isn't inert behind an open menu.
  const closeMenu = useCloseMenuOnNavigate();
  // Signed out, Log in opens the in-place sign-in sheet (owner, 24 Nov); signed in, the link goes to the account.
  const signIn = useAccountSheetTrigger();
  const mainHref = useMainHref();
  if (hidden) return null;
  return (
    <HitArea className={cn(bar && "group h-(--bar-target) min-w-(--bar-target) touch-manipulation [&>*]:translate-y-[calc((var(--bar-target)_-_var(--frame-bottom))/2)]")}>
    <Link
      id="checker"
      onClick={(event: MouseEvent<HTMLAnchorElement>) => { if (!signedIn) signIn.onClick(event); closeMenu(event); }}
      aria-label={label}
      href={!signedIn ? signIn.href : mainHref(setup ? "/account" : "/me")}
      target="_self"
      className={cn("rp_btn relative flex h-6 m-0 px-4 items-center justify-center border border-transparent rounded-full bg-[var(--button-background)] text-[oklch(from_var(--foreground)_l_c_h_/_0.9)] text-xs font-[350] leading-none tracking-[-0.01em] text-center no-underline overflow-hidden backdrop-blur-[var(--header-button-blur,24px)] outline-none transition-[border-color,scale]! duration-200 active:scale-95 hover:border-[oklch(from_var(--foreground)_l_c_h_/_0.8)] gap-2", open && "border-current", bar && "h-auto! border-0! bg-transparent! px-1! text-foreground/75! backdrop-blur-none! transition-[opacity]! active:scale-100 group-active:opacity-60")}
    >
      <FingerprintScan className={cn(bar && "size-4")} />
      <span className="max-sm:sr-only">{label}</span>
    </Link>
    </HitArea>
  );
}

/**
 * A 44px target around a 24px header pill (F12: targets at least 44 x 44). The pill keeps its legacy look,
 * whose unlayered `overflow: hidden` would clip a pseudo-element target, so the margin lives on this wrapper:
 * a tap there reaches the control, and keyboard focus stays on the control itself. The focus ring hugs the
 * pill, never the 44px target (owner, 23 Nov); the legacy `outline: none` on the pill keeps it off the pill
 * itself, so a pill-sized inner wrapper draws it. In the site header the ::before is that target, raised by
 * --pill-shift so it stays inside the header's clip before the scroll settles (Review-B r1); elsewhere it is the box.
 */
export function HitArea({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn("relative flex h-11 min-w-11 items-center justify-center rounded-full before:absolute before:inset-x-0 before:-top-[var(--pill-shift,0px)] before:-z-1 before:h-11 before:content-['']", className)}
      onClick={(event) => {
        // Plain taps only: a forwarded click would drop Cmd/Ctrl/Shift, so those keep their native meaning
        // on the control itself.
        if (event.target !== event.currentTarget || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.currentTarget.querySelector<HTMLElement>("a, button")?.click();
      }}
    >
      <span className="flex rounded-full has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-current">{children}</span>
    </span>
  );
}

/**
 * Focus back to a panel's button once the panel has started to close. A frame later, so a panel that held
 * the page inert while open (Search) has let go first.
 */
function returnFocus(trigger: RefObject<HTMLElement | null>) {
  requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
}

/** Open header panels, latest last: one Escape closes only the panel on top. */
const escapeOrder: object[] = [];

/**
 * A header panel's Escape and its place among the shell's layers. It follows the state table in
 * `_shared/escape-layers.ts` (header v6 spec):
 * - Rule A: opening the menu closes the panel, so with both open the panel is always the newer one.
 * - Escape pressed in the header, an open panel, the menu, or with focus lost to the body closes the
 *   panel first, and focus returns to its button. A foreground layer (the site guide) takes the key
 *   instead; page content is not the shell's.
 * The listener is capture phase on the document, so the panel decides before the menu's bubble-phase
 * listener, and claims the key (`preventDefault`) so the menu leaves it.
 */
function useEscapeToClose(
  open: boolean,
  close: () => void,
  trigger: RefObject<HTMLElement | null>,
  menuOpen: boolean
) {
  const [menuWas, setMenuWas] = useState(menuOpen);
  if (menuWas !== menuOpen) {
    setMenuWas(menuOpen);
    if (menuOpen && open) close();
  }
  const guideOpen = useTourStore((state) => state.ifActive);
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (escapeLayer(readEscape(event, document, menuOpen, guideOpen)) !== "panel") return;
    event.preventDefault();
    close();
    returnFocus(trigger);
  });
  useEffect(() => {
    if (!open) return;
    const entry = {};
    escapeOrder.push(entry);
    const onKey = (event: KeyboardEvent) => {
      if (escapeOrder.at(-1) === entry) onEscape(event);
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      escapeOrder.splice(escapeOrder.indexOf(entry), 1);
    };
  }, [open]);
}

/** Search pill. Opens the same input row the Hideaway command button opens. */
type SearchPost = { slug: string; title: string; dek: string };

export function SearchButton({ posts = [] }: { posts?: SearchPost[] }) {
  const t = useTranslations('Customer.components_shell_header_actions');
  const open = useRPStore((state) => state.navIsOpen);
  const [dialog, setDialog] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEscapeToClose(dialog, () => setDialog(false), trigger, open);

  return (
    <HitArea>
      <Button variant="bare"
        ref={trigger}
        type="button"
        className={cn("rp_btn relative flex h-6 m-0 px-4 items-center justify-center border border-transparent rounded-full bg-[var(--button-background)] text-[oklch(from_var(--foreground)_l_c_h_/_0.9)] text-xs font-[350] leading-none tracking-[-0.01em] text-center no-underline overflow-hidden backdrop-blur-[var(--header-button-blur,24px)] outline-none transition-[border-color,scale]! duration-200 active:scale-95 hover:border-[oklch(from_var(--foreground)_l_c_h_/_0.8)] gap-x-1", open && "border-current")}
        aria-label={t('openSearch')}
        data-state={open}
        onClick={() => setDialog((current) => !current)}
      >
        <svg viewBox="0 0 24 24" width="10" height="10" aria-hidden="true">
          <path
            fill="currentColor"
            d="M17.908 14.755c3.918 0 6.092 1.654 6.092 4.745 0 2.755-1.745 4.5-4.5 4.5-3.092 0-4.745-2.173-4.745-6.092v-1.806h-5.51v1.806C9.245 21.826 7.592 24 4.5 24 1.745 24 0 22.255 0 19.5c0-3.092 2.173-4.745 6.092-4.745h1.806v-5.51H6.092C2.173 9.245 0 7.592 0 4.5 0 1.745 1.745 0 4.5 0c3.092 0 4.745 2.173 4.745 6.092v1.806h5.51V6.092C14.755 2.174 16.408 0 19.5 0 22.255 0 24 1.745 24 4.5c0 3.092-2.173 4.745-6.092 4.745h-1.806v5.51zM7.898 7.898V6.092c0-3.215-1.132-4.745-3.398-4.745-2.02 0-3.153 1.133-3.153 3.153 0 2.265 1.531 3.398 4.745 3.398zm0 8.204H6.092c-3.214 0-4.745 1.132-4.745 3.398 0 2.021 1.133 3.153 3.153 3.153 2.265 0 3.398-1.531 3.398-4.745zm1.347-1.347h5.51v-5.51h-5.51zm6.857-6.857h1.806c3.214 0 4.745-1.132 4.745-3.398 0-2.02-1.132-3.153-3.153-3.153-2.265 0-3.398 1.531-3.398 4.745zM22.653 19.5c0-2.265-1.531-3.398-4.745-3.398h-1.806v1.806c0 3.215 1.133 4.745 3.398 4.745 2.02 0 3.153-1.132 3.153-3.153"
          />
        </svg>
        <span className="sr-only">{t('search')}</span>
      </Button>
      <BodyLayer>
        <AnimatePresence>
          {dialog ? (
            <SearchPanel
              posts={posts}
              layer={open ? siteLayer.headerOpen : undefined}
              onClose={() => {
                setDialog(false);
                returnFocus(trigger);
              }}
            />
          ) : null}
        </AnimatePresence>
      </BodyLayer>
    </HitArea>
  );
}

/** Bell. Count stays in the button. The list opens from the same control. */
export function NotificationButton({ notifications = [] }: { notifications?: Notification[] }) {
  const t = useTranslations('Customer.components_shell_header_actions');
  const open = useRPStore((state) => state.navIsOpen);
  const inbox = useNotificationInbox(notifications);
  const [expanded, setExpanded] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEscapeToClose(expanded, () => setExpanded(false), trigger, open);
  // The list sits below the bell, on the body (see BodyLayer); measured when it opens.
  const [place, setPlace] = useState<{ top: number; right: number } | null>(null);
  const measure = () => {
    const rect = trigger.current?.getBoundingClientRect();
    if (!rect) return;
    // The list is min(25rem, 80vw) wide; keep it 8px inside the viewport on narrow phones.
    const width = Math.min(400, window.innerWidth * 0.8);
    const right = Math.min(Math.max(8, window.innerWidth - rect.right), window.innerWidth - width - 8);
    const next = { top: rect.bottom + 10, right: Math.max(8, right) };
    setPlace((current) => (current && current.top === next.top && current.right === next.right ? current : next));
  };
  const toggle = () => {
    measure();
    setExpanded((current) => !current);
  };
  // While the list is open it follows the bell every frame: the header eases on scroll and expands or
  // contracts with the menu, and the list stays under it however long that takes. `measure` only sets
  // state when the place actually moves.
  const follow = useEffectEvent(measure);
  useEffect(() => {
    if (!expanded) return;
    let frame = 0;
    const step = () => {
      follow();
      frame = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(frame);
  }, [expanded]);
  return (
    <HitArea>
    <Button
      ref={trigger}
      type="button"
      className={cn("rp_btn bell-button relative flex h-6 m-0 px-2 gap-[3px] items-center justify-center border border-transparent rounded-full bg-[var(--button-background)] text-[oklch(from_var(--foreground)_l_c_h_/_0.9)] text-xs font-[350] leading-none tracking-[-0.01em] text-center no-underline overflow-hidden backdrop-blur-[var(--header-button-blur,24px)] outline-none transition-[border-color,scale]! duration-200 active:scale-95 hover:border-[oklch(from_var(--foreground)_l_c_h_/_0.8)]", open && "border-current")}
      aria-label={t('notifications')}
      aria-expanded={expanded}
      onClick={toggle}
    >
      <span className="text-[12px] tracking-[-0.01em]">{inbox.unread.length}</span>
      <BellGlyph className="bell-icon" />
    </Button>
    {/* A sibling of the bell, not inside it: a click in the list must not toggle the bell. */}
    <BodyLayer>
      <AnimatePresence>
        {expanded && place ? (
          <NotificationPanel
            notifications={notifications}
            place={{ ...place, layer: open ? siteLayer.headerOpen : undefined }}
            onClose={() => setExpanded(false)}
          />
        ) : null}
      </AnimatePresence>
    </BodyLayer>
    </HitArea>
  );
}

export function AccountButton() {
  const t = useTranslations('Customer.components_shell_header_actions');
  const open = useRPStore((state) => state.navIsOpen);
  const [menu, setMenu] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEscapeToClose(menu, () => setMenu(false), trigger, open);
  return (
    <span className="relative">
      <span className="flex rounded-full has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-current"><Button variant="bare" ref={trigger} type="button" className={cn("rp_btn circ-bt relative flex size-6 p-0 items-center justify-center border border-transparent rounded-full bg-[var(--button-background)] text-[oklch(from_var(--foreground)_l_c_h_/_0.9)] text-xs font-[350] leading-none tracking-[-0.01em] text-center no-underline overflow-hidden backdrop-blur-[var(--header-button-blur,24px)] outline-none transition-[border-color,scale]! duration-200 active:scale-95 hover:border-[oklch(from_var(--foreground)_l_c_h_/_0.8)]", open && "border-current")} aria-label={t('account')} aria-expanded={menu} onClick={() => setMenu((current) => !current)}>
        <span className="account-mark size-3 rounded-full border border-current" aria-hidden="true" />
      </Button></span>
      <AnimatePresence>{menu ? <AccountPanel onClose={() => setMenu(false)} /> : null}</AnimatePresence>
    </span>
  );
}

/**
 * Sign in (or Account), bell, Search, theme. The account pill reads the same member state as the main header's
 * AccountEntry, with the same fallback (Account, /me) while it loads. On touch phones the Controlbar holds all of
 * them, as The Hideaway's header hands its actions over (HeaderClient.tsx:99-102).
 */
export function HeaderActions({
  posts = [],
  notifications = [],
  member
}: {
  posts?: SearchPost[];
  notifications?: Notification[];
  member?: Promise<HeaderMemberState>;
}) {
  const { isMobile, isTouch } = useIsMobile();
  if (isMobile && isTouch) return null;
  return (
    <div className="header-actions flex items-center gap-2">
      {member ? (
        <Suspense fallback={<ReadingAccountButton signedIn />}>
          <ReadingAccountEntry member={member} />
        </Suspense>
      ) : (
        <ReadingAccountButton signedIn />
      )}
      <NotificationButton notifications={notifications} />
      <SearchButton posts={posts} />
      <HitArea>
        <DarkmodeButton />
      </HitArea>
    </div>
  );
}

function ReadingAccountEntry({ member }: { member: Promise<HeaderMemberState> }) {
  const state = use(member);
  return <ReadingAccountButton signedIn={state.state !== "signed-out"} setup={state.state === "signed-in" && !state.member} />;
}

/**
 * One header pill as a link to a real destination. The pill is 24px tall like the other header pills, 32px below md
 * as Metalab's phone controls are (owner, 21 Nov), and on touch phones a 40 x 28 pill (owner, 22 Nov: the phone
 * buttons look too fat; shorter, wider; mobile only). Its target is 44px tall, and 44px wide when only the icon
 * shows (F12): the pseudo-element insets 11px from the padding box (6px around the 32px pill; 9px above and below,
 * 3px beside the touch-phone pill), inside the 1px border. Labels show from md up; below,
 * the icon carries the pill and the label stays for assistive technology. No legacy `rp_btn` class: its
 * unlayered padding and overflow would override these utilities and clip the target.
 */
/**
 * A plain click on a header link while the menu is open closes the menu as the page transition starts,
 * as the menu's own items do; a modified click (new tab or window) leaves the menu as it is. The page
 * change still takes the menu-to-page transition (FROM_MENU): the transition setter reads the menu state
 * from before this click, so the choice matches a navigation from the menu's own items.
 */
export function useCloseMenuOnNavigate() {
  const open = useRPStore((state) => state.navIsOpen);
  const setNavIsOpen = useRPStore((state) => state.setNavIsOpen);
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (open) setNavIsOpen(false);
  };
}

// Tap targets (responsive sweep, 7 Dec; Review-B r1): the header clips its overflow, and until the scroll settles the
// pills sit --pill-shift (half the row's top inset, site-header.tsx) below the row's middle. The ::after leans up by the
// same amount, so its 44-46 px stays centred in the row, inside the clip, at the top and once scrolled. Nothing visible
// changes. Same on the cart link below.
function HeaderLink({ href, label, icon, keepIcon = false, className, onClick, target }: { href: string; label: string; icon?: ReactNode; keepIcon?: boolean; className?: string; onClick?: (event: MouseEvent<HTMLElement>) => void; target?: "_self" }) {
  const open = useRPStore((state) => state.navIsOpen);
  const closeMenu = useCloseMenuOnNavigate();
  return (
    <Link
      href={href}
      {...(target ? { target } : {})}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => { onClick?.(event); closeMenu(event); }}
      className={cn("relative flex h-6 max-md:h-8 phone:h-7 m-0 px-3 gap-1.5 items-center justify-center border border-transparent rounded-full bg-[var(--button-background)] text-[oklch(from_var(--foreground)_l_c_h_/_0.9)] text-xs font-[350] leading-none tracking-[-0.01em] text-center no-underline backdrop-blur-[var(--header-button-blur,24px)] transition-[border-color,scale] duration-200 active:scale-95 hover:border-[oklch(from_var(--foreground)_l_c_h_/_0.8)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current after:absolute after:-inset-x-[2px] after:-top-[calc(11px_+_var(--pill-shift,0px))] after:-bottom-[calc(11px_-_var(--pill-shift,0px))] after:content-[''] max-md:after:-top-[calc(7px_+_var(--pill-shift,0px))] max-md:after:-bottom-[calc(7px_-_var(--pill-shift,0px))] phone:after:-inset-y-[9px]", icon && "max-md:w-8 max-md:px-0 phone:w-10 max-md:pointer-coarse:w-10", open && "border-current", className)}
    >
      {/* Below md the icon stands for the label; from md the pills read as text, like Menu and Shop, so the group stays
          narrow enough to clear the logo in the scrubbed 645px header. `keepIcon`: the fingerprint stays beside Sign in. */}
      {icon ? <span className={cn("flex", !keepIcon && "md:hidden")}>{icon}</span> : null}
      <span className={cn(icon && "max-md:sr-only")}>{label}</span>
    </Link>
  );
}

/** The guest cart's count from Auth's side-effect-free reader: "unknown" for unreadable storage, never 0 (Review-B). */
const guestCartCount = (): GuestCartCount => readGuestCartCount();
const unknownGuestCartCount = (): GuestCartCount => "unknown";
const noSubscription = () => () => {};

/**
 * The cart entry shows a non-empty count in a small foreground chip, and the
 * link dims on hover (Cordy, 26 Nov, for the owner's cart redesign). The count comes from Auth's readers (d274ca82): a
 * signed-out visitor's guest cart in this browser, or the signed-in member's open cart lines from the server. Whenever a
 * count isn't known (still loading, unreadable storage, a failed read) the entry reads "Cart"; it never guesses.
 */
function CartLink({ count, label }: { count: number | null | "loading"; label: string }) {
  const t = useTranslations("Customer.components_shell_header_actions");
  const closeMenu = useCloseMenuOnNavigate();
  const open = useRPStore((state) => state.navIsOpen);
  const known = typeof count === "number";
  return (
    <Link
      href="/shop/cart"
      aria-label={count === "loading" ? t("cartLoading") : known ? t("cartCount", { count }) : label}
      onClick={(event) => { openBagFromLink(event); closeMenu(event); }}
      className={cn("relative flex h-6 max-md:h-8 phone:h-7 m-0 px-3 items-center justify-center border border-transparent rounded-full bg-[var(--button-background)] text-[oklch(from_var(--foreground)_l_c_h_/_0.9)] text-xs font-[350] leading-none tracking-[-0.01em] whitespace-nowrap no-underline backdrop-blur-[var(--header-button-blur,24px)] transition-[opacity,scale] duration-200 active:scale-95 hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current after:absolute after:-inset-x-[2px] after:-top-[calc(11px_+_var(--pill-shift,0px))] after:-bottom-[calc(11px_-_var(--pill-shift,0px))] after:content-[''] max-md:after:-top-[calc(7px_+_var(--pill-shift,0px))] max-md:after:-bottom-[calc(7px_-_var(--pill-shift,0px))] phone:after:-inset-y-[9px] max-md:w-8 max-md:px-0 phone:w-10 max-md:pointer-coarse:w-10", open && "border-current")}
    >
      {/* Below md, use the bag icon to keep the control clear of the logo. A positive count sits on its corner. */}
      <span aria-hidden="true" className="relative flex md:hidden">
        <ShoppingBagIcon className="size-3.5 shrink-0" />
        {typeof count === "number" && count > 0 && <span className="absolute -top-1.5 -right-2 min-w-3.5 rounded-full bg-foreground px-[3px] text-center text-[9px] leading-[14px] text-background tabular-nums">{count}</span>}
      </span>
      {/* The count chip bleeds right only: a left bleed covered the word's last letter (Hamlet, 7 Dec). */}
      <span className="whitespace-pre max-md:hidden">
        {label}{known && <>{" "}<span className={cn("-mr-[3px] -my-px rounded-[2px] px-[3px] py-px tabular-nums transition-[background-color,color] duration-500 ease-out", count > 0 && "bg-foreground text-background")}>{count}</span></>}
      </span>
    </Link>
  );
}

/**
 * A signed-out visitor's count. The server render and the first paint can't read this browser's storage, so they say
 * "loading"; once hydrated, unreadable storage leaves "Cart" without a number rather than loading forever.
 */
function GuestCartLink({ label }: { label: string }) {
  const count = useSyncExternalStore(subscribeGuestCart, guestCartCount, unknownGuestCartCount);
  const hydrated = useSyncExternalStore(noSubscription, () => true, () => false);
  return <CartLink count={typeof count === "number" ? count : hydrated ? null : "loading"} label={label} />;
}

/** A layout response cannot supply a count for a different or unverified viewer. */
function VerifiedCartLink({ cart, viewer, label }: { cart: Promise<HeaderCartSnapshot>; viewer: string | null; label: string }) {
  const snapshot = useVerifiedHeaderCart(cart, viewer);
  if (!snapshot) return <CartLink count={null} label={label} />;
  return viewer === null ? <GuestCartLink label={label} /> : <CartLink count={snapshot.count} label={label} />;
}

function CartEntry({ cart }: { cart?: Promise<HeaderCartSnapshot> }) {
  const t = useTranslations("Customer.components_shell_header_actions");
  const hide = useHideHeaderCartCount();
  const viewer = useHeaderCartViewer();
  if (hide || viewer === undefined || !cart) return <CartLink count={null} label={t("cart")} />;
  return (
    <Suspense fallback={<CartLink count="loading" label={t("cart")} />}>
      <VerifiedCartLink viewer={viewer} cart={cart} label={t("cart")} />
    </Suspense>
  );
}

/**
 * The account entry from the request's member state (R-P17b): a signed-out visitor gets Sign in (/account);
 * a signed-in member, or a state that couldn't be read, gets Account (/me, which itself sends a signed-out
 * visitor to sign in). The state is read when the layout renders: a full load refreshes it, an in-place
 * sign-in may leave Sign in showing until then, and the link still lands correctly.
 */
function AccountEntry({ member }: { member: Promise<HeaderMemberState> }) {
  const nav = useTranslations("Customer.navigation");
  const t = useTranslations("Customer.components_shell_header_actions");
  const state = use(member);
  // Log in opens the in-place sign-in sheet; the href is the no-JS and modifier-click path (owner, 24 Nov).
  const signIn = useAccountSheetTrigger();
  const mainHref = useMainHref();
  const icon = <UserIcon aria-hidden="true" className="size-3.5 shrink-0" />;
  if (state.state === "signed-out" && signIn.onSignInPage) return null;
  return state.state === "signed-out"
    // A page asking for sign-in in place (the cart's and checkout's account step, data-sign-in-step) already offers
    // it; the pill would say "Sign in" a third time (owner, 6 Dec).
    // Sign in scans the reading header's fingerprint at every width (owner, 7 Dec); Account keeps the person.
    ? <HeaderLink href={signIn.href} onClick={signIn.onClick} label={t("logIn")} icon={<FingerprintScan />} keepIcon className="[body:has([data-sign-in-step])_&]:hidden" />
    : <HeaderLink href={mainHref("/me")} target="_self" label={nav("account")} icon={icon} />;
}

/**
 * The site header's actions: Shop, Cart and Account, each a real page. The cart count comes from Auth's readers (see
 * CartLink). On touch phones Cart stays (owner: "Keep on top") and Account and the mode switch move to the
 * Controlbar; Shop is already hidden below md, and anywhere in the shop it isn't shown at all (owner: no Shop link
 * to where you already are). The site notices' bell ends the group whenever there are notices (shell/site-notices).
 */
export function SiteHeaderActions({ member, cart }: { member?: Promise<HeaderMemberState>; cart?: Promise<HeaderCartSnapshot> }) {
  const nav = useTranslations("Customer.navigation");
  const { isMobile, isTouch } = useIsMobile();
  const controlbarOwnsAccount = isMobile && isTouch;
  const pathname = usePathname() ?? "";
  const inShop = pathname === "/shop" || pathname.startsWith("/shop/");
  // The shop split (owner, 30 Nov): off the shop's host there is no cart button ("when we're not in the subdomain,
  // we should not be showing the cart button"), and Shop leaves for the shop's host.
  const commerce = useShowsCommerce();
  const shopHref = useShopHref();
  const accountHref = useMainHref()("/me");
  return (
    // One tight group at the right edge, after The Hideaway's #r-side (estate.scss:130, gap 6px): the row's space-between
    // keeps it pinned to the edge, so it never grows in toward the logo. Owner, 28 Nov: "a little too far from each
    // other": a third closer, 4px, equal between every button. Each hit area reaches 2px sideways, half the gap, so
    // neighbours' targets meet without overlapping. Icon pills are 32px with a mouse (two of them clear the logo at
    // 390px) and 40px for touch, 44px with their reach.
    <div className="flex items-center gap-1">
      {inShop ? null : <HeaderLink href={shopHref("/shop")} label={nav("shop")} className="max-md:hidden" />}
      {commerce ? <CartEntry cart={cart} /> : null}
      {controlbarOwnsAccount ? null : member ? (
        <Suspense fallback={<HeaderLink href={accountHref} target="_self" label={nav("account")} icon={<UserIcon aria-hidden="true" className="size-3.5 shrink-0" />} />}>
          <AccountEntry member={member} />
        </Suspense>
      ) : (
        <HeaderLink href={accountHref} target="_self" label={nav("account")} icon={<UserIcon aria-hidden="true" className="size-3.5 shrink-0" />} />
      )}
      {/* The site notices' bell, last in the group (owner, 29 Nov: "In the header, right group"); none without notices. */}
      <SiteNoticesBell />
    </div>
  );
}
