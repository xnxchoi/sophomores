# Toss Korean UX writing: checkable rules (foundation research, Toss track)

Retrieved 2026-12-04. Consolidates `.tmp/ko-review-b2/toss-ux/toss-korean-ux-writing.md` (44 rules) and adds the other sources. About 40 of the 109 rules below carry over from that file (A1-A13, B1, B4, C1, C10, C14-C16, D1, D4, D6, E8, H1, H5), many now with Toss's own example pairs; the rest are new or newly sourced. The third-party audit adds 43 rows.
Strength words: **MUST** = source is imperative (반드시, 통일, 쓰지 않아요, 써요 as a rule). **SHOULD** = 최대한 / 좋아요 / principle / "to aim for". **MAY** = explicit exception. **EX** = Toss shows a pair but states no rule (the rule is my reading). **INF** = I inferred it. Quotes are kept short.
Source tags are defined at the bottom. Toss's before/after pairs in [AIT] were images; I downloaded and read all 15 of them this time, so the pairs below are Toss's own text.

## Summary: the ten rules that matter most

1. 해요체 for every string, including errors and including cases where the fault is ours. No 합쇼체, no 반말, no exception by context (MUST) [AIT][TP][SYS].
2. Write what happened or what the user did as an active verb: 알림이 설정됐어요 -> 알림을 설정했어요. Passive only for service end/expiry, consequences (연체, 해지, 적용) and privacy reassurance (SHOULD, exceptions MAY) [AIT].
3. Lead with what the user can do, with the condition: 보호자가 허락해야 가입할 수 있어요, not "...하기 전에는 가입할 수 없어요". Negatives only for hard policy, one blocked function, or reassurance, and then with the reason (SHOULD) [AIT][ERR].
4. Remove honorific distance: no ~시겠어요 / ~하고 계시나요 / 여쭤볼게요 / ~께. When removing 시 makes a question odd, make the information the subject: 대출 목적이 무엇인가요? (SHOULD) [AIT][TP].
5. Unpack noun piles and Sino-Korean nominals into verbs or cause clauses: 잔액이 부족해서 구매하지 못했어요; 이자를 돌려받았어요; 카드값 나가는 날이에요 (SHOULD) [AIT][TP].
6. Weed cutting at three levels: a word in a sentence, a sentence on a screen, and information between screens. Test by reading aloud; 한자어, 문어체 and long breaths fail (SHOULD) [P8].
7. A button names the action and predicts the next screen (주문하기, 동의하기). A dialog's left button is 닫기, never 취소 (MUST) [AIT][TP][FEED].
8. An error says situation, reason and fix in the user's words, uses the right component (dialog, not a 3-5 s toast, for anything that needs explaining), and gives the fix as a one-tap button where possible (SHOULD) [ERR].
9. Numbers and names are uniform: 10,000원 (not ₩10,000), 9월 1일(월) (not 9/1 (월)), one term per thing (휴대폰 번호), no emoji (MUST in that guide) [TP].
10. The principles are direction, not pass/fail; Toss itself says word-level calls ("혹시 is a weed") belong in a guideline, and it builds those from collected real Do/Better pairs and embeds them in components. Do not auto-judge a sentence from a principle alone [P8][UW1][UW2].

---

## A. Voice and principles (direction)

- **A1** SHOULD Clear: no hard or vague words, one read, written for the user not the maker. [P8]
- **A2** SHOULD Concise: users scan; say what is needed, as much as is needed. [P8]
- **A3** SHOULD Casual: rewrite finance/IT jargon and stiff nuance kindly. This is the value that most separates Toss's voice. [P8]
- **A4** SHOULD Respect: do not hide cost or inflate benefit to win a click; "진실되고 사용자를 존중하는". An inflated notification can win on click rate and is still "토스가 지향하는 바는 아닌". [P8][FEED]
- **A5** SHOULD Emotional: think about what the user feels. Loan repaid: not "대출 잔액이 줄어들었으니 확인해보세요" but a message that says the repayment took effort ("갚느라 고생 많으셨다"); metrics rose and users wrote in to say it helped. [P8][FEED]
- **A6** SHOULD Predictable hint: say what happens on the next screen, not only the eventual benefit. Fail: "다른 곳에서 후불결제 하기" opening a survey. [P8]
- **A7** SHOULD Weed cutting: drop words that change nothing, e.g. "앞으로". The guideline-level call: "[혹시]는 의미 없는 단어다". Cutting length alone is not the goal. [P8]
- **A8** SHOULD Remove empty sentences: no repeated sentence on a screen, none added because the space looks empty. [P8]
- **A9** SHOULD Focus on key message: omit what the user already knows; "때로는 정보를 생략해서 ... 더 친절". [P8]
- **A10** SHOULD Easy to speak, not just easy to read: one message per sentence; 한자어, 문어체 and long sentences fail aloud. [P8]
- **A11** SHOULD Suggest over force: no coercion or fear. Fail nuance: "이 혜택을 놓치면 손해보시는 거예요"; use a neutral tone. [P8]
- **A12** SHOULD Universal words: no slang, memes, in-group terms; state the fact. Wit is fine only if not dated. [P8]
- **A13** SHOULD Find hidden emotion: acknowledge the moment (finishing a loan). [P8]
- **A14** SHOULD Voice is identity (constant), tone is attitude (varies by situation, like talking to a friend vs a colleague). Core values shape voice. [P8]
- **A15** SHOULD A screen can fail even when each sentence passes: flow breaks, or a later line repeats an earlier one. Fix the narrative of the screen, not the sentence. [UW2]
- **A16** EX Toss's own early voice chart (product concept "Reliable"): sentence form (not noun form), invitation form (no command or order), "명료하지만 기계 같지 않다". Toss judged this too abstract to use alone. [UW1]
- **A17** SHOULD Aim at "Zero Jargon": replace every hard finance term. [FEED]
- **A18** INF Toss's rules came from A/B-tested wins, then were softened where metrics alone would mislead (A4). Treat each rule as a default, not a law. [UW1][FEED]

## B. Endings and register

- **B1** MUST 해요체 for all strings; "상황과 맥락을 가리지 않아요". [AIT][TP]
- **B2** MUST Errors too, even when it is Toss's fault. Toss had to argue this internally; now "당연하게 네". [SYS]
- **B3** EX 합쇼체 -> 해요체: 김토스님에게 1원을 보냅니다 -> 1원을 보낼게요. 결제가 완료되었습니다 -> 결제했어요. 잠시만 기다려 주십시오 -> 잠시만 기다려주세요. 확인 바랍니다 -> 확인해주세요. [AIT][TP]
- **B4** MUST 되어요 -> 돼요 everywhere (narrow mobile space). [AIT]
- **B5** EX Confirm questions end in ~할까요?: 카드를 해지할까요?, 결제할까요? [AIT][TP]
- **B6** EX Requests end in ~해주세요 (Toss writes it attached, "~해주세요", in every example): 앱을 업데이트해주세요, 신고 이유를 선택해주세요, 번호를 다시 입력해주세요. [AIT][TP]
- **B7** SHOULD Offer with "~할 수 있어요" rather than push with "~해야 해요". [ERR]
- **B8** SHOULD Completion titles are sentences, not nouns: "주문 완료" reads like a notice; write "주문했어요". [TP]
- **B9** MUST (push messages only) Body is a full 해요체 sentence ending in a period; title has no period; title is a noun phrase for functional pushes. Title <= 7 chars, body <= 25 chars including spaces. Product-specific limits, not general UI rules. [AIT-PUSH]
- **B10** EX In-app pairs show periods on toast and body sentences and none on titles or buttons. Observation only. [AIT]
- **B11** INF Toss keeps the humble verb 드려요 (5,000원을 드려요) while dropping 시; the rule is about 시/께/계시다, not about every humble form. [AIT]

## C. Voice: active, positive, honorific

- **C1** SHOULD Active: 알림이 설정됐어요 -> 알림을 설정했어요. [AIT]
- **C2** EX 새 비밀번호로 바뀌었어요 -> 바꿨어요 (the guide's "'~었' 빼기"). [AIT]
- **C3** EX Swap the verb: 카드론 평균 금리가 13%로 높아졌어요 -> 올랐어요. [AIT]
- **C4** SHOULD "무슨 일이 일어났는지보다 내가 무엇을 했는지": 적립이 완료되었어요 -> 적립했어요; 포인트가 차감돼요 -> 포인트가 빠져요; 쿠폰이 제공돼요 -> 쿠폰을 받을 수 있어요. [TP]
- **C5** SHOULD Positive: 보호자가 허락하기 전에는 가입할 수 없어요 -> 보호자가 허락해야 가입할 수 있어요. [AIT]
- **C6** SHOULD Positive in errors: "지금 버전에서는 쓸 수 없어요" -> title 앱을 업데이트해주세요, body 생체 인증을 쓰려면 최신 버전이 필요해요. [AIT]
- **C7** SHOULD Next step with the negative: 사용할 수 없는 쿠폰이에요 -> 다른 쿠폰을 골라주세요; 잔액이 부족해요 -> 다른 결제 수단으로 결제할 수 있어요; 적립 대상이 아니에요 -> 5,000원부터 적립할 수 있어요. [TP]
- **C8** SHOULD Service works but one benefit does not: name what the user does get. 계좌 개설 혜택은 받을 수 없어요 -> 4.5% 금리 혜택만 받을 수 있어요. Reason: scanning users read "whole product unavailable". [AIT]
- **C9** EX Do not offer a "give up the benefit" path as the framing. Fail: 모임지원금 없이 모임통장을 만들까요? + [받지 않고 만들기]. Do: 약관에 동의하면 모임지원금을 받을 수 있어요 + [동의하기]. [AIT]
- **C10** SHOULD No "~시겠어요?", "~시나요?", "~께". Casual and friendly. [AIT]
- **C11** EX 해지하시겠어요? -> 해지할까요?; 오늘 토스뱅크 시작하시는 분에게 -> 오늘 토스뱅크를 시작하면; 자동차를 가지고 계시나요? -> 자동차가 있나요?; 몇 가지 다시 여쭤볼게요 -> 확인할게요; 김토스님께 -> 김토스님에게. [AIT]
- **C12** SHOULD Subject-led questions when 시 removal sounds odd: 어떤 목적으로 대출받으시나요? -> 대출 목적이 무엇인가요?; 어떤 이유로 신고하시나요? -> 신고 이유를 선택해주세요; 매달 보험료 얼마씩 내고 계시나요? -> 매달 보험료는 얼마인가요? [AIT]
- **C13** EX Address: 쿠폰을 가지고 계신가요? -> 쿠폰이 있나요?; 고객님 -> 손님, [이름]님 (POS context: the person in front of the till). [TP]
- **C14** MAY Passive: service end/expiry (not for products that end periodically), effects on the user (연체, 해지, 적용), reassurance in sensitive notices. Always 돼요. [AIT]
- **C15** MAY Honorific "~시나요/~셨나요": when using the user's own context, when estimating their situation, when goodwill is needed (survey). [AIT]
- **C16** MAY Negative: policy bars the service (give the reason), only some function is blocked, user choice has a stated consequence, reassurance in sensitive notices. [AIT]

## D. 조사, 연결어미, noun piles

- **D1** SHOULD No noun + noun; unpack Sino-Korean nouns into a verb. [AIT]
- **D2** EX 잔액 부족으로 구매하지 못했어요 -> 잔액이 부족해서 구매하지 못했어요; 이자 환불을 받았어요 -> 이자를 돌려받았어요; 카드값이 결제될 예정이에요 -> 내일은 카드값 나가는 날이에요. [AIT]
- **D3** SHOULD Three or more nouns in a row stop the reader: 수강료 납부 기간 -> 수강료 내는 날; 주문 내역 조회 화면 -> 주문 내역 보기; 회원 정보 확인 필요 -> 회원 정보를 확인해주세요. [TP]
- **D4** SHOULD If a Sino-Korean noun cannot be unpacked, "{명사}가 {명사}해서" is already more casual. [AIT]
- **D5** SHOULD 조사 that fail the read-aloud test are errors: "상품이 도착이 됐어요" -> "상품이 도착했어요" ("조사가 어색해요"). [AIT-PUSH]
- **D6** SHOULD 께 -> 에게 (the only 조사 swap Toss states as a rule). [AIT]
- **D7** EX 연결어미 Toss prefers in pairs: cause ~해서; condition ~하면 / ~해야; purpose ~하려면. "N 전에는 ~ 없어요" becomes "~해야 ~ 있어요". Observation from the pairs, no stated rule. [AIT] INF
- **D8** GAP No public Toss rule on 및, ~에 대한, ~를 통해, ~으로 인해, ~하기 위해, ~에 따라, ~하여, double passive. The examples above are the only evidence.

## E. Word choice

Toss words, as pairs (use instead of the left side):
- **E1** EX 환불을 받았어요 -> 돌려받았어요; 결제될 예정 -> 나가는 날; 납부 기간 -> 내는 날; 조회 -> 보기; 차감돼요 -> 빠져요; 제공돼요 -> 받을 수 있어요; 높아졌어요 -> 올랐어요; 개통을 위해 여쭤볼게요 -> 확인할게요. [AIT][TP]
- **E2** SHOULD Words with no job: 앞으로, 혹시. [P8]
- **E3** SHOULD System words are not user words: 알 수 없는 (expired ID) -> say why in the user's terms; 네트워크 오류 -> 인터넷이 불안정해요; 결제 실패 -> 결제하지 못했어요. [ERR][TP]
- **E4** MUST One word per thing: 휴대전화/핸드폰/전화번호 -> 휴대폰 번호; 토스포스/POS기 -> 토스 POS. [TP]
- **E5** SHOULD No slang, memes, in-group words. [P8]
- **E6** SHOULD Verbs for decline buttons that cost nothing: 다음에 할게요, 괜찮아요. Not "혜택 포기하기" or "정가로 결제하기". [TP]
- **E7** EX Ad copy (Toss's A/B-tested, 100+ tests; full report is gated, only the summary was readable): lighter verb (가입하기 -> 준비하기), concrete number (최소 100원 over 최대 100만 원), certainty over maximum benefit, one message, easy words. [ADS] INF as to general UI use.
- **E8** SHOULD Brand names in Hangul unless there is a reason (토스 yes, Toss not recommended). [AIT]
- **E9** SHOULD Spell out the type when it matters to the choice (a game says it is a game). Product-specific. [AIT-PUSH] INF

## F. Numbers, dates, units

- **F1** MUST (in that guide) 10,000원, not "₩10,000" or "10,000 원". [TP]
- **F2** MUST 9월 1일(월), not "9/1 (월)". [TP]
- **F3** EX Digits attach to the unit: 13%, 1원, 5,000원. [AIT]
- **F4** EX State the threshold, not the refusal: 5,000원부터 적립할 수 있어요. [TP]
- **F5** SHOULD Specific numbers beat vague promises (ad context). [ADS]
- **F6** MUST (push) Keep spaces; never drop them to meet the character limit: "[재입고 알림] 찜한 상품이 다시 입고됐어요". [AIT-PUSH]
- **F7** GAP No Toss rule on 만/억 spacing, times, ranges, phone formats, percent vs 퍼센트. The ad page writes "100만 원" with a space, which is standard 띄어쓰기 and does not contradict F1 (F1 concerns digit + 원 with no 만).

## G. Punctuation and symbols

- **G1** MUST (push) Period in body only. [AIT-PUSH]
- **G2** MUST (in that guide) No arrows as connectors: "주문 → 결제" -> "주문하고 결제해요". [TP]
- **G3** MUST (in that guide) No emoji in UI copy. The graphics guide also says one icon or emoji at a time, no exclamation icon when nothing is wrong. [TP][AIT]
- **G4** EX Question mark on questions; none on requests or statements. [AIT]
- **G5** GAP No Toss rule on !, ..., ~, ·, quotation marks, parentheses.

## H. Buttons and CTAs

- **H1** MUST (review gate) A CTA tells the user what happens next; do not repeat the value already on screen; no exaggerated helper above it. [AIT]
- **H2** SHOULD Name the action: 확인 -> 주문하기 / 포인트 적립하기; 조회 -> 주문 내역 보기. [TP]
- **H3** SHOULD One form per screen: do not mix "-하기" with nouns (적립하기 / 쿠폰 받기 / 주문 조회 is a fail). [TP]
- **H4** SHOULD TDS bottom sheet: one CTA = action request in "~하기"; going on to the next screen = "확인" or "다음"; two CTAs = left is "닫기" or "다음에", not "취소"; the bottom-sheet title is one line. Embedded in the component. [FEED]
- **H5** MUST Dialog left button is 닫기. 취소 reads as cancelling the task. [AIT][TP]
- **H6** EX Primary names the action: [닫기][업데이트]; [닫기][동의하기]. [AIT]
- **H7** SHOULD Yes and no get equal weight; do not hide or shrink one; decline labels must not sound like a loss (E6). [TP]
- **H8** MUST (review gate) There is always a way out; a CTA-only structure is a dark pattern. [AIT]
- **H9** NOTE Toss itself differs by context: [FEED] allows 확인 / 다음 for moving on; [TP] lists 확인 as a Don't. Treat 확인 as acceptable only for a plain "continue" with one CTA. INF

## I. Errors

- **I1** SHOULD Core value is Navigating: tell the user what to do next. Include situation, reason, fix. [ERR]
- **I2** SHOULD Best error is no error: remove the cause (do not list your own contact in a contact list) before writing a message. [ERR]
- **I3** SHOULD Right component: a toast lasts 3-5 s and cannot carry situation + reason + fix; use a dialog for that. Do not use red for a non-urgent state. [ERR]
- **I4** SHOULD Say whether the user can fix it: "김토스님의 정보가 아니에요" over "비밀번호를 틀렸어요" (when exact detail would help an attacker). [ERR]
- **I5** SHOULD Give the way out; for a biometric failure, the fix (restart or reinstall the app) belongs in the message. [ERR]
- **I6** SHOULD Provider words out, user words in (알 수 없는 -> the reason in user terms; no codes, no IT terms). [ERR][TP]
- **I7** SHOULD Make the fix cheap: add a one-tap button (contact support) instead of "문의해주세요". [ERR]
- **I8** SHOULD Soften: say what can be done, and "~할 수 있어요" over "~해야 해요". [ERR]
- **I9** EX Pairs: 결제 실패 -> 결제하지 못했어요. 카드를 다시 꽂아주세요; 네트워크 오류 -> 인터넷이 불안정해요. 잠시 후 시도해주세요; 잘못 입력하셨어요 -> 번호를 다시 입력해주세요. [TP]
- **I10** SHOULD Reuse templates per situation (maintenance: bank name and time vary, rest fixed). [SYS]
- **I11** SHOULD No exclamation icon where nothing is wrong. [AIT]

## J. Empty states

- **J1** GAP I found no Toss primary-source rule for empty states, including in the TDS mobile docs (see TDS note below). Nearest: A8 (no filler to fill space), C5 (positive), D2. One EX from the TDS Result page, a not-yet state: title "라이브 쇼핑 준비 중", description "요금이 나오면 알림을 보내드릴게요." [TDS] Anything stronger is unsourced.

## K. Confirmation dialogs

- **K1** EX Title is the decision: 카드를 해지할까요? [AIT]
- **K2** MUST Left button 닫기 (H5). [AIT]
- **K3** MAY Negative consequence wording when the choice has a stated consequence (C16). [AIT]
- **K4** SHOULD No fear or loss framing (A11, E6). [P8][TP]
- **K5** SHOULD Dialog (not toast) when explanation is needed (I3). [ERR]

## L. Toasts

- **L1** SHOULD 3-5 s lifetime, so short; long content goes in a dialog. [ERR]
- **L2** EX Active, finished: 알림을 설정했어요. [AIT]
- **L3** GAP The TDS Toast page states purpose (feedback after an action or event, shown briefly, then disappears) and no wording rule. [TDS]

## M. Form labels and helper text

- **M1** SHOULD Ask for the information, not for deference (C12). [AIT]
- **M2** EX Selection prompts use 선택해주세요. [AIT]
- **M3** EX TDS TextField docs show validation help as an instruction in 해요체 with a period: "3글자 미만으로 입력해주세요." Sample code, not a stated rule. [TDS]
- **M4** GAP No Toss rule on label wording, placeholders or helper-text length; TDS says only that the label tells the purpose and help gives extra guidance. [TDS]

## N. Process (for building a checker)

- **N1** SHOULD Build rules from collected real examples; abstract voice lists did not help; most choices are Do vs Better. [UW1]
- **N2** SHOULD Explain why with each fix. [UW1]
- **N3** SHOULD Embed rules in components; a rules document alone becomes dead. [SYS][FEED][UW2]
- **N4** NOTE Toss's "잡초 제거기" and template tools run inside design tools. No public lint source. [UW2]

---

## Notable findings

Mapping Toss's rules onto the known failure modes of our Korean copy:
- Disclaimers (「…하지 않아요」, 「…보장하지 않아요」): Toss allows negative reassurance only for sensitive notices such as data collection (C16), plus hard policy and a single blocked function, each with the reason. That does not license general disclaimers; A8 and A9 cut the rest.
- 및 and noun piles: Toss has no rule on 및 (D8 gap) but does ban noun stacks (D1-D3); infer the same for 및 chains.
- Invented jargon and fake qualifiers: A3, A10, E2 (혹시, 앞으로 are weeds), E3.
- Officialese: B1, B3, C10-C11, E1.
- Bare-noun buttons: H2, H3 (name the action, one form per screen); H4 and H9 allow a bare 확인/다음 only for a plain "continue" with one CTA.

- Toss Place's UX writing page (new to this track) is the richest short source: Do/Don't tables for numbers, dates, buttons, decline labels, 고객님/손님, emoji, arrows, and "no 3+ nouns".
- The decline-label rule E6/H7 is a direct hit on persuasion framing; "혜택 포기하기" is a stated Don't.
- Toss has no public rule on 조사, 연결어미, 및, punctuation beyond push, empty states or placeholders. Claims that Toss "bans 및" or "does X for empty states" are unsourced.
- 합쇼체 is never allowed at Toss, even for payments and errors. Third-party advice to use 합쇼체 for "trust" contradicts Toss.
- Two Toss sources disagree on bare 확인 (H9) and on noun titles: push titles must be nouns (B9) while in-app titles should be sentences (B8). Scope each rule.

## Third-party audit

### claudianus/toss-ux-writing-skill (unofficial, MIT). Source it cites: the same AIT guide (accessed 2026-06-30). Files read: SKILL.md, NOTICE.md, references/*, scripts/toss_style_lint.py, prompts. Not executed.

| # | Its rule | Toss primary backing |
|---|---|---|
| CL1 | 해요체 everywhere | Yes [AIT][TP] |
| CL2 | Prefer active; never output 되어요 | Yes [AIT] |
| CL3 | Positive first, condition-led | Yes [AIT][ERR] |
| CL4 | Casual honorifics (시겠어요, 계시, 여쭙, 께) | Yes [AIT] |
| CL5 | De-nominalize | Yes [AIT][TP] |
| CL6 | Exception gates (passive, negative, honorific) | Yes, matches C14-C16 |
| CL7 | 닫기 over 취소, but "unless the action truly cancels" | 닫기 yes; the loosening is its own |
| CL8 | Avoid generic CTAs 확인/진행/제출; recipe "[verb]+기"; 확인 -> 확인하기, 동의 -> 동의하기, 업데이트 -> 업데이트하기 | Partly. H2 backs naming the action. But Toss's own Do image uses bare "업데이트", and [FEED] allows 확인/다음. Lint rule `generic-cta` conflicts with Toss |
| CL9 | Do not blame the user | Yes (I9 "잘못 입력하셨어요") |
| CL10 | Error shape "[goal]하려면 [condition]이 필요해요 + one action" | Shape matches C6; "one primary action" is its own |
| CL11 | Benefit eligibility template | Yes (C8) |
| CL12 | Subject-led form questions | Yes (C12) |
| CL13 | Push patterns `곧 만료돼요`, `오늘까지 내지 않으면 연체돼요` | Yes for passive (C14); `곧 끝나요` for recurring is a fair reading of the 종료 note |
| CL14 | Privacy passive/negative | Yes (C14, C16) |
| CL15 | Policy block: negative with reason; do not make it sound bypassable | First half yes; second half its own |
| CL16 | Empty state template "아직 X가 없어요. ...하면 여기에서 확인할 수 있어요" | **No** Toss source (J1) |
| CL17 | Dialog structure (question title, body, primary action, 닫기) | 닫기 yes; the rest is its design |
| CL18 | Vocabulary table (가능합니다, 전송됩니다, 환불 처리됐어요 -> 환불했어요, 계좌 개설 -> 계좌 만들기, 낮아졌어요 -> 내렸어요, etc.) | Some rows match Toss pairs (설정, 올랐어요, 나가는 날, 돌려받기, 계시나요, 께); the rest are extrapolations |
| CL19 | Review rubric: 0-2 scores, 12-14 좋음 / 8-11 수정 필요 / 0-7 위험 | Not Toss |
| CL20 | Lint `register-formal`, `do-not-use-doeeoyo` | Yes |
| CL21 | Lint `passive-risk` (됐어요, 되나요, 되어, ...), `negative-risk` (없어요, 불가, 금지, 제한), `noun-stack` (generic regex) | Heuristics, noisy; Toss itself says negatives and passives are fine in listed cases |
| CL22 | Lint `over-honorific` includes bare 께 | **False-positive risk**: the regex alternation has an unanchored 께, so it matches inside 함께 (checked on the literal pattern; 어떻게 does not match). Script not run |
| CL23 | Lint `dialog-cancel` matches any 취소 | Flags real operations like 주문 취소, which its own SKILL allows |

Use of it for us: its linter targets the AIT guide; good starting regexes for 합쇼체, 되어요, 시겠어요/계시/여쭤. Not safe to adopt as-is.

### WooeeKim/ux-writing-kr (general Korean microcopy skill, MIT). Files read: SKILL.md, README, surfaces, foundations, voice-register, translationese-lens.

| # | Its rule | Toss primary backing |
|---|---|---|
| WK1 | Register: 해요체 default, 합쇼체 for banks/B2B/legal, 반말 for young; never mix in one screen | Never-mix yes. 합쇼체 for banks: **contradicts Toss** (a financial brand uses 해요체 everywhere, B1) |
| WK2 | Translationese 1: "성공적으로 ~되었습니다" -> "저장했어요" | Output form backed (B3, C4). The word 성공적으로 is not named by Toss |
| WK3 | Translationese 2: "오류가 발생했습니다" -> cause + action | Yes [ERR][TP] |
| WK4 | Translationese 3: "~하실 수 있습니다" overuse -> "해 보세요" | Partly **contradicted**: Toss uses "~할 수 있어요" as its preferred soft form, but only as "condition -> possibility" (~하면 ~할 수 있어요, C5/C7). Toss does not endorse "할 수 있어요" as padding on plain statements |
| WK5 | Translationese 4: passive overuse, 되어집니다 | Active rule yes (C1); double passive is general grammar |
| WK6 | Translationese 5: blaming ("잘못 입력하셨습니다") | Yes, nearly the same pair in [TP] |
| WK7 | Translationese 6: 귀하 / 본인 / 사용자님 | Partly (고객님 -> 손님, [이름]님); 귀하 not mentioned |
| WK8 | Translationese 7: noun lists, "결제 진행" -> "결제하기" | Yes (D1-D3, H2) |
| WK9 | Translationese 8: "~하기 위해서는" -> "~하려면"; "~에 대하여" | Example of 쓰려면 only (D7); rest unsourced |
| WK10 | Translationese 9: "~해 주시기 바랍니다" -> "~해 주세요" | Yes ("확인 바랍니다" -> "확인해주세요") |
| WK11 | Translationese 10: hype ("단 한 번의 클릭으로", 혁신적인) out | Spirit only (A4, A7); no Toss pair |
| WK12 | Button: 2-6 chars, symmetric verbs [삭제][취소] | **Contradicts** Toss (취소 banned, H5). Length unsourced |
| WK13 | Dialog: default focus on the safe side (취소) | Not Toss |
| WK14 | Toast: one line; "삭제했어요 · [실행취소]" | Toast brevity yes (L1); undo not Toss |
| WK15 | Empty state, onboarding, placeholder, tooltip, paywall rules | Not Toss (J1, M3) |
| WK16 | Error: apology "앗, 저희 쪽 문제예요" allowed | Not Toss; Toss shows no apology interjection |
| WK17 | Voice options 친근 / 정중 / 위트; interjections used sparingly | Not Toss; Toss limits wit (A12) |
| WK18 | Omit titles like 고객님 where possible | Partly yes [TP] |
| WK19 | Reassurance at 4 anxious moments | Spirit only (A13, C14, C16) |
| WK20 | "Ask when function unknown; accuracy over polish" | General, not Toss |

---

## Sources (retrieved 2026-12-04)

- [P8] https://toss.tech/article/8-writing-principles-of-toss (2022-11-15)
- [ERR] https://toss.tech/article/how-to-write-error-message (2022-09-21)
- [SYS] https://toss.tech/article/introducing-toss-error-message-system (2022-11-04). Mostly process; the only writing rules are B2 and I10.
- [TP] https://docs.tossplace.com/guide/front-integration/plugin/design/ux-writing.html (Toss Place POS guide; its rules are scoped to counter screens, so some, such as 손님, are domain-specific)
- [AIT] https://developers-apps-in-toss.toss.im/design/consumer-ux-guide.md (UX 라이팅 section; 15 example images read)
- [AIT-PUSH] https://developers-apps-in-toss.toss.im/guide/marketing/smart-message.md ("메시지 작성 가이드")
- [FEED] https://toss.im/tossfeed/article/uxwriter-interview (UX writer interview; TDS bottom sheet rules)
- [UW1] https://toss.tech/article/1st_uxwriter (2023-04-14)
- [UW2] https://toss.tech/article/toss-people-2 (2024-10-15)
- [ADS] https://tossads.toss.im/insights/ux-writing-ad-creative (summary only; the report is behind a form)
- [TDS] https://tossmini-docs.toss.im/tds-mobile/llms.txt and the component pages Dialog, ConfirmDialog, AlertDialog, Toast, Result, BottomSheet, TextField, TextArea, Button, TextButton, AgreementV4. Checked for copy rules: none. Sample strings in the docs are inconsistent with the guide (취소, 아니오 취소해주세요, 예 알겠습니다, 불러올 수 없습니다), so do not mine them as rules.
- Read, no writing rules: https://toss.tech/article/27350 (Simplicity 21: video page, text only a blurb); https://developers-apps-in-toss.toss.im/guide/marketing/guideline.md (brand-name wording for external ads).
- Apps in Toss llms.txt https://developers-apps-in-toss.toss.im/llms.txt: no further writing pages beyond UI/UX 가이드, push, and TDS (design/components.md, not read in full).
- Searched toss.tech (라이팅, 보이스톤, UX writing, 문구): the only writing articles are the five above plus 27350. Not found: any toss.tech piece on empty states, toasts, numbers or 조사.
- Third-party, read via raw GitHub files only, nothing installed or executed: https://github.com/claudianus/toss-ux-writing-skill ; https://github.com/WooeeKim/ux-writing-kr . Search also surfaced https://github.com/beamonic/ux-writing-ko (not read).
