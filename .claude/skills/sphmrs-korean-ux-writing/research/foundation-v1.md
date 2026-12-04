# Sophomores Korean UX writing: foundation v1 (superseded 4 Dec 2026 by SKILL.md, register.md and reference.md; kept as research)

Draft, 4 Dec 2026. This is an agent-written synthesis of the owner's rules and the research files in this folder. The owner has not approved it. Anything marked "default" is a pick the owner can override.

Inputs: `sweep/rules.md` (the owner's spoken review, R1–R10 and "Facts and pilot lessons"); `docs/owner-rules.md` § Content & copy; `AGENTS.md` § Canonical UI copy and Korean authoring policy; the ux-writing skill's `references/korean.md`; and the research files `toss.md`, `kakao.md` and `samsung-and-others.md`.

**How to read the examples.** Each ✓ says where it comes from:
- *(src: …)*: the source's own pair;
- *(owner)*: an owner line or an owner-accepted string;
- *([INF])*: my rewrite.

Per the owner's 1 Dec rule, an [INF] line is an illustration. It is not approved copy, so don't paste it into the catalogue as if the owner had accepted it.

**Source tags.**
- [R1]–[R10], [RF]: `sweep/rules.md`, its rules and its Facts section (owner, 2–4 Dec).
- [OR mm-dd]: the `docs/owner-rules.md` Content & copy entry with that date.
- [AG]: AGENTS.md.
- [SK]: ux-writing `korean.md` calibration (owner feedback).
- [T-xx]: `toss.md` rule IDs.
- [K-Pxx] and [K-Sxx]: `kakao.md` primary and secondary rules.
- [SAM], [ONE], [WAT], [SEED], [NIKL], [WOO], [YOG]: the IDs in `samsung-and-others.md`.
- [WK] and [CL]: third-party skills audited in toss.md. Low weight.
- [CAT]: observed in `messages/ko.json` today.
- [INF]: my inference.

---

## 0. Diagnosis: what is wrong with our Korean (owner-confirmed, 4 Dec 2026)

The owner confirmed this assessment ("You actually made a perfect assessment of what I had issues with"). Every rule below exists to fix one of these seven. They share one root: copy written from the English text and a rulebook instead of from what the screen needs to say and how heavy that moment is.

1. **Translated, not written.** Clause order, subjects and nouns follow the English: noun piles, 의/에 대한 chains, subjects Korean drops (본인의, 이 페이지에서), passives (되었습니다, ~를 통해), long relative clauses ending in 이에요. Grammatical, but no Korean writer builds it that way.
2. **Register by blanket rule, not by moment.** "Customers 해요, staff 합니다" was applied everywhere. Real Korean mixes endings by surface and weight: headings, labels and statuses often have no ending; greetings, legal text, receipts and emails carry 합니다 (환영합니다, not 환영해요); in-flow guidance and errors use 해요; staff field help is often a bare note.
3. **Saying what nobody needs.** Blurbs restating the heading, "choose X" beside the control, screen narration, "this doesn't do X" disclaimers, written to cover ourselves.
4. **Fixing the surface, not the cause.** Rewording endings on lines that should be deleted; find-and-replace rules (및→와, 취소→취소하기) applied without judgement.
5. **Dictionary words, not used words.** 이동 혜택, 자리표시, 펼침면, 참가자 식별 정보, 분위기; brand names translated (Apple 지갑).
6. **System order, not reader order.** Explaining the mechanism step by step instead of what the reader gets and does. Often the English is already wrong, and translation compounds it.
7. **Instructions that don't sound like a person.** 「메시지 앱을 직접 열어 … 발송하세요」, "Select and copy the link above".

## 1. One-page summary: ten rules that fix most of today's failures

0. **Delete filler lines; don't rewrite them.** Before touching an ending, ask whether the line should exist. Delete it, in English too, when it restates the heading, lists what the section holds, tells people to "choose X" beside the obvious control, describes a mood or a setting that can't be changed, narrates the screen, adds an unasked disclaimer, or shows a preview or developer caveat. Keep it only if, without it, the reader couldn't act or would be misled. Owner, 4 Dec, on pass-1 rewrites of such lines: "이에요 was NOT the fucking problem./ Delete this shit. English too", then "same feedback applies to most of the rest".
   ✗ 언어와 화면 표시 설정이에요. (under the heading 일반) → ✓ *(line deleted)*
1. **Cut disclaimers and 사족.** Delete any line about what something doesn't do, guarantee or is, unless the reader needs it to act or avoid harm. → DIS-1
   ✗ 미리 보기에서는 1~6장을 고를 수 있어요. 확정된 예매 한도는 아니에요. → ✓ 미리 보기에서는 1~6장을 고를 수 있어요. *(✗ [CAT]; ✓ deletion only)*
2. **Say plainly what is there.** No invented jargon, padding lists, decorative words, or qualifiers that imply a contrast that doesn't exist. → JAR-1–3
   ✗ 참가자 식별 정보, 인증한 전화번호, 입장권 및 등록 정보입니다. → ✓ *(as a blurb under 계정, delete the line: rule 0)*; inside a needed sentence, name the thing plainly: 휴대폰 번호 *(✗ [CAT]; ✓ owner, 4 Dec)*
3. **No 및 noun piles.** Use 와/과 or -거나, or split the sentence. → NOUN-1
   ✗ 응시 자격 및 우대 조건 → ✓ 응시 자격과 우대 조건 *(✓ src: NIKL-15; ✗ [INF] reconstruction)*
4. **Action controls are verbs.** Buttons, action links and action menu items end in a verb, normally -기. Headings, statuses, tabs and labels stay nouns. → BTN-1, BTN-2
   ✗ 취소 / 저장 → ✓ 취소하기 / 저장하기 *(owner)*
5. **해요체 without honorific distance in customer copy.** No 합쇼체, ~시겠어요, 계시다 or 께. → REG-1, HON-1
   ✗ 로그아웃하시겠습니까? → ✓ 로그아웃할까요? *(✗ [CAT]; ✓ [INF] on the Toss pattern 해지하시겠어요? → 해지할까요?)*
6. **Actor-led and active.** Say who did it. → VOI-1, ERR-2
   ✗ 알림이 설정됐어요 → ✓ 알림을 설정했어요 *(src: T-C1)*
7. **Keep the English sentence's logic.** "Do X to Y" becomes 「Y하려면 X해 주세요」. → REG-7
   ✗ 앱을 업데이트하면 생체 인증을 쓸 수 있어요 → ✓ 생체 인증을 쓰려면 앱을 업데이트해 주세요 *([INF], owner pattern)*
8. **Unpack noun piles and translationese.** Turn 한자어 nouns into verbs, and remove 통해, 에 대한, 바랍니다 and 처리/완료. → NOUN-2, NOUN-3, WRD table
   ✗ 잔액 부족으로 구매하지 못했어요 → ✓ 잔액이 부족해서 구매하지 못했어요 *(src: T-D2)*
9. **Errors give the fact and a real next step.** No guessed causes, no blame and no codes. → ERR-1, ERR-3
   ✗ 결제 실패 → ✓ 결제하지 못했어요. 카드를 다시 꽂아 주세요. *(adapted from T-I9: Toss writes 꽂아주세요; spacing per PUN-2)*
10. **Don't name Sophomores where the page already says it.** It stays in tab titles, emails, and wherever it is the subject. → BRD-1
    ✗ Sophomores 언어 및 화면 표시 환경설정입니다. → ✓ 언어와 화면 표시 설정이에요. *(✗ [CAT]; ✓ [INF])*

The test behind all ten [T-A10][SK]: read the string aloud. Would a person say this to someone doing this task?

---

## 2. Precedence

1. **Owner rules.**
   - Includes: `sweep/rules.md` R1–R10 and [RF]; the `owner-rules.md` Content & copy entries; AGENTS.md's Korean policy; strings the owner accepted; and the owner's typed old → new lines [OR 12-01].
   - When two owner rules conflict, the later one wins.
   - Agent suggestions count only once the owner accepts them [OR 12-01].
   - An agent-authored default the owner has not objected to sits here until he rules on it, as with the staff register in D1.
2. **Rules the sources agree on ("consensus").** At least two independent sources state the rule (Toss, Kakao, Samsung, SEED, NIKL and so on), and no source in this set contradicts it. Third-party skill files ([WK], [CL]) don't count. Where a source dissents, the basis line names the dissent and the §4 default that settles it.
3. **Toss-only rules.** The owner names Toss as the reference [R10].
4. **Other single sources.** Tie order [INF]: SEED (Korean product UI, concrete), then NIKL (language norms), then Samsung, then Kakao, then the rest.

Known resolutions inside the owner tier:
- **Functional labels get Korean.** [OR 12-02] adds Korean "for everything that is not just a title or a name, including buttons and functional labels" and supersedes AGENTS.md's exclusion. R9's "functional labels" echoes that superseded exclusion, so R9's keep list covers only names, titles and its fixed term mapping. R2 (4 Dec) assumes this too. *Owner can confirm.*
- **The 4 Dec keep list refines 16 Nov.** R3 (4 Dec) keeps negatives the reader needs, including "addresses aren't saved to the account". That narrows [OR 11-16] "no reassurance" to reassurance the reader didn't need.
- **Toss's Hangul brand names lose to R9.** Toss writes brand names in Hangul [T-E8]; R9 keeps names as they are (Toss, KakaoPay).
- **Kakao's noun-form buttons lose to R2.** Kakao Work [K-P19] uses noun-form buttons; owner R2 requires verbs.

---

## 3. Rules by category

Format: **ID** · strength · scope · basis · then the rule, its check, an example and its sources.
- "All" in the scope means customer and staff copy, every surface.
- A check is a regex in `/…/` or a plain test. A hit means "review", not "auto-fix", unless the rule says delete.

### 3.1 Register and endings (REG)

**REG-1** · MUST · customer, all surfaces · owner-tolerated default + Toss + SEED (dissent: SAM-7, K-P1; settled by D11)
Customer copy is polite 해요체.
- Check: a customer key whose value matches `/니다|니까|십시오/` fails, unless REG-6 lists it.
- ✗ 결제가 완료되었습니다 → ✓ 결제했어요 *(src: T-B3)*
- Src: [R10 Register][T-B1][SEED-3]

**REG-2** · MUST · staff (`Staff.*` keys, Payload admin at /vault) · owner-tolerated default (see D1)
Staff and admin copy uses concise 합니다 for statements and 하세요 for instructions. Keep a string's register unless it is wrong for its audience. All other rules (VOI, NOUN, WRD) still apply to staff copy.
- Check: a staff string matching `/(어|아|여|해|돼|와|워|줘|에|예|죠|네|까)요(?=[.?!\s"]|$)/` fails. The pattern treats 세요 and 주세요 as neutral, so 「…불러오세요.」 passes.
- ✗ 작업을 기록했어요. 편집기 필드를 다시 불러오세요. → ✓ 작업을 기록했습니다. 편집기 필드를 다시 불러오세요. *([INF])*
- Src: [R10 Register][SEED-10][SAM-7]

**REG-3** · MUST · all · Toss + third-party
Use one register per string and per screen.
- Check: a string matches both `/니다/` and `/(어|아|여|해|돼|와|워|줘|에|예|죠|네|까)요(?=[.?!\s"]|$)/` (the 해요체 pattern from REG-2).
- ✗ 죄송합니다. 일시적으로 서비스를 사용할 수 없어요. → ✓ 지금은 서비스를 쓸 수 없어요. 잠시 후 다시 시도해 주세요. *(✗ src: SEED-2's own Do; ✓ [INF], see D10)*
- Src: [T-B1][WK1]

**REG-4** · MUST · all · Toss-only
Write 되어요 as 돼요 and 되었어요 as 됐어요.
- Check: `/되어요|되었어요/`.
- ✗ 코드가 만료되었어요 → ✓ 코드가 만료됐어요 *(owner-accepted line [SK])*
- Src: [T-B4]

**REG-5** · SHOULD · customer · Toss-only
- A confirming question ends in ~할까요?
- A request ends in ~해 주세요.
- ~할 수 있어요 is for "condition → possibility" or a real option. Don't use it as padding on a plain statement.
- Check: dialog titles matching `/시겠|습니까/`; statements matching `/할 수 있어요\.$/` with no condition clause before them.
- ✗ 해지하시겠어요? → ✓ 해지할까요? *(src: T-C11)*
- Src: [T-B5][T-B6][T-B7][K-P14][WK4]

**REG-6** · MUST · all · owner
Owner-accepted strings stay as they are, whatever the other rules say:
- 환영합니다 (Auth.welcome);
- Auth.staffGranted;
- 언어 (Common.language);
- the expiry line 「코드가 만료됐어요. 새 코드를 받아 다시 입력해 주세요.」 with its control 「새 코드 받기」.
- Check: the key is on this list → skip it.
- No pair: this is a permission list.
- Src: [RF Don't touch][SK]

**REG-7** · MUST · all · owner (2 Dec)
Korean keeps the English sentence's logic. "Do X to Y" is 「Y하려면 X해 주세요」, never 「X하면 Y돼요」.
- Check: the English has an imperative plus a purpose ("to …"), but the Korean uses `/하면 .*(돼요|있어요)/`.
- ✗ (Drag to reorder) 끌면 순서가 바뀌어요 → ✓ 순서를 바꾸려면 끌어서 옮겨 주세요 *([INF])*
- Src: [R6][OR 12-02]

**REG-8** · MUST · customer · owner + Toss
No 「~하시기 바랍니다」, 「바랍니다」 or 「~하십시오」.
- Check: `/바랍니다|십시오/`.
- ✗ 확인 바랍니다 → ✓ 확인해 주세요 *(src: T-B3; spacing ours)*
- Src: [R10][T-B3][WK10]

**REG-9** · MUST · teaser (`/pre-launch`) and the pre-register modal only · owner (30 Nov)
No service-promise endings ~게요 or ~드릴게요. Elsewhere 드려요 and ~할게요 are allowed (Toss uses 「1원을 보낼게요」).
- Check: teaser or pre-register keys matching `/게요/`.
- ✗ 예매가 열리면 알려 드릴게요. → ✓ 예매는 {date}에 시작해요. *(✓ [CAT] doneQuietDated)*
- Src: [OR 11-30][T-B3][T-B11]

### 3.2 Voice: active and passive (VOI)

**VOI-1** · MUST · all · owner (29 Nov) + Toss + Kakao (SEED allows the passive where it reads clearer; settled by D3)
When someone did the thing (the user, us or staff), write it with an actor and an active verb.
- Check: `/되었|됐|되어|돼요|된|되는|되지/` → review; it passes if VOI-3 applies.
- ✗ 알림이 설정됐어요 → ✓ 알림을 설정했어요 *(src: T-C1)*
- Src: [R7][OR 11-29][T-C1][T-C4][K-P16][SEED-9][WAT-2]

**VOI-2** · SHOULD · all · consensus
Write what the person did, not the data change. Drop 「~ 처리」 and 「~ 완료」 as verbs.
- Check: `/(처리|완료)(했|됐|되|돼|합니다|하세요)/`.
- ✗ 거래 후기 작성을 완료했어요 → ✓ 거래 후기를 보냈어요 *(src: SEED-11)*
- Src: [SEED-11][SEED-20][T-C4]

**VOI-3** · MAY · all · owner + consensus
The passive or intransitive stays for:
- (a) expiry or the end of a service, as in 만료됐어요;
- (b) a consequence for the user (연체, 해지, 적용);
- (c) privacy reassurance in a sensitive notice;
- (d) no actor at all, with an everyday intransitive verb (보여요, 열려요; see D3);
- (e) status labels, as in 취소됨.

Use 돼요, not 되어요.
- Check: a VOI-1 hit that falls under (a)–(e) passes.
- ✓ 코드가 만료됐어요. 새 코드를 받아 다시 입력해 주세요. *(owner)*
- Src: [SK][R2][T-C14][SEED-9][NIKL-14]

**VOI-4** · MUST · all · consensus
No double passive.
- Check: `/여지[다는고]|여진|혀지|혀진|되어지|되어진/`.
- ✗ 나에게만 보여지는 메시지 → ✓ 나에게만 보이는 메시지 *(adapted from SEED-9, whose Do is 「…에게만 보이는 메시지입니다」)*
- Src: [NIKL-13][K-P16][SEED-9]

**VOI-5** · SHOULD · all · consensus
- No -시키다 padding.
- Replace 가능하다 and 불가능하다 with a real verb.
- Check: `/시키|가능(해요|합니다|한|하)|불가/`. In status chips, 「불가」 is review only.
- ✗ 취소가 가능해요 → ✓ 취소할 수 있어요 *([INF] on the SEED-1 pair 「대화가 불가능합니다」 → 「대화할 수 없어요」)*
- Src: [NIKL-12][K-P14][SEED-1]

**VOI-6** · SHOULD · all · consensus
- Don't make an object or abstraction the actor (「결과가 말해 주고 있다」).
- Don't use the object-subject causative ~하게 하다.
- Put the person at the centre.
- ✗ 상큼한 시트러스 향이 기분을 편안하게 합니다 → ✓ 상큼한 시트러스 향으로 마음까지 편안해집니다 *(src: K-P17)*
- Src: [NIKL-6][K-P17]

### 3.3 Framing: positive and negative (FRM)

**FRM-1** · SHOULD · all · Toss + SEED + Kakao + One UI (Samsung KR allows an honest negative with a fix; settled by D12)
Lead with what the user can do and its condition.
- Check: `/(수 없어요|없습니다|않아요|않습니다|아니에요|아닙니다)\.?$/` → review against FRM-3.
- ✗ 보호자가 허락하기 전에는 가입할 수 없어요 → ✓ 보호자가 허락해야 가입할 수 있어요 *(src: T-C5)*
- Src: [T-C5][SEED-8][K-P11][ONE-7]

**FRM-2** · SHOULD · customer · Toss-only
State the threshold, not the refusal. When one benefit is unavailable, name what the user does get.
- ✗ 적립 대상이 아니에요 → ✓ 5,000원부터 적립할 수 있어요 *(src: T-C7)*
- Src: [T-C7][T-C8][T-F4]

**FRM-3** · MAY · all · owner + consensus
These negatives are allowed:
- The owner's keep list:
  - a code that didn't match;
  - a test payment that won't be charged;
  - restoring access isn't guaranteed;
  - guest tickets aren't shipped (it explains the address ask);
  - addresses aren't saved to the account.
- A site-wide state, such as sign-ups being closed [OR 11-29].
- A policy block with its reason.
- One blocked function.
- A stated consequence of a choice.
- Privacy facts at the point of collection.
- An honest 「할 수 없어요」 that comes with a fix.

- ✓ 입력한 코드가 맞지 않아요. 다시 시도해 주세요. *([CAT], already compliant)*
- Src: [R3][OR 11-29][T-C16][SAM-4]

**FRM-4** · MUST · all · consensus
No double negatives.
- Check: `/않[지은][^.]{0,8}않|없지 않|아니지 않/`.
- ✗ 업로드에 실패하지 않았어요 → ✓ 업로드했어요 *(adapted from SEED-21, whose Do is 「업로드를 완료했어요」; tightened per VOI-2)*
- Src: [SEED-21][K-S8]

**FRM-5** · MUST · customer · owner (29 Nov)
Keep a site-wide state separate from a statement about the visitor's own input.
- Test: is the visitor at fault, or is the site in a state?
- ✗ (sign-ups closed for everyone) 이 이메일로는 가입할 수 없어요 → ✓ 지금은 새로 가입할 수 없어요 *([INF])*
- Src: [OR 11-29]

**FRM-6** · SHOULD · customer · consensus
- No fear or loss framing.
- No adverbs that force agreement.
- Don't frame the decline path as giving something up.
- ✗ 이 혜택을 놓치면 손해보시는 거예요 → ✓ remove the line, or state the benefit neutrally *(✗ src: T-A11)*
- Src: [T-A11][T-C9][K-P4]

### 3.4 Disclaimers and 사족 (DIS)

**DIS-1** · MUST · all · owner (4 Dec, refining 16 Nov) + consensus
Delete any sentence or clause about what something doesn't do, doesn't guarantee or isn't, when the reader didn't ask. Say what it is and what to do.
- Check: `/(하지 않아요|되지 않아요|않습니다|보장하지|보장되지|아니에요|아닙니다|되지는 않아요|만으로)/`. Each hit must match FRM-3; if it doesn't, delete it.
- ✗ 미리 보기에서는 1~6장을 고를 수 있어요. 확정된 예매 한도는 아니에요. → ✓ 미리 보기에서는 1~6장을 고를 수 있어요. *(✗ [CAT])*
- Src: [R3][OR 11-16][ONE-1][K-S2]

**DIS-2** · MUST · all · owner (4 Dec)
Delete identity and age disclaimers outright; don't rephrase them.
- Check: `/신원|나이/` inside a negative clause → delete the clause.
- ✗ 로컬 인증 정책의 검사를 통과했어요. 계정이나 등록 권한을 부여하지 않으며 신원이나 나이를 확인하는 인증이 아니에요. → ✓ 로컬 인증 정책의 검사를 통과했어요. *(✗ [CAT]; deletion only)*
- Src: [RF]

**DIS-3** · MUST · all · owner
When you remove a disclaimer from the Korean, remove it from the English too, so the two still say the same thing.
- Check [INF]: the ko and en sentence counts differ after the edit.
- No Korean pair: this is a process rule.
- Src: [R3]

**DIS-4** · MUST · all · owner + consensus
- Use at most one short line, and only when the person must act.
- Show state through form, not text.
- No filler or stacked hedges.
- No repeated sentence.
- Don't restate names already on screen, except to identify the control the person must use (DIS-6).
- Drop words that change nothing, such as 혹시 and an empty 앞으로.
- Check: more than two sentences in one UI string → review. `/혹시|앞으로/` → review.
- ✗ 혹시 비밀번호를 잊으셨나요? → ✓ 비밀번호를 잊었나요? *([INF] on T-A7)*
- Src: [R8][OR 11-16][OR 12-02][T-A7][T-A8][T-A9][K-P15][K-S1][SEED-13]

**DIS-5** · SHOULD · all · consensus
Don't say the same thing twice in one phrase. Keep the more specific word.
- ✗ 천안에서 재배한 100% 국산 배 → ✓ 천안에서 재배한 배 *(✗ src: K-P15; ✓ [INF] applying its "keep the more specific one")*
- Src: [K-P15][T-A8]

**DIS-6** · MUST · all · owner (calibration feedback)
This is a guard on DIS-1 and DIS-4.
- Don't delete a necessary next-step instruction just because it names a button that is already visible. Repeating a control's name to identify it is fine; repeating its purpose is not.
- Don't append an instruction that only makes a paragraph look complete.
- Test: without the line, would the person know what to do next?
- ✗ 코드가 만료됐어요. (the instruction deleted because 「새 코드 받기」 is visible) → ✓ 코드가 만료됐어요. 새 코드를 받아 다시 입력해 주세요. *(owner-accepted line)*
- Src: [SK][OR 12-02]

### 3.5 Word choice and 번역투 (WRD)

Strength: MUST where an owner rule names the pattern; SHOULD otherwise. Scope: all, unless noted. NIKL keeps 에 대한 in some of its own corrected text, so none of these is a blind ban: replace the pattern when a plainer form says the same thing.

| ID | Str. | Pattern (check) | Replace with | ✗ → ✓ | Basis · Src |
|---|---|---|---|---|---|
| WRD-1 | MUST | `/[을를] 통해/` | ~(으)로, ~해서 | …코팅을 통해 … 김 서림을 근본적으로 방지합니다 → …코팅으로 김 서림을 차단해 시야를 확보합니다 *(src: K-P13, abridged; product copy, so 합쇼체)* | owner + consensus · [R7][K-P13][NIKL-8] |
| WRD-2 | MUST | `/에 대한|에 대해/` (don't overuse) | ~에게, ~을/를, or restructure | 종사자에 대한 교육 → 종사자에게 *(src: NIKL-9)* | owner + consensus · [R10][K-P13][NIKL-9] |
| WRD-3 | SHOULD | `/에 의해/` + passive | the actor as subject | 조선은 태조 이성계에 의해 건국되었다 → …이성계가 건국했다 *(src: NIKL-5)* | consensus · [K-P13][NIKL-5] |
| WRD-4 | SHOULD | `/에 있어(서)?/` | ~에서, ~의 | 품질에 있어서 세계 최고 → 품질 면에서 세계 최고 *(✗ src: NIKL-7; ✓ [INF] built from NIKL-7's replacement 「~ 면에서」)* | other · [NIKL-7] |
| WRD-5 | MUST | `/하기 위해(서)?(는)?/` | ~하려면 (or ~하려고) | 이용하기 위해서는 로그인해 주세요 → 이용하려면 로그인해 주세요 *([INF])* | owner · [R6][T-D7][WK9] |
| WRD-6 | SHOULD | `/중에 있/` | ~하고 있어요 | 공사를 진행 중에 있습니다 → …진행하고 있습니다 *(src: NIKL-11)* | other · [NIKL-11] |
| WRD-7 | SHOULD | `/실시/` | 하다 | 교육을 실시한다 → 교육을 한다 *(src: NIKL-10)* | other · [NIKL-10] |
| WRD-8 | SHOULD | `/[가-힣]+ 시(에|\b)/` (when) | ~할 때, ~하면 | 이메일수신시 → 전자 우편을 받으면 *(src: NIKL-16; on our site the word is 이메일, WRD-16)* | other · [NIKL-17] |
| WRD-9 | MUST | `/되었습니다|성공적으로/` (customer) | the 해요체 active past | 성공적으로 저장되었습니다 → 저장했어요 *(src: WK2, third-party; output form matches T-B3)* | owner + Toss · [R7][T-B3] |
| WRD-10 | SHOULD | `/(처리|완료)/` as a verb | the user's verb | 게시글 저장 처리가 완료되었습니다 → 게시글을 저장했어요 *(src: SEED-20)* | consensus · [SEED-11][SEED-20][T-C4] |
| WRD-11 | SHOULD | `/오류가 발생/`, `/에러/`, `/알 수 없는/`, codes | what happened in the user's words, plus the fix | 네트워크 오류 → 인터넷이 불안정해요 *(src: T-I9)* | consensus · [T-E3][T-I6][SEED-2][K-S8] |
| WRD-12 | SHOULD | `/조회/`, `/차감/`, `/제공돼/`, `/환불을 받/`, `/결제될 예정/` | 보기, 빠져요, 받을 수 있어요, 돌려받았어요, 나가는 날 | 주문 내역 조회 화면 → 주문 내역 보기 *(src: T-D3)* | Toss · [T-E1][T-D3] |
| WRD-13 | SHOULD | `/귀하|고객님|사용자님/` | drop the address, or {name}님 | 고객님의 주문이 접수되었습니다 → 주문을 받았어요 *([INF])* | Toss (scoped) + third-party · [T-C13][WK7][WK18] |
| WRD-14 | SHOULD | `/향후|금번|동건|익일|잔고|상기|조속히/` | 앞으로, 이번, 이 건, 다음 날, 잔액, (cut), 빨리 | 익일 발송 → 다음 날 보내요 *([INF] on NIKL-22)* | other · [NIKL-18][NIKL-22] |
| WRD-15 | SHOULD | `/해당 없음/` (as an option) | name what is absent | 해당 없음 → 선호하는 기내식 없음 *(src: SEED-30)* | other · [SEED-30] |

**WRD-16** · MUST · all · owner + consensus
One term per thing.
- The owner's mapping: ticket 입장권, event 행사, check-in 입장 확인, checked in 입장 완료, privacy policy 개인정보 처리방침.
- Site facts: 이름, 이메일, 휴대폰 번호.
- Check: customer copy matching `/티켓|이벤트|휴대전화|핸드폰|전화번호|사용자명/` outside a name → review.
- ✗ 인증한 전화번호 → ✓ 휴대폰 번호 *(owner R4, Toss term T-E4)*
- Src: [R9][RF][T-E4][YOG-1][WAT-5][K-S8]

**WRD-17** · SHOULD · customer · consensus
No slang, abbreviations, trend words, hype modifiers (놀라운, 스마트한, 혁신적인) or forced-agreement adverbs (역시).
- Check: `/놀라운|스마트한|혁신|역시|끌올/`.
- ✗ 끌올 → ✓ 끌어올리기 *(src: SEED-6)*
- Src: [T-A12][T-E5][SEED-6][K-P3][K-P4][SAM-2][SAM-6]

**WRD-18** · MUST · customer, forms · owner (2 Dec)
- Help text names the real control or gesture.
- Check what the English noun refers to.
- Don't carry English verbs over word for word.
- Test: open the component and confirm that the control named exists.
- ✗ (Use the handle to reorder) 핸들을 사용해 재정렬하세요 → ✓ 순서를 바꾸려면 끌어서 옮겨 주세요 *([INF])*
- Src: [OR 12-02][R4]

**WRD-19** · SHOULD · all · consensus
Follow the 표준국어대사전 for spelling and the standard loanword spelling.
- ✗ 린넨 → ✓ 리넨 *(src: K-P9)*; ✗ 포탈 → ✓ 포털 *(src: NIKL-23)*
- Src: [K-P9][NIKL-23]

### 3.6 Noun stacks and 및 (NOUN)

**NOUN-1** · MUST · all, including staff · owner + NIKL
- No lists joined with 및.
- Use 와/과 (A와 B), -거나 (or), 그리고, a comma list ending in 와/과, or split the sentence.
- Toss and Kakao say nothing about 및; the basis is the owner and NIKL.
- Check: `/및/`. Every hit fails, except inside a fixed legal or official title quoted verbatim [INF].
- ✗ 응시 자격 및 우대 조건 → ✓ 응시 자격과 우대 조건 *(✓ src: NIKL-15; ✗ [INF] reconstruction)*
- ✗ 게스트 및 공동 이동 명단 → ✓ 게스트와 공동 이동 명단 *(✗ [CAT] staff; ✓ [INF])*
- Src: [R10][NIKL-15]

**NOUN-2** · SHOULD · sentences, buttons, helper text · consensus
Three or more nouns in a row stop the reader. Unpack them with 조사 and a verb.
- Check [INF, noisy]: three or more consecutive space-separated Hangul words with no 조사 ending.
- ✗ 수강료 납부 기간 → ✓ 수강료 내는 날 *(src: T-D3)*
- Src: [T-D1][T-D3][NIKL-16][K-P10]

**NOUN-3** · SHOULD · all · Toss-only
- Turn 「Sino-Korean noun + 으로/로」 into a cause or condition clause.
- If the noun can't be unpacked, 「{명사}가 {명사}해서」 is already better.
- Check: `/[가-힣]{2} [가-힣]{2}(으로|로) /` before a verb → review.
- ✗ 잔액 부족으로 구매하지 못했어요 → ✓ 잔액이 부족해서 구매하지 못했어요 *(src: T-D2)*
- Src: [T-D2][T-D4]

**NOUN-4** · SHOULD · all · consensus
Don't drop 조사 or 어미. Fix 조사 that fail the read-aloud test.
- ✗ 상품이 도착이 됐어요 → ✓ 상품이 도착했어요 *(src: T-D5)*
- Src: [T-D5][NIKL-3]

**NOUN-5** · SHOULD · all · other
Join equal items with equal structure.
- ✗ 평화 수호와 인권을 보장하는 것 → ✓ 평화 수호와 인권 보장 *(src: NIKL-4)*
- Src: [NIKL-4]

**NOUN-6** · SHOULD · all · owner
Don't overuse ~의.
- Check: `/의 [가-힣]+의 /`.
- ✗ 회원의 입장권의 등록 상태 → ✓ 입장권 등록 상태 *([INF])*
- Src: [R10]

**NOUN-7** · MAY · labels, headings, tabs, statuses, select options, banners · owner + SEED
- These surfaces may be nouns or short noun phrases.
- A middle dot · may join short parallel nouns in a label or heading. It is not a substitute for 와/과 inside a sentence [INF, 문장 부호 규정].
- ✓ 취소·반품·환불 (heading) *([CAT])*
- Src: [R2][SEED-26][SEED-29][SEED-32]

### 3.7 Jargon and invented terms (JAR)

**JAR-1** · MUST · all · owner + consensus
- No invented compound terms.
- Describe what the screen actually shows, in the words a person would use.
- Read the component source when the meaning is unclear.
- Fix the English when it has the same problem.
- Check: does the noun phrase name a thing the user can see? Otherwise rewrite it.
- ✗ 참가자 식별 정보 → ✓ 이름, 이메일 (the fields that are actually shown) *([INF] from [RF])*
- Src: [R4][K-P12][SEED-1][SEED-7][SAM-1][T-A3][T-A17]

**JAR-2** · MUST · all · owner
No qualifier that implies a contrast that doesn't exist.
- Check: `/(인증한|인증된|확인된|등록된|유효한|공식)/` before a noun. Ask: does the unqualified kind exist on this screen?
- ✗ 인증한 전화번호 → ✓ 휴대폰 번호 *(owner R4)*
- Src: [R4]

**JAR-3** · MUST · all · owner
No decorative words, and no padding items in lists.
- ✗ 테마 및 분위기 → ✓ 테마 *([INF] after owner R4)*
- ✗ 행사 일정, 공지사항 및 내비게이션에 사용할 언어를 선택하세요. → ✓ 화면에 표시할 언어를 선택해 주세요. *([INF])*
- Src: [R4]

**JAR-4** · MUST · all · owner
Describe only fields and features that exist. For example, there is no 사용자명.
- Test: grep the component for the field.
- ✗ 사용자명과 이메일 → ✓ 이름과 이메일 *([INF])*
- Src: [RF][R4]

**JAR-5** · SHOULD · customer · consensus
Keep terms a user would have to look up out of customer copy. Everyday words (Wi-Fi, 로그인) are fine. Staff copy may keep the system terms staff actually use [INF].
- ✗ 움직임에 반응하는 WebGL 배경 → ✓ 움직임에 반응하는 배경 *(✗ [CAT]; ✓ [INF])*
- Src: [SAM-5][T-A3][T-A17][SEED-1]

### 3.8 Honorifics: 시, 께, 계시다 (HON)

**HON-1** · SHOULD · customer · consensus
- Drop -시- from the user's own actions.
- Keep the -시- in 「주세요」 requests.
- Check: `/시겠|실 수|셨|시나요|신가요|시는|십시오/`.
- ✗ 등록하실 수 있어요 → ✓ 등록할 수 있어요 *(src: SEED-3)*
- Src: [T-C10][T-C11][SEED-3]

**HON-2** · SHOULD · customer · Toss + SEED
- 계시다 → 있다.
- 여쭙다 → 확인하다.
- 께 → 에게.
- 께서 → 이/가.
- Check: `/계시|계신|여쭤|여쭙|님께|께서/`. Never use a bare `께`, because it matches 함께.
- ✗ 자동차를 가지고 계시나요? → ✓ 자동차가 있나요? *(src: T-C11)*
- Src: [T-C11][T-D6][SEED-3][CL22]

**HON-3** · SHOULD · customer, forms · Toss-only
When dropping 시 makes a question sound odd, make the information the subject.
- ✗ 어떤 목적으로 대출받으시나요? → ✓ 대출 목적이 무엇인가요? *(src: T-C12)*
- Src: [T-C12]

**HON-4** · MAY · customer · Toss + SEED
Keep 시 when:
- estimating the user's situation;
- using their own context;
- goodwill is needed, as in surveys and feedback.

The humble 드려요 is allowed, except where REG-9 applies.
- ✓ 음식은 어떠셨어요? *(observed: WOO-4)*
- Src: [T-C15][T-B11][SEED-3]

### 3.9 Buttons and CTAs (BTN)

**BTN-1** · MUST · buttons, action links, action menu items, dialog buttons · owner (4 Dec); naming the action: Toss + SEED (Kakao Work uses noun buttons, K-P19; overruled by R2)
A control that does something takes a verb form, normally a verb stem + 기: 하기, 보기, 받기, 닫기, 가기.
- Check: the label matches `/기$/`, is on the BTN-5 allowlist, or is a DEC-2 sentence-form decline label.
- ✗ 취소 / 저장 / 뒤로 → ✓ 취소하기 / 저장하기 / 뒤로가기 *(owner)*
- Src: [R2][T-H2][SEED-19][K-S8]

**BTN-2** · MUST · headings, step names, statuses, tabs, page and nav names, field labels, select options · owner
These stay nouns or names. A status is 「취소됨」, never 「취소하기」.
- Check: a key whose role is heading, title, status, tab, step or label and whose value ends in `/하기$/` → flag.
- ✗ (order status) 취소하기 → ✓ 취소됨 *(owner R2)*
- Src: [R2][SEED-26][SEED-32]

**BTN-3** · MUST · titles and headings · owner
An English title that is a verb phrase becomes a verb in Korean too.
- ✗ Sophomores 가입 → ✓ Sophomores 가입하기 *(owner)*
- Src: [R2]

**BTN-4** · SHOULD · buttons · Toss + SEED (Toss also allows a bare 확인/다음 to move on, T-H4; settled by D2)
- Name the specific action, so the label predicts the next screen.
- Don't repeat the value already shown.
- A bare 확인 is never used (D2).
- ✗ 확인 → ✓ 주문하기 *(src: T-H2)*
- ✗ 다음 → ✓ 시작하기 *(src: SEED-19)*
- Src: [T-H1][T-H2][T-A6][SEED-19][SEED-7][K-S7]

**BTN-5** · MUST · buttons · owner
Allowlist, kept as they are:
- 카카오 로그인 (an owner term);
- 로그인 and 로그인하기 (held);
- 회원가입 (held);
- Common.loading, Common.status, InlineRetry.retry and InlineRetry.retrying (held);
- a plain step-forward 다음 (D2).
- Check: the key or value is on the list → skip it.
- No pair: this is a permission list.
- Src: [R2][RF Don't touch]

**BTN-6** · SHOULD · button groups on one screen · Toss-only
One grammatical form per group. Don't mix -하기 with bare nouns.
- ✗ 적립하기 / 쿠폰 받기 / 주문 조회 → ✓ 적립하기 / 쿠폰 받기 / 주문 내역 보기 *(✗ src: T-H3; ✓ [INF] using T-D3's 「주문 내역 보기」)*
- Src: [T-H3]

**BTN-7** · SHOULD · sentences and help text that quote a control · agent application of owner R2 (batch-1 commit) + owner 2 Dec (help text names the real control)
A sentence that quotes a control uses the control's current label.
- Check: a quoted control name in a sentence ≠ the control's value.
- ✗ (button reads 저장하기) 저장을 눌러 주세요 → ✓ 저장하기를 눌러 주세요 *([INF])*
- Src: [R2]; commit b3e7d28d6 ("Sentences quoting a changed label follow it"); [OR 12-02]

**BTN-8** · MUST · payment controls · owner
Ending a payment attempt is 종료, never 취소 or 환불.
- Check: a payment-attempt control containing `/취소|환불/` → flag.
- ✗ 결제 취소하기 (it only ends the attempt) → ✓ 결제 종료하기 *(owner fact; label form [INF])*
- Src: [RF]

**BTN-9** · MUST · buttons · consensus
No emoji and no period on buttons.
- Check: `/[.。]$/` or an emoji code point on a button key.
- ✗ 저장하기. → ✓ 저장하기 *([INF])*
- Src: [SEED-16][K-P20][T-G3]

### 3.10 Decline and close buttons (DEC)

**DEC-1** · MUST · dialogs, sheets, flows · owner + Toss + AGENTS.md (see D4)
- A control that only dismisses a surface is 닫기.
- A control that abandons or cancels the task is 취소하기 (or 「주문 취소하기」 and the like), and only when it really cancels.
- If the English says Cancel for a control that only dismisses, fix both languages together (R6). Never let the Korean drift alone.
- Test: does pressing it lose work or end the task? If not, it's 닫기.
- ✗ (dismiss-only dialog) 취소 → ✓ 닫기 *(src: T-H5)*
- ✓ (really cancels) 취소하기 *(owner)*
- Src: [R2][R6][T-H5][AG shared interaction rules]

**DEC-2** · SHOULD · decline buttons · Toss-only
A decline that costs nothing reads as a plain choice, not a loss. Sentence-form labels are allowed here.
- ✗ 혜택 포기하기 → ✓ 다음에 할게요 *(src: T-E6)*
- Src: [T-E6][T-H7]

**DEC-3** · MUST · dialogs, sheets · consensus
There is always a way out.
- Check: the dialog has no dismissive control.
- ✗ [동의하기] alone → ✓ [닫기] [동의하기] *(✓ src: T-H6; ✗ [INF])*
- Src: [T-H8][SEED-24]

**DEC-4** · SHOULD · dialogs · other
Don't show a header 닫기 and a footer 취소하기 on the same dialog. This is a copy-pass flag only: don't restructure a component during a copy pass.
- ✓ (info dialog) header 닫기 only *(src: SEED-25)*
- Src: [SEED-25]

### 3.11 Errors (ERR)

**ERR-1** · MUST · errors · owner + consensus
- Give the fact plus a real next step where one exists.
- Never pad with guessed causes.
- Check: no imperative or action after the fact → review. `/아마|일 수 있어요/` → review.
- ✗ 결제 실패 → ✓ 결제하지 못했어요. 카드를 다시 꽂아 주세요. *(adapted from T-I9; spacing per PUN-2)*
- Src: [OR 11-12][T-I1][SEED-2][SEED-31][SEED-33][SAM-4][ONE-7]

**ERR-2** · MUST · errors, lookups · owner (29 Nov)
Actor-led: 「…을 찾지 못했어요」, not 「…이 없어요」, for a lookup that failed.
- Check: `/(가|이) 없어요/` after a lookup or search → review.
- ✗ 이 이메일로 가입된 계정이 없어요. → ✓ 이 이메일로 가입한 계정을 찾지 못했어요. *([INF] from the owner's line "We couldn't find an account with this email.")*
- Src: [R7][OR 11-29]

**ERR-3** · MUST · errors · consensus
Don't blame or single out the user.
- Check: `/잘못 입력|입력하신|틀렸/`.
- ✗ 잘못 입력하셨어요 → ✓ 번호를 다시 입력해 주세요 *(adapted from T-I9; spacing per PUN-2)*
- Src: [T-I9][ONE-8][WAT-2][WK6]

**ERR-4** · SHOULD · errors · Toss + owner direction
- Use 해요체 even when the fault is ours.
- No apology or interjection opener, such as 죄송합니다 or 앗 (D10).
- Check: `/^(죄송|앗|아이고)/`.
- ✗ 죄송합니다. 요청을 처리하지 못했어요. → ✓ 요청을 처리하지 못했어요. 다시 시도해 주세요. *([INF])*
- Src: [T-B2][WAT-3][R8]

**ERR-5** · SHOULD · errors · owner + Toss
- An error is inline text with a plain retry action in the same space.
- Anything that needs explaining goes in a dialog or inline, never in a toast.
- An action that can't run is shown disabled, with a short visible reason up front.
- ✗ (fails after the click) 메일을 보내지 못했어요 → ✓ (disabled button, reason shown up front) 지금은 메일을 보낼 수 없어요 *([INF])*
- Src: [OR Design 11-22][OR Design 11-29][T-I3]

**ERR-6** · SHOULD · errors · Toss-only
Make the fix cheap: give a one-tap action instead of only telling the user to get in touch.
- ✗ 「문의해 주세요」 with no action → ✓ the same line plus a 「문의하기」 button *(rule: T-I7; wording [INF])*
- Src: [T-I7]

**ERR-7** · SHOULD · errors · Toss-only
- Say whether the user can fix it.
- When exact detail would help an attacker, stay general.
- ✗ 비밀번호를 틀렸어요 → ✓ 김토스님의 정보가 아니에요 (when the exact detail would help an attacker) *(src: T-I4)*
- Src: [T-I4]

**ERR-8** · SHOULD · errors · Toss-only
Use one template per situation, so the same failure reads the same everywhere.
- ✗ 요청 실패. 재시도하세요 (one screen) beside 「…하지 못했어요. 다시 시도해 주세요.」 (another) → ✓ 「요청을 처리하지 못했어요. 다시 시도해 주세요.」 everywhere *(✓ [CAT] pattern; ✗ [INF])*
- Src: [T-I10]

### 3.12 Empty states (EMP)

**EMP-1** · SHOULD · empty states · other
Say what is empty and, if there is something to do, what to do next.
- A lookup or search that found nothing follows ERR-2.
- An empty collection may say 「아직 …이 없어요」 [INF].
- ✗ (blank area, no text) → ✓ 아직 주문한 입장권이 없어요. + 「입장권 보기」 *([INF])*
- Src: [SEED-31][WAT-6][OR 11-29]

**EMP-2** · MUST · empty states, pages · owner
- No filler to fill the space.
- Never an apology or "could not be shown" page. A view with nothing to show goes to not-found, and a book goes back to the book list.
- Check: `/표시할 수 없|보여 드릴 수 없/` in page copy.
- ✗ 이 페이지를 표시할 수 없어요 → ✓ (redirect; no copy) *(owner)*
- Src: [OR Design 12-01/12-02][T-A8]

**EMP-3** · MAY · not-yet states · Toss
A not-yet state is a dry fact with its timing.
- ✓ 예매는 {date}에 시작해요. *([CAT])*
- Src: [T-J1][OR 11-30]

### 3.13 Dialogs (DLG)

**DLG-1** · SHOULD · dialogs · consensus
The title is the decision, as a ~할까요? question.
- Check: `/시겠|습니까/` in a dialog title.
- ✗ 로그아웃하시겠습니까? → ✓ 로그아웃할까요? *(✗ [CAT]; ✓ [INF] on T-C11)*
- Src: [T-K1][T-B5][ONE-6][SAM-10]

**DLG-2** · SHOULD · dialogs · other
Ask once. No 「정말 …?」 layer.
- Check: `/정말/` in a dialog title.
- ✗ 정말 이 파일을 삭제하시겠습니까? → ✓ 이 파일을 삭제할까요? *([INF] Korean rendering of SAM-10)*
- Src: [SAM-10]

**DLG-3** · SHOULD · dialogs · owner + Toss
The primary button names the action from the title.
- ✗ [취소] [확인] → ✓ [닫기] [삭제하기] *([INF] on T-H6)*
- Src: [R2][T-H6]

**DLG-4** · SHOULD · dialogs · consensus
- Interrupt only for deletion, consent, data input, or information the user really needs.
- Otherwise use inline text or a toast.
- Test: would the flow break without the dialog?
- ✗ 복사했어요 in a dialog with a 「확인하기」 button → ✓ 복사했어요 as a toast *([INF])*
- Src: [ONE-2][T-I3]

**DLG-5** · SHOULD · dialogs · Toss
The body carries one message. State a destructive consequence plainly; it is an allowed negative (FRM-3).
- ✗ 이 작업은 되돌릴 수 없으니 신중하게 결정하시기 바랍니다. → ✓ 삭제하면 되돌릴 수 없어요. *([INF])*
- Src: [T-C16][T-K3][K-S7]

### 3.14 Toasts (TST)

**TST-1** · SHOULD · toasts · consensus
The result comes first, short and on one line, from the user's side, in the active past.
- ✗ 게시글 저장 처리가 완료되었습니다 → ✓ 게시글을 저장했어요 *(src: SEED-20)*
- Src: [SEED-20][T-L1][T-L2]

**TST-2** · SHOULD · toasts and completion messages, not status chips · Toss
A completion is a sentence, not a noun notice. Status chips keep their owner terms (입장 완료).
- Check: a toast or notice key ending in `/완료$/`.
- ✗ 복사 완료 → ✓ 복사했어요 *(✗ [CAT]; ✓ [CAT] sibling key; pattern T-B8)*
- Src: [T-B8]

**TST-3** · MAY · toasts · other
At most one action, one or two words, and specific.
- ✓ 되돌리기 (not 취소) *(src: SEED-23)*
- Src: [SEED-23]

### 3.15 Form labels, helper text and placeholders (FORM)

**FORM-1** · SHOULD · forms · owner + SEED
A field label is a noun on one line, with no period.
- Check: a label key ending in `/[.]$|세요$|요$/`.
- ✗ 휴대폰 번호를 입력하세요. (as a label) → ✓ 휴대폰 번호 *([INF] on SEED-26)*
- Src: [R2][SEED-26]

**FORM-2** · SHOULD · forms · Toss-only
Ask for the information, not for deference. Use a subject-led prompt.
- ✗ 매달 보험료 얼마씩 내고 계시나요? → ✓ 매달 보험료는 얼마인가요? *(src: T-C12)*
- Src: [T-M1][T-C12]

**FORM-3** · SHOULD · forms · consensus
- Selection prompts use 「…을 선택해 주세요」.
- Validation text is a short 해요체 instruction.
- ✗ 휴대폰 번호 형식 오류 → ✓ 휴대폰 번호 10~11자리를 입력해 주세요. *(✓ adapted from SEED-27 「휴대폰 번호 10-11자리로 입력해 주세요」: range sign per D6, 로 → 를; ✗ [INF])*
- Src: [T-M2][T-M3][SEED-27]

**FORM-4** · MUST · forms · owner + SEED
- A placeholder stays terse.
- It shows the kind of value or an example, and never repeats the label.
- Check: the placeholder contains the label text.
- ✗ (label 이메일) 이메일을 입력해 주세요 → ✓ name@example.com *([INF])*
- Src: [OR 11-16][SEED-29]

**FORM-5** · SHOULD · forms · other
When helper text and an error both exist, show only the error. Don't write helper text that the error repeats.
- No Korean pair: this is a display rule (SEED-27).
- Src: [SEED-27]

**FORM-6** · SHOULD · forms · other
Required marks are consistent within one form.
- If two thirds or more of the fields are required, mark only the optional ones, with 「선택」.
- Otherwise mark the required ones with 「*」.
- ✗ 「이름 *」 and 「메모 (선택)」 in the same form → ✓ one marking style per form *([INF] on SEED-28)*
- Src: [SEED-28]

**FORM-7** · SHOULD · forms · other
Select options are short, consistent nouns. A "none" option names what is absent (WRD-15).
- ✗ 해당 없음 → ✓ 선호하는 기내식 없음 *(src: SEED-30)*
- Src: [SEED-29][SEED-30]

### 3.16 Numbers, dates, units and currency (NUM)

**NUM-1** · MUST · customer prices · consensus
- Write 10,000원.
- No ₩, and no space between the digits and 원.
- Staff currency-code help, such as 「KRW (₩)」, is exempt.
- Check: `/₩|\d\s+원/` in customer keys.
- ✗ ₩10,000 → ✓ 10,000원 *(src: T-F1)*
- Src: [T-F1][SEED-35]

**NUM-2** · MUST · all · consensus
Use Arabic numerals for counts.
- Check: `/(한|두|세|네) (개|장|명|잔)/`.
- ✗ 입장권 두 장 → ✓ 입장권 2장 *([INF] on SEED-5)*
- Src: [SEED-5][K-S8]

**NUM-3** · SHOULD · all · consensus [INF synthesis]
- Digits attach to their counter: 2장, 1개, 13%, 5,000원.
- A number word such as 천 or 만 takes a space before its counter: 3천 명, 100만 원.
- Hour and minute are spaced: 6시 30분.
- Check: `/\d+시\d+분|[천만억][명원개장]/`.
- ✗ 6시30분 → ✓ 6시 30분 *(src: NIKL-20)*
- Src: [NIKL-20][T-F3][SEED-35][T-F7]

**NUM-4** · MUST · all · consensus
Dates never use slashes. See D5 for the full format.
- Long dates come from the code's `Intl.DateTimeFormat`, which emits 「2026년 12월 4일」 and 「2026년 12월 4일 (금)」.
- A hand-written date matches that output: 「12월 4일 (금)」.
- A numeric date keeps the trailing dot: 「2026. 12. 4.」.
- Check: `/\d{1,2}\/\d{1,2}/` in ko.
- ✗ 12/4 (금) → ✓ 12월 4일 (금) *(adapted from T-F2's 「9/1 (월)」 → 「9월 1일(월)」; spacing per D5 and SEED-34)*
- Src: [T-F2][SEED-34][NIKL-20]

**NUM-5** · SHOULD · all · other
Times follow the formatter the code sets. Measured with Node `Intl.DateTimeFormat("ko-KR")` on 4 Dec:
- `hour12: false` emits 「21:41」;
- `timeStyle: "short"` emits 「오후 9:41」;
- `hour: "2-digit"` emits 「오후 09:41」.

A hand-written time uses 「오후 9:41」 [INF].
- ✗ PM 9:41 → ✓ 오후 9:41 *(✓ src: SEED-34; ✗ [INF])*
- Src: [SEED-34]

**NUM-6** · SHOULD · all · default D6
- Ranges use ~ with no spaces: 1~6장, 10~11자리.
- Phone numbers keep hyphens: 010-XXXX-XXXX.
- Check: `/\d\s*[-–]\s*\d/` that is not a phone number or an ISO date.
- ✗ 1-6장 → ✓ 1~6장 *([CAT] form)*
- Src: [NIKL-20][SEED-35][CAT]

**NUM-7** · SHOULD · customer · other
Relative time reads 방금 전, 1분 전, 2시간 전.
- ✗ 0분 전 → ✓ 방금 전 *(✓ src: SEED-34; ✗ [INF])*
- Src: [SEED-34]

### 3.17 Punctuation and spacing (PUN)

**PUN-1** · SHOULD · all · SEED + Toss (observed only); the two split on one-sentence toasts, settled by D8
- A full sentence ends in a period: body, helper, error, and a toast of two or more sentences.
- No period on titles, headings, buttons, labels, placeholders, tab titles, status chips, or a one-sentence toast.
- Check: a non-sentence key ending in `/\.$/`.
- ✗ (heading) 결제 수단. → ✓ 결제 수단 *([INF])*
- Src: [SEED-16][SEED-22][T-B10]

**PUN-2** · MUST · all · default D9
Write the auxiliary verb spaced: 해 주세요, 알려 주세요, 골라 주세요.
- Check: `/[가-힣]주세요/` → insert the space.
- ✗ 다시 입력해주세요 → ✓ 다시 입력해 주세요 *([CAT] convention: on 4 Dec, 172 lines of ko.json contain 「해 주세요」 and none contain 「해주세요」; the owner's quotes are spaced)*
- Src: [R6][SK][CAT]

**PUN-3** · SHOULD · all · consensus
No exclamation marks, except for an urgent warning.
- Check: `/!/`.
- ✗ 저장했어요! → ✓ 저장했어요 *([INF])*
- Src: [K-P2][K-S4][SEED-14]

**PUN-4** · MUST · all · consensus
No emoji in UI copy.
- Check: an emoji code-point range.
- ✗ 저장했어요 🎉 → ✓ 저장했어요 *([INF])*
- Src: [T-G3][K-P20]

**PUN-5** · SHOULD · all · Toss-only
- Don't use arrows as connectors in a sentence.
- A settings path (설정 → 앱 → 메시지) may keep its separator [INF; Kakao uses > for paths in docs, K-P23].
- ✗ 주문 → 결제 → ✓ 주문하고 결제해요 *(src: T-G2)*
- Src: [T-G2][K-P23]

**PUN-6** · SHOULD · status values · default D7
Write status values with standard spacing: 확인 중, 예약 중, 준비 중. Established compounds stay closed: 계좌번호, 휴대폰.
- Check: `/[가-힣]중(…|$|")/` → insert the space.
- ✗ 예약중 → ✓ 예약 중 *(✗ form: SEED-15; ✓ standard spacing, as in the TDS example 「라이브 쇼핑 준비 중」 quoted in T-J1)*
- Src: [T-J1][NIKL-20][K-S5]

**PUN-7** · SHOULD · in-progress states · catalogue convention [INF]
In-progress text ends with the single character …, never three dots.
- Check: `/\.\.\./`.
- ✗ 확인 중... → ✓ 확인 중… *([CAT])*
- Src: [CAT]

**PUN-8** · SHOULD · all · other
- A parenthesis attaches to the word before it.
- Single quotes ('…') mark emphasis.
- ✗ 매일 운동을 한다 (매일 30분) → ✓ 매일 운동을 한다(매일 30분) *(src: SEED-37)*
- Src: [SEED-37]

### 3.18 English and Korean words (ENG)

**ENG-1** · MUST · page, section, tab, menu and step names · owner (4 Dec)
- Only Account, Settings, Account settings and Home stay in English when they are names.
- Inside a sentence, use the Korean word.
- Check: a name key in the allowed set should be English; a sentence containing `/Account|Settings/` → use 계정 or 설정.
- ✗ (in a sentence) Account를 찾지 못했어요 → ✓ 계정을 찾지 못했어요 *(owner)*
- Src: [R1][RF]

**ENG-2** · MUST · labels · owner
- 언어 stays Korean.
- 「Language / 언어」 stays bilingual, so a reader who can't read the current language can still find the switch.
- ✗ Language (alone) → ✓ Language / 언어 *(owner)*
- Src: [R1][RF]

**ENG-3** · MUST · labels and names · owner
Don't anglicise ordinary Korean labels: 일반, 보안, 알림 and 메뉴 stay Korean.
- ✗ Security → ✓ 보안 *(owner fact)*
- Src: [RF]

**ENG-4** · MUST · all · owner
Names stay as they are:
- Sophomores, Signet, The Hideaway, LOSTINSEOUL, Unlock;
- Toss, Polygon, Base, KakaoPay, NaverPay;
- the teaser chapter titles.
- ✗ 토스페이먼츠로 결제하기 → ✓ Toss로 결제하기 *([INF])*
- Src: [R9]

**ENG-5** · MUST · buttons and functional labels · owner (2 Dec)
Buttons and functional labels get Korean, not English or an empty value. This follows the later rule over the AGENTS.md exclusion.
- Check: a button key whose ko value is "" → fill it.
- ✗ "" (shows Save) → ✓ 저장하기 *(owner)*
- Src: [OR 12-02][R2]

**ENG-6** · SHOULD · all · consensus
Everyday loanwords are written in Hangul (로그인, 이메일). A tech term a user would look up stays out of customer copy (JAR-5).
- ✗ 이메일 어드레스 → ✓ 이메일 주소 *([INF])*
- Src: [SAM-5][NIKL-23][K-P9]

### 3.19 Brand names (BRD)

**BRD-1** · MUST · all · owner (4 Dec)
Drop "Sophomores" where it only tags which site this is.
- Check: `/Sophomores/` in a non-title, non-email string where Sophomores is not the subject → delete it.
- ✗ Sophomores 언어 및 화면 표시 환경설정입니다. → ✓ 언어와 화면 표시 설정이에요. *([INF])*
- Src: [R5]

**BRD-2** · MUST · tab titles, emails, titles · owner
Keep Sophomores:
- in tab titles (「… — Sophomores」);
- in email subjects and bodies;
- where it is the subject of the sentence;
- in titles such as 「Sophomores 가입하기」.
- ✗ (tab title) Account settings → ✓ Account settings — Sophomores *(owner R5; ✗ [INF])*
- Src: [R5]

**BRD-3** · SHOULD · all · [INF] grammar
After a Latin name, choose the 조사 by how the name is pronounced:
- Sophomores (소포모어스) takes 는, 를, 가, 와 and 로.
- Toss (토스) takes 로.
- Polygon (폴리곤) takes 으로, 은 and 을.
- ✗ Polygon로 → ✓ Polygon으로 *([INF])*
- Src: none; standard grammar [INF]

**BRD-4** · MUST · visual brand marks · owner (AGENTS.md)
A copy string never stands in for the wordmark. Visual marks use `BrandMark`. A copy pass changes text only.
- No Korean pair: this is a scope rule.
- Src: [AG Brand wordmark integrity]

### 3.20 Context-specific copy (CTX)

**CTX-1** · MUST · staff · owner + default D1
Staff and admin copy uses 합니다/하세요 (REG-2). Everything else still applies to it:
- VOI (actor-led);
- NOUN-1 (no 및);
- WRD and JAR (staff may keep the system terms they use).
- ✗ 증빙 및 수동 검토 내용만 수정할 수 있습니다. → ✓ 증빙과 수동 검토 내용만 수정할 수 있습니다. *(✗ [CAT]; ✓ [INF])*
- Src: [R10][R7]

**CTX-2** · SHOULD · emails · owner + [INF]
- Emails use 해요체.
- Sophomores stays in the subject and body (BRD-2).
- The subject is a short noun phrase or a 해요체 sentence, with no period [INF from Toss push titles, T-B9, which are scoped to push].
- ✗ 귀하의 로그인 코드가 발급되었습니다 → ✓ Sophomores 로그인 코드 *([INF])*
- Src: [R5][T-B9]

**CTX-3** · MUST · browser tab titles · owner
The format is 「{page name} — Sophomores」.
- The page name follows ENG-1 (Account, Settings, Account settings, Home in English; others in Korean).
- No period.
- Check: the value ends in 「— Sophomores」.
- ✗ 설정 — Sophomores → ✓ Settings — Sophomores *(✓ [CAT]; R1 keeps Settings in English as a name)*
- Src: [R5][R1][CAT]

**CTX-4** · MUST · legal and privacy labels · owner
Legal labels keep their legal meaning. 「개인정보 수집·이용 동의」 is not 「개인정보 처리방침 동의」. The fixed term is 개인정보 처리방침.
- ✗ (collection-consent checkbox) 개인정보 처리방침 동의 → ✓ 개인정보 수집·이용 동의 *(owner fact)*
- Src: [RF][R9]

**CTX-5** · MAY · privacy notices at collection · owner + Toss
A privacy notice may state:
- what is collected;
- why;
- for how long;
- what happens if the reader doesn't agree.

These negatives are allowed (FRM-3).
- ✓ 동의하지 않아도 되지만, 그러면 사전 등록은 할 수 없어요. *([CAT])*
- Src: [R3][T-C14][T-C16]

**CTX-6** · MUST · teaser (`/pre-launch`) and the pre-register modal · owner (30 Nov)
- No ~게요 or ~드릴게요 (REG-9).
- Every caption links to the line before it.
- Dry and specific, not lyrical.
- The pitch is people on different roads, not like-minded people.
- ✗ 예매가 열리면 알려 드릴게요. → ✓ 예매는 {date}에 시작해요. *(✓ [CAT]; ✗ [INF])*
- Src: [OR 11-30]

**CTX-7** · MAY · payments · owner
A test payment that won't be charged may say so; it is an allowed negative.
- ✓ 테스트 결제예요. 실제로는 돈이 나가지 않아요. *([INF])*
- Src: [R3][RF][T-E1]

**CTX-8** · MUST · Payload-managed and editorial content · owner (AGENTS.md)
Landing, editorial and Payload-managed content stays with its content owner. A UI copy pass doesn't rewrite it. Interface-copy overrides in Payload follow this foundation.
- No Korean pair: this is a scope rule.
- Src: [AG][OR 12-04]

---

## 4. Disagreements and defaults

Each pick is a **default, owner can override**.

| # | Conflict | Default | Reason |
|---|---|---|---|
| D1 | Staff register. Our staff copy uses 합니다/하세요; Toss uses 해요체 everywhere [T-B1]; SEED allows ~니다 for cautionary automatic messages [SEED-10]; Samsung finds firm endings more trustworthy [SAM-7]. | Staff (`Staff.*` and /vault) keep 합니다/하세요. Customer copy is 해요체 everywhere, payments and security included. | The owner scoped "no stiff officialese" to *customer* copy [R10] and has not objected to the staff default. Staff still get active voice and no 및. |
| D2 | Bare 확인 or 다음. Toss allows a bare 확인/다음 to move on [T-H4] and also lists 확인 as a Don't [T-H2]; SEED prefers 시작하기 to 다음 [SEED-19]; the owner wants verbs [R2]. | Never a bare 확인: name the action, or use 확인하기 if nothing more specific fits. Keep a plain 다음 for a step-forward with no better verb; when the step does something, name it (시작하기, 결제하기). | The owner's objection was English verbs rendered as Korean nouns ("Cancel. Isn't this a fucking verb"). "Next" isn't a verb. Batch 1 (commit b3e7d28d6, gathered from the owner's spoken review; nothing shows he reviewed its output) changed 확인 → 확인하기 and left 다음 unchanged [INF that this was deliberate]. |
| D3 | Passive 보이는. SEED's Do table prefers passive 「보이는」 to active 「보는」 [SEED-9]; the owner said "always prefer non-passive" [OR 11-29]. | Use the actor-led form when the user, we or staff act. Everyday intransitives with no actor stay (보이는, 열려요). Double passives never. | The owner's examples are about failures someone caused. A visibility state has no actor, and NIKL calls such passives grammatical [NIKL-14]. |
| D4 | 취소하기 vs 닫기. Toss bans 취소 on dialog dismiss [T-H5]; the owner wants 취소하기 where English says Cancel [R2]. | Dismiss-only is 닫기; a real cancel is 취소하기. A dismiss-only "Cancel" gets both languages fixed together (R6). | Both rules are satisfied once meaning is separated from form. AGENTS.md already separates dismissing from discarding. |
| D5 | Date format. Toss writes 9월 1일(월) [T-F2]; SEED writes 7월 16일 (수) [SEED-34]; NIKL writes 2015. 7. 16. [NIKL-20]. | Match the code's `Intl.DateTimeFormat("ko")` output: 「2026년 12월 4일 (금)」 for long dates and 「2026. 12. 4.」 for numeric ones. Hand-written dates copy that spacing. | Most dates on the site are formatter output, so a hand-written date that differs would look inconsistent. |
| D6 | Ranges. SEED uses a hyphen [SEED-36]; NIKL uses ~ [NIKL-20]; Toss has no rule [T-F7]. | ~ with no spaces (1~6장). Phone numbers keep hyphens. | It is the Korean standard and matches the catalogue's existing 1~6장. |
| D7 | Closed status values. SEED writes 「예약중」 [SEED-15]. | Spaced: 예약 중, 확인 중. | Standard spacing, as in the TDS example 「라이브 쇼핑 준비 중」 [T-J1] (toss.md warns that TDS sample strings are not rules) and NIKL spacing. The catalogue's in-progress statuses are already spaced (확인 중…, 저장하는 중…). |
| D8 | Periods on toasts. Toss's screens show periods [T-B10, observation]; SEED: none on a one-sentence snackbar [SEED-22]. | No period on a one-sentence toast; periods on every sentence of a longer one. | Matches the catalogue (「복사했어요」) and SEED's stated rule; Toss's is only observed. |
| D9 | 해주세요 vs 해 주세요. Toss attaches it [T-B6]; SEED is inconsistent [SEED-27]. | Spaced: 해 주세요. | On 4 Dec, 172 lines of ko.json contain 「해 주세요」 and none contain 「해주세요」. The owner's own quotes are spaced [R6][SK]. Both spellings are standard. |
| D10 | Apology opener. SEED opens an error with 죄송합니다 [SEED-2]; the Watch guide bans "Sorry" [WAT-3]; Toss shows none. | No apology or interjection opener in customer UI. | Terse [R8], no 사족 [R3], and one register per string (REG-3). |
| D11 | Firm 합쇼체 for trust topics (SAM-7; Kakao Makers [K-P1]; KakaoBank 2017) vs 해요체. | Customer 해요체, payments and security included. | The owner's R10 and Toss [T-B1][T-B2], which is a finance brand. |
| D12 | An honest negative [SAM-4] vs positive framing [T-C5][SEED-8]. | Positive first; a negative is allowed when FRM-3 lists it, with its fix. | Agrees with both sources and with the owner's R3 keep list. |
| D13 | 앞으로: a Toss weed [T-E2] vs NIKL's plain replacement for 향후 [NIKL-18]. | Drop it when it adds nothing; when it is needed, write 앞으로, not 향후. | The two rules answer different questions. |
| D14 | Jargon. Toss rewrites everything into plain Korean [T-A17]; an outside reading of KakaoBank keeps established terms and explains them [K-S3]. | Rewrite invented and system terms [R4]. Keep the owner's fixed terms (입장권, 행사) and legal terms. | The owner's R4 targets invented terms, not established ones. |
| D15 | ~할 수 있어요. Toss's preferred soft form [T-B7] vs padding [K-P14][WK4]. | Use it only for condition → possibility or a real option. | Both sources hold once this is scoped. |

Settled by owner precedence, so no default is needed:
- Kakao's noun buttons [K-P19] lose to R2.
- Toss's Hangul brand names [T-E8] lose to R9.
- R9's "functional labels" loses to [OR 12-02] (see §2).

---

## 5. Per-string checklist (run in order)

1. **Identify** the key, the audience (`Staff.*` or /vault = staff; everything else = customer) and the surface: button, link, menu, heading, status, tab, label, placeholder, helper, error, toast, dialog, empty state, email or tab title.
2. **Skip** the string if it is on the Don't-touch list [RF], owner-accepted (REG-6), or Payload or editorial content (CTX-8).
3. **Understand it.** Read the English and the component source if the role or the facts are unclear. What is the job: a fact, a next step, or both? (JAR-1, JAR-4)
4. **Content.**
   - Delete disclaimers, reassurance and 사족 that FRM-3 doesn't list (DIS-1, DIS-2).
   - Delete padding, decorative words, invented jargon, fake qualifiers and brand tags (JAR, BRD-1).
   - If something was deleted, plan the matching `en` edit (DIS-3).
5. **Logic.**
   - Keep the English sentence's logic (REG-7).
   - Keep site-wide states apart from the visitor's own input (FRM-5).
   - An error gives the fact plus a next step (ERR-1).
6. **Form for the surface.**
   - Action control: verb, normally -기 (BTN-1, DEC-1).
   - Heading, status, tab or label: noun (BTN-2).
   - Names (ENG-1–4).
7. **Register:** 해요체 for customers, 합니다/하세요 for staff, one register per string (REG).
8. **Voice and framing:** actor-led and active, with the VOI-3 exceptions; positive first (VOI, FRM).
9. **Words:** the WRD table, 및 and noun piles (NOUN), honorifics (HON), fixed terms (WRD-16).
10. **Mechanics:**
    - numbers, dates and ranges (NUM); periods and spacing (PUN);
    - ICU placeholders and tags byte-identical;
    - never write "" over existing Korean.
11. **Read it aloud.** Would someone say this to a person doing this task? If the original already passed every step, leave it unchanged [RF Mechanics].
12. **Record** the rule IDs that triggered the change.

---

## 6. Gaps: what no source covers, and what we do meanwhile

- **Staff register (D1).** The owner hasn't ruled on it. Keep 합니다/하세요 and ask once, alongside the next batch.
- **해당, 진행하다, 수행하다.** No source flags them; NIKL keeps 「해당 전자 우편」. Replace one only when a plainer word says the same thing. Don't blacklist them.
- **Staff vocabulary such as 「사용 처리」 (redeem).** SEED's dislike of 처리 [SEED-11] is about user-facing data-change wording; no source covers staff operation names. Leave staff domain terms alone until the owner names a word.
- **Empty states.** The only concrete source is SEED-31; Toss has none [T-J1]. Use EMP-1–3 and keep them minimal.
- **Placeholders.** Only SEED-29 and the owner's "terse placeholder" [OR 11-16] cover them. Use FORM-4.
- **Email subjects and preheaders.** No source. Use CTX-2 [INF] and the owner's R5.
- **The Korean form of tab-title page names beyond the four English ones.** Not decided. Use the page's Korean heading.
- **Quotation marks for emphasis.** Only SEED-37 (single quotes). The catalogue uses “ ” to quote user data, so leave data quotes as they are.
- **Prices with 만/억.** Customer prices are usually formatter output. No hand-written rule beyond NUM-1 and NUM-3.
- **Code, not copy.** `src/app/(site)/me/settings/security/page.client.tsx` calls `toLocaleDateString()` with no locale. It shows the browser's date format (for example 「2026/12/4」), which breaks NUM-4. Report it to the owning lane; a copy pass can't fix it.
- **Held items** (the owner decides): 회원가입, 로그인 vs "Sign in" in titles, the themed navigation names, Staff/Concierge, and Common.loading, Common.status and InlineRetry.
- **Apology and warmth.** Toss's position on apology wording wasn't checked [SAM H6]. D10 stands until the owner says otherwise.
- **Choosing 조사 after Latin names (BRD-3).** No source; this is standard grammar.
