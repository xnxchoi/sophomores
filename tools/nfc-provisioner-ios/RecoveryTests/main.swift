// Phone-side recovery flows, end to end, against a temporary folder and an in-memory setup-key vault.
// Runs without a device or the Keychain. Compiled with Core/*.swift and App/StationStore.swift, App/SetupKeyVault.swift.
import Foundation

/// An in-memory vault. The write refuses to overwrite, as the Keychain does.
final class MemoryVault: SetupKeyVault {
    var key: [UInt8]?
    func read() throws -> [UInt8]? { key }
    func write(_ key: [UInt8]) throws {
        if self.key != nil { throw StationStoreError.keychain(-25299) }
        self.key = key
    }
    func delete() { key = nil }
}

var failures = 0
func check(_ ok: Bool, _ message: String) {
    if !ok { failures += 1; print("FAIL: \(message)") }
}
func throwsStore(_ expected: StationStoreError, _ body: () throws -> Void) -> Bool {
    do { try body(); return false } catch let error as StationStoreError { return error == expected }
    catch { return false }
}
func throwsUnreadable(_ body: () throws -> Void) -> Bool {
    do { try body(); return false } catch let error as StationStoreError {
        if case .unreadable = error { return true }
        return false
    } catch { return false }
}
func makeFolder() -> URL {
    FileManager.default.temporaryDirectory.appendingPathComponent("nfc-recovery-\(UUID().uuidString)", isDirectory: true)
}
func uid(_ n: Int) -> [UInt8] { [0x04, 0xa1, 0xb2, 0xc3, 0xd4, 0xe5, UInt8(n)] }
func card(_ n: Int) -> BatchCard {
    let result = ProvisionResult(uid: uid(n), readbackCounter: 1,
                                 metaKey: [UInt8](repeating: UInt8(n), count: 16),
                                 fileKey: [UInt8](repeating: UInt8(n &+ 1), count: 16), steps: [])
    return try! BatchCard(cardRef: try! newCardRef(), result: result, epoch: 1)
}
func identify(_ card: BatchCard, rootId: String) -> JournalEntry {
    JournalEntry(cardRef: card.ref, uidHex: card.uidHex, epoch: 1, rootId: rootId, step: .identify)
}
func isExcluded(_ url: URL) -> Bool {
    (try? url.resourceValues(forKeys: [.isExcludedFromBackupKey]))?.isExcludedFromBackup == true
}

let passphrase = "recovery passphrase 12+"

// 1. A new phone: create, back up, record a card, then a replacement phone restores the same key.
let folderA = makeFolder()
let vaultA = MemoryVault()
let phoneA = StationStore(directory: folderA, vault: vaultA)
check(phoneA.custody() == .absent, "A: a new phone is absent")
try! phoneA.createSetupKey()
check(phoneA.custody() == .present, "A: after create, present")
check(phoneA.backupSealedOnPhone() == false, "A: no backup sealed yet")
let rootA = try! phoneA.setupKey()
let rootIdA = setupRootId(root: rootA)
let sealed = try! phoneA.sealedSetupKeyBackup(passphrase: passphrase)
check(phoneA.backupSealedOnPhone() == false, "A: sealing alone does not set the flag")
try! phoneA.markBackupSealed()
check(phoneA.backupSealedOnPhone() == true, "A: the flag is set once the file is written")
try! phoneA.preflight()
let c1 = card(1)
try! phoneA.appendJournal(identify(c1, rootId: rootIdA))
try! phoneA.addToBatch(c1)
check((try! phoneA.batch()).count == 1, "A: one card in the batch")
for name in ["history.json", "journal.jsonl", "batch.json"] {
    check(isExcluded(folderA.appendingPathComponent(name)), "A: \(name) is excluded from device backups")
}

let folderB = makeFolder()
let phoneB = StationStore(directory: folderB, vault: MemoryVault())
check(phoneB.custody() == .absent, "B: a replacement phone with no custody reads as absent")
try! phoneB.restoreSetupKey(fromSealed: sealed, passphrase: passphrase)
check(phoneB.custody() == .present, "B: restored, present")
check((try? phoneB.setupKey()) == rootA, "B: the restored key is the same key")
check(phoneB.backupSealedOnPhone() == false, "B: this phone did not seal the backup itself")
try! phoneB.preflight()
check((try! phoneB.batch()).isEmpty, "B: no batch carried over from A")
let c2 = card(2)
try! phoneB.appendJournal(identify(c2, rootId: rootIdA))
try! phoneB.addToBatch(c2)
check((try! phoneB.batch()).count == 1, "B: a new card continues on the restored phone")

// 2. A lost key: the phone refuses to make a new one, refuses writes, and recovers from the backup.
vaultA.delete()
check(phoneA.custody() == .lost, "A: the key is gone but custody remains: lost")
check(throwsStore(.lostSetupKey) { try phoneA.createSetupKey() }, "A: a lost key is never regenerated")
check(throwsStore(.lostSetupKey) { _ = try phoneA.setupKey() }, "A: no key to read")
check(throwsStore(.unavailableState) { try phoneA.preflight() }, "A: writes refuse on a lost key")
try! phoneA.restoreSetupKey(fromSealed: sealed, passphrase: passphrase)
check(phoneA.custody() == .present, "A: restored after the loss")
try! phoneA.preflight()
check((try! phoneA.batch()).count == 1, "A: the batch survives the key loss")

// 3. A backup for another setup key is refused where custody exists, even when the key is lost.
let folderC = makeFolder()
let vaultC = MemoryVault()
let phoneC = StationStore(directory: folderC, vault: vaultC)
try! phoneC.createSetupKey()
vaultC.delete()
check(throwsStore(.backupMismatch) { try phoneC.restoreSetupKey(fromSealed: sealed, passphrase: passphrase) },
      "C: a backup for another setup key is refused")
check(phoneC.custody() == .lost, "C: the refused restore left the phone lost, not repaired")

// 4. A torn journal tail from a crash mid-append: preflight repairs it, the quarantine keeps the bytes, and the card resumes.
let journalA = folderA.appendingPathComponent("journal.jsonl")
let handle = try! FileHandle(forWritingTo: journalA)
try! handle.seekToEnd()
try! handle.write(contentsOf: Data("{\"time\":\"2026-12".utf8))
try! handle.close()
try! phoneA.preflight()
let quarantined = (try! FileManager.default.contentsOfDirectory(atPath: folderA.path)).filter { $0.hasPrefix("journal-torn-") }
check(quarantined.count == 1, "A: the torn bytes are kept in one quarantine file")
check((try? phoneA.journalRef(forUid: uid(1)))??.cardRef == c1.ref, "A: the card resumes from its journal ref after the repair")

// 5. A malformed complete line is not repaired: the journal refuses, and nothing is added to it.
let garbage = try! FileHandle(forWritingTo: journalA)
try! garbage.seekToEnd()
try! garbage.write(contentsOf: Data("{\"x\":1}\n".utf8))
try! garbage.close()
check(throwsUnreadable { try phoneA.preflight() }, "A: a malformed journal line refuses the write path")
check(throwsUnreadable { try phoneA.appendJournal(identify(card(3), rootId: rootIdA)) }, "A: nothing is appended to a damaged journal")

// 6. A full batch refuses the next card before anything is written.
let folderD = makeFolder()
let phoneD = StationStore(directory: folderD, vault: MemoryVault())
try! phoneD.createSetupKey()
for n in 1...10 { try! phoneD.addToBatch(card(n)) }
check((try! phoneD.batch()).count == 10, "D: ten cards in the batch")
check(throwsStore(.batchFull) { try phoneD.addToBatch(card(11)) }, "D: an eleventh card is refused")

// 7. Export, then clear against a stale revision (refused), then clear against the sealed revision (done).
let exported = try! phoneD.sealedBatch(passphrase: passphrase)
check(throwsStore(.revisionChanged) { try phoneD.clearBatch(acknowledgedRevision: "stale") }, "D: a stale revision clears nothing")
check((try! phoneD.batch()).count == 10, "D: the batch is intact after the refused clear")
let plainBatch = try! openBundle(sealed: exported.data, passphrase: passphrase)
let batchObject = try! JSONSerialization.jsonObject(with: plainBatch) as! [String: Any]
check((batchObject["cards"] as? [Any])?.count == 10, "D: the sealed batch carries all ten cards")
try! phoneD.clearBatch(acknowledgedRevision: exported.revision)
check((try! phoneD.batch()).isEmpty, "D: the acknowledged batch is cleared")

// 8. A corrupt batch file is never read as empty: it refuses, and the write path refuses with it.
try! phoneD.addToBatch(card(12))
try! Data("not json".utf8).write(to: folderD.appendingPathComponent("batch.json"))
check(throwsUnreadable { _ = try phoneD.batch() }, "D: a corrupt batch is unreadable, not empty")
check(throwsUnreadable { try phoneD.preflight() }, "D: the write path refuses with a corrupt batch")

// 9. Exclusion is established before anything sensitive is written. A setter that does not take effect fails the
// write, and a staging file that cannot be excluded never receives bytes.
let folderE1 = makeFolder()
let vaultE1 = MemoryVault()
let phoneE1 = StationStore(directory: folderE1, vault: vaultE1, setExclusion: { _ in })
check(throwsStore(.notWritable) { try phoneE1.createSetupKey() }, "E1: a folder that cannot be excluded blocks key creation")
check(vaultE1.key == nil, "E1: no key is stored when the folder is not excluded")

let folderE2 = makeFolder()
let vaultE2 = MemoryVault()
let bootE2 = StationStore(directory: folderE2, vault: vaultE2)
try! bootE2.createSetupKey()
let rootE2 = setupRootId(root: try! bootE2.setupKey())
// The staging file never reads back as excluded. Its read-back is checked directly, because on this platform a
// child of an excluded folder can read back as excluded from the folder alone.
let phoneE2 = StationStore(directory: folderE2, vault: vaultE2,
                           checkExclusion: { url in url.lastPathComponent.hasSuffix(".tmp") ? false : try StationStore.deviceExclusionCheck(url) })
check(throwsStore(.notWritable) { try phoneE2.appendJournal(identify(card(1), rootId: rootE2)) }, "E2: a staging file that cannot be excluded blocks the journal write")
check(!FileManager.default.fileExists(atPath: folderE2.appendingPathComponent("journal.jsonl").path),
      "E2: no journal bytes reach disk when the staging file is not excluded")
check((try! phoneE2.batch()).isEmpty, "E2: the batch is untouched")

for folder in [folderA, folderB, folderC, folderD, folderE1, folderE2] { try? FileManager.default.removeItem(at: folder) }
print(failures == 0 ? "recovery flows: all checks passed" : "recovery flows: \(failures) failure(s)")
exit(failures == 0 ? 0 : 1)
