# NFC station: stopped runs and quarantine

The station writes keys onto blank NTAG 424 DNA cards (`provision.ts`). Nothing is
written to a real card until both reviews pass and the owner gives the go.

## Before the first write

Every run first reads the card itself: chip type, then key 0 and keys 1-4 (factory key
first, the derived key only if the card refuses it), then file 02h (our link for this
ref, with or without SDM mirroring). Only then is the card recorded in the journal:
ref, UID, epoch and step, with no key bytes. If the journal can't be written, nothing
is written to the card.

## A run that stopped

The message says `stopped at <step>`. The card is in a known-good partial state, or the
station could not tell (no answer, a lost reply, a MAC mismatch). A lost reply proves
nothing about whether the card applied the command, so the station never guesses from
it.

Rerun with the same root, ref and epoch (the journal has them). The rerun reads the
card again and does only what is missing. The simulator proves this for a stop at
every command, both with the reply lost after the card applied it and with the command
never delivered (`tests/nfc/station-vectors.test.ts`, test 17).

A rerun costs at most one refused login per key that was already changed. If the card
answers that it is pausing logins (`91AD`), stop and wait; don't retry in a loop.

## Quarantine

The message says `quarantine at <step>`. The station will not touch the card again:

- a key holds neither the factory value nor this card's derived value;
- file 02h holds another card's link;
- the card refuses the link write while our link isn't on it.

Put the card in the quarantine box with a label (UID from the journal, date, reason).
Don't register it, don't bundle it, and don't try other roots or epochs on it. A
quarantined card is discarded unless the owner decides otherwise. No recovery path
changes a non-factory key: no NXP example covers it, so it isn't in the station.

## A torn journal line

A crash in the middle of a journal append leaves an unterminated last line. The next write run on the phone
repairs it before anything else: the torn bytes move to `journal-torn-<uuid>.bin` in the station's custody folder,
and the journal keeps its complete lines. Nothing needs to be done by hand, and nothing is restored or deleted from
the server side.

Why this is safe: the journal line is synced before the card's first write, so an unfinished line means no card
write began for that step. The card is re-read on its next run, and the run resumes from its own journal ref.

The quarantine file is kept, excluded from device backups, and holds journal fields only (no key bytes). Do not paste
its contents into a chat or a ticket. A complete journal line that does not parse is not repaired: the phone refuses
writes until the owner looks at it, because that is not a crash shape.
