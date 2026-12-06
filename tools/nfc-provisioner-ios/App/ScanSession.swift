// CoreNFC transport for the station's two operations: the read-only check and one card's provisioning.
// Finds one ISO 7816 tag, runs the operation on its APDU channel and closes the session. Never logs APDUs,
// UIDs, refs or key material. The write path only starts after the owner has set up the setup key.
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

final class ScanSession: NSObject, NFCTagReaderSessionDelegate {
    static var isAvailable: Bool { NFCTagReaderSession.readingAvailable }

    private var session: NFCTagReaderSession?
    private var completion: ((ScanOutcome) -> Void)?
    private var operation: ScanOperation = .check

    func begin(_ operation: ScanOperation, completion: @escaping (ScanOutcome) -> Void) {
        guard Self.isAvailable else {
            completion(.failed("This device can't read NFC cards."))
            return
        }
        self.operation = operation
        self.completion = completion
        session = NFCTagReaderSession(pollingOption: .iso14443, delegate: self, queue: nil)
        session?.alertMessage = "Hold the card near the top of the iPhone."
        session?.begin()
    }

    func tagReaderSessionDidBecomeActive(_ session: NFCTagReaderSession) {}

    func tagReaderSession(_ session: NFCTagReaderSession, didInvalidateWithError error: Error) {
        let cancelled = (error as? NFCReaderError)?.code == .readerSessionInvalidationErrorUserCanceled
        finish(.failed(cancelled ? "Scan cancelled." : "Scan stopped before it finished."))
    }

    func tagReaderSession(_ session: NFCTagReaderSession, didDetect tags: [NFCTag]) {
        guard tags.count == 1, case let .iso7816(tag) = tags[0] else {
            session.invalidate(errorMessage: "Hold one NTAG 424 DNA card at a time.")
            return
        }
        session.connect(to: tags[0]) { [weak self] error in
            guard error == nil else {
                session.invalidate(errorMessage: "Couldn't connect to the card.")
                return
            }
            Task { await self?.run(on: tag, session: session) }
        }
    }

    private func run(on tag: NFCISO7816Tag, session: NFCTagReaderSession) async {
        let send: SendAPDU = { bytes in
            guard let apdu = NFCISO7816APDU(data: Data(bytes)) else { throw ReadOnlyCheckError.layout("APDU encoding") }
            let (data, sw1, sw2) = try await tag.sendCommand(apdu: apdu)
            return ([UInt8](data), UInt16(sw1) << 8 | UInt16(sw2))
        }
        do {
            switch operation {
            case .check:
                let report = try await runReadOnlyCheck(send: send, randomA: randomBytes16)
                finish(.report(report))
            case let .write(root):
                let count = try await writeCard(root: root, send: send)
                finish(.wrote(batchCount: count))
            }
            session.alertMessage = "Done."
            session.invalidate()
        } catch {
            let message = describe(error)
            finish(.failed(message))
            session.invalidate(errorMessage: message)
        }
    }

    /// One card: identify, resume its journal ref or start a new one, provision, add to the batch.
    private func writeCard(root: [UInt8], send: @escaping SendAPDU) async throws -> Int {
        let store = StationStore.shared
        let uid = try await readUID(send: send)
        let uidHex = uid.map { String(format: "%02x", $0) }.joined()
        let resumed = store.journalRef(forUid: uid)
        let cardRef = try resumed?.cardRef ?? newCardRef()
        let result = try await provisionCard(
            root: root, cardRef: cardRef, epoch: 1, send: send,
            journal: { try store.appendJournal($0) },
            expectedUidHex: resumed == nil ? nil : uidHex,
            expectedRootId: resumed?.rootId,
            randomA: randomBytes16
        )
        try store.addToBatch(try BatchCard(cardRef: cardRef, result: result, epoch: 1))
        return store.batch().count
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

    private func describe(_ error: Error) -> String {
        if let aborted = error as? ProvisionAborted {
            return aborted.outcome == .quarantine
                ? "Set this card aside. The station won't write to it."
                : "Hold the same card again to finish it."
        }
        if error is StationStoreError { return "This phone couldn't save the step, so nothing was written." }
        return "The card didn't answer as an NTAG 424 DNA."
    }

    /// Reports once, on the main queue. The result is queued before invalidate(), so the later
    /// didInvalidate finds no completion and does nothing.
    private func finish(_ outcome: ScanOutcome) {
        DispatchQueue.main.async {
            guard let completion = self.completion else { return }
            self.completion = nil
            completion(outcome)
        }
    }
}

private func randomBytes16() throws -> [UInt8] {
    var bytes = [UInt8](repeating: 0, count: 16)
    guard SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes) == errSecSuccess else {
        throw ReadOnlyCheckError.layout("random source")
    }
    return bytes
}
