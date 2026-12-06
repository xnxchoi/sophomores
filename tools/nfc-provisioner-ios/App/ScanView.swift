// The station's scan screen: one button, one read-only check, one result.
import SwiftUI

struct ScanView: View {
    @State private var scanning = false
    @State private var outcome: ScanOutcome?
    private let scanner = ScanSession()

    var body: some View {
        NavigationStack {
            List {
                Section {
                    Button(scanning ? "Scanning…" : "Scan a card") {
                        scanning = true
                        outcome = nil
                        scanner.begin { result in
                            outcome = result
                            scanning = false
                        }
                    }
                    .disabled(scanning || !ScanSession.isAvailable)
                } footer: {
                    Text(ScanSession.isAvailable
                         ? "Reads the chip type and tries the factory key. Nothing is written to the card."
                         : "NFC isn't available here. Run this on an iPhone to scan a card.")
                }

                if let outcome {
                    ResultSection(outcome: outcome)
                }
            }
            .navigationTitle("NFC station")
        }
    }
}

private struct ResultSection: View {
    let outcome: ScanOutcome

    var body: some View {
        switch outcome {
        case let .failed(message):
            Section("Result") { Text(message) }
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
