// Offline NFC provisioning station (iPhone). This build is read-only: it scans a
// card and reports chip type and whether key 0 is still the factory key.
import SwiftUI

@main
struct NFCStationApp: App {
    var body: some Scene {
        WindowGroup { ScanView() }
    }
}
