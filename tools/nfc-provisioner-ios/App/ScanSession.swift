// CoreNFC transport for the station's two operations: the read-only check and one card's provisioning.
// One executor: the NFC session delivers its callbacks on the main queue, every connect completion and every card
// result hops back to the main queue, and every state change (ScanGate, the outcome, the completion) happens there.
// The card task runs off the main queue and touches no state. Never logs APDUs, UIDs, refs or key material.
import CoreNFC
import Foundation
import Security

enum ScanOperation {
    case check
    case write(root: [UInt8])
}

enum ScanOutcome {
    case report(ReadOnlyReport)
    case wrote(batchCount: Int)
    case failed(String)
}

/// The card was written, but the phone could not record it in the batch. Holding the same card again adds it.
enum ScanFailure: Error {
    case writtenNotBatched
}

final class ScanSession: NSObject, NFCTagReaderSessionDelegate {
    static var isAvailable: Bool { NFCTagReaderSession.readingAvailable }

    private var gate = ScanGate()
    private var session: NFCTagReaderSession?
    private var tag: NFCISO7816Tag?
    private var operation: ScanOperation = .check
    private var outcome: ScanOutcome?
    private var completion: ((ScanOutcome) -> Void)?

    /// Starts one operation. Returns false, with nothing started, when one is already claimed. Call on the main queue.
    @discardableResult
    func begin(_ operation: ScanOperation, completion: @escaping (ScanOutcome) -> Void) -> Bool {
        guard Self.isAvailable else {
            completion(.failed("This device can't read NFC cards."))
            return false
        }
        guard gate.handle(.begin) == [.startSession] else { return false }
        self.operation = operation
        self.completion = completion
        self.outcome = nil
        guard let session = NFCTagReaderSession(pollingOption: .iso14443, delegate: self, queue: .main) else {
            outcome = .failed("This device can't start an NFC session.")
            apply(gate.handle(.sessionEnded))
            return false
        }
        session.alertMessage = "Hold the card near the top of the iPhone."
        self.session = session
        session.begin()
        return true
    }

    func tagReaderSessionDidBecomeActive(_ session: NFCTagReaderSession) {}

    func tagReaderSession(_ session: NFCTagReaderSession, didInvalidateWithError error: Error) {
        guard session === self.session else { return }
        // Before a card task starts, a cancel is the operation's outcome. Once one has started, its own outcome decides.
        if !gate.connected {
            let cancelled = (error as? NFCReaderError)?.code == .readerSessionInvalidationErrorUserCanceled
            outcome = .failed(cancelled ? "Scan cancelled." : "Scan stopped before it finished.")
        }
        apply(gate.handle(.sessionEnded))
    }

    func tagReaderSession(_ session: NFCTagReaderSession, didDetect tags: [NFCTag]) {
        guard session === self.session else { return }
        // A second detection in the same operation is ignored by the gate.
        guard gate.handle(.detected) == [.connect] else { return }
        guard tags.count == 1, case let .iso7816(card) = tags[0] else {
            fail("Hold one NTAG 424 DNA card at a time.", session: session)
            return
        }
        tag = card
        session.connect(to: tags[0]) { [weak self] error in
            // The connect completion can arrive on any queue: it hops to main before it touches anything.
            DispatchQueue.main.async {
                guard let self, session === self.session else { return }
                if error != nil {
                    self.fail("Couldn't connect to the card.", session: session)
                    return
                }
                self.apply(self.gate.handle(.connected))
            }
        }
    }

    /// Ends a detected operation whose card never ran: the outcome says why, and the gate releases once the session ends.
    private func fail(_ message: String, session: NFCTagReaderSession) {
        outcome = .failed(message)
        session.invalidate(errorMessage: message)
        apply(gate.handle(.connectFailed))
    }

    /// Carries out the gate's actions. Main queue only.
    private func apply(_ actions: [ScanGate.Action]) {
        for action in actions {
            switch action {
            case .refuse, .ignore, .startSession, .connect:
                break
            case .startRun:
                guard let session, let tag else { break }
                let operation = self.operation
                Task {
                    let result = await ScanSession.execute(tag, operation: operation)
                    await MainActor.run { self.runEnded(session, result) }
                }
            case .invalidateSession:
                session?.invalidate()
            case .release:
                let final = outcome ?? .failed("Scan stopped before it finished.")
                let done = completion
                completion = nil
                outcome = nil
                session = nil
                tag = nil
                done?(final)
            }
        }
    }

    /// The card task's result. Main queue only. A cancel that arrived earlier is still waiting for this.
    private func runEnded(_ session: NFCTagReaderSession, _ result: ScanOutcome) {
        guard session === self.session else { return }
        outcome = result
        if case .failed = result {} else { session.alertMessage = "Done." }
        apply(gate.handle(.runEnded))
    }

    /// Runs one card's operation off the main queue. It reads and writes no shared state of this class.
    private static func execute(_ tag: NFCISO7816Tag, operation: ScanOperation) async -> ScanOutcome {
        let send: SendAPDU = { bytes in
            guard let apdu = NFCISO7816APDU(data: Data(bytes)) else { throw ReadOnlyCheckError.layout("APDU encoding") }
            let (data, sw1, sw2) = try await tag.sendCommand(apdu: apdu)
            return ([UInt8](data), UInt16(sw1) << 8 | UInt16(sw2))
        }
        do {
            switch operation {
            case .check:
                return .report(try await runReadOnlyCheck(send: send, randomA: randomBytes16))
            case let .write(root):
                return .wrote(batchCount: try await writeCard(root: root, send: send))
            }
        } catch {
            return .failed(describe(error, operation: operation))
        }
    }

    /// One card. Before the first card write, the phone checks its storage, the batch's capacity and its own
    /// records, and fails with nothing written if any of them is unreadable or full. The UID is pinned on every run.
    private static func writeCard(root: [UInt8], send: @escaping SendAPDU) async throws -> Int {
        let store = StationStore.shared
        try store.preflight()
        guard try store.batch().count < maxCardsPerBatch else { throw StationStoreError.batchFull }
        let uid = try await readUID(send: send)
        let uidHex = uid.map { String(format: "%02x", $0) }.joined()
        let resumed = try store.journalRef(forUid: uid)
        let cardRef = try resumed?.cardRef ?? newCardRef()
        let result = try await provisionCard(
            root: root, cardRef: cardRef, epoch: 1, send: send,
            journal: { try store.appendJournal($0) },
            expectedUidHex: uidHex,
            expectedRootId: resumed?.rootId,
            randomA: randomBytes16
        )
        do {
            try store.addToBatch(try BatchCard(cardRef: cardRef, result: result, epoch: 1))
        } catch {
            throw ScanFailure.writtenNotBatched
        }
        return try store.batch().count
    }

    private static func readUID(send: SendAPDU) async throws -> [UInt8] {
        _ = try await send(Ntag424.selectApplication)
        let version = try await readVersion(send: send)
        guard version.isNtag424DNA else { throw ReadOnlyCheckError.layout("not an NTAG 424 DNA") }
        return version.uid
    }

    private static func readVersion(send: SendAPDU) async throws -> TagVersion {
        var frames: [[UInt8]] = []
        var reply = try await send(Ntag424.getVersion)
        while reply.sw == Ntag424.swMoreFrames, frames.count < 2 {
            frames.append(reply.data)
            reply = try await send(Ntag424.additionalFrame)
        }
        guard reply.sw == Ntag424.swNativeOK else { throw ReadOnlyCheckError.status(step: "GetVersion", sw: reply.sw) }
        frames.append(reply.data)
        return try parseTagVersion(frames)
    }

    /// Fixed messages only. Says what happened to the card and whether anything was written.
    private static func describe(_ error: Error, operation: ScanOperation) -> String {
        if let aborted = error as? ProvisionAborted {
            return aborted.outcome == .quarantine
                ? "Set this card aside. The station won't write to it."
                : "Hold the same card again to finish it."
        }
        if let failure = error as? ScanFailure, case .writtenNotBatched = failure {
            return "The card was written, but this phone couldn't save it to the batch. Hold the same card again to add it."
        }
        if let store = error as? StationStoreError {
            switch store {
            case .batchFull: return "The batch is full. Seal and clear it before writing more."
            case .unreadable: return "This phone's saved records can't be read, so nothing was written."
            case .noSetupKey, .lostSetupKey, .badSetupKey: return "The setup key isn't usable, so nothing was written."
            case .unavailableState: return "This phone's setup records don't match, so nothing was written."
            default: return "This phone couldn't save the step, so nothing was written."
            }
        }
        if case .write = operation {
            return "The write stopped before it finished. Hold the same card again to finish it."
        }
        return "The card didn't answer as an NTAG 424 DNA."
    }
}

private func randomBytes16() throws -> [UInt8] {
    var bytes = [UInt8](repeating: 0, count: 16)
    guard SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes) == errSecSuccess else {
        throw ReadOnlyCheckError.layout("random source")
    }
    return bytes
}
