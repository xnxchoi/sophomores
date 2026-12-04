# Register: endings by surface and moment

The ending is chosen string by string, from two questions: what kind of surface is this, and what is the reader doing at this moment?

The baseline is Toss's: every in-app sentence is in 해요체, "상황과 맥락을 가리지 않아요". That includes errors, and errors that are our fault. What varies is whether a string is a sentence at all.

## The table

| Surface | Form | Example |
|---|---|---|
| Page or section title, tab, menu item, field label | Noun phrase, no ending, no period | 설정, 언어, 주문 내역, 휴대폰 번호 |
| Status, badge, chip | Short state word | 입장 완료, 취소됨, 사용 가능 |
| Button | Names the action (see `reference.md` § Buttons) | 주문 내역 보기, 다시 결제하기, 닫기 |
| Result or completion headline (the screen after an action) | 해요 sentence, no period (Toss B8: "주문 완료" reads like a notice) | 결제했어요, 결제하지 못했어요 |
| Body text, guidance, helper text that is a sentence | 해요체, with a period | 입장권은 주문 내역에서 볼 수 있어요. |
| Error | 해요체: what happened, then the fix | 결제하지 못했어요. 다른 카드로 다시 결제해주세요. |
| Confirm dialog | Title as a question in ~할까요?; body only for a real consequence; buttons [닫기] [action] | 이 주소를 삭제할까요? |
| Toast | One finished action, active, with a period | 알림을 설정했어요. |
| Request | ~해주세요 | 번호를 다시 입력해주세요. |
| Offer | ~할 수 있어요, not ~해야 해요 | 나중에 바꿀 수 있어요. |
| Question to the user | ~할까요? / ~있나요?, never ~하시겠습니까? | 자동차가 있나요? |
| Push notification | Title as a noun phrase, body as a 해요 sentence (Toss B9) | 입장권 도착 / 내일 행사 입장권이 준비됐어요. |
| Legal document body (terms, privacy policy, consent text) | 합니다: these are documents, not product speech | 이 약관은 서비스 이용에 적용됩니다. |
| Set phrases the owner chose | As chosen | 환영합니다 (owner, 4 Dec) |

## Tie-breaks
- **A string fits two rows** (an error shown on a receipt, for example): decide by what the reader is doing.
  - Using the product: 해요.
  - Scanning: no ending.
  - Reading a document: 합니다.
  - A payment failure on the order page is someone using the product, so it is 해요.
- **Mixing on one screen** is normal between surfaces: a noun title, a 해요 body, a verb button. Inside one block of running text, keep one ending. The exception is a set phrase used as the heading (환영합니다 above a 해요 body).
- **Honorifics.** Drop 시, 께 and 계시다 (Toss: 김토스님께 → 김토스님에게; 가지고 계시나요 → 있나요). Keep the humble verb 드려요 where it fits (5,000원을 드려요).
- **No 합쇼체 in the product**, even for weight or formality: 결제가 완료되었습니다 → 결제했어요. Weight comes from what is said, not from the ending.

## Whole screens

**Language settings** (customer)
- Title 설정; heading 일반; field label 언어; options 한국어 / English.
- After a change, toast: 언어를 한국어로 바꿨어요.
- On failure, inline: 언어를 바꾸지 못했어요. 다시 시도해주세요. Button: 다시 시도하기.
- No blurb under the heading and no "choose your language" line, because the control says it.

**Payment result**
- Success: headline 결제했어요; body 입장권은 주문 내역에서 볼 수 있어요. Button 주문 내역 보기.
- Failure: headline 결제하지 못했어요; body 카드사에서 결제를 승인하지 않았어요. 다른 카드로 다시 결제해주세요. Button 다시 결제하기.
- In test mode, add one line, because it changes what the person expects about their money: 테스트 결제라 실제로 돈이 나가지 않아요.

**Delete dialog**
- Title 이 주소를 삭제할까요?
- Body only if the consequence isn't obvious: 삭제하면 되돌릴 수 없어요.
- Buttons [닫기] [삭제하기]. The left button is 닫기, because 취소 reads as cancelling the task (Toss H5).

**Sign-up complete**
- Heading 환영합니다 (the owner's set phrase); body 가입을 마쳤어요. 이제 입장권을 살 수 있어요.
- Button Editions 둘러보기. Editions is our name, so it stays English.

**Terms page**
- Title 이용약관; body in 합니다: 회사는 … 서비스를 제공합니다.
- The product screens that link to it stay in 해요.

## Staff and admin tools
- Staff sentences use 합니다: they are distinctly more deferential and more formal than product speech (owner, 4 Dec: "the staff copy is distinctly more deferential and more formal. You're right on that.").
- Field labels are nouns. Field help is a short note: 비워 두면 사진을 추가하지 않습니다.
- The rest of this file still applies: no 사족, actor-led errors, the words people say.

## Not settled (agent defaults until the owner decides)
- **Transactional emails:** default 해요 in the body like the app, with greeting and sign-off as set phrases. Toss gives no email rule.
- **Inline loading status:** 불러오는 중… as a label and 불러오고 있어요 as a sentence. Toss gives no rule.
