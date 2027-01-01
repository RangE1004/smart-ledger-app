#!/bin/bash
# 이름이 비슷한 두 앱을 열 때 서로 다른 한도가 뜨는지 본다. 이름만 있는 빈 앱을 여기서 만들어 가상 휴대폰에만 넣는다
set -euo pipefail
A=kr.situ.ledger; mkdir -p shots; B=$(ls -d $ANDROID_HOME/build-tools/* | sort -V | tail -1); J=$(ls -d $ANDROID_HOME/platforms/android-*/android.jar | sort -V | tail -1)
make() { # $1 이름표, $2 앱 이름
  printf '<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="kr.situ.%s"><uses-sdk android:minSdkVersion="26" android:targetSdkVersion="33"/><application android:hasCode="false" android:label="%s"><activity android:name="android.app.Activity" android:exported="true"><intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter></activity></application></manifest>' "$1" "$2" > /tmp/$1.xml
  $B/aapt2 link -I "$J" --manifest /tmp/$1.xml -o /tmp/$1.u.apk; $B/zipalign -f 4 /tmp/$1.u.apk /tmp/$1.z.apk; $B/apksigner sign --ks /tmp/test.p12 --ks-pass pass:android --ks-key-alias test --out /tmp/$1.apk /tmp/$1.z.apk; adb install -r /tmp/$1.apk; }
make nearshop 쿠팡; make neareats 쿠팡이츠; make nearpay 카카오페이
adb shell appops set $A SYSTEM_ALERT_WINDOW allow; adb shell appops set $A GET_USAGE_STATS allow
adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 4; node test/device.js near; adb shell input keyevent HOME; sleep 5
k=10; for p in nearshop neareats nearpay; do adb shell am start -n kr.situ.$p/android.app.Activity >/dev/null; sleep 4; adb exec-out screencap -p > shots/wid-page$k.png; adb shell dumpsys window windows | grep -q "Window{.* $A}" && echo "O $p 창이 뜸" || { echo "X $p 창이 안 뜸"; exit 1; }; k=$((k+1)); adb shell input keyevent HOME; sleep 10; done
