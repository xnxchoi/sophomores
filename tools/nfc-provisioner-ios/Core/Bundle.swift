// Sealed batch bundle, byte-compatible with scripts/nfc-station/bundle.ts:
// MAGIC "SPHNFCB2" || salt(16) || iv(12) || tag(16) || ciphertext, AES-256-GCM
// with the magic as AAD, key from PBKDF2-HMAC-SHA256 (600,000 rounds). Fails closed.
import CommonCrypto
import CryptoKit
import Foundation

let bundleMagic: [UInt8] = Array("SPHNFCB2".utf8)
let pbkdf2Rounds: UInt32 = 600_000

func bundleKey(passphrase: String, salt: [UInt8]) throws -> SymmetricKey {
    guard passphrase.utf8.count >= 12 else { throw NFCCoreError.bundle("passphrase must be at least 12 characters") }
    var key = [UInt8](repeating: 0, count: 32)
    let status = CCKeyDerivationPBKDF(
        CCPBKDFAlgorithm(kCCPBKDF2),
        passphrase, passphrase.utf8.count,
        salt, salt.count,
        CCPseudoRandomAlgorithm(kCCPRFHmacAlgSHA256), pbkdf2Rounds,
        &key, key.count)
    guard status == kCCSuccess else { throw NFCCoreError.crypto(status) }
    return SymmetricKey(data: key)
}

func randomBytes(_ count: Int) throws -> [UInt8] {
    var out = [UInt8](repeating: 0, count: count)
    guard SecRandomCopyBytes(kSecRandomDefault, count, &out) == errSecSuccess else {
        throw NFCCoreError.bundle("system randomness unavailable")
    }
    return out
}

/// Seals canonical JSON bytes of a bundle. Validation of the bundle shape stays on the Node side.
public func sealBundle(json: Data, passphrase: String) throws -> Data {
    let salt = try randomBytes(16)
    let iv = try randomBytes(12)
    let box = try AES.GCM.seal(json, using: try bundleKey(passphrase: passphrase, salt: salt),
                               nonce: try AES.GCM.Nonce(data: Data(iv)), authenticating: Data(bundleMagic))
    return Data(bundleMagic) + Data(salt) + Data(iv) + box.tag + box.ciphertext
}

/// Fails closed: any header, tag or key problem throws and yields no plaintext.
public func openBundle(sealed: Data, passphrase: String) throws -> Data {
    let bytes = [UInt8](sealed)
    guard bytes.count > bundleMagic.count + 16 + 12 + 16, Array(bytes[0..<8]) == bundleMagic else {
        throw NFCCoreError.bundle("bundle header rejected")
    }
    var offset = 8
    let salt = Array(bytes[offset..<(offset + 16)]); offset += 16
    let iv = Array(bytes[offset..<(offset + 12)]); offset += 12
    let tag = Array(bytes[offset..<(offset + 16)]); offset += 16
    let ciphertext = Array(bytes[offset...])
    let box = try AES.GCM.SealedBox(nonce: try AES.GCM.Nonce(data: Data(iv)), ciphertext: Data(ciphertext), tag: Data(tag))
    return try AES.GCM.open(box, using: try bundleKey(passphrase: passphrase, salt: salt), authenticating: Data(bundleMagic))
}
