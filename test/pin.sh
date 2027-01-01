#!/bin/bash
# 알림창 고정바: 켜고, 펼쳐 보고, 단추를 눌러 화면이 열리는지 진짜 안드로이드에서 본다
set -euo pipefail
A=kr.situ.ledger; mkdir -p shots; V=$(adb shell getprop ro.build.version.sdk | tr -d '\r')
fail() { echo "X 고정바 $1"; adb exec-out screencap -p > shots/wid-fail.png; exit 1; }
up() { adb shell dumpsys notification --noredact | tr -d '\r' | grep -c "NotificationRecord.*pkg=$A .*id=30 " || true; }
dump() { adb shell uiautomator dump /sdcard/v.xml >/dev/null 2>&1 || true; adb shell cat /sdcard/v.xml | tr '>' '\n'; }
at() { dump | grep -F "$1" | grep -oE 'bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]"' | tail -1 | grep -oE '[0-9]+' | tr '\n' ' '; }
[ "$V" -ge 33 ] && adb shell pm grant $A android.permission.POST_NOTIFICATIONS
adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 4; node test/device.js bar1; sleep 1
[ "$(up)" -ge 1 ] && echo "O 고정바가 알림창에 있음" || fail 없음
adb shell input keyevent HOME; sleep 1; adb shell cmd statusbar expand-notifications; sleep 2; adb exec-out screencap -p > shots/wid-page8.png
# 접혀 있으면 펼친다
set -- $(at 'text="달력"'); if [ $# != 4 ]; then set -- $(at 'resource-id="android:id/expand_button'); [ $# = 4 ] && adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)) || true; sleep 2; fi
adb exec-out screencap -p > shots/wid-page9.png; dump | grep -oE 'text="[^"]+"' | tr '\n' ' '; echo
set -- $(at 'text="달력"'); [ $# = 4 ] || fail '펼친 단추'
adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); sleep 4; node test/device.js bar2
adb shell input keyevent HOME; adb shell am kill $A || true; sleep 1; [ "$(up)" -ge 1 ] && echo "O 앱을 닫아도 남아 있음" || fail '앱을 닫으니 사라짐'
adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 4; node test/device.js bar0; sleep 1; [ "$(up)" = 0 ] && echo "O 끄면 사라짐" || fail '꺼도 남음'
