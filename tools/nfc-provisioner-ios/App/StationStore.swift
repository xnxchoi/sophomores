// The phone station's storage (custody: deployment/NFC-ENABLEMENT.md, "Custody summary").
// - Setup key: 16 random bytes in the Keychain, this device only, never synced, available only with a passcode.
//   Created once. Its setup-root id is recorded in the history, so a restore is checked against it.
// - History: written at create and restore, and when a sealed backup is made. "Absent" is trusted only when the
//   check positively says the file is not there; any error reading custody means unavailable, never absent.
// - Journal and batch: written whole (temp file, fsync, rename, directory fsync). Unreadable or malformed refuses.
// Every custody file is marked excluded from device backups, and the marking is read back and checked.
// Only sealed data leaves the phone.
import CryptoKit
import Darwin
import Foundation

enum StationStoreError: Error, Equatable {
    case keychain(OSStatus)
    case noSetupKey
    case lostSetupKey          // history or journal exists but the key is gone: restore from a sealed backup, never create
    case badSetupKey
    case alreadyHasSetupKey
    case batchFull
    case unreadable(String)    // a custody file exists but cannot be read, parsed, or checked
    case notWritable
    case revisionChanged       // the batch changed after it was sealed: clearing it would drop a card
    case backupRejected
    case backupMismatch        // the backup's setup key is not the one this phone's history was started with
    case unavailableState      // custody is unclear: do nothing
}

/// What the phone knows about its setup key. Only `absent` (with no custody files) allows creating one.
enum CustodyState: Equatable {
    case absent        // first run: no key, no custody files
    case present
    case lost          // custody exists, key missing
    case unavailable   // Keychain or custody files cannot be read or checked: do nothing
}

final class StationStore {
    /// The phone's store: Application Support on the device, and the Keychain for the setup key.
    static let shared = StationStore(
        directory: FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("NFCStation", isDirectory: true),
        vault: KeychainVault())

    private let directory: URL
    private let vault: SetupKeyVault
    /// Sets the backup-exclusion flag on a file or folder. Tests replace it to exercise the failure path.
    typealias ExclusionSetter = (URL) throws -> Void
    /// Reads the backup-exclusion flag back. Tests replace it to exercise the failure path.
    typealias ExclusionCheck = (URL) throws -> Bool
    private let setExclusion: ExclusionSetter
    private let checkExclusion: ExclusionCheck
    /// Serialises every mutation of the custody files (write, export, clear, restore), so no two run at once.
    private let lock = NSLock()

    /// A folder for the custody files and a vault for the setup key. Tests pass a temporary folder and a memory vault.
    init(directory: URL, vault: SetupKeyVault,
         setExclusion: @escaping ExclusionSetter = StationStore.deviceExclusion,
         checkExclusion: @escaping ExclusionCheck = StationStore.deviceExclusionCheck) {
        self.directory = directory
        self.vault = vault
        self.setExclusion = setExclusion
        self.checkExclusion = checkExclusion
        try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true,
                                                 attributes: [.protectionKey: FileProtectionType.complete])
    }

    private var journalURL: URL { directory.appendingPathComponent("journal.jsonl") }
    private var batchURL: URL { directory.appendingPathComponent("batch.json") }
    private var historyURL: URL { directory.appendingPathComponent("history.json") }

    // MARK: positive checks

    /// Whether a custody file is there. A check that cannot be made throws; it is never read as "absent".
    private func exists(_ url: URL) throws -> Bool {
        do {
            _ = try FileManager.default.attributesOfItem(atPath: url.path)
            return true
        } catch {
            if isNoSuchFile(error) { return false }
            throw StationStoreError.unreadable(url.lastPathComponent)
        }
    }

    /// The error for a file that is not there. Anything else (permissions, I/O) is an error, never "absent".
    private func isNoSuchFile(_ error: Error) -> Bool {
        let nsError = error as NSError
        if nsError.domain == NSCocoaErrorDomain {
            return nsError.code == CocoaError.fileNoSuchFile.rawValue || nsError.code == CocoaError.fileReadNoSuchFile.rawValue
        }
        return nsError.domain == NSPOSIXErrorDomain && nsError.code == Int(ENOENT)
    }

    private func anyJournalOrBatch() throws -> Bool {
        let journal = try exists(journalURL)
        let batch = try exists(batchURL)
        return journal || batch
    }

    /// The setup key's bytes, or nil when none is stored. A Keychain error or a malformed item throws.
    private func storedKey() throws -> [UInt8]? {
        try vault.read()
    }

    /// The history, or nil when no history file is there.
    private func readHistory() throws -> (rootId: String, backupSealed: Bool)? {
        guard try exists(historyURL) else { return nil }
        guard let data = try? Data(contentsOf: historyURL) else { throw StationStoreError.unreadable("history") }
        do {
            return try parseHistory(data)
        } catch {
            throw StationStoreError.unreadable("history")
        }
    }

    /// Reads and parses the journal. A missing journal is empty; a malformed line throws.
    private func readJournal() throws -> [JournalRecord] {
        guard try exists(journalURL) else { return [] }
        guard let data = try? Data(contentsOf: journalURL) else { throw StationStoreError.unreadable("journal") }
        return try parseJournalData(data)
    }

    private func parseJournalData(_ data: Data) throws -> [JournalRecord] {
        do {
            return try parseJournal(data)
        } catch {
            throw StationStoreError.unreadable("journal")
        }
    }

    /// Custody state from the Keychain, the history and the custody files together. Any read error is unavailable.
    func custody() -> CustodyState {
        do {
            let key = try storedKey()
            let history = try readHistory()
            let custodyFiles = try anyJournalOrBatch()
            switch (key, history) {
            case let (key?, history?):
                return setupRootId(root: key) == history.rootId ? .present : .unavailable
            case (_?, nil):
                // A key with no history: a reinstalled phone keeps its Keychain key. Only fine without custody files.
                return custodyFiles ? .unavailable : .present
            case (nil, _?):
                return .lost
            case (nil, nil):
                return custodyFiles ? .lost : .absent
            }
        } catch {
            return .unavailable
        }
    }

    func setupKey() throws -> [UInt8] {
        if let key = try storedKey() { return key }
        let history = try readHistory()
        let custodyFiles = try anyJournalOrBatch()
        let error: StationStoreError = (history != nil || custodyFiles) ? .lostSetupKey : .noSetupKey
        throw error
    }

    /// First setup only. Refused if any key or custody file exists, or if the state is unclear.
    func createSetupKey() throws {
        lock.lock(); defer { lock.unlock() }
        try markExcluded(directory)
        let state = custody()
        guard state == .absent else {
            throw state == .present ? StationStoreError.alreadyHasSetupKey : StationStoreError.lostSetupKey
        }
        try writeProbe()
        let root = try randomBytes(16)
        try vault.write(root)
        do {
            try writeHistory(rootId: setupRootId(root: root), backupSealed: false)
        } catch {
            // Without the history the key would look like a first run next time. Remove it again.
            vault.delete()
            throw error
        }
    }

    /// The offline backup of the setup key, sealed with the owner's passphrase. Only this data leaves the phone.
    func sealedSetupKeyBackup(passphrase: String) throws -> Data {
        try sealBundle(json: try rootBackupJSON(root: try setupKey()), passphrase: passphrase)
    }

    /// Whether a sealed setup-key backup was made on this phone. nil when the history cannot be read.
    func backupSealedOnPhone() -> Bool? {
        do {
            return try readHistory()?.backupSealed ?? false
        } catch {
            return nil
        }
    }

    /// Records that a sealed backup was written on this phone. Call only after the shareable file exists. The flag says
    /// nothing about an off-phone copy: that is not verified.
    func markBackupSealed() throws {
        lock.lock(); defer { lock.unlock() }
        try markExcluded(directory)
        guard let history = try readHistory() else { throw StationStoreError.unreadable("history") }
        try writeHistory(rootId: history.rootId, backupSealed: true)
    }

    /// Restores the setup key from a sealed backup. Allowed only when no key is on the phone: on a lost key, or on a
    /// replacement phone with no custody. Never overwrites a key. The backup's setup root must match the history when
    /// there is one, and every journal record when there is a journal.
    func restoreSetupKey(fromSealed sealed: Data, passphrase: String) throws {
        lock.lock(); defer { lock.unlock() }
        try markExcluded(directory)
        let state = custody()
        guard state == .lost || state == .absent else {
            throw state == .present ? StationStoreError.alreadyHasSetupKey : StationStoreError.unavailableState
        }
        guard let plain = try? openBundle(sealed: sealed, passphrase: passphrase),
              let root = try? parseRootBackup(plain), root.count == 16 else {
            throw StationStoreError.backupRejected
        }
        let rootId = setupRootId(root: root)
        try repairTornJournalTail()
        let history = try readHistory()
        if let history, history.rootId != rootId { throw StationStoreError.backupMismatch }
        for record in try readJournal() where record.rootId != rootId {
            throw StationStoreError.backupMismatch
        }
        try vault.write(root)
        do {
            try writeHistory(rootId: rootId, backupSealed: history?.backupSealed ?? false)
        } catch {
            vault.delete()
            throw error
        }
    }

    /// Repairs a torn final journal line left by a crash mid-append. The torn bytes go to a quarantine file, and the
    /// journal keeps its complete lines. Under the lock. A complete line that fails to parse is not repaired.
    private func repairTornJournalTail() throws {
        guard try exists(journalURL) else { return }
        guard let data = try? Data(contentsOf: journalURL) else { throw StationStoreError.unreadable("journal") }
        let (complete, torn) = splitTornJournalTail(data)
        guard !torn.isEmpty else { return }
        let quarantine = directory.appendingPathComponent("journal-torn-\(UUID().uuidString).bin")
        try atomicWrite(torn, to: quarantine)
        try atomicWrite(complete, to: journalURL)
    }

    // MARK: journal

    /// Adds one step, durable before it returns. A throw means the step was not recorded and the caller must not write.
    func appendJournal(_ entry: JournalEntry) throws {
        lock.lock(); defer { lock.unlock() }
        try markExcluded(directory)
        try repairTornJournalTail()
        var existing = Data()
        if try exists(journalURL) {
            guard let data = try? Data(contentsOf: journalURL) else { throw StationStoreError.unreadable("journal") }
            _ = try parseJournalData(data)   // refuse before adding to a journal that does not parse
            existing = data
        }
        try atomicWrite(existing + journalLine(entry, at: Date()), to: journalURL)
    }

    /// The ref and setup-root id this UID was started on. An absent journal means nil; an unreadable one throws.
    func journalRef(forUid uid: [UInt8]) throws -> (cardRef: String, rootId: String)? {
        let records = try readJournal()
        do {
            return try journalResume(uidHex: uid.map { String(format: "%02x", $0) }.joined(), in: records)
        } catch {
            throw StationStoreError.unreadable("journal")
        }
    }

    // MARK: batch

    /// Absent batch is empty. Unreadable or corrupt batch throws: it is never treated as empty.
    func batch() throws -> [BatchCard] {
        guard try exists(batchURL) else { return [] }
        guard let data = try? Data(contentsOf: batchURL),
              let cards = try? JSONDecoder().decode([BatchCard].self, from: data) else {
            throw StationStoreError.unreadable("batch")
        }
        return cards
    }

    /// A fingerprint of the batch's exact bytes. Clearing requires the revision that was sealed and acknowledged.
    func batchRevision() throws -> String {
        guard try exists(batchURL) else { return "empty" }
        guard let data = try? Data(contentsOf: batchURL) else { throw StationStoreError.unreadable("batch") }
        return SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined()
    }

    /// Checks before any card is written: the folder is excluded from backups, torn journal tails are repaired, the
    /// history matches the key (a reinstalled phone's history is recorded from its key), the batch reads and the folder
    /// accepts writes. Writes need a custody state of present. Fails closed.
    func preflight() throws {
        lock.lock(); defer { lock.unlock() }
        try markExcluded(directory)
        try repairTornJournalTail()
        let key = try storedKey()
        let history = try readHistory()
        let custodyFiles = try anyJournalOrBatch()
        if let key, history == nil, !custodyFiles {
            try writeHistory(rootId: setupRootId(root: key), backupSealed: false)
        }
        guard custody() == .present else { throw StationStoreError.unavailableState }
        _ = try readJournal()   // a malformed journal refuses here, before any card is touched
        _ = try batch()
        try writeProbe()
    }

    /// Adds or replaces a card. Refuses a full batch before writing anything, and serialises with every other change.
    func addToBatch(_ card: BatchCard) throws {
        lock.lock(); defer { lock.unlock() }
        try markExcluded(directory)
        var cards = try batch().filter { $0.ref != card.ref }
        guard cards.count < maxCardsPerBatch else { throw StationStoreError.batchFull }
        cards.append(card)
        try atomicWrite(try JSONEncoder().encode(cards), to: batchURL)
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
        try markExcluded(directory)
        guard try batchRevision() == acknowledgedRevision else { throw StationStoreError.revisionChanged }
        if try exists(batchURL) {
            try FileManager.default.removeItem(at: batchURL)
        }
    }

    // MARK: writes

    private func writeHistory(rootId: String, backupSealed: Bool) throws {
        try atomicWrite(try historyJSON(rootId: rootId, backupSealed: backupSealed), to: historyURL)
    }

    /// Writes a whole file: temp file, fsync, rename over the target, directory fsync, then the exclusion is read back.
    /// A throw means the file on disk is either the old one or the new one, never a mix.
    private func atomicWrite(_ data: Data, to url: URL) throws {
        let temp = directory.appendingPathComponent(".\(url.lastPathComponent).\(UUID().uuidString).tmp")
        guard FileManager.default.createFile(atPath: temp.path, contents: nil,
                                             attributes: [.protectionKey: FileProtectionType.complete]) else {
            throw StationStoreError.notWritable
        }
        do {
            try markExcluded(temp)
            let handle = try FileHandle(forWritingTo: temp)
            try handle.write(contentsOf: data)
            try handle.synchronize()
            try handle.close()
        } catch {
            try? FileManager.default.removeItem(at: temp)
            throw StationStoreError.notWritable
        }
        guard rename(temp.path, url.path) == 0 else {
            try? FileManager.default.removeItem(at: temp)
            throw StationStoreError.notWritable
        }
        try syncDirectory()
        try markExcluded(url)
    }

    private func syncDirectory() throws {
        let descriptor = open(directory.path, O_RDONLY)
        guard descriptor >= 0 else { throw StationStoreError.notWritable }
        defer { close(descriptor) }
        guard fsync(descriptor) == 0 else { throw StationStoreError.notWritable }
    }

    /// Sets the backup-exclusion flag through the file system: the device's behaviour.
    static func deviceExclusion(_ url: URL) throws {
        var file = url
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try file.setResourceValues(values)
    }

    /// Reads the backup-exclusion flag through the file system: the device's behaviour.
    static func deviceExclusionCheck(_ url: URL) throws -> Bool {
        try url.resourceValues(forKeys: [.isExcludedFromBackupKey]).isExcludedFromBackup == true
    }

    /// Marks a file or folder excluded from device backups, then reads the flag back. A flag that does not take throws.
    private func markExcluded(_ url: URL) throws {
        do {
            try setExclusion(url)
            guard try checkExclusion(url) else { throw StationStoreError.notWritable }
        } catch {
            throw StationStoreError.notWritable
        }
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
}
