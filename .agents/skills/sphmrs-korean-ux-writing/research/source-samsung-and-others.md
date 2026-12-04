# Korean UX writing: Samsung, Daangn SEED, NIKL, Woowahan, NAVER Pay, Yogiyo

Retrieved 2026-12-04. Every rule below traces to a page I fetched; nothing is from memory. Where I reasoned beyond a source, the line is tagged [I].

## Summary (10 lines)

1. The strongest concrete Korean source is Daangn SEED (writing page, component guidelines, international page), which gives short Do/Don't pairs for buttons, snackbars, form labels, errors, dates, numbers and units. Samsung's Korean article and One UI give principles with few Korean examples. The 국립국어원 (NIKL) 공공언어 guide gives the checkable 번역투 rules.
2. One UI's "Remove defensive text" bans vague warnings about things that may never happen. It is the named cure for the 「…하지 않아요」 / 「…보장하지 않아요」 disclaimer habit. State the issue only when it occurs, and give the fix.
3. Samsung says friendly is not casual: 「이 기능을 사용하면 안전해요」 reads less trustworthy than 「보안 강화를 위한 기능입니다」. Honest 「할 수 없습니다」 is fine when it comes with a fix. This disagrees with Toss on register and on positive framing.
4. SEED also departs from Toss. It uses 「~니다」 for automated cautionary messages, and it lets a passive sentence stand when it reads better. Its own Do table prefers 「보이는」 over 「보는」.
5. The ~에 대한 / ~를 통해 / ~에 의해 / ~중에 있다 / 실시하다 / 및 family is flagged by NIKL as 번역투 or hard to read, as replace-when-a-plain-form-works rules. NIKL's own corrected examples still keep 「에 대한」, 「해당」 and 「진행할 예정」 in places, so none is an absolute ban.
6. 해당, 진행하다 and 수행하다 are not flagged by any source in this set. Only SEED flags 「해당 없음」 as a label (write 「선호하는 기내식 없음」). SEED does flag the 「~ 처리」 and 「~ 완료」 data-change wording (「거래 후기 작성을 완료했어요」, 「숨김 처리돼요」).
7. NIKL treats noun piles as hard to read (「악성이메일유포를인지한즉시」) and asks for 조사 and 어미. It treats 「및」 as ambiguous (그리고 or 또는) and prefers 와/과, -거나. It says passives like 「이해됩니다」 are grammatical, so "never passive" overstates it. 이중피동 (「보여진다」) and 「-시키다」 padding are the clear defects.
8. Buttons: SEED wants the label to name the user's action (「시작하기」 over 「다음」; 「되돌리기」 over 「확인」). No source says "noun vs verb" as grammar. SEED's own dialog samples use bare 취소/확인, and form labels and select items are nouns by rule. Scope any "no bare noun" rule to buttons, not to labels.
9. Dates, numbers and units have checkable rules in SEED and NIKL: 「2015. 7. 16.」 (trailing dot), 「3천 명」 (counter spaced), 「후기 3개」, 「1.23만」. SEED writes ranges with a hyphen, while NIKL's principle is ~. SEED writes status values closed (「예약중」), against standard spacing.
10. Loanwords: Samsung allows words like Wi-Fi once they are everyday words and tells you to test new tech terms (Protocol, API, OCR) against "would a user look this up". NIKL's foreign-letters-only-in-parentheses rule binds public bodies, so it is a reference here, not a mandate.

## Strength scale (tag on every rule)

- [R] a stated rule, with the source's own Korean or English Do/Don't example
- [P] a stated principle, without an example I could read
- [O] observed practice (third-party description of screens, or sample code)
- [I] my inference or my Korean rendering of an English example

IDs are stable and numbered one per line so a count can be checked. NIKL page numbers are the printed spread labels in the 개정판 PDF ("pp.62-63" means the spread), taken from the extracted text, so treat them as +/- one spread. NIKL material is CC BY-NC-ND (비상업, 변경 금지): quotes are short and the lists are not reproduced.

---

## A. Samsung Design: 삼성 UX Writing 가이드 "Designing Words" (Korean article, Samsung MX UX Team, 2022-11-29)

URL: https://design.samsung.com/kr/contents/ux-writing/ (the same article exists in English at https://design.samsung.com/global/contents/ux-writing/; I read the Korean one in full). It is a short essay with image examples, so rules are mostly [P], with the Korean examples quoted from the text.

- SAM-1 [P] Start from the user's word, not the provider's message. The page's own question: 「사용자에겐 어떤 용어가 좋을까?」 Category: word choice. 
- SAM-2 [R] Cut empty "smart" claims. 「스마트한 라이프를 위한 유용한 기능」 fits any feature and says nothing; if every feature is "스마트", nothing is. Category: fake qualifiers. (The Do side is not shown in text; I do not invent one.)
- SAM-3 [P] UX writing is not advertising: 「과장 없이 솔직하게, 모든 사람이 쉽게 이해할 수 있어야 한다.」 Category: voice.
- SAM-4 [R] Say the unfavourable fact plainly, and pair it with a fix. 「기능을 수행할 수 없다면 솔직하게 ‘할 수 없습니다’라고 전달해야 한다.」 The article argues the frustration comes from the missing solution, not from the negative word (its example: 「네트워크에 연결할 수 없음」). Category: errors, framing.
- SAM-5 [R] Avoid words users must look up (「Protocol」, 「API」, 「OCR」). Wi-Fi and Bluetooth are fine because they became everyday words. Re-check each new technical term from the user's side. Category: loanwords, jargon.
- SAM-6 [R] Friendly is not casual. 「파이팅」, 「Let's go」, 「Hey!」, 「Cool」, 「Hurry up」 are shown struck out. "User-friendly" means making users comfortable with the product by saying things accurately, easily and truthfully. Category: register.
- SAM-7 [R] Firm wording earns more trust than soft wording on serious topics. 「이 기능을 사용하면 안전해요」 can lower trust; 「보안 강화를 위한 기능입니다」 is better because 「확고한 단어가 더 믿음을 실어준다」. Category: register (disagrees with Toss, see section H).
- SAM-8 [P] Aim for 「적당한 선」: not too stiff, not too close. Category: register.
- SAM-9 [R] Neutral and inclusive wording: drop 「Black list」; gender fields should offer 「직접 입력」 or 「선택 안함」, not only 남자/여자. Category: word choice, forms.
- SAM-10 [R] Shorten confirmation questions on mobile: the English example is 「Are you sure you want to delete these files?」 becoming 「Delete these files?」, because the "are you sure" re-asking feels burdensome. Korean rendering of the shortened form: [I] ask once, directly (「이 파일을 삭제할까요?」), without a 「정말 …하시겠습니까?」 layer. Category: dialogs.
- SAM-11 [P] Standard to write to: 「사용자가 귀찮지 않게, 한 번 읽으면 딱 이해되게 쓰자.」 Category: voice.

## B. Samsung One UI writing guide (English, developer.samsung.com)

Pages: https://developer.samsung.com/one-ui/writing/simple-and-human.html and https://developer.samsung.com/one-ui/writing/empowering.html. The Do/Don't examples are images I could not read, so most lines are [P] with the English sentence examples from the text. Transfer to Korean is [I] unless noted.

- ONE-1 [P] Remove defensive text: drop warnings that are not an immediate concern, and never warn vaguely about something that may or may not happen. When the issue comes up, say so; if the user can fix it, say how; if the system can, do it automatically. https://developer.samsung.com/one-ui/writing/simple-and-human.html#Remove-defensive-text. Category: errors, disclaimers. Transfer: strong [I], it names the 「…하지 않아요」 disclaimer problem.
- ONE-2 [P] Interrupt only for what matters. Popups are for data input, confirming deletion, consent to share personal info, or really important info; otherwise use a toast or something less intrusive. #Only-interrupt-for-important-things. Category: dialogs.
- ONE-3 [R] State what the user can do, not what the app does: 「Samsung Health captures and tracks health related information…」 becomes 「Samsung Health helps you track your meals, workouts, and other important health metrics.」 #Show-benefits-and-possibilities. Category: voice, microcopy. Korean: end on what the user can do ([I] 「…을 기록할 수 있어요」 not 「…을 기록 및 관리합니다」).
- ONE-4 [P] Prefer concrete examples over vague benefits, and skip behind-the-scenes technical detail; show the real impact. Same anchor. Category: word choice.
- ONE-5 [P] Inclusive wording: avoid cultural, regional and gender references; avoid season references (it can be 40 degrees in Australia). #Include-everyone. Category: voice. (The singular-"they" part is English-only.)
- ONE-6 [P] Ask for confirmation as a question; it makes the choice clearer. Use rhetorical questions in marketing at most once, since several in a row overwhelm. https://developer.samsung.com/one-ui/writing/empowering.html. Category: dialogs.
- ONE-7 [R] Give help, not limits: 「Remove filter to take burst shots.」 beats 「Can't take burst shots while filter applied.」 Category: errors, framing. Korean: lead with the action ([I] 「필터를 해제하면 연속 촬영을 할 수 있어요」).
- ONE-8 [R] Never blame or single out the user: 「This file can't be deleted.」 rather than 「You can't delete this file.」 Category: errors, voice. Note: the Samsung fix is an object-as-subject sentence, which is not Toss's "active voice". Korean already drops 「당신」, so the transfer is [I] 「이 파일은 삭제할 수 없어요」.
- ONE-9 [P] Leave a little intrigue: omit technical subtext in menus, and do not push every feature at first launch. Category: voice, empty states.

## C. Samsung One UI Watch (Tizen) writing style (English; platform discontinued, so lower weight)

URL: https://developer.samsung.com/one-ui-watch-tizen/writing-style.html. Every line is English-only unless I say otherwise.

- WAT-1 [R] Remove non-essential words; do not state the obvious; do not add text that repeats a visual cue (no 「Swipe right」 when the cue is visible). Category: voice.
- WAT-2 [R] Active voice; avoid negative words and wording that blames the user; use positive expressions. Category: voice, framing.
- WAT-3 [R] No 「Sorry」, 「Please」, 「Thanks」. Category: register. (Conflicts with SEED's Do example that opens with 「죄송합니다」, see H.)
- WAT-4 [R] Sentence case in buttons, headers and menus. Category: punctuation. (English only.)
- WAT-5 [R] One fixed term: always "phone" for the paired smartphone, never "smartphone" or a brand name. Category: terminology.
- WAT-6 [R] Empty search: 「No (item names) found.」, or 「No results found.」 when the scope is wide. Category: empty states. Korean rendering [I]: 「(항목) 없음」 style is not given by Samsung.
- WAT-7 [R] Abbreviations for tight spaces: km, cm, mi; min, hr, sec; ISO currency codes; three-letter weekdays. Category: units. English only.

---

## D. Daangn SEED design system (Korean first-party; the best concrete source)

Writing: https://seed-design.io/foundations/writing (page shows "Last updated 2026. 7. 20."). Voice: https://seed-design.io/foundations/voice-and-tone (2026. 8. 21.). Components: https://seed-design.io/llms/components/<name>.txt. International: https://seed-design.io/llms/foundations/international-design.txt. I read the markdown sources, not just the rendered tables. Daangn's register is 해요체 with limited 합쇼체.

### D1. Foundations: Writing

- SEED-1 [R] Familiar words; avoid technical terms and 한자어. 「상대방과 대화할 수 없어요.」 / ✗ 「상대방과 대화가 불가능합니다.」; 「동네인증을 할 수 없는 위치예요.」 / ✗ 「동네인증 가능한 위치가 아니에요.」 #familiar. Category: word choice, translationese. Note the second pair also rejects the negated-adjective form 「~가 아니에요」.
- SEED-2 [R] Errors tell the user how to fix the problem and avoid raw technical labels (✗ 「서버 에러 / unknown error」). Do: 「죄송합니다. 일시적으로 서비스를 사용할 수 없어요. 잠시 후 다시 시도해주세요.」 #familiar. Category: errors. Note the Do mixes 합쇼체 「죄송합니다」 with 해요체 in one message.
- SEED-3 [R] Minimise the honorific -시-: 「등록할 수 있어요」 not ✗ 「등록하실 수 있어요」; 「찾고 있나요?」 not ✗ 「찾고 계신가요?」. Use it only when really needed. #honorifics. Category: register. (Its own Emotions Do example uses 「불쾌하지는 않으셨나요?」, so the rule is "minimise", not "never".)
- SEED-4 [P] When addressing a user by name (「보리엄마님」), think about it and read it aloud. #honorifics. Category: voice.
- SEED-5 [R] Use Arabic numerals: 「당근 1개」, not ✗ 「당근 한 개」. #numbers. Category: numbers.
- SEED-6 [R] No abbreviations, slang or trend words, even if users say them: 「끌어올리기」, not ✗ 「끌올」. #abbreviations. Category: word choice.
- SEED-7 [R] Say the function's purpose, not its feature name: 「…님의 댓글을 좋아해요」 not ✗ 「…댓글에 좋아요를 눌렀어요」; 「채팅으로 거래하기」 over 「채팅하기」. #function-names and #emotions. Category: word choice, buttons.
- SEED-8 [R] Positive sentences when the content is the same: 「닉네임은 한 달에 한 번만 변경할 수 있어요.」 not ✗ 「한 달에 한 번 이상 …변경할 수 없어요.」 #positive-sentences. Category: voice, framing.
- SEED-9 [R] Prefer active sentences, but meaning wins: 「가이드보다는 좋은 문장이 먼저예요. 능동문보다 피동문이 의미 전달이 더 잘 된다면… 피동문을 사용해요.」 In the table the Do is the passive 「…에게만 보이는 메시지입니다」; the Don't is the double passive 「보여지는」 and also the active 「보는」. #active-sentences. Category: voice. Verified against the markdown source: the columns are not scrambled.
- SEED-10 [R] For automatic messages in a situation the user must be careful about, use 「~니다」 instead of 「~요」 to give the sentence weight. #active-sentences. Category: register (disagrees with Toss).
- SEED-11 [R] Write the user's action, not the data change: 「거래 후기를 보냈어요.」 not ✗ 「거래 후기 작성을 완료했어요.」; 「…2일 뒤에 숨겨질 거예요.」 not ✗ 「…이틀 후에 숨김 처리돼요.」 #user-actions. Category: word choice. Targets 「~ 처리」 and 「~ 완료」 phrases.
- SEED-12 [R] Write with feeling: ✗ 「혹시 상대방이 이상한 대화를 유도하나요?」 (leading, accusatory) becomes 「잠깐만요, 혹시 지금 대화가 불쾌하지는 않으셨나요? …신고해주세요!」 #emotions. Category: voice, errors.
- SEED-13 [P] One purpose per message; one fact per sentence; split long sentences. #focus-on-one-purpose. Category: voice.
- SEED-14 [P] Exclamation marks only at moments that need them; repeated ones lose meaning. #exclamation-marks. Category: punctuation.
- SEED-15 [R] Write status values, feature names and service names closed: 「예약중」 not ✗ 「예약 중」; but in running text 「예약 중일 때는…」. #spaces. Category: spacing. This is a product choice that differs from standard spacing.
- SEED-16 [R] Period at the end of statements and commands, except: main titles, text of 20pt or larger, and buttons, menus and labels. If a button sentence has an interjection (네, 아니요), add a comma. #periods. Category: punctuation, buttons.
- SEED-17 [P] Voice: 명확한, 이해하기 쉬운, 사려깊은; tone: 활기차고 친절한, 「이야기하듯 친근하게」; respect diversity of gender, age, religion, marital status, race and disability. https://seed-design.io/foundations/voice-and-tone. Category: voice. (Tone is brand-specific; Samsung SAM-6 argues the other way.)
- SEED-18 [P] Local-community framing (put the user's neighbourhood name in copy). #local-community. Brand-specific, not transferable. Category: voice.

### D2. Components (copy rules)

- SEED-19 [R] Button labels name the user's action in a short verb-form phrase, from the user's point of view. Do: 「시작하기」; Don't: 「다음」 ("무엇을 한다는 동작을 명확하게"). Use one word and one tone for the same action; avoid vague words. https://seed-design.io/llms/components/action-button.txt, "Label 작성하기". Category: buttons. This is the only explicit button-label rule in the set; it is about naming the action, not about a noun/verb grammar test.
- SEED-20 [R] Snackbar message: result first, short, from the user's side. Do: 「게시글을 저장했어요」; Don't: 「게시글 저장 처리가 완료되었습니다」 ("길고 시스템 관점의 표현"). They call the pattern 명사+동사. https://seed-design.io/llms/components/snackbar.txt. Category: errors, confirmations.
- SEED-21 [R] No double negatives: 「업로드를 완료했어요」, not ✗ 「업로드에 실패하지 않았어요」. Same page. Category: framing.
- SEED-22 [R] One sentence: no period; two or more: a period on every sentence (「주문을 취소했어요. 환불은 3일 안에 처리돼요.」). Same page. Category: punctuation.
- SEED-23 [R] Snackbar action label: at most one, one or two words, specific. 「되돌리기」, 「목록보기」 rather than the vague 「취소」 or 「확인」. When something is added or deleted, offer 「되돌리기」. Same page. Category: buttons.
- SEED-24 [O] Alert dialog: at most two actions, an explicit close or cancel, a destructive action marked critical; the copy guidance is in a Notion document that is not public (I could not read it). The sample code uses bare 「취소」 and 「확인」. https://seed-design.io/llms/components/alert-dialog.txt. Category: dialogs. Treat bare 취소/확인 as tolerated in confirm dialogs, not as a recommended style.
- SEED-25 [R] Dialog: do not show both a header 닫기 and a footer 취소. Simple info dialog: header close; input or edit dialog: footer cancel only. https://seed-design.io/llms/components/dialog.txt. Category: dialogs.
- SEED-26 [R] Field label: noun form, no period, one line (two at most). https://seed-design.io/llms/components/field.txt. Category: form labels.
- SEED-27 [R] Field error message: short and as an instruction, e.g. 「휴대폰 번호 10-11자리로 입력해 주세요」. If helper text and an error both exist, show only the error. Same page. Category: forms, errors. (The page spells 「입력해 주세요」; the writing page spells 「시도해주세요」, so SEED is not consistent on this spacing.)
- SEED-28 [R] Required marks: if two thirds or more of the fields are required, mark only 「선택」; otherwise mark only 「*」; never mix in one form. Same page. Category: form labels.
- SEED-29 [R] Select options: noun form, short, consistent; no action or explanation added (✗ a region name followed by 「선택」). Placeholder says what kind of value to pick (「지역 선택」) and must not repeat the field label. https://seed-design.io/llms/components/select.txt. Category: form labels.
- SEED-30 [R] "None" option: write 「선호하는 기내식 없음」, not 「해당 없음」. Same page. Category: word choice. The only direct hit on 해당 in the whole set.
- SEED-31 [R] Result screens: failure explains what happened and the next action, with retry where it helps; empty or first-use says what is empty and what to do next; a 「돌아가기」 button sends the user to a safe place. https://seed-design.io/llms/components/result-section.txt. Category: errors, empty states.
- SEED-32 [R] Callout and page-banner titles are short labels of kind or status (알림, 안내, 새소식, 공지; 검토 중, 미노출, 제재됨); the body does not repeat the title. https://seed-design.io/llms/components/callout.txt and page-banner.txt. Category: labels.
- SEED-33 [P] Loading failure: say what went wrong and what to do next. In their examples a notice appears after 5 seconds and a failure plus retry after 10. https://seed-design.io/llms/patterns/loading.txt. Category: errors.

### D3. International Design (useful for a Korean and English site)

- SEED-34 [R] Dates: 「2015년 7월 16일」, short 「7월 16일」, dotted 「2015. 7. 16.」 (each dot stands for 년, 월, 일, so the last dot is required). With weekday and time: 「7월 16일 (수) 오후 9:41」. Relative time: 「방금 전」, 「1분 전」, 「2시간 전」, 「1일 전」, 「1달 전」. Category: dates.
- SEED-35 [R] Numbers: Korean groups by 만 and 억, so 12,300 is 「1.23만」, 1,230,000 is 「123만」, 123,000,000 is 「1.23억」; counts are number then counter (「후기 3개」, 「조회수 3만」); currency 「1,234,567원」; phone 「010-XXXX-XXXX」; distance km. Category: numbers, units.
- SEED-36 [R] Ranges use a hyphen across all locales (「10-11자리」); SEED chose this over ~. Category: punctuation. Differs from NIKL (NIKL-20).
- SEED-37 [R] Korean quotes for emphasis are single quotes ('abc'); parentheses follow the word with no space (「매일 운동을 한다(매일 30분)」). Category: punctuation.
- SEED-38 [R] Plan for expansion when translating from Korean: ten characters or fewer can grow 150-250% in other languages (「저장」 is 2 characters, "Save" 4, "Speichern" 9). Category: bilingual layout.
- SEED-39 [P] Tone, terminology and expression must stay consistent across languages; "internationalisation is more than translation". Category: bilingual consistency.

---

## E. 국립국어원 (NIKL) 한눈에 알아보는 공공언어 바로 쓰기 (개정판, 2022)

URL: https://www.korean.go.kr/front/etcData/etcDataView.do?mn_id=&etc_seq=699&pageIndex=1 (zip, extracted and read; text extracted by Ghostscript, so spacing in the PDF text is noisy). It is a guide for public bodies (국어 기본법 §14 binds 공공기관), so it is a normative reference for a private site, not a mandate. Page numbers are spreads in the 개정판.

### E1. 번역투 and sentence shape

- NIKL-1 [R] pp.10-11. Keep subject and predicate in agreement; do not mix active and passive. ✗ 「국회의원 ○○○명을 선출되었다」 → 「선출하였다」 or 「…명이 선출되었다」. Category: voice.
- NIKL-2 [R] pp.10-11. Split a long sentence into several; one piece of information each. Category: sentences.
- NIKL-3 [R] pp.10-11. Do not drop 조사 and 어미: ✗ 「계획을 수립, 올 하반기부터」 → 「수립하여, 올 하반기부터」. Category: 조사, 연결어미.
- NIKL-4 [R] p.11. Join equal things with equal structure. ✗ 「평화 수호와 인권을 보장하는 것」 → 「평화를 수호하고 인권을 보장하는 것」 or 「평화 수호와 인권 보장」. Category: 연결어미, noun piles.
- NIKL-5 [R] pp.11-12. English translationese: "~에 의해 ~되다": ✗ 「조선은 태조 이성계에 의해 건국되었다」 → 「…이성계가 건국했다」. Category: translationese.
- NIKL-6 [R] p.12. Do not make an inanimate or abstract thing the actor: ✗ 「이 설문조사 결과는 …말해 주고 있다」 → 「…결과에서 알 수 있다」. Category: translationese.
- NIKL-7 [R] pp.12 and 76-77. Japanese translationese: 「~에 있다」 → 「~이다」; 「~에 있어(서)」 → 「~에서」, 「~의」, 「~에 관하여」, 「~ 면에서」 (✗ 「품질에 있어서 세계 최고」). Category: translationese.
- NIKL-8 [R] pp.18-19. 「~을 통해」 is translationese: ✗ 「취업박람회 개최 등을 통해」 → 「취업 박람회를 개최하여」. The same example drops the unneeded 「등」. Category: translationese.
- NIKL-9 [R] pp.62-63 and 40-41. 「~에 대한」 is English translationese: ✗ 「종사자에 대한 교육」 → 「종사자에게」; ✗ 「직원들에 대하여」 → 「직원들에게」. Not absolute: NIKL's own corrected text on p.10 keeps 「응급 의료에 대한 시민의 관심」. Category: translationese.
- NIKL-10 [R] pp.62-63. 「실시하다」 → 「하다」: ✗ 「교육을 실시한다」 → 「교육을 한다」. Category: word choice.
- NIKL-11 [R] pp.42-43. 「~ 중에 있다」 → 「~하고 있다」: ✗ 「공사를 진행 중에 있습니다」 → 「…진행하고 있습니다」; ✗ 「건립 중에 있으며」 → 「건립하고 있으며」. Category: translationese.
- NIKL-12 [R] pp.50-51, 54-55, 26-27, 98-99. Avoid needless 「-되다」 and 「-시키다」; ✗ 「주의가 요구됩니다」 → 「주의해야 합니다」; ✗ 「구체화시켜」 → 「구체화해」; ✗ 「유발시킵니다」 → 「유발합니다」; ✗ 「보여짐」 → 「보임」; 「시행되다」 flagged as needless passive. Same wording in the NIKL blog https://blog.naver.com/areumkor/223985421218 (2025). Category: voice.
- NIKL-13 [R] Online Q&A (2026-06-25). 이중피동: ✗ 「잊혀진」 → 「잊힌」; ✗ 「보여진다」 → 「보인다」; ✗ 「쓰여진다」 → 「쓰인다」 or 「써진다」; ✗ 「믿겨지지 않다」 → 「믿기지 않다」; ✗ 「나뉘어졌다」 → 「나뉘었다」. Exceptions where the base is a causative (「붙여지다」). https://www.korean.go.kr/front/onlineQna/onlineQnaView.do?mn_id=44&qna_seq=332768&pageIndex=1. Category: voice.
- NIKL-14 [R] Online Q&A (2026-02-19). Passives such as 「이해됩니다」 and 「확인됩니다」 are not ungrammatical; heavy use is a style matter, and NIKL found no basis to call them Japanese-influenced. https://www.korean.go.kr/front/onlineQna/onlineQnaView.do?mn_id=27&qna_seq=327439&pageIndex=1. Category: voice. This caps how hard a "no passive" rule can be justified from NIKL.

### E2. 및, noun piles, word choice

- NIKL-15 [R] pp.112-113, 72-73, 36-37, 60-61. 「및」: can read as 그리고 or 또는, so use 와/과 (「응시 자격과 우대 조건」), 「-거나」 (「신설되거나 통합된 기관」), or 그리고; three 「및」 in a row is unnatural; do not join unequal items with 및. Category: 및.
- NIKL-16 [R] pp.34-35, 50-51. A pile of nouns is hard to read; add 조사 and verbs. ✗ 「악성이메일유포를인지한즉시」 → 「악성 전자 우편을 발견한 즉시」; ✗ 「이메일수신시」 → 「전자 우편을 받으면」. Category: noun piles.
- NIKL-17 [R] pp.34-35. 「~시」 → 「~할 때」 (「계약 시」 → 「계약할 때」). Category: word choice.
- NIKL-18 [R] pp.30-31, 48-49, 36-37, 26-27. Prefer plain words: 「동건」 → 「이 건」 (「동」 → 「이」), 「향후」 → 「앞으로」, 「금번」 → 「이번」, 「지체 없이」 → 「바로」, hard Sino-Korean such as 「감안」, 「조속히」, 「상기」. A secondary note says 「본」 is 「이」 (https://www.news4000.com/news/articleView.html?idxno=36119, a regional paper quoting the campaign, [O]). Category: word choice.
- NIKL-19 [R] pp.24-25, 72-73. Avoid authoritative words (「통보하다」, 「일제 조사」, 「단속」) and make the expression "더 부드럽고 친절하게". Category: register, voice.
- NIKL-20 [R] pp.26-27, 38-39, 66-67. Dates and counters: 「20○○.9.7」 → 「20○○. 9. 7.」 (period after the day too, space after each); periods use ~ with a trailing period (✗ 「10.28-29간」 → 「10. 28.~29.에」); counters are spaced from the number (✗ 「6시30분」, 「3천명」, 「60여개국」 → 「6시 30분」, 「3천 명」, 「60여 개국」). Category: dates, numbers, spacing. SEED-34 matches the date form; SEED-36 differs on the range sign.
- NIKL-21 [R] pp.42-43, 38-39. Connective endings: prefer 「요청하여」 to 「요청한바」 (and write 「-ㄴ바」 attached); 「불참한 관계로」 → 「불참하였으므로」. Category: 연결어미.
- NIKL-22 [R] pp.148-149. Japanese-origin words, commerce-relevant: 익일 → 다음 날; 잔고 → 잔액; 수취인 → 받는 이; 불입 → 납입; 구좌 → 계좌. (The full list has 50; not reproduced.) Category: word choice.
- NIKL-23 [R] pp.60-61, 18-19, 40-41, 50-51. Foreign words: use Korean equivalents where there is one; foreign letters only in parentheses (「엘이디(LED)」, 「발광 다이오드(LED)」); follow the standard spelling (「포털」 not 「포탈」, 「센터」 not 「센타」, 「워크숍」). This is the 국어 기본법 rule for public bodies. Category: loanwords. Reference, not mandate, for a private site.
- NIKL-24 [P] 국어 기본법 §14 (via data.go.kr): 공공기관 write for "일반 국민이 알기 쉬운 용어와 문장" and in 한글. https://www.data.go.kr/data/15130006/fileData.do. Category: context.

## F. 우아한형제들 (Baemin)

No public Baemin writing guide exists in what I could reach. What is public is thin.

- WOO-1 [R] Marketing banners and promo pages only: 「1만원」, 「1천원」, 「1백원」 may be written 「만원」, 「천원」, 「백원」 (the 1 dropped); otherwise keep the 1. First-party, from the AI tool post's AS-IS/TO-BE example. https://techblog.woowahan.com/23836/ (2025-11-11), section 3. Category: numbers.
- WOO-2 [P] Their guide is organised by where the text appears (title, description, toast, button) and by scope and condition; the internal AI tool asks 「해당 텍스트가 어느 UI 컴포넌트…에 노출될 예정인지」 because the rule differs by component. Same post, sections 4 and 5. Category: process. (The tool's scripts are not UI rules; I did not turn them into any.)
- WOO-3 [P] The writer team keeps rule tables for punctuation, dates and times, amounts, brand-specific names and situational terms; a spell checker cannot enforce these. Same post, section 2. Category: process.
- WOO-4 [O] Third-party description of 2022 screens (Brunch, not Baemin): 「최근에 주문했어요」 instead of 「최근 주문」; the cooking state as 「맛있게 만들고 있어요」; 「거의 다 왔어요」; review prompts as 「음식은 어떠셨어요?」 instead of 「음식 리뷰 남기기」; 「아쉬워요」 instead of 「싫어요」. The same observer notes status lines in 합쇼체 (「안전하게 배달 중입니다」) beside 해요체. https://brunch.co.kr/@kellypoly/65 (2022-02-02). Category: voice, register. Brand-specific B-grade humour; the transferable bit is the softer, spoken form of a status or action label.
- WOO-5 [O] 배민 B컷 (2023-11-09): lead with the information the reader needs most (the orderer needs "how many have not chosen yet", not "how many have"); before a long form, say how long it takes and why it is needed, with the legal basis kept minimal (their 「2분 만에 끝내기」 was timed by hand). https://bcut.baemin.com/6287/. Category: forms, voice.

## G. NAVER Pay and Yogiyo (smaller sources)

- NPAY-1 [P] Two principles: write so anyone can understand (keep only the key information); explain kindly, by offering the value the user gets instead of telling them what to do. https://medium.com/naverfinancial/%EB%88%84%EA%B5%AC%EC%97%90%EA%B2%8C%EB%82%98-%EC%89%AC%EC%9A%B4-%EA%B8%88%EC%9C%B5%EC%9D%84-%EC%9C%84%ED%95%9C-ux-writing-%EA%B0%80%EC%9D%B4%EB%93%9C-345b15686025 (2023-01-06). The detail lives in images I could not read. Category: voice.
- NPAY-2 [P] A dictionary with three entry types: 대체어 (always replace), 상황별 단어 (choose by situation, with example sentences), 기존 유지 (keep the Sino-Korean term when unavoidable). Same post. Category: terminology.
- NPAY-3 [P] Notation rules for dates, time, amounts, symbols and spacing follow NIKL's 어문규정. Same post. Category: numbers, spacing.
- YOG-1 [R] One term per concept, chosen by everyday usage frequency: 음식점, 업체, 레스토랑, 매장, 업소 became 「가게」. https://techblog.yogiyo.co.kr/ux-writing%EC%9D%84-%EA%B3%A0%EB%AF%BC%ED%95%98%EA%B3%A0-%EC%9E%88%EC%96%B4%EC%9A%94-155a07a2935d (2021-10-08). Category: terminology.
- YOG-2 [R] Retire terms with a bad connotation (「내 업소 관리」 reads negative in Korean). Same post. Category: word choice.
- YOG-3 [P] Guide = four principles (일관성, 간결함, 명확함, 능동성) + per-principle rules + a 용어 사전. Same post. Category: process.

---

## H. Where these sources disagree with Toss (Toss: 해요체 everywhere, active, positive, no noun+noun)

Toss's own rules are in toss.md; I am only recording the disagreement.

- H1 Register. Samsung KR (SAM-7) prefers firm 「~입니다」 for trust topics. SEED (SEED-10) switches to 「~니다」 for automated cautionary messages and mixes 합쇼체 「죄송합니다」 into a 해요체 error (SEED-2). "해요체 everywhere" is not what SEED does.
- H2 Active voice. SEED-9 puts passive first when it conveys meaning better, and NIKL-14 calls the 「이해됩니다」 passive grammatical. Samsung's fix for blame (ONE-8) is an object-as-subject sentence. The common ground is rejecting 이중피동 (NIKL-13) and 「-되다」 / 「-시키다」 padding (NIKL-12), not every passive.
- H3 Positive framing. Samsung KR (SAM-4) says 「할 수 없습니다」 is fine when it comes with a fix; SEED prefers positive (SEED-8) but its own Do lines use 「~할 수 없어요」 (SEED-1, SEED-2). Everyone rejects the double negative (SEED-21) and the hedge-style disclaimer (ONE-1).
- H4 No noun+noun. SEED makes field labels, select items and banner titles nouns (SEED-26, SEED-29, SEED-32). NIKL objects to piles of nouns inside a sentence (NIKL-16), which is a different thing. Scope Toss's rule to sentences and button text.
- H5 Warmth. Samsung (SAM-6) warns against friendly casual wording; SEED (SEED-17) asks for 「활기차고 친절한」. Both are valid brand choices; Samsung's argument is the stronger fit for a site that handles money or identity.
- H6 Apology. The Watch guide bans "Sorry/Please/Thanks" (WAT-3); SEED's recommended error opens with 「죄송합니다」 (SEED-2). I did not check what Toss does here.
- H7 Spacing and ranges. SEED writes 「예약중」 closed (SEED-15) and uses hyphen ranges (SEED-36); NIKL standard is spaced and ~ (NIKL-20).

## I. Category finder

- Endings, register: SAM-6, SAM-7, SAM-8, SEED-3, SEED-10, SEED-17, NIKL-19, WOO-4
- Voice, active/passive: ONE-8, WAT-2, SEED-9, SEED-11, NIKL-1, NIKL-12, NIKL-13, NIKL-14
- 조사, 연결어미: NIKL-3, NIKL-4, NIKL-21
- Word choice and 번역투: SEED-1, SEED-6, SEED-7, SEED-11, SEED-30, NIKL-5 to NIKL-11, NIKL-15 to NIKL-18, NIKL-22, YOG-1
- Disclaimers, fake qualifiers: ONE-1, SAM-2, SAM-3, ONE-4
- Numbers, dates, units: SEED-5, SEED-34, SEED-35, NIKL-20, WOO-1, WAT-7, NPAY-3
- Punctuation, spacing: SEED-14, SEED-15, SEED-16, SEED-22, SEED-36, SEED-37, NIKL-20
- Buttons and CTAs: SEED-7, SEED-16, SEED-19, SEED-23, SEED-24
- Errors: SAM-4, ONE-1, ONE-7, SEED-2, SEED-12, SEED-20, SEED-27, SEED-31, SEED-33
- Empty states: SEED-31, WAT-6, ONE-9
- Dialogs: SAM-10, ONE-2, ONE-6, SEED-24, SEED-25
- Form labels and forms: SAM-9, SEED-26, SEED-27, SEED-28, SEED-29, SEED-30, WOO-5
- English or loanwords kept as is: SAM-5, SEED-6, NIKL-23, SEED-35 (km, Wi-Fi style units), WAT-7

## J. What the sources do not say (gaps, so nobody invents rules)

- No source in this set says "buttons must be verbs, not nouns". SEED-19 says to name the action; SEED-23 prefers specific 되돌리기 over 취소/확인; SEED-24's dialog samples use 취소/확인.
- 해당, 진행하다, 수행하다: no source flags them. NIKL keeps 「해당 전자 우편」 (pp.50-51) and 「직접 진행할 예정」 (pp.40-41). Only 「진행 중에 있다」 (NIKL-11) and SEED's 「해당 없음」 label (SEED-30) are flagged. 수행하다 did not appear in any flagged example.
- "Invented jargon": SEED-1, SEED-6, SEED-7, SAM-5 and YOG-1 give the test (would a user say it, would they have to look it up), not a word list.
- No 해요체-vs-합쇼체 policy table exists in Samsung's Korean article. It states a position (SAM-7), not a ruleset.
- SEED's alert-dialog copy guide is in a private Notion; Samsung's One UI Do/Don't examples are images.

## K. Sources, retrieved 2026-12-04

Read in full (Firecrawl scrape, or curl for the markdown source):
- Samsung Design KR article, 2022-11-29: https://design.samsung.com/kr/contents/ux-writing/ (English: https://design.samsung.com/global/contents/ux-writing/)
- One UI writing: https://developer.samsung.com/one-ui/writing/simple-and-human.html, https://developer.samsung.com/one-ui/writing/empowering.html (undated)
- One UI Watch (Tizen, discontinued): https://developer.samsung.com/one-ui-watch-tizen/writing-style.html
- Daangn SEED: https://seed-design.io/foundations/writing (2026-07-20), https://seed-design.io/foundations/voice-and-tone (2026-08-21), https://seed-design.io/llms/foundations/international-design.txt, and /llms/components/{action-button, alert-dialog, dialog, field, select, snackbar, result-section, callout, page-banner}.txt, /llms/patterns/loading.txt
- NIKL 한눈에 알아보는 공공언어 바로 쓰기 (개정판, registered 2022-12-26): https://www.korean.go.kr/front/etcData/etcDataView.do?mn_id=&etc_seq=699&pageIndex=1
- NIKL 온라인가나다: qna_seq=327439 (2026-02-19) and qna_seq=332768 (2026-06-25); NIKL blog https://blog.naver.com/areumkor/223985421218 (2025)
- Woowahan tech blog https://techblog.woowahan.com/23836/ (2025-11-11); 배민 B컷 https://bcut.baemin.com/6287/ (2023-11-09)
- Yogiyo tech blog (2021-10-08) and Brunch https://brunch.co.kr/@kellypoly/65 (2022-02-02; third-party)
- 뉴스사천 https://www.news4000.com/news/articleView.html?idxno=36119 (2020-11-10; secondary)
- NAVER Pay Medium post (2023-01-06): direct fetch returned 403 and the Firecrawl copy was an error page, so it was read through a text proxy (r.jina.ai); the guide's detail is in images I could not read.

Could not reach or read:
- NAVER Pay's detailed guide content (images only) and any NAVER first-party public writing guide (searches on design.naver.com, d2.naver.com and others returned nothing).
- A public Baemin writing guide (none found); the Baemin posts are interview or tooling stories.
- SEED's Alert Dialog UX Writing Notion document (linked, not public).
- One UI's Do/Don't example images (the text pages carry the rules but not the example strings).
- NIKL 「쉬운 공문서 쓰기 길잡이」 (etc_seq=700), 「필수 개선 행정용어 100개」 (inside the PDF but not extracted), and the full 일본어 투 50 list (partly used).
- Samsung Newsroom Korean posts about Galaxy UI wording: no relevant article surfaced in search.
