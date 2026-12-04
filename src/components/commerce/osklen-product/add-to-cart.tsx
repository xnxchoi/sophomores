"use client";
import { useRef } from "react";
import { useInView } from "motion/react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/core/Button";
import { Link } from "@/components/core/Link/Link";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { cn } from "@/lib/utils";
import { useCartLine } from "../use-cart-line";
import { openBagFromLink } from "../osklen-bag/_shared/bag-store";

type Unavailable = "editionSoldOut" | "editionAvailabilityUnknown" | null;

/**
 * Osklen's add-to-bag ("Adicionar à Sacola", 374×42, radius 6, near-black, white 16/500; disabled light grey): ours adds
 * the edition to the cart through the shelf's own cart line (use-cart-line.tsx). In the cart, it becomes the way to the
 * cart. Sold out, or stock that can't be confirmed, is disabled and says why up front (owner, 29 Nov).
 * On a phone, Osklen's bottom bar carries the same control once the box's own has scrolled away.
 */
export function AddToCart({ productID, title, price, unavailable }: { productID: string; title: string; price: string; unavailable: Unavailable }) {
  const own = useRef<HTMLDivElement>(null);
  const shown = useInView(own, { initial: true });
  // One line state for both controls, so the bar's copy is disabled while the box's add is in flight, and the reverse.
  const line = useCartLine(productID, Boolean(unavailable));
  return <>
    <div ref={own}><CartControl line={line} title={title} unavailable={unavailable} /></div>
    <div aria-hidden={shown} inert={shown}
      className={cn("fixed inset-x-0 bottom-0 z-30 rounded-t-lg bg-background/70 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_0_18px_0_rgba(0,0,0,0.12)] backdrop-blur-[15.5px] transition-[translate,opacity,visibility] duration-200 md:hidden",
        shown && "invisible translate-y-full opacity-0")}>
      <p className="mb-2 flex items-baseline justify-between gap-4 text-[13px] font-medium">
        <span className="min-w-0 truncate">{title}</span><span className="shrink-0 tabular-nums">{price}</span>
      </p>
      <CartControl line={line} title={title} unavailable={unavailable} />
    </div>
  </>;
}

function CartControl({ line, title, unavailable }: { line: ReturnType<typeof useCartLine>; title: string; unavailable: Unavailable }) {
  const t = useTranslations("Customer.components_commerce_storefront");
  const offer = useTranslations("Customer.components_commerce_book_offer");
  const cart = useTranslations("Customer.components_commerce_cart");
  const { known, inCart, pending, failure, change } = line;
  if (inCart) return <div className="flex flex-col gap-2">
    <Link href="/shop/cart" onClick={openBagFromLink} className="group/focus flex h-[42px] w-full items-center justify-center rounded-md bg-foreground text-base font-medium text-background transition-opacity hover:opacity-85">
      <FocusShape>{t("viewCart")}</FocusShape>
    </Link>
    <p className="flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
      {offer("inCart")}
      <Button variant="bare" type="button" disabled={pending} onClick={() => void change("remove")}
        className="group/focus inline-flex min-h-11 items-center underline underline-offset-2 disabled:opacity-40 md:min-h-0">
        <FocusShape>{offer("removeFromCart", { title })}</FocusShape>
      </Button>
    </p>
    {failure && <p role="status" className="text-center text-[11px] text-muted-foreground">{cart("removeFailed")}</p>}
  </div>;
  return <div className="flex flex-col gap-2">
    <Button variant="bare" type="button" disabled={pending || !known || !!unavailable} onClick={() => void change("add")}
      className="group/focus flex h-[42px] w-full items-center justify-center rounded-md bg-foreground text-base font-medium text-background transition-[opacity,background-color,color] hover:opacity-85 disabled:bg-muted disabled:text-foreground/70 disabled:hover:opacity-100">
      <FocusShape>{t("addToCart")}</FocusShape>
    </Button>
    {unavailable && <p className="text-center text-[11px] text-muted-foreground">{cart(unavailable)}</p>}
    {failure && <p role="status" className="text-center text-[11px] text-muted-foreground">{cart("writeRejected")}</p>}
  </div>;
}
