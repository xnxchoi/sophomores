// The Keychain item that holds the setup key. The store talks to this protocol only, so the recovery tests can run
// against an in-memory vault, and the device uses KeychainVault: this device only, never synced, passcode-gated.
import Foundation
import Security

protocol SetupKeyVault: AnyObject {
    /// The stored key, or nil when there is none. A read error throws.
    func read() throws -> [UInt8]?
    /// Stores a key where none is. A key that is already stored throws; nothing is overwritten.
    func write(_ key: [UInt8]) throws
    /// Removes the stored key. Used only to undo a key that could not be recorded in the history.
    func delete()
}

final class KeychainVault: SetupKeyVault {
    private let service = "co.sophomores.nfc-station"
    private let account = "setup-root-v1"

    private var query: [String: Any] {
        [kSecClass as String: kSecClassGenericPassword,
         kSecAttrService as String: service,
         kSecAttrAccount as String: account,
         kSecAttrSynchronizable as String: false]
    }

    func read() throws -> [UInt8]? {
        var query = self.query
        query[kSecReturnData as String] = true
        var item: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &item)
        if status == errSecItemNotFound { return nil }
        guard status == errSecSuccess else { throw StationStoreError.keychain(status) }
        guard let data = item as? Data, data.count == 16 else { throw StationStoreError.badSetupKey }
        return [UInt8](data)
    }

    func write(_ key: [UInt8]) throws {
        var item = query
        item[kSecValueData as String] = Data(key)
        item[kSecAttrAccessible as String] = kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly
        let status = SecItemAdd(item as CFDictionary, nil)
        guard status == errSecSuccess else { throw StationStoreError.keychain(status) }
    }

    func delete() {
        SecItemDelete(query as CFDictionary)
    }
}
