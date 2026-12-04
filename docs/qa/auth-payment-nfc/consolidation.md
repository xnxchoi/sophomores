# Sophomores plan

This file mirrors the owner's master plan doc (https://claude.ai/artifact/Ak29Kvx4FVwerrDPwJWHBE, tab "Plan"). The doc leads; the coordinator updates both on every landing and every owner decision. The plan as it stood on 29 Nov is in [plan-archive-20261129.md](plan-archive-20261129.md). Rules and History below are unchanged.

Updated 4 Dec 2026, evening.

**Where we are:** preview.sophomores.co runs main: Toss checkout on test keys, Osklen /shop, the stripe.press editions shop at /shop/editions, key grants on Polygon, nightly backups, and the entry gate (theme and language before entering). Edition I is Fri 18 Dec. sophomores.co goes live last.

## Waiting for the owner

| # | Decision | Until he answers |
|---|---|---|
| 1 | Set up shop.sophomores.co for the Toss review now (test keys only)? He named shop.sophomores.co as the site Toss reviews | Preview stays the only commerce host |
| 2 | Final policy text (terms, privacy, refund) for the reviewed site. Preview shows labelled test text | Preview test text, current refund rule |
| 3 | 404 desktop layout: keep Hideaway's overlapping NOT/IS artwork, or re-lay it out | Original artwork stays |
| 4 | Check the Toss Quick Open merchant profile and MID match the five editions | Application waits on this |
| 5 | Cover art file (whole wrap: back, spine, front) | Build as if it exists; the placeholder fills in |
| 6 | Second approver for signer recovery (optional), named in Payload admin | Owner approves recoveries alone (ADR-0027) |

## Launch

**Launched means:** sophomores.co and shop.sophomores.co are public; the five editions sell on Toss live keys; each purchase grants its Unlock key on Polygon and sends the ticket email; staff check guests in at the door; nightly backups run.

| When | Milestone | State |
|---|---|---|
| by 8 Dec (target) | Real test checkout, refund and replay on preview, with quantity (Book only, max 4) | Blocked: checkout still closed for a signed-in cart; read-only probe running on preview |
| by 8 Dec (target) | Payment re-check job, card-hold expiry, approval race | Code on main and rehearsed; the timer is installed only on the coordinator's go |
| by 9 Dec (target) | Toss review application with the PowerPoint from the real journey | Owner submits; coordinator prepares the deck |
| by 12 Dec (target) | Live test stage: about 10 keys, live invites, staff QR check on a real phone | After the test checkout |
| when Toss issues keys | Live keys on; move to sophomores.co | Owner's go |
| 15 Dec 20:30 KST (fixed) | Refund window closes | 3-day rule, refund-policy.ts |
| 18 Dec 20:30 KST (fixed) | Edition I: doors and Part I to 22:30; Part II 23:00–02:00 | Part II has no CMS fields yet |

## Workstreams

| Workstream | Done | Now | Next |
|---|---|---|---|
| Payments (Toss) | Toss checkout, refunds via Toss cancel, test fence, key-pair pin, bank-transfer holds, re-check job, card-hold expiry, approval lock through the POST, PortOne removed | Preview policy text from the current refund rule; DB pool timeouts | Real test checkout; re-check timer install; move Payload config out of src/lib/commerce |
| Shop | Osklen /shop; stripe.press /shop/editions and its cart; five editions; shop subdomain; open-cart checkout fix | Hamlet: checkout recheck after the probe; remove debug logs in the editions scene; delete the unused ticket study | Osklen listing, search, bag and payment design |
| Sign-in | Social sign-in, email code, one sign-in across apex and shop, preview gate, per-address lookup limit, editions-cart sign-in | AMW: consent confirmation, email reissue | None |
| Keys and tickets | Polygon grants on; tick job fixed; cheaper gas check; seat release on refund; ticket email catch-up sweep | None | Grant at payment; live test stage; staff QR test; guest cap as a setting |
| NFC card | Verifier and tap handoff on main, off; tags ordered | None | First-tap welcome page; card reader and print route (owner) |
| Content (CMS) | Events, interface copy, Unsplash placeholders, Korean-first admin | None | Part II fields; drafts and access audit; setlist slot numbers |
| Site shell and teaser | Teaser, Warp header, failure states, motion audit, root error boundary, entry gate, 404 on the Hideaway source, Korean font split by page (120 subsets, versioned folder) | Shelly: live entry-gate check and font bytes on preview | None |
| Korean | Audit batches 1–21; owner review batch 1 | Shelly: UX-writing foundation (Toss, Kakao, Samsung) | One full pass on that foundation |
| Ops and security | Keys-only SSH, backups and restore check, readiness check, CI on every push, migrations inside the deploy runner, nginx real-IP trust retired, .tmp packets untracked | Hardy: static-asset cache headers (Review-A); preview seed rerun. Review-B: security review of main | CSP; trusted-peer cutover; nginx-only listener before public |

## Open risks

| Risk | Size | State |
|---|---|---|
| No real checkout has run end to end on preview | High | Checkout still closed for a signed-in cart; probe running |
| Reviewed site (shop.sophomores.co) does not exist yet; preview policies are test text | High | Owner items 1 and 2 |
| Approval race: locks released before the Toss confirm | Low | Fixed on main and rehearsed; not yet run against live Toss TEST |
| Toss webhook can use up the site-wide provider limit | Medium | Open; in Review-B's security pass |
| No content security policy on most pages | Medium | Open; in Review-B's security pass |
| Trusted-peer cutover for client addresses not active | Medium | Hardy (VPS-OPS.md:245) |
| Main DB pool has no general connection or statement timeout | Low | Toss lane proposes bounds |
| Payload global and plugin config live in src/lib/commerce, against the placement rule | Low | After the test checkout |
| Debug logs in the editions scene ([PGDBG]) | Low | Hamlet |

## Owner decisions since 29 Nov

| Date | Decision |
|---|---|
| 30 Nov | Commerce lives on shop.sophomores.co; the apex has no commerce and no footer |
| 30 Nov | Phone check: visitors text the code to us; no SMS codes sent |
| 30 Nov | One Edition I cover; editions differ by material and sticker |
| 1 Dec | No "could not be shown" pages; an unshowable book goes to the book list |
| 2 Dec | Toss direct, not PortOne (ADR-0047); Polygon on |
| 2 Dec | Move to sophomores.co only after everything else is done |
| 2 Dec | Korean keeps the English logic; full audit written with ux-writing |
| 2–3 Dec | /shop is Osklen; the stripe.press book shop is /shop/editions |
| 3 Dec | Key grants: change the setup (alert debounce, cheaper gas check) |
| 4 Dec | Under /shop/editions everything is stripe.press, cart included; elsewhere the shop is Osklen (product, listing, search, bag, payment) |
| 4 Dec | No rule goes unchecked: rules in the repo, daily drift check, sweep after every slip |
| 4 Dec | Review by risk: copy self-reviewed, UI one reviewer, money/auth/security two |
| 4 Dec | Accessibility: audit and report; never auto-fix visual things like focus rings |
| 4 Dec | SSH keys only, no root; Codex lanes load only the tools they use |
| 4 Dec | Korean: research a UX-writing foundation first, then one full pass |
| 4 Dec | Cover art: build as if it exists |

# Rules

How this branch works: who owns what, what pages may rely on, and how changes are made.

## The rule

One branch, `codex/auth-payment-nfc`, owns *how* sign-in, phone verification, payment, Unlock keys, NFC and guest invites work. Every other branch builds pages and never touches that. This document is that branch's single plan and replaces the earlier scattered ones, including the Commerce scope review.

**Current sessions (17 Nov):** main coordinator/ledger custodian uses
`run:run_bbf9450ca334`, current terminal
`term_92737470-3871-4de6-bd14-5f04074d47e2`. Undine coordinates the wallet lane
through `run:run_f7d117af78fa`, terminal
`term_257d9803-00ed-4b7e-8d13-b1372d719b66`. Retained auth owner is terminal
`term_d5d4e050-85e3-4917-a333-90aff5a63a0e` in
`~/.codex/worktrees/main-history-integration/sphmrs`; recovered Hamlet owner is
terminal `term_8f506258-cade-4757-a204-0be8bae649ac`. Only main writes this
plan or commits/merges/pushes main; auth assignments and reviewer handbacks
route through Undine, not across a fenced Dispatch. Send requests to the Run
or exact current dispatch mailbox, not bare terminals. These identities
supersede the earlier terminals, not their decisions. All subsequent session decisions are
**NON-HUMAN-REVIEWED**: prior explicit owner approval wins; formally assess
undecided historical behavior against the proposed change and affected surfaces,
then defer genuine conflicts for priority owner review while other work proceeds.
Per-pass commits and reviewed integration are authorized, not installs, providers,
pushes, deployment, credential changes or destructive cleanup. Guarded local
tests/preview require isolated credentials and fresh resource/port ownership
checks. Actual RAM is 48 GiB; keep at least 10 GiB physical headroom and the
stricter 15 GiB aggregate workload ceiling. The earlier 07:35/08:00 KST shutdown
window was a historical session constraint, not current heavy-work permission;
the current admission gate is closed as recorded above. No job may launch
without fresh resource/ownership checks and its explicit bounded grant.

- **Created** 2026-11-14 from `main` (`0770cf3`) and pushed. The rule is in AGENTS.md and the worker shared rules.
- **Owned paths:**
  - `src/lib/{member-auth, phone-verification, auth, commerce, tickets, invitation}`;
  - the commerce and order collections, and the sign-in and membership fields on users;
  - the auth, member and phone-verification API routes;
  - the purchase steps (`tickets/payment`, `shop/payment`, `shop/orders`, `shop/invitations`, `account/continue`);
  - `src/components/{Authentication, auth, commerce, tickets}`;
  - their tests.
- **Interface work is part of the branch.** Interface pieces that only exist because of a mechanism, such as the sign-in sheet, the checkout step and the key status, are edited here, not on page branches.
- **Flow:**
  - `main` is merged into this branch regularly.
  - Finished, reviewed slices merge back to `main`; I do that.
  - Any worker on this mechanism work starts from this branch.
  - Nothing lands on `main` directly.
- **Already in flight:**
  - The Sunday build's payment mode, one unit per purchase and membership-on-payment changes come here.
  - The production sign-in work comes here too.
  - The Sunday build's business-info global, policy pages and footer go straight to `main` as page work.

## What pages may depend on

Page branches only see the states below. However authentication or payment works underneath, a page needs only to know which state the visitor is in.

| Track | States a page can show | Where a page reads it |
| --- | --- | --- |
| Account | Signed out · signed in; membership: applicant, invited, approved, waitlist, suspended, staff | the existing session helper and `users.membershipStatus` |
| Purchase | Not purchased · pending · paid · failed | the order for this visitor |
| Key | No key · awaiting activation · issued · card linked · checked in | the visitor's ticket or key record |
| Invite | No invite · invite to pay · paid invite · used | the invite record |

If a page needs a state that isn't listed, add it to the request list below instead of building it on the page branch.

**Requests from page work:**

- **Products: a 'featured' flag (UI-Commerce, 24 Nov; low priority; needs the owner's OK).** A checkbox in the product's page fields (`page.featured`, boolean, default false, editable in the admin). `/shop` lists only featured products under "New and featured"; every product stays on the shelf. It changes the products schema, so no one builds it before the owner agrees.
- **Cart checkout of native editions (Auth, 26 Nov; owner-facing).** Today the cart names and prices an edition line but can't take it to checkout. The server cart takes one line, refuses variant lines and resolves products only through the legacy catalogue (`ecommerce.ts`), and native-edition settlement is held (`rejectHeldNativeCheckout`). To check an edition out from the cart we would need variant cart lines in the cart hook, the edition catalogue in cart validation, a more-than-one-line or one-line swap rule, and native settlement switched on. Until then, edition lines point to the product page.

## How changes are made

This plan is never final. It changes whenever you realise something, without anything being rebuilt from scratch.

1. **You say it.** Comment on a box, write here, or tell me in chat.
2. **I write its impact first,** in the change log on the History tab: which parts it touches, what would break, and what stays as it is.
3. **You confirm or adjust.**
4. **I make the change,** check that everything else still works, and update the map.

Parts that work stay. New parts are added around them, and nothing is replaced wholesale unless you decide to replace it.

## Working with Gemini and Claude in step

There is one source of truth: this plan, and its decision ledger in particular. Both assistants read it, and only you change what counts as decided.

1. **Shared copy.** This file is the plan, in the repo at `docs/qa/auth-payment-nfc/`, where every assistant can read it. The live doc was retired on 17 Nov; when a diagram changes, edit its `.source.txt` and re-render its PNG.
2. **Gemini's ideas go to an inbox,** not straight into the plan. Save each session's output as a file in `docs/qa/auth-payment-nfc/inbox/`, one file per topic. Gemini can write it there itself.
3. **I take in each inbox file** the same way as your own changes:
   - I note where it agrees with the ledger, where it conflicts, and what it would affect or break;
   - I add that as a change-log entry and mark the file taken in.
4. **You confirm, and only then does it enter the ledger.** Until then, ideas from either assistant are proposals.

---

# History

What is settled: your decisions, answered questions, the change log and finished cleanups. Nothing here needs action.

## Answered from Waiting for you

Ticked items, kept as they were answered. Their decisions also sit in *Your decisions so far* below.

**Unlock build**

- [x] **3. How do guests check in?** Guests have no card or wallet, and today's guest code still requires an account, against your email-only decision. *Proposed:* Unlock emails each guest their key as a QR code, so we send no email ourselves. At the door, staff scan that QR and it is checked against our admissions list; failing that, staff find them by name and the check-in is logged. Door staff use the staff sign-in. (ADR-0007)

**Unlock build, next**

- [x] **9. Three wallet details for activation.** Plan: `docs/qa/auth-payment-nfc/member-wallet-activation-plan.md`.
  - **Where activation appears.** Decided 16 Nov: its own page. Activation is one deliberate passkey prompt on the device the member will carry, and it can fail on some computers (Windows Hello may not support it, so they switch to their phone), which needs room to explain. Decided: one page, linked from the order confirmation, the payment email, the account page and the card's first tap. It stays out of checkout, so paying never waits on it; the key simply waits until they activate.
  - **Lost passkey.** Decided 16 Nov; nothing is built for it yet. A social sign-in always stays available. Recovery: every member keeps Google (or email) sign-in alongside any passkey, so losing a passkey never locks them out of the account. To get the key back, they sign in that way, make a new wallet passkey on the activation page, and we cancel the old key and grant a new one to the new wallet. Social sign-in proves the account, not the old wallet, so the old key is cancelled, never moved.
  - **Who pays to create a member's Safe.** The Safe only needs creating when the member first uses it themselves; keys and the door don't need it. *Decided:* you pay, funded with POL from MetaMask (not OKX). Nothing is created for now; a member's Safe is created when they first use it.
- [x] 8b. Guest invites, after your answer. A member sends the invite and picks who pays. When the guest pays, they pay from the invite link without a Sophomores account. Does an unpaid invite hold a place at the event? Decided: it holds a place for 48 hours, then lapses and the member is told; nobody is charged. The member can send a new one.
- [x] 10\. Test network. Base Sepolia stays the test network, and the test signer is funded. Now that live is Polygon (ADR-0010), tests and live run on different chains. Proposed: install Foundry's anvil, a free tool that runs a private copy of Polygon on this Mac with its real Unlock and Safe contracts, and do one last check there before the first live grant. It spends no POL. Your answer: yes, but not now; it waits until after the key launch, and tests run on Base Sepolia until then.
- [x] 11\. Testing Unlock's emailed guest keys. This runs once the guest invite build is merged. The test sends a real QR email from Unlock to one inbox, on the test network. Decided 16 Nov: the concierge inbox, concierge@sophomores.co.
- [x] 12\. If a Signet can be transferred, what does the new holder get? Today membership belongs to the account that paid, and the door checks our database (ADR-0007), not the chain. So a transferred Signet changes nothing at the door: the original member still gets in and the new holder doesn't. Decided 16 Nov: Signet is non-transferable at launch, so the question doesn't arise; transferable tiers may come later. If you want membership to follow the token, that means the door reads the chain owner and accounts get linked to whoever holds it, which is a separate build after launch.
- [x] 13\. Approve one package for the door scanner? iPhone Safari can't read QR codes with the camera on its own, so on an iPhone staff would have to paste the link or use a hardware scanner. Proposed: jsqr 1.4.0 (Apache-2.0, published April 2021, about 280 KB, no dependencies), so the door page can scan with any phone's camera. Your answer (16 Nov): not needed. Members get a QR too, and it is their main check-in (16 Nov). Direction (16 Nov): check-in runs on Events by Unlock, not our own door page. Staff are added as verifiers, connect a wallet in Unlock's EVENTS app, and scan with the phone camera; Unlock records the ticket as used. Each event gets its own event lock, and only paid holders get a ticket, so each QR is one entry. To confirm on Base Sepolia before relying on it: what a second scan shows, and that an airdropped ticket emails its QR. **Ours: the one-lock and paid-only ticket assumptions are superseded by the [20 Nov member and guest ticket entry](#member-and-guest-event-tickets-20-nov).**
- [x] **15. Event capacity.** Yours to decide (16 Nov). Entry is checked by Ticket, not by Signet. Each member can hold at most 1 + the guest cap in Tickets: their free one plus one per guest. The build counts Tickets against the event's capacity without assuming any number.
- [x] **16. Non-refundable Signet.** Decided (16 Nov): Signet is a free perk that comes with the book, which is the main product, so there is nothing to refund on the Signet itself. If the book is refunded, its Signet is cancelled through the existing refund path.
- [x] **17. Smaller gaps.** Decided 16 Nov:
  - An Apple relay address becomes the primary email. That's how it is.
  - Kakao is built so it can be switched on or off. If Kakao's review isn't passed, it stays off; nothing else changes.
  - Email-code sign-in works with the secondary email too, since adding one means verifying it. Later the same day: the secondary email is out of scope for now.
  - Guest invites are refundable if unused.
  - A dead phone at the door is out of scope.

**Other open decisions**

- [x] **Product name.** I dont fucking know give me recs. Rejected so far (15 Nov): Good Standing, Legacy Admission, Tenure, The Varsity Letter, Deferred Admission, Honorary Degree, Associate's Degree, The Diploma, Degree Conferred, Bachelor of Letters, Terminal Degree, The Charter, The Endowment, Matriculation, Undeclared, Founders' Edition, Yearbook, Hall Pass, Enrolled, Roll Call, Standing, Credit, Transcript, Second Year, Sophomores, House Key, Room Key, Late Checkout, The Tab, The Regular. Ruled out: anything tied to an issue or edition, since the token outlives the issues; anything too "extra".

**Your to-dos**

- [x] Fill in the business info page in the admin. The footer and policy pages appear once it's filled. Given 15 Nov: trade name RESTORED PROJECTS, business registration number 753-32-01007, business type 전자소매업. Representative 최성윤, phone +82 10 4637 9289, support email concierge@sophomores.co, hosting by ITEASY (iteasy.kr; exact legal name to copy from their footer). No mail-order sales registration number: simplified-tax businesses (간이과세자) are exempt(check). Business address: 서울시 송파구 올림픽로4길 15. Only ITEASY's exact legal name is still missing.
- [x] Check whether the old ticket code is still needed. Your answer (15 Nov): keep it, but move anything live (the payment-ID helper the shop borrows, and the /tickets/payment page) into the folders where it belongs.
- [x] Send Base Sepolia ETH from a faucet the test signer 0x546804508ba4848a571e300a6bf440d72fbb67b8. The throwaway signer never holds real money.
- [x] Fill in the sign-in provider fields in `.env.local` (in `~/Projects/sphmrs`): Google, Apple and Kakao. Done 16 Nov; the custodian checked every entry is well formed, without reading the values.

**Work order: done by Sunday, 15 Nov**

Sunday needed only two slices: sign-in on sophomores.co, and live card payment that grants membership.

1. **Sign-in on the real domain.** Registration and login accept `https://sophomores.co`, with secure cookies and a hosted database. Local development is unchanged. **Done:** merged into this branch on 2026-11-14 (`86b247d`). Shop checkout now accepts the real domain too. At deploy, the proxy must pass `https://sophomores.co` through as the request address.
2. **Live card payment.** Test or live mode comes from config; one unit per purchase; membership is approved inside the same transaction as the order. **Done:** merged on 2026-11-14. Still to check on the real site: the one-unit add and remove control, which needs a published product and a signed-in member.
3. **Merge both to `main`** after a light review, so the deploy carries them. Done: main is at dfb2e4c. Typecheck is clean, and the full suite shows only the 2 known styling failures.

## Your decisions so far

This is the ledger everything else is checked against. A decision you made explicitly wins over anything an agent wrote; if two of yours conflict, the later one wins. Anything not on this list is a proposal, and when it conflicts with something else, I bring it to you.

| Date | Decision | Where you said it |
| --- | --- | --- |
| 2026-11-14 | Mechanisms live on one branch; the plan is iterated, and I check impact before every change | Chat |
| 2026-11-14 | Finished branches are merged and deleted right away; stale ones are deleted | Chat |
| 2026-11-14 | Quiet live launch on sophomores.co by Sunday, replacing Hideaway and LOSTINSEOUL on the VPS; the domain already points there | Chat |
| 2026-11-14 | You manage description, pictures and price in the admin; design and layout stay fixed | Chat |
| 2026-11-14 | Standard checkout pattern, as other companies do it, instead of the I3–I6 machinery | Chat |
| 2026-11-14 | One unit per buyer | Scope review comment |
| 2026-11-14 | Payment grants membership | Chat |
| 2026-11-14 | Customised product, so no returns; this is not tied to activation | Scope review comment |
| 2026-11-14 | The guest invite is a separate paid product that skips the membership gate. Unused invites are refunded, and offline corrections are made by hand | Chat |
| 2026-11-14 | Guests are email-only, through Unlock | Scope review comment |
| 2026-11-14 | Member wallet: Safe with a passkey owner, not Kernel | Unlock × NFC plan comment |
| 2026-11-14 | NFC: first tap activates, then the card is the check-in credential. Activation moved to the website on 15 Nov (below); the first tap now links the card | Unlock × NFC plan comment |
| 2026-11-14 | Perks stay as package detail | Scope review comment |
| 2026-11-14 | Bank transfer is separate from the PG route | Chat |
| 2026-11-14 | Delete dead weight once its replacement works | Scope review comment |
| 2026-11-14 | Live-readiness work: just implement, with no Santa review | Scope review comment |
| 2026-11-14 | PG through PortOne 바로오픈 (KG Inicis); you file the application once production is confirmed, before Monday | Scope review comment |
| 2026-11-14 | Payload code lives in `src/payload/`; the three Payload root files stay at `src/` | Chat |
| 2026-11-15 | Build the key-grant record at payment now: light tests, no installs, nothing on chain (ADR-0004) | Ticked 15 Nov |
| 2026-11-15 | Members activate on the website right after payment; the card's first tap later links the card. This replaces the activation part of the 14 Nov NFC decision (ADR-0005) | Ticked 15 Nov |
| 2026-11-15 | Network: Base, tested on Base Sepolia (ADR-0006) | Ticked 15 Nov |
| 2026-11-15 | Guests: Unlock emails each guest their key as a QR code, so we send no email ourselves. Staff scan it against our admissions list; name lookup is the logged fallback. Door staff use the staff sign-in (ADR-0007) | Ticked 15 Nov, with your edit and comment |
| 2026-11-15 | A manual refund puts the admission on hold at once, then cancels the key on chain through a separate cancel authority (ADR-0009) | Ticked 15 Nov |
| 2026-11-15 | Test network: viem and Safe's passkey SDK (exact versions shown to you before install), a throwaway grant-only signer, and a test lock on Base Sepolia; mainnet after Bithumb funding (ADR-0008) | Ticked 15 Nov |
| 2026-11-15 | Light tests: one end-to-end test per journey, plus checks on the grant step | Ticked 15 Nov |
| 2026-11-15 | Sunday: go live quietly without keys; keys follow once Unlock is ready. Switching the server still needs your go | Ticked 15 Nov |
| 2026-11-15 | Card only at launch; bank transfer is out for now | Ticked 15 Nov |
| 2026-11-15 | One refund rule: no refunds after purchase except by hand. This retires the four conflicting rules | Ticked 15 Nov |
| 2026-11-15 | No cancellation window before shipping; requests are handled by hand | Ticked 15 Nov |
| 2026-11-15 | Cancelled event: full refund through PortOne, started by you from the admin | Ticked 15 Nov |
| 2026-11-15 | No member offer to guests at launch; revisit after the first events | Ticked 15 Nov |
| 2026-11-15 | Gemini's NFC tap proposal accepted with the six corrections. Tap signatures are verified with a CMAC library (exact package shown before install) | Ticked 15 Nov, and comment |
| 2026-11-15 | Install viem, Safe protocol-kit, Unlock contracts, noble ciphers and SimpleWebAuthn server as direct dependencies (5a, 5b) | Chat |
| 2026-11-15 | Members send guest invites and choose who pays: the member or the invited guest (8) | Chat |
| 2026-11-15 | A social sign-in always stays available alongside passkeys | Chat |
| 2026-11-15 | An unpaid guest invite holds a place for 48 hours, then lapses and the member is told; nobody is charged (8b) | Comment |
| 2026-11-15 | You pay to create members' Safes, funded with POL from MetaMask (16 Nov; was OKX); a Safe is created only when its member first uses it (9) | Comment |
| 2026-11-16 | Base Sepolia is dropped as the test network, because its faucets require mainnet ETH | Chat |
| 2026-11-16 | Base Sepolia stays the test network after all: you funded the test signer from Coinbase's faucet, with no mainnet ETH needed (0.0001 test ETH, checked 16 Nov; at current gas that covers the test lock and dozens of key grants). This replaces the row above | Chat |
| 2026-11-16 | Activation has its own page, linked from where the member needs it; paying never waits on it (9, ADR-0005) | Chat |
| 2026-11-16 | Live keys run on Polygon, not Base. Testing stays on Base Sepolia, because Unlock has no Polygon testnet. This replaces the live half of the network decision (ADR-0006). Bithumb withdraws ETH only on Optimism and Arbitrum, not Base; the live signer's gas is your cofounder's POL | Comment |
| 2026-11-16 | The emailed guest-key test goes to the concierge inbox, concierge@sophomores.co, on the test network (11) | Chat |
| 2026-11-16 | The members token is called Signet, and its keys never expire | Chat |
| 2026-11-16 | Signet keys are non-transferable at launch; transferable tiers may come later (ADR-0011) | Chat |
| 2026-11-16 | Members get a QR code, and it is their main check-in at the door. The door scanner package (13) is not needed | Comment |
| 2026-11-16 | We control each member's wallet. It is created when payment is confirmed and bound to the account; passkeys are optional. Replaces the passkey-owned wallet (ADR-0001) and the activation step (ADR-0005) | Chat |
| 2026-11-16 | Sign-up is social only (Apple, Google, Kakao); the provider's email is the primary email and can't be changed; an email code signs in registered members only | Chat |
| 2026-11-16 | Signet stays non-transferable, and is non-refundable | Chat |
| 2026-11-16 | Tickets are separate from Signet. Every holder gets one free Ticket for the launch event; later events are out of scope. A holder can buy up to 2 extra Tickets (a setting), pays for them, and gets every QR. Replaces the named guest invite (ADR-0002) | Chat |
| 2026-11-16 | Everyone starts as a guest, staff included. Site staff sign up like everyone and get the staff role; event staff are temps who scan with their own wallets. The NFC card binds to the account and shows membership | Chat |
| 2026-11-16 | The activation page stays, usable on its own. The card's first tap opens it for a welcome and to add a passkey on the phone | Chat |
| 2026-11-16 | Guest invites stay a members-only feature; only parts of the flow and business logic change. Event capacity is the owner's call, and the build stays agnostic. Signet is non-refundable because it's a free perk with the book, the main product | Chat |
| 2026-11-16 | Apple relay addresses are accepted as the primary email. Kakao is built behind a switch and stays off until its review passes. Email-code sign-in works with a verified secondary email. Guest invites are refundable if unused. A dead phone at the door is out of scope | Item 17 |
| 2026-11-16 | Entry eligibility is the Ticket, never the Signet. Each member holds at most 1 + the guest cap in Tickets. Refunding the book cancels its Signet | Items 15 and 16 |
| 2026-11-16 | The secondary email is out of scope for now. Email-code sign-in uses the primary email only | Chat |
| 2026-11-16 | Adding or using a passkey doesn't depend on phone verification. Phone verification still comes before ordering | Chat |
| 2026-11-16 | Sign-in buttons stay monochrome except where a provider requires otherwise: Apple in its own black or white style, Google with its coloured G, and Kakao's yellow button shown only when Kakao is switched on | Chat (relayed by the custodian) |
| 2026-11-16 | The Korean label for the Kakao button is 카카오 로그인, as Kakao's design guide prescribes (owner translation request) | Chat (relayed by the custodian) |
| 2026-11-16 | The Kakao button follows Kakao's guideline wording even though we prefer 'sign in': English shows 'Login with Kakao', Korean shows '카카오 로그인', chosen by the page's language | Chat (relayed by the custodian) |
| 2026-11-16 | Signet stays non-transferable. A member who wants it in their own wallet asks us, and the lock manager moves it: PublicLock v14 lets a lock manager transfer even when transfers are off, so it is one transaction and the Signet keeps its number. Not built yet; a backlog item (ADR-0011) | Chat (relayed by the custodian) |
| 2026-11-19 | “Reminder - there are 3 variants: 1) book only 2) book + ticket + others 3) premium version of 2. 1 doesn't even get any ticket or token; 2-3 do” Resolves [ADR-0023](../../adr/0023-native-variants-own-edition-identity.md)'s book-only eligibility: book-only gets neither a Ticket nor a token; the personal and premium editions get both. | Owner chat (relayed in `msg_ff6a6d1b8077`) |
| 2026-11-19 | “yes, cancel. release seat.” After a verified book refund, cancel the dependent free launch Ticket and release its seat only once non-issuance or provider cancellation is proved. | Owner chat (relayed in `msg_ff6a6d1b8077`) |
| 2026-11-19 | "For visual design and interaction UX : The Hideaway is the default standard; however code implementation is always NextJS + other technical doc/official sources etc that wins if it collides." Anything that is used only in The Hideaway's `/lostinseoul` route is excluded. | Owner chat (relayed in `msg_aa37ce60b200`) |
| 2026-11-19 | "all the stuff that must be provided by us - the business- should be wired to Payloadcms for convenient editing." | Owner chat (relayed in `msg_3370f57e86b6`) |
| 2026-11-19 | Keep the first Korean value (A) in all 17 fold conflicts. | Owner decision (relayed in `msg_3370f57e86b6`) |
| 2026-11-19 | Restart Undine as the money reviewer. | Owner decision (relayed in `msg_3370f57e86b6`) |
| 2026-11-19 | Split coordination into backend and frontend roles after this rebuild. | Owner decision (relayed in `msg_3370f57e86b6`) |
| 2026-11-20 | [Member and guest event tickets](#member-and-guest-event-tickets-20-nov) | Owner chat (relayed by the coordinator) |
| 2026-11-19 | "UI can be styled as needed, modified- prioritize backend work." Supersedes the 18 Nov priority order without dropping requested UI corrections. | Owner chat (quoted in the master plan) |
| 2026-11-21 | [Owner answers: sourcing, UI review, main push, auth adoption and admin setup](#21-nov-owner-answers). All 22 [retained items](#open-work-retained-by-the-owner-21-nov) marked Keep. | Owner answers to master plan sections 3–4 |
| 2026-11-21 | "all lanes, Claude only writes files". Codex sessions read and review, reporting by message only; main's single writer is a Claude Maintenance session. Widens the 18 Nov UI-workflow rule. | Owner chat (relayed by the coordinator) |
| 2026-11-22 | [Owner rulings: no blocking gates, forward-compatible orders, single membership token, editions, frame and controls, checkout, policy pages, idle Codex lanes](#22-nov-owner-rulings) | Owner chat (relayed by the coordinator) |
| 2026-11-23 | [Owner rulings: /vault, `.history` kept, mechanism branch retired, `.inbox/` ignored, headings, local database migrated, legacy tickets server deleted, 8 GB builds, two locks per event, guest ticket plan, Unlock-hosted passes, guest QR to the member, NFC launch scope, Unlock door authority, stripe.press product page, guest-ticket changes](#23-nov-owner-rulings) | Owner chat (relayed by the coordinator) |

### Member and guest event tickets (20 Nov)

**Owner, verbatim (20 Nov):**

> "Guest tickets are eligible for Part I entry but only standing and no gift; Part II with less drink benefits  (this can stay ambiguous; will be decided later)
> Members are free, and they get the full benefit as described"

**Owner, verbatim (earlier):**

> "I want to separate the 2 in price and benefit; one for the members, one for the guests. The guests are not  given gifts."

**Owner, verbatim (23 Nov), confirming the two locks:**

> "locks indeed are twofold"

**Superseded 24 Nov.** Owner, verbatim: "One lock + guest label at door". One Edition I lock per event, a distinct key per admission, and staff see guest or member at the scan. The two-lock text is kept as history.

**Coordinator implementation note (ours, not an owner quote):** Each event has two Unlock locks, one for member tickets and one for guest tickets. Design and test against two lock addresses per event; never assume a single lock. The guest ticket plan and Unlock-hosted passes were approved on 23 Nov; see the [23 Nov rulings](#23-nov-owner-rulings). The grant signer issues the free member ticket. Guest pricing is an unset sale fact for later; it does not block launch. The exact Part II drink benefit for guests stays open by the owner's choice.

**Owner, verbatim (20 Nov):**

> "Door check-in begins at 20:30"

> "Part I : 2030-2230; Part II: 2300-0200"

> "Event date is december 18th"

**Coordinator scheduling note (ours, not an owner quote):** The owner did not state a year; we take this to mean the next 18 December, Friday 18 December 2026. All times are Asia/Seoul. Door check-in and Part I start at 20:30 on Friday, so no separate door field is needed; `commerce-events.partIStartsAt` covers both. Part I ends at 22:30 (`partIEndsAt`). Part II starts at 23:00 on Friday and ends at 02:00 on Saturday 19 December; `commerce-events` does not yet have fields for it.

### 21 Nov owner answers

Owner chat: "Look at the answers in section 3. It'll contain the rest, and then go."
The quoted column preserves the owner responses verbatim. The final column
records scoped follow-through, including coordinator interpretations and
proposals where noted.

| Item | Owner, verbatim | Scope and follow-through |
| --- | --- | --- |
| 1. NFC card reader | "overseas? I'll check" | Tentative, not a purchasing decision. Korea was quoted at ₩41–47k and overseas at ₩35k in the coordinator proposal. |
| 2. Print route, LED colour, thickness, iPhone models | "iPhone Air" | Include iPhone Air in testing; no decision on the other three choices. |
| 3. Card key custody | "Sure" | Accepted coordinator proposal: the setup master key stays offline; the server holds only the tap-check key as a secret. Not a credential change or activation approval. |
| 4. NT4H2421 listing and customs code | "I'll do it there" | Owner handles this on AliExpress. |
| 5. Shop and checkout margins | "Okay let's first see B" | Coordinator options: A 16/30/30, B 20/64/15vw (UI-Commerce recommendation), C 20/48/120. Build and show B; do not land it on the strength of this answer. |
| 6. Phone bottom-bar strip | "Hideaway has a separate component that visually covers the area the same way. We're keeping the bottom menu in the bottom frame, so maybe no" | Coordinator reading: tentative no strip, with the bottom menu kept in the frame; verify in the phone browser. |
| 7. Mersi carved-frame placement | "The main product explanation could have it as the top hero" | Explore the product explanation at the top of the hero; the answer does not select frame placement for the footer, shop or product cards. |
| 8. Push main | "sure" | Approved `888b97f2` only. Maintenance verified `ac13e304` as its ancestor and the live remote tip, fast-forwarded origin/main to the approved SHA, and rechecked the remote ref. No later push is approved. |
| 9. Adopt rebuilt auth branch and retire old branch | "sure" | Accepted rebuild direction (five patches on main). Execution waits for Auth's completeness confirmation and a coordinator adoption packet; the one-branch rule has not changed. |
| 10. `codex/nav-restore` | "Check" | Coordinator check: five owner-directed Warp intro commits at `08ab5c4d`, with conflicts in three Warp files. Keep for a scoped port, not stale deletion. |
| 11. Approver and super-admin setup | "I will set it in admin" | Owner does this in Payload admin at activation; no personal addresses in the repo. |
| PortOne 바로오픈 application | "This can only be done once we have a running site" | Owner action once the site is running; replaces the earlier before-Monday wording. |
| VPS review copy | "this weekend" | 21–22 Nov, not the December window in the coordinator's draft. Timing is not authorization to deploy. |
| File authorship (owner rule) | "all lanes, Claude only writes files" | Widens the 18 Nov "Only Claude may write files" from the split UI workflow to every lane. Codex sessions may read and review, reporting by message only; main's single writer is a Claude Maintenance session. |

See the [road to launch](#road-to-launch-21-nov) for the
coordinator's proposals, separately from these decisions.

### 22 Nov owner rulings

The quoted column holds the owner's words verbatim, taken from the coordinator's
record of the 22 Nov chat (`OWNER-ANSWERS.md`, 22 Nov sections, and
`owner-quotes-ledger.md` for the frame, Help, mobile button, Codex and editions
rows, unless the row names another source). Where it says "not quoted", no owner
words are on record; the facts in that row are ours or the catalogue's. The last
column is always our reading, not the owner's.

| Ruling | Owner, verbatim | Our reading and follow-through |
| --- | --- | --- |
| No blocking gates | "Taking payment, look, we need to test everything. So I need everything to work. You know, whatever is blocked should be like, just assume stuff works and just make note of what would change if we actually do make everything work." | No sale gate: R1 becomes a note, not a guard. Anything blocked on a missing fact, provider or approval proceeds as if it works, and the lane records what changes once it is real. Unchanged: no real funds, no secrets, pushes and VPS deploys need the owner's OK on an exact version. See [ADR-0033](../../adr/0033-no-blocking-gates-assume-it-works.md). |
| No legacy compatibility, but forward-compatible | "A past paid order does not exist. I told you that. This is completely new. We don't need to consider, backwards compatibility." Follow-up: "Yeah, but another thing about it, the system itself should be backwards compatible, so that we, you know, whatever happens later on," | No migration or handling for older orders, because none exist. New orders record the rule version they were sold under, so a later rule change never breaks them. See [ADR-0034](../../adr/0034-no-legacy-orders-forward-compatible-rules.md). |
| Never "coins"; single membership token per account | "Coins one? Coins? And why do you keep on saying coins? It's not the same. Don't say coins. And it should not be coins. It should be whatever we're selling them. It would be one of the three products, which should just say the product's name." Then: "It is a single token rule. Membership token rule. That's what it is. Single membership token per account." | The rule is one membership token per account, per token type; a future token type may have its own rule. Copy names the product, or says "membership". The nine "coin" strings in `messages/en.json` (Auth-owned components) still need product names. See [ADR-0035](../../adr/0035-single-membership-token-per-account.md). |
| Editions are separate products | "You do understand what we're selling, right? How many variants we're selling? Don't tell me you forgot that." Also "each edition will actually be a separate product" (quoted in UI-Commerce's pause state, 22 Nov). Prices: not quoted. | Three products, no edition picker at checkout: book only KRW 35,000 (no ticket, no token); édition personnelle KRW 82,000; premium KRW 329,000. The prices come from the product catalogue, not an owner quote. All launch together ([ADR-0031](../../adr/0031-all-editions-launch-together.md)). |
| Frame and phone bar | Frame: "Wait, the bottom bar is missing on desktop, but okay, so what all I need is for the visually the frame to be four-sided. It doesn't matter by what." Shrunk windows: "That's why I was testing for touchscreens, because there could be cases where you just, you know, shrink your browser to make it smaller when you're, you know, browsing the net on your" / "on your laptop." Phone bar: "What I wanted was the bottom bar to be it should take over the frame. In terms of the role. So it should either be fucking black, as the frames are, or it should not be there at all. And it's too fucking fat right now." | Desktop frame is four-sided at every width, including shrunk laptop windows. The phone bottom bar is the frame's bottom side, black and thin. |
| Help and mobile controls | Help: "Why is the help button still saying help? I thought I wanted an icon. And it needs to be smaller. It needs to be shorter. It needs to be more subtle, too." Mobile buttons: "If the buttons on mobile are that fat because of some rule that we enforced, and we could lax it so that we visually make it shorter or thinner and still allow a wider hitbox. Just a mobile." | Help is an icon: small, short, subtle. Mobile buttons may look smaller, but keep a 44px hit area; mobile only. UI-Shell builds both in one packet on top of the black bar. |
| Checkout additions | "The phone input may be nice. It's but you know, we just set the country automatically to Korea. And confirm with undo. Yeah, maybe. Pop-up toasts are nice too. I don't need to show them in line. As a matter of fact, if there are failures during payment, it's probably better to show them as toasts." Then: "The progress bar, I agree, but maybe the progress bar could be the thing that, as long as it doesn't rerun for every step, but it, you know, like it doesn't, if I am step on step 2 and then go to step 3, it goes up, you know, goes from 0 to 2 and then 0 to 3. As long as it could go from 2 to 3, 3 to 4 like that, I think maybe the progress bar could be something." | Payment failures show as toasts, not inline; this overrides the "results inline" default for payment failures only. Phone input with the country fixed to Korea. Confirm-with-undo only where it fits. The progress bar animates from the previous step to the next, never from zero. UI-Commerce builds these in checkout rev 5. |
| Policy pages | "The terms of use page has a weird layout. I mean, the topmost part with its page title is fine, but below, it looks weird. It looks half done, too. I think we should just bring over what we did from the hideaway for using showing the policy page. I think I had a layout for them." Then: "Yeah, today's Hideaway Docs layout is good. That's not what I saw, though." (both from UI-Content's policy packet notes) | Policy pages match The Hideaway's terms type and spacing, in our font. A plain "Legal" eyebrow replaces the hard-coded `/shop` back link. Packet C is in Codex review. Open owner calls: heading weight in Helvetica, and "Legal" staying English in Korean until translated. |
| Phone bar size (correction) | Not quoted. The coordinator relayed it as the owner's exception: "36px band, 42px bar targets". | The phone bottom bar is a 36px band; its controls keep 42px touch targets. This is an owner exception to the 44px touch default and corrects the "thin" reading above. |
| Codex lanes pause when idle | "Sorry, I was saying as long as codex lanes are not busy, they should stop or pause." | Codex lanes also pause once idle. Reviewers finish only their current review; queued items wait. |

### 23 Nov owner rulings

Same columns as above. Quotes come from the coordinator's relay of the owner's choices on 23 Nov.

| Ruling | Owner, verbatim | Our reading and follow-through |
| --- | --- | --- |
| The CMS moves to /vault | "change the admin pathname from /admin to /vault." On redirecting the old path: "No redirect (Recommended)". | Payload's `routes.admin` is `/vault` and the route folder is `src/app/(payload)/vault`. Every CMS screen follows: `/vault/login`, `/vault/collections/*`. `/admin` is not redirected and simply 404s. Staff magic-link and code callbacks now point at `/vault`, so a link sent before the switch lands on a 404; asking for a new email fixes it. The unused Hideaway AdminBar links are left alone (Hideaway exclusion). Auth's `/vault` packet carries the code; this plan and the deployment docs carry the paths. |
| `.history` is kept | "I recanted the deletion and would like it kept" | The `.history` folder stays, gitignored; the coordinator restored it. The Hideaway boundary check skips it. |
| The mechanism branch is retired | "Delete it, update rule (Recommended)" | `codex/auth-payment-nfc` is deleted. AGENTS.md now says mechanism work starts from `main` in its own worktree and lands through `main`'s single writer. |
| Lane mailboxes are ignored | "Yes, ignore .inbox/" | `.inbox/` (Orca lane mailboxes) is in `.gitignore`. |
| Headings typography | "Headings follow the same rule - Helvetica with Pretendard fallback" | Headings use the body stack: Helvetica, with Pretendard for Korean. The condensed-bold fix maps each weight to a local Helvetica Neue face. |
| The local preview database is migrated | "Yes, migrate it" | Backed up first, then migrated from 10 to 23 recorded migrations. Migrations landed after that (E2's `20261122_160100`) are not yet applied locally. |
| The legacy PortOne tickets server is deleted | "Yes, delete it" | Removed from `main` (`b02f50fd`). |
| Builds get 8 GB | "Yes, 8 GB for builds" | `build:guarded` runs with `--max-gib 8`; checks stay at 4 GiB and dev at 6 GiB. AGENTS.md states the new default. Builds still run one at a time, inside the 15 GiB aggregate and 10 GiB headroom. |
| Two locks per event | "locks indeed are twofold" | Each event has two Unlock locks, one for members and one for guests. Design and test against two lock addresses per event; never assume one. The owner to-do and the event lock settings now say so. Superseded 24 Nov by "One lock + guest label at door". |
| Guest ticket plan approved (recipient revised below) | "Okay, push and go ahead with the guest ticket plan and use unlocks passes." | NFC's plan (`msg_dd86bc386137`). When a registered guest's claim succeeds, the same transaction records one Guest Ticket grant intent. It is idempotent per admission and binds the recipient only through the verified claimant. A separate authorised worker dispatches it later. No QR or pass is shown before a matching receipt. Activation and the door resolve the lock by entitlement tier. One EVENTS event holds both locks, and capacity is shared. |
| Unlock-hosted passes | "Okay, push and go ahead with the guest ticket plan and use unlocks passes." (same message) | Wallet passes come from Unlock (Locksmith `/v2/pass/{network}/{lock}/{keyId}/ios` and `/android`), not from an issuer of our own. To confirm with Unlock before launch: what the pass route exposes (privacy), whether Google pass object IDs collide across the event's two locks, and how check-in behaves in the native EVENTS app. Superseded 26 Nov: passes come from our own Apple and Google issuers (see [26 Nov owner rulings](#26-nov-owner-rulings)). |
| Guest QR goes to the paying member | "Oh... hmm. Let's make it members receive the QR. The members can send it to the guests right? And we can check the QR at the door and have each qr be idempotent(not-usable-by-multiple)" | Revises the guest ticket plan row: the recipient is the paying member (the 16 Nov rule restored), not the claimant. Members pass the QR on to their guests. Each QR is single-use at the door. NFC is sending an impact note for the rest of the plan. |
| NFC launch scope | "Oh btw NFC does not have to be fully functional at first-deployment; the requisite is that our system can accommodate the NFC functinality with stress-resistant, field-ready level of security, reliability and resilience." | NFC need not be fully working at first deployment. What launch needs is a system that can take NFC with field-ready security, reliability and resilience under stress. Recorded in the road to launch (2–8 Dec row). |
| Unlock is the single door authority; phone test after preview | "2. Yes, but that will have to come AFTER we first have the site running for preview. That's when the staff will test 3. As stripe.press does! 4. yup" (item 2) | Unlock's EVENTS app is the only door authority. Every entry, including the staff name fallback, goes through Unlock; our system only reads check-in status. Staff run the real-phone single-use test (second scan, copied screenshot, name then scan, offline) once the preview site is up; it is an after-preview gate in the road to launch. |
| The product page follows stripe.press | Same message (item 3) | The product page copies stripe.press: the art / 3D book stays pinned while the purchase column scrolls. |
| Guest-ticket changes approved | Same message (item 4) | NFC's impact note (`msg_38017266dcd6`) is approved, with check-in now Unlock-only. |

### 24 Nov owner rulings

Same columns as above. Quotes come from the coordinator's relay of the owner's words on 23–24 Nov (Maintenance's mailbox).

| Ruling | Owner, verbatim | Our reading and follow-through |
| --- | --- | --- |
| The receipt PDF library is pinned to its latest version | "I liked it to be, you know, latest... If we have to fix it, I'd like to make it the latest thing that we fix it to." | The order receipt PDF uses `pdfmake` 0.3.15 and `@types/pdfmake` 0.3.3, pinned exactly (receipt r7, `2c3b2692`). Receipt r6, pinned to 0.3.11, did not land. A later bump also goes to the then-latest exact version. |
| Ticker crown and tape player are out of scope for the first release | "No , stash ticker crown. ANd also tape player. They're both out of scope for this initial release" | Removed from `src` with their own tests (reading cleanup r3). Both are kept whole on branch `xnxchoi/stash-ticker-tape-20261124`, bundled in `~/orca/archives/sphmrs-branches-20261124/`. The catalogue keys, public tape assets and `src/hideaway` stay. |
| Sleeping branches and worktrees are cleared | "we already have a bunch of commit... We have a lot of sleeping commits or workbenches too. We gotta take care of them, man." | Branch-lifecycle sweep: 133 local branches went down to about 40, and 32 worktrees to 21. Every deleted ref is bundled first in `~/orca/archives/sphmrs-branches-20261124/` (per-branch table in `SWEEP-REPORT.md` there). |
| Remote and unclear branches: read each one, then delete only when sure | "as long as archive means you taking a look at every single one of them and assessing with confidence that, you know, you either need it or you don't, and, you know, taking the appropriate measures and then deleting them maybe. If that's the case, go ahead." | Each branch was read (unique commits, diff, owning lane or decision) and given a reason with evidence. Eight remote and eight local branches were deleted after bundling. Kept: the owner's branches, `feature/product-production` until its design docs landed (now on `main` as ADR-0036–0044), and anything with unlanded work. |
| Unrecognised sleeping worktrees are removed | "There are at least 9 work trees related to this repo that I do not completely recognize and are either detached or are just asleep... just check and remove and tell me if they're not to be removed right away." | Six nested checkouts were removed after archiving their ignored proof scripts and uncommitted files. Parent lane folders and packet directories stay. |
| After a pause, every lane recovers its state first | "a lot of them were in the middle of something when we had to pause, so just make them... check back with whatever was going on up until then and ensure that they don't lose anything and locate everything they might have had. The inbox, the previous inbox, the plans, the previous plans, everything." | Each lane checks its transcript, pause notes, current and old mailboxes, `.inbox/`, this plan and its git state before resuming. Loose work goes to a named branch, never detached. |
| The FX opt-out is cleared | "Look, I'll give you the clear, okay?" | FX opt-out r3 landed (`f0396ca7`); pages may hold the FXFrame band off, and the policy pages do. |
| The sign-in recipient line reads "Code sent to" | "Yeah, code sent to member@example.com is so much bette…" (cut short in the relay) | English is "Code sent to" before the address (`c1064ec3`). The Korean value stays empty until translated; the Korean pass left it out because its English changed. |
| Personal-data pages follow standard web security | "Isn't this like web security 101? Why are we like treating this like some pioneering shit?" | Recorded in AGENTS.md ("Personal-data baseline") with the `sphmrs-personal-data-pages` skill. Reviewers fail a change that exposes personal data without the checklist's safeguards. |
| The owner's `articles/` folder is local only | Relayed by the coordinator; no verbatim quote. | The top-level `articles/` folder of example essays stays untracked: never committed, moved, formatted or gitignored without asking. UI-Content reads it to seed the local database. |
| Refunds close 3 days before the event | "Refund is only possible 3 days prior." | Refunds are possible only until 3 days before the event's Part I start, enforced by the admin refund action; a verified PortOne-side cancel is still reconciled. This refines the refund lines in [Your decisions so far](#your-decisions-so-far) (15 Nov "no refunds after purchase except by hand"; the cancelled-event full refund). Open for the content owner: the policy page copy (the Hideaway as-is draft) needs this rule. |
| Membership-included editions are not refundable; the book-only variant is | "Well, refunding the book is impossible for the main membership included one- we talked about this already. We're going to give them an entry in the magazine - personalized; it's custom-made, so it's subject to the "No Refunds" rule."<br><br>Correction, same day: "huh? no, the cheaper variant is not customized and subject to return." | Only the membership-included editions (book, ticket and the rest, and the premium) are custom-made and not refundable. This reaffirms [Your decisions so far](#your-decisions-so-far): 14 Nov "Customised product, so no returns" and 15 Nov "One refund rule: no refunds after purchase except by hand". Their personalised magazine entry is part of the edition and is what makes it custom-made. The cheaper book-only variant is not customised: it can be returned and refunded. The admin refund button covers the book-only variant (no event cutoff) and guest ticket orders (the 3-day cutoff above). An owner-initiated PortOne cancel (for example, a cancelled event: 15 Nov "Cancelled event: full refund through PortOne") is still reconciled. |

### 26 Nov owner rulings

Same columns as above. Quotes come from the coordinator's relay of the owner's words on 26 Nov.

| Ruling | Owner, verbatim | Our reading and follow-through |
| --- | --- | --- |
| Wallet passes at launch: Apple and Google | "Apple AND Google." | Launch offers both an Apple Wallet pass and a Google Wallet pass. |
| Our own Google Wallet issuer | "Yeah, well, Google Wallet issue account." | Google passes come from a Google Wallet issuer account of our own, not from Unlock. Replaces the 23 Nov "Unlock-hosted passes" row for Google. |
| Our own Apple pass, built with passkit-generator | "if the Apple Wallet Pass can be customized, I would actually like to ... not have to do too much extra" and "And the passkit generator please" | Apple passes are our own, customised, and built with the `passkit-generator` library (approved), keeping extra work small. Replaces the 23 Nov "Unlock-hosted passes" row for Apple. |
| Desk recheck after an amber scan | "They can obviously go to desk and ask for a recheck." | Amber still refuses entry at the scanner; the guest can ask the desk for a name and ID recheck against the guest list (ADR-0045). |

### 29 Nov owner rulings

| Ruling | Owner, verbatim | Follow-through |
| --- | --- | --- |
| Ship the vendored stripe.press assets | "I have the rights, ship them" | Courtney relayed the decision in `msg_f9e9b707f7ca`. It supersedes the 26 Nov redistribution hold for `public/vendor/stripe-press`; Wave 1 uses the normal artifact. TLS and public cutover still need separate approval. |
| Defer phone verification for launch purchases | "Drop phone for now (Recommended)" | Courtney relayed the decision in `msg_9e654ec8ff8e`. Wave 2 purchase eligibility requires a signed-in active member with verified email, without requiring a phone binding by default. Keep the existing rate limits and one-membership-per-account allowance. Auth-editions owns the narrow, reversible eligibility change; production carrier trust remains off. This does not open sales or change Wave 1. |

**Wave 2 acceptance (b) - real new-buyer eligibility on the production origin.** Verify that a signed-in active buyer with verified email and no phone binding can proceed, a buyer without verified email cannot, and restoring the phone requirement rejects a buyer with no phone binding. Use the real eligibility path in approved TEST runs where possible. Pending Auth-editions implementation, Review-B review, and acceptance evidence.

### 25 Nov coordinator decisions (under the owner's delegation)

These are the coordinator's decisions, not owner rulings. The owner delegated them; his own words are quoted where given.

| Decision | Basis | Follow-through |
| --- | --- | --- |
| Each event may carry a separate Guest lock, built behind a switch that stays off | The owner leaned towards "a separate ticket" (relayed by the coordinator). His 24 Nov ruling "One lock + guest label at door" remains in force while the switch is off. | AMW's separate Guest lock r2 (`448e845f`): with `UNLOCK_SEPARATE_GUEST_LOCK_ENABLED` unset nothing changes; the Guest lock must differ from Signet, and once set both locks stay pinned. |
| Door rule: amber means refuse | Coordinator decision, 25 Nov | A door scan that shows amber is refused entry. |

## Change log

Every change with its impact, newest first.

| Date | Change | Touches | Breaks or kept | Status |
| --- | --- | --- | --- | --- |
| 2026-11-26 | Wallet pass art: owner pick B (Medici Cypress Darker -1 #02221B + Saffron Amber #FB9342), BrandMark logo; icon placeholder until the owner's logo. | `public/wallet-pass/` logo and icon PNGs, the Apple and Google pass colours, the recovery rate-limit test | Both own-pass switches stay unset | Landed (Review-B PASS) |
| 2026-11-26 | Shop slice G: stripe.press detail panel, page blocks from the edition count, rail/idle-advance fixes, featured-to-shelf lift; the section after the shelf is a real section, content TBD with the owner. | /shop scene, its EN/KO keys, the shop PRODUCT.md | Public release still waits on redistribution rights for the copied chunks | Landed (Review-B PASS) |
| 2026-11-26 | Own Apple + Google Wallet passes landed off; live use waits on the owner's issuer files, the pass art and the Polygon QR signer check. | Wallet pass issuers (`OWN_WALLET_PASSES_ENABLED`, `OWN_APPLE_WALLET_PASSES_ENABLED`, both unset), the new `passkit-generator` 3.7.0 dependency, refused-QR reason codes | Unlock-hosted pass code unchanged and off; the Apple pass refuses without its art | Landed, off (Review-B PASS) |
| 2026-11-26 | Ledger: the owner's 26 Nov wallet-pass rulings recorded verbatim (Apple and Google passes at launch, our own Google Wallet issuer, our own Apple pass with passkit-generator) and the desk recheck; the 23 Nov Unlock-hosted passes row marked superseded | Decision ledger (23 and 26 Nov owner rulings) | The landed Unlock-hosted wallet pass code is unchanged and stays switched off | Recorded |
| 2026-11-26 | Footer redesigned in the owner's palette (Imperial Plum Darker -2 + Mauve-Bone; footer-only tokens); the lifted page's bottom radius is 32 px, concentric with the frame (owner, 26 Nov) (Review-B PASS, 2fec79fb) | Site footer, footer locale switch, seller disclosure, global footer tokens | Colours change only in the footer | Landed |
| 2026-11-26 | /sign-in uses PageFrame, one typeface, a step-aware heading and a recovery page (owner critique, 26 Nov) (Review-B PASS, e15f6408..99cd9617) | /sign-in, sign-in code step, recovery page | No footer jump; the code step's title is the page heading | Landed |
| 2026-11-26 | /sign-in is a real page (all methods visible, provider-derived note); the desktop auth modal is anchored by its top (owner: modal re-animated) (Review-B PASS through e15f6408) | /sign-in, auth modal and phone tray, header Sign in | Header and control-bar Sign in hide on /sign-in | Landed |
| 2026-11-26 | Shop: book3d removed; scene sounds on the owner's Kenney CC0 files, played only after a trusted gesture while the scene is mounted. The shop's scene hooks moved to .tsx (fixes the component-source-layout failure on f9042646) (Review-B PASS) | /shop scene, book sounds, src/components/commerce/book3d removed | book3d gone; sounds stop when the scene unmounts | Landed |
| 2026-11-26 | Slice N landed: below 900 px the shop opens on the stripe.press scene, a phone's card gives way to its rising details, and every shop control has a 44 px touch target (Review-B PASS) | /shop narrow layout, product addresses | Width toggle removed | Landed |
| 2026-11-26 | /shop on the vendored stripe.press scene (slices A-D + listing timing) landed; public release waits on redistribution rights for the copied chunks (owner). The owner's 9 book files (book.glb + 8 audio) are now tracked, byte-identical; his copies are archived in ~/Archive/sphmrs/owner-book-files-20261126/ | /shop, book scene, public/vendor/stripe-press, public/assets/three/book | Public release held on rights | Landed; release held |
| 2026-11-26 | Wallet activation r2 landed disabled: canonical block pin, a shared deadline that aborts, untraced RPC fetch, and null-body RPC statuses that cannot throw (Review-A PASS to land disabled; activation HOLD) | Wallet pass holder check, Polygon RPC check | Nothing changes while UNLOCK_HOSTED_PASSES_ENABLED and UNLOCK_GOOGLE_WALLET_PASSES_ENABLED stay unset | Landed disabled; activation held |
| 2026-11-26 | Key-job guarded units, kj-guard fence/reap/unfence and first-run allowlist landed (inert); VPS use needs rehearsal, VM acceptance and per-step goes (Review-A PASS, K4 r3) | Key-grant worker, deployment units, kj-guard, key-grant scripts | Nothing installed or enabled anywhere; the worker's scope check applies only in first-run mode | Landed inert |
| 2026-11-26 | Door: amber still refuses at the scanner; desk name/ID recheck against the guest list admits the real holder (owner, 26 Nov). ADR-0045 amended | Door procedure, desk guest list, staff instructions | Door refusal on amber unchanged; disputed keys reissued by the lock manager after the event | Accepted; live verification pending |
| 2026-11-25 | P0: reconciliation 409 on built servers (Turbopack createRequire) fixed; preview d7409895 still carries it until the next deploy. The ledger binds the adapter's own Drizzle by static import (Review-A PASS: built ledger binds drizzle 0.45.2 / pg 8.20.0, no createRequire in the ledger chunks); the test commit is held | PortOne reconciliation ledger | Fixes reconciliation on built servers | Landed; preview fixed at next deploy |
| 2026-11-25 | Wallet pass (a) landed disabled: Add to Apple Wallet and Add to Google Wallet on the member ticket page, served from Unlock-hosted passes (Review-A: OK to land disabled; HOLD live activation). Activation waits on a serve-time ownership/validity check (or a verified no-transfer invariant for the Edition I lock) plus a rate-limit boundary test | Member ticket page, event-pass endpoint, guest ticket authority, EN/KO catalogue | Nothing changes while `UNLOCK_HOSTED_PASSES_ENABLED` stays unset everywhere; no buttons show | Landed disabled; activation held |
| 2026-11-25 | Key-grant alerts and VPS units landed (Review-A PASS, r5): email alerts for the key-grant tick (Zoho, one per kind per hour) through a durable spool and a separate mailer; systemd unit templates for the tick, its timer and the mailer; a tick deadline that gates every pass; the owner's procedure to move a member's Signet to their own wallet (cancel and reissue) | Key-grant tick, key worker, seat release, `deployment/` | Nothing installed: the timer and the mailer stay off until deploy step s8; `KEY_GRANT_POLYGON_LIVE` stays unset | Landed locally, off |
| 2026-11-25 | Pre-sale refund notice landed: the refund rule shows before the sale on edition pages, checkout and guest Tickets. Personalised membership editions say no refund, the book-only edition says refundable, and guest Tickets show the cutoff 3 days before Part I. The server re-derives the terms before every Pay and resume, and re-checks them under the event lock | Edition pages, shop cards, checkout, guest Tickets, PortOne initiation | Follows the owner's 24 Nov refund rulings | Landed locally. The lock-race answer (500 instead of "quote changed" when the cutoff moves during checkout) was fixed forward in 29c3c600; native settlement test 21 of 21 |
| 2026-11-25 | Polygon RPC is Alchemy (the owner's choice), checked by a read-only RPC check. The RPC URL is read only from an owner-only file through a checked loader (Alchemy URL shape, no redirects). Live gates left: run the checker on the tick server (the preview VPS), prove the scheduler raises the over-cap alert, then the owner's go | Key-grant tick and recovery scripts, signer, `deployment/KEY-GRANTS.md` | Off by default: `KEY_GRANT_POLYGON_LIVE` stays unset; the check only reads | Landed off; three live gates open |
| 2026-11-25 | Polygon finality landed, switch still off (Review-A PASS, r6 to r10 plus docs): a grant settles once its block is finalized, with the finalized block's canonical hash and the receipt's parent-hash ancestry checked; an over-cap alert and a one-shot, reconcile-only recovery command for one recorded grant. Live gates still open: the owner's RPC choice and proof that the scheduler raises the alert | Key grants, key-grant tick, `deployment/KEY-GRANTS.md` | Off by default: `KEY_GRANT_POLYGON_LIVE` stays unset, so no Polygon transaction is built, signed or sent | Landed off; live waits on the two open gates |
| 2026-11-25 | Admin refunds landed (Review-A PASS, r5, plus the tick-log follow-up): a cancel made on PortOne's side is reconciled through the signed webhook; staff cancel from the admin with a write-ahead record; guest Tickets refundable until 3 days before Part I; the book-only edition refundable, membership editions refused; an Unlock seat is released only after its key is invalidated, swept by the key-grant tick, which reports sweep failures | Orders (refund record, new migration `20261124_140000_order_refund`), PortOne webhook, admin refund, key-grant tick | Refund rules follow the owner's 24 Nov rulings; nothing refunds a membership edition | Landed locally |
| 2026-11-25 | Polygon key grants landed, switched off (Review-A PASS, r5): S1 go-live switch `KEY_GRANT_POLYGON_LIVE`; S2 the key-grant tick catches up owed keys and reconciles refund cancels run from the owner's wallet; S3 signer recovery runbook (`deployment/KEY-GRANTS.md`, `deployment/SIGNER-RECOVERY.md`). A receipt counts only when it sits in the canonical block at its height (block-hash finality) | Key grants, refund cancels, signer host | Off by default: with the switch unset no Polygon transaction is built, signed or sent; no signer, RPC, broadcast or activation is set up | Landed off; goes live only on the owner's switch |
| 2026-11-25 | Coordinator decisions under the owner's delegation: a separate Guest lock per event, built behind a switch that stays off; at the door, amber means refuse | Event lock configuration, door check | Nothing changes while the switch is off; the 24 Nov one-lock ruling stays in force | Recorded |
| 2026-11-24 | Records sweep: decided items no longer read as open. Polygon one-grant check ticked done (22 Nov); two locks per event marked superseded by "One lock + guest label at door"; NFC sourcing answered 21 Nov and tags ordered 22 Nov; the owner's live Naver Pay rounds noted; the cancel authority (the owner's wallet) restated | Owner to-dos, event lock settings, lock ledger rows, ADR-0012 amendment, Polygon owner commands | Schedule and records only; earlier text kept as history | Recorded |
| 2026-11-24 | Launch moved to about 26 Nov. Owner, verbatim: "we need to launch in 2 days"; "Admin refunds, guest invites deadline is tonight. Polygon keys too. sandbox live tomorrow 2am." The one-grant check is done; Auth will send the transaction facts. | Tonight's landing queue: guest invites, Polygon keys, admin refunds; the sandbox goes live at 02:00 on 25 Nov | Schedule only; no behaviour change | Recorded |
| 2026-11-24 | Owner rulings of 23–24 Nov recorded: pdfmake pinned at latest, ticker crown and tape player out of scope, sleeping branches and worktrees cleared under the read-each-one standard, recovery after a pause, FX opt-out cleared, "Code sent to", personal-data baseline, `articles/` local only | Receipt PDF dependency, reading surfaces, branch and worktree hygiene, sign-in copy, review checklist | Ticker crown and tape player leave `src` (kept on a bundled branch); no other behaviour change | Recorded |
| 2026-11-23 | Unlock is the single door authority, with a staff phone test after preview; the product page follows stripe.press; NFC's guest-ticket impact note approved (owner) | Door check-in (read-only status on our side), road to launch after-preview gate, product page layout, guest ticket flow | Our system no longer records door entry itself; check-in is Unlock-only | Recorded |
| 2026-11-23 | Guest QR goes to the paying member, single-use at the door; NFC need not be fully working at first deployment (owner) | Guest ticket recipient, door QR check, road to launch NFC scope | The claimant-bound recipient in the earlier guest ticket plan is revised; NFC's impact note follows | Recorded |
| 2026-11-23 | Guest ticket plan approved; passes are Unlock-hosted (owner) | Guest claim transaction, Guest Ticket grant intent and its worker, activation and door lock resolution, wallet passes, the owner's Unlock to-do (one event, both locks) | No pass issuer of our own; no QR or pass before a matching receipt; three Unlock questions stay open until launch | Recorded; NFC and Auth build it |
| 2026-11-23 | Two Unlock locks per event, members and guests (owner) | Event lock setup, the owner to-do, ticket grant and check-in design | The single-lock assumption is gone; every lock-address setting and test takes two addresses per event | Recorded; mechanism work follows |
| 2026-11-23 | `build:guarded` cap 6 → 8 GiB (owner) | `package.json`, the tooling test, AGENTS.md | Other guards unchanged; cold builds (6–7 GiB) no longer stop | Landed |
| 2026-11-23 | The CMS moves from `/admin` to `/vault`, with no redirect (owner) | Payload `routes.admin`, the `(payload)/vault` route, staff login and magic-link callbacks, the deployment route table, the codemap | `/admin` bookmarks and staff links already sent stop working (404); everything else follows the new path | Landed with Auth's `/vault` packet |
| 2026-11-22 | Ledger sync: the 22 Nov owner rulings added to the decision ledger, verbatim where the owner's words were recorded, readings labelled ours | Decision ledger (one row and the 22 Nov rulings section) | No application, provider, deployment or branch change | Recorded on main, not pushed |
| 2026-11-21 | DOC-01: folded the master plan and owner answers into the canonical plan | Priority, 22 retained open items, road to launch and owner decision ledger | No application, provider, deployment, branch adoption or rule change | Recorded on main; review-copy and launch gates remain separate |
| 2026-11-16 | Evening status from the custodian: item 14 closed as settled by The flow from zero; the provider-fields to-do done; the owner-key approval added as a to-do; Where we are, work-order steps 7 and 8, and the flow's status lines brought up to date; the old diagrams marked superseded | The Plan tab, the ledger (one row: sign-in button colours), Answered | Nothing in code. The done Sunday block moved to History word for word. Item 14 stays on the Plan tab, ticked, so its NFC comment thread stays attached | Done; the diagrams are redrawn when the wallet and sign-up slices merge |
| 2026-11-16 | The plan was too long, so it is split into three tabs: Plan (open items, status, work order, the flow, the diagrams), Rules and History | The doc's layout and the repo copy only | Nothing deleted: ticked items, the ledger, the change log and finished cleanups moved to History word for word. 7 answered comment threads on moved items are detached and stay in the Comments list | Done; repo copy at 8ba0022 |
| 2026-11-16 | Activation comes back as the welcome page the card's first tap opens: a welcome, then adding a passkey on the phone. Guest invites stay members-only. Capacity is yours to decide; Signet is a free perk with the book | The activation page and its branch, NFC first tap, guest invites, items 15 and 16, ADR-0003, 0005, 0013, 0014 | Kept: the activation page and its screenshots, the guest invite as a members-only product. Changes: the passkey the page adds signs in and doesn't own the wallet; the page no longer gates the Signet | Plan and ADRs updated. Waiting on 17 |
| 2026-11-16 | You re-laid the flow from zero: social sign-up, a wallet we control created at payment, Signet non-transferable and non-refundable, a free launch-event Ticket for every holder, up to 2 extra Tickets bought by the holder, and the NFC card bound to the account | Sign-in (Apple and Kakao added; email code for sign-in only), the wallet and activation, guest invites, event tickets, refunds, NFC, ADR-0001 to 0003, 0005, 0009, 0011, 0012 | Breaks: the activation page, the passkey wallet owner, named guests and guest-pays, the 48-hour hold. Kept: payment, phone verification, the key queue and on-chain cancel, Safe address prediction, the separate paid product and its capacity admission | Written up as The flow from zero; activation paused at a0bd38f. Waiting on 15–17 |
| 2026-11-16 | Check-in moves to Events by Unlock (your direction on 13). Each event gets its own lock, each paid admission gets a ticket on it, and its QR is the entry. Staff scan with Unlock's EVENTS app, and Unlock marks the ticket used. Lost passkey recovery is decided too (social sign-in, new wallet passkey, old key cancelled); nothing is built for it yet | Events gain a lock; settling grants one ticket per paid admission; a refund cancels that ticket; ADR-0007 is replaced by a new ADR; the NFC card build (step 9); last night's door page | Kept: payment, admissions and capacity, the key queue, the on-chain cancel, guest invites. Changes: a refunded ticket must be cancelled on chain before the doors open, or its QR still works; cancels run only when called today, so they must run promptly. The door depends on a network connection and Unlock's service. Each event costs one lock deployment, plus one grant per ticket, in POL. Our door page is not merged | Impact reported. Next: the Base Sepolia test (a second scan, and the emailed QR to the concierge inbox), and your answers on 14. **Ours: the single-lock, paid-only issuance, and one-deployment cost assumptions are superseded by the [20 Nov member and guest ticket entry](#member-and-guest-event-tickets-20-nov).** |
| 2026-11-16 | Overnight. Merged into this branch: the Unlock adapter with a Base Sepolia test lock (keys granted live), the paid guest invite where the member pays (48-hour hold), and key-grant hardening (one signer queue across processes, stuck grants and cancels re-sent, refunds cancel the key on chain). A checkout bug that broke every card payment was found and fixed on main too. Wallet activation and door check-in are built, but each failed its two-reviewer UI pass (activation twice, the door once). Most fixes are done on their own branches. Next session: activation offers every passkey and re-shoots every state; the door takes its origin from configuration, then runs every gate and re-renders. Then both go back for review | Key grants, guest invites, checkout, three new admin tables with their migrations | Checkout now works end to end (it didn't before, on main either). Polygon is still refused in code until you approve it. All checks: typecheck clean, 3,010 tests with only the 2 known styling failures, every database test passing | Done; activation and door in progress |
| 2026-11-15 | Item 0 built and merged to main: every paid order now records the key it is owed. A separate worker can grant it once there is a wallet and an adapter. The one-unit-per-buyer limit is fixed | Settlement, refund hold, the buyer limit, and one new admin table with its migration | Payment, membership and admissions behave as before. No chain calls; nothing installed. Proven against a real PostgreSQL database: one record per payment, none after a replay or a failed commit. Codex review: six findings, all fixed, then passed. The table is created on the next deploy | Done, on main |
| 2026-11-15 | Sunday check: main builds for production. The guarded build needed a memory cap on its TypeScript step, now built into the script | Build script only | Nothing else changed. The server switch still waits for your go | Done, on main |
| 2026-11-15 | Researched the QR code Unlock emails guests. Unlock only sends it for locks marked as events, it never expires, and Unlock doesn't stop reuse. Our door checks Unlock's signature, and our admissions list allows each entry once | ADR-0007 notes; docs/qa/auth-payment-nfc/unlock-qr-verification.md | The guest lock must carry event details, or guests get no QR | Done |
| 2026-11-15 | Throwaway test signer created for Base Sepolia (item 5). Package versions are proposed as item 5a | This Mac only (\~/.config/sphmrs); nothing in the repo | Next: wallet activation, chain adapter and test lock, once you approve 5a and fund the signer | Done: 5a approved, signer funded |
| 2026-11-15 | You accepted Unlock items 0–7, five open decisions and Gemini's NFC proposal; they are now in the ledger and ADR-0004 to 0009 are marked accepted | Ledger, ADRs, capability contract; next, the key-grant record (item 0) | Item 3 changed: Unlock sends guests their QR key, so we send no email. Item 3 stays listed until its comment thread is resolved. Still open: the product name and three to-dos | Done |
| 2026-11-15 | Codex analysed the Unlock build. Recorded as ADRs 0001–0009 and a capability contract | Docs only: docs/adr/, unlock-capability.md, Waiting for you, items 0–5 | Nothing in code. Three findings: the sign-in passkey is reusable only if it is P-256, so activation may still need a new passkey; refund cancellation needs a separate authority from the grant signer; the buyer limit is still 3 in the code against your one. The key-grant record at payment can be built now, whatever you decide | Done: accepted 15 Nov |
| 2026-11-15 | Gemini's NFC proposal taken in: card tap verification (SUN), prompted and unprompted taps, and staff check-in by tap | Step 9 only: new NFC collections, `/api/nfc/*`, a `/welcome` handler | Nothing that works today changes. Six corrections, the main one being that door staff use the staff login, not a member field. It rests on activation decision 1, which you haven't confirmed yet. Review: `inbox/taken-in/` | Done: accepted 15 Nov |
| 2026-11-14 | Live card payment, one unit per purchase, membership on payment, business-info admin page with footer and policy pages | Card checkout, settle, membership, the site footer, terms, privacy and refund pages | Policy pages keep their current text until you fill in the admin page; the footer appears only once the required business facts are filled. The old ticket code still exists | Done, on `main` |
| 2026-11-14 | Stale branches deleted; finished branches now close right away | Repo only | Nothing; all archived | Done |
| 2026-11-14 | Sign-in and checkout accept sophomores.co | Sign-in, phone check, card checkout | Local development unchanged. At deploy, the proxy must pass the real address | Done |
| 2026-11-14 | Mechanisms moved to one branch | Every branch's scope | Nothing broken; no code moved | Done |

## Inconsistencies

Nine conflicts, each resolved below. Two of them affect Sunday: the phone check, and the legacy ticket checkout the Sunday build edits.

| Topic | What the documents say | Resolved as |
| --- | --- | --- |
| Units per buyer | Commerce launch plan, To-Do T002, T002 model and I3 spec say three, with gifts; scope review, reconciliation and Sunday spec say one | **One.** The old documents are superseded |
| Refunds | Four rules: not refundable before activation (To-Do:320); returns only *while* the key is not activated, the opposite (reconciliation:38); full refund until 3 Dec (policy drafts); physical-goods rules (launch plan) | **Decided 15 Nov: no refunds after purchase except by hand** |
| Guests | Launch plan: guests must register, and admission is tied to an account. Scope review: guests use the email key or check out without an account | **Scope review.** Guest check-in decided 15 Nov: staff scan Unlock's QR key against our admissions list |
| Membership gate | Launch plan: verify before taking part. Scope review: the guest invite skips the gate | **Scope review** |
| Wallet | Your original plan: Safe or Kernel. To-Do (13 Nov): address derived from email. Reconciliation (14 Nov): Safe with a passkey owner | **Safe with a passkey owner** |
| Payment ID on resume | The uncharged-recovery note and the I3 spec reuse the same attempt and forbid expiring it. The scope review wants one ID per attempt, with abandoned attempts expiring | **One ID per attempt**, reused only to resume that same attempt |
| Which checkout | The Sunday spec edits `src/lib/tickets/portone/config.ts`, but the scope review calls the old ticket checkout dead code | **Check at integration:** Checked: the shop uses the new checkout, but it borrows one payment-ID helper from the old ticket code, and `/tickets/payment` is still a live page. So the old code is not dead yet |
| NFC order | The member already holds a key before the first tap (your plan) · the key is minted after activation (reconciliation:28) · activation happens at arrival (To-Do) · first tap activates, then the card checks in (reconciliation:37) | **Superseded 15 Nov: members activate on the website right after payment; the card's first tap links the card, which then checks them in** |
| Network | Stale `unlock-shape` decision says Base; main assumes Polygon | **Decided: live on Polygon (16 Nov), tested on Base Sepolia** |

Other gaps still to settle:

- **Phone check on the web.** Research says a web page can't force an MMS (`phone-verification.md:105-108`). Before Sunday I test the real phone check once on sophomores.co. If it fails, registration falls back to email plus Google for the quiet launch.
- **Passkeys made on localhost** don't carry over to the real domain. No real users have them, so nothing is lost.
- **Support email.** The policy drafts use a Hideaway address; the To-Do uses `concierge@sophomores.co`. You set this in the new business-info page in the admin.
- **Stale-branch decisions still worth keeping:**
  - one Unlock lock per token type, because one key per address blocks holding two types;
  - our own lifetime cap on granted keys, because granting skips the supply cap;
  - a policy for stuck server transactions;
  - email-derived addresses can be guessed from an email list, which matters for the guest email key.
- **Same word, different things.** "Kernel" means both the unused token kernel and a wallet type. "Activation" means three different steps. "Product" means a coin, a magazine or a token. From here on: *wallet* for the Safe\*; activation for making the wallet passkey on the website; first tap for linking the NFC card; door for the event entrance; staff for an account with staff status, the only kind that can scan people in; check-in for a member or guest being let in at\* the door\*. The reconciliation calls the product a magazine; confirm that name\*.

## Bloat and redundancy

Most of the code bloat is I2. It adds about 2,600 hand-written lines (code, tests and evidence), plus a generated 11,800-line migration snapshot, all for an edge case that the standard checkout covers far more simply. The documents restate one admission policy in four places.

**Code to delete, once its replacement works** (you approved deleting dead weight):

- **I2 reconciliation machinery.** 97 files in its squash commit: `src/lib/commerce/portone/{accounting, admission, ledger-transaction, policy}.ts`, the reconciliations collection and its migration, and the tests. Delete it after step 4.
- **Legacy ticket checkout** (`src/lib/tickets/portone`). The scope review called it dead code, but it isn't: `/tickets/payment` is still a live page, and the shop borrows its payment-ID helper. Removing it means moving that helper first and retiring the page. Decided 15 Nov: keep it, and move the live parts out to where they belong.
- **Unused token kernel** (`src/lib/commerce/token-entitlements.ts`, 283 lines). Nothing called it. Deleted on 14 Nov with its tests; recoverable from git.
- **The I3 branch.** Not merged; it can be dropped.

**Documents restating the same thing:**

- The admission and allocation policy appears in the commerce launch plan, the ticket account planning, the T002 model and the To-Do. All four are now superseded by this document.
- The payment financial brief is in three places (To-Do, backlog plan, T004-A design).
- The `boundary.md` files on the `unlock-auth` and `unlock-shape` branches are identical.
- Status lines in the To-Do contradict each other: one says I1–I6 haven't started, another that I2 is integrated. I'll replace the To-Do's mechanism sections with a pointer to this document.

**Branches:** done on 14 Nov; 24 stale branches were deleted (see Branches, checked against git).

## Test cleanup: impact before anything is deleted

The repo has 411 test files, about 4 MB. About 30 files can go now (groups A, E and the orphan browser specs in B), and only group E loses anything: guards for refactors that are already finished. 8 more tests never run and should be wired in. 15 go later, with the I2 machinery. Up to 99 test the wording of the code rather than what it does; those are rewritten when their code is next touched, not deleted in bulk.

| Group | Files | What they guard | Impact if removed | Proposal |
| --- | --- | --- | --- | --- |
| A. Dead | 2 orphan fixtures with no importer; `rework-hygiene.test.ts`, which only checks the review folder; 5 Python tests for the 25 Oct warp preview, which fail in a clean checkout; one test-discovery file duplicated three times over; a broken test reference in `STAGING.md` | Nothing current | None. The suite and typecheck are unaffected | **Remove now** |
| B. Never run | 3 database tests (including the membership-grant proof), 3 deployment `.mjs` tests (backup, restore, TLS hook) and 2 Python tooling tests: nothing invokes them. 11 browser specs have no runner | Real behaviour, but unenforced | Removing loses nothing today. Wiring them in adds checks | **Wire in** the database, backup/restore/TLS and tooling tests as an opt-in gate. **Delete** the 11 orphan browser specs; the 3 documented ones stay |
| C. I2 machinery | 12 tests import it directly, plus `fix4`, `rework`, the I2 database fixtures and `generation-isolation.cjs` | The reconciliation edge case | The review, retirement and webhook tests share an I2 fixture; split it first or they break | **With step 5**, after the simple settle works, not now |
| D. Unused token kernel | `token-entitlements.test.ts` (38 KB) and its fixtures | Code nothing imports | None for the site | **With your call** on the token kernel box in the map |
| E. Guards for past refactors | `src-relocation`, `source-ownership-*`, `legacy-loops`, `calendar-state-colors`, and the pre-refactor shader snapshots that pin "every original byte" | That a finished move or refactor wasn't undone | You lose nothing current, but a reverted refactor would no longer be caught. The policy rules (Tailwind-only, Payload placement, full motion) stay | **Remove**; keep only the rules still in AGENTS.md |
| F. Brittle text checks | Tests asserting exact shader numbers, column strings, class names or function names | Implementation details | Each one fails on any refactor, even a correct one | **Rewrite as behaviour tests** when that code is next touched; no mass deletion |
| G. Process names, real behaviour | `authentication-phase-studies`, `real-payload-acceptance` | Real login and payment behaviour | None | **Rename** to describe the behaviour |

The 2 known styling failures stay deferred, as you set earlier.

**Done 2026-11-14** (`main` at `b4807cd`). The suite is down from 2,980 to 2,873 tests, still with only the 2 known styling failures, and the typecheck is clean.

- **A:** done.
- **B:** done.
  - The 12 browser specs nothing could run are gone.
  - The deployment-script and Python tests now run with `--tooling`. One of them had drifted: it expected a 6 GiB dev memory cap where the script uses 5. It now checks for at most 6.
  - The membership database proof now has a launcher that creates and removes its own throwaway database. It passes 5/5.
- **C:** the endpoint ledger helper has its own file, so the webhook test no longer touches I2. The review and retirement tests still need I2, because the code they test calls it; that goes away with step 4.
- **D:** the unused token kernel and its tests are deleted. They can be recovered from git.
- **E:** kept. On inspection most of these check current behaviour, including a security boundary on notification actions, the Tailwind and migration setup, and the shipped flame shader values.
- **G:** renamed to `email-code-and-signup-flow` and `inventory-concurrency-and-returns.db`.

One finding for step 4: the old I0 payment-durability database proof had been failing since I2 landed, because confirmation now needs the reconciliation step first. Nothing ran it, so nobody noticed. It is retired with I2, and the standard settle gets its own database proof.

## Branches, checked against git

Cleaned on 2026-11-14. There were 32 local branches; 24 were stale and are deleted. Their code was already on `main` or on this branch, or one of your decisions had superseded it. Eight remain:

| Branch | State | What happens |
| --- | --- | --- |
| `main` | Live | Page work lands here |
| `codex/auth-payment-nfc` | Live | This plan's branch |
| `codex/sunday-launch-20261115` | Active worker | Merged when it reports, then deleted |
| `feature/product-production` (worktree `hamlet`) | Active: a session committed sales-page and commerce-experience drafts in the last 20 minutes | Left alone. It carries history from before the rewrite, so it must be cherry-picked when it lands, never merged |
| `codex/main-checkout-preserved-…` | Your original checkout in `Projects/sphmrs`, with the env file and 24 uncommitted changes | Kept |
| `experiments/flame-depth-20261025` | Kept on purpose ("preserve rejected flame depth experiment for later") | Kept |
| `studies` (22 Oct) | Three unmerged commits: footer field, flame editor, teaser removal. `main` has since taken the approved flame footer | **Your call** |
| `xnxchoi/gar` | One commit adding `.mcp.json` for the uiarc.dev design MCP; also on GitHub | **Your call:** commit it to `main`, or keep it local |

Everything deleted is recoverable. The archive outside the repo holds a bundle of all 24 branch tips plus each worktree's uncommitted files. To restore a branch, fetch it back from that bundle.

From now on, a finished worker's branch is merged and deleted in the same step, and I report it rather than ask (AGENTS.md, Branch lifecycle).

## Document map

Only four documents still steer the work. They are folded into this one; the rest are history or evidence. On this branch, older documents are read as background, never as instructions.

Two companions sit beside this plan. Neither is a second plan:

- **Architecture decisions** are in `docs/adr/`. ADR-0001 to 0003 record your decisions on wallet, guests and the NFC tap. ADR-0004 to 0009 were accepted on 15 Nov, when you ticked their items. A new ADR is accepted the same way.
- **The Unlock capability contract**, `docs/qa/auth-payment-nfc/unlock-capability.md`, says what must hold from payment to the door: actors, states pages may read, invariants and non-goals.

| Document | Status | Why |
| --- | --- | --- |
| Commerce scope review (`commerce-scope-review-20261114/summary.md`) | Folded in here | Your 2026-11-14 decisions on checkout, one unit and membership on payment |
| Unlock × NFC reconciliation (`unlock-nfc-plan-20261114/reconciliation.md`) | Folded in here, from line 34 | Safe with a passkey owner; first tap activates, then the card is the check-in credential (activation has since moved to the website) |
| Sunday and production sign-in specs | Current | The two Sunday slices |
| Unlock integrator report (`unlock-integrator-20261114/report.md`) | Reference | What Unlock actually returns |
| Frontend plan (`unlock-nfc-plan-20261114/plan-frontend-antigravity.md`) | Reference | The substance stands; its copy is placeholder |
| Backend plan (`plan-backend-codex.md`) | Partly superseded | Slices 2–5 are the old I3–I6 machinery |
| Commerce launch plan (`docs/reference/commerce-launch-plan.md`) | **Superseded**, though it still calls itself governing | Three per account, gifts, no guest checkout, and the product called a coin |
| Ticket account planning, T002 model, I3 spec | Superseded | Several units per buyer, gift claims |
| Uncharged-payment recovery note | Superseded | Reuses the old payment ID instead of a new one per attempt |
| Policy drafts (`commerce-policy-drafts.md`) | Superseded | Full refund until 3 Dec, and a Hideaway support address |
| Unlock blueprint, your original plan, integration spec | Background | Research; options already decided |
| Phone verification research | Background | Carrier facts; still valid |
| T004 I0–I2, T002-P2a, T005, Unlock auth/shape/launch, October auth notes | Evidence only | What was built and why |

Two plan files exist only on stale branches (`unlock-auth` and `unlock-shape`). Their decisions that still matter are listed under Inconsistencies, above.
