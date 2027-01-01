// 앱 안의 화면에 개발자 도구로 붙어 글자를 읽고 누른다. 시험판(debug)에서만 붙을 수 있다
const { execSync } = require('child_process'), fs = require('fs'), A = require('assert');
const sh = c => execSync(c, { encoding: 'utf8' }).trim(), wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let t, why; for (let i = 0; i < 200 && !t; i++) { try { const pid = sh('adb shell pidof kr.situ.ledger'); sh(`adb forward tcp:9444 localabstract:webview_devtools_remote_${pid}`); t = (await (await fetch('http://127.0.0.1:9444/json')).json()).find(x => /index\.html/.test(x.url)); } catch (e) { why = String(e.message).slice(0, 200); } if (!t) await wait(500); }
  if (!t) try { console.log(sh('adb shell pidof kr.situ.ledger; adb shell dumpsys activity activities | grep -i -m6 resumed; adb logcat -d -t 4000 | grep -iE "situ.ledger|AndroidRuntime|chromium|ANR|lowmemory|libc *:" | tail -60')); } catch {}
  A(t, '앱 화면에 붙지 못함 ' + (why || ''));
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, n) => { ws.onopen = r; ws.onerror = () => n(Error('연결 실패')); });
  let id = 0; const wait4 = {}; ws.onmessage = m => { m = JSON.parse(m.data); if (m.id) wait4[m.id](m); };
  const ev = async e => { const r = await new Promise(k => { wait4[++id] = k; ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: e, awaitPromise: true, returnByValue: true } })); }); if (r.error) throw Error('화면이 바뀌는 중 ' + r.error.message); if (r.result.exceptionDetails) throw Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  const txt = s => ev(`document.querySelector(${JSON.stringify(s)}).textContent`), click = async s => { for (let i = 0; i < 30 && !await ev(`!!document.querySelector(${JSON.stringify(s)})`); i++) await wait(500); return ev(`document.querySelector(${JSON.stringify(s)}).click()`); }, tab = x => click(`nav [data-t=${x}]`), page = x => click(`#set [data-page=${x}],#hl [data-page=${x}]`);
  const has = async (s, re, why) => { let v; for (let i = 0; i < 20; i++) { v = await txt(s); if (re.test(v)) { console.log('O', why); return; } await wait(500); } throw Error(`X ${why}: ${v}`); };
  const snap = n => fs.writeFileSync(`shots/${n}.png`, execSync('adb exec-out screencap -p', { maxBuffer: 1e8 }));
  const step = process.argv[2];
  const until = async (e, why) => { for (let i = 0; i < 40; i++) { if (await ev(e).catch(() => false)) { console.log('O', why); return; } await wait(500); } throw Error(`X ${why}: ` + await ev('Phone.fresh()')); };
  if (step === 'consent') { console.log('웹뷰', await ev('navigator.userAgent')); await has('#ob', /저절로/, '처음에는 소개부터'); await wait(800); snap('ob-0'); await click('#ob [data-s="1"]'); await has('#ob', /동의하고 모두 켜기/, '켜기 전에 동의 화면'); await wait(500); snap('ob-1'); A.equal(await txt('#sum'), '0원'); }
  if (step === 'pick') { await ev(`Phone.agree(true);Phone.setApp('com.android.shell',true)`); A.equal(await ev('Phone.on()'), true, '알림 읽기 권한'); await ev('onPhone()'); for (let i = 0; i < 220 && !await ev(`document.querySelector('#ob').hidden`); i++) { if (i === 8) snap('ob-3'); await ev(`(document.querySelector('#ob [data-s="3"],#ob [data-s="5"],#ob [data-s=skip],#ob [data-s=no]')||{click(){}}).click()`); await wait(400); } A(await ev(`document.querySelector('#ob').hidden`), '첫 시작을 마침 ' + await ev(`[step,ph.at,ph.on,ph.apps.length,performance.now()|0,document.querySelector('#ob').innerText.slice(0,120)].join()`).catch(e => e.message.slice(0, 200))); console.log('O 첫 시작을 마침'); await has('#trb', /이번 달에 쓴 돈/, '첫 준비 뒤 사용법'); await wait(600); snap('tour'); for (let i = 0; i < 4; i++) { await click('#tr [data-tr=next]'); await wait(300); } A(await ev(`document.querySelector('#tr').hidden && !JSON.parse(Phone.load()).tour`), '사용법이 끝나지 않음'); console.log('O 사용법을 끝까지 봄'); await page('link'); await page('apps'); await has('#al', /설정|Settings|Chrome/, '설치된 앱 목록'); A(await ev(`Phone.icon('com.android.settings').length`) > 200, '앱 아이콘'); await until(`document.querySelectorAll('#al img').length>2`, '아이콘이 보임'); snap('apps'); await tab('home'); }
  if (step === 'live') { await has('#list', /김밥천국[\s\S]*6,300원/, '열려 있을 때 알림이 바로 적힘'); await has('#list', /STEAM[\s\S]*USD 10/, '외화 알림'); const l = await txt('#hm'); A(!/123456|동의전/.test(l), '저장하면 안 되는 알림'); console.log('O 인증번호와 동의 전 알림은 없음'); }
  if (step === 'closed') { A.equal(await ev('JSON.parse(Phone.health()).bound'), true, '알림 연결'); await page('link'); await has('#hl', /자동 기록 켜짐/, '알림 읽기 상태'); await tab('home'); } if (step === 'closed') await has('#list', /닫힌동안[\s\S]*1,200원/, '닫힌 동안 온 알림');
  if (step === 'share') { await has('#res', /추가를 눌러/, '공유한 글을 먼저 보여 줌'); await click('#read'); } if (step === 'share') await has('#res', /이디야.*4,500원/, '공유로 받기');
  if (step === 'tabs') for (const x of ['home', 'cal', 'stat', 'set']) { await tab(x); await wait(700); fs.writeFileSync(`shots/tab-${x}.png`, execSync('adb exec-out screencap -p', { maxBuffer: 1e8 })); A(await ev('document.documentElement.scrollWidth<=innerWidth'), x + ' 화면이 옆으로 넘침'); const n = await ev(`(()=>{const b=document.querySelector('nav').getBoundingClientRect();return b.bottom<=innerHeight+1&&b.height>40})()`); A(n, '아래 메뉴 위치'); console.log('O 화면', x); }
  if (step === 'tabs') { for (const x of ['link', 'asset', 'card', 'pop']) { await page(x); await wait(500); snap('page-' + x); } await tab('home'); }
  if (step === 'cal') { await tab('cal'); await page('link'); }
  if (step === 'athome') { A.equal(await ev(`document.querySelector('nav [data-t=home]').getAttribute('aria-selected')+document.querySelector('nav').hidden`), 'truefalse', '뒤로 단추로 홈에 옴'); console.log('O 뒤로 단추'); }
  if (step === 'switch') await ev('Phone.openAccess()');
  if (step === 'askall') await click('#ob [data-s=on]');
  if (step === 'asked') { await has('#ob', /찾았어요|찾지 못했어요|찾고 있어요/, '권한을 다 물으면 앱 찾기로 이어짐'); await wait(1500); snap('ob-2'); }
  // 다른 앱의 알림이 켜졌는지 휴대폰에서 직접 읽는 값
  if (step === 'names') console.log((await ev(`JSON.parse(Phone.apps()).map(a=>a.p+' '+a.bell).join(';')`)).replace(/;/g, '\n'));
  if (step === 'still') { const f = JSON.parse(await ev('Phone.fresh()')); A.equal(f.stage, '', '새 판을 또 설치하려 함 ' + JSON.stringify(f)); console.log('O 끝난 업데이트를 다시 설치하지 않음'); }
  if (step === 'once') await has('#toast', /한 번 더/, '한 번 누르면 안내만 나옴');
  const txs = async who => (await ev('JSON.parse(Phone.load()).tx')).filter(t => t.who.includes(who));
  if (step === 'sms') { const w = process.argv[3], l = await txs(w); A.equal(l.length, 1, `문자 ${w} ${l.length}번`); console.log('O 문자가 한 번만 적힘', w); }
  if (step === 'doubt') { const s = await ev('Phone.load()'), o = JSON.parse(s); A.equal((await txs('사기문자')).length, 0, '개인 번호 문자를 적음'); A.equal(o.twice.filter(x => x.doubt).length, 1, '묻지 않음 ' + JSON.stringify(o.twice)); A(!Object.values(o.marks).some(m => m.v === 51000000)); console.log('O 개인 번호로 온 은행 문자는 적지 않고 물음'); }
  if (step === 'old') { console.log('먼저 적힌 것', JSON.stringify((await txs('예전문자')).map(t => [t.at, t.src, t.raw])), Date.now()); A.equal((await txs('예전문자')).length, 0, '허락 전 문자를 먼저 적음'); await ev(`document.querySelector('#osb').onclick()`); for (let i = 0; i < 80 && !(await txs('예전문자')).length; i++) await wait(500); console.log('가져오기', await txt('#osr'), await txt('#osb'), await ev('Phone.health()')); A.equal((await txs('예전문자')).length, 1); A.equal((await txs('문자가게')).length, 1); console.log('O 예전 문자 가져오기', await txt('#osr')); await tab('home'); }
  if (step === 'fixed') { const l = await txs('분류시험'); console.log('분류', l.map(t => t.cat)); A(l.length === 1 && l[0].cat !== '기타', '창에서 분류를 고치지 못함'); console.log('O 결제 창에서 분류를 고침'); }
  if (step === 'dutch') { const l = await txs('나눔시험'), g = JSON.parse(await ev('Phone.load()')).dutch || []; A(l.length === 1 && l[0].dut && g.length === 1 && g[0].ppl.length === 2 && g[0].ppl.every(p => p.amt === 3000), '창에서 나누지 못함 ' + JSON.stringify([l, g])); await tab('home'); await wait(500); snap('dut-home'); console.log('O 결제 창에서 3명으로 나눔'); }
  if (step === 'trail0') { await ev('Phone.agree(true)'); A.equal(await ev('Phone.on()'), true, '알림 읽기'); await ev('onPhone()'); }
  if (step === 'trail') { const l = JSON.parse(await ev('Phone.trail()')), all = JSON.parse(await ev('Phone.load()')).tx, n = re => all.filter(t => re.test(t.who)).length; console.log('남은 기록 ', l.map(x => x.c + (x.q ? ' 바로' : '')).join(', ')); console.log(`적힌 것: 그대로 ${n(/그대로/)}/1, 즉시 지움 ${n(/즉시/)}/5, 0.3초 뒤 지움 ${n(/잠깐/)}/3, 1초 뒤 지움 ${n(/일초/)}/3, 묶음만 ${n(/묶음/)}/1`);
    A(n(/그대로/) === 1 && n(/일초/) === 3 && n(/잠깐/) <= 3 && n(/묶음/) <= 1, '잠깐 뜬 알림을 못 적음'); A.equal(n(/./), l.filter(x => x.c === 'ok').length, '읽은 기록과 적힌 수가 다름'); A(l.some(x => x.q), '바로 사라짐이 안 남음'); console.log('O 바로 사라진 알림'); await tab('set'); await page('link'); await click('[data-page=trail]'); await has('#trl', /바로 사라졌지만 읽었어요/, '알림 기록 화면'); }
  if (step === 'answered') { const l = await txs('김가짜'); A(l.length === 1 && !l[0].hold && l[0].type === 'out' && l[0].amt === 300000, '창의 답이 안 적힘 ' + JSON.stringify(l)); console.log('O 앱을 열지 않고 답함'); }
  if (step === 'paid') { const l = await txs('대신시험'), g = (JSON.parse(await ev('Phone.load()')).dutch || []).find(g => g.ids[0] === l[0].id); A(g && g.lend === 1 && g.ppl.length === 1 && g.ppl[0].amt === 8000, '대신 낸 돈이 아님 ' + JSON.stringify([l, g])); await has('#as', /은행|보낼 글/, '받을 돈 요청 화면'); await click('#as [data-x]'); }
  if (step === 'watch') { await ev(`Phone.setWatch(true,'["com.android.settings"]');Phone.setPopTop(true);onPhone()`); await tab('set'); await page('pop'); await has('#wc', /배달·쇼핑 앱을 열 때 남은 돈/, '배달 앱 알림 설정'); A(!/사용 정보 접근/.test(await txt('#wc')), '허락을 읽지 못함'); await ev(`document.querySelector('#wc').scrollIntoView()`); await wait(500); }
  if (step === 'tell') { A.equal(await ev(`Phone.tellAs(11,'시험 한도의 83%를 썼어요','한도 100,000원 중 83,000원 썼어요','report',83)`), true, '가계부를 안 볼 때 소식 알림'); }
  if (step === 'seen') { A.equal(await ev(`Phone.tell(11,'보는 중','','report')`), false, '보고 있을 때는 알림을 보내지 않음'); console.log('O 보고 있을 때는 소식 알림을 안 보냄'); }
  if (step === 'gone1') await has('#ttl', /월간 리포트/, '소식 알림을 누르면 그 화면이 열림');
  if (step === 'backpick') { await ev(`Phone.backOff();Phone.backPick('ledger-auto.json','')`); await wait(3000); snap('back-pick'); }
  if (step === 'backed') { await until(`JSON.parse(Phone.health()).back&&JSON.parse(Phone.health()).back.at>0&&!JSON.parse(Phone.health()).back.bad`, '고른 파일에 자동 백업'); }
  if (step === 'backsame') { await ev(`Phone.backSave('{"short":1}')`); await wait(3000); await until(`!JSON.parse(Phone.health()).back.bad`, '다시 덮어쓰기'); }
  if (step === 'unwatch') await ev(`Phone.setWatch(false,'[]')`);
  if (step === 'battery') { await ev('Phone.askBattery()'); }
  if (step === 'speed') { const ms = await ev(`(async()=>{const o=[];for(const x of ['cal','stat','set','home']){const a=performance.now();document.querySelector('nav [data-t='+x+']').click();await new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));o.push(Math.round(performance.now()-a))}return o.join()})()`); console.log('탭 전환 ms', ms); }
  // 업데이트
  const F = 'JSON.parse(Phone.fresh())', book = () => ev('JSON.parse(Phone.load()).tx.length'), idle = `!${F}.busy`;
  if (step === 'remember') fs.writeFileSync('/tmp/book', String(await book()));
  if (step === 'look' || step === 'refused') { await until(idle, '확인할 준비'); await ev('Phone.look()'); await until(idle, '새 판 확인'); }
  const up = `(document.querySelector('#upg').hidden?'':document.querySelector('#upg').innerText)`;
  if (step === 'install') { await until(`!!document.querySelector('#as[open] #ugo')`, '다시 들어와도 안내가 있음'); await ev(`document.querySelector('#ugo').click()`); A(/이 출처 허용/.test(await ev(up)), '허용 안내: ' + await ev(up)); console.log('O 설치 허용이 필요하다고 알려 줌'); }
  if (step === 'goes') { await until(`JSON.parse(Phone.fresh()).name==='9.9'||/(받고|설치하고|이어서 하고) 있어요|눌러 주세요/.test(${up})`, '허용하고 돌아오면 저절로 이어서 업데이트'); snap('u-load'); }
  if (step === 'stopped') { await until(`/취소됐어요[\\s\\S]*다시 하기/.test(${up})`, '설치 창을 닫으면 까닭과 다시 하기가 남음'); snap('u-stop'); await ev(`document.querySelector('#uga .p').click()`); await until(`/있어요|눌러 주세요/.test(${up})&&!/취소/.test(${up})`, '다시 하기'); }
  // 새 화면을 받으면 앱이 화면을 다시 연다. 그 사이에 물으면 답이 없으므로 다시 묻는다
  if (step === 'look') { let v; for (let i = 0; i < 20 && v === undefined; i++) { v = await ev(F + '.trouble').catch(() => undefined); if (v === undefined) await wait(500); } A.equal(v, '', '확인 실패'); }
  if (step === 'refused') { A(/서명이 달라서/.test(await ev(F + '.trouble')), '서명이 다른 파일을 받음'); A.equal(await ev(F + '.page'), 900); console.log('O 서명이 다른 파일은 거절'); }
  if (step === 'vault') { A.equal(await ev(`Phone.hide('110-123-456789')`), true, '암호화 저장'); A.equal(await ev(`new Promise(y=>{const w=window.onVault;window.onVault=v=>{window.onVault=w;y(v)};Phone.reveal();setTimeout(()=>y('늦음'),15000)})`), '110-123-456789'); console.log('O 보안 저장소에 넣고 다시 읽음'); }
  if (step === 'veil1' || step === 'veil0') await ev(`Phone.veil(${step === 'veil1'})`);
  if (step === 'page900') { await tab('set'); await has('#p-app', /시험화면900/, '설치 없이 화면이 바뀜'); A.equal(String(await book()), fs.readFileSync('/tmp/book', 'utf8'), '내역이 달라짐'); console.log('O 화면이 바뀌어도 내역 그대로'); await tab('home'); }
  if (step === 'recovered') { await tab('set'); await has('#upt', /최신 버전|새 버전/, '고장 난 화면에서 되돌아옴'); A(!/시험화면900/.test(await txt('#p-app'))); A.equal(String(await book()), fs.readFileSync('/tmp/book', 'utf8'), '내역이 달라짐'); await tab('home'); }
  if (step === 'offer') { await tab('set'); await ev('onFresh()'); await has('#upt', /새 버전 9\.9/, '새 앱 안내'); await has('#as', /새 버전이 나왔어요[\s\S]*9\.9/, '접속하면 업데이트 창이 뜸'); snap('u-ask'); }
  if (step === 'kept') { await has('#list', /업데이트뒤[\s\S]*1,100원/, '업데이트 뒤에도 자동으로 적힘'); A.equal(await book(), +fs.readFileSync('/tmp/book', 'utf8') + 1, '내역 수'); A.equal(await ev(F + '.name'), '9.9'); console.log('O 업데이트해도 내역 그대로'); }
  if (step === 'erase') { await click('#empty'); await wait(500); await click('#wyes'); await wait(1500); A.equal(await book(), 0); }
  if (step === 'gone') { A.equal(await book(), 0, '되살아남 ' + JSON.stringify(await ev('JSON.parse(Phone.load()).tx.map(t=>t.raw)'))); console.log('O 모두 삭제한 뒤 다시 열어도 되살아나지 않음'); await ev(`document.querySelector('#osb').onclick()`); for (let i = 0; i < 80 && !(await txs('삭제전가게')).length; i++) await wait(500); A.equal((await txs('삭제전가게')).length, 1); console.log('O 직접 누르면 예전 문자를 다시 가져옴'); }
  // 위젯: 시험용 가계부를 넣고 하나씩 꺼낸다
  if (step === 'seed') { await ev('Phone.agree(true)'); const now = Date.now(), D = 864e5, L = [['스타벅스', '카페', 4500, 0], ['GS25', '편의점', 2800, 0], ['버스', '교통', 1500, 0], ['김밥천국', '식비', 9000, 1], ['이마트', '쇼핑', 42000, 3], ['CGV', '문화', 15000, 5]]; const tx = L.map((x, i) => ({ id: i + 1, type: 'out', who: x[0], cat: x[1], amt: x[2], src: '신한카드', at: now - x[3] * D - i * 6e4, seen: [], log: [], theme: null, link: null, hold: null })).concat([{ id: 7, type: 'in', who: '회사', cat: '급여', amt: 2500000, src: '카카오뱅크', at: now - 1000, seen: [], log: [], hold: null }]);
    A.equal(await ev(`Phone.save(${JSON.stringify(JSON.stringify({ tx, themes: [], no: [], n: 20, wal: {}, cats: {}, send: {}, me: [], fee: 0, marks: { 'b카카오뱅크': { v: 1842000, at: now, src: '카카오뱅크', upto: 20, hand: 1 } }, gaps: [], unread: [], bills: {}, twice: [], i: 99, own: true, last: null, ob: 1, sec: 1, caps: { 신한카드: 100000 }, budget: { cat: { 식비: 300000, 카페: 5000, 쇼핑: 100000 }, only: true, total: 0 } }))})`), true); await ev('location.reload()'); await wait(5000); }
  if (step === 'bar1' || step === 'bar0') { await ev(`Phone.setPin(${step === 'bar1'})`); A.equal(await ev('JSON.parse(Phone.health()).pin'), step === 'bar1'); }
  if (step === 'bar2') { A.equal(await ev(`document.querySelector('main>section:not([hidden])').id`), 'cal', '고정바의 달력 단추'); console.log('O 고정바에서 달력을 엶'); }
  if (step === 'pin') A.equal(await ev(`Phone.pin(${JSON.stringify(process.argv[3])})`), true, '위젯 꺼내기를 받지 않음');
  if (step === 'board') { const b = JSON.parse(sh('adb shell run-as kr.situ.ledger cat shared_prefs/apps.xml').match(/":board">([^<]*)</)[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&')); console.log(JSON.stringify(b)); A.equal(b.today.v, '8,800원'); A.equal(b.bank.v, '1,842,000원'); A.ok(b.cards.rows.length && b.cards.rows[0][2] > 0, '카드별 한도'); console.log('O 위젯 값'); }
  if (step === 'state') console.log(await ev('Phone.fresh()+" "+JSON.stringify(S.up||null)+" "+document.querySelector("#ugs").textContent').catch(e => e.message.slice(0, 300)), await ev('Phone.fresh()'), await txt('#ugs'));
  if (step === 'empty') { A.equal(await txt('#sum'), '0원'); A.equal(await book(), 0); console.log('O 다시 켜도 비어 있음'); }
  if (step === 'wiped') { // 사진 정리와 전부 삭제가 휴대폰의 파일까지 지우는지
    console.log('암호 백업', await ev('isSecureContext+" "+!!(self.crypto&&crypto.subtle)'));
    A.equal(await ev(`Phone.photo(9001,'aGk=');Phone.photo(9002,'aGk=');Phone.tidy('[9002]');Phone.photoOf(9001)+'|'+Phone.photoOf(9002)`), '|aGk='); console.log('O 내역 없는 사진만 지움');
    await click('#empty'); await wait(500); await click('#wyes'); await wait(1500); A.equal(await ev(`Phone.photoOf(9002)+Phone.take()+JSON.parse(Phone.load()).tx.length`), '[]0'); A.equal(await ev('Phone.agreed()'), true); console.log('O 전부 삭제하면 사진과 내역이 없음');
  }
  ws.close(); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
