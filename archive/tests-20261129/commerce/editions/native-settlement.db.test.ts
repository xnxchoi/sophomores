import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import { proofTargets } from "../../support/proof-ports.mjs";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}

test("E2: native-edition settlement persists frozen rules and fences Signet per account", {
  skip: process.env.NATIVE_EDITION_DATABASE_TESTS !== "1", timeout: 220_000,
}, async (t) => {
  const target = { container: process.env.NATIVE_EDITION_PROOF_CONTAINER ?? "", runLabel: process.env.NATIVE_EDITION_PROOF_RUN ?? "",
    port: proofTargets.nativeEdition.port, database: proofTargets.nativeEdition.database };
  assert.match(target.container, /^sphmrs-native-edition-[a-f0-9-]{36}$/);
  assert.match(target.runLabel, /^[a-f0-9-]{36}$/);
  const { openProofDatabase, isolateTransport, publishFixtureCatalogue, seedAttempt, nativeSession,
    providerConfig, seedConfiguredAttempt } = await import("../core/payment-postgres-fixture");
  const { editions, seedMember, seedEvent, seedNativeCart, prepare, settle, settleOne, readResult, orders, effects,
    eventCapacity, eventWriteStamp, corruptVersion } = await import("./native-settlement-fixture");
  const { loadCommerceEditionOffer } = await import("../../../src/lib/commerce/editions");
  const { nativePurchaseSnapshotSchema } = await import("../../../src/lib/commerce/native-edition-receipt");
  const { createLocalReq } = await import("payload");
  const { sql } = await import("@payloadcms/db-postgres");
  const { inCommerceTransaction, inPaymentTransaction } = await import("../../../src/lib/commerce/_shared/transaction");
  const { refundPolicy, refundTerms } = await import("../../../src/lib/commerce/refund-policy");
  const { up, down } = await import("../../../src/payload/migrations/20261122_160100_native_edition_settlement");
  const { down: downTicketTargets } = await import("../../../src/payload/migrations/20261123_040000_event_ticket_targets");
  isolateTransport(t, target.port);
  const { payload, pool, control, close, version } = await openProofDatabase(true, new Set(), target, {
    cartAuthorizer: async req => {
      assert.equal(req.user?.collection, "users");
      return String(req.user.id);
    },
  });
  t.after(close);
  t.diagnostic(`PostgreSQL ${version}; hosted payment, Unlock and NFC are stubs per ADR-0033; no issuance`);
  const migrate = async (apply: typeof up) => {
    const req = await createLocalReq({}, payload);
    await inPaymentTransaction(req, async () => apply({ db: await nativeSession(req), payload, req }));
  };
  const editionColumns = () => control.query(`SELECT table_name, column_name, is_nullable
    FROM information_schema.columns WHERE table_schema = 'public' AND (
      (table_name = 'commerce_reservations' AND column_name = 'event_id') OR
      (table_name IN ('carts_items', 'orders_items', 'transactions_items') AND column_name = 'variant_id'))
    ORDER BY table_name, column_name`).then(({ rows }) => rows);
  await t.test("empty DOWN and additive UP round-trip the isolated schema before settlement", async () => {
    const afterPush = await editionColumns();
    assert.equal(afterPush.length, 4);
    assert.ok(afterPush.every(row => row.is_nullable === "YES"));
    await migrate(down);
    assert.deepEqual(await editionColumns(), [
      { table_name: "commerce_reservations", column_name: "event_id", is_nullable: "NO" },
    ]);
    await migrate(up);
    assert.deepEqual(await editionColumns(), afterPush);
  });
  await t.test("the combined migration leaves Home Entry and the nullable cart marker in place", async () => {
    const { migrations } = await import("../../../src/payload/migrations");
    const guestCart = migrations.findIndex(({ name }) => name === "20261124_121000_shared_guest_cart_kind");
    assert.ok(guestCart > 0);
    const [cart, home] = migrations.slice(guestCart);
    assert.equal(migrations[guestCart + 1]?.name, "20261124_130000_home_entry");
    const columns = async () => (await control.query(`SELECT table_name, column_name, is_nullable
      FROM information_schema.columns WHERE table_schema = 'public' AND (
        (table_name = 'carts_items' AND column_name = 'ticket_kind') OR
        (table_name = 'home_entry' AND column_name = 'warp_start') OR
        (table_name = 'home_entry_entry_links' AND column_name = 'code'))
      ORDER BY table_name`)).rows;
    const cartColumn = { table_name: "carts_items", column_name: "ticket_kind", is_nullable: "YES" };
    const homeColumns = [
      { table_name: "home_entry", column_name: "warp_start", is_nullable: "YES" },
      { table_name: "home_entry_entry_links", column_name: "code", is_nullable: "NO" },
    ];
    await migrate(cart.down); // The shared fixture pushes the cart schema but has no Home Entry global.
    assert.deepEqual(await columns(), []);
    await migrate(cart.up);
    await migrate(home.up);
    assert.deepEqual(await columns(), [cartColumn, ...homeColumns]);
    await migrate(cart.down);
    assert.deepEqual(await columns(), homeColumns);
    await migrate(cart.up); // On current main Home Entry has already run.
    assert.deepEqual(await columns(), [cartColumn, ...homeColumns]);
  });
  await t.test("the product maximum migration is nullable on products and draft versions", async () => {
    const maximum = await import("../../../src/payload/migrations/20261127_033000_product_maximum_per_person");
    const columns = async () => (await control.query(`SELECT table_name, column_name, is_nullable
      FROM information_schema.columns WHERE table_schema = 'public' AND (
        (table_name = 'products' AND column_name = 'maximum_per_person') OR
        (table_name = '_products_v' AND column_name = 'version_maximum_per_person'))
      ORDER BY table_name`)).rows;
    await migrate(maximum.down);
    assert.deepEqual(await columns(), []);
    await migrate(maximum.up);
    assert.deepEqual(await columns(), [
      { table_name: "_products_v", column_name: "version_maximum_per_person", is_nullable: "YES" },
      { table_name: "products", column_name: "maximum_per_person", is_nullable: "YES" },
    ]);
  });
  await publishFixtureCatalogue(payload);
  await t.test("an already-prepared legacy payment settles through the same installed plugin and owned PG fixture", async () => {
    const donor = await seedAttempt(payload);
    await settleOne(payload, { ...donor, paymentID: donor.transactionID.replaceAll("-", ""), total: 13_000 });
    assert.equal((await orders(control, donor.transactionID)).length, 1);
  });

  await t.test("shared event: one Member and two Guest seats, two Guest slots per sponsor, and one final token mapping", async (shared) => {
    const { randomUUID } = await import("node:crypto");
    const { z } = await import("zod");
    const { seedCheckoutCart, initiateThroughEndpoint } = await import("../core/payment-postgres-fixture");
    const { up: upBinding, down: downBinding } = await import("../../../src/payload/migrations/20261124_120000_shared_event_ticket_binding");
    const { accountAllowanceAdmits, reservePurchase } = await import("../../../src/lib/commerce/reservations");
    const { withCommerceWrite } = await import("../../../src/lib/commerce/access");
    const { doorTicketLabelEndpoint } = await import("../../../src/lib/commerce/keys/door-ticket-label");
    await migrate(downBinding);
    await migrate(upBinding);
    const member = await seedMember(payload);
    const guest = await seedCheckoutCart(payload, { user: member, customerID: z.uuid().parse(member.id) as ReturnType<typeof randomUUID> });
    const eventID = guest.eventID;
    const setGuestMaximum = (maximumPerPerson: number | null) => payload.update({
      collection: "products", id: guest.productID, draft: false, overrideAccess: true, data: { maximumPerPerson },
    });
    // The refund terms a guest quote shows beside Pay, as the page derives them (Review-B r3: the server re-derives them).
    const guestTerms = async () => refundTerms(refundPolicy({ version: 3, kind: "guest-ticket-v1", eventID }),
      (await payload.findByID({ collection: "commerce-events", id: eventID, depth: 0, overrideAccess: true }) as { partIStartsAt?: unknown }).partIStartsAt);
    const lock = "0x" + "b".repeat(40);
    const ticketTarget = { chainID: 137, lock, mode: "shared" as const };
    const priorEvent = process.env.UNLOCK_SHARED_TICKET_EVENT_ID;
    const priorGuestProduct = process.env.UNLOCK_SHARED_TICKET_GUEST_PRODUCT_ID;
    const priorSignet = process.env.MEMBER_WALLET_LOCK_ADDRESS;
    const priorChain = process.env.MEMBER_WALLET_CHAIN_ID;
    const priorOwner = process.env.MEMBER_WALLET_OWNER_ADDRESS;
    const priorOrigin = process.env.NEXT_PUBLIC_SERVER_URL;
    try {
      process.env.UNLOCK_SHARED_TICKET_EVENT_ID = eventID;
      process.env.UNLOCK_SHARED_TICKET_GUEST_PRODUCT_ID = guest.productID;
      process.env.MEMBER_WALLET_LOCK_ADDRESS = "0x" + "a".repeat(40);
      process.env.MEMBER_WALLET_CHAIN_ID = "84532";
      process.env.MEMBER_WALLET_OWNER_ADDRESS = "0x" + "c".repeat(40);
      process.env.NEXT_PUBLIC_SERVER_URL = "http://localhost:3000";
      await payload.update({ collection: "commerce-events" as never, id: eventID, overrideAccess: true, data: {
        checkInAuthority: "unlock-events", capacity: 4, transportCapacity: 4,
        unlockTicketConfiguration: { version: 1, mode: "shared", chainID: 137, eventLock: lock, guestProductID: guest.productID },
      } as never });
      const memberCart = await seedNativeCart(payload, member, editions[1], eventID);
      for (const chain of ["84532", "137"]) {
        process.env.MEMBER_WALLET_CHAIN_ID = chain;
        if (chain === "137") delete process.env.MEMBER_WALLET_OWNER_ADDRESS;
        await assert.rejects(prepare(payload, memberCart));
        await assert.rejects(initiateThroughEndpoint(payload, member, { cartID: guest.cartID, shippingAddress: guest.shippingAddress }));
        assert.deepEqual((await control.query(
          "SELECT id FROM transactions WHERE cart_id IN ($1,$2)", [memberCart.cartID, guest.cartID])).rows, []);
        assert.deepEqual((await control.query(
          "SELECT reserved_quantity::int, committed_quantity::int FROM commerce_events WHERE id=$1", [eventID])).rows,
        [{ reserved_quantity: 0, committed_quantity: 0 }]);
      }
      process.env.MEMBER_WALLET_OWNER_ADDRESS = "0x" + "c".repeat(40);
      await assert.rejects(initiateThroughEndpoint(payload, member, {
        cartID: guest.cartID, shippingAddress: guest.shippingAddress, guestQuote: { productID: guest.productID, quantity: 1, totalAmount: 10_000, refundTerms: await guestTerms() },
      }), /initiate answered (403|500)/);
      assert.deepEqual((await control.query("SELECT id FROM transactions WHERE cart_id=$1", [guest.cartID])).rows, []);
      assert.deepEqual((await control.query(
        "SELECT reserved_quantity::int, committed_quantity::int FROM commerce_events WHERE id=$1", [eventID])).rows,
      [{ reserved_quantity: 0, committed_quantity: 0 }]);
      const m = await prepare(payload, memberCart);
      await settleOne(payload, m);
      const priorConsent = process.env.UNLOCK_TICKET_EMAIL_CONSENT_ENABLED;
      shared.after(() => {
        if (priorConsent === undefined) delete process.env.UNLOCK_TICKET_EMAIL_CONSENT_ENABLED;
        else process.env.UNLOCK_TICKET_EMAIL_CONSENT_ENABLED = priorConsent;
      });
      delete process.env.UNLOCK_TICKET_EMAIL_CONSENT_ENABLED;
      const g = await initiateThroughEndpoint(payload, member, {
        cartID: guest.cartID, shippingAddress: guest.shippingAddress,
        guestQuote: { productID: guest.productID, quantity: 1, totalAmount: 10_000, refundTerms: await guestTerms() },
        ticketEmailConsent: "unlock-ticket-email-v1",
      }) as { transactionID: ReturnType<typeof randomUUID>; paymentID: string };
      const withoutConsent = await payload.findByID({ collection: "transactions", id: g.transactionID, overrideAccess: true, depth: 0 });
      assert.equal((withoutConsent.portone.snapshot as Record<string, unknown>).ticketEmailConsent, undefined);
      await settleOne(payload, { ...guest, ...g, total: 10_000 });

      const req = await createLocalReq({ user: member }, payload);
      const reservation = (attemptID: string, req: import("payload").PayloadRequest) => withCommerceWrite(req, () => reservePurchase({
        req, attemptID, customerID: String(member.id), productID: guest.productID, releaseID: guest.productID,
        eventID, quantity: 1, accountLimit: 2, ticketTarget, snapshotHash: "a".repeat(64),
      }));
      await shared.test("the locked Guest product maximum includes paid units", async () => {
        const attemptID = randomUUID();
        await setGuestMaximum(1);
        try {
          // One already paid plus one new unit fits the historical ceiling of two, but not the configured maximum.
          await assert.rejects(inCommerceTransaction(req, () => reservation(attemptID, req)), /Guest ticket product limit exceeded/);
          assert.deepEqual((await control.query("SELECT id FROM commerce_reservations WHERE attempt_i_d=$1", [attemptID])).rows, []);
        } finally {
          await setGuestMaximum(null);
        }
      });
      const holder = deferred<number>(), waiter = deferred<number>(), release = deferred<void>();
      const second = randomUUID(), third = randomUUID();
      const winning = inCommerceTransaction(req, async () => {
        const session = await nativeSession(req);
        const { rows } = await session.execute(sql`SELECT pg_backend_pid() AS pid`);
        await reservation(second, req);
        holder.resolve(Number(rows[0].pid));
        await release.promise;
      });
      let losing: Promise<PromiseSettledResult<unknown>[]> | undefined;
      try {
        const holderPID = await Promise.race([holder.promise, winning.then(() => { throw new Error("winner missed barrier"); })]);
        const nextReq = await createLocalReq({ user: member }, payload);
        losing = Promise.allSettled([inCommerceTransaction(nextReq, async () => {
          const session = await nativeSession(nextReq);
          const { rows } = await session.execute(sql`SELECT pg_backend_pid() AS pid`);
          waiter.resolve(Number(rows[0].pid));
          return reservation(third, nextReq);
        })]);
        const waiterPID = await Promise.race([waiter.promise, losing.then(() => { throw new Error("loser missed barrier"); })]);
        let waiting = false;
        for (let i = 0; i < 60; i++) {
          const { rowCount } = await control.query("SELECT 1 FROM pg_locks WHERE pid=$1 AND locktype='advisory' AND NOT granted AND $2 = ANY(pg_blocking_pids(pid))", [waiterPID, holderPID]);
          if (rowCount) { waiting = true; break; }
          await delay(25);
        }
        assert.equal(waiting, true);
      } finally {
        release.resolve();
        await Promise.allSettled(losing ? [winning, losing] : [winning]);
      }
      await winning;
      assert.ok(losing);
      const [result] = await losing;
      assert.equal(result.status, "rejected");
      if (result.status === "rejected") assert.match(String(result.reason), /allowance exceeded/);
      await payload.update({ collection: "commerce-events" as never, id: eventID, overrideAccess: true,
        data: { capacity: 3, transportCapacity: 3 } as never });
      const other = await seedMember(payload);
      await payload.update({ collection: "users", id: other.id, overrideAccess: true, data: { membershipStatus: "approved" } });
      const otherReq = await createLocalReq({ user: other }, payload);
      await assert.rejects(inCommerceTransaction(otherReq, () => withCommerceWrite(otherReq, () => reservePurchase({
        req: otherReq, attemptID: randomUUID(), customerID: String(other.id), productID: guest.productID, releaseID: guest.productID,
        eventID, quantity: 1, accountLimit: 2, ticketTarget, snapshotHash: "b".repeat(64),
      }))), /Insufficient product or guaranteed admission capacity/);
      const state = await control.query(`SELECT e.reserved_quantity::int AS reserved, e.committed_quantity::int AS paid,
        a.reserved_quantity::int AS guest_reserved, a.paid_quantity::int AS guest_paid FROM commerce_events e
        JOIN commerce_allowances a ON a.release_i_d=$2 AND a.customer_id=$3 WHERE e.id=$1`,
      [eventID, `guest:${eventID}`, member.id]);
      assert.deepEqual(state.rows, [{ reserved: 1, paid: 2, guest_reserved: 1, guest_paid: 1 }]);
      const grants = await control.query(`SELECT k.id, k.purpose, a.ticket_tier FROM commerce_key_grant_intents k
        JOIN commerce_admissions a ON a.id=k.entitlement_id WHERE a.event_id=$1 ORDER BY a.ticket_tier, k.purpose`, [eventID]);
      assert.deepEqual(grants.rows.map(({ purpose, ticket_tier }) => [purpose, ticket_tier]),
        [["primary", "guest"], ["primary", "member"], ["member-event", "member"]]);
      const hash = "0x" + "c".repeat(64);
      const target = { chainID: 137, lock, recipient: "0x" + "e".repeat(40), ticketMode: "shared", ticketTier: "guest" };
      const tokenKey = `137:${lock}:7`;
      // Stand in for a settled chain receipt; use the actual database index and read endpoint.
      await control.query(`UPDATE commerce_key_grant_intents SET state='granted', token_i_d='7', ticket_token_key=$2,
        settled_tx_hash=$3, granted_at=now(), target=$4 WHERE id=$1`, [grants.rows[0].id, tokenKey, hash, target]);
      await assert.rejects(control.query("UPDATE commerce_key_grant_intents SET ticket_token_key=$1 WHERE id=$2",
        [tokenKey, grants.rows[2].id]), { code: "23505" });
      const read = async (user: unknown, tokenID = "7", requestedLock = lock) => doorTicketLabelEndpoint.handler({
        method: "GET", url: "http://localhost:3000/api/commerce/events/lookup",
        headers: new Headers({ "sec-fetch-site": "same-origin" }),
        routeParams: { eventID, lock: requestedLock, tokenID }, payload, context: {}, user,
      } as unknown as import("payload").PayloadRequest);
      const staff = { collection: "admins", _strategy: "staff-better-auth", role: "staff", id: randomUUID() };
      const response = await read(staff);
      assert.equal(response.status, 200);
      assert.match(response.headers.get("cache-control") ?? "", /private, no-store/);
      const label = await response.json();
      assert.deepEqual(Object.keys(label).sort(), ["sponsorRef", "tier"]);
      assert.equal(label.tier, "guest");
      assert.match(label.sponsorRef, /^[a-f0-9]{24}$/);
      assert.equal((await read(member)).status, 404);
      assert.equal((await read(null)).status, 404);
      assert.deepEqual(await (await read(staff, "8")).json(), { tier: null });
      await control.query("UPDATE commerce_key_grant_intents SET cancel_requested=true WHERE id=$1", [grants.rows[0].id]);
      assert.deepEqual(await (await read(staff)).json(), { tier: null });
      // Fixture: the Signet cancellation and allowance release are already
      // verified; the Member Event entitlement independently remains live.
      await control.query("UPDATE commerce_allowances SET paid_quantity=0 WHERE customer_id=$1 AND release_i_d='membership'", [member.id]);
      const repurchase = await seedCheckoutCart(payload, { user: member, customerID: guest.customerID });
      const readAllowance = async () => accountAllowanceAdmits(await createLocalReq({ user: member }, payload), {
        customerID: guest.customerID, productID: repurchase.productID, eventID: repurchase.eventID, quantity: 1, accountLimit: 1,
      });
      assert.equal(await readAllowance(), false, "the live Signet itself still blocks repurchase");
      await control.query("UPDATE commerce_key_grant_intents SET state='cancelled' WHERE id=$1", [grants.rows[1].id]);
      assert.equal(await readAllowance(), true, "a live Member Event intent and a Guest intent are not Signet holds");
      await assert.rejects(initiateThroughEndpoint(payload, member, { cartID: repurchase.cartID, shippingAddress: repurchase.shippingAddress }));
      await control.query("UPDATE commerce_key_grant_intents SET target=jsonb_set(target, '{ticketTier}', to_jsonb($2::text)) WHERE id=$1", [grants.rows[2].id, "guest"]);
      await assert.rejects(readAllowance, /Member Event grant identity is inconsistent/);
      await assert.rejects(migrate(downBinding), /Cannot drop shared event ticket evidence|Failed query/);

      await shared.test("a typed two-Guest line survives a cart save and reload and initiates at the canonical price", async (proof) => {
        const { down: downCartKind } = await import("../../../src/payload/migrations/20261124_121000_shared_guest_cart_kind");
        await payload.update({ collection: "commerce-events" as never, id: eventID, overrideAccess: true,
          data: { capacity: 5, transportCapacity: 5 } as never });
        const sponsor = await seedMember(payload);
        const sponsorReq = await createLocalReq({ user: sponsor }, payload);
        const line = { product: guest.productID, quantity: 2, ticketKind: "shared-event-guest" };
        const save = () => payload.create({
          collection: "carts", req: sponsorReq, overrideAccess: false, depth: 0, data: { items: [line], currency: "KRW" },
        });
        process.env.UNLOCK_SHARED_TICKET_GUEST_PRODUCT_ID = guest.productID;
        delete process.env.UNLOCK_SHARED_TICKET_EVENT_ID;
        await assert.rejects(save(), /one unit/i);
        process.env.UNLOCK_SHARED_TICKET_EVENT_ID = eventID;
        process.env.UNLOCK_SHARED_TICKET_GUEST_PRODUCT_ID = randomUUID();
        await assert.rejects(save(), /one unit/i);
        process.env.UNLOCK_SHARED_TICKET_GUEST_PRODUCT_ID = guest.productID;
        await assert.rejects(save(), /Guest Tickets require approved membership/);
        await payload.update({ collection: "users", id: sponsor.id, overrideAccess: true, data: { membershipStatus: "approved" } });
        const saved = await save();
        const reloaded = await payload.findByID({ collection: "carts", id: saved.id, depth: 0, overrideAccess: true });
        assert.equal(reloaded.items?.[0]?.ticketKind, line.ticketKind);
        assert.equal(reloaded.items?.[0]?.quantity, 2);
        const editionLine = { product: memberCart.productID, quantity: 1 };
        for (const items of [[line, editionLine], [editionLine, line]]) {
          await assert.rejects(payload.update({
            collection: "carts", id: saved.id, req: await createLocalReq({ user: sponsor }, payload), overrideAccess: false, depth: 0,
            data: { items },
          }), /cart-refusal:guest-ticket-alone/);
        }
        await assert.rejects(payload.update({
          collection: "carts", id: saved.id, req: await createLocalReq({ user: sponsor }, payload), overrideAccess: false, depth: 0,
          data: { items: [{ ...line, quantity: 3 }] },
        }), /Only two Guest Tickets per purchase/);
        process.env.UNLOCK_TICKET_EMAIL_CONSENT_ENABLED = "1";
        const checkout = { cartID: reloaded.id, shippingAddress: guest.shippingAddress };
        for (const guestQuote of [
          { productID: guest.productID, quantity: 1, totalAmount: 10_000, refundTerms: await guestTerms() },
          { productID: guest.productID, quantity: 2, totalAmount: 18_000, refundTerms: await guestTerms() },
          { productID: randomUUID(), quantity: 2, totalAmount: 20_000, refundTerms: await guestTerms() },
          undefined,
        ]) {
          assert.deepEqual(await initiateThroughEndpoint(payload, sponsor, { ...checkout, guestQuote }), { message: "Guest quote changed", outcome: "guest-quote-changed" });
          assert.deepEqual((await control.query("SELECT id FROM transactions WHERE cart_id=$1", [reloaded.id])).rows, []);
          assert.deepEqual((await control.query("SELECT id FROM commerce_reservations WHERE customer_id=$1", [sponsor.id])).rows, []);
        }
        // Stale refund terms (the page showed other terms than apply now): nothing is written, and the answer carries the
        // current terms for the page to show before a new press (Review-B r3).
        assert.deepEqual(await initiateThroughEndpoint(payload, sponsor, { ...checkout,
          guestQuote: { productID: guest.productID, quantity: 2, totalAmount: 20_000, refundTerms: { kind: "refundable" } } }),
          { message: "Guest quote changed", outcome: "guest-quote-changed", refundTerms: await guestTerms() });
        assert.deepEqual((await control.query("SELECT id FROM transactions WHERE cart_id=$1", [reloaded.id])).rows, []);
        await proof.test("a saved Guest cart cannot prepare after the product maximum falls below its quantity", async () => {
          const quote = { productID: guest.productID, quantity: 2, totalAmount: 20_000, refundTerms: await guestTerms() };
          const pay = () => initiateThroughEndpoint(payload, sponsor, { ...checkout, guestQuote: quote });
          const assertNoPreparation = async () => {
            assert.deepEqual((await control.query("SELECT id FROM transactions WHERE cart_id=$1", [reloaded.id])).rows, []);
            assert.deepEqual((await control.query("SELECT id FROM commerce_reservations WHERE customer_id=$1", [sponsor.id])).rows, []);
          };
          await setGuestMaximum(1);
          try {
            await assert.rejects(pay(), /initiate answered 500/);
            await assertNoPreparation();
          } finally {
            await setGuestMaximum(null);
          }
          // Edit after catalogue preflight when Pay reads refund terms: the locked reservation must detect this
          // change and roll back the new attempt.
          const hooks = payload.collections["commerce-events"].config.hooks;
          let changed = false;
          const lowerAfterPreflight = async ({ doc }: { doc: Record<string, unknown> }) => {
            if (!changed && "partIStartsAt" in doc && !("name" in doc)) {
              changed = true;
              await setGuestMaximum(1);
            }
            return doc;
          };
          hooks.afterRead.push(lowerAfterPreflight as never);
          try {
            await assert.rejects(pay(), /initiate answered 500/);
            assert.equal(changed, true, "The cap changed after catalogue preflight");
            await assertNoPreparation();
          } finally {
            hooks.afterRead.splice(hooks.afterRead.indexOf(lowerAfterPreflight as never), 1);
            await setGuestMaximum(null);
          }
          const saveQuantity = async (quantity: number) => payload.update({
            collection: "carts", id: saved.id, req: await createLocalReq({ user: sponsor }, payload), overrideAccess: false, depth: 0,
            data: { items: [{ ...line, quantity }] },
          });
          await setGuestMaximum(1);
          try {
            assert.equal((await saveQuantity(1)).items?.[0]?.quantity, 1);
            await assert.rejects(saveQuantity(2), /cart-refusal:product-limit-reached/);
          } finally {
            await setGuestMaximum(null);
            await saveQuantity(2);
          }
        });
        // The event's start is edited while this Pay is in flight, after the fast check has passed (a committed edit on
        // another connection, made from the fast check's own read): the check under the event lock sees the new start and
        // the whole preparation rolls back. No attempt, no reservation, every counter as it was (Review-B r4).
        const counters = async () => ({
          event: (await control.query("SELECT reserved_quantity::int, committed_quantity::int FROM commerce_events WHERE id=$1", [eventID])).rows,
          product: (await control.query("SELECT reserved_quantity::int FROM products WHERE id=$1", [guest.productID])).rows,
          allowances: (await control.query("SELECT release_i_d, reserved_quantity::int, paid_quantity::int FROM commerce_allowances WHERE customer_id=$1 ORDER BY release_i_d", [sponsor.id])).rows,
        });
        const before = await counters();
        const shown = await guestTerms();
        const original = (await control.query("SELECT part_i_starts_at FROM commerce_events WHERE id=$1", [eventID])).rows[0].part_i_starts_at as Date;
        const moved = new Date(original.getTime() + 24 * 60 * 60 * 1000);
        const hooks = payload.collections["commerce-events"].config.hooks;
        let edited = false;
        // Fires on the fast check's own read (it selects only the start), after that read returned the old start.
        let fastCheckSaw: unknown;
        const editDuringRead = async ({ doc }: { doc: Record<string, unknown> }) => {
          if (!edited && "partIStartsAt" in doc && !("name" in doc)) {
            edited = true; fastCheckSaw = doc.partIStartsAt;
            await control.query("UPDATE commerce_events SET part_i_starts_at=$2 WHERE id=$1", [eventID, moved]);
          }
          return doc;
        };
        hooks.afterRead.push(editDuringRead as never);
        try {
          const raced = await initiateThroughEndpoint(payload, sponsor, { ...checkout,
            guestQuote: { productID: guest.productID, quantity: 2, totalAmount: 20_000, refundTerms: shown } });
          assert.equal(edited, true);
          // The fast check saw the old start, so it passed; only the check under the event lock could refuse.
          assert.equal(new Date(String(fastCheckSaw)).getTime(), original.getTime());
          const now = await guestTerms();
          assert.notDeepEqual(now, shown);
          assert.deepEqual(raced, { message: "Guest quote changed", outcome: "guest-quote-changed", refundTerms: now });
        } finally {
          hooks.afterRead.splice(hooks.afterRead.indexOf(editDuringRead as never), 1);
          await control.query("UPDATE commerce_events SET part_i_starts_at=$2 WHERE id=$1", [eventID, original]);
        }
        assert.deepEqual((await control.query("SELECT id FROM transactions WHERE cart_id=$1", [reloaded.id])).rows, []);
        assert.deepEqual((await control.query("SELECT id FROM commerce_reservations WHERE customer_id=$1", [sponsor.id])).rows, []);
        assert.deepEqual(await counters(), before);
        const attempt = await initiateThroughEndpoint(payload, sponsor, { ...checkout,
          guestQuote: { productID: guest.productID, quantity: 2, totalAmount: 20_000, refundTerms: await guestTerms() },
          ticketEmailConsent: "unlock-ticket-email-v1" }) as { transactionID: string };
        const stored = await payload.findByID({ collection: "transactions", id: attempt.transactionID, overrideAccess: true, depth: 0 });
        assert.equal((stored.portone.snapshot as Record<string, unknown>).ticketEmailConsent, undefined, "legacy opt-in cannot change the paid snapshot");
        assert.equal((stored.portone.snapshot as Record<string, unknown>).email, undefined);
        const charge = await control.query("SELECT amount::int FROM transactions WHERE id=$1", [attempt.transactionID]);
        assert.deepEqual(charge.rows, [{ amount: 20_000 }]);
        await assert.rejects(migrate(downCartKind), /Cannot drop persisted shared Guest cart markers|Failed query/);
      });

      await shared.test("switching Guest sales preserves both frozen targets and the same event capacity", async (proof) => {
        const { loadCommerceOffer } = await import("../../../src/lib/commerce/catalogue");
        const guestLock = "0x" + "f".repeat(40);
        const saleConfig = { version: 1, mode: "shared", chainID: 137, eventLock: lock, guestProductID: guest.productID, guestLock };
        const settings = { KEY_GRANT_POLYGON_EVENT_LOCKS: `${lock},${guestLock}`, UNLOCK_SEPARATE_GUEST_LOCK_ENABLED: "1" };
        for (const [key, value] of Object.entries(settings)) {
          const previous = process.env[key];
          proof.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key] = previous; });
          process.env[key] = value;
        }
        const configure = (config: object) => payload.update({ collection: "commerce-events" as never,
          id: eventID, overrideAccess: true, data: { unlockTicketConfiguration: config } as never });
        await assert.rejects(configure({ ...saleConfig, guestLock: "0x" + "A".repeat(40) }),
          /Guest lock must differ from Signet/);
        await configure(saleConfig);
        await assert.rejects(configure({ ...saleConfig, guestLock: "0x" + "d".repeat(40) }), /immutable/);
        await assert.rejects(configure({ ...saleConfig, guestLock: undefined }), /immutable/);
        const savedEvent = await payload.findByID({ collection: "commerce-events", id: eventID, depth: 0, overrideAccess: true });
        assert.deepEqual(savedEvent.unlockTicketConfiguration, saleConfig);
        const offer = () => loadCommerceOffer(payload, undefined, guest.productID);
        assert.equal((await offer())?.ticketTarget?.lock, guestLock);
        assert.equal((await offer())?.maximumQuantity, 2);
        assert.equal((await offer())?.availableQuantity, 0, "old reservations count against the same event");
        await payload.update({ collection: "commerce-events" as never, id: eventID, overrideAccess: true,
          data: { capacity: 7, transportCapacity: 7 } as never });
        const sponsor = await seedMember(payload);
        await payload.update({ collection: "users", id: sponsor.id, overrideAccess: true, data: { membershipStatus: "approved" } });
        const cart = await payload.create({ collection: "carts", req: await createLocalReq({ user: sponsor }, payload), overrideAccess: false,
          data: { items: [{ product: guest.productID, quantity: 1, ticketKind: "shared-event-guest" }], currency: "KRW" } });
        const prepared = await initiateThroughEndpoint(payload, sponsor, {
          cartID: cart.id, shippingAddress: guest.shippingAddress,
          guestQuote: { productID: guest.productID, quantity: 1, totalAmount: 10_000, refundTerms: await guestTerms() },
        }) as { transactionID: ReturnType<typeof randomUUID>; paymentID: string };
        delete process.env.UNLOCK_SEPARATE_GUEST_LOCK_ENABLED;
        assert.equal((await offer())?.ticketTarget?.lock, lock);
        await settleOne(payload, { ...guest, ...prepared, cartID: z.uuid().parse(cart.id) as ReturnType<typeof randomUUID>,
          customerID: z.uuid().parse(sponsor.id) as ReturnType<typeof randomUUID>, user: sponsor, total: 10_000 });
        const pins = await control.query(`SELECT a.ticket_target->>'lock' AS lock
          FROM commerce_admissions a WHERE a.transaction_id IN ($1,$2) ORDER BY a.ticket_target->>'lock'`, [g.transactionID, prepared.transactionID]);
        assert.deepEqual(pins.rows, [{ lock }, { lock: guestLock }]);

        // Reuse token ID 7 on a different lock, as two independent contracts can.
        const guestTokenKey = `137:${guestLock}:7`;
        const granted = await control.query(`UPDATE commerce_key_grant_intents k
          SET state='granted', token_i_d='7', ticket_token_key=$2, settled_tx_hash=$3, granted_at=now(), target=$4
          FROM commerce_admissions a WHERE a.id=k.entitlement_id AND a.transaction_id=$1`,
        [prepared.transactionID, guestTokenKey, hash, { ...target, lock: guestLock }]);
        assert.equal(granted.rowCount, 1);
        const guestLabel = await read(staff, "7", guestLock);
        assert.equal(guestLabel.status, 200, "frozen second-lock ticket remains readable with new second-lock sales off");
        assert.deepEqual(Object.keys(await guestLabel.clone().json()).sort(), ["sponsorRef", "tier"]);
        assert.equal((await guestLabel.json()).tier, "guest");
        assert.deepEqual(await (await read(staff, "7", lock)).json(), { tier: null }, "cancelled old-lock key stays unavailable");
        assert.equal((await read(staff, "7", process.env.MEMBER_WALLET_LOCK_ADDRESS)).status, 404);
        assert.equal((await read(sponsor, "7", guestLock)).status, 404);
      });
    } finally {
      for (const [key, value] of Object.entries({
        UNLOCK_SHARED_TICKET_EVENT_ID: priorEvent, UNLOCK_SHARED_TICKET_GUEST_PRODUCT_ID: priorGuestProduct,
        MEMBER_WALLET_LOCK_ADDRESS: priorSignet, NEXT_PUBLIC_SERVER_URL: priorOrigin,
        MEMBER_WALLET_CHAIN_ID: priorChain, MEMBER_WALLET_OWNER_ADDRESS: priorOwner,
      })) {
        if (value === undefined) delete process.env[key]; else process.env[key] = value;
      }
    }
  });

  const conf = { chainID: 137 as const, lock: "0x" + "b".repeat(40), memberLock: "0x" + "a".repeat(40) };
  await t.test("CMS cannot replace or remove a legacy Guest lock", async () => {
    const { eventID, productID } = await seedConfiguredAttempt(payload, undefined, conf);
    const configuration = { chainID: conf.chainID, memberLock: conf.memberLock, guestLock: conf.lock, guestProductID: productID };
    const configure = (config: object) => payload.update({ collection: "commerce-events" as never, id: eventID, overrideAccess: true,
      data: { unlockTicketConfiguration: config } as never });
    await assert.rejects(configure({ ...configuration, guestLock: "0x" + "d".repeat(40) }), /immutable/);
    await assert.rejects(configure({ ...configuration, guestLock: undefined }));
    const event = await payload.findByID({ collection: "commerce-events", id: eventID, depth: 0, overrideAccess: true });
    assert.equal(Reflect.get(event.unlockTicketConfiguration as object, "guestLock"), conf.lock);
  });
  async function guestAttempt() {
    const guest = await seedConfiguredAttempt(payload, undefined, conf);
    const { user, customerID, cartID, transactionID, snapshot } = guest;
    return { ...guest, attempt: { user, customerID, cartID, transactionID, paymentID: transactionID.replaceAll("-", ""), total: snapshot.totalAmount } };
  }
  const guestState = (guest: Awaited<ReturnType<typeof guestAttempt>>) => control.query(`SELECT
      t.status, t.order_id, c.purchased_at, p.inventory::int, p.reserved_quantity::int AS product_reserved,
      e.reserved_quantity::int AS event_reserved, e.committed_quantity::int AS event_committed,
      r.state AS reservation_state, r.order_id AS reservation_order, r.ticket_target AS reservation_target,
      a.reserved_quantity::int AS allowance_reserved, a.paid_quantity::int AS allowance_paid, u.membership_status
    FROM transactions t JOIN carts c ON c.id = t.cart_id
    JOIN commerce_reservations r ON r.attempt_i_d = t.id::text
    JOIN users u ON u.id = r.customer_id JOIN products p ON p.id = r.product_id
    JOIN commerce_events e ON e.id = r.event_id
    JOIN commerce_allowances a ON a.customer_id = u.id AND a.release_i_d = $2
    WHERE t.id = $1`, [guest.transactionID, `guest:${guest.eventID}`]).then(({ rows }) => {
    assert.equal(rows.length, 1);
    return rows[0];
  });

  await t.test("Guest settlement pins two buyer-owned admissions and replays without granting membership", async () => {
    const { attempt, ...guest } = await guestAttempt();
    await settleOne(payload, attempt);
    await settleOne(payload, attempt);
    const settled = await orders(control, guest.transactionID);
    assert.equal(settled.length, 1);
    const rows = await control.query(`SELECT a.ticket_tier, a.ticket_target, a.buyer_id, a.claimed_account_id, a.event_account_key,
        k.beneficiary_user_id, k.recipient_mode, k.state, u.membership_status
      FROM commerce_admissions a JOIN commerce_key_grant_intents k ON k.entitlement_id = a.id
      JOIN users u ON a.buyer_id = u.id
      WHERE a.transaction_id = $1 ORDER BY a.unit`, [guest.transactionID]);
    assert.deepEqual(rows.rows, Array.from({ length: 2 }, () => ({
      ticket_tier: "guest", ticket_target: { chainID: conf.chainID, lock: conf.lock }, buyer_id: guest.customerID,
      claimed_account_id: null, event_account_key: null, beneficiary_user_id: guest.customerID,
      recipient_mode: "member_safe", state: "awaiting_wallet", membership_status: "applicant",
    })));
  });

  await t.test("overlapping Guest confirmations cannot settle twice and replay one receipt", async () => {
    const guest = await guestAttempt();
    const before = await guestState(guest);
    const entered = deferred<void>();
    const release = deferred<void>();
    let paused = false;
    await delay(1100);
    const first = settle(payload, guest.attempt, async (collection) => {
      if (collection !== "commerce-key-grant-intents" || paused) return;
      paused = true;
      entered.resolve();
      await release.promise;
    });
    const watchdog = new AbortController();
    try {
      await Promise.race([
        entered.promise,
        first.then(() => assert.fail("First confirmation finished before its intent hook")),
        delay(8_000, undefined, { signal: watchdog.signal }).then(() => assert.fail("First intent hook was not reached")),
      ]);
      assert.deepEqual(await guestState(guest), before, "The independent observer cannot see uncommitted settlement");
      assert.deepEqual(await effects(control, guest.transactionID), { grants: [], tickets: [] });
      const duplicate = await settle(payload, guest.attempt);
      assert.equal(duplicate.status, 202);
      // The open settlement holds the attempt lock; the duplicate must not
      // enter a second financial transaction while that lock is held.
      assert.equal((await duplicate.json()).outcome, "busy");
    } finally {
      watchdog.abort();
      release.resolve();
      await Promise.allSettled([first]);
    }
    const completed = await first;
    assert.equal(completed.status, 200);
    const committed = await orders(control, guest.transactionID);
    assert.equal(committed.length, 1);
    const recorded = await effects(control, guest.transactionID);
    assert.equal(recorded.tickets.length, 2);
    assert.equal(recorded.grants.length, 2);
    const settledState = await guestState(guest);
    assert.ok(Number.isFinite(new Date(settledState.purchased_at).getTime()) && settledState.purchased_at != null);
    assert.deepEqual(settledState, {
      ...before, status: "succeeded", order_id: committed[0].id,
      purchased_at: settledState.purchased_at, inventory: before.inventory - 2,
      product_reserved: before.product_reserved - 2, event_reserved: before.event_reserved - 2,
      event_committed: before.event_committed + 2, reservation_state: "settled", reservation_order: committed[0].id,
      allowance_reserved: before.allowance_reserved - 2, allowance_paid: before.allowance_paid + 2,
    });
    const replay = await settle(payload, guest.attempt);
    assert.equal(replay.status, 200);
    assert.equal((await replay.json()).orderID, committed[0].id);
    assert.deepEqual(await orders(control, guest.transactionID), committed);
    assert.deepEqual(await effects(control, guest.transactionID), recorded);
  });

  await t.test("failure after the second Guest grant intent rolls back every settlement effect", async () => {
    const guest = await guestAttempt();
    const before = await guestState(guest);
    let intentWrites = 0;
    let staged: unknown;
    await delay(1100);
    const result = await settle(payload, guest.attempt, async (collection, req) => {
      if (collection !== "commerce-key-grant-intents" || ++intentWrites !== 2) return;
      const session = await nativeSession(req);
      const { rows } = await session.execute(sql`SELECT
        (SELECT count(*)::int FROM commerce_admissions WHERE transaction_id = ${guest.transactionID}::uuid) AS tickets,
        (SELECT count(*)::int FROM commerce_key_grant_intents WHERE payment_id = ${guest.transactionID}::uuid) AS intents`);
      staged = rows[0];
      throw new Error("Fixture fault after the second Guest intent");
    }).then((response) => ({ ok: response.ok }), () => ({ ok: false }));
    assert.equal(result.ok, false, "A failed transaction must not acknowledge settlement");
    assert.equal(intentWrites, 2);
    assert.deepEqual(staged, { tickets: 2, intents: 2 }, "The failure happened after real writes in the owned transaction");
    assert.deepEqual(await orders(control, guest.transactionID), []);
    assert.deepEqual(await effects(control, guest.transactionID), { grants: [], tickets: [] });
    assert.deepEqual(await guestState(guest), before);
    // The independent observer proves storage rollback, not an acknowledged
    // endpoint outcome. An immediate retry must respect the reconciliation fence.
    const retry = await settle(payload, guest.attempt);
    assert.equal(retry.status, 202);
    assert.ok(["ownership-unknown", "cooldown"].includes((await retry.json()).outcome));
    assert.deepEqual(await orders(control, guest.transactionID), []);
    assert.deepEqual(await effects(control, guest.transactionID), { grants: [], tickets: [] });
    assert.deepEqual(await guestState(guest), before);
  });

  await t.test("Guest target DOWN refuses recorded ticket data without removing columns or changing rows", async () => {
    const guest = await guestAttempt();
    await settleOne(payload, guest.attempt);
    const stored = () => control.query(`SELECT
        (SELECT jsonb_build_array(check_in_authority, unlock_ticket_configuration) FROM commerce_events WHERE id = $1) AS event,
        (SELECT ticket_target FROM commerce_reservations WHERE attempt_i_d = $2::text) AS reservation,
        (SELECT jsonb_agg(jsonb_build_array(id, ticket_tier, ticket_target) ORDER BY unit)
          FROM commerce_admissions WHERE transaction_id = $2::uuid) AS tickets`,
      [guest.eventID, guest.transactionID]).then(({ rows }) => rows[0]);
    const columns = () => control.query(`SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND (
        (table_name = 'commerce_events' AND column_name IN ('check_in_authority', 'unlock_ticket_configuration'))
        OR (table_name = 'commerce_reservations' AND column_name = 'ticket_target')
        OR (table_name = 'commerce_admissions' AND column_name IN ('ticket_tier', 'ticket_target')))
      ORDER BY table_name, column_name`).then(({ rows }) => rows);
    const before = await stored();
    const schema = await columns();
    assert.equal(schema.length, 5);
    assert.equal(before.tickets.length, 2);
    const req = await createLocalReq({}, payload);
    await assert.rejects(inPaymentTransaction(req, async () => {
      const db = await nativeSession(req);
      // Remove the other refusal conditions in this disposable transaction so
      // a broken admission guard cannot pass because event settings still exist.
      await db.execute(sql`UPDATE commerce_events SET check_in_authority = NULL, unlock_ticket_configuration = NULL
        WHERE check_in_authority IS NOT NULL OR unlock_ticket_configuration IS NOT NULL`);
      await db.execute(sql`UPDATE commerce_reservations SET ticket_target = NULL WHERE ticket_target IS NOT NULL`);
      await downTicketTargets({ db, payload, req });
      throw new Error("Fixture rollback: DOWN unexpectedly accepted retained admissions");
    }), (error: unknown) =>
      error instanceof Error && error.cause instanceof Error &&
      /Cannot remove configured or recorded event ticket targets/.test(error.cause.message));
    assert.deepEqual(await columns(), schema);
    assert.deepEqual(await stored(), before);
  });

  for (const edition of editions) await t.test(`09: ${edition.kind} binds the actual SKU and replays frozen obligations`, async () => {
    const user = await seedMember(payload);
    const decoy = await seedEvent(payload, "Other approved event; never select it by order");
    const launch = edition.bundle ? await seedEvent(payload, "Authoritative launch event") : null;
    const f = await seedNativeCart(payload, user, edition, launch);
    const before = await eventCapacity(control);
    const untouchedEvents = edition.bundle ? null : await eventWriteStamp(control);
    const membership = () => control.query("SELECT membership_status, xmin::text AS write_stamp FROM users WHERE id=$1",
      [f.customerID]).then(({ rows }) => rows);
    const beforeMember = edition.bundle ? null : await membership();
    const a = await prepare(payload, f);
    const reserved = await eventCapacity(control);
    assert.deepEqual(reserved, before.map(row => row.id === launch ? { ...row, reserved: "1" } : row));
    await settleOne(payload, a);
    const stored = await orders(control, a.transactionID);
    assert.equal(stored.length, 1);
    const [order] = stored;
    const snapshot = nativePurchaseSnapshotSchema.parse(order.snapshot);
    assert.deepEqual([snapshot.customerID, snapshot.cartID, snapshot.productID, snapshot.releaseID,
      snapshot.variantID, snapshot.optionID, snapshot.orderName, snapshot.eventID, snapshot.quantity,
      snapshot.unitAmount, snapshot.totalAmount, order.amount, order.currency, snapshot.editionKind, snapshot.editionRuleVersion,
      snapshot.editionEntitlements], [
      f.customerID, f.cartID, f.offer.productID, f.offer.releaseID, f.offer.edition.variantID, f.optionID,
      f.offer.title, launch, 1, f.offer.priceKRW, f.total, String(f.total), "KRW", edition.kind, 1,
      { membershipSignet: edition.bundle, freeLaunchTicket: edition.bundle },
    ]);
    const benefits = await effects(control, a.transactionID);
    const committed = await eventCapacity(control);
    assert.deepEqual(benefits.tickets.map(({ event, buyer }) => ({ event, buyer })),
      edition.bundle ? [{ event: launch, buyer: f.customerID }] : []);
    assert.deepEqual(benefits.grants.map(({ buyer }) => buyer), edition.bundle ? [f.customerID] : []);
    assert.deepEqual(committed, before.map(row => row.id === launch ? { ...row, committed: "1" } : row));
    if (!edition.bundle) {
      assert.deepEqual(await eventWriteStamp(control), untouchedEvents, "book-only never writes shared event capacity");
      assert.deepEqual(await membership(), beforeMember, "book-only never grants membership");
    }
    assert.ok(committed.some(row => row.id === decoy));

    // Switch the fixture to another valid active rule, not an unavailable offer.
    const replacement = edition.bundle ? editions[0] : editions[1];
    await payload.db.updateOne({ collection: "products", id: f.productID,
      data: { title: "Catalogue revision B", event: decoy, updatedAt: new Date().toISOString() } });
    await payload.db.updateOne({ collection: "variantOptions", id: f.optionID, data: { value: replacement.kind, label: replacement.title } });
    await payload.db.updateOne({ collection: "variants", id: f.variantID, data: { priceInKRW: replacement.price } });
    const active = await loadCommerceEditionOffer(payload, f.productID);
    assert.ok(active, "replacement rule must be an available offer");
    assert.deepEqual([active.title, active.editionKind, active.priceKRW, active.editionEntitlements], [
      "Catalogue revision B", replacement.kind, replacement.price,
      { membershipSignet: replacement.bundle, freeLaunchTicket: replacement.bundle },
    ]);
    const replay = await settle(payload, a);
    assert.equal(replay.status, 200);
    assert.equal((await replay.json()).orderID, order.id);
    const result = await readResult(payload, a);
    assert.equal(result.status, 200);
    assert.equal(result.body.outcome, "confirmed");
    assert.equal(result.body.orderID, order.id);
    assert.deepEqual(result.body.snapshot, order.snapshot);
    assert.deepEqual(await orders(control, a.transactionID), stored);
    assert.deepEqual(await effects(control, a.transactionID), benefits);
    assert.deepEqual(await eventCapacity(control), committed);
    await payload.db.updateOne({ collection: "variants", id: f.variantID, data: { priceInKRW: replacement.price + 1 } });
    assert.equal(await loadCommerceEditionOffer(payload, f.productID), null);
    assert.equal((await (await settle(payload, a)).json()).orderID, order.id);
  });

  for (const rule of [undefined, 99]) await t.test(`09: ${rule === undefined ? "missing" : "unknown"} recorded rule cannot replay`, async () => {
    const f = await seedNativeCart(payload, await seedMember(payload), editions[1], await seedEvent(payload, "Launch"));
    const a = await prepare(payload, f);
    await settleOne(payload, a);
    const [order] = await orders(control, a.transactionID);
    assert.ok(order, "need a real settled native attempt before injecting corrupt evidence");
    const previous = await effects(control, a.transactionID);
    const capacity = await eventCapacity(control);
    await corruptVersion(control, a, order.snapshot, rule);
    const poisoned = await orders(control, a.transactionID);
    const result = await readResult(payload, a);
    assert.ok([409, 503].includes(result.status), "corrupt persisted native rules stop receipt reads");
    assert.equal(result.body.outcome, "integrity-stop");
    assert.equal(result.body.orderID, undefined);
    const replay = await settle(payload, a).then(response => ({ status: response.status, rejected: false }), () => ({ status: 0, rejected: true }));
    assert.ok(replay.rejected || [409, 503].includes(replay.status), "corrupt persisted native rules stop confirmation replay");
    assert.deepEqual(await orders(control, a.transactionID), poisoned);
    assert.deepEqual(await effects(control, a.transactionID), previous);
    assert.deepEqual(await eventCapacity(control), capacity);
  });

  await t.test("staff SKU writes serialize with reserve and finalize without dropping or restoring stock", async () => {
    const { sql } = await import("@payloadcms/db-postgres");
    const { adjustEditionStock } = await import("../../../src/payload/collections/commerce-editions");
    const f = await seedNativeCart(payload, await seedMember(payload), editions[1], await seedEvent(payload, "Stock proof"));
    const admin = { id: f.customerID, collection: "admins", _strategy: "staff-better-auth", role: "admin" } as unknown as import("payload").TypedUser;
    const stock = () => control.query("SELECT inventory::int AS n FROM variants WHERE id=$1", [f.variantID]).then(({ rows }) => rows[0].n);
    const staleForm = { publicationApproved: false, inventory: await stock() };
    const saveWhileLocked = async <T>(start: (pause: () => Promise<void>) => Promise<T>, save: (req: import("payload").PayloadRequest) => Promise<unknown>) => {
      const reached = deferred<void>(), release = deferred<void>();
      const running = start(async () => { reached.resolve(); await release.promise; });
      let write: Promise<unknown> | undefined;
      try {
        await Promise.race([reached.promise, running.then(() => { throw new Error("Payment missed its test barrier"); })]);
        const req = await createLocalReq({ user: admin }, payload);
        const pid = deferred<number>();
        write = inCommerceTransaction(req, async () => {
          const session = await nativeSession(req);
          const { rows } = await session.execute(sql`SELECT pg_backend_pid() AS pid`);
          pid.resolve(Number(rows[0].pid));
          return save(req);
        });
        const completed = write.then(() => false, () => false);
        const backend = await Promise.race([pid.promise, completed]);
        assert.notEqual(backend, false, "the CMS transaction must own a backend");
        let waiting = false;
        for (let i = 0; i < 60; i++) {
          const { rowCount } = await control.query("SELECT 1 FROM pg_locks WHERE pid=$1 AND locktype='advisory' AND NOT granted", [backend]);
          if (rowCount) { waiting = true; break; }
          await delay(25);
        }
        assert.ok(waiting, "staff save must wait on the actual inventory advisory lock");
      } finally {
        release.resolve();
        await Promise.allSettled(write ? [running, write] : [running]);
      }
      assert.ok(write);
      return { payment: await running, write };
    };
    assert.equal(await stock(), 10);
    const reserved = await saveWhileLocked(pause => prepare(payload, f, pause),
      req => adjustEditionStock(req, { variantID: f.variantID, expectedInventory: 10, inventory: 0 }));
    await assert.rejects(reserved.write, /Inventory cannot fall below active reservations/);
    assert.equal(await stock(), 10);
    await delay(1100);
    const paid = await saveWhileLocked(pause => settle(payload, reserved.payment,
      async collection => { if (collection === "orders") await pause(); }),
    req => payload.update({ collection: "variants", id: f.variantID, data: { publicationApproved: true, inventory: 10 }, overrideAccess: false, req }));
    assert.equal(paid.payment.status, 200);
    await paid.write;
    const [order] = await orders(control, reserved.payment.transactionID);
    assert.ok(order);
    assert.equal(await stock(), 9, "CMS metadata save must not undo the official SKU decrement");
    const saved = await payload.update({ collection: "variants", id: f.variantID, data: staleForm, user: admin, overrideAccess: false });
    assert.equal(saved.publicationApproved, staleForm.publicationApproved);
    assert.equal(await stock(), 9, "an old form submitted after the sale cannot restore a sold unit");
    assert.equal((await (await settle(payload, reserved.payment)).json()).orderID, order.id);
    assert.equal(await stock(), 9, "replay must not decrement stock twice");
    const adjustmentReq = await createLocalReq({ user: admin }, payload);
    await assert.rejects(adjustEditionStock(adjustmentReq, { variantID: f.variantID, expectedInventory: 10, inventory: 8 }),
      /Inventory changed/);
    assert.equal(await stock(), 9);
    await adjustEditionStock(adjustmentReq, { variantID: f.variantID, expectedInventory: 9, inventory: 8 });
    assert.equal(await stock(), 8, "a fresh explicit stock edit still works");
  });

  await t.test("10: two products/releases race for one Signet; other accounts and guest tickets stay eligible", async () => {
    const { claimGuestAdmission, issueGuestClaim } = await import("../../../src/lib/commerce/guests");
    const member = await seedMember(payload);
    const carts = await Promise.all([1, 2].map(async i =>
      seedNativeCart(payload, member, i === 1 ? editions[1] : editions[2], await seedEvent(payload, `Release ${i} launch`))));
    assert.notEqual(carts[0].offer.releaseID, carts[1].offer.releaseID);
    // Both adapter transactions enter concurrently through separate requests.
    // Hold the real transaction table briefly so a pending insert cannot commit
    // before its competitor is started; the test never orders a winner.
    const blocker = await control.connect();
    let concurrent: Promise<PromiseSettledResult<Awaited<ReturnType<typeof prepare>>>[]> | undefined;
    let observedContenders = false;
    let finished = false;
    try {
      await blocker.query("BEGIN");
      await blocker.query("LOCK TABLE transactions IN SHARE MODE");
      concurrent = Promise.allSettled(carts.map(f => prepare(payload, f))).finally(() => { finished = true; });
      for (let i = 0; i < 60 && !finished; i++) {
        const { rows } = await pool.query(`SELECT 1 FROM pg_locks blocked_insert JOIN pg_locks blocked_prepare
          ON blocked_insert.pid = ANY(pg_blocking_pids(blocked_prepare.pid))
          WHERE blocked_insert.relation = 'transactions'::regclass AND NOT blocked_insert.granted
          AND blocked_prepare.locktype = 'advisory' AND NOT blocked_prepare.granted LIMIT 1`);
        if (rows.length) { observedContenders = true; break; }
        await delay(25);
      }
    } finally {
      try { await blocker.query("ROLLBACK"); } finally { blocker.release(); }
    }
    assert.ok(concurrent);
    const outcomes = await concurrent;
    const prepared = outcomes.flatMap(x => x.status === "fulfilled" ? [x.value] : []);
    assert.equal(prepared.length, 1, "the losing checkout never reaches payment");
    assert.equal(observedContenders, true, "observe both prepare backends queued on the real locks");
    const [a] = prepared;
    assert.deepEqual((await control.query(`SELECT release_i_d, reserved_quantity::int AS reserved, paid_quantity::int AS paid
      FROM commerce_allowances WHERE customer_id = $1`, [a.customerID])).rows,
    [{ release_i_d: "membership", reserved: 1, paid: 0 }]);
    await settleOne(payload, a);
    const orderRows = await orders(control, a.transactionID);
    const benefits = await effects(control, a.transactionID);
    assert.equal(orderRows.length, 1);
    assert.equal(benefits.grants.length, 1);
    assert.equal(benefits.tickets.length, 1);
    assert.equal((await (await settle(payload, a)).json()).orderID, orderRows[0].id);
    assert.deepEqual(await effects(control, a.transactionID), benefits);
    for (const f of carts) {
      const stored = await control.query("SELECT id FROM transactions WHERE cart_id = $1", [f.cartID]);
      assert.deepEqual(stored.rows.map(row => row.id), prepared.filter(a => a.cartID === f.cartID).map(a => a.transactionID),
        "refused admission must leave no orphan payment");
    }
    const retryCart = await seedNativeCart(payload, member, editions[2], await seedEvent(payload, "Later release"));
    await assert.rejects(prepare(payload, retryCart), "a new cart does not evade the account-wide Signet fence");
    const other = await seedNativeCart(payload, await seedMember(payload), editions[2], retryCart.eventID);
    const otherAttempt = await prepare(payload, other);
    await settleOne(payload, otherAttempt);
    assert.deepEqual((await effects(control, otherAttempt.transactionID)).grants.map(g => g.buyer), [other.customerID]);

    // Separately eligible Guest Ticket with a settled legacy donor/order.
    // Prepare unoccupied admission fixture state, then use the real claim path;
    // this proves no cross-type admission block, not event-token issuance.
    const donor = await seedAttempt(payload);
    await settleOne(payload, { ...donor, paymentID: donor.transactionID.replaceAll("-", ""), total: 13_000 });
    const donorTicket = (await effects(control, donor.transactionID)).tickets[0];
    assert.ok(donorTicket);
    await payload.db.updateOne({ collection: "commerce-events", id: donor.eventID,
      data: { claimCutoffAt: new Date(Date.now() + 30 * 60_000).toISOString() } });
    await payload.db.updateOne({ collection: "commerce-admissions", id: donorTicket.id,
      data: { eventAccountKey: null, guestName: "Synthetic guest" } });
    const donorReq = await createLocalReq({ user: donor.user }, payload);
    const invitation = await inPaymentTransaction(donorReq, () => issueGuestClaim({ req: donorReq, admissionID: donorTicket.id }));
    const req = await createLocalReq({ user: member }, payload);
    const isActive = async (id: string) => {
      const { rows } = await control.query("SELECT membership_status FROM users WHERE id=$1", [id]);
      return rows[0]?.membership_status === "approved";
    };
    const claimed = await inPaymentTransaction(req, () => claimGuestAdmission({ req, token: invitation.token }, isActive));
    assert.equal(claimed.admissionID, donorTicket.id);
    const linked = await control.query("SELECT claimed_account_id, event_id FROM commerce_admissions WHERE id=$1", [claimed.admissionID]);
    assert.deepEqual(linked.rows, [{ claimed_account_id: String(member.id), event_id: donor.eventID }]);
  });

  await t.test("10: exact Paid after verified retirement stays in review after the other release settles", async () => {
    const { createAdapterEndpoints } = await import("../../../src/lib/commerce/portone/endpoints");
    const { paidReviewScope } = await import("../../../src/lib/commerce/portone/accounting");
    const member = await seedMember(payload);
    const loser = await prepare(payload, await seedNativeCart(payload, member, editions[1], await seedEvent(payload, "First launch")));
    const winnerCart = await seedNativeCart(payload, member, editions[2], await seedEvent(payload, "Second launch"));
    const getPayment = (status: "FAILED" | "PAID") => async () => ({
      id: loser.paymentID, status, storeId: providerConfig.storeId,
      channel: { key: providerConfig.channelKey, type: "TEST" }, customer: { id: loser.customerID }, currency: "KRW",
      amount: { total: loser.total, paid: status === "PAID" ? loser.total : 0, cancelled: 0 }, disputes: [],
    });
    const retire = createAdapterEndpoints({ config: providerConfig, getPayment: getPayment("FAILED") }, async () => loser.customerID)
      .find(e => e.path === "/retire");
    assert.ok(retire);
    const req = await createLocalReq({ user: member }, payload);
    req.data = { transactionID: loser.transactionID, paymentID: loser.paymentID, cartID: loser.cartID };
    await delay(1100);
    const retired = await retire.handler(req);
    assert.equal(retired.status, 200);
    assert.equal((await retired.json()).outcome, "retired");
    const winner = await prepare(payload, winnerCart);
    await settleOne(payload, winner);
    const won = await effects(control, winner.transactionID);
    assert.equal(won.grants.length, 1);
    assert.equal(won.tickets.length, 1);
    const capacity = await eventCapacity(control);
    const event = { type: "Transaction.Paid", data: { paymentId: loser.paymentID, storeId: providerConfig.storeId } };
    const webhook = createAdapterEndpoints({ config: providerConfig, getPayment: getPayment("PAID"), verifyWebhook: async () => event })
      .find(e => e.path === "/webhooks");
    assert.ok(webhook);
    const request = Object.assign(new Request(providerConfig.origin + "/api/payments/portone/webhooks", {
      method: "POST", headers: { "content-type": "application/json", "webhook-id": "late-native-paid",
        "webhook-timestamp": "1", "webhook-signature": "synthetic" }, body: JSON.stringify(event),
    }), { user: null, payload, context: {} }) as unknown as import("payload").PayloadRequest;
    await delay(1100);
    const reply = await webhook.handler(request);
    assert.equal(reply.status, 200);
    assert.equal((await reply.json()).outcome, "late-paid-quarantined");
    assert.equal((await readResult(payload, loser)).body.outcome, "review-required");
    assert.equal((await control.query("SELECT 1 FROM commerce_reconciliations WHERE scope = $1",
      [paidReviewScope(loser.transactionID)])).rowCount, 1);
    assert.deepEqual(await orders(control, loser.transactionID), []);
    assert.deepEqual(await effects(control, loser.transactionID), { grants: [], tickets: [] });
    assert.deepEqual(await effects(control, winner.transactionID), won);
    assert.deepEqual(await eventCapacity(control), capacity);
  });

  await t.test("populated DOWN refuses and leaves purchase columns intact", async () => {
    const before = await editionColumns();
    const { rows } = await control.query("SELECT count(*)::int AS n FROM orders_items WHERE variant_id IS NOT NULL");
    assert.ok(rows[0].n > 0);
    await assert.rejects(migrate(down), (error: unknown) => {
      const cause = error instanceof Error ? error.cause : null;
      return cause instanceof Error && /rollback refused/.test(cause.message);
    });
    assert.deepEqual(await editionColumns(), before);
  });
});
