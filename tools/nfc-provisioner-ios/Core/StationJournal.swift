// The phone station's journal and setup history as pure functions: no files, no Keychain.
// A journal line that does not match its typed shape is an error. Nothing is skipped.
import Foundation

/// One journal line, typed. The fields are exactly those journalLine writes.
public struct JournalRecord: Equatable {
    public let time: String
    public let cardRef: String
    public let uidHex: String
    public let epoch: Int
    public let rootId: String
    public let step: ProvisionStep
}

func isLowerHex(_ value: String, length: Int) -> Bool {
    value.count == length && value.allSatisfy { "0123456789abcdef".contains($0) }
}

/// Parses every journal line. Any line that is not the typed shape throws, so a damaged journal refuses writes.
public func parseJournal(_ journal: Data) throws -> [JournalRecord] {
    var records: [JournalRecord] = []
    for (index, line) in journal.split(separator: UInt8(ascii: "\n")).enumerated() {
        guard let object = try? JSONSerialization.jsonObject(with: Data(line)) as? [String: Any],
              object.count == 6,
              let time = object["time"] as? String, !time.isEmpty,
              let cardRef = object["cardRef"] as? String, isCardRef(cardRef),
              let uidHex = object["uidHex"] as? String, isLowerHex(uidHex, length: 14),
              let epoch = object["epoch"] as? Int, (1...255).contains(epoch),
              let rootId = object["rootId"] as? String, isLowerHex(rootId, length: 16),
              let stepName = object["step"] as? String, let step = ProvisionStep(rawValue: stepName) else {
            throw NFCCoreError.bundle("journal line \(index + 1) is malformed")
        }
        records.append(JournalRecord(time: time, cardRef: cardRef, uidHex: uidHex, epoch: epoch, rootId: rootId, step: step))
    }
    return records
}

/// The ref and setup-root id a UID's card resumes with. Every record for that UID must agree; a disagreement throws.
public func journalResume(uidHex: String, in records: [JournalRecord]) throws -> (cardRef: String, rootId: String)? {
    let mine = records.filter { $0.uidHex == uidHex }
    guard let first = mine.first else { return nil }
    guard mine.allSatisfy({ $0.cardRef == first.cardRef && $0.rootId == first.rootId }) else {
        throw NFCCoreError.bundle("journal disagrees about one card")
    }
    return (first.cardRef, first.rootId)
}

/// The setup history: written when the setup key is created or restored, and when a backup is sealed. It holds the
/// nonsecret setup-root id and whether a sealed setup-key backup was made on this phone.
public func historyJSON(rootId: String, backupSealed: Bool) throws -> Data {
    guard isLowerHex(rootId, length: 16) else { throw NFCCoreError.bundle("setup root id") }
    return try JSONSerialization.data(withJSONObject: ["format": "sph-nfc-history/v1", "setupRootId": rootId,
                                                       "backupSealed": backupSealed], options: [.sortedKeys])
}

/// Parses the setup history. Anything but the exact shape throws.
public func parseHistory(_ data: Data) throws -> (rootId: String, backupSealed: Bool) {
    guard let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
          object.count == 3,
          object["format"] as? String == "sph-nfc-history/v1",
          let rootId = object["setupRootId"] as? String,
          isLowerHex(rootId, length: 16),
          let sealed = object["backupSealed"] as? Bool else {
        throw NFCCoreError.bundle("setup history malformed")
    }
    return (rootId, sealed)
}
