// CoreNFC transport for the read-only check. Finds one ISO 7816 tag, hands its
// APDU channel to runReadOnlyCheck (Core/ReadOnlyCheck.swift) and closes the
// session. Never logs APDUs, the UID or key material.
import CoreNFC
import Foundation
import Security

enum ScanOutcome {
    case report(ReadOnlyReport)
    case failed(String)
}

final class ScanSession: NSObject, NFCTagReaderSessionDelegate {
    static var isAvailable: Bool { NFCTagReaderSession.readingAvailable }

    private var session: NFCTagReaderSession?
    private var completion: ((ScanOutcome) -> Void)?

    func begin(completion: @escaping (ScanOutcome) -> Void) {
        guard Self.isAvailable else {
            completion(.failed("This device can't read NFC cards."))
            return
        }
        self.completion = completion
        session = NFCTagReaderSession(pollingOption: .iso14443, delegate: self, queue: nil)
        session?.alertMessage = "Hold the card near the top of the iPhone."
        session?.begin()
    }

    func tagReaderSessionDidBecomeActive(_ session: NFCTagReaderSession) {}

    func tagReaderSession(_ session: NFCTagReaderSession, didInvalidateWithError error: Error) {
        let cancelled = (error as? NFCReaderError)?.code == .readerSessionInvalidationErrorUserCanceled
        finish(.failed(cancelled ? "Scan cancelled." : "Scan stopped before the check finished."))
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
            Task { await self?.check(tag: tag, session: session) }
        }
    }

    private func check(tag: NFCISO7816Tag, session: NFCTagReaderSession) async {
        do {
            let report = try await runReadOnlyCheck(send: { bytes in
                guard let apdu = NFCISO7816APDU(data: Data(bytes)) else { throw ReadOnlyCheckError.layout("APDU encoding") }
                let (data, sw1, sw2) = try await tag.sendCommand(apdu: apdu)
                return ([UInt8](data), UInt16(sw1) << 8 | UInt16(sw2))
            }, randomA: {
                var bytes = [UInt8](repeating: 0, count: 16)
                guard SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes) == errSecSuccess else {
                    throw ReadOnlyCheckError.layout("random source")
                }
                return bytes
            })
            finish(.report(report))
            session.alertMessage = "Check finished."
            session.invalidate()
        } catch {
            finish(.failed("The card didn't answer as an NTAG 424 DNA."))
            session.invalidate(errorMessage: "The card didn't answer as an NTAG 424 DNA.")
        }
    }

    /// Reports once, on the main queue (the session's delegate queue). The result is
    /// queued before invalidate(), so the later didInvalidate callback finds no
    /// completion and does nothing.
    private func finish(_ outcome: ScanOutcome) {
        DispatchQueue.main.async {
            guard let completion = self.completion else { return }
            self.completion = nil
            completion(outcome)
        }
    }
}
