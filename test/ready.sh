#!/bin/bash
# 첫 시작을 마친 휴대폰을 만든다. 업데이트 시험을 따로 돌릴 때 쓴다
set -euo pipefail; trap 'echo "X ready.sh $LINENO: $BASH_COMMAND"' ERR
A=kr.situ.ledger
adb install -r android/build/outputs/apk/direct/debug/android-direct-debug.apk
for p in POST_NOTIFICATIONS READ_SMS RECEIVE_SMS; do adb shell pm grant $A android.permission.$p 2>/dev/null || true; done
adb shell appops set $A SYSTEM_ALERT_WINDOW allow
adb shell settings put global hide_error_dialogs 1
mkdir -p shots; adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 6; node test/device.js consent
adb shell cmd notification allow_listener $A/$A.Reader; sleep 3; node test/device.js pick
echo 'O 시험할 휴대폰 준비'
