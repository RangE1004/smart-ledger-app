#!/bin/bash
# 앱 안에서 업데이트하기를 진짜로 해 본다: 화면만 바꾸기, 서명이 다른 파일 거절, 고장 난 화면 되돌리기, 앱 덮어 설치
set -euo pipefail; trap 'echo "X update.sh $LINENO: $BASH_COMMAND"' ERR
A=kr.situ.ledger; O=android/build/outputs/apk/direct/debug/android-direct-debug.apk; F=/tmp/feed; mkdir -p shots $F
export AAPT2=$(ls -d "$ANDROID_HOME"/build-tools/*/aapt2 | sort -V | tail -1)
echo android > /tmp/debug.pass; export KEY_FILE=/tmp/test.p12 KEY_PASS_FILE=/tmp/debug.pass
(cd $F && exec python3 -m http.server 8099 >/dev/null 2>&1) & WEB=$!; trap 'kill $WEB' EXIT
adb shell settings put global always_finish_activities 0
adb reverse tcp:8099 tcp:8099
adb shell "echo http://127.0.0.1:8099/ | run-as $A sh -c 'cat > files/feed.txt'"
adb shell cmd notification allow_listener $A/$A.Reader; sleep 2
again() { adb shell input keyevent HOME; sleep 2; adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 5; }
again; node test/device.js remember
# 화면만 바꾸기
sed 's/<h2>머니레스트/<h2>시험화면900/' android/assets/index.html > /tmp/p900.html
python3 tools/release.py $F $O /tmp/p900.html 900; adb shell am force-stop $A; adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 2; node test/device.js look; sleep 5
# 막 열었을 때(20초 안)는 저절로 바뀐다. 가상 휴대폰이 느려 20초를 넘겼으면 다음에 열 때 바뀌어야 한다
node test/device.js page900 || { echo '20초를 넘겨 다시 연다'; adb shell am force-stop $A; adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 5; node test/device.js page900; }
# 다른 키로 서명한 안내는 쓰지 않는다
openssl req -x509 -newkey rsa:2048 -nodes -keyout /tmp/e.pem -out /tmp/e.crt -days 2 -subj /CN=evil 2>/dev/null
openssl pkcs12 -export -inkey /tmp/e.pem -in /tmp/e.crt -out /tmp/evil.p12 -passout pass:android
KEY_FILE=/tmp/evil.p12 python3 tools/release.py $F $O /tmp/p900.html 901; node test/device.js refused
# 고장 난 화면은 두 번 열리지 않으면 버리고 앱에 든 화면으로 돌아온다
echo '<!DOCTYPE html><script>throw 1</script>' > /tmp/broken.html
python3 tools/release.py $F $O /tmp/broken.html 902; node test/device.js look
for _ in 1 2 3; do adb shell am force-stop $A; adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 5; done
adb shell cmd notification disallow_listener $A/$A.Reader; adb shell cmd notification allow_listener $A/$A.Reader; sleep 2
node test/device.js recovered
# 앱을 덮어 설치하기
python3 tools/release.py $F /tmp/next.apk android/assets/index.html 6; node test/device.js look; node test/device.js offer
# 사람이 하는 그대로: 업데이트를 누르면 허용 화면이 뜨고, 켜고 돌아오면 이어서 설치된다. 안드로이드 11은 허락하는 순간 앱을 껐다 켜게 한다
adb shell appops set $A REQUEST_INSTALL_PACKAGES deny; sleep 2; again; node test/device.js install; sleep 3
adb shell dumpsys activity activities | grep -E 'topResumedActivity|mResumedActivity' | head -1
# 휴대폰이 설치를 맡고도 아무 답이 없는 때: 25초 뒤 설치 파일을 휴대폰의 설치 화면으로 저절로 연다
API=$(adb shell getprop ro.build.version.sdk | tr -d '\r'); [ "$API" = 30 ] || adb shell "run-as $A sh -c 'echo 1 > files/stuck.txt'"
adb shell appops set $A REQUEST_INSTALL_PACKAGES allow; sleep 2; again; node test/device.js goes
[ "$API" = 30 ] || { for _ in $(seq 60); do adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|mResumedActivity' | grep -qi 'packageinstaller' && break; sleep 2; done; adb exec-out screencap -p > shots/u-file.png; adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|mResumedActivity' | grep -qi packageinstaller && echo 'O 답이 없으면 설치 화면을 직접 엶' || { echo 'X 설치 화면이 안 열림'; adb shell dumpsys activity activities | grep -E 'ResumedActivity|mCurrentFocus' | head -4; node test/device.js state || true; adb logcat -d | grep -iE 'ledger|BAL|background activity|PackageInstaller|ANR in|am_kill|has died' | tail -40 | cut -c1-300; exit 1; }; }
code() { adb shell dumpsys package $A | tr -d '\r' | sed -n 's/.*versionCode=\([0-9]*\).*/\1/p' | head -1; }
tap() { adb shell uiautomator dump /sdcard/v.xml >/dev/null 2>&1 || true; adb shell cat /sdcard/v.xml | tr '>' '\n' | grep -iE 'text="('"${1:-update|install|continue}"')"' | head -1 | sed -n 's/.*bounds="\[\([0-9]*\),\([0-9]*\)\]\[\([0-9]*\),\([0-9]*\)\]".*/\1 \2 \3 \4/p'; }
# 설치 창에서 취소하면 까닭이 보이고, 다시 하기로 이어진다
[ "$API" = 30 ] && for _ in $(seq 20); do read -r a b c d <<< "$(tap cancel)" || true; [ -n "${d:-}" ] && break; [ "$(code)" = 999 ] && break; sleep 2; done
[ -n "${d:-}" ] && { adb shell input tap $(((a+c)/2)) $(((b+d)/2)); sleep 3; node test/device.js stopped; }; d=''
for _ in $(seq 40); do [ "$(code)" = 999 ] && break; read -r a b c d <<< "$(tap)" || true; [ -n "${d:-}" ] && { adb exec-out screencap -p > shots/u-confirm.png; adb shell input tap $(((a+c)/2)) $(((b+d)/2)); }; sleep 2; done
[ "$(code)" = 999 ] && echo 'O 앱을 덮어 설치함' || { echo "X 앱 판 $(code)"; adb exec-out screencap -p > shots/u-fail.png; adb logcat -d | grep -iE 'ledger|PackageInstaller' | tail -30; exit 1; }
for k in $(seq 20); do adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|mResumedActivity' | grep -q $A/ && { echo 'O 설치가 끝나면 앱이 저절로 다시 열림'; break; }; sleep 1; [ $k = 20 ] && { echo 'X 다시 열리지 않음'; exit 1; }; done; sleep 6; adb exec-out screencap -p > shots/u-after.png
# 설치를 허락하자마자 뒤에서 끝난 때: 허락을 기다리던 표시가 남아 있어도 같은 판을 또 설치하지 않는다
adb shell am force-stop $A; adb shell "run-as $A sh -c 'sed -i \"s#</map>#<long name=\\\"wanted\\\" value=\\\"$(date +%s)000\\\" /></map>#\" shared_prefs/fresh.xml; grep -c wanted shared_prefs/fresh.xml'"
adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 12; adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|mResumedActivity' | cut -c1-120; node test/device.js still
adb shell input keyevent HOME; sleep 1
# 열기 전에 온 알림도 이어서 적힌다
adb shell "cmd notification post -S bigtext -t '결제 완료' u1 '업데이트뒤에서 1,100원 결제했어요'" >/dev/null; sleep 12
adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 6
node test/device.js kept
node test/device.js wiped; adb shell am force-stop $A; adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 6; node test/device.js empty
echo '업데이트 시험 모두 통과'
