// Offline station only. One card's provisioning over any APDU transport (the simulator in a dry run;
// a reader or phone only after both reviews and the owner's go). Slice plan §5: change every key, the
// administrative key last, verify under the replacement keys before going on.
//
// Every run starts by reading the card's actual state, never from a journal or from how an earlier
// run ended (a lost reply says nothing about whether the card applied a command):
//   key 0 and keys 1-4: authenticate with the factory key, then (only if refused) the derived key;
//   file 02h: its settings (GetFileSettings, MAC-checked) and content: factory settings with a blank file
//   or exactly our link, or our settings with our link mirroring.
// A key that is neither, any other file state, or a card that refuses the link write is quarantined (scripts/nfc-station/STATION.md). Otherwise the journal records the card BEFORE the first
// write, and only the missing steps run. So a run that stops anywhere can be rerun with the same
// root, ref and epoch, and the card finishes in the same state as an uninterrupted run.
import { createHash, randomBytes } from "node:crypto";
import { verifySunTap } from "../../src/lib/nfc/sun-verifier";
import { buildFile02h, deriveCardKey, FILE_02H_LENGTH, KEY_SLOTS, PICC_OFFSET, SDM_MAC_OFFSET, SUN_PROFILE, type KeySlot } from "./layout";
import {
  additionalFrame, changeAuthKey, changeFactoryKey, changeFileSettings, ev2FirstFinish, ev2FirstPart1, ev2FirstPart2,
  FACTORY_FILE02_SETTINGS, FACTORY_KEY, file02SettingsAnswer, getFileSettings, getVersion, isoReadBinary, isoUpdateBinary, NDEF_FILE_NO, sdmFileSettings, selectNdefApplication,
  selectNdefFile, SW_MORE, SW_NATIVE_OK, SW_OK, type Response, type Session, type SdmProfile, type Transmit,
} from "./protocol";

/** Read free; write, read-write and change need key 0. Meta-read key 1, file-read key 2, counter retrieval key 0. */
export const STATION_SDM_PROFILE: SdmProfile = {
  read: 0xe, write: KEY_SLOTS.admin, readWrite: KEY_SLOTS.admin, change: KEY_SLOTS.admin,
  metaRead: KEY_SLOTS.metaRead, fileRead: KEY_SLOTS.fileRead, ctrRet: KEY_SLOTS.admin,
  piccDataOffset: PICC_OFFSET, macInputOffset: PICC_OFFSET, macOffset: SDM_MAC_OFFSET,
};

const SW_AUTH_ERROR = 0x91ae;
const SW_AUTH_DELAY = 0x91ad;
const SW_SECURITY = 0x6982;

export type Step =
  | "identify" | "state" | "journal" | "write-ndef" | "file-settings"
  | "key-1" | "key-2" | "key-3" | "key-4" | "sun-readback" | "key-0" | "key-0-check";

/** Durable per-card recovery inputs; written before the first write command. No key bytes. */
export type JournalEntry = Readonly<{ cardRef: string; uidHex: string; epoch: number; rootId: string; step: Step }>;

/**
 * A nonsecret identifier of the setup root (a truncated hash under its own label). It goes in every journal
 * entry, so a resume can refuse a different setup key before any write. It reveals nothing about the root.
 */
export function setupRootId(root: Uint8Array): string {
  return createHash("sha256").update("sph-nfc-root-id/v1\0").update(root).digest().subarray(0, 8).toString("hex");
}

export type ProvisionResult = Readonly<{
  uid: Buffer;
  /** SDM counter after the station's own readback; the registry stores it as the starting high-water. */
  readbackCounter: number;
  metaKey: Buffer;
  fileKey: Buffer;
  /** Steps this run performed (a resumed run skips what the card already had). */
  steps: readonly Step[];
}>;

/**
 * Fixed reasons only. "stopped": rerun with the same root, ref and epoch. "quarantine": set the card
 * aside and follow scripts/nfc-station/STATION.md; the station will not touch it again.
 */
export class ProvisionAborted extends Error {
  constructor(readonly step: Step, readonly completed: readonly Step[], readonly outcome: "stopped" | "quarantine", reason: string) {
    super(`${outcome} at ${step}: ${reason} (see scripts/nfc-station/STATION.md)`);
  }
}

export type ProvisionInput = Readonly<{
  root: Uint8Array;
  cardRef: string;
  epoch: number;
  transmit: Transmit;
  /** Must resolve only once the entry is durably stored. A rejection stops the run before any write. */
  journal: (entry: JournalEntry) => Promise<void>;
  /** The UID the journal already holds for this ref, when resuming it. Another card on the reader stops the run. */
  expectedUidHex?: string;
  /** The setup-root id the journal holds for this ref. A different root stops the run before any write. */
  expectedRootId?: string;
  randomA?: () => Buffer;
}>;

/** What the card needs, from a positively recognised state only. */
type FileState = { write: boolean; settings: boolean };

export async function provisionCard(input: ProvisionInput): Promise<ProvisionResult> {
  const randomA = input.randomA ?? (() => randomBytes(16));
  const completed: Step[] = [];
  let step: Step = "identify";
  const stop = (reason: string, outcome: "stopped" | "quarantine" = "stopped"): never => {
    throw new ProvisionAborted(step, [...completed], outcome, reason);
  };
  // A transport failure is never read as an answer: the run stops and the next run re-reads the card.
  const send = async (apdu: Buffer): Promise<Response> => {
    try {
      return await input.transmit(apdu);
    } catch {
      return stop("no answer from the card");
    }
  };
  const expect = async (apdu: Buffer, sw: number) => {
    const response = await send(apdu);
    if (response.sw !== sw) stop(`status ${response.sw.toString(16).padStart(4, "0").toUpperCase()}`);
    return response.data;
  };
  /** One EV2First attempt: a session, "refused" on a clean 91AE, otherwise a stop. */
  const attempt = async (keyNo: number, key: Uint8Array): Promise<Session | "refused"> => {
    await expect(selectNdefApplication(), SW_OK);
    const part1 = await send(ev2FirstPart1(keyNo));
    if (part1.sw === SW_AUTH_DELAY) stop("card is pausing logins; wait before retrying");
    if (part1.sw !== SW_MORE || part1.data.length !== 16) stop("unclear authentication answer");
    const pending = ev2FirstPart2(key, part1.data, randomA());
    const answer = await send(pending.apdu);
    if (answer.sw === SW_AUTH_ERROR) return "refused";
    if (answer.sw === SW_AUTH_DELAY) stop("card is pausing logins; wait before retrying");
    if (answer.sw !== SW_NATIVE_OK) stop("unclear authentication answer");
    return ev2FirstFinish(key, pending, answer.data) ?? stop("card proof did not verify");
  };
  const authenticate = async (keyNo: number, key: Uint8Array) => {
    const session = await attempt(keyNo, key);
    return session === "refused" ? stop("key refused") : session;
  };
  const run = async (command: Buffer, session: Session, endsSession = false) => {
    const response = await send(command);
    try {
      session.acceptResponse(response, endsSession);
    } catch {
      stop("card refused or MAC mismatch");
    }
  };
  const done = async (name: Step) => {
    completed.push(name);
    if (journalReady) await record(name);
  };

  // 1. identify
  await expect(selectNdefApplication(), SW_OK);
  const frames: Buffer[] = [];
  let response = await send(getVersion());
  while (response.sw === SW_MORE && frames.length < 2) {
    frames.push(response.data);
    response = await send(additionalFrame());
  }
  if (response.sw !== SW_NATIVE_OK) stop("GetVersion status");
  frames.push(response.data);
  const uid = identify(frames) ?? stop("not an NTAG 424 DNA");
  if (input.expectedRootId !== undefined && input.expectedRootId !== setupRootId(input.root)) {
    stop("the setup key is not the one this card was started with");
  }
  if (input.expectedUidHex !== undefined && input.expectedUidHex !== uid.toString("hex")) {
    stop("the card on the reader is not the card this ref was started on");
  }
  const key = (slot: KeySlot) => deriveCardKey(input.root, uid, slot, input.epoch);
  let journalReady = false;
  const record = async (name: Step) => {
    try {
      await input.journal({ cardRef: input.cardRef, uidHex: uid.toString("hex"), epoch: input.epoch, rootId: setupRootId(input.root), step: name });
    } catch {
      stop("journal not recorded");
    }
  };
  await done("identify");

  // 2. state, read from the card. Factory first, so a fresh card sees no failed login.
  step = "state";
  const probeSession = async (slot: KeySlot): Promise<["factory" | "derived", Session]> => {
    const factory = await attempt(slot, FACTORY_KEY);
    if (factory !== "refused") return ["factory", factory];
    const derived = await attempt(slot, key(slot));
    if (derived !== "refused") return ["derived", derived];
    return stop(`key ${slot} holds an unknown value`, "quarantine");
  };
  const probe = async (slot: KeySlot) => (await probeSession(slot))[0];
  const [admin, adminProbe] = await probeSession(KEY_SLOTS.admin);
  const adminKey = admin === "factory" ? FACTORY_KEY : key(KEY_SLOTS.admin);
  // The configured settings, read over the admin session (MAC-checked), not inferred from the file's text.
  const settingsAnswer = await send(getFileSettings(adminProbe, NDEF_FILE_NO));
  let settings: Buffer;
  try {
    settings = adminProbe.acceptDataResponse(settingsAnswer);
  } catch {
    return stop("file settings answer did not verify");
  }
  const file = await readFileState(input.cardRef, settings);
  const others = new Map<KeySlot, "factory" | "derived">();
  for (const slot of [KEY_SLOTS.metaRead, KEY_SLOTS.fileRead, KEY_SLOTS.spare3, KEY_SLOTS.spare4] as const) {
    others.set(slot, await probe(slot));
  }
  await done("state");

  // 3. journal before the first write; a failure here means nothing is written
  step = "journal";
  await record("journal");
  journalReady = true;
  completed.push("journal");

  // 4. NDEF file, then SDM settings, then keys 1-4: only what the card is missing
  if (file.write) {
    step = "write-ndef";
    await expect(selectNdefApplication(), SW_OK);
    await expect(selectNdefFile(), SW_OK);
    const write = await send(isoUpdateBinary(buildFile02h(input.cardRef)));
    if (write.sw === SW_SECURITY) stop("card refuses the link write", "quarantine");
    if (write.sw !== SW_OK) stop("link write status");
    await done(step);
  }
  const pendingKeys = [...others].filter(([, state]) => state === "factory").map(([slot]) => slot);
  if (file.settings || pendingKeys.length > 0) {
    const session = await authenticate(KEY_SLOTS.admin, adminKey);
    if (file.settings) {
      step = "file-settings";
      await run(changeFileSettings(session, NDEF_FILE_NO, sdmFileSettings(STATION_SDM_PROFILE)), session);
      await done(step);
    }
    for (const slot of pendingKeys) {
      step = `key-${slot}` as Step;
      await run(changeFactoryKey(session, slot, key(slot), input.epoch), session);
      await done(step);
    }
  }

  // 5. SUN readback through the server's own verifier, before the admin key changes
  step = "sun-readback";
  await expect(selectNdefApplication(), SW_OK);
  await expect(selectNdefFile(), SW_OK);
  const read = await expect(isoReadBinary(FILE_02H_LENGTH), SW_OK);
  if (read.length !== FILE_02H_LENGTH) stop("readback length");
  const proof = verifySunTap(`https://${read.toString("ascii", 7)}`, {
    cardRef: input.cardRef, profile: SUN_PROFILE, epochId: "station-readback", status: "active", lastReadCounter: null,
    metaReadKey: key(KEY_SLOTS.metaRead), fileReadKey: key(KEY_SLOTS.fileRead), matchesUid: (candidate) => candidate.equals(uid),
  }) ?? stop("SUN readback did not verify");
  await done(step);

  // 6. administrative key last, then prove access under it
  if (admin === "factory") {
    step = "key-0";
    const session = await authenticate(KEY_SLOTS.admin, FACTORY_KEY);
    await run(changeAuthKey(session, KEY_SLOTS.admin, key(KEY_SLOTS.admin), input.epoch), session, true);
    await done(step);
  }
  step = "key-0-check";
  await authenticate(KEY_SLOTS.admin, key(KEY_SLOTS.admin));
  await done(step);

  return { uid, readbackCounter: proof.counter, metaKey: key(KEY_SLOTS.metaRead), fileKey: key(KEY_SLOTS.fileRead), steps: completed };

  /**
   * Classifies file 02h from the configured settings plus its unauthenticated content. Only these states go on:
   * factory settings with a blank file (all zero) or exactly our link; our settings with our link mirroring.
   * Anything else (someone else's payload, other settings) is quarantined before any write.
   */
  async function readFileState(cardRef: string, settings: Buffer): Promise<FileState> {
    await expect(selectNdefApplication(), SW_OK);
    await expect(selectNdefFile(), SW_OK);
    const bytes = await expect(isoReadBinary(FILE_02H_LENGTH), SW_OK);
    if (bytes.length !== FILE_02H_LENGTH) stop("file read length");
    const template = buildFile02h(cardRef);
    if (settings.equals(FACTORY_FILE02_SETTINGS)) {
      if (bytes.every((byte) => byte === 0)) return { write: true, settings: true };
      if (bytes.equals(template)) return { write: false, settings: true };
      return stop("file 02h holds a payload that is not blank and not this card's link", "quarantine");
    }
    if (settings.equals(file02SettingsAnswer(sdmFileSettings(STATION_SDM_PROFILE)))) {
      const masked = Buffer.from(bytes);
      let hex = true;
      for (const [offset, length] of [[PICC_OFFSET, 32], [SDM_MAC_OFFSET, 16]] as const) {
        hex &&= /^[0-9A-F]+$/.test(bytes.toString("ascii", offset, offset + length));
        template.copy(masked, offset, offset, offset + length);
      }
      if (hex && masked.equals(template)) return { write: false, settings: false };
      return stop("file 02h has our settings but not this card's link", "quarantine");
    }
    return stop("file 02h settings are neither factory nor ours", "quarantine");
  }
}

/** [A] Table 12-13 p25-26 / [D] Table 56: vendor 04, type 04, hardware major 30h; UID is the first 7 production bytes. */
export function identify(frames: readonly Buffer[]): Buffer | null {
  if (frames.length !== 3 || frames[0].length !== 7 || frames[1].length !== 7) return null;
  if (frames[2].length !== 14 && frames[2].length !== 15) return null;
  if (frames[0][0] !== 0x04 || frames[0][1] !== 0x04 || frames[0][3] !== 0x30) return null;
  return Buffer.from(frames[2].subarray(0, 7));
}
