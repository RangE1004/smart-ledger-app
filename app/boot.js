// 홈 화면 앱의 시작. 저장된 가계부를 읽은 다음 화면 코드를 켜고, 안드로이드 앱이 주던 휴대폰 기능(window.Phone)을 웹 기능으로 잇는다.
(async () => {
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches || /[?&]try=1/.test(location.search);
  const el = (html, css = '') => { const d = document.createElement('div'); d.innerHTML = html; d.style.cssText = css; return d; }, wall = 'position:fixed;inset:0;z-index:99;overflow:auto;background:var(--bg);padding:calc(env(safe-area-inset-top) + 28px) 20px 40px';
  // 시간과 배터리가 보이는 맨 위 줄도 화면 색에 맞춘다
  const bar = document.querySelector('meta[name=theme-color]'); if (document.documentElement.hasAttribute('data-ny')) bar.content = '#1e1b38'; if (!installed) bar.content = '#f3f1ee';
  // iOS 27은 맨 위에 붙어 있는 것의 배경색으로 그 줄을 칠한다. 새해 테마의 제목 줄은 투명해서, 하늘의 맨 위 색과 같은 얇은 띠를 붙여 둔다
  const edge = el('', 'position:fixed;top:0;left:0;right:0;height:6px;z-index:3'); edge.ariaHidden = 'true'; document.body.append(edge);
  // 사파리와 홈 화면 앱은 저장하는 곳이 달라서, 사파리에서는 가계부를 열지 않고 넣는 방법만 보여 준다
  if (!installed) {
    document.getElementById('boot')?.remove();
    document.body.append(el(`<div class="w"><h2 style="font-size:1.6rem">머니레스트를 홈 화면에 넣어 주세요</h2><p class="m">넣고 나면 앱처럼 아이콘을 눌러 열 수 있어요.</p><div class="c" style="margin-top:20px"><ol style="padding-left:1.3em;margin:0;line-height:2">
      <li>사파리에서 이 화면을 열어요</li><li><b>공유</b> 단추를 눌러요</li><li><b>홈 화면에 추가</b>를 눌러요. <b>웹 앱으로 열기</b>가 보이면 켜 둬요</li><li>홈 화면에 생긴 <b>머니레스트</b>를 열어요</li></ol></div><p class="m">카카오톡 안에서 열었다면 오른쪽 아래 메뉴에서 사파리로 열어 주세요.</p></div>`, wall));
    return;
  }
  const say = t => { const n = el(t, 'position:fixed;left:16px;right:16px;bottom:100px;z-index:100;padding:14px 18px;border-radius:16px;background:var(--pb);color:var(--pt)'); n.role = 'status'; document.body.append(n); setTimeout(() => n.remove(), 5000); };
  let kv, inbox, photo;
  const pull = () => DB.tx('readonly', (t, set) => DB.all(t.kv, a => DB.all(t.inbox, b => DB.all(t.photo, c => set([a, Object.values(b), c])))));
  let sw = null, line = Promise.resolve();
  try { [kv, inbox, photo] = await pull(); } catch { document.body.append(el('<div class="w"><h2>저장소를 열지 못했어요</h2><p>앱을 완전히 닫았다가 다시 열어 주세요.</p></div>', wall)); return; }
  navigator.storage?.persist?.().catch(() => {});
  // 새 판은 열 때마다 확인한다. 막 열어서 아직 아무것도 누르지 않았으면 바로 바꾸고, 쓰는 중이면 다음에 열 때 바뀐다. 내역과 알림 연결은 그대로 남는다
  const had = !!navigator.serviceWorker.controller; let used = false; addEventListener('pointerdown', () => used = true, { once: true });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; if (!used && performance.now() < 2e4) line.then(() => again()); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => say('자동 기록을 준비하지 못했어요. 인터넷을 확인하고 다시 열어 주세요.'));
  navigator.serviceWorker.ready.then(r => { sw = r; check(); });

  // ---- 저장. 화면은 바로 답을 받고, 실제 저장은 순서대로 뒤에서 한다
  let v = kv.v || 0, stale = false, bells = null;
  const after = f => line = line.then(f).catch(() => say('저장하지 못했어요. 저장 공간을 확인해 주세요.'));
  const put = o => { Object.assign(kv, o); after(() => DB.set(o)); };
  // 그사이 뒤에서 적은 것이 있으면 옛 내용으로 덮지 않고 다시 읽는다
  const again = () => { if (!stale) { stale = true; if (!shut) sessionStorage.setItem('opened', Date.now()); location.reload(); } };
  const save = s => { kv.book = s; after(() => stale || DB.tx('readwrite', (t, set) => t.kv.get('v').onsuccess = e => { if ((e.target.result || 0) !== v) return set(false); t.kv.put(s, 'book'); t.kv.put(v + 1, 'v'); set(true); }).then(ok => { if (ok) v++; else again(); })); return true; };
  const bin = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

  window.Phone = {
    ios: true, web: true, on: () => !!kv.agreed, agreed: () => !!kv.agreed, agree: b => { put({ agreed: b }); if (!b) { inbox = []; after(() => DB.tx('readwrite', t => t.inbox.clear())); } },
    locked: () => !!kv.lock, setLock: b => { lock(b); return true; }, load: () => kv.book || '', save,
    take: () => kv.agreed && !stale ? JSON.stringify(inbox.slice(0, 500)) : '[]', done: id => { inbox = inbox.filter(x => x.id > id); after(() => stale || DB.tx('readwrite', t => t.inbox.delete(IDBKeyRange.upperBound(id)))); },
    widget() {}, left: (a, b) => { if (!kv.face || kv.face[0] !== a || kv.face[1] !== b) put({ face: [a, b] }); },
    pop: (a, b, c) => bells?.push([a, [b, c].filter(Boolean).join('\n')]), ask: (a, n) => bells?.push([`확인할 내역 ${n}건`, a]),
    health: () => JSON.stringify({ access: true, bound: true, bell: bell(), pop: true, over: true, seen: !document.hidden, heard: kv.link && kv.heard || 0 }), booted() {},
    // 한도 경고는 화면이 직접 보여 준다. 정기결제와 리포트는 저절로 깨어날 수 없는 아이폰에서 앱을 연 날에도 놓치지 않게 여기서 알린다
    tell: (id, t, b) => { if (id === 11 || document.hidden || shut) return false; say(`${t}. ${b}`); return true; }, rest() {}, apps: () => '[]',
    tint: top => { bar.content = edge.style.background = top; }, askBell: () => connect(), wipe: () => { inbox = []; photo = {}; after(() => DB.tx('readwrite', t => { t.inbox.clear(); t.photo.clear(); for (const k of ['seen', 'mark', 'face']) t.kv.delete(k); t.kv.put(Date.now(), 'since'); })); },
    tidy: s => { const l = new Set(JSON.parse(s).map(String)); for (const k in photo) if (!l.has(k)) Phone.photo(+k, ''); },
    photo: (id, d) => { if (d) photo[id] = d; else delete photo[id]; after(() => DB.tx('readwrite', t => { d ? t.photo.put(d, id) : t.photo.delete(id); })); return true; }, photoOf: id => photo[id] || '',
    openInfo: () => connect(), openShortcuts: () => connect(), copy, paste: () => '', share: t => navigator.share ? navigator.share({ text: t }).catch(() => {}) : copy(t),
    saveFile: (name, mime, d) => { const f = new File([bin(d)], name, { type: mime }); if (navigator.canShare?.({ files: [f] })) navigator.share({ files: [f] }).catch(() => {}); else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); } },
    setPop() {}, fresh: () => '{"can":false,"name":"1.6"}',
  };
  // 누른 알림에 맞는 화면을 연다
  function goTo(p) { if (location.hash) history.replaceState(history.state, '', location.pathname + location.search); if (['budget', 'stat', 'report'].includes(p)) setTimeout(() => window.onGo?.(p)); }
  function copy(t) { navigator.clipboard.writeText(t).then(() => say('복사했어요'), () => say('복사하지 못했어요. 다시 눌러 주세요.')); }

  // 화면이 떠 있을 때 온 결제는 이 화면이 적고, 띄울 알림만 뒤쪽에 돌려준다
  navigator.serviceWorker.addEventListener('message', async e => {
    if (e.data?.zzuk === 'go') return goTo(e.data.page);
    if (e.data?.zzuk !== 'inbox' || !window.onPhone) return;
    try { await line; const n = await pull(); if ((n[0].v || 0) !== v) return again(); kv.heard = n[0].heard; inbox = n[1]; joined(n[0].rang); bells = []; onPhone(); const b = bells; bells = null; await line; if (!stale) e.ports[0].postMessage({ bells: b, face: kv.face, lock: !!kv.lock }); } catch { bells = null; }
  });
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) return;
    try { await line; const n = await pull(); if ((n[0].v || 0) !== v) return again(); kv.heard = n[0].heard; kv.rv = n[0].rv; joined(n[0].rang); inbox = n[1]; if (inbox.length) window.onPhone?.(); check(); sw?.update().catch(() => {}); } catch {}
  });

  // ---- 화면 잠금. Face ID나 암호로 아이폰 주인인지 확인하는 패스키를 쓴다. 화면을 가리는 용도이고 내역을 암호로 바꾸지는 않는다
  let shut = false; const me = { rp: { name: '머니레스트', id: location.hostname }, user: { id: new Uint8Array([1]), name: '화면 잠금', displayName: '머니레스트 화면 잠금' } }, salt = () => crypto.getRandomValues(new Uint8Array(32));
  async function lock(b) {
    const box = () => document.getElementById('lkc');
    if (!b) { if (!await prove()) { box().checked = true; return; } put({ lock: undefined }); return; }
    try {
      const c = await navigator.credentials.create({ publicKey: { ...me, challenge: salt(), pubKeyCredParams: [{ type: 'public-key', alg: -7 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' } } });
      put({ lock: c.rawId }); say('화면을 잠갔어요. 암호 앱에서 머니레스트 패스키를 지우면 열 수 없으니 백업해 두세요.');
    } catch { box().checked = false; say('잠금을 켜지 못했어요. 아이폰 암호와 Face ID를 확인해 주세요.'); }
  }
  const prove = () => navigator.credentials.get({ publicKey: { challenge: salt(), rpId: location.hostname, userVerification: 'required', allowCredentials: [{ type: 'public-key', id: kv.lock }] } }).then(() => true, () => false);
  function shield() {
    if (!kv.lock || shut) return; shut = true;
    const d = el('<div class="mid" style="margin-top:32vh"><h2>머니레스트가 잠겨 있어요</h2><button class="p" id="lko">잠금 풀기</button></div>', wall + ';z-index:101'); d.id = 'cv';
    d.querySelector('#lko').onclick = async () => { if (await prove()) { shut = false; d.remove(); } }; document.body.append(d);
  }
  if (Date.now() - (sessionStorage.getItem('opened') || 0) > 1e4) shield();
  sessionStorage.removeItem('opened'); document.addEventListener('visibilitychange', () => { if (document.hidden) shield(); }); addEventListener('pagehide', shield);

  // ---- 단축어 연결
  const b64u = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  const bell = () => 'Notification' in window && Notification.permission === 'granted' && !!kv.link;
  async function subscribe() {
    if (!('PushManager' in window)) throw Error('iOS를 새 판으로 올려 주세요');
    if (await Notification.requestPermission() !== 'granted') throw Error('설정 앱의 알림에서 머니레스트를 켜 주세요');
    const r = await navigator.serviceWorker.ready, old = await r.pushManager.getSubscription(); if (old) await old.unsubscribe();
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']), own = (await crypto.subtle.exportKey('jwk', k.privateKey)).d, pub = await crypto.subtle.exportKey('raw', k.publicKey);
    const s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pub });
    put({ link: btoa(JSON.stringify({ to: s.endpoint, key: b64u(s.getKey('p256dh')), auth: b64u(s.getKey('auth')), own, sub: location.origin + location.pathname })), rang: undefined }); await line;
  }
  // 애플이 연결을 끊었는지 열 때마다 본다. 끊기면 연결 코드가 바뀌므로 단축어에도 다시 알려 줘야 한다
  async function check() { if (!kv.link || !sw || !('PushManager' in window)) return; const s = await sw.pushManager.getSubscription().catch(() => null); if (!s || Notification.permission !== 'granted' || JSON.parse(atob(kv.link)).to !== s.endpoint) { put({ link: undefined }); connect(); say('자동 기록 연결이 끊겼어요. 다시 연결하면 그동안의 결제도 채워요.'); window.onPhone?.(); } else if (old() && !document.getElementById('cn')) { connect(); say('단축어도 새 판이 나왔어요. 단축어에 연결하기를 한 번 눌러 주세요.'); } }
  // 단축어가 쓰는 코드는 파일로 따로 두어, 바뀌어도 단축어를 다시 받지 않고 단추 한 번으로 새로 받는다
  const old = () => kv.rv && kv.rv < +'2';
  // 단축어가 보낸 것이 처음 오면 연결된 것이다. 열려 있는 안내를 다음 단계로 넘긴다
  const joined = at => { const was = kv.rang; kv.rang = at; if (at && !kv.got) put({ got: 1 }); if (!was && at && document.getElementById('cn')) connect(); };
  // 지금 할 일 하나만 펼친다. 끝난 일은 저절로 접히고, 제목을 누르면 다시 볼 수 있다
  function connect(open) {
    document.getElementById('cn')?.remove();
    const pin = String(1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000), on = bell(), link = 'https://range1004.github.io/smart-ledger-app/AutoLedger.shortcut', apple = link.startsWith('https://www.icloud.com/'), page = new URL('../shortcut.html', location.href).href;
    const steps = [
      ['알림 허용', on, '<p>결제를 적고 남은 돈을 알려 드려요.</p><button class="p w" data-c="bell">알림 켜기</button><p class="m" id="cne" role="alert"></p>'],
      ['단축어 받기', kv.got, link ? `<p>은행, 카드, 배달 앱은 미리 골라 두었어요.</p><button class="p w" data-c="get">단축어 받기</button><button class="w" style="margin-top:10px" data-c="next">받았어요</button>${apple ? '' : '<button class="t" data-c="addr">안 열리면 주소 복사</button><p class="m">사파리가 열리면 화면에 적힌 대로 해요. 주소를 복사했다면 사파리 주소 칸에 붙여 넣어요.</p>'}` : '<p>나눠 줄 단축어를 준비하고 있어요.</p>'],
      ['단축어에 연결하기', kv.rang > 0 && !old(), `<p>단축어가 물으면 이 숫자를 적고, 그다음 뜨는 창은 모두 <b>허용</b>을 눌러요. 남은 돈 알림이 오면 끝이에요.</p><p id="pin" style="font-size:2.4rem;font-weight:700;letter-spacing:.2em;margin:0 0 12px">${pin}</p><button class="p w" data-c="link">단축어에 연결하기</button><button class="t" data-c="back">단축어를 못 찾는다고 나와요</button><p class="m">내가 누르지 않았는데 단축어가 숫자를 물으면 취소하세요.</p>`],
      ['자동화 켜기', kv.auto || kv.heard, '<ol style="margin:0 0 14px;padding-left:20px"><li>단축어 앱에서 왼쪽 위 <b>‹</b>를 눌러 <b>보관함</b>으로 가요</li><li><b>자동화</b>를 눌러요</li><li><b>AutoLedger</b>라고 적힌 스위치 5개를 모두 켜요</li></ol><button class="p w" data-c="app">단축어 앱 열기</button><button class="w" style="margin-top:10px" data-c="done">다 켰어요</button><p class="m">하나쯤 꺼 두어도 되지만 "23개의 앱 중 하나에서 알림을 받을 때"와 "원"이 든 메시지는 꼭 켜요.</p>']];
    const now = open ?? steps.findIndex(x => !x[1]);
    const d = el(`<div class="w"><div style="display:flex;align-items:center;justify-content:space-between"><h2 style="font-size:1.5rem;margin:0">단축어 연결</h2><button data-c="x">닫기</button></div><p class="m">${now < 0 ? '다 됐어요. 이제 결제하면 저절로 적혀요.' : '처음 한 번만 하면 돼요. iOS 27부터 쓸 수 있어요.'}</p>`
      + steps.map(([t, ok, h], i) => `<div class="c">${i === now ? `<h2>${i + 1}. ${t}</h2>${h}` : `<button class="t w" style="text-align:left;margin:0" data-c="open" data-i="${i}" ${on ? '' : 'disabled'}>${i + 1}. ${t}${ok ? ' ✓' : ''}</button>`}</div>`).join('') + '</div>', wall);
    d.id = 'cn'; d.onclick = async e => {
      const b = e.target.closest('[data-c]'), c = b?.dataset.c; if (c === 'x') { d.remove(); window.onPhone?.(); }
      if (c === 'open') connect(+b.dataset.i); if (c === 'next') { put({ got: 1 }); connect(); } if (c === 'back') { put({ got: undefined }); connect(1); } if (c === 'done') { put({ auto: 1 }); connect(); } if (c === 'app') location.href = 'shortcuts://';
      if (c === 'get') apple ? window.open(link) : location.href = 'x-safari-' + page; if (c === 'addr') copy(page); // 홈 화면 앱 안에서는 파일을 받지 못하고 흰 화면만 나와서 사파리로 보낸다
      if (c === 'link') location.href = 'shortcuts://run-shortcut?name=' + 'AutoLedger' + '&input=text&text=' + encodeURIComponent('zzuk:' + pin + ':' + kv.link);
      if (c === 'bell') { e.target.disabled = true; try { await subscribe(); connect(); } catch (x) { e.target.disabled = false; document.getElementById('cne').textContent = '켜지 못했어요. ' + (x.message || ''); } }
    };
    document.body.append(d);
  }

  for (const s of document.querySelectorAll('script[data-app]')) { const n = document.createElement('script'); n.textContent = s.textContent; document.body.append(n); }
  const go = location.hash.slice(1), ready = () => document.getElementById('boot') ? setTimeout(ready, 100) : goTo(go); if (go) ready(); // 첫 화면이 다 나온 다음에 연다
})();
