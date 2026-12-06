// The one-operation gate for an NFC session. Every event is delivered on one executor (the main queue), and each
// returns the actions to take. An operation is released exactly once, and only after the card task and the NFC
// session have both ended. A late event after release is ignored, and a second detection is ignored.
public struct ScanGate: Equatable {
    public enum Event: Equatable { case begin, detected, connected, connectFailed, runEnded, sessionEnded }
    public enum Action: Equatable { case refuse, startSession, connect, startRun, invalidateSession, release, ignore }

    public private(set) var claimed = false
    public private(set) var detected = false
    public private(set) var connected = false
    public private(set) var runDone = false
    public private(set) var sessionDone = false

    public init() {}

    public mutating func handle(_ event: Event) -> [Action] {
        switch event {
        case .begin:
            guard !claimed else { return [.refuse] }
            claimed = true
            return [.startSession]
        case .detected:
            guard claimed, !detected, !sessionDone else { return [.ignore] }
            detected = true
            return [.connect]
        case .connected:
            guard claimed, detected, !connected, !runDone else { return [.ignore] }
            connected = true
            if sessionDone {
                // Cancelled while connecting: no card task will start, so this operation ends here.
                runDone = true
                return releaseIfReady()
            }
            return [.startRun]
        case .connectFailed:
            guard claimed, detected, !connected, !runDone else { return [.ignore] }
            connected = true
            runDone = true
            return [.invalidateSession] + releaseIfReady()
        case .runEnded:
            guard claimed, !runDone else { return [.ignore] }
            runDone = true
            return [.invalidateSession] + releaseIfReady()
        case .sessionEnded:
            guard claimed, !sessionDone else { return [.ignore] }
            sessionDone = true
            return releaseIfReady()
        }
    }

    private mutating func releaseIfReady() -> [Action] {
        guard claimed, sessionDone, runDone || !detected else { return [] }
        claimed = false
        detected = false
        connected = false
        runDone = false
        sessionDone = false
        return [.release]
    }
}
