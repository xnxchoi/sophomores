import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import { editionRuleFacts, matchesRecordedEditionRule, resolveEditionRule } from "../../../src/lib/commerce/edition-rules";
import { reservePurchase } from "../../../src/lib/commerce/reservations";
import { productionEditions } from "../../../scripts/production/edition-seed";
import { commerceStorageFake, saleSeed } from "../domain/storage-fake";

// Owner, 30 Nov: the Edition I line-up. New offers are quoted under rule v2; v1 orders keep validating, unchanged.
test("rule v2 prices and perks for the line-up, while v1 records keep their own rule", () => {
  const perks = (privateBlend: boolean, cardCustomization: boolean, bundle = true) =>
    ({ membershipSignet: bundle, freeLaunchTicket: bundle, privateBlend, cardCustomization });
  const lineUp = [["book-only", 35_000, perks(false, false, false)], ["personal", 82_000, perks(false, false)],
    ["privee", 189_000, perks(true, false)], ["premium", 329_000, perks(false, false)], ["sur-mesure", 399_000, perks(false, true)]] as const;
  for (const [kind, price, included] of lineUp) {
    const rule = resolveEditionRule(kind, price, 1);
    assert.deepEqual(rule, { editionRuleVersion: 3, editionKind: kind, maximumQuantity: 1, editionEntitlements: included });
    assert.equal(resolveEditionRule(kind, price + 1), null, kind + " at any other price is not the rule");
    assert.equal(matchesRecordedEditionRule({ ...rule!, unitAmount: price }), true);
  }
  // The seed sells exactly the rule's prices.
  for (const edition of productionEditions) assert.ok(resolveEditionRule(edition.kind, edition.priceKRW), edition.kind);

  const v1 = { editionRuleVersion: 1, editionKind: "personal", maximumQuantity: 1, unitAmount: 82_000,
    editionEntitlements: { membershipSignet: true, freeLaunchTicket: true } } as const;
  assert.equal(matchesRecordedEditionRule(v1), true);
  assert.equal(matchesRecordedEditionRule({ ...v1, editionEntitlements: perks(false, false) }), false, "v1 never carries v2 perks");
  assert.equal(matchesRecordedEditionRule({ ...v1, editionKind: "privee", unitAmount: 189_000 }), false, "privée is not a v1 edition");
  assert.equal(matchesRecordedEditionRule({ ...v1, editionRuleVersion: 2 }), false, "v2 records all four perks");
  assert.equal(matchesRecordedEditionRule({ ...v1, editionRuleVersion: 2, editionKind: "privee", unitAmount: 189_000,
    editionEntitlements: perks(false, false) }), false, "privée without its blend is not the rule");
  // A recorded v1 order parses to the same keys in the same order, so its snapshot hash does not move.
  const facts = z.object(editionRuleFacts).parse(v1);
  assert.equal(JSON.stringify(facts.editionEntitlements), JSON.stringify(v1.editionEntitlements));
});

test("édition privée's stock of 10 caps its sales: the eleventh buyer is refused before any counter moves", async () => {
  const privee = productionEditions.find((edition) => edition.kind === "privee");
  assert.equal(privee?.stock, 10);
  // Admission capacity (50, the launch event's) is not the limit here; the edition's own stock is.
  const fake = commerceStorageFake(saleSeed(privee.stock, 50));
  const purchase = { productID: "p", releaseID: "membership" as const, accountLimit: 1, eventID: "e", snapshotHash: "a".repeat(64), quantity: 1 };
  for (let buyer = 1; buyer <= 10; buyer++) {
    await fake.transaction({}, (req) => reservePurchase({ req, ...purchase, customerID: "buyer-" + buyer, attemptID: "attempt-" + buyer }));
  }
  await assert.rejects(fake.transaction({}, (req) => reservePurchase({ req, ...purchase, customerID: "buyer-11", attemptID: "attempt-11" })),
    /Insufficient product/);
  assert.equal(fake.rows.products[0].reservedQuantity, 10);
  assert.equal(fake.rows["commerce-events"][0].reservedQuantity, 10);
});
