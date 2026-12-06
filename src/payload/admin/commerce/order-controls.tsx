"use client";

import { useTranslations } from "next-intl";

import { useId, useState, type ChangeEvent } from "react";
import { Button, FieldLabel, ReactSelect, TextInput, CheckboxInput } from "@payloadcms/ui";
import type { Command } from "./operation-panel";
import { z } from "zod";
import { refundPolicy } from "@/lib/commerce/refund-policy";

const carriers = ["CJ대한통운", "우체국택배", "한진택배", "롯데택배", "로젠택배"] as const;
const staffRequest = z.object({
  id: z.uuid(), kind: z.enum(["cancel", "return", "exchange"]),
  state: z.enum(["requested", "approved", "declined", "completed"]),
  reason: z.enum(["changed-mind", "damaged", "wrong-item", "late", "other"]), note: z.string().nullish(),
  received: z.boolean(), inspected: z.boolean(), refundRecorded: z.boolean(), canDecline: z.boolean(),
  defectInspectionRequired: z.boolean(),
});

export function OrderControls({ id, data, disabled, correctingReturn = false, refusedDispatch, execute }: { id: string; data: Record<string, unknown>; disabled: boolean; correctingReturn?: boolean; refusedDispatch?: { requestID: string | null } | null; execute: (command: Command) => Promise<void> }) {
  const t = useTranslations("Staff.orderControls");
  const transfer = useTranslations("Staff.bankTransfer");
  const prefix = useId();
  const [carrier, setCarrier] = useState("");
  const [otherCarrier, setOtherCarrier] = useState("");
  const [decisionReason, setDecisionReason] = useState("");
  const confirmedCarrier = carrier === "other" ? otherCarrier.trim() : carrier;
  const [trackingNumber, setTrackingNumber] = useState("");
  const [evidenceID, setEvidenceID] = useState("");
  const [units, setUnits] = useState<number[]>([]);
  const [reviewed, setReviewed] = useState(false);
  const [disposition, setDisposition] = useState("do-not-restock");
  const [confirm, setConfirm] = useState(false);
  const [refundReason, setRefundReason] = useState("");
  const [refundConfirmed, setRefundConfirmed] = useState(false);
  const [transferVerified, setTransferVerified] = useState(false);
  const [receivedAtKST, setReceivedAtKST] = useState("");
  const [cancelVerified, setCancelVerified] = useState(false);
  const [newDeadlineKST, setNewDeadlineKST] = useState("");
  if (data.commerceVersion !== "commerce-v1") return <p>{t("historicalOrdersAreImmutableCommerceOperationsAreUnavailable")}</p>;
  if (data.status === "held" && data.transferReference && typeof data.transferConfirmedAt === "string") {
    const receivedAt = data.transferConfirmedAt;
    if (data.transferDisposition === "refund-required") return <p role="status">{transfer("receivedRefundRequired")}</p>;
    return <div className="staff:flex staff:flex-col staff:gap-3">
      <p role="status">{transfer("receivedNeedsReview")}</p>
      <Button className="staff:m-0 staff:min-h-[44px]" type="button" disabled={disabled}
        onClick={() => void execute({ action: "bank-transfer-received", orderID: id, receivedAt })}>{transfer("retrySettlement")}</Button>
    </div>;
  }
  const awaiting = data.status === "awaiting-transfer";
  const cancelledTransfer = data.status === "cancelled" && !!data.transferReference && !data.transferConfirmedAt;
  if (awaiting || cancelledTransfer) {
    const receivedAt = Date.parse(`${receivedAtKST}+09:00`);
    const createdSecond = Math.floor(Date.parse(String(data.createdAt)) / 1000) * 1000;
    return <div className="staff:flex staff:flex-col staff:gap-3">
    <h4 className="staff:m-0">{transfer(awaiting ? "awaiting" : "reservationReleased")}</h4>
    <p className="staff:m-0">{String(data.transferReference ?? "")} · {new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW" }).format(Number(data.amount))}</p>
    {typeof data.transferDeadline === "string" && <p className="staff:m-0">{transfer("deadline")}: <time dateTime={data.transferDeadline}>{new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Seoul", dateStyle: "medium", timeStyle: "short" }).format(new Date(data.transferDeadline))} KST</time></p>}
    {!awaiting && <p className="staff:m-0">{transfer("releasedReceiptHelp")}</p>}
    <FieldLabel htmlFor={`${prefix}-received-at`} label={transfer("receivedAtKST")} />
    <input className="staff:min-h-[44px]" id={`${prefix}-received-at`} type="datetime-local" step={1} value={receivedAtKST} disabled={disabled} onChange={(event) => setReceivedAtKST(event.target.value)} />
    <CheckboxInput id={`${prefix}-transfer-received`} name={`${prefix}-transfer-received`} label={transfer("verify")} checked={transferVerified} readOnly={disabled} onToggle={() => setTransferVerified(!transferVerified)} />
    <Button className="staff:m-0 staff:min-h-[44px]" type="button" disabled={disabled || !transferVerified || !Number.isFinite(receivedAt) || receivedAt < createdSecond || receivedAt > Date.now()} onClick={() => void execute({ action: "bank-transfer-received", orderID: id, receivedAt: new Date(receivedAt).toISOString() })}>{transfer("receive")}</Button>
    {awaiting && <div className="staff:mt-3 staff:flex staff:flex-col staff:gap-3 staff:border-t staff:pt-3">
    <FieldLabel htmlFor={`${prefix}-deadline`} label={transfer("newDeadline")} />
    <input className="staff:min-h-[44px]" id={`${prefix}-deadline`} type="datetime-local" value={newDeadlineKST} disabled={disabled} onChange={(event) => setNewDeadlineKST(event.target.value)} />
    <Button className="staff:m-0 staff:min-h-[44px]" type="button" disabled={disabled || !Number.isFinite(Date.parse(`${newDeadlineKST}+09:00`))} onClick={() => void execute({ action: "bank-transfer-deadline", orderID: id, expectedDeadline: data.transferDeadline, deadline: new Date(`${newDeadlineKST}+09:00`).toISOString() })}>{transfer("updateDeadline")}</Button>
    <CheckboxInput id={`${prefix}-transfer-cancel`} name={`${prefix}-transfer-cancel`} label={transfer("verifyCancel")} checked={cancelVerified} readOnly={disabled} onToggle={() => setCancelVerified(!cancelVerified)} />
    <Button className="staff:m-0 staff:min-h-[44px]" type="button" disabled={disabled || !cancelVerified} onClick={() => void execute({ action: "bank-transfer", operation: "cancel", orderID: id })}>{transfer("cancel")}</Button>
    <Button className="staff:m-0 staff:min-h-[44px]" type="button" disabled={disabled} onClick={() => void execute({ action: "bank-transfer", operation: "expire", orderID: id })}>{transfer("expire")}</Button>
    </div>}
  </div>;
  }
  const snapshot = data.commerceSnapshot as { quantity?: unknown; eventID?: unknown } | undefined;
  const quantity = snapshot?.quantity;
  if (typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity < 1 || (snapshot?.eventID !== null && quantity > 3)) return <p>{t("savedPurchaseUnitsAreUnavailableReloadBeforeContinuing")}</p>;
  const fulfillment = data.fulfillment as { status?: string } | undefined;
  const status = fulfillment?.status ?? "pending";
  const latest = staffRequest.safeParse(data.latestOrderRequest).data;
  const cancellationApproved = latest?.kind === "cancel" && latest.state === "approved";
  const choices = cancellationApproved ? [] : status === "pending" ? ["packed"] : status === "packed" ? ["shipped"] : status === "shipped" ? ["delivered", "return-requested"] : status === "delivered" ? ["return-requested"] : status === "return-requested" ? ["returned"] : [];
  // What staff may refund: the server decides again (payments/refund.ts); this only hides the button.
  const policy = refundPolicy(data.commerceSnapshot);
  const refundOpen = (data.status === "processing" || data.status === "completed") && !data.transferConfirmedAt && data.paymentMethod !== "bank-transfer";
  const dispositionOptions = [{ label: t("doNotRestock"), value: "do-not-restock" }, { label: t("restock"), value: "restock" }];
  return <div className="staff:flex staff:flex-col staff:gap-4">
    <p className="staff:m-0">{t("savedFulfillmentStatus", { status })}</p>
    {status === "packed" && <>
      <FieldLabel htmlFor={`${prefix}-carrier`} label={t("carrier")} />
      <select id={`${prefix}-carrier`} className="staff:min-h-[44px]" value={carrier} disabled={disabled || cancellationApproved} onChange={(event) => setCarrier(event.target.value)}>
        <option value="">{t("selectCarrier")}</option>
        {carriers.map((name) => <option key={name} value={name}>{name}</option>)}
        <option value="other">{t("otherCarrier")}</option>
      </select>
      {carrier === "other" && <TextInput className="staff:[&_input]:min-h-[44px]" label={t("carrierName")} path={`${prefix}-other-carrier`}
        value={otherCarrier} readOnly={disabled || cancellationApproved} onChange={(event: ChangeEvent<HTMLInputElement>) => setOtherCarrier(event.target.value.slice(0, 100))} />}
      <TextInput className="staff:[&_input]:min-h-[44px]" label={t("trackingNumber")} path={`${prefix}-tracking`} value={trackingNumber} readOnly={disabled} onChange={(event: ChangeEvent<HTMLInputElement>) => setTrackingNumber(event.target.value.slice(0, 120))} />
    </>}
    <div className="staff:flex staff:flex-wrap staff:gap-3">{choices.map((next) => <Button className="staff:m-0 staff:min-h-[44px]" key={next} type="button" disabled={disabled || (next === "shipped" && (!confirmedCarrier || !trackingNumber.trim()))} onClick={() => void execute({ action: "fulfillment", orderID: id, status: next, actionID: crypto.randomUUID(), ...(next === "shipped" ? { carrier: confirmedCarrier, trackingNumber: trackingNumber.trim() } : {}) })}>{t("markStatus", { status: next })}</Button>)}</div>
    {latest && <section className="staff:flex staff:flex-col staff:gap-3">
      <h4 className="staff:m-0">{t("memberRequest")}</h4>
      <p className="staff:m-0">{t("requestStatus", { kind: t(`requestKind.${latest.kind}`),
        state: t(`requestState.${latest.state}`), reason: t(`requestReason.${latest.reason}`) })}</p>
      {latest.note && <p className="staff:m-0">{latest.note}</p>}
      {latest.refundRecorded && <p role="status" className="staff:m-0">{t("refundedReturnStillOpen")}</p>}
      {(latest.state === "requested" || latest.state === "approved") && (() => {
        const next = latest.state === "requested" || latest.kind === "cancel" ? "approve" :
          !latest.received ? "receive-return" : !latest.inspected ? "inspect-return" :
          latest.kind === "exchange" ? "complete-exchange" : "refund-return";
        const label = latest.state === "requested" ? latest.kind === "cancel" ? "approveAndRefund" : "approveReturn" :
          next === "approve" ? "retryApprovedRefund" : next === "receive-return" ? "recordReturnReceived" :
          next === "inspect-return" ? "recordReturnInspected" : next === "complete-exchange" ? "completeExchange" : "refundInspectedReturn";
        const refundAction = next === "refund-return" || (next === "approve" && latest.kind === "cancel");
        const showNext = !refundAction || refusedDispatch?.requestID !== latest.id;
        const defectInspection = next === "inspect-return" && latest.defectInspectionRequired;
        if (!showNext && !latest.canDecline) return null;
        return <>
          <TextInput label={t("requestDecisionReason")} path={`${prefix}-request-decision`} value={decisionReason} readOnly={disabled}
            onChange={(event: ChangeEvent<HTMLInputElement>) => setDecisionReason(event.target.value.slice(0, 200))} />
          <div className="staff:flex staff:flex-wrap staff:gap-3">
            {defectInspection ? <Button type="button" disabled={disabled || !decisionReason.trim()}
              onClick={() => void execute({ action: "order-request-decision", orderID: id, requestID: latest.id, decision: next, defectDisposition: "not-confirmed", reason: decisionReason.trim() })}>{t("inspectedDefectDecision", { result: "not-confirmed" })}</Button> : latest.canDecline && <Button type="button" disabled={disabled || !decisionReason.trim()}
              onClick={() => void execute({ action: "order-request-decision", orderID: id, requestID: latest.id, decision: "decline", reason: decisionReason.trim() })}>{t("declineRequest")}</Button>}
            {showNext && <Button type="button" disabled={disabled || !decisionReason.trim()}
              onClick={() => void execute({ action: "order-request-decision", orderID: id, requestID: latest.id, decision: next, reason: decisionReason.trim(),
                ...(defectInspection ? { defectDisposition: "confirmed" } : {}) })}>{defectInspection ? t("inspectedDefectDecision", { result: "confirmed" }) : t(latest.state === "requested" && latest.kind === "exchange" ? "approveExchange" : label)}</Button>}
          </div>
        </>;
      })()}
    </section>}

    {refundOpen && !policy.refundable && policy.reason === "personalised-edition" && <p className="staff:m-0">{t("noRefundsPersonalisedEdition")}</p>}
    {refundOpen && refusedDispatch?.requestID !== null && latest?.state !== "requested" && latest?.state !== "approved" && typeof data.amount === "number" && policy.refundable && <>
      <h4 className="staff:m-0">{t("refundInFull")}</h4>
      <p className="staff:m-0">{t("refundInFullExplainer")}</p>
      <TextInput className="staff:[&_input]:min-h-[44px]" label={t("refundReason")} path={`${prefix}-refund-reason`} value={refundReason} readOnly={disabled} onChange={(event: ChangeEvent<HTMLInputElement>) => setRefundReason(event.target.value.slice(0, 200))} />
      <CheckboxInput className="staff:items-center staff:[&_label]:flex staff:[&_label]:min-h-[44px] staff:[&_label]:flex-1 staff:[&_label]:items-center" id={`${prefix}-refund-confirm`} name={`${prefix}-refund-confirm`} label={t("refundConfirm", { amount: data.amount })} checked={refundConfirmed} readOnly={disabled} onToggle={() => setRefundConfirmed((value) => !value)} />
      <Button className="staff:m-0 staff:min-h-[44px]" type="button" disabled={disabled || !refundConfirmed || !refundReason.trim()} onClick={() => void execute({ action: "refund", orderID: id, reason: refundReason.trim() })}>{t("refundButton", { amount: data.amount })}</Button>
    </>}
    {snapshot?.eventID !== null && <>
    <h4 className="staff:m-0">{t("physicallyReturnedUnits")}</h4>
    <p className="staff:m-0">{t("selectPurchasedUnitsReceivedAndInspectedAcceptingA")}</p>
    {Array.from({ length: quantity }, (_, index) => index + 1).map((unit) => <CheckboxInput className="staff:items-center staff:[&_label]:flex staff:[&_label]:min-h-[44px] staff:[&_label]:flex-1 staff:[&_label]:items-center" key={unit} id={`${prefix}-unit-${unit}`} name={`${prefix}-unit-${unit}`} label={t("unitUnit", { unit })} checked={units.includes(unit)} readOnly={disabled} onToggle={() => { setUnits((current) => current.includes(unit) ? current.filter((item) => item !== unit) : [...current, unit]); setReviewed(false); setConfirm(false); }} />)}
    <TextInput className="staff:[&_input]:min-h-[44px]" label={t("physicalReturnEvidenceReference")} path={`${prefix}-evidence`} value={evidenceID} readOnly={disabled && !correctingReturn} onChange={(event: ChangeEvent<HTMLInputElement>) => setEvidenceID(event.target.value.slice(0, 200))} />
    <CheckboxInput className="staff:items-center staff:[&_label]:flex staff:[&_label]:min-h-[44px] staff:[&_label]:flex-1 staff:[&_label]:items-center" id={`${prefix}-reviewed`} name={`${prefix}-reviewed`} label={t("iManuallyReviewedAnyUsedAttendanceOrBenefits")} checked={reviewed} readOnly={disabled && !correctingReturn} onToggle={() => setReviewed((value) => !value)} />
    <Button className="staff:m-0 staff:min-h-[44px]" type="button" disabled={(disabled && !correctingReturn) || !units.length || !evidenceID.trim()} onClick={() => void execute({ action: "accept-unit-return", orderID: id, units, evidenceID: evidenceID.trim(), usedBenefitsReviewed: reviewed })}>{t("acceptPhysicalReturn")}</Button>
    <FieldLabel htmlFor={`${prefix}-disposition`} label={t("finalStockDisposition")} />
    <ReactSelect className="staff:[&>div:first-of-type]:min-h-[44px]" inputId={`${prefix}-disposition`} disabled={disabled} isClearable={false} options={dispositionOptions} value={dispositionOptions.find((option) => option.value === disposition)} onChange={(option) => { if (option && !Array.isArray(option)) { setDisposition(String(option.value)); setConfirm(false); } }} />
    <CheckboxInput className="staff:items-center staff:[&_label]:flex staff:[&_label]:min-h-[44px] staff:[&_label]:flex-1 staff:[&_label]:items-center" id={`${prefix}-final`} name={`${prefix}-final`} label={t("iInspectedUnitsUnitsAndApproveIrreversibleDisposition", { units: units.join(", ") || t("noneSelected"), disposition })} checked={confirm} readOnly={disabled} onToggle={() => setConfirm((value) => !value)} />
    <Button className="staff:m-0 staff:min-h-[44px]" type="button" disabled={disabled || !units.length || !confirm} onClick={() => void execute({ action: "return-disposition", orderID: id, units, disposition })}>{t("confirmFinalDisposition")}</Button>
    </>}
  </div>;
}
