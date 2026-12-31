#!/bin/bash
# 가상 휴대폰에서 진짜 알림을 띄워 가계부에 적히는지 끝까지 확인한다
set -euo pipefail
A=kr.situ.ledger; mkdir -p shots
adb install -r android/build/outputs/apk/direct/debug/android-direct-debug.apk
post() { adb shell "cmd notification post -S bigtext -t '$1' '$3' '$2'" >/dev/null; sleep 1; }
adb shell cmd notification allow_listener $A/$A.Reader
sleep 2
# 동의 전에 온 알림은 저장하면 안 된다
adb shell settings put global hide_error_dialogs 1 # 가상 휴대폰이 느려 뜨는 “응답 없음” 창이 화면을 가리지 않게 한다
post '결제 완료' '동의전가게에서 9,900원 결제했어요' before
sms() { adb emu sms send 15447200 "$1" | grep -q OK || { echo 'X 시험 문자를 보내지 못함'; exit 1; }; }
sms '[Web발신] 신한카드(1234)승인 3,100원 12/25 08:10 예전문자'
for k in $(seq 60); do adb shell content query --uri content://sms/inbox --projection date:body 2>/dev/null | grep 예전문자 && break; sleep 3; [ $((k%10)) = 0 ] && sms '[Web발신] 신한카드(1234)승인 3,100원 12/25 08:10 예전문자'; [ $k = 60 ] && { echo 'X 가상 휴대폰이 시험 문자를 받지 못함(앱 문제 아님)'; exit 1; }; done; date +%s # 문자함에 들어간 다음에 앱을 켠다. 막 켜진 가상 휴대폰은 첫 문자를 잃기도 한다
adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 6
adb exec-out screencap -p > shots/1-consent.png
node test/device.js consent
# “켜기”를 누르면 이 앱의 스위치와 배터리 창이 바로 떠야 한다
opens() { for _ in $(seq 10); do sleep 1; adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|mResumedActivity' | grep -qE "$1" && { echo "O $2"; return; }; done; echo "X $2"; adb shell dumpsys activity activities | grep -E 'ResumedActivity'; exit 1; }
# 한 번 누르면 꺼진 권한을 하나씩 이어서 묻는다. 이미 켜진 알림 읽기는 건너뛴다
node test/device.js askall
allow() { # 허락 단추를 누른다. 가상 휴대폰이 느리면 첫 누름을 놓친다
  for k in $(seq 12); do d=''
    adb shell rm -f /sdcard/v.xml; m=$(adb shell uiautomator dump /sdcard/v.xml 2>&1 || true)
    # 가상 휴대폰의 System UI가 느려 뜨는 “응답 없음” 창이 허락 창을 가리면 기다리기를 눌러 치운다
    read -r a b c d <<< "$(adb shell cat /sdcard/v.xml 2>/dev/null | tr '>' '\n' | grep 'android:id/aerr_wait' | sed -n 's/.*bounds="\[\([0-9]*\),\([0-9]*\)\]\[\([0-9]*\),\([0-9]*\)\]".*/\1 \2 \3 \4/p')" || true
    [ -n "${d:-}" ] && { echo '  응답 없음 창을 치움'; adb shell input tap $(((a+c)/2)) $(((b+d)/2)); sleep 2; d=''; continue; }
    read -r a b c d <<< "$(adb shell cat /sdcard/v.xml 2>/dev/null | tr '>' '\n' | grep permission_allow_button | sed -n 's/.*bounds="\[\([0-9]*\),\([0-9]*\)\]\[\([0-9]*\),\([0-9]*\)\]".*/\1 \2 \3 \4/p')" || true
    [ -n "${d:-}" ] && adb shell input tap $(((a+c)/2)) $(((b+d)/2)); sleep 3
    allowed "$1" && break
    echo "  $1 다시 누름: ${a:-}, ${b:-}, ${c:-}, ${d:-} $m"; [ $k = 5 ] && { adb shell cat /sdcard/v.xml | tr '>' '\n' | grep -oE '(text|resource-id)="[^"]+"' | head -20; adb shell dumpsys window | grep -E 'mCurrentFocus|Application Error|ANR' | head; }
  done; return 0; }
allowed() { adb shell dumpsys package $A | grep "$1: granted=true" >/dev/null; }
if [ "$(adb shell getprop ro.build.version.sdk | tr -d '\r')" -ge 33 ]; then opens GrantPermissionsActivity '알림 보내기 묻기'; allow POST_NOTIFICATIONS; fi
allowed READ_SMS && echo '  문자 읽기 창이 앞의 누름에 함께 허락됨' || { opens GrantPermissionsActivity '이어서 문자 읽기 묻기'; sleep 1; adb exec-out screencap -p > shots/ask1.png; allow READ_SMS; }; allowed READ_SMS && echo 'O 문자 읽기 허락'
opens 'com.android.settings' '이어서 다른 앱 위에 표시'; sleep 1; adb exec-out screencap -p > shots/ask2.png
for k in 1 2 3; do adb shell input keyevent BACK; sleep 2; adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|mResumedActivity' | grep -q Overlay || break; done; echo "뒤로 $k번"
opens 'RequestIgnoreBatteryOptimizations' '이어서 배터리 제한 해제'; adb shell input keyevent BACK; sleep 1; node test/device.js asked
adb shell cmd notification disallow_listener $A/$A.Reader; sleep 1
node test/device.js switch; opens 'NotificationAccessDetails|NotificationAccessSettings' '알림 접근 화면'; sleep 1; adb exec-out screencap -p > shots/1b-switch.png
adb shell uiautomator dump /sdcard/v.xml >/dev/null; adb shell cat /sdcard/v.xml | grep -q '머니레스트' && echo 'O 이 앱의 스위치가 바로 보임'
adb shell cmd notification allow_listener $A/$A.Reader; adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 2
node test/device.js battery; opens 'RequestIgnoreBatteryOptimizations' '배터리 창'; adb exec-out screencap -p > shots/1c-battery.png; adb shell input keyevent BACK; sleep 1
# 시험 알림은 com.android.shell이 보내므로 읽을 앱으로 고른 다음 다시 연다
node test/device.js pick
# 다른 앱의 알림이 꺼졌는지 직접 알아내는지. 휴대폰 설정에서 끄고 켜며 값이 따라오는지 본다
sdk=$(adb shell getprop ro.build.version.sdk | tr -d '\r'); node test/device.js names | tee /tmp/names
bell() { if [ "$sdk" -ge 33 ]; then adb shell pm "$([ "$2" = 1 ] && echo grant || echo revoke)" "$1" android.permission.POST_NOTIFICATIONS; else adb shell appops set "$1" POST_NOTIFICATION "$([ "$2" = 1 ] && echo allow || echo ignore)"; fi; }
good=0; for p in $(awk '{print $1}' /tmp/names | grep -v settings | head -8); do
  bell "$p" 0 >/dev/null 2>&1 || continue; a=$(node test/device.js names | grep "^$p " | cut -d' ' -f2); bell "$p" 1 >/dev/null 2>&1 || continue; b=$(node test/device.js names | grep "^$p " | cut -d' ' -f2)
  echo "$p 끄면 $a 켜면 $b"; [ "$a$b" = 01 ] && good=$((good+1)); done
[ $good -ge 1 ] && echo "O 다른 앱의 알림이 켜졌는지 직접 읽음 ($good개)" || { echo 'X 다른 앱의 알림 상태'; exit 1; }
post '결제 완료' '김밥천국에서 6,300원 결제했어요' a1
post '해외승인' 'USD 10.00 STEAM' a2
post '인증' '인증번호 123456 결제 5,000원' a3
sleep 2
node test/device.js live
adb exec-out screencap -p > shots/2-home.png
# 문자: 알림과 문자함 두 길로 와도 한 번만, 알림이 꺼져도 적힌다
sms '[Web발신] 신한카드(1234)승인 4,700원 12/25 08:30 문자가게'; sleep 12; node test/device.js sms 문자가게
M=''; for x in com.google.android.apps.messaging com.android.messaging com.android.mms; do adb shell pm path $x 2>/dev/null | grep package: >/dev/null && { M=$x; break; }; done
echo "문자 앱 $M"; bell "$M" 0; sms '[Web발신] 신한카드(1234)승인 5,800원 12/25 08:40 알림꺼진가게'; sleep 12; node test/device.js sms 알림꺼진가게; bell "$M" 1
# 개인 번호로 온 은행 문자는 적지 않고 묻는다
adb emu sms send 01012345678 '[KB국민은행] 입금 50,000,000원 12/25 08:50 사기문자 잔액 51,000,000원' >/dev/null; sleep 12; node test/device.js doubt
node test/device.js old
# 앱을 완전히 닫은 동안 온 알림
adb shell input keyevent HOME
adb shell am kill $A || true; sleep 2
post '결제 완료' '닫힌동안에서 1,200원 결제했어요' a4
sleep 1
adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 5
adb shell run-as $A cat shared_prefs/heard.xml | grep -q com.android.shell && echo 'O 마지막 결제 알림 때를 기억'
node test/device.js closed
# 다른 앱에서 글 공유하기
adb shell "am start -W -n $A/.MainActivity -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT '신한카드 승인 4,500원 12/20 08:30 이디야'" >/dev/null; sleep 3
node test/device.js share
adb exec-out screencap -p > shots/3-share.png
node test/device.js tabs
node test/device.js speed
# 계좌번호는 암호화해 두고, 적는 동안 캡처를 막는다
node test/device.js vault; adb shell run-as $A cat shared_prefs/vault.xml | grep -q '110-123' && { echo 'X 계좌번호가 그대로 저장됨'; exit 1; } || echo 'O 저장한 파일에 계좌번호가 없음'
veil() { adb shell dumpsys window windows | tr -d '\r' | grep -A60 "$A/$A.MainActivity" | grep -E 'fl=|flags=' | grep -qw SECURE; }
node test/device.js veil1; sleep 1; veil && echo 'O 계좌를 적는 동안 캡처를 막음' || { echo 'X 캡처를 막지 못함'; adb shell dumpsys window windows | grep -E 'fl=|flags=' | head; exit 1; }
node test/device.js veil0; sleep 1; veil && { echo 'X 캡처 막기가 풀리지 않음'; exit 1; } || echo 'O 다 적으면 풀림'
# 뒤로 단추: 안쪽 화면 > 달력 > 홈 > 앱 밖
node test/device.js cal; for _ in 1 2; do adb shell input keyevent BACK; sleep 1; done; node test/device.js athome
front() { adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|mResumedActivity' | grep -q $A; }
# 다른 앱이 이상한 값을 보내도 꺼지지 않고, 홈에서 다시 눌러도 하나만 열려 있어야 한다
pid=$(adb shell pidof $A); adb shell "am start -W -n $A/.MainActivity -a android.intent.action.SEND -t text/plain --es android.intent.extra.STREAM x" >/dev/null; sleep 2
adb shell "am start -W -n $A/.MainActivity -a android.intent.action.SEND -t text/plain --eu android.intent.extra.STREAM content://no.such.provider/a.json" >/dev/null; sleep 2
[ "$(adb shell pidof $A)" = "$pid" ] && front && echo 'O 이상한 공유에도 꺼지지 않음' || { echo 'X 이상한 공유'; exit 1; }
adb shell input keyevent HOME; sleep 1; adb shell am start -W -f 0x10000000 -n $A/.MainActivity >/dev/null; sleep 2
adb shell am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -f 0x10200000 -n $A/.MainActivity >/dev/null; sleep 2
one=$(adb shell dumpsys activity activities | grep -oE "ActivityRecord\{[0-9a-f]+ u0 $A/\.MainActivity" | sort -u | wc -l); [ "$one" = 1 ] && front && echo 'O 다시 눌러도 가계부는 하나' || { echo "X 가계부가 $one개"; exit 1; }
adb shell input keyevent BACK; node test/device.js once; sleep 3; front || { echo 'X 한 번에 나가 버림'; exit 1; }
adb shell 'input keyevent BACK; sleep 0.5; input keyevent BACK'; sleep 2; front && { echo 'X 뒤로 단추로 나가지 못함'; exit 1; } || echo 'O 두 번 누르면 종료'
# 다른 화면을 보고 있을 때 결제하면 아래에 창이 잠깐 떴다 사라진다
popped() { adb shell dumpsys window windows | grep -q ledger-pop; }
post '결제 완료' '허락전에서 1,000원 결제했어요' p0; sleep 5; popped && { echo 'X 허락 없이 창이 뜸'; exit 1; } || echo 'O 허락 전에는 창이 없음'
adb shell appops set $A SYSTEM_ALERT_WINDOW allow
post '결제 완료' '창시험에서 5,500원 결제했어요' p1
for _ in $(seq 40); do popped && break; sleep .3; done; popped && echo 'O 결제하면 아래에 창이 뜸' || { echo 'X 결제 창이 안 뜸'; exit 1; }
sleep .6; adb exec-out screencap -p > shots/pop.png; sleep 11; popped && { echo 'X 창이 안 사라짐'; exit 1; } || echo 'O 창이 저절로 사라짐'
# 창에서 분류를 눌러 고친다. 창 아래쪽의 단추 자리를 누른다
post '결제 완료' '분류시험에서 6,600원 결제했어요' p2
for _ in $(seq 40); do popped && break; sleep .3; done; sleep .5
foot() { adb shell dumpsys window windows | tr -d '\r' | grep -A40 'ledger-pop' | grep -oiE '(^|[ m])frame=\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]' | head -1 | sed 's/.*,\([0-9]*\)\]$/\1/' || true; }
Y=$(foot); echo "창 아래 $Y"; Y=$((Y-130))
adb shell input tap 170 $Y; sleep 1; adb exec-out screencap -p > shots/pop2.png; adb shell input tap 330 $Y; sleep 1; adb exec-out screencap -p > shots/pop3.png; sleep 6
adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 4; node test/device.js fixed
# 창에서 더치페이를 누르고 3명을 고른다
adb shell input keyevent HOME; sleep 1; post '결제 완료' '나눔시험에서 9,000원 결제했어요' p3
for _ in $(seq 40); do popped && break; sleep .3; done; sleep .5; Y=$(foot); Y=$((Y-130))
adb exec-out screencap -p > shots/dut1.png; adb shell input tap 620 $Y; sleep 1; adb exec-out screencap -p > shots/dut2.png; adb shell input tap 760 $Y; sleep 1; adb exec-out screencap -p > shots/dut3.png; sleep 9
adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 4; node test/device.js dutch
# 큰돈을 보내면 창에서 바로 묻고, 답을 누르면 앱을 열지 않아도 적힌다. 창이 뜨자마자 누른 것은 받지 않는다
adb shell input keyevent HOME; sleep 1; post '카카오뱅크' '[카카오뱅크] 출금 300,000원 김가짜' p4
for _ in $(seq 40); do popped && break; sleep .3; done; sleep .8; Y=$(foot); Y=$((Y-130)); adb exec-out screencap -p > shots/ask1.png; popped || { echo 'X 질문 창이 안 뜸'; exit 1; }
adb shell input tap 190 $Y; sleep .7; adb exec-out screencap -p > shots/ask2.png; sleep 8; popped && { echo 'X 답한 뒤에도 창이 남음'; exit 1; } || echo 'O 답하면 창이 닫힘'
front && { echo 'X 답했는데 앱이 열림'; exit 1; } || true; node test/device.js answered
# 대신 낸 돈으로 바꾸고 요청 보내기를 누르면 요청 글까지 열린다
post '결제 완료' '대신시험에서 8,000원 결제했어요' p5
for _ in $(seq 40); do popped && break; sleep .3; done; sleep .8; Y=$(foot); Y=$((Y-130)); adb shell input tap 880 $Y; sleep .7; adb exec-out screencap -p > shots/paid1.png; adb shell input tap 780 $Y; sleep 6; adb exec-out screencap -p > shots/paid2.png
front && echo 'O 요청 보내기는 앱을 염' || { echo 'X 요청 화면이 안 열림'; exit 1; }; node test/device.js paid
# 고른 앱을 열면 남은 돈이 뜬다. 고르지 않은 앱이나 10분 안에 다시 연 때는 뜨지 않는다
W=$(adb shell cmd package resolve-activity --brief -c android.intent.category.LAUNCHER com.android.settings | tail -1 | tr -d '\r'); C=$(adb shell cmd package resolve-activity --brief -c android.intent.category.LAUNCHER com.google.android.deskclock | tail -1 | tr -d '\r')
adb shell appops set $A GET_USAGE_STATS allow; node test/device.js watch; adb exec-out screencap -p > shots/watch.png; adb shell input keyevent HOME; sleep 5
adb shell am start -n "$C" >/dev/null; sleep 6; popped && { echo 'X 고르지 않은 앱에 창이 뜸'; exit 1; } || echo 'O 고르지 않은 앱에는 안 뜸'
adb shell am start -n "$W" >/dev/null; T0=$(date +%s%3N); for _ in $(seq 40); do popped && break; sleep .2; done; popped && echo "O 고른 앱을 열면 남은 돈이 뜸 ($(( $(date +%s%3N) - T0 ))ms)" || { echo 'X 고른 앱을 열어도 안 뜸'; adb logcat -d -s ledger | tail -5; exit 1; }
sleep .5; T=$(foot); H=$(adb shell wm size | tr -d '\r' | grep -oE '[0-9]+$' | tail -1 || true); adb exec-out screencap -p > shots/watch-pop.png; [ -n "$T" ] && [ "$T" -lt $((H/2)) ] && echo "O 창을 위로 옮김 ($T/$H)" || { echo "X 창이 위에 없음 ($T/$H)"; exit 1; }
 sleep 11; adb shell input keyevent HOME; sleep 3; adb shell am start -n "$W" >/dev/null; sleep 5; popped && { echo 'X 바로 다시 열어도 뜸'; exit 1; } || echo 'O 잠깐 나갔다 오면 다시 안 뜸'; adb shell input keyevent HOME; sleep 58; adb shell am start -n "$W" >/dev/null; sleep 4; popped && echo 'O 다시 들어가면 또 뜸' || { echo 'X 다시 들어가도 안 뜸'; exit 1; }
# 한도·정기결제·리포트 소식과 자동 백업
bell $A 1; adb shell input keyevent HOME; sleep 2; node test/device.js tell; sleep 1; adb shell dumpsys notification --noredact | grep -q '시험 한도의 83%' && echo 'O 소식 알림이 뜸' || { echo 'X 소식 알림이 안 뜸'; exit 1; }
adb shell dumpsys notification --noredact > /tmp/bells.txt; grep -B40 -A25 '시험 한도의 83%' /tmp/bells.txt > /tmp/bell.txt || true; grep -q 'largeIcon=Icon' /tmp/bell.txt && echo 'O 소식 알림에 표정이 붙음' || { cut -c1-160 /tmp/bell.txt; echo 'X 소식 알림에 표정이 없음'; exit 1; }
adb shell cmd statusbar expand-notifications; sleep 2; adb exec-out screencap -p > shots/tell.png; adb shell cmd statusbar collapse; sleep 1
adb shell am start -W -n $A/.MainActivity --es go report >/dev/null; sleep 3; node test/device.js gone1; node test/device.js seen
node test/device.js backpick; adb shell uiautomator dump /sdcard/ui.xml >/dev/null; B=$(adb shell cat /sdcard/ui.xml | tr '>' '\n' | grep -iE 'text="(save|저장)"' | grep -oE 'bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]"' | head -1 | grep -oE '[0-9]+' | tr '\n' ' ' || true); echo "저장 단추 $B"; set -- $B
[ $# = 4 ] || { echo 'X 저장할 곳을 고르는 화면이 안 열림'; exit 1; }; adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); sleep 5; node test/device.js backed
F=$(adb shell find /sdcard/ -name 'ledger-auto*' 2>/dev/null | head -1 | tr -d '\r' || true); [ -n "$F" ] && adb shell cat "$F" | grep -q '"tx"' && echo "O 백업 파일에 가계부가 있음 ($F)" || { echo "X 백업 파일이 비었음 ($F)"; exit 1; }
node test/device.js backsame; [ "$(adb shell cat "$F" | tr -d '\r\n')" = '{"short":1}' ] && echo 'O 짧은 글로 덮어도 깨지지 않음' || { echo 'X 덮어쓴 파일에 전 글이 남음'; exit 1; }
# 켜 둔 채 60초, 화면을 끈 채 30초 동안 앱이 쓴 연산 시간(1/100초)
adb shell input keyevent HOME; sleep 3; cpu() { adb shell cat /proc/$(adb shell pidof $A | tr -d '\r')/stat | awk '{print $14+$15}'; }; X=$(cpu); sleep 60; Y=$(cpu); echo "켜 둔 동안 연산 $((Y-X))/100초 (60초)"
adb shell input keyevent SLEEP; sleep 2; X=$(cpu); sleep 30; Z=$(cpu); echo "화면 끈 동안 연산 $((Z-X))/100초 (30초)"; [ $((Z-X)) -le 20 ] || { echo 'X 화면을 꺼도 쉬지 않음'; exit 1; }
adb shell input keyevent WAKEUP; sleep 1; adb shell wm dismiss-keyguard; sleep 1; adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 3; node test/device.js unwatch; adb shell input keyevent HOME; sleep 3; X=$(cpu); sleep 30; echo "끈 뒤 연산 $(( $(cpu) - X ))/100초 (30초)"; adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 3
# 상태 표시줄과 아래 단추 줄에 화면이 가려지지 않는지
adb shell uiautomator dump /sdcard/v.xml >/dev/null; adb shell cat /sdcard/v.xml | tr '>' '\n' | grep 'class="android.webkit.WebView"' | head -1 | sed 's/.*bounds="\[\([0-9]*\),\([0-9]*\)\]\[\([0-9]*\),\([0-9]*\)\]".*/\2 \4/' > shots/bounds.txt
read -r TOP END < shots/bounds.txt; [ "$TOP" -gt 40 ] && [ "$END" -lt 2400 ] && echo "O 화면이 가려지지 않음 ($TOP-$END)" || { echo "X 화면 위치 $TOP-$END"; exit 1; }
# 가계부 화면이 없을 때도 알림이 오면 바로 적히는지. 위젯에 쓰는 합계로 확인한다
prefs() { adb shell run-as $A cat shared_prefs/apps.xml | tr -d '\r'; }
sum() { prefs | sed -n 's/.*":sum">\([^<]*\)<.*/\1/p' | tr -dc 0-9; }
grew() { for _ in $(seq 40); do [ "$(sum)" = "$2" ] && { echo "O $1"; return; }; sleep 1; done; echo "X $1: $(sum), 기대 $2"; exit 1; }
adb shell settings put global always_finish_activities 1
adb shell input keyevent HOME; sleep 3
S=$(sum); post '결제 완료' '화면없이에서 2,300원 결제했어요' b1; grew '화면 없이도 바로 적힘' $((S+2300))
# 비밀번호로 잠기고 잠금 화면에서 내용을 숨긴 채 온 결제. 화면에는 아이콘만 보여도 적혀야 한다
adb shell locksettings set-pin 1234; adb shell settings put secure lock_screen_show_notifications 1; adb shell settings put secure lock_screen_allow_private_notifications 0
adb shell input keyevent SLEEP; sleep 6; adb shell dumpsys window | tr -d '\r' | grep -m1 -oE 'mDreamingLockscreen=[a-z]+|isKeyguardShowing=[a-z]+' || true; adb shell dumpsys trust | tr -d '\r' | grep -m1 -o 'deviceLocked=[01]' || true
adb shell dumpsys trust | grep -q 'deviceLocked=1' && echo 'O 휴대폰이 잠김' || { echo 'X 휴대폰이 잠기지 않음'; exit 1; }
post '결제 완료' '잠금중에서 1,700원 결제했어요' l1; grew '잠금 화면에서 내용을 숨겨도 적힘' $((S+4000))
adb shell input keyevent WAKEUP; sleep 2; adb exec-out screencap -p > shots/locked.png
adb shell locksettings clear --old 1234; adb shell settings put secure lock_screen_allow_private_notifications 1; adb shell wm dismiss-keyguard; sleep 2; S=$((S+1700))
# 앱이 갑자기 죽어도 시스템이 다시 잇는다
OLD=$(adb shell pidof $A | tr -d '\r'); adb shell su 0 kill -9 "$OLD"; sleep 15
[ "$(adb shell pidof $A | tr -d '\r')" != "$OLD" ] || { echo 'X 앱이 죽지 않음'; exit 1; }
post '결제 완료' '죽은다음에서 3,400원 결제했어요' b2; grew '앱이 죽었다 살아나도 적힘' $((S+5700))
# 휴대폰을 껐다 켠 다음 앱을 열지 않아도 적힌다. 끄기 전의 알림이 새 시각으로 또 떠도 합계에 더하지 않는다
adb reboot; adb wait-for-device; until [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; do sleep 2; done; sleep 40
post '결제 완료' '죽은다음에서 3,400원 결제했어요' b9; sleep 8; [ "$(sum)" = $((S+5700)) ] && echo 'O 다시 켠 뒤 또 뜬 알림은 더하지 않음' || { echo "X 다시 뜬 알림을 더함 $(sum)"; exit 1; }
post '결제 완료' '다시켠다음에서 4,500원 결제했어요' b3; grew '다시 켠 뒤 열지 않아도 적힘' $((S+10200))
# 권한이 꺼지면 알려 준다
adb shell pm grant $A android.permission.POST_NOTIFICATIONS 2>/dev/null || true
told() { for _ in $(seq 30); do adb shell dumpsys notification | grep "pkg=$A" | grep -q 'id=2' && { echo "O $1"; return; }; sleep 1; done; echo "X $1"; adb shell settings get secure enabled_notification_listeners; adb shell dumpsys notification | grep -n "$A" | head -20; exit 1; }
adb shell cmd notification disallow_listener $A/$A.Reader; told '권한이 꺼지면 바로 알려 줌'
adb shell am force-stop $A; adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 5; adb shell input keyevent HOME; sleep 2
adb shell cmd jobscheduler run -f $A 1; told '한 시간마다 확인할 때도 알려 줌'
adb shell settings put global always_finish_activities 0
# 모두 삭제한 뒤 다시 열어도 문자함과 떠 있는 알림에서 되살아나지 않는다. 직접 가져오면 다시 적힌다
adb shell cmd notification allow_listener $A/$A.Reader; sleep 3
sms '[Web발신] 신한카드(1234)승인 6,600원 12/25 08:50 삭제전가게'; sleep 12
adb shell am force-stop $A; adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 6; node test/device.js sms 삭제전가게; node test/device.js erase
adb shell cmd notification disallow_listener $A/$A.Reader; adb shell am force-stop $A; adb shell cmd notification allow_listener $A/$A.Reader; adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 14; node test/device.js gone
adb logcat -d -s AndroidRuntime:E | tee shots/crash.txt
! grep -q "$A" shots/crash.txt
echo '가상 휴대폰 시험 모두 통과'
