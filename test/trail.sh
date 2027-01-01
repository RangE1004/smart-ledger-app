#!/bin/bash
# 뜨자마자 지워진 결제 알림도 읽는지, 안 적힌 까닭이 남는지 진짜 안드로이드에서 본다. 시험용 앱(apk/pay.apk)이 알림을 띄우고 바로 지운다
set -euo pipefail
A=kr.situ.ledger; F=kr.situ.fakepay; mkdir -p shots
S=$(ls -d $ANDROID_HOME/build-tools/*/apksigner | sort -V | tail -1); $S sign --ks /tmp/test.p12 --ks-pass pass:android --ks-key-alias test --min-sdk-version 26 --out /tmp/pay.apk apk/pay.apk
adb install -r android/build/outputs/apk/direct/debug/android-direct-debug.apk; adb install -r /tmp/pay.apk
[ "$(adb shell getprop ro.build.version.sdk | tr -d '\r')" -ge 33 ] && adb shell pm grant $F android.permission.POST_NOTIFICATIONS
adb shell settings put global hide_error_dialogs 1
adb shell cmd notification allow_listener $A/$A.Reader; sleep 2
adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 6; node test/device.js trail0; adb shell input keyevent HOME; sleep 2
pay() { timeout 20 adb shell am start -n $F/.Open --es mode "$1" --es who "$2" --es won "$3" --ei id "$4" --ei ms "${5:-300}" >/dev/null || true; sleep 2; }
pay keep 그대로가게 1,100 1; for k in 1 2 3 4 5; do pay quick "즉시가게$k" "2,${k}00" $((10+k)); done; for k in 1 2 3; do pay gone "잠깐가게$k" "3,${k}00" $((20+k)); done; for k in 1 2 3; do pay gone "일초가게$k" "5,${k}00" $((40+k)) 1000; done
sleep 15; pay sum 묶음가게 4,100 31; sleep 4
adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 4; adb logcat -b events -d | grep -E 'notification_(enqueue|cancel|visibility|alert)' | grep fakepay | cut -c1-170 || true; adb shell dumpsys notification --noredact | grep -iE 'DELAY_FOR_ASSISTANT|mAssistant' | head -3 || true; node test/device.js trail; adb exec-out screencap -p > shots/trail.png
