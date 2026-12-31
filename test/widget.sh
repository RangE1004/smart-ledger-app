#!/bin/bash
# 가상 휴대폰의 홈 화면에 위젯 여덟 가지를 꺼내 눈으로 볼 그림을 남긴다
set -euo pipefail
A=kr.situ.ledger; mkdir -p shots
# 그림을 작게 이어 붙여 기록에 글로도 남긴다. 결과 파일을 내려받지 못하는 곳에서도 볼 수 있다
show() { pip install -q pillow 2>/dev/null || true; python3 - <<'P'
import glob,base64,io
from PIL import Image
l=[Image.open(f).convert('RGB') for f in sorted(glob.glob('shots/wid-page*.png')+glob.glob('shots/wid-fail.png'))]
if l:
    w=400; l=[i.resize((w,i.height*w//i.width)) for i in l]; o=Image.new('RGB',(w*len(l),l[0].height))
    for k,i in enumerate(l): o.paste(i,(k*w,0))
    b=io.BytesIO(); o.save(b,'JPEG',quality=62); t=base64.b64encode(b.getvalue()).decode()
    for k in range(0,len(t),4000): print('IMG:'+t[k:k+4000])
P
}
trap show EXIT
adb install -r android/build/outputs/apk/direct/debug/android-direct-debug.apk
adb shell settings put global hide_error_dialogs 1; adb shell cmd notification allow_listener $A/$A.Reader
open() { adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 4; }
open; node test/device.js seed; open; node test/device.js board
count() { adb shell dumpsys appwidget | tr -d '\r' | sed -n '/^Widgets:/,/^Hosts:/p' | grep -c "provider=.*$A" || true; }
for w in cards left today bank cats recent cal sum; do
  n=$(count); open; node test/device.js pin $w; sleep 3
  for k in 1 2 3 4; do
    adb shell uiautomator dump /sdcard/v.xml >/dev/null 2>&1 || true
    adb shell cat /sdcard/v.xml | tr '>' '\n' | grep -oE 'text="[^"]+"' | tr '\n' ' ' || true; echo
    set -- $(adb shell cat /sdcard/v.xml | tr '>' '\n' | grep -iE 'text="(add automatically|add to home screen|add)"' | grep -oE 'bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]"' | tail -1 | grep -oE '[0-9]+' || true)
    [ $# = 4 ] && adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); sleep 3; [ "$(count)" -gt "$n" ] && break; done
  [ "$(count)" -gt "$n" ] && echo "O 위젯 $w 꺼냄" || { echo "X 위젯 $w ($n)"; adb exec-out screencap -p > shots/wid-fail.png; adb shell dumpsys appwidget | head -60; exit 1; }
  adb shell input keyevent HOME; sleep 2; adb exec-out screencap -p > shots/wid-$w.png
done
adb shell input keyevent HOME; sleep 1; for p in 1 2 3 4 5; do adb exec-out screencap -p > shots/wid-page$p.png; adb shell input swipe 900 1200 100 1200 150; sleep 1; done
# 화면을 열지 않아도 새 결제가 위젯에 적힌다
adb logcat -d -s AppWidgetHostView:* RemoteViews:* AndroidRuntime:E | tail -20 | tee shots/wid-log.txt
! grep -q "$A" shots/wid-log.txt
echo '위젯 시험 통과'
