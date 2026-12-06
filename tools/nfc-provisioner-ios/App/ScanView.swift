// The station's screen: the read-only check, and the write section for the owner's own staff phone.
// Writes only happen on an explicit tap, one card at a time, and only after the setup key exists.
import SwiftUI

struct ScanView: View {
    @State private var busy = false
    @State private var outcome: ScanOutcome?
    @State private var hasSetupKey = StationStore.shared.hasSetupKey
    @State private var batchCount = StationStore.shared.batch().count
    @State private var passphrase = ""
    @State private var exported: URL?
    @State private var confirmClear = false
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

                Section {
                    if hasSetupKey {
                        Button(busy ? "Writing…" : "Write a card") { writeCard() }
                            .disabled(busy || !ScanSession.isAvailable || batchCount >= maxCardsPerBatch)
                        LabeledContent("Cards in batch", value: "\(batchCount) of \(maxCardsPerBatch)")
                    } else {
                        Button("Create setup key") { createKey() }
                    }
                } header: {
                    Text("Write cards")
                } footer: {
                    Text(hasSetupKey
                         ? "Writes keys onto one blank card at a time. Hold a card that is part-written to finish it."
                         : "The setup key stays on this phone. Create it once, before the first card.")
                }

                if hasSetupKey {
                    Section {
                        SecureField("Passphrase, 12 characters or more", text: $passphrase)
                            .textContentType(.newPassword)
                        Button("Export sealed batch") { exportBatch() }
                            .disabled(passphrase.count < 12 || batchCount == 0)
                        if exported != nil {
                            Button("Clear batch from this phone", role: .destructive) { confirmClear = true }
                        }
                        Button("Export setup-key backup") { exportBackup() }
                            .disabled(passphrase.count < 12)
                    } header: {
                        Text("Export")
                    } footer: {
                        Text("Send the sealed file to the ops host. Clear the batch only after it has arrived there.")
                    }
                }

                if let message = exportMessage {
                    Section { Text(message) }
                }

                if let outcome {
                    ResultSection(outcome: outcome)
                }
            }
            .navigationTitle("NFC station")
            .confirmationDialog("Clear the batch from this phone?", isPresented: $confirmClear, titleVisibility: .visible) {
                Button("Clear batch", role: .destructive) {
                    store.clearBatch()
                    exported = nil
                    batchCount = store.batch().count
                }
            } message: {
                Text("The verifier keys are removed from this phone. The sealed file is the only copy.")
            }
        }
    }

    @State private var exportMessage: String?

    private func run(_ operation: ScanOperation) {
        busy = true
        outcome = nil
        scanner.begin(operation) { result in
            outcome = result
            busy = false
            batchCount = store.batch().count
        }
    }

    private func writeCard() {
        guard let root = try? store.setupKey() else {
            outcome = .failed("The setup key is missing. Create it first.")
            return
        }
        exported = nil
        run(.write(root: root))
    }

    private func createKey() {
        do {
            try store.createSetupKey()
            hasSetupKey = store.hasSetupKey
            exportMessage = "Setup key created. Export a backup now, and keep it off this phone."
        } catch {
            exportMessage = "The setup key couldn't be created. Nothing was changed."
        }
    }

    private func exportBatch() {
        do {
            exported = try store.sealedBatch(passphrase: passphrase)
            exportMessage = "Batch sealed. Share the file to the ops host."
        } catch {
            exportMessage = "The batch couldn't be sealed. Nothing was changed."
        }
    }

    private func exportBackup() {
        do {
            let url = try store.sealedSetupKeyBackup(passphrase: passphrase)
            exportMessage = "Backup sealed at \(url.lastPathComponent). Move it off this phone."
        } catch {
            exportMessage = "The backup couldn't be sealed. Nothing was changed."
        }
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
