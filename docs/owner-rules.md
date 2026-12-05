# Owner rules ledger

Purpose: the owner's standing rules and decisions, written down so that every model working on this repo (Claude, Codex, Gemini) reads the same rules.
Sources of truth: this file, `AGENTS.md` and `docs/adr/` are the only places rules live; a rule held only in one agent's private memory does not count.
Any rule an agent learns from the owner goes into this file in the same change that first applies it. Later owner decisions win; superseded rules are removed, not kept.

Format: one rule per bullet, the date it was given (YYYY-MM-DD), a short owner quote where the wording matters. "Agent application" marks a line that applies an owner rule but is not the owner's own wording.

## Working rules

- Rules already in AGENTS.md are not repeated here: see AGENTS.md § Owner delivery policy, § No rule goes unchecked, § Branch lifecycle, § One writer per checkout, § Local workload safety.
- Quote the owner's own words when stating a rule; label your own or a reviewer's additions as such, never as the owner's (2026-11-16).
- Agent application of the 2026-11-16 rule above: before a fix round, drop reviewer findings that serve a requirement the owner never set or that contradict an owner decision; prefer fewer, narrower review rounds.
- For every add, change or delete the owner asks for, first work out the affected surfaces, the consequences and what breaks, report it, then act; check afterwards that everything still works (2026-11-14).
- The plan is never "complete": preserve what works, extend existing code rather than replace it, and never start over (2026-11-14).
- The owner owns the structural level and needs to see the whole plan and how parts connect; agents own implementation (2026-11-14).
- For small, reversible choices, pick the sensible default, say so in one line and keep going; escalate only irreversible, outward-facing or owner-contradicting choices (2026-11-28). "dont ... stop until i answer for what is near inconsequential".
- When the owner picks a design option, that is the go: build it at once with the current copy; copy can change later (2026-12-01).
- Never sit idle while waiting on a browser turn, a review or mail; pick up the next independent item (2026-11-20). "Work on other things until you have the browser."
- Agent application of the never-idle rule (after a finished worker sat unnoticed, 2026-11-28): when a worker finishes, say so and start the next step in the same turn.
- Prioritise shipping: once a change is checked, send it; list unverified bits instead of booking another heavy run (2026-11-23). "prioritize getting the thing on the road".
- Never re-ask the owner for something already answered (values, credentials, addresses, decisions); search the repo, env files and records first, and escalate only a missing name to the coordinator (2026-11-21, 2026-11-29, 2026-12-02).
- "Fix everything" means act on it without a question round (2026-12-02).
- Before telling the owner something is broken, trace the real code path and check live data; report once, at its real size, calmly, with no speculative warnings (2026-12-01).
- Before diagnosing a problem the owner hit, ask what was actually clicked; never assume (2026-11-29).
- To show the owner motion or interaction, send a live link to a real build, not a screen recording; still screenshots are fine for static layout (2026-11-23).
- Sign-off screenshots come only from a build of real commits, never from in-browser DOM or CSS edits; mocking network responses is fine (2026-11-23).
- Walk any link or steps end to end in real Chrome (clean profile, desktop and phone widths) before they reach the owner (2026-11-29).
- For live checks, use the preview site first, before building locally (2026-12-02).
- Don't route owner previews unless the owner asks (2026-11-28, 2026-11-29). "defer my preview and move on".
- Reviews: no per-change reviews; one batch review of everything since the last image pin runs before the image build (2026-11-29). "just have the review done once ... for everything".
- A quick, non-blocking review of brand-new money code is acceptable, if the owner is told up front (2026-11-29).
- Code review lanes run on Codex, not Claude; a Claude review does not replace a Codex review (2026-11-21).
- Tests: the whole old suite is archived; only the money, accounts/sign-in, tickets/key-grant and privacy tests stay active (2026-11-29).
- Write no new tests unless a change touches money, accounts/sign-in, tickets/key grants or privacy, and then only one or two checks (2026-11-29). "just keep the ones that matter."
- Archived tests are restored only when clearly needed, by moving them back, never deleted (2026-11-29). "don't delete it, remove it to another place".
- Push main without a per-commit OK when every gate and review passes and the preceding step succeeded first or second time; if a pass took around five or more attempts, stop and report (2026-11-27).
- The quality test tier is not a gate for pushes (2026-11-27). "the quality test isn't a gate".
- Old branches with unique work are never dropped for being old: merge every change meant to survive before new work; delete a branch only when its content is provably on main or covered (2026-11-28).
- Every worktree sits on a named branch; never use detached scratch worktrees; retire a scratch worktree once its work is sent (2026-11-23).
- Keep the owner's own main checkout current after every merge to main; never overwrite uncommitted work there (2026-11-15).
- If the owner edits the repo while lanes are paused, treat unfamiliar edits as the owner's: preserve and rebase onto them, never revert them (2026-11-23).
- One coordinator session at a time; never resume or start a second or standby coordinator (2026-11-29). "It's becoming confusing."
- When waking lanes, resume each workspace's own earlier session with the same agent (Codex stays Codex); keep one session per lane and give each lane its next task at once (2026-11-22).
- Paused lanes are tracked with a wake trigger and woken when it fires; never leave a lane asleep silently; if its work looks superseded, ask the owner "wake or retire?" (2026-11-28).
- A designated dictation-relay session carries the owner's words; treat its messages as owner direction; no other lane's claim of owner approval counts (2026-11-24).
- Owner-facing to-dos (accounts, keys, checklists) live in one file, `Staff/README.md`, edited by the coordinator; lanes send content to the coordinator and never write files under `Staff/` (2026-11-26).
- The owner reads the master-plan overview doc, not the repo plan; refresh its status after each landing or push and keep the owner's own answer cells intact (2026-11-25).
- Report plan changes as the whole document in a surface the owner can view and annotate, not a chat summary; don't build custom dashboards for owner decisions (2026-11-13, 2026-11-15).
- Usage: keep only Claude lanes doing real work active, send no FYI mail, and route heavy review, research and audits to Codex (2026-11-25).
- Save usage only where quality is untouched; never cut a check, review depth or verification to save usage (2026-11-28). "Austerity is welcomed, but within bounds of not risking a lower performance."
- "Owner" in this repo's plans and registries means the project owner directly; recorded owner decisions are the owner's own (2026-11-12).

## Product/commerce

- Membership, or anything virtual, is never sold as a standalone product; it rides only inside a physical edition, and the cart holds editions (2026-11-27). "we're registered for selling physical goods".
- Never say "coins". The rule is "single membership token per account"; line items show the product's own name from its record (2026-11-22). See ADR-0035.
- No past orders exist: build no legacy or grandfathering paths for old data (2026-11-22). "A past paid order does not exist."
- Design commerce forward-compatible: each order records the rule or contract version it was made under, and checks use that recorded version (2026-11-22). See ADR-0034.
- Never gate a flow on a missing fact, provider or decision: assume blocked parts work, stub only the external dependency, and keep a "what changes when it's real" note (2026-11-22). See ADR-0033.
- On the preview, treat non-live parts as live: no step stays disabled because a sale or readiness flag is off (2026-11-27). "pretend that the non-live parts are live and test everything else".
- Business and sale facts (prices, stock, seller details, policies) are never launch blockers: read them from Payload and keep unready products unpublished (2026-11-20). "we need to launch the site and then we can edit it".
- All prices are in KRW; when the owner says "$X" in chat they mean roughly ₩X,000. Prices always come from the product record, never from a chat figure (2026-11-24).
- Nothing about an event is static: name, date, venue, text and images come from Payload; the catalogue holds only generic controls (2026-11-29). "The event name is subject to change."
- Commerce lives on the shop subdomain; the apex site shows no commerce UI and no cart button (2026-11-30).
- The footer shows on every page of the shop subdomain; the apex site has no footer for now (2026-11-30).
- One sign-in works across the apex and the shop subdomain (2026-11-30).
- NFC stays on the apex domain, because the tags are printed with it (2026-11-30).
- `/shop` is an Osklen-style, image-led storefront; the stripe.press-style book shop (3D shelf, book detail, reader) lives at `/shop/editions`; product URLs, cart, account and checkout stay shared (2026-12-02 to 2026-12-03, supersedes 2026-11-23 for `/shop`). "shop is osklen".
- The book shop, cart and checkout take their visual design from stripe.press, while keeping the site's fonts, shell, header and motion; this is not a site-wide flattening (2026-11-23).
- Never copy stripe.press's logo, wordmark, book art or assets; the flat base leaves room for the Mersi materials (2026-11-23).
- Product details open inside the vendored stripe.press scene (one renderer, one light rig) with its own look-inside; our earlier per-book 3D canvas is removed once that works (2026-11-25).
- Import the zine into the same reader; build the detail view generically enough for other product types later, but only after the book version works (2026-11-25). "we are selling more than books".
- The edition selection UI matches stripe.press's selector (2026-11-30).
- A book or edition page that cannot be shown redirects to the book list before render; unshowable books stay hidden from the list (2026-12-02, refines 2026-12-01).

- Quantity is a product property, not a rule of the cart: products can allow more than one per account, and the cart must offer quantity control up to the product's own maximum. Today's editions are one per account, but that is data, not a permanent rule (2026-12-04). "it is not a given that every single product ... will all be single purchase only item." Agent note: the literal(1) in edition-rules.ts is the schema choice this rule overrides; it must come from the product record.
- Shipping progress is built now and connected to a free-shipping threshold later, as business content in Payload (2026-12-04). "build it, and connect it later."

## Payments

- Payments go through Toss Payments directly; PortOne is dropped (2026-12-02, supersedes all PortOne rules). See ADR-0047.
- The owner's own Toss keys only exist after Toss reviews the live shop; until then the published Toss test keys are the keys to use, and no check may reject them (2026-12-04).
- Agent application of AGENTS.md § No rule goes unchecked (2026-12-04): a bad payment config must not stop the whole app from booting; refunds must be testable on the preview, not only in live mode; no invented attestation flag for going live.
- Live payment cutover and live sales need the owner's explicit go: see AGENTS.md § Owner delivery policy (do not touch production).
- No real charges, messages or broadcasts while testing: see AGENTS.md § Owner delivery policy.

## Auth

- Sign-up is social only, and email lookup and codes are an optional path: see AGENTS.md § Brand and interaction direction.
- Social sign-in buttons work from first paint on every sign-in surface, with no email typed and no lookup first (2026-11-29). AGENTS.md's lookup-first text applies only to the email path.
- Send a sign-in link only when the email already has an account; never create an account from it (2026-11-16).
- The owner never asked for an unknown email to look exactly like a registered one; don't build or review against that (2026-11-16).
- Login and registration screens may be redesigned, including the email field; Arc Pro's immersive login and multi-step form are references only, deeply adapted to the brand, never used as-is (2026-11-29, supersedes 2026-11-23 "The email input should remain our design").
- Phone numbers are verified only by the mail-here method (the visitor texts a code to our mailbox); never send SMS codes or add an SMS provider (2026-11-30). Reason given: cost.
- Staff accounts are company-domain only, with one exception: the owner's personal address is the first super admin; it never appears in the repo, tests, logs or messages (2026-11-23).
- The company domain is the owner's own; count accounts on it as the owner's when checking roles (2026-11-23).

## Keys/Polygon

- Live Polygon key grants are switched on for the preview (2026-12-02). "Switch on polygon". See ADR-0010.
- Key-grant setup changes the owner approved (2026-12-03): email alerts only on repeated transient tick failures (non-transient reasons alert at once); grant at payment settlement, keeping the timed tick as catch-up; consider a managed relayer only if volume grows.
- The grant fee cap is set by ADR-0026; a preflight must not demand more balance than a grant actually needs (agent application of AGENTS.md § No rule goes unchecked, 2026-12-04).
- One membership token per account, carried only inside a physical edition: see Product/commerce above and ADR-0035.

## Content & copy (EN/KO)

- Catalogue structure, the EN/KO mirror and brand-voice reading: see AGENTS.md § Canonical UI copy and Korean authoring policy and § Brand voice and copy.
- Wordiness is the owner's biggest copy complaint: design each state through form (hierarchy, shade, opacity, motion) and use at most one short line, only when the person must act (2026-11-16).
- No reassurance, rationale, filler or stacked hedges; a placeholder is still a terse placeholder (2026-11-16).
- Each message gives its fact plus a real next step where one exists; never pad with guessed causes (2026-11-12).
- Write copy with an understandable actor and an active verb ("We couldn't find an account with this email.") (2026-11-29). "always prefer non-passive form sentence".
- Keep site-wide states ("New sign-ups aren't open right now") separate from statements about the visitor's own input (2026-11-29).
- Interface copy must be editable in Payload: the JSON catalogue stays the source and fallback, with per-key EN/KO overrides in Payload (2026-12-04). "they're supposed to be up on payload as well."
- Korean: audit all existing Korean and add Korean for everything that is not just a title or a name, including buttons and functional labels (2026-12-02, supersedes AGENTS.md's exclusion of functional labels and the 2026-11-29 no-back-fill rule).
- Korean is written in batches through the santa-method review, never as single-item rewrites; reviewers load the ux-writing skill and run on Sonnet (2026-12-02). "run in batches, never individual items".
- Korean keeps the English sentence's logic: "do X to Y" becomes 「Y하려면 X해 주세요」, never 「X하면 Y돼요」 (2026-12-02). "It says do this to do this."
- Reference point, a rule of thumb and not hard enforcement: Apple for UI design and layout, Toss for anything Korean, copywriting above all (2026-12-04). "we refer to Apple and TOS for anything UX or UI, especially in copywriting … Don't consider it like a hard enforcement by any means." Short universal buttons follow what Toss and Apple do, not a blanket -기 rule.
- Names that are ours (Editions, Signet, The Hideaway, LOSTINSEOUL) stay in English in the Korean UI. Generic system destinations follow Toss and Apple (설정, 계정, 홈), and functional labels are localized (2026-12-04, superseding the 2 Dec rule that kept Account, Settings and Home in English). "Yeah, you're right. Okay, so the generic systems, yeah."
- The Toss/Apple reference outweighs a preference of the owner's unless he explicitly names the brand he is departing from ("Apple does this, but we're going to do it different"). Otherwise he is open to critique (2026-12-04). "unless I have an explicit … mention of one of these reference brands, it's probably more likely that I don't really have the strongest or the most in-depth opinions. So I'm always open to feedback and critique."
- Staff and admin copy uses 합니다, distinctly more deferential and formal than customer copy, which follows Toss's 해요체 (2026-12-04). "the staff copy is distinctly more deferential and more formal. You're right on that."
- Earlier wording of this rule, kept for the record: a name that works as a signifier, the word people look for or that identifies the thing (Settings, Editions), stays in English; specific, functional or perfunctory labels are localized (2026-12-04). "Anything that is more a signifier than … utility … if it's more specific and more functional or perfunctory, we should probably localize."
- Filler lines are deleted, not rewritten, in English and Korean alike: blurbs that restate the heading or list a section's contents, "choose X" beside an obvious control, mood text, settings that can't be changed, screen narration, unasked disclaimers and preview caveats shown to customers (2026-12-04). "이에요 was NOT the fucking problem./ Delete this shit. English too"; "same feedback applies to most of the rest".
- Korean help text names the real control or gesture (for example, drag to reorder), checks what the English noun refers to, and never restates names already on screen; no word-for-word carry-over of English verbs (2026-12-02).
- Teaser vocabulary: "teaser" = the whole `/pre-launch` scroll; "warp" = the opening text reveal through the warp animation; "orb" = everything after, from the aurora to the flame (2026-11-30).
- Teaser and pre-register modal voice: no service-promise endings (~게요, ~드릴게요); every caption links to the line before; dry and specific, not lyrical (2026-11-30).
- The teaser pitch is people on different roads, not like-minded people; avoid wording that implies sameness or confession (2026-11-30). "we don't run a Confessional".
- Agent application of the build-now rule (2026-12-01): the owner's typed "old -> new" copy lines win; agent suggestions don't count until the owner accepts them.

## Design & UI

- Already in AGENTS.md: Tailwind-only styling, BrandMark and wordmark integrity, monochrome auth palette, the Hideaway reference rule, Arc for primitives and forms (see AGENTS.md § Owner rule: design reference and implementation, § Arc UI is first-class for UI components, § Brand wordmark integrity).
- The Hideaway is the default for how things are built (process, structure, layout, navigation, transitions), not only for looks; find its equivalent before designing a page, shell or route, and declare any deviation (2026-11-19).
- Exception: don't copy The Hideaway's mobile/touch scroll setup, which is broken on phones; fix ours from stripe.press, Lenis and Motion docs (2026-11-30).
- Arc Pro is in use, within the 2026-11-19 rule (2026-11-28, supersedes AGENTS.md's "not used without owner approval"). "Pro within the rule".
- Arc is the skeleton, Sophomores is the look: keep Arc's anatomy, states and interaction, but restyle everything visible, including alignment and padding, so nothing ships looking stock (2026-11-28, reaffirmed 2026-11-29). "skeletons we borrow from ArcUI ... implement it to our own style".
- Arc Pro is a first-class reference: where no clearer reference exists (Hideaway, stripe.press, Osklen, MetaLab), Arc Pro is the default point of reference, searched first; adapted, never copied blindly (2026-12-04). "make ArcUI Pro ... pro ... one of the first class libraries we refer to".
- /account takes Arc's settings-page layout as it is (2026-12-04). "just look at the ArcUI layout and ... pour it over".
- Arc Pro source may be committed to this public repo as part of the site, with the Arc Pro notice kept in each file (Arc Pro licence, uiarc.dev/license, checked 2026-12-05); install blocks from the registry rather than rebuilding them by hand. Never publish Pro source on its own.
- Never replace with Arc: Hideaway page designs, the shop 3D scene, the owner's footer or the logo (2026-11-28).
- Stateful buttons use Arc's action button, styled our way (2026-11-30).
- Colour is ordinary design work again; earlier explicit colour choices stand, such as no green in auth and the header pill grey (2026-12-02, supersedes the 2026-11-16 colour hold and AGENTS.md's "keep the current colours").
- Palette tokens use plain French names (noir, blanc, gris-...), and the palette file is the harmony standard (2026-11-30).
- Every page follows dark/light mode, with differences in the token layer; the teaser at `/pre-launch` is held dark (2026-12-02, supersedes the same day's "the teaser follows the mode"). See ADR-0037.
- ~~No first-load cover or preloader of our own; The Hideaway never turns its preloader on (2026-12-02, supersedes the 2026-11-30 curtain).~~ Superseded 2026-12-04, below.
- A preloader before entering the site: "we need a preloader: quiet, but edgy~intriguing, and enabling theme + language setting before entering." (2026-12-04, relayed by the coordinator; supersedes the 2026-12-02 no-first-load-cover rule).
- The language setting must be easy to reach: "language should be much better accessible" (2026-12-04, to the UI-Shell lane).
- The entry gate plays once, when the visitor enters, and never again; repeat loads lean on the browser cache to be fast, and a loading preloader shows only when nothing is cached yet, detected by cookie: "the entry animation should only ever play once, which is when they enter, and ever after, it should never fucking come back … maximize the use of cache to store as much of the resources we can into this browser, so that next time it loads, it's silky smooth … if we don't have anything on the cache … We could maybe use the preloader, but otherwise we should probably not." / "obviously the check would work through a cookie" (2026-12-04, to the UI-Shell lane).
- The coloured band at the bottom edge of the screen is our own FXFrame shell band; the owner likes it; it is not a defect (2026-11-26).
- No mono font as a default anywhere; mono only where the owner names it; when porting from The Hideaway, swap its mono labels to the body sans (see ADR-0043 for the faces) (2026-11-21). "don't ... use mono as a default anywhere".
- Named mono exception: the 3D book's bottom (look-inside) bar uses Geist Mono for now (2026-11-24).
- No narrow centred column with large empty side margins; fill the width or use the sides for content (2026-11-20). "If there are other things populating the right-left areas, it's fine."
- No rounded container that holds content inside another rounded container; controls (pills, buttons, chips, inputs) inside a container are fine (2026-11-22, clarified 2026-11-23).
- Error and retry states are inline text with a plain refresh action in the same space, not a boxed card with a boxed button (2026-11-22).
- Focus rings show for keyboard focus only, drawn tight on the visible control and never around an enlarged hit area; no ring on mouse or touch (2026-11-23).
- When an action is not possible (provider off, mail off), show it disabled with a short visible reason up front; never let it fail after a click (2026-11-29). "we should be disabling them and ... visually indicating".
- Error labels must look designed, not like a raw fallback line (2026-11-29).
- Never show a "could not be shown" or "unavailable" apology page to visitors; views with nothing to show go to not-found, books go back to the book list (2026-12-01, 2026-12-02).
- The logo SVG files in `public/` are the owner's source art: never delete them as unreferenced; offline renders draw from them, on-site UI uses BrandMark (2026-11-29).
- Reference links: one exact link means that page only; a page link plus the site root means that page plus the whole site; take only the role the owner names (2026-11-14).
- A reference site the owner reserves for another project is not a Sophomores reference (2026-11-14).
- Understand reference sites at code level (bundles, runtime, timelines) before building from them; replicate behaviour faithfully first, then add our character; never paste large blocks or take assets (2026-11-24).
- A reference port starts with the decompile only (snippets, readable versions, file mapping), then stops for the owner; no build or tuning in that step (2026-12-01). "Just ... decompile it."
- When the owner redirects running work, rewrite the brief and strike obsolete steps (2026-12-01).

## Motion

- Full motion with no reduced-motion paths: see AGENTS.md § User rules: motion and completion.
- Never set a fixed or target duration for an animation or page change, in specs, docs or reviews; keep durations reasonable and tune each one individually (2026-11-15).
- Reference sites model motion character, sequencing and feel, not numbers; measured timings are evidence, not targets (2026-11-15).
- Teaser scroll mechanics come from the reference sites' source code: blink.capital for the orb, analogueagency.com for the pre-warp; port the scroll library, its options and how scroll drives each beat, keeping our storyboard and visuals (2026-12-01). "just take from the source code of the websites".
- Teaser scroll motion is built in two steps (2026-12-05). First, each reference part is ported exactly as its site does it, mechanics and values: the blink.capital parts as Blink does them (the scroll picks the step, the step plays on its own clock, a short lock that a wheel releases), the analogueagency.com parts as Analogue does them. Then, where the parts are joined, they are altered as needed, against those recorded base values. "First, for the blank part, just port it over as it is, exactly as it is from blank. Analog, do the same. Now, when you put them together, things will have to be altered. But at least now we know what the base values were." ("blank" is Blink, dictated.)
- One flick never skips the teaser (2026-12-05): a single scroll gesture, including a trackpad flick's coasting tail, carries the page at most to the next beat (a section's start, a step, a warp phase); the next gesture goes on. This outranks matching a reference site. "A single flick should not fucking skip over everything, man. It just should not happen." After an A/B showed blink.capital lets a flick through its orbit and texts too, the owner kept it: "Yeah, we should probably catch the flick."

## Deployment & ops

- Once the preview runs, every green landing deploys to the preview automatically, with no per-deploy approval (2026-11-29). "continuously upload and deploy".
- The public domain never deploys without the owner's explicit go: see AGENTS.md § Owner delivery policy (do not touch production).
- Move the VPS site from the preview host to the public domain only after all current work is done (2026-12-02).
- The memory ceiling counts only workloads agents start (builds, preview and fixture servers, tests, the DevTools browser), not Orca, Docker Desktop or the agent apps; system headroom rules still apply (2026-11-20). See AGENTS.md § Local workload safety.
- Guarded test jobs may run in parallel across checkouts within the memory budget; one guarded job per checkout still holds (2026-11-28). "test slot does not have to be singular now".
- Clean up processes: a lane that releases the preview port or pauses stops its own preview server, preview database and browser (2026-11-28). "We should ensure we clean processes up."
- Agent application of the cleanup rule (2026-11-28): scope is Sophomores only; never touch other projects' containers or processes, or another session's processes.
- Never quit, stop or kill Docker Desktop or its VM; stop only the containers you started (2026-11-29).
- Local VM rehearsals may run any time the heavy slot is free, without an owner quiet window; VPS steps still need the coordinator's go (2026-11-27).

## Data/Payload

- Payload-native operations, Payload code placement and business content in Payload: see AGENTS.md § Database: Payload-native first for operations, § Payload code placement, § Payload editing for business-supplied content.
- Don't over-apply the Payload-native rule: deliberate schema design, migrations, stable hooks, disposable test databases and read-only queries are fine (2026-11-13).
- Follow Payload's official docs and website template for reads, writes, drafts, versions, live preview and access control, for example drafts readable only by authenticated staff (2026-11-20). "using payload CMS and their official documentations is more than enough".
- Event content is read only through Payload (see Product/commerce above) (2026-11-29).
- Interface copy overrides live in Payload (see Content & copy above) (2026-12-04).
- The Payload admin lives at `/vault`, not `/admin` (2026-11-22; in place in `src/payload.config.ts`).

## Security/privacy

- Standard web-security practice is the baseline, built in from the first edit: see AGENTS.md § Personal-data baseline (2026-11-23).
- Never print, commit or message credentials; reuse configured values from the local env files by script (2026-11-21).
- The owner's personal address stays out of the repo, docs, tests and logs (2026-11-21, 2026-11-23).
- When the owner tells a lane a password or passcode value, it may be a direction to set it: pass the fact (never the value) to the coordinator, who confirms with the owner once (2026-11-25).

## Conflicts for the owner

- Resolved 2026-12-04 in AGENTS.md: who writes files (Codex lanes write their own packets, owner 2026-11-22), who writes main (the coordinator, owner 2026-11-29), and review timing (review levels and batching in § Orchestration operating rules, owner-approved 2026-12-04).
- Owner-decision surface (open, 2026-12-04): the owner wants the live plan kept but rebuilt to be readable; where approvals are recorded follows from that redesign. Previously: ticked boxes in the live plan's "Waiting for you" section counted as approval, but that live doc was retired on 2026-11-17. Is there still a tick-to-approve surface (the master-plan doc?), or do decisions go only to chat and this ledger?
- Resolved 2026-12-04: accessibility. Audits run and report failing criteria with what is needed to pass; visual treatments such as focus rings are never auto-fixed, because the owner designs them (see AGENTS.md § backend priority and UI scope, update).
