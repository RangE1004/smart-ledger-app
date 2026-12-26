#!/bin/bash
set -euo pipefail
adb install -r android/build/outputs/apk/direct/debug/android-direct-debug.apk
adb shell settings put global hide_error_dialogs 1
adb shell cmd notification allow_listener kr.situ.ledger/kr.situ.ledger.Reader; sleep 2
node test/over.js
