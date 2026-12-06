// Offline station only. One card's provisioning sequence over any APDU transport (the simulator
// in a dry run; a reader only after both reviews and the owner's go). Order follows the slice plan
// (docs/qa/auth-payment-nfc/inbox/2026-11-21-nfc-slice-plan.md §5): change every key, the
// administrative key last, and verify under the replacement keys before going on.
//
//  1. select, GetVersion: must be an NTAG 424 DNA; read the UID.
//  2. factory check: EV2First on key 0 with the factory key. Nothing is written before this passes.
//  3. write file 02h while its write right is still free (factory: [D] Table 8 p12).
//  4. EV2First key 0 (factory), ChangeFileSettings (SDM on, write needs key 0), ChangeKey 1-4 from factory.
//  5. SUN readback, unauthenticated: the server's own verifier must accept it under keys 1 and 2.
//     Key 0 is still factory here, so a failed readback leaves the card recoverable.
//  6. EV2First key 0 (factory), ChangeKey 0, then EV2First with the new key 0 must succeed.
import { randomBytes } from "node:crypto";
import { verifySunTap } from "../../src/lib/nfc/sun-verifier";
import { buildFile02h, deriveCardKey, FILE_02H_LENGTH, KEY_SLOTS, PICC_OFFSET, SDM_MAC_OFFSET, SUN_PROFILE, type KeySlot } from "./layout";
import {
  additionalFrame, changeAuthKey, changeFactoryKey, changeFileSettings, ev2FirstFinish, ev2FirstPart1, ev2FirstPart2,
  FACTORY_KEY, getVersion, isoReadBinary, isoUpdateBinary, NDEF_FILE_NO, sdmFileSettings, selectNdefApplication,
  selectNdefFile, SW_MORE, SW_NATIVE_OK, SW_OK, type Session, type SdmProfile, type Transmit,
} from "./protocol";

/** Read free; write, read-write and change need key 0. Meta-read key 1, file-read key 2, counter retrieval key 0. */
export const STATION_SDM_PROFILE: SdmProfile = {
  read: 0xe, write: KEY_SLOTS.admin, readWrite: KEY_SLOTS.admin, change: KEY_SLOTS.admin,
  metaRead: KEY_SLOTS.metaRead, fileRead: KEY_SLOTS.fileRead, ctrRet: KEY_SLOTS.admin,
  piccDataOffset: PICC_OFFSET, macInputOffset: PICC_OFFSET, macOffset: SDM_MAC_OFFSET,
};

export type Step =
  | "identify" | "factory-check" | "write-ndef" | "file-settings"
  | "key-1" | "key-2" | "key-3" | "key-4" | "sun-readback" | "key-0" | "key-0-check";

export type ProvisionResult = Readonly<{
  uid: Buffer;
  /** SDM counter after the station's own readback; the registry stores it as the starting high-water. */
  readbackCounter: number;
  metaKey: Buffer;
  fileKey: Buffer;
  steps: readonly Step[];
}>;

/** Fixed messages only. `completed` tells the operator which keys the card now holds. */
export class ProvisionAborted extends Error {
  constructor(readonly step: Step, readonly completed: readonly Step[], reason: string) {
    super(`stopped at ${step}: ${reason}`);
  }
}

export type ProvisionInput = Readonly<{
  root: Uint8Array;
  cardRef: string;
  epoch: number;
  transmit: Transmit;
  randomA?: () => Buffer;
}>;

export async function provisionCard(input: ProvisionInput): Promise<ProvisionResult> {
  const { transmit } = input;
  const randomA = input.randomA ?? (() => randomBytes(16));
  const completed: Step[] = [];
  let step: Step = "identify";
  const stop = (reason: string): never => {
    throw new ProvisionAborted(step, [...completed], reason);
  };
  const expect = async (apdu: Buffer, sw: number) => {
    const response = await transmit(apdu);
    if (response.sw !== sw) stop(`status ${response.sw.toString(16).padStart(4, "0").toUpperCase()}`);
    return response.data;
  };
  const authenticate = async (key: Uint8Array): Promise<Session> => {
    await expect(selectNdefApplication(), SW_OK);
    const encRndB = await expect(ev2FirstPart1(KEY_SLOTS.admin), SW_MORE);
    if (encRndB.length !== 16) stop("authentication layout");
    const pending = ev2FirstPart2(key, encRndB, randomA());
    const answer = await expect(pending.apdu, SW_NATIVE_OK);
    return ev2FirstFinish(key, pending, answer) ?? stop("card proof did not verify");
  };
  const run = async (command: Buffer, session: Session, endsSession = false) => {
    try {
      session.acceptResponse(await transmit(command), endsSession);
    } catch {
      stop("card refused or MAC mismatch");
    }
  };
  const done = (name: Step) => completed.push(name);

  // 1. identify
  await expect(selectNdefApplication(), SW_OK);
  const frames: Buffer[] = [];
  let response = await transmit(getVersion());
  while (response.sw === SW_MORE && frames.length < 2) {
    frames.push(response.data);
    response = await transmit(additionalFrame());
  }
  if (response.sw !== SW_NATIVE_OK) stop("GetVersion status");
  frames.push(response.data);
  const uid = identify(frames) ?? stop("not an NTAG 424 DNA");
  const key = (slot: KeySlot) => deriveCardKey(input.root, uid, slot, input.epoch);
  done("identify");

  // 2. factory check (no write yet)
  step = "factory-check";
  await authenticate(FACTORY_KEY);
  done(step);

  // 3. NDEF file, written while its write right is still free
  step = "write-ndef";
  const file = buildFile02h(input.cardRef);
  await expect(selectNdefApplication(), SW_OK);
  await expect(selectNdefFile(), SW_OK);
  await expect(isoUpdateBinary(file), SW_OK);
  done(step);

  // 4. file settings, then keys 1-4 from factory, in one session
  step = "file-settings";
  const session = await authenticate(FACTORY_KEY);
  await run(changeFileSettings(session, NDEF_FILE_NO, sdmFileSettings(STATION_SDM_PROFILE)), session);
  done(step);
  for (const slot of [KEY_SLOTS.metaRead, KEY_SLOTS.fileRead, KEY_SLOTS.spare3, KEY_SLOTS.spare4] as const) {
    step = `key-${slot}`;
    await run(changeFactoryKey(session, slot, key(slot), input.epoch), session);
    done(step);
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
  done(step);

  // 6. administrative key last, then prove access under it
  step = "key-0";
  const adminSession = await authenticate(FACTORY_KEY);
  await run(changeAuthKey(adminSession, KEY_SLOTS.admin, key(KEY_SLOTS.admin), input.epoch), adminSession, true);
  done(step);
  step = "key-0-check";
  await authenticate(key(KEY_SLOTS.admin));
  done(step);

  return { uid, readbackCounter: proof.counter, metaKey: key(KEY_SLOTS.metaRead), fileKey: key(KEY_SLOTS.fileRead), steps: completed };
}

/** [A] Table 12-13 p25-26 / [D] Table 56: vendor 04, type 04, hardware major 30h; UID is the first 7 production bytes. */
export function identify(frames: readonly Buffer[]): Buffer | null {
  if (frames.length !== 3 || frames[0].length !== 7 || frames[1].length !== 7) return null;
  if (frames[2].length !== 14 && frames[2].length !== 15) return null;
  if (frames[0][0] !== 0x04 || frames[0][1] !== 0x04 || frames[0][3] !== 0x30) return null;
  return Buffer.from(frames[2].subarray(0, 7));
}
