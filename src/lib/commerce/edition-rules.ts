import { z } from "zod";
import { MEMBERSHIP_ACCOUNT_LIMIT, nativeEditionQuantity } from "./contracts";

// Keep recorded rule versions immutable. A new policy gets a new version: v1 orders keep validating against v1.
const editionRuleV1 = {
  "book-only": { priceKRW: 35_000, bundle: false },
  personal: { priceKRW: 82_000, bundle: true },
  premium: { priceKRW: 329_000, bundle: true },
} as const;

// v2 (owner, 30 Nov): the Edition I line-up. édition privée adds a LOSTINSEOUL private blend made only for it; the
// top edition (placeholder name "édition sur mesure") adds a customised card, which staff arrange after purchase.
// The three v1 kinds keep their v1 prices and perks.
const none = { membershipSignet: false, freeLaunchTicket: false, privateBlend: false, cardCustomization: false } as const;
const bundle = { ...none, membershipSignet: true, freeLaunchTicket: true } as const;
const editionRuleV2 = {
  "book-only": { priceKRW: 35_000, entitlements: none },
  personal: { priceKRW: 82_000, entitlements: bundle },
  privee: { priceKRW: 189_000, entitlements: { ...bundle, privateBlend: true } },
  premium: { priceKRW: 329_000, entitlements: bundle },
  "sur-mesure": { priceKRW: 399_000, entitlements: { ...bundle, cardCustomization: true } },
} as const;

/** The rule version every new offer is quoted under. */
export const CURRENT_EDITION_RULE_VERSION = 3;

const v1Kind = z.enum(["book-only", "personal", "premium"]);
const editionKind = z.enum(["book-only", "personal", "privee", "premium", "sur-mesure"]);
export type EditionKind = z.infer<typeof editionKind>;
// v1 records carry exactly the two v1 perks, so they parse (and hash) exactly as before; v2 records carry all four.
const v1Entitlements = z.strictObject({ membershipSignet: z.boolean(), freeLaunchTicket: z.boolean() });
const v2Entitlements = z.strictObject({
  membershipSignet: z.boolean(), freeLaunchTicket: z.boolean(), privateBlend: z.boolean(), cardCustomization: z.boolean(),
});

export const editionRuleFacts = {
  editionRuleVersion: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  editionKind,
  maximumQuantity: nativeEditionQuantity,
  editionEntitlements: z.union([v1Entitlements, v2Entitlements]),
};

export type EditionEntitlements = Readonly<{ membershipSignet: boolean; freeLaunchTicket: boolean; privateBlend: boolean; cardCustomization: boolean }>;

/** Every perk as a boolean, whichever version recorded it (v1 has neither of the v2 perks). */
export function editionPerks(recorded: Readonly<{ membershipSignet: boolean; freeLaunchTicket: boolean }>
  & Readonly<{ privateBlend?: boolean; cardCustomization?: boolean }>): EditionEntitlements {
  return { membershipSignet: recorded.membershipSignet, freeLaunchTicket: recorded.freeLaunchTicket,
    privateBlend: recorded.privateBlend === true, cardCustomization: recorded.cardCustomization === true };
}

/** Today's rule for a published edition option and price: null when the option or price isn't the current rule's. */
export function resolveEditionRule(optionValue: string, priceKRW: number, maximumPerPerson?: number | null) {
  const kind = editionKind.safeParse(optionValue);
  if (!kind.success) return null;
  const rule = editionRuleV2[kind.data];
  if (priceKRW !== rule.priceKRW) return null;
  return {
    editionRuleVersion: CURRENT_EDITION_RULE_VERSION,
    editionKind: kind.data,
    maximumQuantity: rule.entitlements.membershipSignet ? MEMBERSHIP_ACCOUNT_LIMIT : maximumPerPerson ?? Number.MAX_SAFE_INTEGER,
    editionEntitlements: { ...rule.entitlements },
  } as const;
}

type EditionRuleFacts = z.infer<z.ZodObject<typeof editionRuleFacts>>;

/** A recorded quote, snapshot or receipt matches the rule version it names: price, kind set and the exact perk shape. */
export function matchesRecordedEditionRule(facts: EditionRuleFacts & { unitAmount: number }) {
  const included = facts.editionEntitlements;
  if ((facts.editionRuleVersion !== 3 || included.membershipSignet) && facts.maximumQuantity !== 1) return false;
  if (facts.editionRuleVersion === 1) {
    const kind = v1Kind.safeParse(facts.editionKind);
    if (!kind.success || "privateBlend" in included || "cardCustomization" in included) return false;
    const rule = editionRuleV1[kind.data];
    return facts.unitAmount === rule.priceKRW &&
      included.membershipSignet === rule.bundle && included.freeLaunchTicket === rule.bundle;
  }
  const rule = editionRuleV2[facts.editionKind];
  if (!("privateBlend" in included) || !("cardCustomization" in included)) return false;
  return facts.unitAmount === rule.priceKRW &&
    included.membershipSignet === rule.entitlements.membershipSignet &&
    included.freeLaunchTicket === rule.entitlements.freeLaunchTicket &&
    included.privateBlend === rule.entitlements.privateBlend &&
    included.cardCustomization === rule.entitlements.cardCustomization;
}
