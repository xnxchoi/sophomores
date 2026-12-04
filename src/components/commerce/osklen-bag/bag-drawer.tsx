"use client";

import { useEffect, useSyncExternalStore, type MouseEvent } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { useTranslations } from "next-intl";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { CartContents, type CartProps } from "@/app/(site)/shop/cart/cart-view";
import { ShopCartLines } from "@/app/(site)/shop/cart/shop-cart-lines";
import { usePrivatePortalContainer } from "@/components/auth/private-page-guard";
import { bagOpen, bagServerOpen, setBagMounted, setBagOpen, subscribeBag } from "./_shared/bag-store";

/** A plain click on a link in the bag (a product's title, "buy on its page") closes the drawer, so a link to the page the
 * drawer covers, including the current product, is not left behind the scrim. Modified clicks keep the drawer. */
function closeOnPlainLink(event: MouseEvent<HTMLElement>) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if ((event.target as Element).closest("a[href]")) setBagOpen(false);
}

/**
 * The Osklen bag drawer (teardown 4 Dec, record §4, measured at 1440 and 390): a floating card, not an edge sheet, top 20 px
 * and 8 px from the right, 423 px wide on desktop and the window less 16 px on a phone, its height the window less 40 px,
 * over a dimmed, blurred scrim. Its header row is a plain strip, not a rounded bar inside the card (our no-nested-rounded
 * rule), and its close sits on the left (our interaction rule; theirs is right). The body is the cart's own steps
 * (CartContents) with the cart's lines (ShopCartLines), so the state, removal and checkout are the cart's, unchanged.
 * Mounted only inside PrivateRoute (the shop's Osklen pages), so the portal lands in the guard and hides with it.
 * Sign-in from here goes to /shop/cart, where the account fields render, as the editions shelf's panel does.
 * Motion is ours: full, no reduced-motion branch; durations tuned by eye against the teardown's 300 ms.
 */
export function BagDrawer(props: CartProps) {
  const t = useTranslations("Customer.components_commerce_cart");
  const open = useSyncExternalStore(subscribeBag, bagOpen, bagServerOpen);
  const container = usePrivatePortalContainer();
  useEffect(() => {
    setBagMounted(true);
    return () => setBagMounted(false);
  }, []);
  return <Dialog.Root open={open} onOpenChange={(next) => setBagOpen(next)}>
    <Dialog.Portal container={container ?? undefined}>
      <Dialog.Backdrop data-lenis-prevent=""
        className="fixed inset-0 z-[59] bg-foreground/40 backdrop-blur-xl transition-opacity duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
      <Dialog.Popup
        className="fixed top-[72px] right-2 z-[60] flex max-h-[calc(100dvh-88px)] w-[calc(100vw-16px)] flex-col overflow-hidden rounded-[21px] bg-muted/80 text-foreground outline-none backdrop-blur-xl transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] data-[ending-style]:translate-y-2 data-[ending-style]:opacity-0 data-[starting-style]:translate-y-2 data-[starting-style]:opacity-0 md:top-[76px] md:right-5 md:max-h-[calc(100dvh-96px)] md:w-[423px]">
        <header className="flex h-11 shrink-0 items-center px-2">
          <Dialog.Close className="group/focus inline-flex min-h-11 w-[4.5rem] items-center text-[13px] leading-none">
            <FocusShape className="outline-offset-4">{t("close")}</FocusShape>
          </Dialog.Close>
          <Dialog.Title className="flex-1 text-center text-[13px] font-medium">{props.copy.title}</Dialog.Title>
          <span aria-hidden="true" className="w-[4.5rem]" />
        </header>
        <div data-lenis-prevent="" onClick={closeOnPlainLink} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-6 pb-6">
          <CartContents {...props} frame={({ children }) => children}
            cart={(cart) => <ShopCartLines {...cart} osklen
              onSignIn={cart.onSignIn ? () => window.location.assign("/shop/cart") : undefined} />} />
        </div>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}
