package kr.situ.fakepay;

import android.app.Activity;
import android.app.Notification;
import android.app.NotificationManager;
import android.os.Bundle;
import android.os.Handler;

/** 시험용. 결제 알림을 띄우고 mode가 quick이면 바로 지운다. gone은 0.3초 뒤에 지우고, sum은 묶음 머리 알림만 띄운다. */
public final class Open extends Activity {
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        final NotificationManager m = getSystemService(NotificationManager.class);
        try {
            Class<?> c = Class.forName("android.app.NotificationChannel");
            NotificationManager.class.getMethod("createNotificationChannel", c).invoke(m, c.getConstructor(String.class, CharSequence.class, int.class).newInstance("p", "결제", 4));
            Notification.Builder n = (Notification.Builder) Notification.Builder.class.getConstructor(android.content.Context.class, String.class).newInstance(this, "p");
            String mode = getIntent().getStringExtra("mode");
            final int id = getIntent().getIntExtra("id", 1);
            n.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle("결제 완료").setContentText(getIntent().getStringExtra("who") + "에서 " + getIntent().getStringExtra("won") + "원 결제했어요");
            if ("sum".equals(mode)) n.setGroup("g").setGroupSummary(true);
            m.notify(id, n.build());
            if ("quick".equals(mode)) m.cancel(id);
            if ("gone".equals(mode)) new Handler().postDelayed(new Runnable() {
                @Override public void run() {
                    m.cancel(id);
                }
            }, 300);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
        finish();
    }
}
