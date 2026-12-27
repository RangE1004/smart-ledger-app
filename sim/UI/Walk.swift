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
            for q in part ? [app.buttons, app.cells, app.links] : [app.buttons, app.cells, app.links, app.switches, app.staticTexts] { let e = q.matching(p).firstMatch; if e.exists { return e } }
            usleep(300_000)
        } while Date() < end
        return nil
    }
    @discardableResult func tap(_ app: XCUIApplication, _ words: [String], _ t: TimeInterval = 8, part: Bool = false) -> Bool {
        guard let e = find(app, words, t, part: part) else { print("없음 \(words)"); return false }
        print("누름 \(e.label) \(e.frame)"); if e.isHittable { e.tap() } else { e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
        return true
    }
    /// 묻는 창이 뜨는 대로 허용하고, 다른 것이 뜨면 화면을 남긴다. 단축어가 묻는 창과 알림은 모두 바탕 쪽에 뜬다
    func allow(_ seconds: TimeInterval, _ name: String) {
        let end = Date().addingTimeInterval(seconds); var n = 0
        let ask = board.buttons.matching(NSPredicate(format: "label IN {'항상 허용', '허용', 'Always Allow', 'Allow', '실행', 'Run'}")).firstMatch
        let note = board.descendants(matching: .any).matching(NSPredicate(format: "identifier == 'NotificationShortLookView' OR label CONTAINS '연결이 끊겼어요' OR label CONTAINS '보내지 못했어요' OR label CONTAINS '눌러 주세요' OR label CONTAINS '연결했어요'"))
        while Date() < end {
            if ask.exists { n += 1; shot("\(name)-ask\(n)"); print("창 \(ask.label) " + board.alerts.staticTexts.allElementsBoundByIndex.prefix(2).map(\.label).joined(separator: " | ")); ask.tap(); sleep(1) }
            if note.firstMatch.exists { n += 1; shot("\(name)-note\(n)"); print("알림 " + note.allElementsBoundByIndex.prefix(3).map(\.label).joined(separator: " | ")); sleep(4) }
            usleep(700_000)
        }
        shot(name, nil)
    }
    func run(_ url: String) { XCUIDevice.shared.system.open(URL(string: url)!); sleep(2); tap(board, ["열기", "Open"], 3) }

    /// 단축어 앱이 파일을 확인하고 미리 보기를 띄울 때까지 기다린다
    func add(_ name: String) -> Bool {
        for n in 1...2 { if tap(cuts, ["단축어 추가", "Add Shortcut"], 12) { Walk.ready = true; return true }; shot("\(name)-wait\(n)") }
        shot(name + "-end", cuts); return false
    }
    static var ready = ProcessInfo.processInfo.environment["READY"] != nil
    /// 다른 앱에서 단축어 앱으로 보내 본다. 이미 되는 것으로 알려진 남의 단축어도 견주려고 함께 넣는다
    func share(_ url: String, _ name: String) -> Bool {
        let bank = XCUIApplication(); bank.launchArguments = ["-share", url]; bank.launch(); guard tap(bank, ["보내기"], 40) else { return false }
        sleep(4); shot(name + "-sheet", bank); let sheet = XCUIApplication(bundleIdentifier: "com.apple.SharingUIService")
        guard tap(bank, ["단축어"], 5) || tap(sheet, ["단축어"], 5) else { return false }
        return add(name)
    }
    func xtest0Control() { cuts.launch(); sleep(3); tap(cuts, ["계속", "Continue"], 6); print("견줌 \(share("https://app.dotflowy.com/shortcuts/Dotflowy.shortcut", "control"))"); Walk.ready = false }
    /// 다른 앱에서 보내는 길로 넣는다. 첫 번은 미리 보기가 안 뜰 때가 있어 되풀이한다
    func test1Install() {
        cuts.launch(); sleep(3); tap(cuts, ["계속", "Continue"], 6)
        for n in 1...5 where !Walk.ready { print("보내기 \(n) \(share(site + "AutoLedger.shortcut", "share\(n)"))") }
        sleep(5); shot("added", cuts); XCTAssert(Walk.ready, "단축어를 넣지 못함")
    }
    func test2Play() throws {
        try XCTSkipUnless(Walk.ready)
        cuts.terminate(); run("shortcuts://run-shortcut?name=AutoLedger"); allow(60, "play")
    }
    func test3Link() throws {
        try XCTSkipUnless(Walk.ready)
        // 가짜 연결 코드. 애플이 거절하는 것까지 보면 단축어의 모든 동작이 돈 것이다
        let code = Data(#"{"to":"https://web.push.apple.com/QSIM","key":"BKNZG_X0If_djqg1LafDyXT7JQidHXJ-2vhbR8yYEYe5HcG7aM8x80FTaoRKzuxfXfiXdLWXj73W_hROP9PO6Q0","auth":"2n0kxT-JcsEF9jVWbz2nRw","own":"q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94","sub":"https://range1004.github.io/smart-ledger-app/app/"}"#.utf8).base64EncodedString()
        var c = URLComponents(string: "shortcuts://run-shortcut")!; c.queryItems = [.init(name: "name", value: "AutoLedger"), .init(name: "input", value: "text"), .init(name: "text", value: "zzuk:4821:" + code)]
        run(c.string!.replacingOccurrences(of: "+", with: "%2B"))
        // 숫자를 묻는 창은 새 아이폰에서 30초 넘게 걸려 뜨기도 한다
        let end = Date().addingTimeInterval(90); var typed = false
        while !typed && Date() < end { for a in [board, cuts] where !typed && a.textFields.firstMatch.exists { let f = a.textFields.firstMatch; f.tap(); f.typeText("4821"); sleep(1); shot("typed"); typed = tap(a, ["완료", "Done", "확인", "승인"], 4) }; usleep(500_000) }
        print("숫자 \(typed)"); XCTAssert(typed, "숫자를 묻지 않음")
        allow(100, "linked")
    }
    func test4Automation() throws {
        try XCTSkipUnless(Walk.ready)
        cuts.activate(); sleep(3); shot("lib", cuts)
        if !tap(cuts, ["자동화"], 3) { tap(cuts, ["BackButton", "보관함"], 3); sleep(2); shot("back", cuts); tap(cuts, ["자동화"], 4) }
        sleep(3); shot("autos", cuts)
        for i in 0..<cuts.switches.count { let w = cuts.switches.element(boundBy: i); print("스위치 \(w.label) \(w.value ?? "")"); if (w.value as? String) == "0" { w.coordinate(withNormalizedOffset: CGVector(dx: 0.86, dy: 0.5)).tap(); sleep(2); shot("on\(i)", cuts); tap(cuts, ["켜기", "활성화", "허용", "완료", "확인"], 2) } }
        shot("autos-on", cuts)
    }
    func test5Notification() throws {
        try XCTSkipUnless(Walk.ready)
        let bank = XCUIApplication(); bank.launchArguments = ["-pay"]; bank.launch(); sleep(2); tap(board, ["허용", "Allow"], 5); sleep(1); XCUIDevice.shared.press(.home)
        allow(150, "paid")
        board.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0)).press(forDuration: 0.1, thenDragTo: board.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.8))); sleep(3); shot("center", board); XCUIDevice.shared.press(.home)
    }
    func test6WebApp() {
        run(site + "app/"); safari.activate(); sleep(12); shot("web", safari)
        tap(safari, ["MoreMenuButton", "PageFormatMenuButton", "페이지 메뉴"], 5); sleep(1); tap(safari, ["공유", "ShareButton"], 5); sleep(3)
        let sheet = XCUIApplication(bundleIdentifier: "com.apple.SharingUIService"), form = XCUIApplication(bundleIdentifier: "com.apple.SafariViewService"), homes = ["홈 화면에 추가"]
        shot("share", sheet); if !(tap(sheet, homes, 3, part: true) || tap(safari, homes, 2, part: true)) { tap(sheet, ["더 보기", "더 많이 보기"], 2, part: true) ; sleep(2); shot("share2", sheet); _ = tap(sheet, homes, 3, part: true) || tap(safari, homes, 2, part: true) }
        sleep(3); shot("add", form); _ = tap(form, ["AddToHomeScreenAddButton", "추가"], 6) || tap(safari, ["AddToHomeScreenAddButton", "추가"], 3)
        sleep(4); board.activate(); let icon = board.icons["머니레스트"].firstMatch; print("아이콘 \(icon.waitForExistence(timeout: 15))"); shot("icon")
        icon.tap(); sleep(10); _ = find(web, ["시작하기"], 60); shot("webapp", web)
        for b in web.checkBoxes.allElementsBoundByIndex + web.switches.allElementsBoundByIndex { b.tap() }
        for n in 1...6 { guard tap(web, ["동의하고 모두 켜기", "다음", "시작하기", "시작", "동의", "자동 기록 켜기", "알림 켜기"], 3) else { break }; sleep(3); shot("step\(n)", web); tap(board, ["허용", "Allow"], 3) }
        sleep(5); shot("bell", web); tap(web, ["단축어 연결"], 4, part: true); sleep(3); shot("connect", web); tap(web, ["알림 켜기"], 4); sleep(3); shot("ask", board); tap(board, ["허용", "Allow"], 5); sleep(8); shot("bell2", web)
        tap(web, ["닫기"], 4); sleep(2); tap(web, ["나중에"], 2); shot("home", web)
        for t in ["달력", "통계", "전체"] { web.tabs[t].firstMatch.exists ? web.tabs[t].firstMatch.tap() : { _ = tap(web, [t], 3) }(); sleep(1); shot("tab-" + t, web) }
    }
    /// 연결한 뒤 뒷면을 두드린 것처럼 글 없이 부른다. 화면 찍기와 글자 읽기에서 무엇을 묻는지 본다
    func test9Scan() throws { try XCTSkipUnless(Walk.ready); cuts.activate(); sleep(2); run("shortcuts://run-shortcut?name=AutoLedger"); allow(90, "off"); run("shortcuts://run-shortcut?name=AutoLedger&input=text&text=zzuk-scan:on:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"); allow(50, "forged"); run("shortcuts://run-shortcut?name=AutoLedger&input=text&text=zzuk-scan:on:eyJ0byI6Imh0dHBzOi8vd2ViLnB1c2guYXBwbGUuY29tL1FTSU0iLCJrZXkiOiJCS05aR19YMElmX2RqcWcxTGFmRHlYVDdKUWlkSFhKLTJ2aGJSOHlZRVllNUhjRzdhTTh4ODBGVGFvUkt6dXhmWGZpWGRMV1hqNzNXX2hST1A5UE82UTAiLCJhdXRoIjoiMm4wa3hULUpjc0VGOWpWV2J6Mm5SdyIsIm93biI6InExZFhwdzNVcFQ1Vk9tdV9jZl92NmloMDdBZW1zM25qeEktSldnTGNNOTQiLCJzdWIiOiJodHRwczovL3JhbmdlMTAwNC5naXRodWIuaW8vc21hcnQtbGVkZ2VyLWFwcC9hcHAvIn0%3D"); allow(60, "on"); run("shortcuts://run-shortcut?name=AutoLedger"); allow(120, "scan"); run("shortcuts://run-shortcut?name=AutoLedger"); allow(60, "scan2") }
    /// 사파리에서 받아 넣는 진짜 길. 따로 돌린다
    /// 홈 화면에 넣은 앱에서 진짜 알림을 띄우고 눌러, 답 고르는 창이 열리는지 본다. 앱이 떠 있을 때와 꺼졌을 때
    func testAHome() {
        run("http://localhost:8123/index.html"); safari.activate(); tap(safari, ["계속", "Continue"], 6); _ = find(safari, ["줄 세 개"], 40, part: true); sleep(3); shot("page")
        tap(safari, ["PageFormatMenuButton", "페이지 메뉴"], 5); sleep(2); tap(safari, ["공유"], 5); sleep(4)
        if find(safari, ["홈 화면에 추가"], 2) == nil { tap(safari, ["더 보기"], 3); sleep(2) }
        tap(safari, ["홈 화면에 추가"], 4); sleep(3)
        let form = XCUIApplication(bundleIdentifier: "com.apple.SafariViewService")
        _ = tap(form, ["AddToHomeScreenAddButton"], 6) || tap(safari, ["AddToHomeScreenAddButton"], 3) || tap(form, ["추가"], 3)
        sleep(6); shot("home"); board.activate(); sleep(2)
        let icon = board.icons["머니레스트"]; print("아이콘 \(icon.waitForExistence(timeout: 10))"); icon.tap(); sleep(10); shot("app", web)
        for w in ["시작하기", "동의하고 시작하기", "알림 켜기"] { if !tap(web, [w], 6) { tap(web, [w], 3, part: true) }; sleep(3); shot("step") }
        tap(board, ["허용", "Allow"], 8)
        let note = board.descendants(matching: .any).matching(NSPredicate(format: "identifier == 'NotificationShortLookView' OR label CONTAINS '시험 알림'")).firstMatch
        print("알림 뜸 \(note.waitForExistence(timeout: 60))"); shot("note"); if note.exists { note.tap() }; sleep(8); shot("tapped", web)
        print("창 떠 있을 때 \(web.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS '그만 받기'")).firstMatch.exists)")
        // 앱을 완전히 끄고, 새로 뜬 알림을 알림 센터에서 눌러 연다
        web.terminate(); sleep(3); icon.tap(); print("다시 뜸 \(note.waitForExistence(timeout: 70))"); shot("again"); sleep(8); XCUIDevice.shared.press(.home); sleep(2); web.terminate(); sleep(2)
        let a = board.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.0)), b = board.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.8)); a.press(forDuration: 0.1, thenDragTo: b); sleep(3); shot("center", board)
        if note.exists { note.tap(); sleep(3); shot("cold0", board); let open = board.buttons["열기"].firstMatch; if open.waitForExistence(timeout: 2) && open.isHittable { open.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() } }; sleep(25); shot("cold", web)
        print("창 꺼졌을 때 \(web.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS '그만 받기'")).firstMatch.exists)")
    }
    func test7Safari() {
        cuts.launch(); sleep(3); tap(cuts, ["계속", "Continue"], 6); sleep(1)
        run(site + "shortcut.html"); safari.activate(); tap(safari, ["계속", "Continue"], 3)
        // 처음에는 느려서 쪽이 다 뜰 때까지 기다리고, 묻는 창이 안 나오면 다시 누른다
        for n in 1...3 {
            guard let e = find(safari, ["단축어 내려받기"], 60) else { shot("blank\(n)"); continue }
            e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap(); sleep(4); shot("ask\(n)", safari)
            if tap(safari, ["다운로드", "Download"], 6) { break }
        }
        sleep(6); shot("downloaded", safari)
        tap(safari, ["MoreMenuButton", "PageFormatMenuButton", "더 보기", "페이지 메뉴"], 3); sleep(2); shot("menu", safari)
        tap(safari, ["다운로드", "Downloads"], 4, part: true); sleep(3); shot("list", safari)
        tap(safari, ["AutoLedger"], 4, part: true)
        if !add("safari") { safari.activate(); sleep(2); shot("again", safari); if !tap(safari, ["AutoLedger"], 4, part: true) { tap(safari, ["MoreMenuButton", "PageFormatMenuButton", "페이지 메뉴"], 3); sleep(2); tap(safari, ["다운로드"], 4, part: true); sleep(2); tap(safari, ["AutoLedger"], 4, part: true) }; print("두 번째 \(add("safari2"))") }
        if !Walk.ready { print("보내기 \(share(site + "AutoLedger.shortcut", "share"))") }
        sleep(5); shot("added", cuts); XCTAssert(Walk.ready, "단축어를 넣지 못함")
    }
    /// 자동화 목록에서 스위치가 아니라 줄을 눌러 단축어 안으로 들어갔을 때 빈 조건이 생기는지, 지우면 켜지는지 본다
    func test8Filter() throws {
        try XCTSkipUnless(Walk.ready)
        func list() { for _ in 1...4 { if tap(cuts, ["자동화"], 3) { break }; tap(cuts, ["BackButton", "보관함", "뒤로", "완료"], 3); sleep(2) }; sleep(3) }
        func state(_ t: String) { for w in cuts.switches.allElementsBoundByIndex { print("스위치 \(t) \(w.label) \(w.value ?? "")") }; print("막힘 \(t) \(cuts.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS '구성하'")).count)") }
        cuts.activate(); sleep(3); list(); shot("list", cuts); state("처음")
        for w in cuts.switches.allElementsBoundByIndex where w.label.contains("AutoLedger") { print("칸 \(w.label) \(w.frame)") }
        let bank = NSPredicate(format: "label CONTAINS '23개의 앱'")
        let row = cuts.switches.matching(bank).firstMatch
        if row.exists { row.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.5)).tap(); sleep(5); shot("inside", cuts); state("들어감"); tap(cuts, ["편집", "Edit"], 3); sleep(3); shot("edit", cuts); state("편집") }
        cuts.swipeDown(); sleep(2); shot("top", cuts); state("맨 위")
        // 앱 목록 옆 동그라미
        let more = cuts.buttons.matching(NSPredicate(format: "label IN {'더 보기', '간략히 보기', '펼치기', '접기', 'Show More', 'Show Less'} OR identifier CONTAINS[c] 'disclosure' OR identifier CONTAINS[c] 'expand'"))
        print("동그라미 \(more.allElementsBoundByIndex.map { "\($0.label)|\($0.identifier)|\($0.frame)" })")
        for i in 0..<min(more.count, 2) { let m = more.element(boundBy: i); if m.isHittable { m.tap(); sleep(3); shot("open\(i)", cuts); state("펼침\(i)") } }
        if tap(cuts, ["필터 추가", "Add Filter"], 3) { sleep(3); shot("filter", cuts); state("필터 추가") }
        let minus = cuts.buttons.matching(NSPredicate(format: "label IN {'제거', '삭제', '필터 제거', 'Remove', 'Delete'} OR identifier CONTAINS[c] 'minus' OR identifier CONTAINS[c] 'remove'"))
        print("빼기 \(minus.allElementsBoundByIndex.map { "\($0.label)|\($0.identifier)|\($0.frame)" })")
        list(); shot("list2", cuts); state("나옴")
        let s = cuts.switches.matching(bank).firstMatch; if s.exists, (s.value as? String) == "0" { s.coordinate(withNormalizedOffset: CGVector(dx: 0.86, dy: 0.5)).tap(); sleep(3); shot("on", cuts); tap(cuts, ["켜기", "허용", "완료", "확인"], 2); state("켬") }
        shot("end", cuts)
    }
}
