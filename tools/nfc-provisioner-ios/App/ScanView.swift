// The station's screen: the read-only check, and the write section for the owner's own staff phone.
// Writes happen only on an explicit tap, one card at a time, and only in the custody state that allows them.
// The sealed batch leaves the phone by the share sheet; the plaintext batch is cleared only after ops confirms.
import SwiftUI
import UniformTypeIdentifiers

/// A sealed batch file written for sharing, with the batch revision it was sealed from.
private struct PendingBatch {
    let url: URL
    let name: String
    let revision: String
}

struct ScanView: View {
    @State private var busy = false
    @State private var outcome: ScanOutcome?
    @State private var custody: CustodyState = StationStore.shared.custody()
    /// nil when the batch cannot be read: the write button stays off.
    @State private var batchCount: Int?
    /// Whether a sealed setup-key backup was made on this phone. nil when the history cannot be read.
    @State private var backupSealed: Bool?
    @State private var passphrase = ""
    @State private var pendingBatch: PendingBatch?
    @State private var backupLink: URL?
    @State private var restoreData: Data?
    @State private var importingBackup = false
    @State private var confirmClear = false
    @State private var message: String?
    private let scanner = ScanSession()
    private let store = StationStore.shared

    var body: some View {
        NavigationStack {
            List {
                Section {
                    Button(busy ? "Scanning…" : "Check a card") { run(.check) }
                        .disabled(busy || !ScanSession.isAvailable)
                } footer: {
                    Text(ScanSession.isAvailable
                         ? "Reads the chip type and tries the factory key. Nothing is written to the card."
                         : "NFC isn't available here. Run this on an iPhone to scan a card.")
                }

                setupKeySection

                if custody == .present {
                    Section {
                        Button(busy ? "Writing…" : "Write a card") { writeCard() }
                            .disabled(busy || !ScanSession.isAvailable || (batchCount ?? maxCardsPerBatch) >= maxCardsPerBatch)
                        LabeledContent("Cards in batch", value: batchText)
                        LabeledContent("Setup-key backup", value: backupText)
                    } header: {
                        Text("Write cards")
                    } footer: {
                        Text("Writes keys onto one blank card at a time. Hold a card that is part-written to finish it.")
                    }

                    exportSection
                }

                if let message {
                    Section { Text(message) }
                }

                if let outcome {
                    ResultSection(outcome: outcome)
                }
            }
            .navigationTitle("NFC station")
            .onAppear(perform: refresh)
            .fileImporter(isPresented: $importingBackup, allowedContentTypes: [.data]) { result in
                chooseBackup(result)
            }
            .confirmationDialog("Clear the batch from this phone?", isPresented: $confirmClear, titleVisibility: .visible) {
                Button("Clear batch", role: .destructive) { clearBatch() }
            } message: {
                Text("Only do this after ops confirms the import of \(pendingBatch?.name ?? "this batch"). The sealed file is then the only copy.")
            }
        }
    }

    private var batchText: String {
        batchCount.map { "\($0) of \(maxCardsPerBatch)" } ?? "Can't be read"
    }

    private var backupText: String {
        switch backupSealed {
        case true?: return "Sealed on this phone"
        case false?: return "No sealed setup-key backup on this phone yet"
        case nil: return "Can't be read"
        }
    }

    @ViewBuilder
    private var setupKeySection: some View {
        switch custody {
        case .absent:
            Section {
                Button("Create setup key") { createKey() }
                    .disabled(busy)
                restoreControls
            } header: {
                Text("Setup key")
            } footer: {
                Text("Create it once, on the first phone, before any card. On a replacement phone, restore the setup key from the sealed backup instead.")
            }
        case .lost:
            Section {
                Text("The setup key is missing, but this phone has setup history. It won't make a new key, because the cards already set up would no longer match.")
                restoreControls
            } header: {
                Text("Setup key missing")
            }
        case .unavailable:
            Section {
                Text("This phone can't read its setup key or its saved records. Nothing is written until it can.")
            } header: {
                Text("Setup key unavailable")
            }
        case .present:
            EmptyView()
        }
    }

    @ViewBuilder
    private var restoreControls: some View {
        Button("Choose the sealed backup") { importingBackup = true }
            .disabled(busy)
        if restoreData != nil {
            SecureField("Backup passphrase, 12 characters or more", text: $passphrase)
                .textContentType(.password)
            Button("Restore setup key") { restoreKey() }
                .disabled(busy || passphrase.count < 12)
        }
    }

    @ViewBuilder
    private var exportSection: some View {
        Section {
            SecureField("Passphrase, 12 characters or more", text: $passphrase)
                .textContentType(.newPassword)
            Button("Seal batch for ops") { exportBatch() }
                .disabled(busy || passphrase.count < 12 || batchCount == nil || batchCount == 0)
            if let pendingBatch {
                ShareLink(item: pendingBatch.url) {
                    Label("Share sealed batch", systemImage: "square.and.arrow.up")
                }
                Button("Ops confirmed the import: clear batch", role: .destructive) { confirmClear = true }
                    .disabled(busy)
            }
            Button("Seal setup-key backup") { exportBackup() }
                .disabled(busy || passphrase.count < 12)
            if let backupLink {
                ShareLink(item: backupLink) {
                    Label("Share setup-key backup", systemImage: "square.and.arrow.up")
                }
            }
        } header: {
            Text("Export")
        } footer: {
            Text("Share the sealed batch to the ops host by AirDrop. Clear this phone's batch only after ops confirms the import of that file.")
        }
    }

    private func refresh() {
        custody = store.custody()
        batchCount = try? store.batch().count
        backupSealed = store.backupSealedOnPhone()
    }

    private func run(_ operation: ScanOperation) {
        guard !busy else { return }
        outcome = nil
        message = nil
        busy = true
        let started = scanner.begin(operation) { result in
            outcome = result
            busy = false
            refresh()
        }
        if !started { busy = false }
    }

    private func writeCard() {
        guard !busy else { return }
        do {
            let root = try store.setupKey()
            // A batch that changed since the last export is no longer the one that was sealed.
            pendingBatch = nil
            run(.write(root: root))
        } catch {
            message = "The setup key couldn't be read, so nothing was written."
        }
    }

    private func createKey() {
        do {
            try store.createSetupKey()
            message = "Setup key created. Export the backup now, and keep it off this phone."
        } catch StationStoreError.lostSetupKey {
            message = "This phone has setup history, so it won't make a new key. Restore from the backup."
        } catch {
            message = "The setup key couldn't be created. Nothing was changed."
        }
        refresh()
    }

    private func chooseBackup(_ result: Result<URL, Error>) {
        guard case let .success(url) = result else {
            message = "No backup file was chosen."
            return
        }
        let scoped = url.startAccessingSecurityScopedResource()
        defer { if scoped { url.stopAccessingSecurityScopedResource() } }
        do {
            restoreData = try Data(contentsOf: url)
            message = "Backup loaded. Enter its passphrase to restore the setup key."
        } catch {
            message = "The backup file couldn't be read."
        }
    }

    private func restoreKey() {
        guard let restoreData else { return }
        do {
            try store.restoreSetupKey(fromSealed: restoreData, passphrase: passphrase)
            self.restoreData = nil
            passphrase = ""
            message = "Setup key restored from the backup."
        } catch StationStoreError.backupRejected {
            message = "That backup didn't open with this passphrase. Nothing was changed."
        } catch StationStoreError.backupMismatch {
            message = "That backup is for a different setup key than this phone's history. Nothing was changed."
        } catch {
            message = "The setup key couldn't be restored. Nothing was changed."
        }
        refresh()
    }

    private func exportBatch() {
        guard !busy else { return }
        do {
            let sealed = try store.sealedBatch(passphrase: passphrase)
            let url = try store.exportFile(sealed.data, name: sealed.name)
            pendingBatch = PendingBatch(url: url, name: sealed.name, revision: sealed.revision)
            message = "Batch sealed. Share the file to the ops host. Clear this phone only after ops confirms the import."
        } catch {
            message = "The batch couldn't be sealed. Nothing was changed."
        }
    }

    private func clearBatch() {
        guard let pendingBatch else { return }
        do {
            try store.clearBatch(acknowledgedRevision: pendingBatch.revision)
            self.pendingBatch = nil
            message = "Batch cleared from this phone."
        } catch StationStoreError.revisionChanged {
            self.pendingBatch = nil
            message = "The batch changed after the file was sealed. Nothing was cleared. Seal it again."
        } catch {
            message = "The batch couldn't be cleared. Nothing was cleared."
        }
        refresh()
    }

    private func exportBackup() {
        guard !busy else { return }
        do {
            let sealed = try store.sealedSetupKeyBackup(passphrase: passphrase)
            backupLink = try store.exportFile(sealed, name: "sph-nfc-setup-key-backup.sealed")
        } catch {
            message = "The backup couldn't be sealed. Nothing was changed."
            refresh()
            return
        }
        do {
            try store.markBackupSealed()
            message = "Backup sealed. Share it off this phone, apart from the batch."
        } catch {
            message = "The backup file was written, but this phone couldn't record that. Seal it again before the first write."
        }
        refresh()
    }
}

private struct ResultSection: View {
    let outcome: ScanOutcome

    var body: some View {
        switch outcome {
        case let .failed(message):
            Section("Result") { Text(message) }
        case let .wrote(count):
            Section("Result") { Text("Card written. \(count) of \(maxCardsPerBatch) in the batch.") }
        case let .report(report):
            Section("Card") {
                LabeledContent("Chip", value: report.version.isNtag424DNA ? "NTAG 424 DNA" : "Not an NTAG 424 DNA")
                LabeledContent("Software", value: report.version.softwareVersion)
                LabeledContent("UID", value: report.version.uid.map { String(format: "%02X", $0) }.joined())
                LabeledContent("Key 0", value: keyText(report.key0))
            }
        }
    }

    private func keyText(_ check: KeyCheck) -> String {
        switch check {
        case .factoryDefault: return "Factory key"
        case .notDefault: return "Changed (not the factory key)"
        case .authDelay: return "Card is pausing logins; try again later"
        case let .unexpected(sw): return String(format: "Unexpected answer %04X", sw)
        }
    }
}
