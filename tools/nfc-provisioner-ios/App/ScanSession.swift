// CoreNFC transport for the station's two operations: the read-only check and one card's provisioning.
// One operation at a time. Only the active session's callbacks count: a stale or late callback from an
// earlier session can never end a newer operation. Never logs APDUs, UIDs, refs or key material.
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

/// The card was written, but the phone could not record it in the batch. The journal still holds the card.
enum ScanFailure: Error {
    case writtenNotBatched
}

final class ScanSession: NSObject, NFCTagReaderSessionDelegate {
    static var isAvailable: Bool { NFCTagReaderSession.readingAvailable }

    /// The one session whose callbacks count. Its delegate callbacks run on the main queue (queue: nil),
    /// and so does every change to this state.
    private var active: NFCTagReaderSession?
    private var completion: ((ScanOutcome) -> Void)?
    private var operation: ScanOperation = .check
    /// True from the moment a card's run starts until it settles. Until then an invalidated session (a cancel,
    /// a dismissed sheet) must not settle the operation: the run's own outcome says what happened to the card.
    private var inFlight = false

    /// Returns false, without starting anything, when an operation is already running or NFC is unavailable.
    @discardableResult
    func begin(_ operation: ScanOperation, completion: @escaping (ScanOutcome) -> Void) -> Bool {
        guard active == nil else { return false }
        guard Self.isAvailable else {
            completion(.failed("This device can't read NFC cards."))
            return false
        }
        self.operation = operation
        self.completion = completion
        guard let session = NFCTagReaderSession(pollingOption: .iso14443, delegate: self, queue: nil) else {
            completion(.failed("This device can't start an NFC session."))
            return false
        }
        session.alertMessage = "Hold the card near the top of the iPhone."
        active = session
        session.begin()
        return true
    }

    func tagReaderSessionDidBecomeActive(_ session: NFCTagReaderSession) {}

    func tagReaderSession(_ session: NFCTagReaderSession, didInvalidateWithError error: Error) {
        guard session === active, !inFlight else { return }
        let cancelled = (error as? NFCReaderError)?.code == .readerSessionInvalidationErrorUserCanceled
        settle(session, .failed(cancelled ? "Scan cancelled." : "Scan stopped before it finished."))
    }

    func tagReaderSession(_ session: NFCTagReaderSession, didDetect tags: [NFCTag]) {
        guard session === active else { return }
        guard tags.count == 1, case let .iso7816(tag) = tags[0] else {
            session.invalidate(errorMessage: "Hold one NTAG 424 DNA card at a time.")
            return
        }
        session.connect(to: tags[0]) { [weak self] error in
            // The connect completion is not guaranteed to run on the main queue: hop there before touching state.
            DispatchQueue.main.async {
                guard let self, session === self.active else { return }
                guard error == nil else {
                    session.invalidate(errorMessage: "Couldn't connect to the card.")
                    return
                }
                self.inFlight = true
                Task { await self.run(on: tag, session: session) }
            }
        }
    }

    private func run(on tag: NFCISO7816Tag, session: NFCTagReaderSession) async {
        let send: SendAPDU = { bytes in
            guard let apdu = NFCISO7816APDU(data: Data(bytes)) else { throw ReadOnlyCheckError.layout("APDU encoding") }
            let (data, sw1, sw2) = try await tag.sendCommand(apdu: apdu)
            return ([UInt8](data), UInt16(sw1) << 8 | UInt16(sw2))
        }
        do {
            let outcome: ScanOutcome
            switch operation {
            case .check:
                outcome = .report(try await runReadOnlyCheck(send: send, randomA: randomBytes16))
            case let .write(root):
                outcome = .wrote(batchCount: try await writeCard(root: root, send: send))
            }
            await MainActor.run { self.settle(session, outcome) }
            session.alertMessage = "Done."
            session.invalidate()
        } catch {
            let message = describe(error, operation: operation)
            await MainActor.run { self.settle(session, .failed(message)) }
            session.invalidate(errorMessage: message)
        }
    }

    /// One card. Before the first card write, the phone checks its storage, the batch's capacity and its own
    /// records, and fails with nothing written if any of them is unreadable or full. The UID is pinned on every run.
    private func writeCard(root: [UInt8], send: @escaping SendAPDU) async throws -> Int {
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

    private func readUID(send: SendAPDU) async throws -> [UInt8] {
        _ = try await send(Ntag424.selectApplication)
        let version = try await readVersion(send: send)
        guard version.isNtag424DNA else { throw ReadOnlyCheckError.layout("not an NTAG 424 DNA") }
        return version.uid
    }

    private func readVersion(send: SendAPDU) async throws -> TagVersion {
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
    private func describe(_ error: Error, operation: ScanOperation) -> String {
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
            default: return "This phone couldn't save the step, so nothing was written."
            }
        }
        if case .write = operation {
            return "The write stopped before it finished. Hold the same card again to finish it."
        }
        return "The card didn't answer as an NTAG 424 DNA."
    }

    /// Reports once, on the main queue, and clears the active session first, so the later invalidation is ignored.
    private func settle(_ session: NFCTagReaderSession, _ outcome: ScanOutcome) {
        guard session === active, let completion else { return }
        active = nil
        inFlight = false
        self.completion = nil
        completion(outcome)
    }
}

private func randomBytes16() throws -> [UInt8] {
    var bytes = [UInt8](repeating: 0, count: 16)
    guard SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes) == errSecSuccess else {
        throw ReadOnlyCheckError.layout("random source")
    }
    return bytes
}
