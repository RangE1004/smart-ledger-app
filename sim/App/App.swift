import SwiftUI
import UserNotifications

/// 은행 앱 대신 결제 알림을 띄우는 시험용 빈 앱. 가상 아이폰 안에서만 쓰고 나눠 주지 않는다
@main struct Host: App {
    var body: some Scene { WindowGroup { Text("시험").task {
        guard ProcessInfo.processInfo.arguments.contains("-pay"), (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])) == true else { return }
        let c = UNMutableNotificationContent(); c.title = "토스"; c.body = "김밥천국에서 6,300원 결제했어요"
        try? await UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "pay", content: c, trigger: UNTimeIntervalNotificationTrigger(timeInterval: 10, repeats: false)))
    } } }
}
