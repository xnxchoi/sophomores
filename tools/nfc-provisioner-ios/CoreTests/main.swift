// Runs the shared vector file (scripts/nfc-station/vectors/station-vectors.json) against the Swift core.
// Usage: core-tests <path to station-vectors.json>. Exit 1 on any mismatch.
import Foundation

func hexBytes(_ hex: String) -> [UInt8] {
    var out: [UInt8] = []
    var index = hex.startIndex
    while index < hex.endIndex {
        let next = hex.index(index, offsetBy: 2)
        out.append(UInt8(hex[index..<next], radix: 16)!)
        index = next
    }
    return out
}
func hexString(_ bytes: [UInt8]) -> String { bytes.map { String(format: "%02x", $0) }.joined() }
var failures = 0
func check(_ ok: Bool, _ message: String) {
    if !ok { failures += 1; print("FAIL: \(message)") }
}

let path = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : ""
guard let data = FileManager.default.contents(atPath: path),
      let root = try JSONSerialization.jsonObject(with: data) as? [String: Any] else {
    print("FAIL: vector file unreadable"); exit(1)
}
check(root["schema"] as? String == "sph-nfc-station-vectors/v1", "schema")

for v in root["cmac"] as! [[String: String]] {
    let tag = try aesCmac(key: hexBytes(v["key"]!), message: hexBytes(v["message"]!))
    check(hexString(tag) == v["tag"], "RFC 4493 CMAC \(v["message"]!.count / 2) bytes")
}
for v in root["an10922"] as! [[String: String]] {
    let key = try diversifyStationKey(root: hexBytes(v["root"]!), input: hexBytes(v["input"]!))
    check(hexString(key) == v["key"], "AN10922 input \(v["input"]!)")
}
for v in root["file02h"] as! [[String: String]] {
    let file = try buildFile02h(cardRef: v["ref"]!)
    check(hexString(file) == v["hex"], "file 02h for \(v["ref"]!)")
}
for v in root["stationKeyInputs"] as! [[String: Any]] {
    let input = try stationKeyInput(uid: hexBytes(v["uidHex"] as! String), slot: UInt8(v["slot"] as! Int), epoch: UInt8(v["epoch"] as! Int))
    check(hexString(input) == v["hex"] as? String, "station key input slot \(v["slot"]!)")
}
for v in root["stationKeys"] as! [[String: Any]] {
    let key = try deriveCardKey(root: hexBytes(v["rootHex"] as! String), uid: hexBytes(v["uidHex"] as! String),
                                slot: UInt8(v["slot"] as! Int), epoch: UInt8(v["epoch"] as! Int))
    check(hexString(key) == v["keyHex"] as? String, "station key slot \(v["slot"]!)")
}

// Bundle round trip in Swift only; cross-language opening is checked separately against Node.
let plain = Data("{\"format\":\"sph-nfc-bundle/v1\"}".utf8)
do {
    let sealed = try sealBundle(json: plain, passphrase: "correct horse battery staple")
    check(try openBundle(sealed: sealed, passphrase: "correct horse battery staple") == plain, "bundle round trip")
    var tampered = sealed; tampered[tampered.count - 1] ^= 0x01
    var rejected = false
    do { _ = try openBundle(sealed: tampered, passphrase: "correct horse battery staple") } catch { rejected = true }
    check(rejected, "tampered bundle rejected")
    if CommandLine.arguments.count > 2 {
        try sealed.write(to: URL(fileURLWithPath: CommandLine.arguments[2]))
    }
} catch {
    check(false, "bundle: \(error)")
}

print(failures == 0 ? "core vectors: all checks passed" : "core vectors: \(failures) failure(s)")
exit(failures == 0 ? 0 : 1)
