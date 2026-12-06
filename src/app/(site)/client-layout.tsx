"use client";
import { useTranslations } from "next-intl";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { FXFrame } from "@/components/Shells/FXFrame";
import VGradient from "@/components/UX/Gradient";
import { MenuMediaPreview } from "@/components/UX/MediaPreview/MenuMediaPreview";
import { getMenuPagePreviewKey, getPageTypeFromUrl } from "@/utilities/Helpers";
import { HelpPill } from "../../components/UX/help-pill";
import { RP_Menu } from "@/components/UX/Menu";
import { RPage } from "@/components/UX/Transition";
import { isSettingsPath, isShopShelfPath } from "@/components/UX/Transition/useTransitionSetter";
import { TourOrchestrator } from "@/components/UX/Tour";
import { CanvasBoundary } from "@/components/gl/canvas-boundary";
import { SharedCanvas } from "@/components/gl/shared-canvas";
import { InAppBrowserHelp } from "@/components/shell/in-app-browser-help";
import { HeaderMemberContext, hidesHeader, SiteHeader, slidesHeaderAway } from "@/components/shell/site-header";
import { NotificationProvider } from "@/components/notifications/notification-inbox";
import type { HeaderMemberState } from "@/lib/member-auth/header-state.server";
import type { HeaderCartSnapshot } from "@/lib/commerce/header-cart-count.server";
import { menuLinks } from "@/lib/content/menu";
import { ShopHostContext, useMainHref, useShopHref } from "@/components/shell/shop-host";
import { useRPStore } from "@/providers/RP_Pro";
import { useIsMobile } from "@/providers/MiddleMan";

function ViewportHeight() {
  useEffect(() => {
    const apply = () => {
      document.documentElement.style.setProperty(
        "--vh",
        `${window.innerHeight * 0.01}px`
      );
    };
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, []);
  return null;
}

function SiteMenuLinks() {
  const t = useTranslations("Customer.navigation");
  // The menu's Shop link leaves for the shop's host from the main one (owner, 30 Nov).
  const shopHref = useShopHref();
  const mainHref = useMainHref();
  const setNavigationPageItemData = useRPStore(
    (state) => state.setNavigationPageItemData
  );
  const setNavigationPreviewMediaByKey = useRPStore((state) => state.setNavigationPreviewMediaByKey);
  useEffect(() => {
    // Cauterization: Hideaway filled these from the header global.
    setNavigationPageItemData(
      menuLinks.map((link) => ({
        link: { type: "custom", url: link.href === "/shop" ? shopHref(link.href) : link.href === "/help" ? link.href : mainHref(link.href), label: t(link.label) }
      }))
    );
    // The menu preview's keys, one per link, as The Hideaway's InitiateHeader builds them: no media, so the
    // preview is the gradient, and each key picks that link's colour scheme.
    setNavigationPreviewMediaByKey(
      Object.fromEntries(
        menuLinks.map((link) => [
          getMenuPagePreviewKey(getPageTypeFromUrl(link.href), link.href.split("/").pop() ?? ""),
          { desktop: null, mobile: null }
        ])
      )
    );
  }, [setNavigationPageItemData, setNavigationPreviewMediaByKey, shopHref, mainHref, t]);
  return null;
}

function SitePage({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const slug = pathname.split("/").filter(Boolean);
  // One page per pathname, except settings: its layout (rail and pane) stays across tabs and the pane owns
  // the fade (SHELL), as in The Hideaway, where RPage sits inside each settings page under a persistent layout.
  // The shop shelf and its product pages are one page too, so the shop layout's book canvas stays mounted.
  return (
    <RPage key={isSettingsPath(pathname) ? "/me/settings" : isShopShelfPath(pathname) ? "/shop/editions" : pathname} type="pages" slug={slug.length > 0 ? slug : ["home"]} headerVisibility={!hidesHeader(pathname) && !slidesHeaderAway(pathname)}>
      {children}
    </RPage>
  );
}

export function ClientLayout({ children, headerMember, headerCart, contactEmail, commerce = true, shopOrigin = null, mainOrigin = null }: { children: ReactNode; headerMember?: Promise<HeaderMemberState>; headerCart?: Promise<HeaderCartSnapshot>; contactEmail?: Promise<string | null>; commerce?: boolean; shopOrigin?: string | null; mainOrigin?: string | null }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname() || "/";
  // The page's transition sets the header's visibility when it finishes entering (RPage headerVisibility,
  // as The Hideaway does); home hides it, so set the same flag before the first paint too and home never
  // shows the header before hiding it (declared deviation: the masthead flash, Review-B v8a).
  const setHeaderVisibility = useRPStore((state) => state.setHeaderVisibility);
  const setHeaderTransition = useRPStore((state) => state.setHeaderTransition);
  useLayoutEffect(() => {
    // The slide is set before the header hides, so it leaves by sliding rather than fading.
    // Every other page clears it here too, so a way out that skips the header's own reset (back, the menu) can't leave
    // the slide set, which keeps the header hidden everywhere.
    setHeaderTransition(slidesHeaderAway(pathname) ? "slide" : null);
    setHeaderVisibility(!hidesHeader(pathname) && !slidesHeaderAway(pathname));
  }, [pathname, setHeaderTransition, setHeaderVisibility]);
  // Touch phones: the fixed Controlbar (shell/controlbar) covers the screen's foot, so the page ends with
  // room for it, the strip's height: a 1px rule, its 64px row and 12px under it, plus the safe area.
  const { isMobile, isTouch } = useIsMobile();
  const controlbar = isMobile && isTouch;
  // The open menu holds the page back the way The Hideaway's does: its full-screen layer takes the pointer
  // and closes on a tap on the page, and the scroll stops (components/UX/Menu). No inert here.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  return (
    <ShopHostContext value={{ commerce, shopOrigin, mainOrigin }}>
    <HeaderMemberContext value={headerMember}>
      {/* The shared inbox, above the header, the Controlbar and the page (The Hideaway: providers/index.tsx:50). */}
      <NotificationProvider userId="" notifications={[]}>
      <ViewportHeight />
      <div ref={frameRef} className="has-site-cursor">
        {/* The one header, on every page, first in the document (The Hideaway: app/(frontend)/layout.tsx:96). */}
        <SiteHeader member={headerMember} cart={headerCart} />
        {/* The open menu's preview: The Hideaway's gradient in the menu window (app/(frontend)/layout.tsx:102). */}
        <MenuMediaPreview>
          <VGradient />
        </MenuMediaPreview>
        <SitePage>{children}</SitePage>
        {/* The bottom bar's depth: it is the frame's foot, its 44 px row plus the safe area (controlbar/index.tsx,
            RP_Pro), so the page's end clears it. */}
        {controlbar && <div aria-hidden="true" className="h-[calc(max(var(--bar-target),var(--frame-bottom))+env(safe-area-inset-bottom))]" />}
        {/* Without the bar, the frame's 30 px bottom rail closes the viewport at every width (Menu/index.tsx). From md the
            footer's own 32 px bottom padding clears it; below md (24 px) the page ends 30 px later so nothing sits under it. */}
        {!controlbar && <div aria-hidden="true" className="h-7.5 md:hidden" />}
        <SiteMenuLinks />
        <RP_Menu />
        <FXFrame />
        {/* 
        because this looks retarded, will be gone till fixed
        {contactEmail && <HelpPill contactEmail={contactEmail} />} */}
        <InAppBrowserHelp />
        {mounted && <TourOrchestrator />}
        <CanvasBoundary>
          <SharedCanvas eventSource={frameRef} />
        </CanvasBoundary>
      </div>
      </NotificationProvider>
    </HeaderMemberContext>
    </ShopHostContext>
  );
}
