// The phone station's storage (custody: deployment/NFC-ENABLEMENT.md, "Custody summary").
// - Setup key: 16 random bytes in the Keychain, this device only, never synced, available only with a passcode.
//   Created once and never replaced, because replacing it would orphan every card set up with it.
// - Journal: one JSON line per card step (ref, UID, epoch, step), synced before the card's first write.
// - Batch: provisioned cards with their two verifier keys, until exported as a sealed bundle and cleared.
// Files sit in Application Support with complete file protection. Nothing here is logged.
import Foundation
import Security

enum StationStoreError: Error, Equatable {
    case keychain(OSStatus)
    case noSetupKey
    case batchFull
    case badSetupKey
}

final class StationStore {
    static let shared = StationStore()

    private let service = "co.sophomores.nfc-station"
    private let account = "setup-root-v1"
    private let directory: URL

    private init() {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        directory = base.appendingPathComponent("NFCStation", isDirectory: true)
        try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true,
                                                 attributes: [.protectionKey: FileProtectionType.complete])
    }

    private var journalURL: URL { directory.appendingPathComponent("journal.jsonl") }
    private var batchURL: URL { directory.appendingPathComponent("batch.json") }

    // MARK: setup key

    private var keyQuery: [String: Any] {
        [kSecClass as String: kSecClassGenericPassword,
         kSecAttrService as String: service,
         kSecAttrAccount as String: account,
         kSecAttrSynchronizable as String: false]
    }

    var hasSetupKey: Bool { (try? setupKey()) != nil }

    func setupKey() throws -> [UInt8] {
        var query = keyQuery
        query[kSecReturnData as String] = true
        var item: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &item)
        if status == errSecItemNotFound { throw StationStoreError.noSetupKey }
        guard status == errSecSuccess else { throw StationStoreError.keychain(status) }
        guard let data = item as? Data, data.count == 16 else { throw StationStoreError.badSetupKey }
        return [UInt8](data)
    }

    /// Creates the setup key once. An existing key is never replaced.
    func createSetupKey() throws {
        guard !hasSetupKey else { return }
        var item = keyQuery
        item[kSecValueData as String] = Data(try randomBytes(16))
        item[kSecAttrAccessible as String] = kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly
        let status = SecItemAdd(item as CFDictionary, nil)
        guard status == errSecSuccess else { throw StationStoreError.keychain(status) }
    }

    /// Offline backup of the setup key: a sealed file the owner keeps off the device.
    func sealedSetupKeyBackup(passphrase: String) throws -> URL {
        let plain = try JSONSerialization.data(withJSONObject: [
            "format": "sph-nfc-root-backup/v1",
            "root": try setupKey().map { String(format: "%02x", $0) }.joined(),
        ], options: [.sortedKeys])
        return try writeExport(try sealBundle(json: plain, passphrase: passphrase), name: "nfc-setup-key-backup.sealed")
    }

    // MARK: journal

    /// Appends one step and syncs it. A throw means the step was not recorded and the caller must not write.
    func appendJournal(_ entry: JournalEntry) throws {
        let line = journalLine(entry, at: Date())
        if !FileManager.default.fileExists(atPath: journalURL.path) {
            guard FileManager.default.createFile(atPath: journalURL.path, contents: nil,
                                                 attributes: [.protectionKey: FileProtectionType.complete]) else {
                throw CocoaError(.fileWriteUnknown)
            }
        }
        let handle = try FileHandle(forWritingTo: journalURL)
        defer { try? handle.close() }
        try handle.seekToEnd()
        try handle.write(contentsOf: line)
        try handle.synchronize()
    }

    /// The ref this UID was started on, so a stopped card resumes with its own ref.
    func journalRef(forUid uid: [UInt8]) -> (cardRef: String, rootId: String)? {
        guard let data = try? Data(contentsOf: journalURL) else { return nil }
        return journalCardRef(uidHex: uid.map { String(format: "%02x", $0) }.joined(), in: data)
    }

    // MARK: batch

    func batch() -> [BatchCard] {
        guard let data = try? Data(contentsOf: batchURL) else { return [] }
        return (try? JSONDecoder().decode([BatchCard].self, from: data)) ?? []
    }

    /// Adds or replaces a card in the batch. A full batch refuses, so no bundle can exceed the 20-card cap.
    func addToBatch(_ card: BatchCard) throws {
        var cards = batch().filter { $0.ref != card.ref }
        guard cards.count < maxCardsPerBatch else { throw StationStoreError.batchFull }
        cards.append(card)
        try JSONEncoder().encode(cards).write(to: batchURL, options: [.atomic, .completeFileProtection])
    }

    /// Seals the batch for the ops host. The plaintext batch stays on the phone until `clearBatch()`.
    func sealedBatch(passphrase: String) throws -> URL {
        let cards = batch()
        let name = "station-\(Int(Date().timeIntervalSince1970))"
        let sealed = try sealBundle(json: try bundleJSON(batch: name, cards: cards), passphrase: passphrase)
        return try writeExport(sealed, name: "\(name).sealed")
    }

    /// Removes the plaintext verifier keys from the phone. Only after the sealed batch is handed over.
    func clearBatch() {
        try? FileManager.default.removeItem(at: batchURL)
    }

    private func writeExport(_ sealed: Data, name: String) throws -> URL {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(name)
        try sealed.write(to: url, options: [.atomic, .completeFileProtection])
        return url
    }
}
