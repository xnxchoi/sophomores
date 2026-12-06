import { connection } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { getPayload } from "@/payload";
import { currentUser } from "@/lib/auth/server";
import { sharedGuestSalePin } from "@/lib/commerce/event-tickets";
import { loadCommerceOffer } from "@/lib/commerce/catalogue";
import { hasGuestSponsorMembership } from "@/lib/commerce/membership";
import { guestPayState } from "@/lib/commerce/payments/guest-pay-ready";
import { adapterConfig } from "@/lib/commerce/payments/adapter";
import { canSettleTestCard, nativeProductionCheckoutState } from "@/lib/commerce/payments/native-live";
import { allowsLiveCheckout } from "@/lib/commerce/payments/cutover-access";
import { readBankTransferSettings } from "@/payload/globals/bank-transfer-settings";
import { GuestTicketPurchase } from "@/components/commerce/guest-ticket-purchase";
import { PageFrame } from "@/components/commerce/page-frame";
import { refundPolicy, refundTerms } from "@/lib/commerce/refund-policy";

export const metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" as const };

export default async function GuestInvitationsPage() {
  await connection();
  const t = await getTranslations("Customer.app_site_shop_invitations_page");
  const sale = sharedGuestSalePin();
  const frame = (message: string) => <PageFrame title={t("title")}><p>{message}</p></PageFrame>;
  if (!sale) return frame(t("unavailable"));

  try {
    const user = await currentUser();
    if (!user) return frame(t("membersOnly"));
    const payload = await getPayload();
    if (!await hasGuestSponsorMembership(payload, String(user.id))) return frame(t("membersOnly"));
    const offer = await loadCommerceOffer(payload, undefined, sale.productID);
    if (!offer?.ticketTarget || offer.event.id !== sale.eventID || offer.productID !== sale.productID) return frame(t("unavailable"));
    const readiness = guestPayState();
    const configured = readiness === "ready" ? adapterConfig({}) : null;
    const payState = configured && !allowsLiveCheckout(configured.mode, String(user.id)) ? "closed" : readiness;
    const channel = payState === "ready" ? configured : null;
    let bankTransferAvailable = false;
    if (nativeProductionCheckoutState(channel) !== "disabled") {
      try { bankTransferAvailable = (await readBankTransferSettings(payload)).enabled; }
      catch { console.error("Bank transfer settings could not be read."); }
    }
    return <PageFrame title={t("title")}>
      <GuestTicketPurchase customerID={String(user.id)} productID={offer.productID} title={offer.title}
        priceKRW={offer.priceKRW} available={Math.min(offer.maximumQuantity, offer.availableQuantity)}
        limit={offer.maximumQuantity} locale={await getLocale()} payState={payState}
        bankTransferAvailable={bankTransferAvailable} inspection={channel?.mode === "test" && !canSettleTestCard(channel)}
        // The same rule staff refunds apply to a guest ticket for this event, as of now (eventStartsAt is its Part I start).
        refundTerms={refundTerms(refundPolicy({ version: 3, kind: "guest-ticket-v1", eventID: offer.event.id }), offer.event.eventStartsAt)} />
    </PageFrame>;
  } catch {
    return frame(t("unavailable"));
  }
}
