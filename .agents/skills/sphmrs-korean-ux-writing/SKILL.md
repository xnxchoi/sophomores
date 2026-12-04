---
name: sphmrs-korean-ux-writing
description: Use when writing, translating, reviewing or fixing any Korean interface copy for Sophomores (messages/ko.json, Payload interface-copy entries, emails, admin labels), and when an English string is being written that will need Korean. The project's Korean UX writing method: Toss as the reference for Korean copy, the owner-confirmed diagnosis of what goes wrong, six principles, a register guide and a lookup reference.
---

# Korean UX writing (Sophomores)

**Reference point.** Owner, 4 Dec 2026, a rule of thumb, not hard enforcement: "we refer to Apple and TOS for anything UX or UI, especially in copywriting."
- Toss is the reference for Korean copy; Apple for UI and layout.
- Their practice outweighs an owner preference unless he explicitly names the brand he is departing from.
- When Toss disagrees with this file, Toss wins. Say so in your report.

**Global and project copies.** The general method is also installed globally as `korean-ux-writing` (`~/.claude/skills`, `~/.codex/skills`) for every project. This project copy is the same method plus the Sophomores glossary, names and owner decisions, and it wins here.

## What goes wrong (owner-confirmed diagnosis)
Our Korean fails in one way that shows up seven ways. It is written from the English text and a rulebook, instead of from what the screen must say and how much weight the moment carries.
1. Sentences built on the English sentence: noun piles, 의/에 대한 chains, subjects Korean drops, passives.
2. Endings chosen by a blanket rule instead of by surface and moment.
3. Lines nobody needs: blurbs restating the heading, "choose X" beside the control, narration, disclaimers.
4. Surface fixes: rewording a line that should be deleted, and find-and-replace rules applied without judgement.
5. Dictionary words instead of the words people say.
6. The system's order instead of the reader's.
7. Instructions that read like a manual, not like a person showing you.

## Working order, for every string
1. **Should it exist?** If the reader could act without it and wouldn't be misled, delete it. Delete the English too, along with the element that renders it.
2. **Is the English right?** If it is padded, convoluted or in system order, fix the English first. Korean and English must say the same thing.
3. **Compose the Korean** from what the screen must tell this person now. Write it as a Toss writer would, then compare it with the English for meaning only.
4. **Choose the ending** by surface and moment: see `register.md`.
5. **Choose the words** people actually say, and check the glossary and names in `reference.md`.
6. **Read it aloud.** Would Toss ship this sentence on this screen?
7. **Run the checker** (`node --import tsx .tmp/sweep-check.ts <source.json> <out.json>`) for ICU, placeholders and register slips. Mechanics live in the script and in `reference.md`, not in your head.

## Six principles

**1. Compose; don't translate.** The English states the intent; it is not a template. Korean puts the point last, drops obvious subjects and prefers verbs to nouns. A sentence that follows the English clause by clause reads translated even when every word is right.
✗ 이 행사에서 사용할 Part I 음료 4잔과 Part I → Part II 이동 혜택이 계정에 있어요.
✓ 이 행사에서 Part I 음료 4잔과 Part II로 가는 교통편을 받을 수 있어요.

**2. Delete before you reword.** This is the owner's sharpest correction: "이에요 was NOT the fucking problem. Delete this shit. English too."
- These lines go:
  - a line that restates its heading;
  - "choose X" beside the control;
  - narration of the screen;
  - a description of a setting that can't change;
  - a preview caveat;
  - what something doesn't do.
- Keep a negative only when it changes what someone expects about their money, data or access: a test payment won't be charged; an address isn't saved.

✗ 언어와 화면 표시 설정이에요. (under the heading 일반) → ✓ *(deleted)*

**3. Same logic, reader's order.** Keep what the English means and its cause and effect. Owner rule: "Do X to Y" becomes 「Y하려면 X해주세요」. Tell it in the order the reader needs: what they get or must do, not how the mechanism works. If the English itself is in system order, fix it first; the Korean then keeps the logic of the fixed English.
✗ 게스트가 직접 가입과 인증을 마치고 초대를 등록하면 … 혜택을 받아요.
✓ 게스트가 가입하고 초대를 수락하면 Part I 음료 4잔과 Part II로 가는 교통편도 받아요.

**4. The ending follows the surface and the moment,** not one register per audience.
- Labels, tabs, statuses and buttons carry no sentence ending.
- Nearly everything that is a sentence is in 해요체. Toss writes even its errors and its own faults that way.
- 합니다 is for documents.

Decide with `register.md`. It works from whole screens, because register only makes sense across a screen.

**5. The words people say.** Prefer the everyday word to the Sino-Korean or dictionary one, and unpack noun stacks into verbs. Toss examples: 납부 기간 → 내는 날, 조회 → 보기, 차감돼요 → 빠져요. Never invent a term, and don't translate brand or product names.
✗ 참가자 식별 정보 / 이동 혜택 / 자리표시 → ✓ 이름 / 교통편 / 빈 이미지 채우기

**6. Talk like a person showing you.**
- Instructions name the real control or gesture and ask. They don't command, and they don't narrate the system.
- Prefer 「~할 수 있어요」 to 「~해야 해요」.
- Errors say what happened (who did what) and what to do. Give the fix a button where possible.

✗ 메시지 앱을 직접 열어 아래 번호로 인증 문구를 발송하세요.
✓ 아래 문구를 그대로 보내주세요.

## Files
- `register.md`: endings by surface and moment, with whole-screen examples. Read it before choosing any ending.
- `reference.md`: glossary, names and brands, buttons, numbers, dates, punctuation, spacing and catalogue mechanics. Look things up there; don't rely on memory.
- `research/`: the research behind this skill. It covers Toss, Kakao, Samsung, SEED and NIKL with sources, plus the first foundation, which is superseded. Check a source when a rule's basis matters; it is not the rulebook.

## Reporting
- Name any place where you followed Toss over this file, or over an owner preference he didn't tie to a brand, and say why.
- Never present an example from this skill as owner-approved copy unless it is marked (owner).
