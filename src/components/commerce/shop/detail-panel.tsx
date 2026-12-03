"use client";

import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { RichText } from "@payloadcms/richtext-lexical/react";
import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";
import { ArrowUpRightIcon, CaretDownIcon } from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import { steps, useAnimate } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { addGuestCartLine, listGuestCart, removeGuestCartLine, subscribeGuestCart } from "@/lib/commerce/browser-cart";
import type { CommerceEditionOffer } from "@/lib/commerce/editions";
import { editionRefundTerms } from "@/lib/commerce/refund-policy";
import { editionPerks } from "@/lib/commerce/edition-rules";
import { cn } from "@/lib/utils";
import { RefundTerms } from "../refund-terms";
import type { ProductPageContent } from "../product-page/_shared/content";
import { physicalDetails, type EditionProduct } from "../product-page/product-page";
import { DetailGallery } from "./detail-gallery";
import { useCartFly } from "./cart-fly";
import { useShopViewer, verifyShopViewer } from "./use-shop-viewer";
import { Button } from "@/components/core/Button";
import { Link } from "@/components/core/Link/Link";
import type { ShopEvent } from "./shop-home";

/**
 * One book's details inside stripe.press's scene: their detail panel content (`ie`, 06w:6066-6943; notes
 * .tmp/stripe-notes/slice-G-detail-layout.md), in its order and measures, on our content fields.
 * - The 40 % column: rule, [ label ], title, + byline +, rule, [ Description ], the buy frame (formats table, 24 px
 *   gap), rule, [ About … ], bio and its links. The whole top block is at least a screen tall.
 * - Then praise and the colophon band. From 900 px they run the full width of the window under the book (their
 *   DetailFullBleed); below 900 px they stay in the column, colophon first, praise to three quotes, and the colophon
 *   lists fold behind a [ Details ] toggle.
 * The full-bleed bands and the screen-tall top block apply inside the scene's detail slots only (in-[[data-detail-panel-
 * index]]), so the same panel sits plainly in the fallback list.
 * Ours, where theirs has no counterpart: the refund rule beside the add row (owner, 25 Nov), and our bracket labels' words. Labels are sans, not their mono (owner, 21 Nov: mono only where named); colours
 * are the site's (colour hold), with their proportions: rules at 45 %, muted text at 78 %. Detail mode plays no item
 * stagger in theirs (`noScrollFade`), so none here; the panel's slide is the stack's.
 */
export function DetailPanel({ product, offer, content, event }: { product: EditionProduct; offer: CommerceEditionOffer; content: ProductPageContent;
  /** The event a bundle's Member Ticket admits to, from Payload (owner, 29 Nov: nothing about it written statically). */
  event?: (ShopEvent & { when: string }) | null;
}) {
  const t = useTranslations("Customer.components_commerce_book_offer");
  const locale = useLocale();
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: "KRW", maximumFractionDigits: 0 });
  const colophon = [
    { label: t("details"), items: physicalDetails(content, locale, t) },
    { label: t("typefaces"), items: content.typefaces.map((face) => face.foundry ? face.name + ", " + face.foundry : face.name) },
    { label: t("materials"), items: content.materials.map(({ item }) => item) },
    { label: t("techniques"), items: content.techniques.map(({ item }) => item) }
  ].filter((section) => section.items.length > 0);
  const gallery = content.gallery.map(({ image, caption }) => ({ url: image.url, alt: caption ?? image.alt ?? "" }));
  const about = content.about && (content.about.body || content.about.links.length > 0) ? content.about : null;
  // What the edition's rule includes (edition rule v1: a bundle adds membership and one Member Ticket), never typed by hand.
  const bundle = offer.editionEntitlements.membershipSignet, ticket = offer.editionEntitlements.freeLaunchTicket;
  const perks = editionPerks(offer.editionEntitlements);
  // The ticket's name is the event's own (its Ticket tab), the shared default when unset.
  const ticketName = event?.ticketName ?? t("defaultTicketName");
  const dispatch = content.dispatchSchedule ?? null;

  return <>
    <div className="in-[[data-detail-panel-index]]:min-h-[100vh]">
      <Rule />
      {content.kicker && <Label>{content.kicker}</Label>}
      <h2 className="mt-2.5 mb-2 pl-3.5 font-display text-[length:calc(40px+16*(100vw-375px)/1353)] leading-[1.1] font-normal tracking-[-0.03em] text-balance [overflow-wrap:anywhere]">{product.title}</h2>
      {content.byline
        ? <p className="mb-[60px] pl-3.5 text-[21px] leading-[1.3] font-light tracking-[-0.02em] italic">+ {content.byline} +</p>
        : <div aria-hidden="true" className="mb-[60px]" />}
      <Rule />
      <Label>{t("description")}</Label>
      <BodyText>{content.longDescription ? <Prose data={content.longDescription} /> : <p className="whitespace-pre-line">{product.description}</p>}</BodyText>

      {/* Their AddToCartFrame: the formats table, then the pill row (none of ours yet; its 40 px stays). */}
      <section aria-label={t("formats")} className="flex flex-col gap-6">
        <div className="mt-[18px] border-y border-dotted border-foreground/45">
          <AddRow key={product.productID} unavailable={offer.availableQuantity === 0 ? "editionSoldOut"
            : typeof offer.availableQuantity !== "number" ? "editionAvailabilityUnknown" : null}
            productID={product.productID} title={product.title} price={money.format(offer.priceKRW)} />
          {content.formats.map((format) => <PriceRow key={format.label} label={format.label} value={format.note ?? ""} url={format.url ?? undefined} />)}
        </div>
        <div className="pl-3.5 text-[13px] leading-5 text-foreground/78 text-pretty">
          {/* The refund rule beside the buy row, before any Pay (owner, 25 Nov; Review-B r2). */}
          <RefundTerms terms={editionRefundTerms(offer.editionEntitlements)} />
          {offer.maximumQuantity === 1 && <p className="mt-1">{t("onePerAccount")}.</p>}
        </div>
        <div aria-hidden="true" className="mb-10" />
      </section>

      {/* What comes with it, as their formats table: the rule's rows, then staff rows (what this edition adds). */}
      <Rule />
      <Label>{t("included")}</Label>
      <div className="mt-[18px] mb-10 border-y border-dotted border-foreground/45">
        <PriceRow label={t("includedBook")} value="" />
        {bundle && <PriceRow label={t("includedMembership")} value="" />}
        {ticket && <PriceRow label={t("includedTicket", { ticket: ticketName })} value="" />}
        {perks.privateBlend && <PriceRow label={t("includedPrivateBlend")} value="" />}
        {perks.cardCustomization && <PriceRow label={t("includedCardCustomization")} value="" />}
        {content.inclusions.map((row, index) => <PriceRow key={index + row.label} label={row.label} value={row.note ?? ""} />)}
      </div>

      {/* The night the ticket admits to: every word from the event's record and its page, linking to that page. */}
      {ticket && event && <>
        <Rule />
        <Label>{t("event")}</Label>
        <div className="my-3.5 mb-10 flex flex-col items-start gap-1 pl-3.5 text-[15px] leading-[1.4]">
          <p className="text-[21px] leading-[1.3] font-light tracking-[-0.02em] text-balance [overflow-wrap:anywhere]">{event.title}</p>
          <p className="tabular-nums">{event.when}</p>
          {event.venue && <p>{event.venue}</p>}
          {event.brief && <p className="mt-2 whitespace-pre-line text-foreground/78 text-pretty">{event.brief}</p>}
          <Link href={event.href} className="group/focus -ml-1 mt-1 inline-flex min-h-11 items-center px-1 text-xs uppercase tracking-[-0.02em] transition-opacity hover:opacity-70">
            <FocusShape>{t("eventLink")} [+]</FocusShape></Link>
        </div>
      </>}

      {/* Getting it: the product's dispatch schedule as staff write it; the ticket's way to the buyer is the site's own. */}
      {(dispatch || ticket) && <>
        <Rule />
        <Label>{t("delivery")}</Label>
        <BodyText>
          {dispatch && <p className="whitespace-pre-line">{dispatch}</p>}
          {ticket && <p>{t("ticketDelivery", { ticket: ticketName })}</p>}
        </BodyText>
        <div aria-hidden="true" className="mb-6" />
      </>}

      {about && <>
        <Rule className="mt-6" />
        <Label>{about.heading ?? t("aboutTheAuthor")}</Label>
        {about.body && <BodyText><Prose data={about.body} /></BodyText>}
        {about.links.length > 0 && <div className="mt-[18px] border-y border-dotted border-foreground/45">
          {about.links.map((link) => <PriceRow key={link.url} label={link.label} url={link.url} value="" />)}
        </div>}
      </>}
    </div>

    {/* Below 900 px the colophon band comes before praise (theirs places it by a matchMedia; here by order). */}
    <div className="flex flex-col">
      <section aria-label={t("praise")} className="relative pt-40 pb-40 max-[900px]:pt-0 max-[900px]:pb-[60px] min-[900px]:in-[[data-detail-panel-index]]:ml-[calc(-60vw-24px)] min-[900px]:in-[[data-detail-panel-index]]:w-screen min-[900px]:in-[[data-detail-panel-index]]:px-4">
        <div data-book-exit-anchor aria-hidden="true" />
        <Rule className="mt-[124px] mb-1.5 max-[900px]:mt-[46px]" />
        <Label>{t("praise")}</Label>
        <ul className="min-[900px]:columns-2 min-[900px]:gap-x-10">
          {content.praise.map((entry) => <li key={entry.name + entry.quote.slice(0, 24)} className="break-inside-avoid max-[900px]:nth-[n+4]:hidden">
            <figure>
              <p aria-hidden="true" className="-mb-5 pt-[30px] font-display text-[80px] leading-[0.9] max-[900px]:pt-9">“</p>
              <figcaption className="mt-[17px] mb-[18px] text-[13px] tracking-[0.04em] uppercase underline underline-offset-2">
                {entry.url ? <a href={entry.url} target="_blank" rel="noreferrer" className="text-inherit outline-offset-2 focus-visible:outline-2 focus-visible:outline-current">{entry.name}</a> : entry.name}
              </figcaption>
              <blockquote className="mb-[21px] pr-5 text-lg leading-[1.45] font-light">{entry.quote}</blockquote>
              {entry.role && <p className="mb-9 text-[13px] tracking-[0.03em] uppercase opacity-60">{entry.role}</p>}
              <DashedRule className="mt-2" />
            </figure>
          </li>)}
        </ul>
      </section>

      <Production colophon={colophon} gallery={gallery} labels={{ colophon: t("colophon"), expand: t("expand"), collapse: t("collapse") }} />
    </div>
  </>;
}

/**
 * A stand-in's details (owner, 30 Nov: the shelf's other books stand for what the event grew from: past events, then
 * LOSTINSEOUL pieces). The same column as a book's, with nothing to buy: its kind, its title, its date or line, and a link
 * to its page when it has one. Every word but the labels comes from the CMS.
 */
export function StandInPanel({ kind, title, line, when, href, external }: { kind: "event" | "piece"; title: string;
  line: string | null; when: string | null; href: string | null; external: boolean }) {
  const t = useTranslations("Customer.components_commerce_book_offer");
  return <div className="in-[[data-detail-panel-index]]:min-h-[100vh]">
    <Rule />
    <Label>{kind === "event" ? t("pastEvent") : t("lostInSeoul")}</Label>
    <h2 className="mt-2.5 mb-2 pl-3.5 font-display text-[length:calc(40px+16*(100vw-375px)/1353)] leading-[1.1] font-normal tracking-[-0.03em] text-balance [overflow-wrap:anywhere]">{title}</h2>
    {when ? <p className="mb-[60px] pl-3.5 text-[21px] leading-[1.3] font-light tracking-[-0.02em] tabular-nums">{when}</p>
      : <div aria-hidden="true" className="mb-[60px]" />}
    <Rule />
    {line && <BodyText><p className="whitespace-pre-line">{line}</p></BodyText>}
    <p className="my-3.5 pl-3.5 text-[13px] leading-5 text-foreground/78">{t("notForSale")}</p>
    {href && <div className="mt-[18px] mb-10 border-y border-dotted border-foreground/45">
      {external ? <PriceRow label={t("eventLink")} url={href} value="" />
        : <Link href={href} className="group/focus flex min-h-[41px] items-center justify-between text-[15px] leading-[1.4] transition-colors duration-200 ease-[ease] hover:bg-foreground/8 pointer-coarse:min-h-11">
            <FocusShape className="flex w-full items-center justify-between"><span className="min-w-0 px-4">{t("eventLink")}</span><span className="px-4">[+]</span></FocusShape></Link>}
    </div>}
  </div>;
}

/** Their production band: rule, [ Colophon ] and the colophon lists on the left, the gallery on the right with its thumbs. */
function Production({ colophon, gallery, labels }: { colophon: { label: string; items: string[] }[]; gallery: { url: string; alt: string }[];
  labels: { colophon: string; expand: string; collapse: string } }) {
  const [collapsed, setCollapsed] = useState(true), [index, setIndex] = useState(0);
  const step = (direction: 1 | -1) => setIndex((current) => Math.max(0, Math.min(gallery.length - 1, current + direction)));
  // A phone's colophon opens and closes by easing the list's height between two measured heights (its first row's
  // toggle, and the whole list), with everything kept in place under the clip, so it no longer snaps. The first paint
  // collapses by CSS as before (the server can't know the width); once measured, the clip takes over and the rows the
  // CSS hid are measured again as they appear (the observer below). Wider windows
  // never collapse it.
  const list = useRef<HTMLDivElement>(null);
  const rowsKey = colophon.map((section) => section.label + ":" + section.items.length).join("|");
  const [fit, setFit] = useState<{ phone: boolean; closed: number; open: number } | null>(null);
  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    const media = window.matchMedia("(max-width: 899.98px)");
    const measure = () => {
      const toggle = element.querySelector<HTMLElement>("[aria-expanded]");
      const top = element.getBoundingClientRect().top;
      const closed = toggle ? Math.ceil(toggle.getBoundingClientRect().bottom - top) : 0;
      // The rows keep their own height under the clip, so the last one's bottom is the open height even while the list
      // is held at a fixed height (scrollHeight never drops below that, so a narrower window would keep a gap).
      const lastRow = element.lastElementChild;
      // (A row the first paint hid by CSS has no box yet: never below the closed height until it appears.)
      const open = Math.max(closed, lastRow ? Math.ceil(lastRow.getBoundingClientRect().bottom - top) : 0);
      setFit((last) => last && last.phone === media.matches && last.closed === closed && last.open === open ? last
        : { phone: media.matches, closed, open });
    };
    measure();
    const sized = new ResizeObserver(measure);
    for (const child of element.children) sized.observe(child);
    media.addEventListener("change", measure);
    return () => { sized.disconnect(); media.removeEventListener("change", measure); };
    // Keyed on the rows, not the array (rebuilt on every render); the observer covers size changes within them.
  }, [rowsKey]);
  const clipped = fit?.phone ? collapsed : false;
  return <section aria-label={labels.colophon} className={cn("relative pt-[60px] pb-[120px] max-[900px]:-order-1 min-[900px]:in-[[data-detail-panel-index]]:ml-[calc(-60vw-24px)] min-[900px]:in-[[data-detail-panel-index]]:w-screen min-[900px]:in-[[data-detail-panel-index]]:px-4",
    "max-[900px]:transition-[padding-bottom] max-[900px]:duration-300 max-[900px]:ease-[cubic-bezier(0.22,1,0.36,1)]", collapsed ? "max-[900px]:pb-[19px]" : "max-[900px]:pb-[30px]")}>
    <div className="grid grid-cols-1 min-[900px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] min-[900px]:grid-rows-[auto_1fr_auto] min-[900px]:gap-x-16">
      <div className="max-[900px]:order-1 min-[900px]:col-span-full min-[900px]:row-start-1"><Rule /></div>
      <div className="flex min-w-0 flex-col max-[900px]:contents min-[900px]:col-start-1 min-[900px]:row-start-2 min-[900px]:justify-between">
        <div className="max-[900px]:order-2 max-[900px]:mb-[34px]"><Label>{labels.colophon}</Label></div>
        {colophon.length > 0 && <div ref={list} style={fit?.phone ? { height: collapsed ? fit.closed : fit.open } : undefined}
          className={cn("grid grid-cols-[minmax(0,1fr)_max-content] gap-y-[30px] max-[900px]:order-5 max-[900px]:grid-cols-1 max-[900px]:content-start max-[900px]:overflow-hidden max-[900px]:transition-[height] max-[900px]:duration-300 max-[900px]:ease-[cubic-bezier(0.22,1,0.36,1)]",
            collapsed && !fit?.phone && "max-[900px]:[&>*+*]:hidden")}>
          {colophon.map((section, at) => <div key={section.label} inert={clipped && at > 0}
            className="relative col-span-full grid grid-cols-subgrid items-start gap-x-6 pt-1.5 max-[900px]:grid-cols-1 max-[900px]:gap-y-1.5">
            <DashedRule className="absolute inset-x-0 top-0" />
            {at === 0
              ? <>
                  <span className="max-[900px]:hidden"><Label>{section.label}</Label></span>
                  <Button variant="bare" type="button" aria-expanded={!collapsed} onClick={() => setCollapsed((value) => !value)}
                    className="group/focus hidden w-full items-center pb-1.5 text-left text-[11px] leading-[1.5] uppercase max-[900px]:flex pointer-coarse:min-h-11">
                    <FocusShape className="flex w-full items-center justify-between">
                      [ {section.label} ]
                      <span className="inline-flex items-center gap-1">{collapsed ? labels.expand : labels.collapse}
                        <CaretDownIcon aria-hidden="true" className={cn("size-2.5 transition-transform duration-250 ease-[ease]", !collapsed && "rotate-180")} /></span>
                    </FocusShape>
                  </Button>
                </>
              : <Label>{section.label}</Label>}
            <ul inert={clipped && at === 0} className={cn("pl-3.5 text-base leading-[1.65]", at === 0 && collapsed && !fit?.phone && "max-[900px]:hidden")}>
              {section.items.map((item) => <li key={item}>– {item}</li>)}
            </ul>
          </div>)}
        </div>}
      </div>
      {gallery.length > 0 && <>
        <div className="ml-auto w-full min-w-0 pb-1.5 max-[900px]:order-3 min-[900px]:col-start-2 min-[900px]:row-start-2">
          <DetailGallery images={gallery} index={index} onStep={step} />
        </div>
        <div className="ml-auto w-full min-w-0 max-[900px]:order-4 max-[900px]:mb-6 min-[900px]:col-start-2 min-[900px]:row-start-3">
          <div className="flex w-full flex-wrap gap-1.5">
            {gallery.map((image, at) => <Button variant="bare" key={image.url} type="button" data-active={at === index || undefined} onClick={() => setIndex(at)}
              className="flex min-w-0 shrink-0 grow-0 basis-[calc(20%-4.8px)] flex-col items-start gap-0.5 text-left opacity-55 transition-opacity duration-200 ease-[ease] hover:opacity-100 focus-visible:opacity-100 data-active:opacity-100 outline-offset-2 focus-visible:outline-2 focus-visible:outline-current">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt="" loading="lazy" className="block aspect-[1075/1433] h-auto w-full rounded-[4px] bg-foreground/10 object-cover" />
              <span className="text-[11px] leading-[1.5] tabular-nums">{String(at + 1).padStart(2, "0")}</span>
            </Button>)}
          </div>
        </div>
      </>}
    </div>
  </section>;
}

/** Their DetailRule: 1 px at 45 % of the text colour, 4 px above and 6 px below. */
function Rule({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("mt-1 mb-1.5 h-px bg-foreground/45", className)} />;
}

/** Their dashed rule: 1 px, 2 px dashes, 2 px gaps, at the rule colour. */
function DashedRule({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("h-px bg-[repeating-linear-gradient(to_right,color-mix(in_srgb,var(--color-foreground)_45%,transparent)_0_2px,transparent_2px_4px)]", className)} />;
}

/** Their DetailLabel, "[ Description ]": 11 px/150 % uppercase (sans here), 6 px under. */
function Label({ children }: { children: ReactNode }) {
  return <p className="pb-1.5 text-[11px] leading-[1.5] uppercase">[ {children} ]</p>;
}

/** Their DetailDescription / DetailBioText: 16 px/150 %, each paragraph's first line indented 1.5em, 14 px in. */
function BodyText({ children }: { children: ReactNode }) {
  return <div className="my-3.5 pl-3.5 text-base leading-[1.5] text-pretty [overflow-wrap:anywhere] [&_p]:indent-[1.5em] [&_p+p]:mt-3.5">{children}</div>;
}

function Prose({ data }: { data: SerializedEditorState }) {
  return <div className="[&_a]:underline [&_a]:underline-offset-2"><RichText data={data} disableContainer /></div>;
}

/** Their PriceRow: at least 41 px, dotted rule between rows, label left and value right (15 px/140 %, 16 px in), tinted on hover. */
/**
 * Their add-to-cart row (06w9 hZ): a press adds the book and the row stays, now saying it's in the cart, with the round
 * × of their cart lines to take it out. One per account, so no quantity. Through Auth's browser cart (its exports only);
 * a member's cart takes it at sign-in. In the preview it works while the sale isn't open (owner, 27 Nov: "pretend that
 * the non-live parts are live").
 * Scoped to the shop's viewer (Review-B HOLD on 0336e57b, Auth-editions' boundary): while it is unknown the row shows no
 * selection and changes nothing; each add or remove first re-verifies the same viewer, passes that member to Auth's
 * helpers, and is awaited. The book flies and the row turns only on a confirmed add for the viewer still looking; a
 * refusal says so in place, without the fly. One action at a time.
 */
// Owner, 29 Nov: an unavailable option is disabled and says why up front, never refused after the click. Sold out, or
// stock that can't be confirmed (for a bundle, also its launch event's places), is that: checkout refuses both.
function AddRow({ productID, title, price, unavailable }: { productID: string; title: string; price: string;
  unavailable: "editionSoldOut" | "editionAvailabilityUnknown" | null }) {
  const t = useTranslations("Customer.components_commerce_book_offer");
  const cart = useTranslations("Customer.components_commerce_cart");
  const viewer = useShopViewer();
  const known = viewer !== undefined;
  const inCart = useSyncExternalStore(subscribeGuestCart,
    () => known && listGuestCart(undefined, viewer ?? undefined).some((line) => line.productID === productID), () => false);
  const fly = useCartFly();
  const [pending, setPending] = useState(false);
  const [replay, setReplay] = useState(0);
  const [failed, setFailed] = useState<{ viewer: string | null; kind: "add" | "remove" } | null>(null);
  // A failure is shown only to the viewer it happened to.
  const failure = failed && failed.viewer === viewer ? failed.kind : null;

  async function change(kind: "add" | "remove") {
    if (pending || !known || (unavailable && kind === "add")) return;
    const before = viewer;
    setPending(true);
    setFailed(null);
    try {
      const check = await verifyShopViewer();
      if (!check || check.viewer !== before) return;
      const memberID = check.viewer ?? undefined;
      // Checked inside the cart's lock too: an action queued there for a viewer who has since left writes nothing.
      const ok = kind === "add"
        ? await addGuestCartLine(productID, undefined, { memberID, stillCurrent: check.isCurrent })
        : await removeGuestCartLine(productID, undefined, memberID, { stillCurrent: check.isCurrent });
      // Any recheck since (a switch, or even the same member again): nothing is flown or reported for it.
      if (!check.isCurrent()) return;
      if (!ok) { setFailed({ viewer: check.viewer, kind }); return; }
      if (kind === "add") fly?.(productID);
    } finally { setPending(false); }
  }

  const note = failure && <p role="status" className="px-4 pb-2 text-[12px] leading-[1.5] text-muted-foreground">
    {failure === "add" ? cart("writeRejected") : cart("removeFailed")}</p>;
  if (inCart) return <div>
    <div className="flex min-h-[41px] items-center justify-between border-t border-dotted border-foreground/45 text-[15px] leading-[1.4] first:border-t-0 pointer-coarse:min-h-11">
      <span className="min-w-0 px-4">{t("inCart")}</span>
      <span className="flex shrink-0 items-center gap-3 px-4 tabular-nums">{price}
        <Button variant="bare" type="button" aria-label={t("removeFromCart", { title })} disabled={pending} onClick={() => void change("remove")}
          className="group/focus -m-3 inline-flex size-11 items-center justify-center disabled:opacity-40">
          <FocusShape className="flex size-5 items-center justify-center rounded-full border-[0.8px] border-current pb-0.5 text-[19.5px] leading-none opacity-75 transition-opacity duration-200 group-hover/focus:opacity-100">×</FocusShape>
        </Button></span>
    </div>
    {note}
  </div>;
  return <div>
    <Button variant="bare" type="button" disabled={pending || !known || !!unavailable} onClick={() => void change("add")}
      aria-label={unavailable ? undefined : t("addTitleToCart", { title })}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setReplay((count) => count + 1); }}
      className="group/focus flex min-h-[41px] w-full items-center border-t border-dotted border-foreground/45 text-left text-[15px] leading-[1.4] transition-colors duration-200 ease-[ease] first:border-t-0 hover:bg-foreground/8 disabled:opacity-60 pointer-coarse:min-h-11">
      <FocusShape className="flex w-full items-center justify-between"><span className="min-w-0 px-4">{unavailable ? title
        : <>{title}<TypeSuffix replay={replay}>{"\u00a0"}{t("addToCartSuffix")}</TypeSuffix></>}</span><span className="shrink-0 px-4 tabular-nums">{price}</span></FocusShape>
    </Button>
    {unavailable && <p className="px-4 pb-2 text-[12px] leading-[1.5] text-muted-foreground">{cart(unavailable)}</p>}
    {note}
  </div>;
}

/**
 * stripe.press's row suffix typewriter (slice-G notes, "Format rows"): max-width 0 → 20ch over 700 ms in 12 steps, when
 * the row appears and again each time a mouse enters it (a new `replay` restarts it from 0).
 */
function TypeSuffix({ children, replay }: { children: ReactNode; replay: number }) {
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  useEffect(() => {
    const run = animate(scope.current, { maxWidth: ["0ch", "20ch"] }, { duration: 0.7, ease: steps(12) });
    return () => run.stop();
  }, [animate, scope, replay]);
  return <span ref={scope} aria-hidden className="inline-block max-w-0 overflow-hidden whitespace-nowrap align-bottom">{children}</span>;
}

function PriceRow({ label, value, url, disabled }: { label: string; value: string; url?: string; disabled?: boolean }) {
  const body = <>
    <span className="min-w-0 px-4 [overflow-wrap:anywhere]">{label}</span>
    <span className="flex min-w-[3.2em] shrink-0 items-center justify-end gap-2 px-4 text-right tabular-nums">{value}{url && <ArrowUpRightIcon aria-hidden="true" className="size-[9px]" />}</span>
  </>;
  return url
    ? <a href={url} target="_blank" rel="noreferrer"
        className="flex min-h-[41px] items-center justify-between border-t border-dotted border-foreground/45 text-[15px] leading-[1.4] transition-colors duration-200 ease-[ease] first:border-t-0 hover:bg-foreground/8 pointer-coarse:min-h-11 group/focus"><FocusShape className="flex w-full items-center justify-between">{body}</FocusShape></a>
    : <div aria-disabled={disabled || undefined}
        className={cn("flex min-h-[41px] items-center justify-between border-t border-dotted border-foreground/45 text-[15px] leading-[1.4] first:border-t-0 pointer-coarse:min-h-11", disabled && "opacity-60")}>{body}</div>;
}
