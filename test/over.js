// "다른 앱 위에 표시"를 켠 다음 다시 검사하거나 앱을 다시 열어도 그대로인지 되풀이해 본다
const { execSync } = require('child_process'), A = 'kr.situ.ledger';
const sh = c => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); } catch (e) { return String(e.stdout || '') + String(e.stderr || ''); } }, wait = ms => new Promise(r => setTimeout(r, ms));
const op = () => sh(`adb shell appops get ${A} SYSTEM_ALERT_WINDOW`).replace(/\s+/g, ' ');
let bad = 0, ws, id = 0; const got = {}, ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'O' : 'X', n, x); };
async function join() {
  if (ws) ws.close(); let t; for (let i = 0; i < 100 && !t; i++) { try { sh(`adb forward tcp:9444 localabstract:webview_devtools_remote_${sh(`adb shell pidof ${A}`)}`); t = (await (await fetch('http://127.0.0.1:9444/json')).json()).find(x => /index\.html/.test(x.url)); } catch {} if (!t) { await wait(500); if (i % 20 === 19) { console.log('  화면이 안 보임', i, 'pid', sh(`adb shell pidof ${A}`), top1(), sh('adb logcat -b crash -d -t 40').slice(-1800)); sh(`adb shell am start -W -n ${A}/.MainActivity`); } } }
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); ws.onclose = () => { for (const k in got) { got[k]({ error: '끊김' }); delete got[k]; } }; ws.onmessage = m => { m = JSON.parse(m.data); if (got[m.id]) { got[m.id](m); delete got[m.id]; } };
}
const ev = async (e, n = 0) => { try { return await ev1(e); } catch (x) { if (n > 3 || !/끊김|context|not a function/i.test(x.message)) throw x; await wait(1500); await join(); return ev(e, n + 1); } };
const ev1 = async e => { const r = await new Promise(k => { got[++id] = k; ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: e, awaitPromise: true, returnByValue: true } })); }); if (r.error || r.result.exceptionDetails) throw Error(JSON.stringify(r).slice(0, 400)); return r.result.result.value; };
const over = () => ev('JSON.parse(Phone.health()).over'), says = () => ev(`/다른 앱 위에 표시/.test((document.querySelector('#hp')||{}).textContent||'')`);
const open1 = async () => { sh(`adb shell am start -W -n ${A}/.MainActivity`); await wait(2500); await join(); };
const link = () => ev(`document.querySelector('nav [data-t=set]').click();document.querySelector('#set [data-page=link]').click()`);
const top1 = () => sh(`adb shell dumpsys activity activities`).split('\n').filter(x => /topResumedActivity|mResumedActivity/.test(x))[0] || '';
async function flip() { // 설정 화면의 스위치를 진짜로 누른다
  for (let k = 0; k < 8; k++) { sh('adb shell uiautomator dump /sdcard/v.xml'); const x = sh('adb shell cat /sdcard/v.xml').split('>'); const n = x.find(y => /aerr_wait/.test(y)) || x.find(y => /android:id\/switch_widget|class="android.widget.Switch"/.test(y)) || x.find(y => /checkable="true"/.test(y)) || x.find(y => /머니레스트/.test(y)); if (k === 3) console.log('  스위치 찾기', x.filter(y => /text="[^"]|checkable="true"/.test(y)).map(y => (y.match(/(text|class|checkable|bounds)="[^"]*"/g) || []).join(' ')).join('\n').slice(0, 2500)); const m = n && n.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/); if (m) sh(`adb shell input tap ${(+m[1] + +m[3]) / 2 | 0} ${(+m[2] + +m[4]) / 2 | 0}`); await wait(1500); if (/allow/.test(op())) return true; }
  return false;
}
(async () => {
  await open1(); await ev(`Phone.agree(true);localStorage.setItem('ledger-start','done')`); await ev(`(()=>{const s=JSON.parse(Phone.load()||'{}');return 1})()`); for (let i = 0; i < 60 && !await ev(`document.querySelector('#ob').hidden`); i++) { await ev(`(document.querySelector('#ob [data-s="3"],#ob [data-s="5"],#ob [data-s=skip],#ob [data-s=no]')||{click(){}}).click()`); await wait(300); }
  await wait(3000); await link(); await wait(600); console.log('처음', op(), await over(), '안내', await says());
  await ev(`document.querySelector('#nPop').click()`); await wait(2500); console.log(top1());
  ok('설정에서 켬', await flip(), op()); for (let k = 0; k < 4 && !/ledger/.test(top1()); k++) { sh('adb shell input keyevent BACK'); if (k === 0) { const l = []; for (let i = 0; i < 12; i++) { l.push(await over()); await wait(100); } console.log('돌아온 직후', l.join()); } await wait(1200); }
  await wait(800); ok('돌아오면 켜짐', await over() && !await says(), top1());
  for (let i = 1; i <= 10; i++) { await ev(`document.querySelector('#chg').click()`); await wait(400); if (!(await over()) || await says() || !/allow/.test(op()) || !/ledger/.test(top1())) { ok('다시 검사 ' + i, false, op() + top1()); break; } if (i === 10) ok('다시 검사 열 번에도 켜짐', true, op()); }
  for (let i = 1; i <= 5; i++) { sh('adb shell input keyevent HOME'); await wait(700); if (i > 3) sh(`adb shell am force-stop ${A}`); await open1(); await wait(800); const o = await over(); if (!o || !/allow/.test(op())) { ok('다시 열기 ' + i, false, op()); break; } if (i === 5) ok('다시 열기와 강제 종료 뒤에도 켜짐', true, op()); }
  sh('adb emu gsm call 0212345678'); await wait(4000); console.log('전화', sh('adb shell dumpsys telephony.registry').match(/mCallState=\d/)); await open1(); await link(); await ev(`document.querySelector('#chg').click()`); await wait(500); ok('전화가 오는 중에도 켜짐', await over(), op()); sh('adb emu gsm accept 0212345678'); await wait(1500); ok('통화 중에도 켜짐', await over(), op()); sh('adb emu gsm cancel 0212345678');
  sh(`adb shell appops set ${A} SYSTEM_ALERT_WINDOW deny`); await wait(800); await ev(`document.querySelector('#chg').click()`); await wait(500); ok('휴대폰이 끄면 꺼졌다고 보임', !(await over()) && await says(), op());
  { const c = sh('adb logcat -b crash -d'); ok('앱이 멈춘 적 없음', !c.includes(A), c.slice(0, 1500)); }
  console.log(bad ? '실패 ' + bad : '모두 통과'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('X', e.message, op(), top1()); process.exit(1); });
