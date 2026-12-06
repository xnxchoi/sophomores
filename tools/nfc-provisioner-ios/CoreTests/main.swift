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

// Write-path secure messaging against the ntag424 section (NXP-published exchanges, same file the Node core emits).
if let ntag = root["ntag424"] as? [String: Any],
   let ev2 = ntag["ev2First"] as? [[String: String]],
   let commands = ntag["secureCommands"] as? [[String: Any]],
   let station = ntag["stationFileSettings"] as? [String: String] {
    do {
        for v in ev2 {
            let part2 = try ev2FirstPart2(key: hexBytes(v["key"]!), encryptedRndB: hexBytes(v["part1Answer"]!), rndA: hexBytes(v["rndA"]!))
            check(hexString(part2.apdu) == v["part2"]!.lowercased(), "ntag424 EV2First part 2: \(v["source"]!)")
            let session = try ev2FirstSession(key: hexBytes(v["key"]!), encryptedRndB: hexBytes(v["part1Answer"]!),
                                              rndA: hexBytes(v["rndA"]!), response: hexBytes(v["part2Answer"]!))
            check(session.map { hexString($0.ti) } == v["cardTi"]!.lowercased(), "ntag424 EV2First TI")
            check(session.map { hexString($0.encKey) + hexString($0.macKey) } == (v["encKey"]! + v["macKey"]!).lowercased(),
                  "ntag424 EV2First session keys")
        }
        for v in commands {
            let s = v["session"] as! [String: Any]
            let make = { NtagSession(ti: hexBytes(s["ti"] as! String), encKey: hexBytes(s["encKey"] as! String),
                                     macKey: hexBytes(s["macKey"] as! String), cmdCtr: v["cmdCtr"] as! Int) }
            let session = make()
            let header = hexBytes(v["header"] as! String)[0]
            let data = hexBytes(v["data"] as! String)
            let kind = v["command"] as! String
            let keyVersion = UInt8((v["keyVer"] as? Int) ?? 0)
            let apdu: [UInt8]
            switch kind {
            case "changeFileSettings": apdu = try changeFileSettings(session, fileNo: header, settings: data)
            case "changeFactoryKey": apdu = try changeFactoryKey(session, keyNo: header, newKey: data, keyVersion: keyVersion)
            default: apdu = try changeAuthKey(session, keyNo: header, newKey: data, keyVersion: keyVersion)
            }
            check(hexString(apdu) == (v["apdu"] as! String).lowercased(), "ntag424 \(v["source"] as! String)")
            let answer = hexBytes(v["answer"] as! String)
            try session.acceptResponse(data: answer, sw: 0x9100, endsSession: kind == "changeAuthKey")
            if kind != "changeAuthKey" {
                check(session.cmdCtr == (v["cmdCtr"] as! Int) + 1, "ntag424 counter advances on a verified answer")
                var flipped = answer; flipped[7] ^= 0x01
                let other = make()
                _ = try changeFileSettings(other, fileNo: header, settings: data) // any command at this counter
                var rejected = false
                do { try other.acceptResponse(data: flipped, sw: 0x9100) } catch { rejected = true }
                check(rejected, "ntag424 flipped response MAC rejected")
            }
        }
        check(hexString(ntagCrc32(hexBytes("F3847D627727ED3BC9C4CC050489B966"))) == "789dfadc", "ntag424 CRC32 (AN12196 Table 25)")
        check(hexString(try sdmFileSettings(.station)) == station["data"]!.lowercased(), "ntag424 station file settings match Node")
    } catch {
        check(false, "ntag424: \(error)")
    }
} else {
    check(false, "ntag424 section missing from the vector file")
}

// CommMode.MAC (GetFileSettings, AN12196 Table 7) and malformed EV2First lengths.
if let ntag = root["ntag424"] as? [String: Any], let macCommands = ntag["macCommands"] as? [[String: Any]] {
    do {
        for v in macCommands {
            let s = v["session"] as! [String: Any]
            let session = NtagSession(ti: hexBytes(s["ti"] as! String), encKey: hexBytes(s["encKey"] as! String),
                                      macKey: hexBytes(s["macKey"] as! String), cmdCtr: v["cmdCtr"] as! Int)
            check(hexString(try getFileSettings(session, fileNo: hexBytes(v["header"] as! String)[0])) == (v["apdu"] as! String).lowercased(),
                  "ntag424 \(v["source"] as! String) command")
            let answer = hexBytes(v["answer"] as! String)
            check(try session.acceptDataResponse(data: answer, sw: 0x9100) == Array(answer.prefix(answer.count - 8)),
                  "ntag424 \(v["source"] as! String) response MAC")
        }
        let factory = (ntag["factoryFile02Settings"] as! [String: String])["answer"]!.lowercased()
        check(hexString(factoryFile02Settings) == factory, "factory file 02h settings match Node")
        let zero = [UInt8](repeating: 0, count: 16)
        for (rndB, rndA, response) in [([UInt8](repeating: 0, count: 15), zero, [UInt8](repeating: 0, count: 32)),
                                       (zero, [UInt8](repeating: 0, count: 15), [UInt8](repeating: 0, count: 32)),
                                       (zero, zero, [UInt8](repeating: 0, count: 31))] {
            check(try ev2FirstSession(key: zero, encryptedRndB: rndB, rndA: rndA, response: response) == nil,
                  "EV2First rejects lengths \(rndB.count)/\(rndA.count)/\(response.count)")
        }
        check(try ev2FirstVerify(key: zero, rndA: [1], response: [UInt8](repeating: 0, count: 32)) == nil, "EV2First verify rejects a short RndA")
    } catch {
        check(false, "ntag424 MAC mode: \(error)")
    }
} else {
    check(false, "ntag424 macCommands missing from the vector file")
}

// Provisioning sequence: replay the Node station's recorded simulator runs (vector file `stationRuns`).
// Swift must send exactly the recorded commands, given the recorded card answers, and end the same way.
if let station = root["stationRuns"] as? [String: Any], let runs = station["runs"] as? [[String: Any]] {
    let stationRoot = hexBytes(station["rootHex"] as! String)
    let ref = station["cardRef"] as! String
    for run in runs {
        let name = run["name"] as! String
        var exchanges = run["exchanges"] as! [[String: Any]]
        var randoms = (run["rndA"] as! [String]).map(hexBytes)
        var journal: [JournalEntry] = []
        var mismatch = false
        struct Lost: Error {}
        let outcome: [String: Any]
        do {
            let result = try await provisionCard(root: stationRoot, cardRef: ref, epoch: 1, send: { apdu in
                guard !exchanges.isEmpty else { mismatch = true; throw Lost() }
                let next = exchanges.removeFirst()
                if hexString(apdu) != next["command"] as! String { mismatch = true; throw Lost() }
                if next["lost"] as? Bool == true { throw Lost() }
                return (hexBytes(next["response"] as! String), UInt16(next["sw"] as! String, radix: 16)!)
            }, journal: { journal.append($0) }, randomA: { randoms.removeFirst() })
            outcome = ["result": "done", "steps": result.steps.map(\.rawValue), "readbackCounter": result.readbackCounter]
        } catch let aborted as ProvisionAborted {
            outcome = ["result": aborted.outcome.rawValue, "step": aborted.step.rawValue]
        }
        check(!mismatch && exchanges.isEmpty && randoms.isEmpty, "station run \(name): same commands as Node")
        let expected = run["outcome"] as! [String: Any]
        check(NSDictionary(dictionary: outcome).isEqual(to: expected), "station run \(name): same ending as Node")
        let firstWrite = (run["exchanges"] as! [[String: Any]]).firstIndex { ["00d6", "905f", "90c4"].contains(String(($0["command"] as! String).prefix(4))) }
        if firstWrite != nil { check(journal.contains { $0.step == .journal }, "station run \(name): journal before the first write") }
    }
} else {
    check(false, "stationRuns section missing from the vector file")
}

// Setup-key backup: the sealed round trip, and every refused form.
func rejects(_ body: () throws -> Void) -> Bool {
    do { try body(); return false } catch { return true }
}
let rootBytes: [UInt8] = (0..<16).map { UInt8($0 * 16 + 3) }
let backupPassphrase = "backup passphrase 12+"
let plainBackup = try! rootBackupJSON(root: rootBytes)
check((try? parseRootBackup(plainBackup)) == rootBytes, "backup: plain round trip")
let sealedBackup = try! sealBundle(json: plainBackup, passphrase: backupPassphrase)
check((try? parseRootBackup(try openBundle(sealed: sealedBackup, passphrase: backupPassphrase))) == rootBytes, "backup: sealed round trip")
check(rejects { _ = try openBundle(sealed: sealedBackup, passphrase: "wrong passphrase here") }, "backup: wrong passphrase refused")
check(rejects { _ = try rootBackupJSON(root: [1, 2, 3]) }, "backup: wrong key length refused on encode")
let goodHex = hexString(rootBytes)
let malformedBackups = [
    "{\"format\":\"sph-nfc-root-backup/v2\",\"root\":\"\(goodHex)\"}",
    "{\"format\":\"sph-nfc-root-backup/v1\",\"root\":\"\(String(goodHex.dropLast()))\"}",
    "{\"format\":\"sph-nfc-root-backup/v1\",\"root\":\"\(goodHex.uppercased())\"}",
    "{\"format\":\"sph-nfc-root-backup/v1\",\"root\":\"\(goodHex)\",\"extra\":1}",
    "not json",
]
for text in malformedBackups {
    check(rejects { _ = try parseRootBackup(Data(text.utf8)) }, "backup: refused malformed form")
}

// Journal tail: only an unterminated last line is split off; complete lines are kept as they are.
let tornCases: [(String, String, String)] = [
    ("a\nb\n", "a\nb\n", ""),
    ("a\nb", "a\n", "b"),
    ("abc", "", "abc"),
    ("", "", ""),
]
for (input, complete, torn) in tornCases {
    let split = splitTornJournalTail(Data(input.utf8))
    check(split.complete == Data(complete.utf8) && split.torn == Data(torn.utf8), "journal tail split: \(input.debugDescription)")
}

// Typed journal: valid lines parse; a missing or malformed field refuses instead of being skipped.
func journalLineText(_ overrides: [String: Any] = [:]) -> Data {
    var object: [String: Any] = ["time": "2026-12-07T00:00:00Z", "cardRef": String(repeating: "A", count: 21) + "Q",
                                 "uidHex": "04a1b2c3d4e5f6", "epoch": 1, "rootId": "0123456789abcdef", "step": "identify"]
    for (key, value) in overrides { object[key] = value }
    if overrides["drop"] != nil { object.removeValue(forKey: overrides["drop"] as! String) }
    return (try! JSONSerialization.data(withJSONObject: object.filter { $0.key != "drop" }, options: [.sortedKeys])) + Data("\n".utf8)
}
check((try? parseJournal(journalLineText())).map { $0.count } == 1, "journal: a valid line parses")
check(rejects { _ = try parseJournal(journalLineText(["drop": "rootId"])) }, "journal: a line missing rootId refuses")
check(rejects { _ = try parseJournal(journalLineText(["drop": "step"])) }, "journal: a line missing step refuses")
check(rejects { _ = try parseJournal(journalLineText(["uidHex": "NOTHEX"])) }, "journal: a bad uid refuses")
check(rejects { _ = try parseJournal(journalLineText(["step": "not-a-step"])) }, "journal: an unknown step refuses")
check(rejects { _ = try parseJournal(journalLineText(["extra": 1])) }, "journal: an extra field refuses")
let twoRecords = try! parseJournal(journalLineText() + journalLineText(["step": "key-1"]))
let resumed = try! journalResume(uidHex: "04a1b2c3d4e5f6", in: twoRecords)
check(resumed?.cardRef == String(repeating: "A", count: 21) + "Q", "journal: resume returns the card's ref")
check(try! journalResume(uidHex: "00000000000000", in: twoRecords) == nil, "journal: an unknown UID has no resume")
let otherRef = String(repeating: "B", count: 21) + "Q"
let conflicting = try! parseJournal(journalLineText() + journalLineText(["cardRef": otherRef]))
check(rejects { _ = try journalResume(uidHex: "04a1b2c3d4e5f6", in: conflicting) }, "journal: two refs for one UID refuse")

// Setup history: the setup-root id and the backup flag round trip; anything else refuses.
let historyRoot = "0123456789abcdef"
let history = try! parseHistory(try! historyJSON(rootId: historyRoot, backupSealed: true))
check(history.rootId == historyRoot && history.backupSealed, "history: round trip with the backup flag")
check((try? parseHistory(try! historyJSON(rootId: historyRoot, backupSealed: false)))?.backupSealed == false, "history: flag false round trip")
check(rejects { _ = try historyJSON(rootId: "XYZ", backupSealed: false) }, "history: a bad root id refuses on encode")
check(rejects { _ = try parseHistory(Data("{\"setupStarted\":true}".utf8)) }, "history: the old marker shape refuses")
check(rejects { _ = try parseHistory(Data("{\"format\":\"sph-nfc-history/v1\",\"setupRootId\":\"\(historyRoot)\",\"backupSealed\":true,\"x\":1}".utf8)) }, "history: an extra field refuses")
check(rejects { _ = try parseHistory(Data("{\"format\":\"sph-nfc-history/v1\",\"setupRootId\":\"\(historyRoot)\",\"backupSealed\":\"yes\"}".utf8)) }, "history: a non-boolean flag refuses")

// Operation gate: one operation, released once after both the card task and the session end.
var gate = ScanGate()
check(gate.handle(.begin) == [.startSession], "gate: begin starts a session")
check(gate.handle(.begin) == [.refuse], "gate: a second begin while claimed is refused")
check(gate.handle(.detected) == [.connect], "gate: detection connects")
check(gate.handle(.detected) == [.ignore], "gate: a repeated detection is ignored")
check(gate.handle(.connected) == [.startRun], "gate: connected starts the card task")
check(gate.handle(.runEnded) == [.invalidateSession], "gate: the task ending waits for the session")
check(gate.handle(.sessionEnded) == [.release], "gate: the session ending releases once")
check(gate.handle(.sessionEnded) == [.ignore] && gate.handle(.runEnded) == [.ignore], "gate: late events after release are ignored")
check(gate.handle(.connected) == [.ignore], "gate: a late connect after release is ignored")
check(gate.handle(.begin) == [.startSession], "gate: a new operation starts after release")
var mid = ScanGate()
_ = mid.handle(.begin); _ = mid.handle(.detected); _ = mid.handle(.connected)
check(mid.handle(.sessionEnded) == [], "gate: a cancel mid-run keeps the operation claimed")
check(mid.handle(.runEnded) == [.invalidateSession, .release], "gate: the task ending after a cancel releases once")
var early = ScanGate()
_ = early.handle(.begin)
check(early.handle(.sessionEnded) == [.release], "gate: a cancel before detection releases")
var duringConnect = ScanGate()
_ = duringConnect.handle(.begin); _ = duringConnect.handle(.detected)
check(duringConnect.handle(.sessionEnded) == [], "gate: a cancel during connect waits for the connect callback")
check(duringConnect.handle(.connected) == [.release], "gate: a connect callback after a cancel releases without a task")
var failed = ScanGate()
_ = failed.handle(.begin); _ = failed.handle(.detected)
check(failed.handle(.connectFailed) == [.invalidateSession], "gate: a failed connect invalidates the session")
check(failed.handle(.sessionEnded) == [.release], "gate: the failed session releases once")

print(failures == 0 ? "core vectors: all checks passed" : "core vectors: \(failures) failure(s)")
exit(failures == 0 ? 0 : 1)
