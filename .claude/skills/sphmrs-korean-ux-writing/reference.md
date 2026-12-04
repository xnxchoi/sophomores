# Reference: look it up, don't reason about it

Facts and formats. Where the checker script can enforce a line, it should, so this file never has to compete with judgement.

## Glossary (one term per concept)
| Concept | Korean | Not |
|---|---|---|
| ticket | 입장권 | 티켓 (except inside a brand or product name) |
| event | 행사 | 이벤트 |
| check-in / checked in | 입장 확인 / 입장 완료 | 체크인 |
| guest package | 게스트 혜택 | |
| ride (Part I → Part II) | 교통편 | 이동 혜택 |
| privacy policy | 개인정보 처리방침 | |
| consent to collect and use personal data | 개인정보 수집·이용 동의 | 개인정보 처리방침 동의 (a different legal thing) |
| ending a payment attempt | 종료 | 취소, 환불 |
| membership products | the product's name, or 멤버십 | "coins" in any language (owner) |
| phone number | 휴대폰 번호 | 전화번호 for a mobile; 인증한 전화번호 |
| name | 이름 | 사용자명, 참가자 식별 정보 |

If a glossary term sounds unnatural in a sentence, keep it and flag it. Don't swap in a synonym.

## Names and English
- **Never translated (ours, or brands):**
  - Sophomores, Signet, The Hideaway, LOSTINSEOUL, Unlock, Editions;
  - Toss, KakaoPay, NaverPay, Polygon, Base, Apple Wallet, Google Wallet;
  - the teaser chapter titles.
- **Generic destinations follow Toss and Apple:** 설정, 계정, 홈 (owner, 4 Dec, superseding the English Account/Settings/Home of 2 Dec).
- **Functional labels are Korean:** 일반, 보안, 알림, 메뉴, 주문 내역.
- **Deliberately bilingual:** 「Language / 언어」, so someone who can't read the current language can still find the switch.
- **Don't add "Sophomores"** where the page already says it. Keep it in tab titles, in emails, and wherever it is the subject (owner).
- **Loanwords use the standard spelling:** 패스키, 로그인, 이메일, 휴대폰.

## Buttons
- **Name the action:** 주문 내역 보기, 다시 결제하기, Apple Wallet에 등록하기 (owner).
- **Bare 확인 or 다음** only for a plain "continue" with one button (Toss H4, H9). Otherwise name the action.
- **Dismissing a dialog or sheet:** 닫기, not 취소 (Toss H5).
  - 취소하기 is for really cancelling something: 주문 취소하기.
- **Declining an offer** costs nothing, so don't frame it as a loss: 다음에 할게요, 괜찮아요 (Toss E6).
- **One form per screen:** don't mix -하기 buttons with noun buttons (Toss H3).
- **The button predicts the next screen** and doesn't repeat a value already shown (Toss H1).

## Surfaces
- **Form field:**
  - the label is a noun;
  - the placeholder is an example, not an instruction;
  - helper text appears only for a real constraint;
  - validation says how to fix the problem: 3글자 이상 입력해주세요.
- **Empty state:** what isn't here yet, plus the next step, with no filler. Toss has no rule here; this is our default.
- **Toast:** short, 3–5 seconds. Anything that needs a reason and a fix goes in a dialog (Toss I3).
- **Disabled action:** the disabled look carries the meaning. Add a reason only if the person can do something about it (owner, 29 Nov).
- **Payload and editorial content** belongs to its owner. Don't rewrite it from the catalogue.

## Numbers, dates, money
- **Numbers and units:**
  - Arabic numerals;
  - units attached to the number: 4잔, 1장, 3일;
  - money as 35,000원.
- **Dates and times:**
  - dates as 12월 4일(목), with the year only when it isn't this year: 2027년 1월 3일;
  - times as 오후 3시 or 15:00;
  - write 한국 시간, not "KST".
- **Placeholders followed by a particle:** build the sentence so the particle doesn't depend on the variable's last sound. Put a noun after the variable (「{name}님」), use a parenthesis (「입장권({ticket})」), or restructure.

## Punctuation and spacing
- **Periods:**
  - none on titles, labels, buttons or statuses;
  - a period on every body sentence and toast (Toss B10).
- **Quote a button or menu name** with ‘ ’: ‘내 게스트 혜택 받기’를 눌러주세요.
- **Use … for anything in progress:** 저장하고 있어요….
- **No exclamation marks** except in a greeting.
- **해주세요 is written attached**, as Toss writes it in every example (B6). Both forms are standard; we follow Toss. Other spacing follows 한글 맞춤법: 할 수 있어요, 안 돼요.
- **되어요 → 돼요** everywhere (Toss B4).

## Catalogue mechanics
- `messages/ko.json` mirrors `messages/en.json`: the same keys in the same order. An empty Korean value shows English. Never write "" over existing Korean.
- ICU placeholders and tags stay byte-identical: `{name}`, `{count, plural, …}`, `<link>…</link>`. Plural and select bodies must stay valid ICU.
- Deleting a key means deleting the element that renders it too, and the key in both files.
- Work in batches. A Sonnet reviewer loads this skill (owner). Then run `.tmp/sweep-check.ts`.

## Waiting on the owner (leave as is)
- **Themed navigation names:** Navigation.idea, firstNight, people, invitation, loop, talk, light.
- **Staff vs Concierge:** Common.role, Common.staff, Auth.staffBadge.
- **Loading and retry wording:** Common.loading, Common.status, InlineRetry.retry, InlineRetry.retrying.
- **회원가입:** Navigation.signup, MemberAuth.signUp.
- **로그인 vs "Sign in" in titles.**
