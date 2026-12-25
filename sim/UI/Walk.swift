import XCTest

/// 진짜 단축어 앱과 사파리를 사람처럼 눌러 본다. 화면은 작은 그림으로 로그에 남긴다
final class Walk: XCTestCase {
    let board = XCUIApplication(bundleIdentifier: "com.apple.springboard"), safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    let cuts = XCUIApplication(bundleIdentifier: "com.apple.shortcuts"), web = XCUIApplication(bundleIdentifier: "com.apple.webapp")
    let site = "https://range1004.github.io/smart-ledger-app/"
    var count = 0

    override func setUp() { continueAfterFailure = true }

    func shot(_ name: String, _ app: XCUIApplication? = nil) {
        count += 1
        let raw = XCUIScreen.main.screenshot().image, w: CGFloat = 300, h = w * raw.size.height / raw.size.width
        let f = UIGraphicsImageRendererFormat(); f.scale = 1
        let small = UIGraphicsImageRenderer(size: CGSize(width: w, height: h), format: f).image { _ in raw.draw(in: CGRect(x: 0, y: 0, width: w, height: h)) }
        print("SHOT \(count)-\(name) \(small.jpegData(compressionQuality: 0.5)!.base64EncodedString())")
        if let app { print("TREE \(name)"); for l in app.debugDescription.split(separator: "\n") where l.contains("label:") || l.contains("identifier:") { print("T " + l.trimmingCharacters(in: .whitespaces).prefix(220)) } }
    }
    func find(_ app: XCUIApplication, _ words: [String], _ t: TimeInterval = 8, part: Bool = false) -> XCUIElement? {
        let p = NSCompoundPredicate(orPredicateWithSubpredicates: words.flatMap { [NSPredicate(format: part ? "label CONTAINS %@" : "label == %@", $0), NSPredicate(format: "identifier == %@", $0)] }), end = Date().addingTimeInterval(t)
        repeat {
            for q in [app.buttons, app.cells, app.links, app.switches, app.staticTexts, app.otherElements] { let e = q.matching(p).firstMatch; if e.exists { return e } }
            usleep(300_000)
        } while Date() < end
        return nil
    }
    @discardableResult func tap(_ app: XCUIApplication, _ words: [String], _ t: TimeInterval = 8, part: Bool = false) -> Bool {
        guard let e = find(app, words, t, part: part) else { print("없음 \(words)"); return false }
        print("누름 \(e.label) \(e.frame)"); if e.isHittable { e.tap() } else { e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
        return true
    }
    /// 묻는 창이 뜨는 대로 허용하고, 뜬 글을 적어 둔다
    func allow(_ seconds: TimeInterval, _ name: String) {
        let end = Date().addingTimeInterval(seconds); var n = 0
        while Date() < end {
            for a in [cuts, board] {
                if let b = find(a, ["항상 허용", "허용", "Always Allow", "Allow"], 0) { n += 1; shot("\(name)-ask\(n)"); print("창 " + a.staticTexts.allElementsBoundByIndex.suffix(4).map(\.label).joined(separator: " | ")); b.tap(); sleep(1) }
            }
            sleep(1)
        }
        shot(name, cuts); shot(name + "-board", nil); print("알림 " + board.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS '가계부' OR label CONTAINS '머니레스트'")).allElementsBoundByIndex.prefix(5).map(\.label).joined(separator: " | "))
    }
    func run(_ url: String) { XCUIDevice.shared.system.open(URL(string: url)!); sleep(2); tap(board, ["열기", "Open"], 3) }

    func test1Install() {
        cuts.launch(); sleep(4); shot("first", cuts); tap(cuts, ["계속", "Continue"], 4); sleep(1)
        run("shortcuts://import-shortcut?url=" + (site + "AutoLedger.shortcut").addingPercentEncoding(withAllowedCharacters: .alphanumerics)! + "&name=AutoLedger"); sleep(6); shot("direct", cuts)
        if !tap(cuts, ["단축어 추가", "Add Shortcut"], 4) {
            tap(cuts, ["확인", "승인", "OK"], 2)
            run(site + "shortcut.html"); safari.activate(); sleep(6); shot("page", safari)
            tap(safari, ["계속", "Continue"], 2); tap(safari, ["단축어 내려받기"]); sleep(3); shot("download", safari)
            tap(safari, ["다운로드", "Download"], 5); sleep(5); shot("downloaded", safari)
            tap(safari, ["MoreMenuButton", "PageFormatMenuButton", "더 보기", "페이지 메뉴"], 3); sleep(2); shot("menu", safari)
            tap(safari, ["다운로드", "Downloads"], 4, part: true); sleep(2); shot("list", safari)
            tap(safari, ["AutoLedger", "AutoLedger.shortcut"], 4, part: true); sleep(6); shot("opened", cuts)
            tap(cuts, ["단축어 추가", "Add Shortcut"], 10)
        }
        sleep(5); shot("added", cuts)
    }
    func test2Play() {
        cuts.terminate(); run("shortcuts://run-shortcut?name=AutoLedger"); allow(15, "play")
    }
    func test3Link() {
        // 가짜 연결 코드. 애플이 거절하는 것까지 보면 단축어의 모든 동작이 돈 것이다
        let code = Data(#"{"to":"https://web.push.apple.com/QSIM","key":"BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM","auth":"tBHItJI5svbpez7KI4CCXg","own":"q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94","sub":"https://range1004.github.io/smart-ledger-app/app/"}"#.utf8).base64EncodedString()
        var c = URLComponents(string: "shortcuts://run-shortcut")!; c.queryItems = [.init(name: "name", value: "AutoLedger"), .init(name: "input", value: "text"), .init(name: "text", value: "zzuk:4821:" + code)]
        run(c.string!.replacingOccurrences(of: "+", with: "%2B")); sleep(4); shot("digits", cuts); print("BOARD"); shot("digits2", board)
        for a in [cuts, board] where a.textFields.firstMatch.exists || a.textViews.firstMatch.exists { let f = a.textFields.firstMatch.exists ? a.textFields.firstMatch : a.textViews.firstMatch; f.tap(); f.typeText("4821"); sleep(1); shot("typed"); tap(a, ["완료", "Done", "확인", "승인"], 4); break }
        allow(40, "linked")
    }
}
