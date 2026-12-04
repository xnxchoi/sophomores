# Kakao family: Korean UX writing practice (research for Sophomores ko foundation)

Retrieved 2026-12-04. Scope: Kakao, KakaoBank, KakaoPay, Kakao Style, Kakao Enterprise.

## Summary (10 lines)

1. Headline: no Kakao-family company publishes a product-UI writing guide comparable to Toss's. KakaoPay has an internal 커뮤니케이션가이드 (named on a writer's LinkedIn), not public. Nothing public exists for Kakao Style or Kakao Enterprise.
2. What is public and Kakao-owned: a partner-facing commerce voice-and-tone guide (Kakao Makers), UI rules for chat-message blocks (Kakao i docs, operated by dk techin), button-label rules (Kakao Login, Kakao Sync) and developer-docs notation.
3. The Makers guide is the richest primary source, but it governs product-description copy, so it maps to /shop detail pages, not to buttons, errors or toasts.
4. Everything about KakaoBank and KakaoPay UI wording comes from outside writers (Joo Jun 2017/2021; a 2021 column by an agency head). Treat it as observed practice or opinion, not Kakao policy.
5. Register differs from Toss: Makers says 「합쇼체가 표준, 해요체는 예외」, though its own good examples mix 합쇼체 with 「-죠」 and 「-세요」. KakaoBank's 2017 popups were 합쇼체.
6. Buttons differ from Toss: Kakao Work requires 「짧은 명사형 단어」 (「일정 확인」, 「참석 여부 설정」); Kakao Login is a noun (「카카오 로그인」); Kakao Sync is a verb (「카카오로 시작하기」). Kakao is internally inconsistent, and the noun rule is scoped to chat-message blocks.
7. Jargon differs from Toss: an outside reading of KakaoBank is that it kept established Sino-Korean financial terms, used them sparingly and explained them in place, instead of rewriting them into native Korean.
8. Agrees with Toss: active over passive, positive endings (「뒤지지 않습니다」 to 「뛰어납니다」), cut filler (「가능하다」, 「만나보세요」), avoid translationese (「을 통해」).
9. No Kakao source found for: toasts, empty states, form labels and helper text, 「~시겠어요」, 「및」 noun piles, dates and currency formatting, or loanword policy. Errors and dialogs have only third-party material.
10. Counts: 27 primary rules (Kakao-owned documents; 2 are heading-level only, P8 and P27; P23 to P26 are developer-docs or chat-block rules), 9 secondary observations (outside writers), 4 sources reviewed that yielded no rule.

## How to read this file

- Strength is the source's own verb, in parentheses. 「할 수 없습니다」 / 「해서는 안 됩니다」 = MUST NOT. Stated policy 「~합니다」 = SHOULD. 「지양합니다」 / 「주의합니다」 = AVOID. 「바람직하다」 = SHOULD, secondary. Outside-writer opinion is labelled OPINION.
- Tags: **[P]** Kakao-owned primary. **[S]** secondary (outside writer, dated). **[inferred]** my inference, not stated by any source.
- Source keys (full URLs in the Sources section):
  - **MK** = Kakao Makers voice-and-tone PDF. Page numbers are the printed page numbers. Pages 12 to 16 and 21 to 24 were read from rendered page images; pages 17 to 20 and 25 were not rendered, so rules from them are heading-level only.
  - **KW** = Kakao Work block-kit UX guide (docs.kakaoi.ai).
  - **KL** = Kakao Login design guide. **KS** = Kakao Sync design guide. **KN** = Kakao Developers notation guide (developer docs only).
  - **JJ1 to JJ4** = Joo Jun, brunch posts on KakaoBank (author states he has no tie to KakaoBank). **FP** = 2021 fpost column.
- Scope warnings: MK covers product-description copy written by partners. KW covers bot messages inside Kakao Work. KN covers developer documentation. None of them is a general app-UI guide.

## Where Kakao differs from Toss (put first on purpose)

| Topic | Toss (as given) | Kakao evidence |
|---|---|---|
| Register | 해요체 everywhere | MK: 「합쇼체가 표준, 해요체는 예외」 (P1); MK's own good examples mix 합쇼체 with 「-죠」, 「-세요」. JJ3: KakaoBank 2017 popup in 합쇼체 (「안내해 드릴 사항이 있습니다」). |
| Button form | verb form | KW: 「짧은 명사형 단어」 (P19). KL: 「카카오 로그인」 (noun). KS: 「카카오로 시작하기」 (verb). FP (unconfirmed): action verbs 「연결하기」, 「보내기」, 「신청하기」, 「구독하기」 over OK. JJ3: calls 「확인」 ambiguous; prefers 「닫기」 / 「공지사항 보기」. Inconsistent; noun rule scoped to chat blocks. |
| noun + noun | avoid | KW examples (「일정 확인」, 「참석 여부 설정」) and 「카카오 로그인」 are noun+noun. Kakao does not forbid it. |
| Jargon | rewrite hard finance words into plain native Korean | JJ4 (OPINION, outside reading of KakaoBank): keep existing financial terms, use fewer, explain in place; rewriting makes text long or like 「북한 문화어」. MK does the opposite for product copy: replace unfamiliar coined terms with a plain description (P12). |
| Active voice | yes | Agrees: MK P16. |
| Positive framing | yes | Agrees: MK P11, with the carve-out that a negative may open a sentence when the product then solves it. |
| ~시겠어요 | avoid | No Kakao source found. |
| Exclamation marks | (not in brief) | MK: AVOID (P2). JJ1: only for urgent warnings (OPINION). |

## Primary rules [P]

### Endings and register
- **P1.** 합쇼체 is the default; 해요체 is the exception, used "partially" for emotive products (fashion, accessories, ready meals), when asking a question, or inviting an action. Quote: 「합쇼체가 표준, 해요체는 예외입니다. 후자는 패션, 잡화, 간편식 등 감성 소구가 필요한 제품을 설명할 때, 질문을 던지거나 청유할 때 부분적으로 사용합니다.」 Strength: stated standard/exception. MK p.14. Note: the guide's own good examples end in 「-죠」, 「-세요」, 「바꿔보세요」, so practice is mixed. Context is product descriptions only.

### Voice
- **P2.** Avoid exclamation marks so the speaker's emotion does not show: 「화자의 감정이 도드라지지 않도록 느낌표 사용을 지양합니다.」 Bad: 「…블라우스만! 혹은 팬츠만! 따로 구매도 가능해요.」 Good rewrite is a plain invitation: 「…세트로 입어보세요. 포멀한 듯 편안한 두 옷을 따로 또 같이 연출할 기회.」 Strength: AVOID (지양합니다). MK p.14.
- **P3.** Introduce the product without exaggeration; do not use hype modifiers or push price. Bad: 「놀라운 가격으로 메이커스에서 먼저 선보입니다.」 Good: 「메이커스 단독 구성으로 선보입니다.」 Note: 「'놀라운'처럼 과장이 목적인 관형어는 사용하지 않습니다」; 「'혜택'이라는 말 대신 '구성'을 사용합니다.」 Strength: AVOID (지양합니다) for the heading; MUST NOT for the hype modifier (사용하지 않습니다). MK p.14 to 15.
- **P4.** Do not use adverbs that force the reader's agreement. Bad: 「명절 선물도 역시 메이커스 프라임.」 Source note: 「'역시'라는 부사에서 공감대를 억지로 만들어내려는 의도가 엿보입니다.」 Strength: stated as a defect in the bad example (policy heading: 신뢰를 강요하지 않습니다). MK p.14. Also covers fake qualifiers of this kind.
- **P5.** Do not compare with other products. Bad: 「반팔 면 티셔츠는 종류별로 이미 너무 많이 가지고 있고, 원마일웨어 맨투맨은 슬슬 지겹죠.」 Source note: it can read as disparagement. Strength: MUST NOT (비교하지 않습니다). MK p.16.
- **P6.** Do not lecture the reader. Bad: 「샤워할 땐 머리를 써야지」 (a pun that reads negatively whatever the intent). Strength: AVOID (지양합니다) readings that can be taken negatively. MK p.24.
- **P7.** Check wording against what customers are reacting to publicly; a factual sentence can still be taken badly. Bad/good: 「…일본 KOYO 사의 14단 기어…」 to 「…세계적으로 인정받는 제조사의 14단 기어…」. Strength: SHOULD (예민하게 감지합니다). MK p.24. Low relevance to Sophomores.
- **P8.** Heading-level only (detail page not read): do not use expressions that exclude ecosystem members; avoid gender-stereotyped wording; avoid greenwashing. Quote: 「생태계 구성원을 배제하는 표현을 쓰지 않습니다. / 젠더 스테레오타입에 갇힌 표현은 피합니다. / 그린 워싱을 지양합니다.」 MK p.13 (contents).

### Word choice
- **P9.** Follow the standard dictionary for spelling and loanword notation, and replace Japanese remnants. Bad: 「린넨」 to 「리넨」; 「통풍이 잘되고 가벼운 아사면으로 만들었습니다.」 Source note: 「'아사'는 삼베를 뜻하는 일본어 표현이죠. 외래어 표현에 유의하되 일본어 잔재는 되도록 순화한 표현을 사용합니다.」 Good: describe the property instead: 「리넨처럼 시원하면서 구김이 덜 가는 팬츠입니다.」 Strength: SHOULD (따릅니다 / 사용합니다). MK p.15.
- **P10.** Use trendy words and stacked compounds conservatively. Bad: 「말랑쫄깃부들 모찌느낌의 원단과 구름솜이…」 (each of 말랑하다, 쫄깃하다, 부들부들하다 is standard; the stacked coinage is not). Good: 「찹쌀떡처럼 말랑하고 부드러운 원단을 구름처럼 폭신한 솜으로 가득 채웠죠.」 Note: 「합성어를 풀어 써도 본래 맥락을 전달할 수 있다면 되도록 그렇게 적습니다. 준말의 경우 작은따옴표, 괄호를 겸할 수 있습니다.」 Strength: SHOULD (보수적으로). MK p.15.
- **P11.** Prefer positive sentence endings; a negative may open the sentence if the product then solves it. Bad: 「더워지는 날씨에 자꾸만 마스크가 달라붙어 유독 숨쉬기가 힘듭니다.」 Good: 「더워지는 날씨, 숨쉬기 편안한 덴탈형 비말 차단 마스크로 바꿔보세요.」 Also: 「'뒤지지 않습니다'와 같은 부정형 말꼬리 대신 '뛰어납니다'와 같은 긍정형 표현으로 갈무리합니다」. Note: 「문제 해결과 결부하지 않는다면 되도록 삼가주세요.」 Strength: SHOULD (되도록). MK p.16. Agrees with Toss.
- **P12.** Replace a coined or foreign-rooted jargon word with a plain description of the feature. Bad: 「마이크로 파우더로 잘게 쪼개진 입자가…커버력도 뒤지지 않습니다」. Good: 「특허받은 초극세 브러시가 피부를 균일하고 부드럽게 메우는 파운데이션입니다.」 Source note: 「'커버(cover)+력(力)'이라는 출처 불명의 조합어를 '피부를 균일하고 부드럽게 메우는'이라는 관형어로 갈음했습니다.」 Strength: SHOULD (stated rewrite). MK p.16. Maps to the owner's "invented jargon".
- **P13.** Avoid translationese: 「'~을(를) 통해', '~에 대해', '~에 의해' 등은 대표적인 번역 투 표현입니다. 문어체처럼 읽히죠.」 Bad: 「…하이드로필릭 코팅을 통해 미세한 수분 입자인 김 서림을 근본적으로 방지합니다.」 Good: 「…코팅으로 김 서림을 차단해 시야를 확보합니다.」 (「을 통해」 to 「으로」; fewer words). Strength: SHOULD (stated as the fix). MK p.21. Covers 조사.

### Concision (filler, duplicates, sentence shape)
- **P14.** Drop words that only take up space: 「'만나보세요', '~할 수 있습니다' 등 문장의 공간만 차지하는 표현에 주의하세요. 가급적 본용언 위주로 표현합니다.」 Bad: 「컬러풀한 캐릭터가 부담스러웠다면, 모노톤의 유니크한 캐릭터로 만나보세요. 화이트와 블랙 중 취향에 맞게 선택할 수 있습니다.」 Good: 「컬러풀한 캐릭터 대신 모노톤의 유니크한 매력을 담았습니다. 화이트와 블랙이 있습니다.」 Also drop the helper verb 「주다」 and swap vague 「가능하다」 for a real verb: 「…숙면이 가능합니다」 to 「…숙면을 돕습니다.」 Strength: AVOID (주의하세요) with a stated rewrite. MK p.21. Maps to "fake qualifiers" and over-explanation.
- **P15.** Avoid duplication and repeated subjects. Bad: 「천안에서 재배한 100% 국산 배를…」 (「천안에서 재배한」 already implies domestic; keep the more specific one); repeating 「맛있다」; 「소지품이 적을 때는…소지품이 많을 때는…」 (subject twice). Good: 「소지품의 양에 따라 단추로 크기를 조절하는 듀얼백인백.」 Strength: AVOID (피합니다). MK p.22. Also covers over-long compound sentences (연결어미 chains).
- **P16.** Active instead of passive. Bad: 「…시원함, 쾌적함도 오래 유지됩니다.」 Good: 「…땀을 잘 흡수하고, 시원함을 오래 유지하죠.」 Also: 「'잊혀져 가는'은 '잊다'에 피동형을 중복으로 적용한 표현」 (double passive). Strength: SHOULD (간결하게 씁니다). MK p.23. Agrees with Toss.
- **P17.** Avoid object-subject causative (「~하게 하다」). Bad: 「상큼한 시트러스 향이 기분을 편안하게 합니다.」 Good: 「상큼한 시트러스 향으로 마음까지 편안해집니다.」 Note: 「사물 대신 고객이 문장의 중심에 오도록 고쳐 썼습니다.」 Strength: AVOID (주의합니다). MK p.23.
- **P18.** Put information in priority order and do not repeat what the detail page already carries. Quote: 「정보의 우선순위를 따져 간결하게 전달합니다.」; 「판매 옵션 관련 내용은 상세페이지에 기재되는 정보인 만큼 중복으로 기재하지 않습니다.」 Strength: SHOULD / MUST NOT (않습니다). MK p.21 and p.14.
- **P27.** Heading-level only (detail pages 17 to 20 not read): 「클리셰를 피합니다」; 「제품이 고객의 문제를 어떻게 해결하는지 드러냅니다」; 「고객이 해당 제품이 필요할 만한 상황을 제안합니다」; 「마감하기 전 고객 입장에서 다시 읽어봅니다」. MK p.12 (contents).

### Buttons and CTA labels
- **P19.** Kakao Work (chat-message buttons): labels are short noun-form words with no ellipsis. Quote: 「버튼명은 말줄임 처리 없이 사용자가 한 눈에 확인이 가능하도록 짧은 명사형 단어로 제공합니다.」 Examples: 「일정 확인」 (in-app detail), 「참석 여부 설정」 (modal action). Strength: SHOULD (stated 정책). KW. Scope: bot message blocks only. This is the noun/noun+noun pattern; Kakao does not state it for app UI at large.
- **P20.** Kakao Work, labels by action type: opening an external app uses the app name plus a movement word (「카카오맵으로 이동」); opening a modal names the main action as a noun. KW. No emoji in button names (「사용하지 않습니다」, MUST NOT). Avoid four or more buttons (「지양합니다」, AVOID). With two or more, the more important one goes on top (SHOULD). KW.
- **P21.** Kakao Login labels: full 「카카오 로그인」 (EN 「Login with Kakao」) or short 「로그인」. When the button must be smaller: 「무리하게 비율을 조정하지 않고 축약형인 [로그인] 버튼을 활용합니다.」 Strength: SHOULD. KL.
- **P22.** Kakao Sync labels: tool plus function, 「카카오로 시작하기」 (EN 「Start with Kakao」), short form 「시작하기」. 「완성형과 축약형 레이블 외의 다른 레이블을 적용할 수 없습니다.」 (MUST NOT). One button serves sign-up and log-in pages or a combined page 「구분 없이」. KS. Relevant for a social-only sign-up button [inferred relevance].
- **P23.** Brackets mark UI names in Kakao's own docs: 「대괄호는 메뉴, 버튼, 설정 항목 명칭을 나타냅니다」, chained with 「>」 for a path (「[앱] > [플랫폼 키]」). Strength: stated notation. KN. Developer docs only.

### Numbers, dates, units (developer docs only; not UI policy)
- **P24.** Units go after the number and name the unit: 「640x640 픽셀」 (size as 가로x세로, unit after); limits as 「(최대: 50자)」; units as 「(단위: 초)」; ranges with a tilde 「1~50 사이의 값」 (「물결표는 이상, 이하의 연속 범위」). Dates are described by a format string such as 「yyyy-MM-dd'T'HH:mm:ss」. Strength: stated notation. KN. Do not treat as site date policy.

### Empty states (docs analog only)
- **P25.** State emptiness explicitly instead of leaving it blank: 「응답 본문이 없는 API는 응답 항목에 표 대신 `응답 본문 없음`을 적습니다. 응답 항목을 생략하면 본문이 없는 것인지 안내가 빠진 것인지 구별할 수 없기 때문입니다.」 Strength: SHOULD (stated). KN. Docs only; the reasoning (blank is ambiguous) is [inferred] transferable to UI empty states.

### Links
- **P26.** One link per text block: 「한 개의 Text Block에 링크를 두 개 이상 포함하지 않습니다.」 Strength: MUST NOT (않습니다). KW. Chat-message block only.

## Secondary observations [S] (outside writers; observed practice or opinion)

- **S1.** KakaoBank 2017 sign-up gave only the action needed now, about two sentences per screen, and no marketing text on the first screen. Quote: 「…'지금. 이 순간. 바로. 여기'에서 해야 하는 행동만 매 화면 당 2 문장 내외로 제공한다」. OPINION/observation. JJ1.
- **S2.** Finance apps pile on defensive labels to avoid blame; KakaoBank cut them. Quote: 「모든 금융 앱은 기본적으로 자신의 책임을 회피하기 위해 잡다한 레이블을 화면에 추가하려고 하는 습성을 갖고 있다」. JJ4 adds: KakaoBank moved difficult terms and defensive disclaimers "한 뎁스 안쪽으로" or omitted them. Maps directly to the owner's "disclaimers" failure. OPINION. JJ1, JJ4.
- **S3.** The writer's reading of KakaoBank's strategy: 「안 쓰는 게 아니라 적게 쓰고, 소화 가능할 만큼 나눠서 쓴다.」 It kept existing Sino-Korean financial terms and mixed in plain everyday words to explain them. Different from Toss. OPINION (2021, about the 2017 launch). JJ4.
- **S4.** Exclamation marks only when failure is likely (ID-card capture warning 「밝은 배경! 빛 반사!」): 「요컨대 느낌표는 위급한 순간에만 써야 한다.」 OPINION; consistent with MK P2. JJ1.
- **S5.** KakaoBank spaces words per 맞춤법 (「계좌 이름 변경」) but keeps established compounds (「계좌번호」). The writer's advice: sibling menu items should not all start with the same word; make them distinguishable (「통장 설정 / 이름 변경 / 색상 변경 / 계좌번호 복사」); spacing helps readability except on tabs and buttons. OPINION. JJ2.
- **S6.** What the product calls the user sets tone, register and label volume; KakaoBank greeted users by their own chosen name. Quote: 「Labeling system에서 사용자를 뭐라고 부르는지는 정말 중요하다.」 OPINION. JJ2.
- **S7.** Notice popup critique (KakaoBank 2017, which used 합쇼체: 「…안내해 드릴 사항이 있습니다. 공지사항을 꼭 확인해 주세요.」): one message per popup; a title must carry the key topic, not 「안내 말씀드립니다」; buttons 「다시 보지 않기 / 확인」 should be 「닫기 / 공지사항 보기」 because 「확인」 is ambiguous when the function is Close ("보다 구체적인 서술성 명사를 command 버튼 레이블로"). Button weight: left (negative) < right (positive); with three stacked buttons, bottom < middle < top. OPINION. JJ3. This is the only Kakao-adjacent dialog material.
- **S8.** Column attributing four principles to KakaoPay by a heading only (**unconfirmed that KakaoPay wrote them**; author is an agency head): Concise, Clear, Consistent, Numeric. Content: shortest text possible, 「두 단어로 줄여도 의미에 문제가 생기지 않는다면, 두 단어가 이상적이다」; no double negatives, emphasise with design instead; replace neutral OK/Submit with action words (「연결하기」, 「보내기/신청하기」, 「구독하기」); avoid jargon, especially in errors; one term per function (「장바구니」 vs 「카트」); always numerals for countables (「열 번」 vs 「10번」). Error example: bad 「시스템 오류(코드 # 2234): 인증 오류가 발생했습니다.」 to 「잘못된 비밀번호를 입력했습니다. 비밀번호를 다시 입력해주세요.」 Strength: 「바람직하다」 (SHOULD, secondary). Caveat: the model error line blames the user and uses 합쇼체; do not adopt it as a model. The only Kakao-attributed error example found. FP.
- **S9.** KakaoPay UX writer's stated goal: 「너무 자연스러워서 사용자가 좋다고 인지조차 못하는 글이면 좋겠어요.」 A goal, not a rule. Relayed via brunch (1dayliterature/529). The source names the writer; the quote is secondhand.

## Categories with no Kakao source (do not fill with generic advice)

- **Toasts:** no Kakao source found.
- **Empty states:** only P25 (docs analog).
- **Form labels and helper text:** no Kakao source found. [inferred] The only hints are KW "short noun-form" labels and S8 on "one term per function".
- **Errors:** only S8 (unconfirmed attribution, user-blaming model line). No Kakao-owned rule.
- **Dialogs:** only S7 (outside critique of a 2017 popup).
- **When to keep English words:** no stated policy. Observed: Kakao's own Korean button labels use the loanword 「로그인」 (KL), and the English variants are separate strings (「Login with Kakao」). [inferred] The loanword is the norm; English is kept only for product names. MK P9 covers loanword spelling (「리넨」 per 표준국어대사전), not when to keep English.
- **~시겠어요, 및 noun piles:** no Kakao source found. MK P14/P15 argue for cutting filler and duplication generally, but nothing addresses 「및」 or noun stacking specifically.
- **Date, currency, number format in UI:** only KN (developer docs) and S8's rule of numerals for countables.

## Mapping to the owner's six failure modes (my mapping, not a Kakao statement)

- **Disclaimers (「…하지 않아요」, 「보장하지 않아요」):** S2 (defensive-label habit; KakaoBank moved them one level deeper or dropped them), P11 (positive endings).
- **Noun piles with 및 and bare-noun buttons:** no support for removing 「및」. For buttons, Kakao is the counterexample (P19, P21), not support.
- **Invented jargon:** P12 (replace coined 「커버력」/「마이크로 파우더」 with a plain description), P10 (stacked coinages).
- **Fake qualifiers:** P4 (「역시」), P3 (「놀라운」), P14 (「가능하다」 to 「돕다」, drop 「주다」).
- **Stiff officialese:** P13 (「을 통해」, 「에 대해」, 「에 의해」 as translationese), P16 (passives), P17 (「~하게 하다」).
- **Over-explained translation feel:** P14, P15, S1.

## Sources (retrieved 2026-12-04)

Reached and used:
- MK Kakao Makers voice-and-tone guideline (40-page PDF; text layer is garbled, so pages were rendered and read as images): https://t1.kakaocdn.net/makers_smith/static/web/partner/writing-guidelines.pdf
- KW Kakao Work block-kit UX guide, Kakao i docs operated by dk techin (read via direct fetch): https://docs.kakaoi.ai/kakao_work/blockkit/uxguide/
- KL Kakao Login design guide: https://developers.kakao.com/docs/ko/kakaologin/design-guide
- KS Kakao Sync design guide: https://developers.kakao.com/docs/ko/kakaosync/design-guide
- KN Kakao Developers notation guide: https://developers.kakao.com/docs/ko/documentation-guideline/notation
- JJ1 https://brunch.co.kr/@joojun/45 (2017-08-01); JJ2 https://brunch.co.kr/@joojun/47 (2017-08-03); JJ3 https://brunch.co.kr/@joojun/51 (2017-08-08); JJ4 https://brunch.co.kr/@joojun/100 (2021-04-26). Author is an outside UX writer who states he has no tie to KakaoBank.
- FP "UX Writing 사용자 지향적 글쓰기라는 과제" (2021-04-26), https://fpost.co.kr/board/bbs/board.php?bo_table=fsp50&wr_id=4. The scraper returned 403; a plain curl with a browser user agent returned the page. Attribution to KakaoPay is a heading only.
- Brunch 1dayliterature/529 (quote of a KakaoPay UX writer): https://brunch.co.kr/@1dayliterature/529

Reviewed, no rule taken:
- Kakao Alimtalk template review guide (legal criteria for informational messages, no voice rules): https://kakaobusiness.gitbook.io/main/ad/infotalk/audit
- Yozm IT, 「디자이너의 단어 선택: 카카오의 운영정책 변경을 중심으로」 (hate-speech policy; no UX-writing rules): https://yozm.wishket.com/magazine/detail/708/
- KakaoBank Brand Identity Guidelines V2.0 (visual identity only; no voice content): https://www.kakaobank.com/static/etc/logo/KakaoBank_BrandIdentityGuidelines_V2.0.pdf
- Woowa tech blog on UX-writing tooling (mentions Kakao's Khaiii analyzer only; not a Kakao guide): https://techblog.woowahan.com/23836/

Not reached, not found, or not read:
- KakaoPay internal 커뮤니케이션가이드 (named on the writer's LinkedIn, https://kr.linkedin.com/in/hyunjin-kang-6b325a166): not public.
- Instagram post on KakaoPay microcopy (https://www.instagram.com/p/C3HVZVarRdu/): not scraped.
- if(kakao) UX-writing sessions: searches returned no UX-writing talk (one search returned zero results; others returned only engineering sessions).
- Kakao Style (카카오스타일): only service pages and a partner ad guide found; no UX-writing material.
- Kakao Enterprise: nothing on UI writing; only an AI report PDF mention.
- tech.kakaopay.com UX tag: lists accessibility and skeleton-loading posts, not writing guidance; not read in full. tech.kakaobank.com: searched, nothing on UX writing.
- KCI paper on chatbot UX writing in Toss, KakaoBank and KB (https://koreascience.kr/article/JAKO202523450403737.pdf) and apjcriweb paper (http://apjcriweb.org/content/vol9no9/49.pdf): found, not read.
- MK pages 17 to 20 and 25 (rule 2 and rule 5 detail): not rendered; only their headings are used (P8, P27).
