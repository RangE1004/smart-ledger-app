import SwiftUI
import UserNotifications

/// 은행 앱 대신 결제 알림을 띄우는 시험용 빈 앱. 가상 아이폰 안에서만 쓰고 나눠 주지 않는다
@main struct Host: App {
    @State var file: URL?
    var body: some Scene { WindowGroup { VStack { Text("시험"); if let file { ShareLink("보내기", item: file) } }.task {
        if let i = ProcessInfo.processInfo.arguments.firstIndex(of: "-share"), let u = URL(string: ProcessInfo.processInfo.arguments[i + 1]), let (t, _) = try? await URLSession.shared.download(from: u) {
            let f = URL.documentsDirectory.appending(path: u.lastPathComponent); try? FileManager.default.removeItem(at: f); try? FileManager.default.moveItem(at: t, to: f); file = f; return
        }
        guard ProcessInfo.processInfo.arguments.contains("-pay"), (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])) == true else { return }
        let c = UNMutableNotificationContent(); c.title = "토스"; c.body = "김밥천국에서 6,300원 결제했어요"
        // 가상 아이폰은 알림을 자동화에 넘기지 않고 지나칠 때가 있어 세 번 띄운다
        for (i, t) in [10.0, 45, 80].enumerated() { try? await UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "pay\(i)", content: c, trigger: UNTimeIntervalNotificationTrigger(timeInterval: t, repeats: false))) }
    } } }
}
