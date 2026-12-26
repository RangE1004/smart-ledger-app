// 업데이트 뒤에 보이는 화면이 하나뿐이고 저장할 수 있는지. 시험판(debug)에서만 볼 수 있다
const { execSync } = require('child_process'), sh = c => execSync(c, { encoding: 'utf8' }).trim(), wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let l = [];
  for (let i = 0; i < 60 && !l.length; i++) {
    try { sh(`adb forward tcp:9444 localabstract:webview_devtools_remote_${sh('adb shell pidof kr.situ.ledger')}`); l = (await (await fetch('http://127.0.0.1:9444/json')).json()).filter(x => /index\.html/.test(x.url)); } catch {}
    if (!l.length) await wait(500);
  }
  const seen = [];
  for (const t of l) {
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, n) => { ws.onopen = r; ws.onerror = () => n(Error('연결 실패')); });
    const v = await new Promise(r => { ws.onmessage = m => r(JSON.parse(m.data)); ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'JSON.stringify({seen:!document.hidden,saves:Phone.save(Phone.load())})', returnByValue: true } })); });
    ws.close(); seen.push(JSON.parse(v.result.result.value));
  }
  console.log('열린 화면', JSON.stringify(seen));
  const up = seen.filter(x => x.seen), ok = up.length === 1 && up[0].saves; console.log(ok ? 'O 보이는 화면이 저장할 수 있음' : 'X 보이는 화면이 저장하지 못함'); process.exit(ok ? 0 : 1);
})();
