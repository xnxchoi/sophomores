// One card's provisioning sequence. Port of scripts/nfc-station/provision.ts, command for command:
// CoreTests replays the Node station's recorded runs (vector file `stationRuns`) and requires the
// same commands and the same ending. Recovery rules are the Node ones (scripts/nfc-station/STATION.md):
// read the card's real state first (factory then derived key per slot; file 02h template and SDM
// mirroring), record the journal before the first write, do only the missing steps, never read a
// transport or MAC failure as state, quarantine what can't be classified, change key 0 last.
// No CoreNFC import. The app calls this only once both reviews pass and the owner gives the go.
import CryptoKit
import Foundation

public enum ProvisionStep: String, Equatable {
    case identify, state, journal
    case writeNdef = "write-ndef", fileSettings = "file-settings"
    case key1 = "key-1", key2 = "key-2", key3 = "key-3", key4 = "key-4"
    case sunReadback = "sun-readback", key0 = "key-0", key0Check = "key-0-check"

    static func key(_ slot: UInt8) -> ProvisionStep { [.key0, .key1, .key2, .key3, .key4][Int(slot)] }
}

/// Durable per-card recovery inputs, written before the first write command. No key bytes.
public struct JournalEntry: Equatable {
    public let cardRef: String
    public let uidHex: String
    public let epoch: UInt8
    /// Nonsecret id of the setup root (setupRootId); a resume under another root is refused before any write.
    public let rootId: String
    public let step: ProvisionStep
}

/// Nonsecret setup-root id, the same as scripts/nfc-station/provision.ts setupRootId: first 8 bytes of
/// SHA-256 over the label "sph-nfc-root-id/v1" and a NUL byte, then the root.
public func setupRootId(root: [UInt8]) -> String {
    var input = Array("sph-nfc-root-id/v1".utf8) + [0]
    input += root
    return SHA256.hash(data: Data(input)).prefix(8).map { String(format: "%02x", $0) }.joined()
}

public struct ProvisionResult {
    public let uid: [UInt8]
    /// SDM counter after the station's own readback; the registry stores it as the starting high-water.
    public let readbackCounter: Int
    public let metaKey: [UInt8]
    public let fileKey: [UInt8]
    public let steps: [ProvisionStep]
}

/// "stopped": rerun with the same root, ref and epoch. "quarantine": set the card aside (STATION.md).
public struct ProvisionAborted: Error, Equatable {
    public enum Outcome: String { case stopped, quarantine }
    public let step: ProvisionStep
    public let completed: [ProvisionStep]
    public let outcome: Outcome
    public let reason: String
}

enum StationSlot {
    static let admin: UInt8 = 0, metaRead: UInt8 = 1, fileRead: UInt8 = 2
    static let others: [UInt8] = [1, 2, 3, 4]
}

private let swAuthError: UInt16 = 0x91AE
private let swAuthDelay: UInt16 = 0x91AD
private let swSecurity: UInt16 = 0x6982

public func provisionCard(
    root: [UInt8], cardRef: String, epoch: UInt8,
    send: SendAPDU,
    journal: (JournalEntry) async throws -> Void,
    expectedUidHex: String? = nil,
    expectedRootId: String? = nil,
    randomA: () throws -> [UInt8]
) async throws -> ProvisionResult {
    var completed: [ProvisionStep] = []
    var step = ProvisionStep.identify
    let template = try buildFile02h(cardRef: cardRef)

    func stop(_ reason: String, _ outcome: ProvisionAborted.Outcome = .stopped) -> ProvisionAborted {
        ProvisionAborted(step: step, completed: completed, outcome: outcome, reason: reason)
    }
    // A transport failure is never read as an answer: the run stops and the next run re-reads the card.
    func transmit(_ apdu: [UInt8]) async throws -> (data: [UInt8], sw: UInt16) {
        do { return try await send(apdu) } catch { throw stop("no answer from the card") }
    }
    func expect(_ apdu: [UInt8], _ sw: UInt16) async throws -> [UInt8] {
        let response = try await transmit(apdu)
        guard response.sw == sw else { throw stop(String(format: "status %04X", response.sw)) }
        return response.data
    }
    /// One EV2First attempt: a session, nil on a clean 91AE, otherwise a stop.
    func attempt(_ keyNo: UInt8, _ key: [UInt8]) async throws -> NtagSession? {
        _ = try await expect(Ntag424.selectApplication, Ntag424.swOK)
        let part1 = try await transmit(Ntag424.authenticateEV2FirstPart1(keyNo: keyNo))
        if part1.sw == swAuthDelay { throw stop("card is pausing logins; wait before retrying") }
        guard part1.sw == Ntag424.swMoreFrames, part1.data.count == 16 else { throw stop("unclear authentication answer") }
        let rndA = try randomA()
        let part2 = try ev2FirstPart2(key: key, encryptedRndB: part1.data, rndA: rndA)
        let answer = try await transmit(part2.apdu)
        if answer.sw == swAuthError { return nil }
        if answer.sw == swAuthDelay { throw stop("card is pausing logins; wait before retrying") }
        guard answer.sw == Ntag424.swNativeOK,
              let session = try ev2FirstSession(key: key, encryptedRndB: part1.data, rndA: rndA, response: answer.data)
        else { throw stop("card proof did not verify") }
        return session
    }
    func authenticate(_ keyNo: UInt8, _ key: [UInt8]) async throws -> NtagSession {
        guard let session = try await attempt(keyNo, key) else { throw stop("key refused") }
        return session
    }
    func run(_ command: [UInt8], _ session: NtagSession, endsSession: Bool = false) async throws {
        let response = try await transmit(command)
        do { try session.acceptResponse(data: response.data, sw: response.sw, endsSession: endsSession) } catch {
            throw stop("card refused or MAC mismatch")
        }
    }
    /// File 02h from its configured settings plus its content. Only these go on: factory settings with a blank
    /// file or exactly our link; our settings with our link mirroring. Anything else is quarantined before any write.
    func readFileState(settings: [UInt8]) async throws -> (write: Bool, settings: Bool) {
        _ = try await expect(Ntag424.selectApplication, Ntag424.swOK)
        _ = try await expect(NtagFile.selectNdefFile, Ntag424.swOK)
        let bytes = try await expect(try NtagFile.readBinary(length: file02hLength), Ntag424.swOK)
        guard bytes.count == file02hLength else { throw stop("file read length") }
        if settings == factoryFile02Settings {
            if bytes.allSatisfy({ $0 == 0 }) { return (true, true) }
            if bytes == template { return (false, true) }
            throw stop("file 02h holds a payload that is not blank and not this card's link", .quarantine)
        }
        if settings == file02SettingsAnswer(try sdmFileSettings(.station)) {
            if mirrorsAreHex(bytes) && masked(bytes, with: template) == template { return (false, false) }
            throw stop("file 02h has our settings but not this card's link", .quarantine)
        }
        throw stop("file 02h settings are neither factory nor ours", .quarantine)
    }

    // 1. identify
    _ = try await expect(Ntag424.selectApplication, Ntag424.swOK)
    var frames: [[UInt8]] = []
    var reply = try await transmit(Ntag424.getVersion)
    while reply.sw == Ntag424.swMoreFrames, frames.count < 2 {
        frames.append(reply.data)
        reply = try await transmit(Ntag424.additionalFrame)
    }
    guard reply.sw == Ntag424.swNativeOK else { throw stop("GetVersion status") }
    frames.append(reply.data)
    guard let version = try? parseTagVersion(frames), version.isNtag424DNA else { throw stop("not an NTAG 424 DNA") }
    let uid = version.uid
    if let expectedRootId, expectedRootId != setupRootId(root: root) {
        throw stop("the setup key is not the one this card was started with")
    }
    if let expectedUidHex, expectedUidHex != uid.map({ String(format: "%02x", $0) }).joined() {
        throw stop("the card on the reader is not the card this ref was started on")
    }
    func key(_ slot: UInt8) throws -> [UInt8] { try deriveCardKey(root: root, uid: uid, slot: slot, epoch: epoch) }
    var journalReady = false
    func record(_ name: ProvisionStep) async throws {
        let entry = JournalEntry(cardRef: cardRef, uidHex: uid.map { String(format: "%02x", $0) }.joined(), epoch: epoch,
                                 rootId: setupRootId(root: root), step: name)
        do { try await journal(entry) } catch { throw stop("journal not recorded") }
    }
    func done(_ name: ProvisionStep) async throws {
        completed.append(name)
        if journalReady { try await record(name) }
    }
    try await done(.identify)

    // 2. state, read from the card. Factory first, so a fresh card sees no failed login.
    step = .state
    func probeSession(_ slot: UInt8) async throws -> (changed: Bool, session: NtagSession) {
        if let session = try await attempt(slot, Ntag424.factoryKey) { return (false, session) }
        if let session = try await attempt(slot, try key(slot)) { return (true, session) }
        throw stop("key \(slot) holds an unknown value", .quarantine)
    }
    func probe(_ slot: UInt8) async throws -> Bool { try await probeSession(slot).changed } // true: already the derived key
    let (adminChanged, adminProbe) = try await probeSession(StationSlot.admin)
    let adminKey = adminChanged ? try key(StationSlot.admin) : Ntag424.factoryKey
    // The configured settings, read over the admin session (MAC-checked), not inferred from the file's text.
    let settingsAnswer = try await transmit(try getFileSettings(adminProbe, fileNo: NtagFile.ndefFileNo))
    let settings: [UInt8]
    do { settings = try adminProbe.acceptDataResponse(data: settingsAnswer.data, sw: settingsAnswer.sw) } catch {
        throw stop("file settings answer did not verify")
    }
    let file = try await readFileState(settings: settings)
    var pendingKeys: [UInt8] = []
    for slot in StationSlot.others {
        if !(try await probe(slot)) { pendingKeys.append(slot) }
    }
    try await done(.state)

    // 3. journal before the first write; a failure here means nothing is written
    step = .journal
    try await record(.journal)
    journalReady = true
    completed.append(.journal)

    // 4. NDEF file, then SDM settings, then keys 1-4: only what the card is missing
    if file.write {
        step = .writeNdef
        _ = try await expect(Ntag424.selectApplication, Ntag424.swOK)
        _ = try await expect(NtagFile.selectNdefFile, Ntag424.swOK)
        let write = try await transmit(try NtagFile.updateBinary(template))
        if write.sw == swSecurity { throw stop("card refuses the link write", .quarantine) }
        guard write.sw == Ntag424.swOK else { throw stop("link write status") }
        try await done(step)
    }
    if file.settings || !pendingKeys.isEmpty {
        let session = try await authenticate(StationSlot.admin, adminKey)
        if file.settings {
            step = .fileSettings
            try await run(try changeFileSettings(session, fileNo: NtagFile.ndefFileNo, settings: sdmFileSettings(.station)), session)
            try await done(step)
        }
        for slot in pendingKeys {
            step = .key(slot)
            try await run(try changeFactoryKey(session, keyNo: slot, newKey: try key(slot), keyVersion: epoch), session)
            try await done(step)
        }
    }

    // 5. SUN readback, checked the way the server checks it, before the admin key changes
    step = .sunReadback
    _ = try await expect(Ntag424.selectApplication, Ntag424.swOK)
    _ = try await expect(NtagFile.selectNdefFile, Ntag424.swOK)
    let read = try await expect(try NtagFile.readBinary(length: file02hLength), Ntag424.swOK)
    guard let counter = try verifySunReadback(file: read, template: template, uid: uid,
                                              metaKey: try key(StationSlot.metaRead), fileKey: try key(StationSlot.fileRead))
    else { throw stop("SUN readback did not verify") }
    try await done(step)

    // 6. administrative key last, then prove access under it
    if !adminChanged {
        step = .key0
        let session = try await authenticate(StationSlot.admin, Ntag424.factoryKey)
        try await run(try changeAuthKey(session, keyNo: StationSlot.admin, newKey: try key(StationSlot.admin), keyVersion: epoch),
                      session, endsSession: true)
        try await done(step)
    }
    step = .key0Check
    _ = try await authenticate(StationSlot.admin, try key(StationSlot.admin))
    try await done(step)

    return ProvisionResult(uid: uid, readbackCounter: counter, metaKey: try key(StationSlot.metaRead),
                           fileKey: try key(StationSlot.fileRead), steps: completed)
}

private let mirrorRanges = [piccOffset..<(piccOffset + 32), sdmMacOffset..<(sdmMacOffset + 16)]

private func mirrorsAreHex(_ bytes: [UInt8]) -> Bool {
    mirrorRanges.allSatisfy { range in bytes[range].allSatisfy { (0x30...0x39).contains($0) || (0x41...0x46).contains($0) } }
}

private func masked(_ bytes: [UInt8], with template: [UInt8]) -> [UInt8] {
    var out = bytes
    for range in mirrorRanges { out.replaceSubrange(range, with: template[range]) }
    return out
}

private func hexValue(_ ascii: ArraySlice<UInt8>) -> [UInt8]? {
    let chars = Array(ascii)
    guard chars.count % 2 == 0 else { return nil }
    let bytes = stride(from: 0, to: chars.count, by: 2).compactMap { UInt8(String(decoding: chars[$0..<($0 + 2)], as: UTF8.self), radix: 16) }
    return bytes.count * 2 == chars.count ? bytes : nil
}

/// The server's SUN check (src/lib/nfc/sun-verifier.ts) on the station's own readback: the file is our
/// template with uppercase-hex mirrors; PICCData = C7 || UID || counter(LE3) || random under the meta-read
/// key; MAC = truncated CMAC under CMAC(file-read key, 3CC3 0001 0080 || UID || counter) over [53, 91).
/// Returns the counter, or nil.
public func verifySunReadback(file: [UInt8], template: [UInt8], uid: [UInt8], metaKey: [UInt8], fileKey: [UInt8]) throws -> Int? {
    guard file.count == file02hLength, mirrorsAreHex(file), masked(file, with: template) == template,
          let picc = hexValue(file[mirrorRanges[0]]), picc.count == 16,
          let mac = hexValue(file[mirrorRanges[1]]), mac.count == 8 else { return nil }
    let plain = try aesBlockCrypt(key: metaKey, input: picc, encrypt: false, cbcIV: [UInt8](repeating: 0, count: 16))
    guard plain[0] == 0xC7, Array(plain[1..<8]) == uid else { return nil }
    let counterBytes = Array(plain[8..<11])
    let counter = Int(counterBytes[0]) | Int(counterBytes[1]) << 8 | Int(counterBytes[2]) << 16
    let sessionKey = try aesCmac(key: fileKey, message: [0x3C, 0xC3, 0x00, 0x01, 0x00, 0x80] + uid + counterBytes)
    let expected = truncateMac(try aesCmac(key: sessionKey, message: Array(file[piccOffset..<sdmMacOffset])))
    guard zip(expected, mac).reduce(UInt8(0), { $0 | ($1.0 ^ $1.1) }) == 0, counter > 0 else { return nil }
    return counter
}
