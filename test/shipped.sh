#!/bin/bash
# 공개 주소에 올린 설치 파일을 그대로 받아 설치하고, 진짜 주소에서 새 판을 확인하는지 본다
set -euo pipefail
A=kr.situ.ledger; U=https://raw.githubusercontent.com/RangE1004/smart-ledger-app/main
# 앱이 잠깐이라도 멈췄으면 그때 무엇을 하고 있었는지 남긴다
stall() { local x; x=$(adb shell dumpsys dropbox --print data_app_anr 2>/dev/null | tr -d '\r' || true); echo "멈춤 기록 $(echo "$x" | grep -c '^Subject:')번"; echo "$x" | grep -E '^Subject:|^Load:|TOTAL|^CPU usage' | head -12; echo "$x" | awk '/^"main"/{p=1} p&&/^$/{p=0} p' | head -60 | cut -c1-200; }
# 업데이트 확인이 끝나지 않을 때 앱의 어느 일이 무엇을 기다리는지와, 기다리면 끝나는지
hang() { adb root >/dev/null 2>&1 || return 0; sleep 4; adb wait-for-device; adb shell dumpsys activity activities | grep -E '\* Hist|\* Task' | grep ledger | cut -c1-140; adb logcat -b events -d | grep -E 'wm_(create_activity|on_create|on_resume|on_destroy|on_paused|restart_activity|relaunch)' | grep ledger | tail -20 | cut -c1-170; local p; p=$(adb shell pidof $A | tr -d '\r'); adb shell kill -3 $p; sleep 4
  adb shell 'cat $(ls -t /data/anr/trace_* | head -1)' | tr -d '\r' | awk '/^"(fresh|install|main|old|sms|JavaBridge)/{p=1} p&&/^$/{p=0; print "--"} p' | cut -c1-170 | head -120
  adb shell "cat /proc/net/tcp /proc/net/tcp6" | awk -v u="$(adb shell dumpsys package $A | tr -d '\r' | sed -n 's/.*userId=\([0-9]*\).*/\1/p' | head -1)" '$8==u' | head; adb shell dumpsys netpolicy | grep -iE "$(adb shell dumpsys package $A | tr -d '\r' | sed -n 's/.*userId=\([0-9]*\).*/\1/p' | head -1)" | head; adb shell dumpsys connectivity | grep -iE 'NetworkAgentInfo|VALIDATED' | head -4 | cut -c1-300
  for k in $(seq 12); do adb shell uiautomator dump /sdcard/v.xml >/dev/null 2>&1; echo "${k}0초 뒤 $(adb shell cat /sdcard/v.xml | tr '>' '\n' | grep -oE 'text="(확인|최신|새 버전)[^"]*"' | head -2 | tr '\n' ' ')"; sleep 10; done; }
trap 'x=$?; stall || true; [ $x = 0 ] || hang || true' EXIT
F=$(curl -fsS --retry 6 --retry-all-errors --retry-delay 10 $U/update.txt | tail -n +2 | python3 -c 'import json,sys;print(json.load(sys.stdin)["app"]["file"])')
adb shell settings put global hide_error_dialogs 1 # 가상 휴대폰이 느려 뜨는 창이 화면을 가리지 않게 한다
[ "$(adb shell getprop ro.build.version.sdk | tr -d '\r')" = 31 ] && adb shell pm disable-user com.google.android.gms >/dev/null # 여기서만 구글 서비스가 계속 죽으며 휴대폰을 붙잡는다
OLD=${OLD:-ledger-1.9.apk}; NEW=$(echo $F | grep -oE '[0-9]+\.[0-9]+')
dump() { adb shell uiautomator dump /sdcard/v.xml >/dev/null 2>&1 || true; adb shell cat /sdcard/v.xml | tr '>' '\n'; }
why() { dump | grep -o 'text="[^"]*"' | sort -u | head -40; adb shell top -b -n 1 -m 8 | tail -9 | cut -c1-110; adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|mResumedActivity'; adb logcat -d | grep -E 'chromium|AndroidRuntime|FATAL|am_|ANR in|has died|Killing' | grep -iE 'ledger|FATAL|CONSOLE|ERROR|ANR|webview' | tail -25 | cut -c1-300; adb shell curl -sS -m 20 -o /dev/null -w '주소 답 %{http_code} %{time_total}초\n' $U/update.txt 2>&1 | tail -1 || true; adb exec-out screencap -p > /tmp/x.png; echo "SHOT $(python3 -c 'import base64;print(base64.b64encode(open("/tmp/x.png","rb").read()).decode())')"; } # 멈춘 까닭을 남긴다. 그림은 로그에서 꺼내 본다
blind() { [ "$(dump | grep -cE 'text="[^"]+"')" -le 1 ] || return 0; echo '- 화면 읽는 도구가 글자를 못 읽어 앱을 다시 엶'; adb shell pkill uiautomator || true; open; } # 안드로이드 12의 도구는 화면이 멀쩡해도 글자를 못 읽을 때가 있다
see() { local i; for i in $(seq ${3:-20}); do dump | grep -qE "$1" && { echo "O $2"; return; }; [ $i = 7 ] || [ $i = 14 ] && blind; sleep 2; done; echo "X $2"; why || true; exit 1; }
tap() { local d=''; for _ in $(seq 15); do read -r a b c d <<< "$(dump | grep -E "text=\"${2-[^\"]*}($1)" | head -1 | sed -n 's/.*bounds="\[\([0-9]*\),\([0-9]*\)\]\[\([0-9]*\),\([0-9]*\)\]".*/\1 \2 \3 \4/p')" || true; [ -n "$d" ] && break; sleep 2; done; adb shell input tap $(((a+c)/2)) $(((b+d)/2)); sleep 3; } # 화면이 늦게 그려져도 나올 때까지 찾는다
open() { adb shell am force-stop $A; for _ in 1 2 3 4; do adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 12; adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|mResumedActivity' | grep -q $A && break; done; } # 막 켠 가상 휴대폰은 첫 실행을 놓치기도 한다
# 먼저 쓰던 판에서 새 화면이 저절로 들어오는지
curl -fsS --retry 6 --retry-all-errors --retry-delay 10 -o /tmp/old.apk $U/$OLD; adb install /tmp/old.apk; open; see '결제하면 저절로' "$OLD 설치"; sleep 30 # 느린 가상 휴대폰은 새 화면을 받는 데 오래 걸린다
open; tap '시작하기'; see '동의하고 모두 켜기' '다시 열면 새 화면으로 바뀜'; tap '나중에'
# 처음 쓰는 사람에게는 첫 준비와 사용법이 먼저 나온다. 넘기고 나면 업데이트 안내가 뜬다
for _ in $(seq 12); do x=$(dump); echo "$x" | grep -q '새 버전이 나왔어요' && break; for w in 건너뛰기 나중에 다음 시작하기; do echo "$x" | grep -q "text=\"$w\"" && { tap "$w\"" ''; break; }; done; sleep 2; done; see '새 버전이 나왔어요' '접속하면 업데이트 안내'
# 사람이 하는 그대로 앱 안에서 업데이트한다: 업데이트, 설치 허용, 돌아오기, 휴대폰의 설치 창
adb shell appops set $A SYSTEM_ALERT_WINDOW allow
name() { adb shell dumpsys package $A | tr -d '\r' | sed -n 's/.*versionName=//p' | head -1; }
tap '업데이트"' ''; sleep 2; adb shell appops set $A REQUEST_INSTALL_PACKAGES allow; sleep 2; adb shell input keyevent HOME; sleep 4; adb shell am start -W -n $A/.MainActivity >/dev/null
T0=$(date +%s); saw=''; for _ in $(seq 60); do [ "$(name)" = "$NEW" ] && break; x=$(dump); echo "$x" | grep -qE '받고 있어요|설치하고 있어요|이어서 하고|눌러 주세요' && saw=1
  read -r a b c d <<< "$(echo "$x" | grep -iE 'text="(update|install|continue)"' | head -1 | sed -n 's/.*bounds="\[\([0-9]*\),\([0-9]*\)\]\[\([0-9]*\),\([0-9]*\)\]".*/\1 \2 \3 \4/p')" || true; [ -n "${d:-}" ] && adb shell input tap $(((a+c)/2)) $(((b+d)/2)); sleep 1; done
[ "$(name)" = "$NEW" ] && echo "O 앱 안에서 $OLD 을 $NEW 로 업데이트함 $(($(date +%s)-T0))초 (업데이트 화면 봄: ${saw:-아니오})" || { echo "X 아직 $(name)"; dump | grep -o 'text="[^"]*"' | sort -u | head -40; adb shell dumpsys package | sed -n '/Active install sessions/,/Historical/p' | head -40; adb logcat -d | grep -iE 'BackgroundActivity|Background activity|PackageInstaller|Verif|ledger' | tail -40; exit 1; }
# 설치가 끝나 저절로 열린 화면에 바뀐 점이 한 번 뜬다. 저절로 열리지 않았을 때만 직접 연다
for _ in $(seq 10); do dump | grep -q '버전으로 업데이트됐어요' && break; sleep 2; done; dump | grep -q '버전으로 업데이트됐어요' || open
see '버전으로 업데이트됐어요' '바뀐 점 안내'; adb shell input keyevent BACK; sleep 2; see '자동 기록이 꺼져' '올린 판이 덮어 설치되고 열림'
tap '전체'; for _ in 1 2 3; do adb shell input swipe 500 1800 500 300 300; sleep 2; done; tap '버전 [0-9]'; see '업데이트 확인' '업데이트 화면'; tap '업데이트 확인'; see '최신 버전.*확인' '진짜 주소에서 서명까지 확인'

open; sleep 3; dump | grep -q '새 버전이 나왔어요' && { echo 'X 끝난 뒤에도 안내가 뜸'; exit 1; } || echo 'O 다시 열어도 업데이트 안내가 없음'
