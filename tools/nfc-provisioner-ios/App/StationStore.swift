// The phone station's storage (custody: deployment/NFC-ENABLEMENT.md, "Custody summary").
// - Setup key: 16 random bytes in the Keychain, this device only, never synced, available only with a passcode.
//   Created once. A key is never created again once any setup history exists, because a new key would orphan every
//   card already set up with the old one. If the key is missing but history exists, the only way back is restore.
// - Journal: one JSON line per card step, synced before the card's first write. Unreadable means refuse, never empty.
// - Batch: provisioned cards with their two verifier keys until exported and acknowledged. Unreadable means refuse.
// All custody files sit in a folder excluded from device backups. Only sealed exports leave the phone.
import CryptoKit
import Foundation
import Security

enum StationStoreError: Error, Equatable {
    case keychain(OSStatus)
    case noSetupKey
    case lostSetupKey          // history exists but the key is gone: restore from a sealed backup, never create
    case badSetupKey
    case alreadyHasSetupKey
    case batchFull
    case unreadable(String)    // a custody file exists but cannot be read or parsed
    case notWritable
    case revisionChanged       // the batch changed after it was sealed: clearing it would drop a card
    case backupRejected
    case backupMismatch       // the backup's setup key is not the one this phone's history was started with
    case unavailableState     // custody is unclear: do nothing
}

/// What the phone knows about its setup key. Only `absent` (with no history) allows creating one.
enum CustodyState: Equatable {
    case absent        // first run: no key, no history
    case present
    case lost          // history exists, key missing
    case unavailable   // Keychain or history cannot be read: do nothing
}

final class StationStore {
    static let shared = StationStore()

    private let service = "co.sophomores.nfc-station"
    private let account = "setup-root-v1"
    private let directory: URL
    /// Serialises every mutation of the custody files (write, export, clear, restore), so no two run at once.
    private let lock = NSLock()

    private init() {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        directory = base.appendingPathComponent("NFCStation", isDirectory: true)
        try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true,
                                                 attributes: [.protectionKey: FileProtectionType.complete])
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        var folder = directory
        try? folder.setResourceValues(values)
    }

    private var journalURL: URL { directory.appendingPathComponent("journal.jsonl") }
    private var batchURL: URL { directory.appendingPathComponent("batch.json") }
    private var historyURL: URL { directory.appendingPathComponent("history.json") }

    // MARK: setup key

    private var keyQuery: [String: Any] {
        [kSecClass as String: kSecClassGenericPassword,
         kSecAttrService as String: service,
         kSecAttrAccount as String: account,
         kSecAttrSynchronizable as String: false]
    }

    private var hasHistory: Bool {
        FileManager.default.fileExists(atPath: historyURL.path)
            || FileManager.default.fileExists(atPath: journalURL.path)
            || FileManager.default.fileExists(atPath: batchURL.path)
    }

    /// Reads the Keychain and the history. Anything other than a clean answer is `unavailable`, never `absent`.
    func custody() -> CustodyState {
        var query = keyQuery
        query[kSecReturnData as String] = true
        var item: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &item)
        switch status {
        case errSecSuccess:
            return (item as? Data)?.count == 16 ? .present : .unavailable
        case errSecItemNotFound:
            return hasHistory ? .lost : .absent
        default:
            return .unavailable
        }
    }

    func setupKey() throws -> [UInt8] {
        var query = keyQuery
        query[kSecReturnData as String] = true
        var item: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &item)
        if status == errSecItemNotFound { throw hasHistory ? StationStoreError.lostSetupKey : StationStoreError.noSetupKey }
        guard status == errSecSuccess else { throw StationStoreError.keychain(status) }
        guard let data = item as? Data, data.count == 16 else { throw StationStoreError.badSetupKey }
        return [UInt8](data)
    }

    /// First setup only. Refused if the key exists, if any history exists, or if the state is unclear.
    func createSetupKey() throws {
        lock.lock(); defer { lock.unlock() }
        let state = custody()
        guard state == .absent else {
            throw state == .present ? StationStoreError.alreadyHasSetupKey : StationStoreError.lostSetupKey
        }
        try writeProbe()
        var item = keyQuery
        item[kSecValueData as String] = Data(try randomBytes(16))
        item[kSecAttrAccessible as String] = kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly
        let status = SecItemAdd(item as CFDictionary, nil)
        guard status == errSecSuccess else { throw StationStoreError.keychain(status) }
        do {
            try writeHistory()
        } catch {
            // Without the history marker the key would look like a first run next time. Remove it again.
            SecItemDelete(keyQuery as CFDictionary)
            throw error
        }
    }

    /// The offline backup of the setup key, sealed with the owner's passphrase. Only this data leaves the phone.
    func sealedSetupKeyBackup(passphrase: String) throws -> Data {
        try sealBundle(json: try rootBackupJSON(root: try setupKey()), passphrase: passphrase)
    }

    /// Restores the setup key from a sealed backup. Allowed only when no key is on the phone: on a lost key, or on a
    /// replacement phone with no history. Never overwrites a key. If the phone has a journal, the backup's setup root
    /// must match every journal entry, so a backup for another setup key is refused.
    func restoreSetupKey(fromSealed sealed: Data, passphrase: String) throws {
        lock.lock(); defer { lock.unlock() }
        let state = custody()
        guard state == .lost || state == .absent else {
            throw state == .present ? StationStoreError.alreadyHasSetupKey : StationStoreError.unavailableState
        }
        guard let plain = try? openBundle(sealed: sealed, passphrase: passphrase),
              let root = try? parseRootBackup(plain), root.count == 16 else {
            throw StationStoreError.backupRejected
        }
        try repairTornJournalTail()
        if FileManager.default.fileExists(atPath: journalURL.path) {
            guard let data = try? Data(contentsOf: journalURL), let ids = journalRootIds(data) else {
                throw StationStoreError.unreadable("journal")
            }
            guard ids.allSatisfy({ $0 == setupRootId(root: root) }) else { throw StationStoreError.backupMismatch }
        }
        var item = keyQuery
        item[kSecValueData as String] = Data(root)
        item[kSecAttrAccessible as String] = kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly
        let status = SecItemAdd(item as CFDictionary, nil)
        guard status == errSecSuccess else { throw StationStoreError.keychain(status) }
    }

    /// Repairs a torn final journal line left by a crash mid-append. The torn bytes go to a quarantine file, and the
    /// journal keeps its complete lines. No card write followed an unfinished append, so the card's state is re-read on
    /// its next run. Called under the lock. Complete lines that fail to parse are not repaired: they still refuse.
    private func repairTornJournalTail() throws {
        guard FileManager.default.fileExists(atPath: journalURL.path) else { return }
        guard let data = try? Data(contentsOf: journalURL) else { throw StationStoreError.unreadable("journal") }
        let (complete, torn) = splitTornJournalTail(data)
        guard !torn.isEmpty else { return }
        let quarantine = directory.appendingPathComponent("journal-torn-\(UUID().uuidString).bin")
        try torn.write(to: quarantine, options: [.atomic, .completeFileProtection])
        excludeFromBackup(quarantine)
        try complete.write(to: journalURL, options: [.atomic, .completeFileProtection])
        excludeFromBackup(journalURL)
    }

    /// Every setup-root id in the journal. nil when any line cannot be parsed or lacks one.
    private func journalRootIds(_ data: Data) -> Set<String>? {
        var ids = Set<String>()
        for line in data.split(separator: UInt8(ascii: "\n")) {
            guard let object = try? JSONSerialization.jsonObject(with: Data(line)) as? [String: Any],
                  let rootId = object["rootId"] as? String else { return nil }
            ids.insert(rootId)
        }
        return ids
    }

    // MARK: journal

    /// Appends one step and syncs it. A throw means the step was not recorded and the caller must not write.
    func appendJournal(_ entry: JournalEntry) throws {
        lock.lock(); defer { lock.unlock() }
        let line = journalLine(entry, at: Date())
        if !FileManager.default.fileExists(atPath: journalURL.path) {
            guard FileManager.default.createFile(atPath: journalURL.path, contents: nil,
                                                 attributes: [.protectionKey: FileProtectionType.complete]) else {
                throw StationStoreError.notWritable
            }
        }
        let handle = try FileHandle(forWritingTo: journalURL)
        defer { try? handle.close() }
        try handle.seekToEnd()
        try handle.write(contentsOf: line)
        try handle.synchronize()
        excludeFromBackup(journalURL)
        try writeHistory()
    }

    /// The ref and setup-root id this UID was started on. Absent journal means nil; an unreadable one throws.
    func journalRef(forUid uid: [UInt8]) throws -> (cardRef: String, rootId: String)? {
        guard FileManager.default.fileExists(atPath: journalURL.path) else { return nil }
        guard let data = try? Data(contentsOf: journalURL), !journalParseFailed(data) else {
            throw StationStoreError.unreadable("journal")
        }
        return journalCardRef(uidHex: uid.map { String(format: "%02x", $0) }.joined(), in: data)
    }

    // MARK: batch

    /// Absent batch is empty. Unreadable or corrupt batch throws: it is never treated as empty.
    func batch() throws -> [BatchCard] {
        guard FileManager.default.fileExists(atPath: batchURL.path) else { return [] }
        guard let data = try? Data(contentsOf: batchURL),
              let cards = try? JSONDecoder().decode([BatchCard].self, from: data) else {
            throw StationStoreError.unreadable("batch")
        }
        return cards
    }

    /// A fingerprint of the batch's exact bytes. Clearing requires the revision that was sealed and acknowledged.
    func batchRevision() throws -> String {
        guard FileManager.default.fileExists(atPath: batchURL.path) else { return "empty" }
        guard let data = try? Data(contentsOf: batchURL) else { throw StationStoreError.unreadable("batch") }
        return SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined()
    }

    /// Checks that the custody folder accepts writes and the batch reads, before any card is written. Fails closed.
    func preflight() throws {
        lock.lock(); defer { lock.unlock() }
        try repairTornJournalTail()
        _ = try batch()
        try writeProbe()
    }

    /// Adds or replaces a card. Refuses a full batch before writing anything, and serialises with every other change.
    func addToBatch(_ card: BatchCard) throws {
        lock.lock(); defer { lock.unlock() }
        var cards = try batch().filter { $0.ref != card.ref }
        guard cards.count < maxCardsPerBatch else { throw StationStoreError.batchFull }
        cards.append(card)
        try JSONEncoder().encode(cards).write(to: batchURL, options: [.atomic, .completeFileProtection])
        excludeFromBackup(batchURL)
        try writeHistory()
    }

    /// Seals the batch for the ops host and returns its revision. The plaintext batch stays until acknowledged.
    func sealedBatch(passphrase: String) throws -> (data: Data, name: String, revision: String) {
        lock.lock(); defer { lock.unlock() }
        let cards = try batch()
        let revision = try batchRevision()
        let name = "station-\(Int(Date().timeIntervalSince1970)).sealed"
        let sealed = try sealBundle(json: try bundleJSON(batch: name, cards: cards), passphrase: passphrase)
        return (sealed, name, revision)
    }

    /// Writes a sealed file where the share sheet can reach it. Only sealed data is ever written for sharing.
    func exportFile(_ sealed: Data, name: String) throws -> URL {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(name)
        try sealed.write(to: url, options: [.atomic, .completeFileProtection])
        return url
    }

    /// Removes the plaintext keys from the phone. Only the revision the owner acknowledged can be cleared.
    func clearBatch(acknowledgedRevision: String) throws {
        lock.lock(); defer { lock.unlock() }
        guard try batchRevision() == acknowledgedRevision else { throw StationStoreError.revisionChanged }
        if FileManager.default.fileExists(atPath: batchURL.path) {
            try FileManager.default.removeItem(at: batchURL)
        }
    }

    // MARK: helpers

    private func writeHistory() throws {
        let data = try JSONSerialization.data(withJSONObject: ["setupStarted": true])
        try data.write(to: historyURL, options: [.atomic, .completeFileProtection])
        excludeFromBackup(historyURL)
    }

    /// The folder flag in init does not reach files created inside it, so each custody file is marked itself.
    private func excludeFromBackup(_ url: URL) {
        var file = url
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try? file.setResourceValues(values)
    }

    private func writeProbe() throws {
        let probe = directory.appendingPathComponent(".probe")
        do {
            try Data().write(to: probe, options: [.atomic])
            try FileManager.default.removeItem(at: probe)
        } catch {
            throw StationStoreError.notWritable
        }
    }

    private func journalParseFailed(_ data: Data) -> Bool {
        data.split(separator: UInt8(ascii: "\n")).contains { (try? JSONSerialization.jsonObject(with: Data($0))) == nil }
    }
}
