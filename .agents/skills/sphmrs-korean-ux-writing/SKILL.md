---
name: sphmrs-korean-ux-writing
description: Use when writing, translating, reviewing or fixing any Korean interface copy for Sophomores (messages/ko.json, Payload interface-copy entries, emails, admin labels). The project's Korean UX writing foundation: owner rules first, then the rules Toss, Kakao, Samsung, SEED (Daangn) and 국립국어원 agree on, then Toss. Each rule has a check and a bad→good pair.
---

# Korean UX writing (Sophomores)

Owner, 4 Dec 2026, verbatim: "There is a general lack of direction; research best-practice cases (e.g. Toss, some of Samsung and Kakao) to establish the foundation of UX writing". This skill is that foundation.

## Read before you write
1. Read `FOUNDATION.md` in this folder in full the first time in a session.
   - § 0 is the owner-confirmed diagnosis: the seven ways our Korean goes wrong. Read it first.
   - § 1 has rule 0 (delete filler first) and the ten rules that fix most failures.
   - § 3 has every rule, with its check and example.
   - § 4 lists the defaults the owner can override.
   - § 5 is the per-string checklist.
2. For copy in `messages/*.json`, also load `sphmrs-catalogue-copy-pass` for the catalogue mechanics: the mirror, ICU and routing.
3. The `source-*.md` files are the research behind it, with URLs. Check one when a rule's basis matters.

## Precedence
- **Owner rules** come first: `docs/owner-rules.md` § Content & copy, AGENTS.md's Korean policy, and the owner rules listed in FOUNDATION § 2. A later owner rule beats an earlier one.
- **Consensus rules** come next: those at least two of the sources state.
- **Toss** comes after that.
- **Other single sources** come last.
- Agent picks marked "default" stand until the owner rules on them. Say so when you rely on one.

## The failures this exists to stop
These are the owner's complaints from 4 Dec:
- disclaimers and 사족 such as 「…하지 않아요」 / 「…보장하지 않아요」 / 「…아니에요」;
- noun piles joined with 및;
- invented jargon such as 참가자 식별 정보;
- qualifiers that imply a contrast that doesn't exist (인증한 전화번호);
- padding lists;
- "Sophomores" where the page already says it;
- stiff officialese;
- bare-noun action buttons (취소, where 취소하기 is right).

Read every string aloud: would a person say this to someone doing this task?

## Applying it
- First ask whether the line should exist at all (FOUNDATION § 1, rule 0). A blurb that restates its heading, a "choose X" beside the control, mood text, screen narration or a preview caveat is deleted in both languages, together with the element that renders it, not reworded. Owner, 4 Dec: "이에요 was NOT the fucking problem./ Delete this shit. English too".
- Change only what breaks a rule. A string that already reads well stays.
- Keep ICU placeholders and tags byte-identical.
- When you remove a disclaimer or padding from Korean, fix the English the same way, so the two say the same thing.
- Describe only what the screen shows. When a field or control is unclear, check the component source.
- Never present an [INF] example from FOUNDATION as owner-approved copy.
