# Plan as of 29 Nov 2026 (archived 4 Dec)

Moved here on 4 Dec when the plan was rewritten to match the owner's master plan doc. Kept for the record; the current plan is consolidation.md.

## Current priority and delivery order (owner, 19 Nov)

> "UI can be styled as needed, modified- prioritize backend work."

This supersedes the 18 Nov UI-first ordering
([ADR-0032](../../adr/0032-backend-first.md); ADR-0015's other delivery
rules stand). The directly requested margins,
footer, headings, inline form and header corrections continue in parallel
through their UI owners, with Maintenance handling landing. Keep the complete
functional commerce journey; the review copy is not a marketing-only launch,
and launch/deployment remains the final milestone. The delivery rules below
still apply. See the [road to launch](#road-to-launch-21-nov) for the proposed
sequence and the owner's review-copy timing.

## Current delivery policy (owner, 18 Nov; accepted ADR-0015)

[ADR-0015](../../adr/0015-autonomous-page-first-ecommerce-delivery.md) records the
accepted owner delivery reset relayed in `msg_d3f32ec4ed98`. Deliver coherent
pages and complete customer journeys through existing owners using established
installed/native facilities. Show imperfect current work early; preserve the
full functional ecommerce programme, not a marketing-only substitute.

Tests NEVER affect progress: failed, no-op, partial or unrun tests do not halt
implementation or force retries. Check at completed-page/whole-flow milestones;
granular diagnostics are useful only for unfamiliar/custom behavior. Auth SSR,
Arc raw-role, old default-suite/coverage/RED-GREEN conditions and test-only review
are not prerequisites. Keep their actual historical results and unrun status;
do not convert them into PASS or claim unobserved functionality.

Council is strongly recommended, NOT mandatory, only for choices that otherwise
would have needed explicit owner approval. It is not a routine/all-the-time
implementation, ambiguity, check, fix or retry gate. Choose the fitting direction,
record consequential decisions once, and execute without another draft-approval
loop. The older blanket ADR-proposal/checkbox rule is superseded; unresolved
product facts/decisions in Waiting for you retain their actual scope/status.

There is no blanket production-isolation or project-level approval hold. Use the
fitting working environment without unnecessary production touches or real
charges/messages/destructive actions merely to show a page. Higher-priority or
platform action-time confirmations apply only where concretely relevant; the
ADR cannot manufacture consent or override them. Preserve existing product
scope, ownership, 48 GiB host accounting, <=15 GiB aggregate and >=10 GiB system
headroom. Actual broken journeys guide repair without freezing unrelated work;
implemented, visibly exercised and unresolved behavior stay distinct.

This accepted policy is effective now and does NOT wait for DOC-01 activation.
The old Work order, Rules, History, failed attempts and approval wording below
remain dated source; conflicting test/isolation/proposal-acceptance process
holds yield to this later owner instruction. This recording is not deployment,
provider acceptance or a claim that unfinished flows work.

## Waiting for you

Tick a box to accept what I propose. To answer differently, comment on the item or write underneath it. I read this section before every change. Accepted items move to *Your decisions so far (History tab)*, and the ADR named on each item gets marked accepted.

*16 Nov: The flow from zero, below, replaces parts of items 8, 8b, 9, 11 and 14.*

**Unlock build, next**

- [x] **14. Four details for check-in on Events by Unlock.** Settled 16 Nov by The flow from zero: holders get a free launch-event Ticket by airdrop; the NFC card is bound to the account (below); a dead phone at the door is out of scope (item 17); Tickets can't be transferred (a build call in The flow from zero). Door staff each need a wallet to be added as a verifier.
  - **The NFC card.** Decided: the card is bound to the account and no longer opens the door. Its first tap opens the welcome page, which adds a passkey on that phone; after that, a tap shows membership. The card build (step 9) follows this.

**Recovery-policy decision (17 Nov; owner choice recorded, implementation pending)**

- [x] The earlier 17 Nov question asked whether historical keys left after a
  bounded transaction need durable automatic catch-up or staff-triggered
  recovery. The owner later answered **"automatic catchup it is"**, relayed by
  the recovered main coordinator in `msg_f4a8a7f51728`: durable automatic
  recovery of clearly owed pending wallet/key attachments is chosen.
  Current-payment attachment stays immediate. This closes the policy choice,
  not implementation, schema, signing, scheduler/job, provider, dependency or
  deployment approval. Proposed work-state/budget/producer/consumer machinery
  remains unaccepted architecture until separately reviewed.

**Your to-dos**

- [ ] File the PortOne 바로오픈 (KG Inicis) application once the site is running. The owner updated the timing on 21 Nov: "This can only be done once we have a running site".
- [x] **21. Signet lock deployed by the owner on Polygon (chain 137).** Lock: `0xcc95180d590365d88f8aad870c264d127b221506`. The coordinator's 20 Nov read-only check (`msg_9c7493a9fac4`) reported PublicLock v15, zero price in the native token, no expiry, `maxNumberOfKeys` 0, one key per address, transfers disabled (10,000 basis points), and total supply 0. The live grant signer `0x2CDb060E373F0EFE93BefFD1478cdE739cBc5336` has `KEY_GRANTER` and is not a lock manager.
  - **Observed, not a new decision:** the on-chain name is `SIGNET - SPHMRS`, not `Signet` as written in ADR-0011. The adapter was tested on Base Sepolia; Auth still needs to confirm compatibility with this v15 lock in Slice 3. **Confirmed 24 Nov (Auth, read-only `eth_call`):** Signet is PublicLock v15 and Edition I is v14; every function, selector and event we call or decode is byte-identical in both (`grantKeys` 0x81a3c943, `expireAndRefundFor` 0x558b71e9, `isValidKey`, `totalKeys`, `maxKeysPerAddress`, `isLockManager`). The one v15 difference that matters is `onHasRoleHook` (zero today; a preflight check is planned). Both locks have `maxKeysPerAddress` = 1. This deployment does not approve enabling Polygon in the application.
- [x] **22. Live grant signer funded.** The owner sent 2 POL to `0x2CDb060E373F0EFE93BefFD1478cdE739cBc5336` for grant gas. The coordinator verified a balance of 2.000000 POL on 20 Nov (`msg_2e81e351e856`); this is a dated balance, not a continuing guarantee.
- [x] **Polygon one-grant check (owner-run). Done 22 Nov (01:14 KST):** tx `0x8dc0c2a66771a57240a01931a359ea08af41a75240e8e0a60a72075abe84301f`, block 97714798, token 1, final 436/256 (`POLYGON-EXIT1-DIAGNOSIS.md` in the auth worktree). Original item: run the dry run, the single broadcast and the finality check in [Polygon owner commands](polygon-owner-commands.md); no agent broadcasts or moves funds.
- [x] **Superseded 24 Nov.** Owner, verbatim: "One lock + guest label at door". One Edition I lock per event, a distinct key per admission, and staff see guest or member at the scan. The two-lock text is kept as history. The owner created the event and its Edition I lock. Original item: create one event in Unlock's EVENTS app from MetaMask, once you have POL, and create both locks on it: one for members, one for guests. Add the live grant signer 0x2CDb060E373F0EFE93BefFD1478cdE739cBc5336 to each as a key granter, turn off self-serve sign-up and make tickets non-transferable on both, and send me both lock addresses. Owner, 23 Nov: "locks indeed are twofold" ([23 Nov rulings](#23-nov-owner-rulings)).
- [x] **24. Wallet owner key approved, created offline, and backed up.** The owner approved creation (`msg_1c3474f51a6f`). Public address: `0xe2f6f26929a4f27cd39aa24a850dbf285ab81fc7`. It is separate from the grant signer and lock manager. It signs nothing at launch, but every member Safe address depends on it. On 20 Nov the owner confirmed an owner-held password-manager backup (`msg_f6812d705807`); the original remains on this Mac. No restore test was performed. This is not approval to enable Polygon or to use the key on chain.

### Open follow-through from the 21 Nov owner answers

- [x] **NFC sourcing: answered 21 Nov; tags ordered 22 Nov.** Cost 10K or less each; under about 1 mm with a 0.5 mm plate; AliExpress only; LED: the cheapest and brightest of orange, yellow, white and light blue; the owner prints. Records recovered to `~/orca/archives/nfc-sourcing-20261121-recovered/`. Original item, for Tue 24 Nov: reader location is tentative; print route, LED colour and thickness (1.5–2.5 mm) are open; include iPhone Air in device checks. The owner will check the NT4H2421 listing and customs code on AliExpress. See the [decision ledger](#21-nov-owner-answers).
- [ ] **UI review:** show shop and checkout margin option B before landing it; verify the phone bottom menu frame and tentative no-strip direction visually; explore the main product explanation at the top of the Mersi hero without assuming wider carved-frame placement is approved.
- [ ] **Branches:** Auth must confirm the rebuilt branch carries everything and send its adoption packet via the coordinator before Maintenance adopts it or updates the one-branch rule. Port the retained Warp intro work separately after reconciling the conflicts in three Warp files.
- [ ] **Approver and super-admin:** the owner sets them in Payload admin at activation. Do not put personal email addresses or address spellings in the repo.

## Open work retained by the owner (21 Nov)

The owner marked all 22 master-plan items Keep. They remain open in this plan;
keeping them does not approve every proposed implementation or lift the colour
hold. Observations below are the coordinator's dated snapshot, not a new runtime
or provider check.

### Product and checkout

- [ ] **Purchase journey (19–20 Nov).** Owner: "very important". At the coordinator's snapshot, purchase was switched off on main and had no assigned lane. Coordinator proposal: make standard checkout the first backend delivery milestone.
- [ ] **Live test stage (16 Nov).** Stage about 10 keys across the four owner-designated inboxes, exercise member-to-guest invites on live, then "50 keys for the full thing". Only sandbox evidence and one test email were recorded. Owner, 24 Nov: "we used them to actually live-test the process. We conducted several rounds of use naver pay to pay -> check if it goes through + check how it gets marked on the system" (no on-disk evidence of those rounds). No live execution or messaging is approved by this note.
- [ ] **All editions launch together (20 Nov).** Carry this across launch scope; it had previously been recorded only in a lane state file.
- [ ] **Setlist slot numbers (19 Nov).** Owner: "Slot number should not be like that". The coordinator saw fractional slot numbers accepted; proposed fix: require integers and preserve the curator flow.
- [ ] **Payload drafts and access (19 Nov).** Owner: "We need to audit our approach". The Home draft correction was the only recorded fix; broader drafts and access review remains open.

### Look and feel

- [ ] **Colour direction (14–16 Nov; hold).** Retain neutral monochrome with slight accents, blue/green comfort to white-hot passion in the flame, red/orange/blue references, analogue grain and warm-tinted black and white. References: 80s–90s Sony, Aston Martin, Porsche, Gulf, Singer, *La nuit sera calme*, Camus and Francis Bacon. "Red sucks… stop giving me pinkish colors" conflicts with the parked blood-orange idea; no palette change is authorized.
- [ ] **Korean type (16 Nov).** Mix fonts by role; the owner likes Pretendard but not in bold. The Copperplate role was not finished. Pretendard assets were present but not loaded in the coordinator's snapshot.
- [ ] **Arc principle (17 Nov).** Owner: "communicate with intent through differentiated means… nothing is used without meaning." Apply Arc to primitives and forms, not as a replacement for bespoke page design.
- [ ] **Home header (15 Nov).** The Hideaway reference shows/hides on hover intent, per page, with a reset on leaving; main was observed to hide per route only.
- [ ] **Scenes after Warp (15 Nov).** They were reported to run about 3–4× too long; revisit the deferred timing rather than treating it as fixed.
- [ ] **Token names (20 Nov).** Owner: "consolidate the three names" for the colour and grain tokens.
- [ ] **Unlock event text (19 Nov).** Use a formal Korean ending: "more deference and formality… it's an invitation". This is an exception to the ordinary brand voice.
- [ ] **`/lostinseoul` (20 Nov).** Owner: "we should check that". The coordinator found route-specific branches in page-transition code. Hideaway features exclusive to this route remain out of scope.

### How agents work

- [ ] **File authorship (18 Nov; widened 21 Nov).** Owner, 18 Nov, about the split UI workflow: "Only Claude may write files". Owner, 21 Nov: "all lanes, Claude only writes files". Codex sessions may read and review, reporting by message only; main's single writer is a Claude Maintenance session. Open: move remaining Codex-written lanes to Claude writers (Codex writing was still observed in the review).
- [ ] **Readable names in reports (17 Nov).** Owner: "long ids are kind of hard to understand for me." Use lane and work names in owner updates; evidence logs can retain identifiers.
- [ ] **Never block on a dependency change (17 Nov).** Preserve this from the old handoff: work around a pending change where possible, not by installing an unapproved dependency.
- [ ] **Learning and compaction skills (17 Nov).** Retain the direction to run them at the start and end of each session.
- [ ] **Original design-first plan (20 Nov).** Find the plan that enumerated paths, then pages, then components, with design before code. It has not been recovered or resumed; it does not override the current backend priority.
- [ ] **Coordinator split (19 Nov).** Separate backend and frontend coordination as decided; the split had not yet been set up.

### Agreed work still open

- [ ] **Scripts cleanup.** Reconcile `scripts/deploy.ts` with `scripts/deployment/`; group phone-verification scripts in their own folder.
- [ ] **Copy catalogue cleanup.** Reduce broad delivery/imports of the catalogue: the snapshot counted 1,665 keys, staff keys delivered to every page, and 45 imports of the full English catalogue.
- [ ] **Brand brief (15 Nov).** Capture the private-club idea, the love-hate stance towards Harvard-style institutions and Korean schooling, and "celebrating human will". The institutional theme is missing from the current identity document.

## Road to launch (21 Nov)

**Owner timing:** the VPS review copy is targeted for "this weekend" (21–22
Nov), not 9–15 Dec. Friday 18 Dec is the launch target; Tuesday 24 Nov is the
NFC parts order target. The table is the **coordinator's proposed sequence and
target windows**, not readiness or permission to deploy, charge, message or
broadcast. Keep the separately scoped action-time gates.

| Window | Backend (priority) | Site and operations |
| --- | --- | --- |
| **21–24 Nov** | Auth prepares and reviews the Polygon dry-run/broadcast instructions; proposed live check is one owner-run grant, capped at USD 0.10, then the one-coin-per-account review. | VPS review copy **21–22 Nov**; keep the header, footer grain, headings, bottom bar, inline form and shop margin fixes moving, with B shown before landing. Target NFC parts order on 24 Nov, subject to sourcing decisions. |
| **25 Nov–1 Dec** | Adopt the rebuilt auth branch only after completeness confirmation and the coordinator's packet; merge reviewed slices to main. Enable standard checkout: one payment ID per attempt and reused on resume, server re-read and exact amount check, one order per payment, idempotent settlement, webhook-triggered settlement and periodic re-check. | Osklen-style footer and Help, Hideaway headings across the site, Mersi work only within its reviewed direction. |
| **2–8 Dec** | Admin refunds through PortOne, guest invites, Polygon keys only after the owner's go-live, and the signer recovery runbook. | NFC slice: first tap → welcome → passkey. Owner, 23 Nov: "Oh btw NFC does not have to be fully functional at first-deployment; the requisite is that our system can accommodate the NFC functinality with stress-resistant, field-ready level of security, reliability and resilience." |
| **9–15 Dec** | Live test stage (about 10 keys and live invites), sandbox journey run within 30 test payments, and security hardening after review-copy upload. | Final phone and desktop page passes. |
| **18 Dec** | **Launch** as the final milestone, following functional journey completion and applicable release approvals. | |

**After-preview gate (owner, 23 Nov: "that will have to come AFTER we first have the site running for preview. That's when the staff will test"):** once the preview site is up, staff run the Unlock real-phone single-use test: a second scan, a copied screenshot, the name fallback then a scan, and offline. See the [23 Nov rulings](#23-nov-owner-rulings).

Still open for the owner: the PortOne application once the site is running and
creating the launch event in Unlock's EVENTS app, as listed above. Checkout
acceptance should cover one order on repeated settlement, exact-amount mismatch
refusal and reuse of a resumed attempt's payment ID. Refund acceptance should
cover a paid order marked refunded and its dependent key cancelled once even
if retried, consistent with the later ticket and seat decisions in this plan.

### Resume and review order (coordinator)

Auth: prepare the one-confirmation Polygon check and read-only finality
verification, get review, then hand the owner the dry-run and broadcast
instructions. UI-Commerce: show B, then submit the reviewed commerce/form
packet; UI-Shell: check the bottom bar, grain and dark header/buttons on the
phone before submitting its packet. UI lanes share the preview/browser and
take turns. NFC + Sourcing finalises the order list. Reviewers take scoped
packets; Maintenance lands only coordinator-supplied packets and pushes only
with approval of the exact SHA. The restarted UI-Shell, UI-Content and Codex
lanes resume from saved state in their own worktrees, preserving uncommitted
work; a lost terminal is not an instruction to reconstruct their changes.

### Coordinator follow-ups, not execution approvals

- **After-upload hardening inventory:** review Apple Music route authorization and rate limiting, Payload access enforcement for setlist/track writes, sync-secret handling, transaction ownership and owner-token storage. Reconcile split auth and Payload collection placement, check the missing migration snapshots, case-sensitive Devtools test paths and environment-template coverage. These are dated coordinator findings, not a current audit or a prerequisite to documenting DOC-01.
- **Cleanup candidates:** check merged branches and missing worktrees, bundle superseded passkey-wallet branches, retain any needed Pretendard assets, assess large binaries and older QA logs, and review unused UI and Hideaway source by actual consumers. Check implicit dependencies and overlapping icon, ID, dialog and button systems slice by slice. No blanket deletion, dependency change or history rewrite follows.
- **Decision-record candidates:** confirm the grant cap and who pays, sole-approver override until a second approver is added, signer recovery, iPhone-only NTAG 424 DNA light-up card, Hideaway/Arc scope, all-edition launch and backend priority against their sources before promoting them into ADRs. The design ADRs from `feature/product-production` are on main as ADR-0036 to ADR-0044 (renumbered from design 0001–0009, 24 Nov); the design docs they came with are in `docs/reference/commerce-experience/` (`04c-direction.md`, `04c-site-records/`, `05-design-requirements.md`, `05-evidence/`).
- **Coordination:** keep one canonical plan on main, read the latest dated owner words before resuming, label checked versus unverified claims, and spell out ambiguous instructions before dispatch. Proposed workflow safeguards include lint enforcement of styling and test-location rules, disciplined branch closure, smaller scan models, one browser lane at a time and per-lane budgets.

## Where we are

- **21 Nov — DOC-01:** Maintenance resumed in the canonical `main` checkout by coordinator dispatch; the coordinator remains read-only. The approved push of `888b97f2` is recorded in the [decision ledger](#21-nov-owner-answers). This file on main is the only plan to edit; the auth-branch copy and the migration snapshot below are history. Separately queued Auth adoption and the one-branch rule update are not part of DOC-01. Under the owner's 21 Nov rule ("all lanes, Claude only writes files"), main's single writer is now a Claude Maintenance session; the 17 and 18 Nov writer identities below are history.
- **Merged into this branch (16 Nov):** the Unlock adapter with a Base Sepolia test lock, the paid guest invite (to be reworked for the new flow), key-grant hardening, and the checkout fix (also on main).
- **Current coordination (17 Nov):** coordinator `run:run_bbf9450ca334` owns scheduling and cross-session decisions and is read-only on main. The owner-authorized sole maintenance writer, `dispatch:ctx_aa5968f8e465`, owns all main checkout/index/commit/merge/push and canonical-ledger writes; transfer ACK `msg_058ff28c59ad` verified main `813bd8d4e316b35cd0e0b24f210943803aac9e7b`, empty index and the handoff hashes. Undine coordinates the wallet lane through `run:run_f7d117af78fa`; retained auth remains the single mechanism writer. Committed pins at handoff are main `813bd8d4` and auth `d31f2349`. The earlier `9ae2d35b`/`2e8708ed` comparison and 20 main-only/112 auth-only counts are historical, not a current divergence measurement or bulk-merge permission. Existing unrelated main WIP stays untouched. The [custodian board](../handoff-20261117/custodian-board.md) is historical dispatch/evidence only; current status and decisions live here.
- **Post-migration routing (18 Nov; source/preparation only):** accepted successor Maintenance `run:run_46831d59b2c6` owns canonical documentation preparation in `/Users/seanschoi/orca/workspaces/sphmrs/visible-main-maintenance-20261118`, branch `codex/visible-main-maintenance-20261118`, base d04b4e45. Sole coordinator successor `run:run_bbf9450ca334` schedules and remains main-read-only; Undine successor `run:run_f7d117af78fa` routes Auth instructions to `run:run_ae05f677ee6c` on `codex/visible-auth-payment-nfc-20261118`, while Hamlet successor `run:run_4505da7cdaca` owns UI on `codex/visible-hamlet-20261118`. Original main/predecessors are frozen rollback/history; legacy Dispatch identities above are dated provenance only. Verified coordinator final-release/receipt and msg_2aca9f16dabe release only existing bounded source/preparation queues. This file remains canonical until separately reviewed local PLAN activation; no adoption, index/commit/merge/push, runtime/browser/provider/DB/dependency/cleanup/deployment authority follows.
- **Failed-attempt accounting (17 Nov; Undine `msg_fafcb3ffd858`, main cross-link `msg_c728f159b62a`):** notification Task `task_3a13fd1eac9e` includes abandoned Dispatches `ctx_6a599957c0db` and `ctx_b2f5f25fb628`, with missing-terminal failures; recovery of the original Hamlet conversation does not clear or retry either attempt. Historical wallet-manifest W-01 is a different Task/Run: `task_f00a5b096a31` / `ctx_fe361decdf9c` / `run_2b9ca801758e`. Its reported state is failed, `launch_state=active`, `process_resync_unknown`, liveness unverifiable; do not infer either a running worker or a stopped process. Undine `msg_a511978744d9` reports `worker-read` returned `archive_unavailable` / `session_not_reported` and task result is null: there is no available transcript/report or accepted wallet integration manifest from that attempt. This corrects the board's earlier terminal-release claim without erasing its dated evidence. No recovery/rebind/release/cleanup or new assignment follows.
- **Main checkpoint audit debt and limited owner exception (17 Nov):** required `pnpm audit --json` exited 1 on the unchanged dependency tree: zero critical, four high, seven moderate and two low advisories. Exact report `.tmp/main-maintenance-handoff-20261117/worker-checkpoint/dependency-audit.json`, SHA-256 `304cde82186653c6763b4fa706ff463c97bb9cabd12c5e517d2e8d0d81bd7733`. High advisories include happy-dom host-code execution/SSRF through Payload/Lexical and auth dependencies, follow-redirects credential forwarding through wait-on/axios, and joi email-input DoS through mailauth/resolvers/wait-on; these are not all dev-only. Unchanged manifests/lock do not establish production safety. Main `msg_cfb96d247791` reports native security-reviewer transport failed to deliver readable instructions, so no independent security PASS exists. After the hold and documentation-only preparation, the owner explicitly chose **"Lets go with your rec on the audit debt."**, relayed by main in `msg_e0b2c5951356`: commit/push only this docs/test/ownership checkpoint while recording the existing audit debt. This lifts only its staging/commit/push hold, not dependency changes, audit-hook bypass, security clearance, plan adoption, arc integration, runtime/provider work or deployment; release remains held. The earlier automated mailbox notice was not an owner exception. Orca rejected earlier worker/coordinator attempts to mark this active Task blocked; no Task-state change, worker exit or failed-task completion is claimed.
- **In review:**
  - Payment-created wallet and `/welcome`: owner candidate `cf1aa812`, independent baseline `c205cd08`. Final repair `807dcebe` received independent **bounded source/test PASS**, including commit-phase invalidation and suspended-transition regressions (final-fixture RED 24/29, GREEN 158/158). The earlier failed checkpoints remain history, not acceptance. Combined patch SHA-256: `a8f9184bebd2bbae62852f0f30bbb8e28e34c32d412671e0dca9c654e736a58e`. A wrong completion-message hash was retracted; actual artifact and committed bytes were verified. RED source restoration was not independently observed or cryptographically bound to the log.
  - Auth owner committed six-path Batch A as `d31f2349` on retained `2e8708ed`, after independent bounded source/security PASS (verified-email passkey backend; phone-before-order/link-social retained). Behavioral RED: four expected failures/one security-control pass; focused GREEN 40/40, expanded security 64/64, no skips. Affected backend coverage: 95.91% lines/87.75% branches/89.25% functions. Committed patch matches `b691800bba0d4cae51d6b6db4488ed6f87f2c7efcdf8090f97a4972ead7d862a`; report `/tmp/sphmrs-task_ca6530166b9d/review-handback.md`. No DB run or valid candidate typecheck yet. The 51-path manifest/18 overlaps are not blanket integration permission.
  - Next wallet foundation proposal is reduced from 20 to 19 paths: remove the unnecessary commerce/access export. Independent source review found 500 held awaiting intents can starve an eligible later intent for the same member; the per-member keyset correction remains unapproved (500 rows/page is not a total transaction-work bound). The first test-preparation packet invented fields/configuration and was rejected without execution. Corrected four-case tests received readiness review, then one guarded run on unchanged `d31f2349` produced three semantic assertion failures/one absent-config control pass, zero skips; raw log/receipt and unchanged production hashes independently verified. Durable handback: auth workspace `.tmp/task_024774b47567-red/handback.md`. This is RED only, not GREEN or production-port permission. Held-prefix/tie/mixed/all-held and typecheck diagnostics retain their actual run status, not an automatic test prerequisite. The concrete starvation/total-work/native-transaction safety questions still need resolution within approved scope; test-only changes stay uncommitted in the owning auth checkout.
  - **Batch B independent proposal review returned:** provenance/references PASS only, not correctness, native-transaction or architecture acceptance. Report: reviewer workspace `.inbox/plans/task_032fe3e28efc-review.md`, SHA-256 `fee66b40b58b23e1736fff69d32c8695fbff3ceb766c38a2a62b22e8ec33cea3`. **P2-01:** the four RED cases characterize missing behavior; they do not isolate cap failures or prove traversal/total-work bounds. **P2-02:** transaction-ID checks before/after work do not prevent autocommit fallback or prove rollback/cursor atomicity. Both findings remain open.
  - **Exactly two-path test-only preparation:** main authorized retained auth to edit only `tests/commerce/domain/storage-fake.ts` and `tests/commerce/keys/member-wallet.test.ts`, preserving the original four cases and valid RED/rejected-packet history. That dated test-preparation assignment put isolated fake-query conformance cases before minimal fake support; it is not a current test-first prerequisite. No invented consumer APIs or production attachment logic belongs in fixtures. Task `task_df96ca8af3b6` / Dispatch `ctx_ba3e9c4837a2` is settled. Independent report `.inbox/plans/task_a7ba894e82e0-preparation-review.md` returned bounded source-only PREPARATION PASS for delta SHA-256 `f88b70727757d88e2b58782dac14806cd0c4b0c01d70e8d933a832b1440188c7`: original four-case prefix/evidence preserved, eleven new top-level model-conformance cases. No tests ran; this is not observed TDD, GREEN or coverage. This gate authorizes no production/schema/runtime/dependency edits, execution, providers/DB, browser, commits or merges. Traversal, transaction-owned budgets, native fencing/rollback, cursor atomicity and wakeup/producer races remain blocked pending reviewed contracts/baseline and the recovery-policy decision above.
  - Existing wallet dependency tree matches auth's application lock and all 160 locked direct versions, but manifest specifiers for `sharp` and `uuid` differ from that lock. Investigate and disclose; no install, lock repair or symlink repoint is authorized. Scoped checks may use a disclosed read-only resolver, not claim full dependency parity. The current preparation does not authorize restoring a resolver link.
  - Tests, typecheck/default-suite results and coverage are diagnostics, not current TDD/every-suite-GREEN/coverage-quota prerequisites or automatic rerun tasks. Report unrun and failed checks accurately. Concrete user-flow defects, native transaction/security correctness and actual browser/Santa/owner review remain distinct acceptance questions in their existing scope; PNGs or focused counts do not establish live/native/provider acceptance.
- **Page/UI lane:** Hamlet token commit `f96d5fa2` has narrow source/compiler/live-value PASS, not overall UI acceptance. Its reviewed token-only content is integrated on main as `f13f8cd` (RED four expected failures/two passes, GREEN 6/6); main fonts/palette and unrelated WIP are preserved, exact-main live acceptance remains unproved; typecheck/default-suite diagnostics retain their unrun status without becoming automatic work gates. Notification patch `a42aa676` has bounded independent source/security PASS: initial RED two failures/one pass, final focused 18/18, typecheck clean and functional 2,925 pass/40 skipped/zero failures (not full default; predates final legacy-hook removal). Actual 390px live checks show visible/unclipped portal and correct Escape/focus return without reading/navigation, but **keyboard focus indicator FAIL**. The old worker was abandoned; its screenshot-write prompt is obsolete, not a current owner gate. At the earlier checkpoint, N-01 recovered Task `task_3a13fd1eac9e` to Dispatch `ctx_b2f5f25fb628` with a bound-session ACK and frozen manifest hashes verified. After the restart that Dispatch is abandoned, not accepted. Main restored the exact pre-restart Hamlet conversation `01a1e72c-f2f8-7f82-9b46-d014087f380f` in its existing tab; actual recovery ACK `msg_f68cbb3d2359` confirms sole Hamlet custody, checkpoint only. Undine independently confirms receipt in `msg_6a3ec557cc2b`. Recovery does not retry the abandoned capability or authorize implementation; fresh scoped assignment/resource/lane admission is still required. The narrow assignment supersedes the old broad D1 body. Undine source-reviewed a proposed addition of only inline `focus-visible:inset-ring-2` and `focus-visible:inset-ring-current` to `src/components/shell/header-actions.tsx`. No correction has been edited, compiled or run. Synthetic RED/GREEN or an all-green suite is not a prerequisite. The reproduced keyboard-focus defect still needs intended-flow correction and actual 390/1280 keyboard/Escape/focus-return/Santa/owner review under its existing scope; no new commit authority follows. The earlier preview guard timed out after 1,800 seconds (exit 124, remaining PIDs empty, cleanup certain); that historical port check is not current preview permission. No notification commit, final live GREEN or acceptance. Mobile menu interception, small trigger/read targets and light Help contrast remain unresolved; no-baseline visual regression INCONCLUSIVE. Direct browser handoff is unavailable; live checks use coordinator-selected worker relay plus independent capture review. One guarded workload/browser driver at a time; palette/mark/logo/font decisions remain held, h5/h6 provisional and non-human-reviewed. Never whole-merge pre-rewrite history.
- **Resource gate; default-suite diagnostic status:** the 14.21 GiB readable-footprint/unreadable-client sample is historical. The newer Hamlet packet `.tmp/n01-bound-preparation-01a1e72c.md`, SHA-256 `c0c17fbee61736e09aeead19239fd97c3a994ed7951dc3e15999dc4911af70ef`, reports **18.810 GiB measured conservative mixed accounting before a job; 20.310 GiB with the proposed job/tolerance**. This is not a proven pure agent-owned allocation: captured chat PIDs had readable footprint, but newly appearing PIDs lacked initial guard identity and census completeness remained unproved. That historical sample did not admit work. A fresh post-restart passive census at 17 Nov 06:10 UTC confirms **48 GiB RAM, normal pressure (level 1), 23.924 GiB guard-available memory**, with no unreadable live user-workload footprints in the measured union. The conservative mixed user CLI/Orca/browser union is **14.982 GiB**, not a pure agent-owned allocation; with the proposed 0.5 GiB canvas server and 1 GiB control/existing-tab allowance it projects **16.482 GiB**, so that conservative canvas admission remains **DO NOT ADMIT** under the unchanged 15 GiB ceiling. Evidence: `.tmp/session-hygiene-20261117/post-restart-admission.json`; this sample predates Hamlet resumption and is not a fresh launch grant. Root-owned terminal login shims are identified system infrastructure, not unknown agent jobs; whole-system headroom still includes them. The pressure warning has cleared. Further passive attribution is allowed; no additional session closure is authorized. No fresh census, cleanup, threshold change or job launch is authorized by that sample. The resumed user-interacted blocker-audit session stays protected; retiring it alone would not establish admission. Main default suite and N-01 execution remain unrun. A native default-suite worker stopped before launch; its encrypted follow-up delivery failed, not the suite. Main's nested-worktree architecture-scan fix has focused 3/3 and source-review evidence only; the full rerun remains unrun diagnostic evidence, not an automatic implementation hold or retry task. Article `text-[10px]` and `HA_Spinner` `animate-spinner` checks remain owner-deferred. Read-only work and separately authorized docs/test preparation can continue.
- **DOC-01, owner-authorized consolidation:** merge this plan and `docs/To-Do List.md` into one current all-scopes plan/progress source, then consolidate docs and agent-serving entrypoints. Through Undine, retained auth returned a concrete plan and 575 coverage units (570 original-source units plus five status overlays); Hamlet returned an 850-surface/1,799-static-reference inventory and sixteen draft files: zero SAFE deletions. Independent input and exact-v2 source reviews returned **CORRECTIONS REQUIRED**, not acceptance. Main's exact-v5 candidate corrects notification evidence chronology, task-relevant current routes and review-status freshness; the dated about-2026-12-04 Unlock target remains NEEDS OWNER REVIEW for applicability. Both original review reports are preserved. The competing custodian-board queue is being replaced in the candidate by an exact historical capture and anchor-preserving pointer; the progress map belongs in the single plan. Main verified 163 current/historical routes, coverage destinations and the proposed README's 27 ordered script rows statically, without execution; Exact-v5 independent source review returned **SOURCE-ONLY PASS** (task `task_6367765c0ece`, manifest `6d34a84d8d0c3866f9088e39a990af8bd15f720d213a744bc8da3504183b1621`), closing the identified source findings without rewriting either earlier CORRECTIONS REQUIRED report. Adoption remains held for rendered-anchor and actual inbound/dynamic-consumer checks; source-only PASS is not live/runtime/production acceptance. The remaining-14-document supplement v1 also returned CORRECTIONS REQUIRED; its separate v2 now has bounded SOURCE-ONLY PASS (task `task_7a949aa23322`): 13 KEEP, one deployment-README candidate changing only three navigation spans. The historical 7b link now targets the original archive directly, and the unchanged Tour vision has an explicit owner-first authority caveat in its classification. All commands/procedures/generated blocks and all 14 sources remain unchanged; the mistaken preliminary 13-absent claim is invalid/retracted, not source loss. The exact combined v6 received bounded SOURCE-ONLY PASS (task `task_d1808b0de950`, manifest `0069b85cf8a5439341887594660313d814785fefd42e2d25c093c1cfbf7b4d61`): all 25 candidate/current-source pins, 16 captures, 414 static links and the integrated navigation/status/authority delta were checked. This is not adoption, actual target-renderer/inbound/dynamic-consumer proof or moving-file approval. Migration stays held at those remaining checks. A scoped stateless GitHub render-only check for 13 Markdown surfaces has been requested from the owner but is not approved or executed; local rendering/Plan Canvas remains resource-held. No new job, browser, cleanup or external write follows. Exact pre-migration plans are preserved in `docs/archive/planning-20261117/`, with original link bases/hashes; these are historical captures, not current parallel plans. Main remains sole plan/checkout writer. Candidate destination is `docs/PLAN.md`; until reviewed migration, this file still governs mechanisms. The owner-requested Plan Canvas is not open. The 17 Nov 03:58 UTC pressure warning is historical and has cleared; use the fresh dated resource evidence above. The owner-approved Independent Reviewer closure completed with zero recorded process survivors; its worktree, branch and final report remain intact, and its Dispatch chain stays closed. Main resumed the existing durable run after verifying its new terminal identity. Hamlet is restored as a checkpoint-only conversation, not a restarted implementation job. No canvas/browser or application workload launched. Frozen v6 is unchanged; this status-only delta must be reconciled before migration. The owner separately authorized a main checkpoint commit and push; that does not activate the unadopted candidate or grant deployment authority. Preserve all task IDs, explicit decisions, unresolved requirements, financial safeguards and exact historical captures; no new source/config/dependency/provider/deployment authority or broad deletion follows.
- **Latest relayed owner decisions (17 Nov; implementation/runtime acceptance pending):** Undine's `msg_9c1d7c4f1987` relayed welcome idle wording = "Uncertainty while idle" and entrance = "Visible SSR, full-motion enhancement", superseding the earlier presentation hold. Next, `msg_137a15d03aed`, relayed by main in `msg_e60081b3e71f`, selected "Keep hidden initial content". The latest owner quote, **"Actually, if its possible i prefer SSR.."**, from `msg_c590d8b11ebe` (Undine relay `msg_1aed18679ab6`; main confirmation `msg_a7fba3da69bf`), supersedes that hidden-initial choice: **visible SSR if feasible, with full motion**. Idle wording remains **"Uncertainty while idle"**. Feasibility assessment and no-JS, failed-hydration and actual live behavior remain unproved; do not replace this conditional preference with implementation or runtime acceptance. Route welcome/auth work to the retained auth owner through Undine/main; the full-motion policy is unchanged. The owner also requested notification Escape and minimal Help heading contrast fixes, routed through main/Undine to the original recovered Hamlet conversation. Undine's read-only triage, relayed in `msg_e60081b3e71f`, reports Escape behavior already exists in Hamlet's dirty Base UI Popover WIP/tests; do not duplicate listeners/tests or claim a new fix. Its proposed Help delta is only `PageFrame`'s `text-neutral-100` to `text-foreground`, pending separate owning-checkout validation. Notification focus/Escape and Help remain separate scoped UI-lane work, not implementation granted by this checkpoint. Palette/mark/logo/font/timing holds remain; neither agent rationale nor static renders prove human or live acceptance.
- **Full design/UI programme packet received, not accepted (17 Nov):** main `msg_d098b15bd428` relays Hamlet `msg_cc39e78316f9` and the owner's restoration of the full design/UI scope, not only N-01. Packet in the owning Hamlet checkout: `.tmp/hamlet-design-programme-status-20261117.md`, relayed SHA-256 `a6d821c0b8038036c860f723db752bd1ac6426282338225e3479b48cdc9b062e`, plus `.json`, relayed SHA-256 `581e42155289e1842b2f15c36d72400132297389ea45f9386b377550b3716a85`. This checkpoint records receipt only: all 64 F/S/C/P/D IDs await source-only reconciliation into the one plan after the checkpoint, preserving decision provenance. No second launch queue, implementation/design acceptance, whole-branch merge, main font/palette overwrite or automatic translation follows; pending owner holds and runtime/live gates remain distinct.
- **Next:** guest invites and Tickets (a free launch Ticket per Signet holder; invite Tickets go to the member, cap 2 as a setting; unused invites refundable; capacity counted by Tickets); then the NFC card; then refunds in the admin.
- **Dropped today:** our own door page, replaced by Unlock's EVENTS app.
- Polygon is still refused in code until you approve it.

The branch rules are on Rules. Your decisions, answered items, the change log and finished cleanups are on History.

## Owner feedback after the plan review (17 Nov 2026)

Source: the owner pasted four recovered Canvas annotations into retained conversation `01a1e837-de80-7cb0-a35f-3339c6e4cce2`, then directly specified printing, the premium tier and the intended returns policy. Exact owner text and original annotation anchors are retained privately in `.tmp/docs-consolidation-main-20261117/approved-review-v2/feedback-recovery/owner-product-annotations-20261117.json`. This is newer owner input, not a Canvas approval, activation of the frozen draft plan or acceptance of an implementation. Keep the older financial/product history below intact; the new product proposal must be reconciled before implementation rather than silently treated as the old one-offer model.

- **Purchase-intent routing:** signup naturally continues into order/payment only when initiated through an action with clear purchase intent. Do not turn standalone account creation into an unsolicited checkout funnel.
- **Presentation hierarchy:** the sales/product page sells the complete package confidently through its real benefits. The order screen is a straightforward selected-edition/SKU, quantity and total presentation, not an explanation that the book is the main product or the key a free gift. Supporting technical/contractual detail belongs in an appropriate terms context; this does not authorize hiding material purchase conditions, inventing a non-refundable policy or omitting required disclosures. This is direction, not approved final sales copy.
- **Three-variant product direction:** retain the owner's proposed book-only tier at **KRW 35,000**; **édition personnelle at KRW 82,000**; and a third, premium tier at **KRW 329,000**. The personal edition adds a cover personalized to the purchasing member, now explicitly by **printing**; a yearbook place with name, quote and a submitted image subject to editorial approval; a permanent yearbook slot and proposed future-event priority-seat benefits (not an unspecified perpetual membership term); and the complimentary membership plate/bound membership token offered for this release only (the offer is time-limited; no plate/token expiry was specified). Customer-facing positioning describes those benefits, not NFT terminology. Do not invent the standard book's personalization, guaranteed event admission, a finished yearbook/privacy contract or membership-plate payment capabilities.
- **Premium tier, concept only:** the KRW 329,000 option adds a **dedicated metal plate**, intended to be **tap-to-pay ready and transportation-usable**, with **one free replacement**, in addition to the personal edition's proposed benefits. The owner explicitly says not to detail this now. Its name, issuer/payment/transit support, hardware, credential separation, fulfillment and replacement conditions remain unspecified/unvalidated; no provider, credential, payment, hardware-order or launch action follows.
- **Returns policy intent, not legal acceptance:** the owner intends personalization to justify refusing returns. Record that intent faithfully, but do not turn it into a validated blanket no-returns rule. Determine which variants are actually personalized, the applicable disclosure/consent and cancellation conditions, and required defect/damage/incorrect-item remedies before policy publication. The KRW 35,000 book-only proposal is not automatically covered by a personalization exception.
- **Stronger membership binding requested for assessment:** the owner's question about binding more securely/tightly challenges the existing shared wallet-owner-key/salt build choice; it does not approve it. Retained auth, through Undine/main, should assess account-to-wallet authorization, per-member key isolation, compromise scope and legitimate recovery against the actual design. Do not implement an unreviewed replacement, make passkeys phone-gated, infer portability/ADR/security acceptance or silently choose custody/recovery policy.

**Source answer to the binding question, not a new work gate:** the retained auth assessment, independently checked by Undine (relay `msg_be01073c5ccd`), confirms that the current Safe configuration has one configured owner and threshold 1 for all predicted member Safes. Per-member salts give distinct addresses, not independent signing authority or private-key compromise isolation. Existing member/chain binding is useful, but changing the configured owner does not rotate already-reused wallets. Stronger independent ownership isolation is possible; per-member independent keys and threshold/co-signing choices have different custody/recovery/availability tradeoffs and remain unaccepted alternatives. Do not silently mandate passkeys, implement rotation/migration or block the existing passkey fix on this separate design question. Source assessment SHA-256 `b1dc316d4a12c08b8a922a268366b9ea81feb38ac9fb608590ef77ab66ad0be8`; no actual custody key was loaded or provider called.

**Existing local execution is not waiting for parent routing recovery:** after the parent was temporarily absent from live inventory, original Hamlet reports the owner's explicit `Delegate the local lane here` instruction (`msg_e2aee9753473`, corroborated by Undine `msg_cc052df5edde`). That retained session owns its bounded serial local implementation/test lane, subject to fresh resource admission, WIP preservation and independent review; this is not global scheduling takeover, a competing main writer or browser/install/provider/deployment permission. Undine withdrew its overbroad no-project-env-read prerequisite (`msg_18761adea02d`, `msg_ca38cffb2dbf`): the real loader trace remains evidence, but no wrong disposable-DB target or unauthorized provider effect was demonstrated. Keep concrete target/configuration/external-effect checks for the relevant DB work, not a new hermetic-loader redesign or a global UI/passkey gate.

**Recovered coordination and corrected approvals:** the original coordinator is again live as `MAIN COORDINATOR`, terminal `term_151760c1-562e-45de-99c3-e331e446b92e` (own identity recovery reported in `msg_f4a8a7f51728`; it alone rebinds its own coordinator Run). Main maintenance remains the sole main writer. The same relay corrects stale summaries: Canvas was already owner-approved; Arc UI module CSS is explicitly 100% approved within that scope; and the mobile shell must port the owner-selected Hideaway source, not the coordinator's abandoned proposed composition. Preserve those decisions without treating them as blanket CSS exceptions, a whole-history merge, reviewed integration, or live acceptance; do not interrupt existing owner-authorized work.

These updates route commerce/mechanism feasibility to the retained auth owner and product/page presentation to original Hamlet through main/Undine. They create no competing work queue and do not release existing source/security/resource or owner-decision gates. No implementation, commercial publication, plan adoption, commit/push or deployment is accepted by this status update.

### DS05 display integration (18 Nov; source only)

Maintenance integrated the reviewed Auth v3 and Hamlet v2 packets together
over the UI checkpoint: native edition registration, legacy offer isolation,
the display projection, and the actual Shop consumer. See
[ADR-0023](../../adr/0023-native-variants-own-edition-identity.md) and
[ADR-0024](../../adr/0024-book-presentation-consumes-authoritative-editions.md).
Edition purchase and publication are not enabled by this source intake.

Next: Maintenance and Auth reconcile generated Payload types, schema, admin
import map, and an unapplied migration/snapshot/index. Review the generated
diff and compare it with the separately admitted read-only PG inventory before
runtime. No generation, DB access, tests, or browser acceptance in this intake.
The later quote, reservation, settlement and edition-specific benefit contracts
remain Auth-owned; unapproved prices, terms and premium details stay unpublished.

### Later: Payload roles and visibility (impact only; owner decision pending)

The private review owner retains existing CMS access. For later multi-person
staffing, consider Payload collection and field access for enforcement, with
role-aware `admin.hidden` only for navigation. Hiding a collection does not
deny REST or relationship reads. Do not change roles or permissions yet.

| Proposed boundary | What changes or needs replacement |
|---|---|
| Only admin reads Users | Staff and editors lose collection-wide account lookup, export and relationship population. Team editors need an admin to link accounts or a narrowly scoped eligible-account picker; preserve the public roster projection and its consent requirements. Check Track contributor lookup and membership support before removing access. |
| Only admin reads Orders | The base `orderAccess` grants CMS staff reads, but the mounted ecommerce Orders override and fulfillment mutations are already superadmin-only. Check any remaining legacy reads, exports and fulfillment screens. If staff must pack, ship or accept returns, provide a scoped fulfillment view/action with only the necessary shipping data, not full order access or refund authority. |
| Editor edits content | Editors keep Home drafts, product copy, Team, setlist and track editing as approved. Home publish/fallback and product/commerce publication and inventory controls have separate restrictions today; decide those explicitly rather than broaden them with an editor role. |
| Staff performs fulfillment only | Staff would lose broad content writes and Users access. Decide required order lookup, shipment/tracking/return actions and support visibility; review door operations separately. Preserve customer self-reads where allowed and leave payment, wallet and refund authority unchanged. |

Require route/relationship projections and explicit role regression tests before
changing any permissions, including admin UI and direct REST, and verify that
provider and customer actions remain separate from CMS authority.

## Work order for this branch

**Historical work order.** The [21 Nov road to launch](#road-to-launch-21-nov)
supersedes the old post-launch scheduling for checkout, refunds, invites, keys,
NFC and sandbox work. Item numbers and functional descriptions are retained
for cross-reference; Signet transfer remains backlog.

4. **Standard checkout:**
   - one payment ID per attempt, reused when the buyer resumes;
   - the server re-reads the payment and checks the exact amount;
   - one order per payment;
   - a settle step that is safe to run twice;
   - the webhook only triggers that settle;
   - a periodic re-check job.
5. **Delete the dead weight** once step 4 works: the I2 reconciliation machinery and anything else listed under Bloat on the History tab.
6. **Refunds.** Done manually from the admin through PortOne's cancel.
7. **Guest invite.** A separately paid invite that skips the membership gate. Unused invites are refunded, and offline corrections are made by hand. Members-only: the member pays and receives every QR; the cap is a setting (2 for now).
8. **Unlock keys.** We control each member's Safe; it is created at payment and Signet is granted to it at once. Every Signet holder gets one free launch-event Ticket. Guest-invite Tickets go to the member who paid.
9. **NFC.** The card is bound to the account. Its first tap opens the welcome page and adds a passkey on that phone; later taps show membership. Door check-in is the QR, not the card.
10. **Move a Signet to a member's own wallet** (lock manager, on request). Backlog; not built yet. Signet stays non-transferable; the lock manager moves it in one transaction, and it keeps its number (ADR-0011).
11. **Sandbox run.** Every path once, within the 30 test payments.

The later [21 Nov owner answer](#21-nov-owner-answers) controls PG application
timing: once the site is running.

## The flow from zero (16 Nov)

You re-laid the whole journey on 16 Nov. This section is now the reference: where an older item, ADR or the map below disagrees, this wins. Being built: the wallet at payment and /welcome (in review), and social-only sign-up (in review).

**The journey**

1. Everyone starts as a guest, staff included. There are no earlier users.
2. Sign-up is social only: Apple, Google or Kakao. The provider's email becomes the primary email and can't be changed. A secondary email is out of scope for now.
3. After that, members sign in socially, or with an email code once registered. Passkeys are recommended, and can be added or removed in settings; they are never required.
4. Phone verification comes next (the code service is plugged in later).
5. Order and payment, through the standard checkout. The book is the main product.
6. Once payment is confirmed, we create the member's wallet, a Safe that we control, bound to the account, and grant it the one Signet. Signet is a free perk that comes with the book: it can't be transferred or refunded.
7. Every Signet holder gets one free Ticket for the launch event, airdropped. Later events are out of scope.
8. Members can invite guests, up to 2 (a setting, so 1, 3 or any number works). It stays a members-only guest invite. The member pays, and every QR goes to them.
9. At the door, event staff (temps, using their own wallets) scan Tickets in Unlock's EVENTS app.
10. The NFC card is bound to the account. Its first tap opens the welcome page: a welcome, then adding a passkey on that phone, the device the member carries everywhere. After that, a tap shows membership without asking for a phone number.

**What each answer changes**

| Answer | Touches | What stops working | Kept |
| --- | --- | --- | --- |
| We control the wallet | ADR-0001, ADR-0005, item 9 | No passkey owns the wallet, and Signet no longer waits for activation | Safe address prediction, the member wallet record, the key queue |
| Signet can't be transferred | ADR-0011 | Nothing | ADR-0011 as decided |
| Free Ticket for the launch event only | ADR-0012, item 14 | Members no longer need tickets by email or purchase | Event lock, key queue. **Ours: use the [20 Nov member and guest ticket entry](#member-and-guest-event-tickets-20-nov) for the lock split.** |
| Email code for registered users only | Sign-in; the purchase sign-in rule in the repo instructions | An email code can no longer create an account. Apple and Kakao must be added | Google, email code, passkeys, phone verification |
| Staff sign up like everyone | Staff role | Nothing | Staff sign-in to the admin |
| NFC card binds to the account; first tap opens the welcome page | ADR-0003, step 9, the activation page | The card no longer opens the door | Gemini's tap verification design; the activation page, reworked as the welcome page |
| Signet can't be refunded: a free perk with the book | ADR-0009, refunds | No refund path for Signet itself | Refund hold and on-chain cancel, for the book and guest invites |
| Guest invites: member pays, QR to the member, cap 2 | Guest invite build (merged), ADR-0002, items 8, 8b, 11 | Guest pays, the 48-hour hold, Unlock emailing the guest | Members-only invite, separate paid product, settlement that skips the membership grant, capacity admission |

**How I'll build it** (my calls; say if any is wrong)

- A passkey is only a way to sign in, not an owner of the wallet. That's my reading of "we hold control".
- One owner key that we hold signs for every member's Safe, and each member's Safe gets its own address from their account. This key is a third secret, kept apart from the grant key and the lock manager key. It must be settled before the first live Signet: the wallet address is computed from it, so changing it later would strand Signets already granted.
- The Safe exists as an address from payment, and Signet is granted to it at once. It is created on chain only when it first has to act, which saves POL on every sale.
- Event lock settings: self-serve purchase on Unlock's event page turned off, so only our grant key issues Tickets; Tickets can't be transferred; the per-wallet limit set high. The cap of 2 lives in our database, so changing it needs no blockchain transaction. These settings apply to each of the event's two locks, one for members and one for guests (owner, 23 Nov: "locks indeed are twofold"; see the [20 Nov member and guest ticket entry](#member-and-guest-event-tickets-20-nov)). **Superseded 24 Nov.** Owner, verbatim: "One lock + guest label at door". One Edition I lock per event, a distinct key per admission, and staff see guest or member at the scan. The two-lock text is kept as history.

**Branches**

- Wallet activation (in review at 5d110c6, round 5; not merged): becomes the welcome page the card's first tap opens. Kept: the page, the Safe prediction and the member wallet record. The passkey it adds is a sign-in passkey; binding a passkey as wallet owner is dropped.
- Social sign-up (`codex/social-signup-20261116`, in review; not merged): Apple, Google, and Kakao behind a switch; the email code signs in registered members only.
- Door page (c55bc77, not merged): replaced by Unlock's EVENTS app.
- Guest invite (merged on this branch): stays a members-only invite; who pays, where the QR goes and the hold change.
- Each is archived once its rework has taken what it needs.

**Not in your flow** (tell me if I've read any wrong)

- Kept: the Signet deploy and POL to-dos; the key queue, stuck-grant and cancel work; the Base Sepolia check of what a second scan shows.
- Dropped: lost-passkey recovery (signing in recovers everything); the "invited" and "waitlist" member statuses, since there are no earlier users.
- Nothing open: item 17 is settled.

The structure map below still shows the old flow; it is redrawn when the wallet and sign-up slices merge.

## How it all connects

*Superseded by The flow from zero (16 Nov): the map, the journeys and the 15 Nov gaps below still show the old flow (a passkey-owned wallet, our own door page against our admissions list, guest keys by email). They are redrawn when the wallet and sign-up slices merge.*

&#91;embedded content: structure map · 15 parts across account, purchase, key and door\]

Follow one purchase along the arrows. A member, or a guest with a paid invite, pays by card. The payment settles once and records the key owed, activation grants the key, and the key gets them in at the door. Parts that work today stay as they are; new parts are added around them. Comment on any box to add, change or remove it, and I'll answer with what that affects before changing anything.

### Journeys, hop by hop

&#91;embedded content: journeys · member and guest, hop by hop\]

I re-walk this every time anything changes. A hop with no code, no decision from you, or no owner gets listed in the change log before I act.

### Gaps found walking the journeys (15 Nov)

The biggest gap is one my own plan text got wrong. It said the key is granted when the order settles. Your decision was that the member's passkey is created at activation, and the wallet address is worked out from that passkey. So there is nowhere to send a key until the member activates, and activation was meant to be the first NFC tap, which only happens after launch. As written, no member would receive a key at launch.

| Gap | Why it matters | Proposed default |
| --- | --- | --- |
| When and how a member activates | The key can't be granted before the wallet exists | Activate on the website right after payment: one passkey prompt, then the key is granted. The NFC card's first tap later links the card to that key |
| The member never makes a passkey | Sign-up allows email or Google only | Activation asks for the passkey; until then the member page says "Activate your membership" |
| Network | Lock, wallet and server signer all depend on it | **Live on Polygon (16 Nov);** testing on Base Sepolia. Polygon has no Unlock testnet ([Unlock: no Amoy support](https://github.com/unlock-protocol/unlock/issues/13429)). Base has Unlock v14 ([networks](https://github.com/unlock-protocol/unlock/tree/master/packages/networks/src/networks)), Safe passkeys v0.2.1 ([deployments](https://github.com/safe-global/safe-modules-deployments/tree/main/src/assets/safe-passkey-module/v0.2.1)) and native passkey verification, at about $0.002 a transaction |
| Guest check-in method | The door can't be built without it | Decided 15 Nov: Unlock emails each guest a QR key; staff scan it against our admissions list, with name lookup as the logged fallback |
| What the door trusts | A live chain read at the door is slow and fails offline | The door checks our database; the chain is the ownership record behind it |
| Server signer and lock | A key on the server that may only grant keys, plus a funded lock | Testnet first, with a throwaway signer funded from a faucet; Polygon mainnet, gas from your cofounder's POL |
| Manual refund of a paid key | No rule for whether the key is cancelled | Decided 15 Nov: a manual refund puts the admission on hold at once, then a separate cancel authority cancels the key on chain (ADR-0009). That authority is the owner's wallet (ADR-0008, ADR-0011), reaffirmed 24 Nov; there is no manager key on the server. |
| New code libraries | No chain libraries are installed | Decided 15 Nov: viem, Safe protocol-kit, Unlock contracts, noble ciphers and SimpleWebAuthn server (5a, 5b) |

Superseded (16 Nov: sign-up is social only and passkeys don't own the wallet). Old correction: sign-up offers only email or Google, so there is usually no sign-in passkey to reuse, and one could be reused only if it is P-256 (Codex finding). Activation makes the wallet passkey.

---

