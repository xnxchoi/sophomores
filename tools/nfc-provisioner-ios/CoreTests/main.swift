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

// Read-only check against the published AN12196 exchanges (Tables 9, 12, 14).
// The fake card answers only the commands the check may send; anything else fails.
check(hexString(Ntag424.selectApplication) == "00a4040c07d276000085010100", "ISOSelect NDEF application APDU")
check(hexString(Ntag424.authenticateEV2FirstPart1(keyNo: 0)) == "9071000002000000", "EV2First part 1 APDU")
do {
    let part2 = try ev2FirstPart2(key: Ntag424.factoryKey, encryptedRndB: hexBytes("a04c124213c186f22399d33ac2a30215"),
                                  rndA: hexBytes("13c5db8a5930439fc3def9a4c675360f"))
    check(hexString(part2.apdu) == "90af000020" + "35c3e05a752e0144bac0de51c1f22c56b34408a23d8aea266cab947ea8e0118d" + "00",
          "EV2First part 2 APDU (AN12196 Table 14)")
    let ti = try ev2FirstVerify(key: Ntag424.factoryKey, rndA: part2.rndA,
                                response: hexBytes("3fa64db5446d1f34cd6ea311167f5e4985b89690c04a05f17fa7ab2f08120663"))
    check(ti.map(hexString) == "9d00c4df", "EV2First card proof gives TI 9D00C4DF")
    check(try ev2FirstVerify(key: [UInt8](repeating: 1, count: 16), rndA: part2.rndA,
                             response: hexBytes("3fa64db5446d1f34cd6ea311167f5e4985b89690c04a05f17fa7ab2f08120663")) == nil,
          "EV2First proof rejected under a different key")

    var sentINS: [UInt8] = []
    let answers: [String: (String, UInt16)] = [
        "00a4040c07d276000085010100": ("", 0x9000),
        "9060000000": ("04040830001105", 0x91AF),
        "9071000002000000": ("a04c124213c186f22399d33ac2a30215", 0x91AF),
        hexString(part2.apdu): ("3fa64db5446d1f34cd6ea311167f5e4985b89690c04a05f17fa7ab2f08120663", 0x9100),
    ]
    var versionFrames = ["04040201011105", "04968caa5c5e80cd65935d402118"]
    let report = try await runReadOnlyCheck(send: { apdu in
        sentINS.append(apdu[1])
        if hexString(apdu) == "90af000000", !versionFrames.isEmpty {
            let frame = versionFrames.removeFirst()
            return (hexBytes(frame), versionFrames.isEmpty ? 0x9100 : 0x91AF)
        }
        guard let answer = answers[hexString(apdu)] else { throw ReadOnlyCheckError.layout("unexpected APDU") }
        return (hexBytes(answer.0), answer.1)
    }, randomA: { hexBytes("13c5db8a5930439fc3def9a4c675360f") })
    check(report.key0 == .factoryDefault, "read-only check reports the factory key")
    check(report.version.isNtag424DNA && hexString(report.version.uid) == "04968caa5c5e80", "GetVersion parsed (AN12196 Table 12)")
    check(Set(sentINS).isSubset(of: [0xA4, 0x60, 0xAF, 0x71]), "read-only check sends only select, GetVersion, additional frame, authenticate")
} catch {
    check(false, "read-only check: \(error)")
}

print(failures == 0 ? "core vectors: all checks passed" : "core vectors: \(failures) failure(s)")
exit(failures == 0 ? 0 : 1)
