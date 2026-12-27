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
    // 단추 자리와 이름은 iOS 27.2 가상 아이폰의 사파리에서 확인했다. 사파리의 Version은 iOS 번호와 같다(운영체제 번호는 18로 고정되어 있다)
    const ua = navigator.userAgent, ver = +(/Version\/(\d+)/.exec(ua) || [])[1], talk = /KAKAOTALK/i.test(ua), other = talk || /CriOS|FxiOS|EdgiOS|NAVER|Instagram|FBAN|FBAV|Line\//i.test(ua), here = location.origin + location.pathname;
    const pic = p => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`, step = (p, t, m = '') => `<li style="display:flex;gap:14px;align-items:center;padding:10px 0"><span style="flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:14px;background:var(--soft)">${pic(p)}</span><span>${t}${m ? `<br><small class="m">${m}</small>` : ''}</span></li>`;
    const d = el(`<div class="w"><h2 style="font-size:1.5rem">머니레스트를<br>홈 화면에 넣어 주세요</h2><p class="m">한 번만 넣으면 앱처럼 아이콘을 눌러 열 수 있어요.</p>${ver && ver < 27 ? '<div class="c" style="margin-top:16px"><h2>먼저 아이폰을 업데이트해 주세요</h2><p>결제를 저절로 적으려면 iOS 27이 필요해요. 설정 > 일반 > 소프트웨어 업데이트에서 업데이트한 다음 이 화면을 다시 열어 주세요.</p></div>' : ''}
      ${other ? `<div class="c" style="margin-top:16px"><h2>사파리로 열어 주세요</h2><p>${talk ? '카카오톡 안에서는 홈 화면에 넣을 수 없어요.' : '지금 화면에서는 설치가 끝까지 안 될 수 있어요.'}</p>${talk ? '<button class="p w" id="ext">사파리로 열기</button>' : ''}<button class="w" id="adr" style="margin-top:10px">주소 복사</button><p class="m" id="adm" role="status">안 열리면 주소를 복사해 사파리 주소 칸에 붙여 넣어요.</p></div>` : ''}
      <div class="c" style="margin-top:16px"><ol style="list-style:none;padding:0;margin:0">${step('<path d="M4 6h16M4 12h16M4 18h10"/>', '화면 아래 주소 칸 왼쪽의 <b>줄 세 개</b>를 눌러요', '안 보이면 화면을 살짝 내려 보세요')}${step('<path d="M12 15V3m-4 4 4-4 4 4M6 11H5v10h14V11h-1"/>', '<b>공유</b>를 눌러요')}${step('<path d="m6 9 6 6 6-6"/>', '오른쪽의 <b>더 보기</b>를 눌러요')}${step('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8m-4-4h8"/>', '<b>홈 화면에 추가</b>를 누르고, 오른쪽 위 <b>추가</b>를 눌러요', '웹 앱으로 열기가 보이면 켜 둬요')}<li style="display:flex;gap:14px;align-items:center;padding:10px 0"><img src="icon.png" alt="" width="44" height="44" style="flex:none;border-radius:11px"><span>홈 화면에 생긴 <b>머니레스트</b>를 열어요</span></li></ol></div></div>`, wall);
    d.onclick = e => { if (e.target.id === 'ext') location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(here); if (e.target.id === 'adr') navigator.clipboard.writeText(here).then(() => 1, () => 0).then(ok => { d.querySelector('#adm').textContent = ok ? '복사했어요. 사파리를 열고 주소 칸에 붙여 넣어 주세요.' : here; }); };
    document.body.append(d);
    return;
  }
  const say = t => { const n = el(t, 'position:fixed;left:16px;right:16px;bottom:100px;z-index:100;padding:14px 18px;border-radius:16px;background:var(--pb);color:var(--pt)'); n.role = 'status'; document.body.append(n); setTimeout(() => n.remove(), 5000); };
  let kv, inbox, photo;
  const pull = () => DB.tx('readonly', (t, set) => DB.all(t.kv, a => DB.all(t.inbox, b => DB.all(t.photo, c => set([a, Object.values(b), c])))));
  let sw = null, line = Promise.resolve();
  try { [kv, inbox, photo] = await pull(); } catch { document.body.append(el('<div class="w"><h2>가계부를 열지 못했어요</h2><p>앱을 완전히 닫았다가 다시 열어 주세요.</p></div>', wall)); return; }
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
    popCat: (a, b, c, d, what) => bells?.push([a, [b, c].filter(Boolean).join('\n'), what]), popAsk: (h, t, b, what) => { if (!bells) return false; if (bells.at(-1)?.[3]) bells.pop(); bells.push([t, `${b}\n눌러서 바로 답해 주세요`, what]); return true; },
    hush: () => { sw?.getNotifications().then(l => { for (const n of l) if (/^\{"q"/.test(n.data?.what || '')) n.close(); }).catch(() => {}); },
    // 메일 앱이 없으면 아무 일도 일어나지 않는다. 그때는 글을 복사할 수 있게 한다
    mail: (t, b) => { location.href = `mailto:${window.mailAt}?subject=${encodeURIComponent(t)}&body=${encodeURIComponent(b)}`; setTimeout(() => { if (!document.hidden && document.hasFocus()) noMail(b); }, 2500); return true; },
    pop: (a, b, c) => bells?.push([a, [b, c].filter(Boolean).join('\n')]), ask: (a, n) => bells?.push([`확인할 내역 ${n}건`, a, undefined, 'asks']), // 바로 답할 수 있는 질문이면 popAsk가 이것 대신 알린다
    health: () => JSON.stringify({ access: true, bound: true, bell: bell(), pop: true, over: true, seen: !document.hidden, heard: kv.link && paid() ? kv.heard : 0, linked: !!(kv.link && kv.rang) }), booted() {},
    // 한도 경고는 화면이 직접 보여 준다. 정기결제와 리포트는 저절로 깨어날 수 없는 아이폰에서 앱을 연 날에도 놓치지 않게 여기서 알린다
    tell: (id, t, b) => { if (id === 11 || document.hidden || shut) return false; say(id === 14 ? t : `${t}. ${b}`); return true; }, rest() {}, apps: () => '[]',
    tint: top => { bar.content = edge.style.background = top; }, askBell: () => connect(), wipe: () => { inbox = []; photo = {}; after(() => DB.tx('readwrite', t => { t.inbox.clear(); t.photo.clear(); for (const k of ['seen', 'mark', 'face']) t.kv.delete(k); t.kv.put(Date.now(), 'since'); })); },
    tidy: s => { const l = new Set(JSON.parse(s).map(String)); for (const k in photo) if (!l.has(k)) Phone.photo(+k, ''); },
    photo: (id, d) => { if (d) photo[id] = d; else delete photo[id]; after(() => DB.tx('readwrite', t => { d ? t.photo.put(d, id) : t.photo.delete(id); })); return true; }, photoOf: id => photo[id] || '',
    prove: () => kv.lock ? prove() : Promise.resolve(true), // 계좌번호를 보낼 때 묻는다. 화면 잠금을 켰을 때만 주인인지 확인할 수 있다
    openInfo: () => connect(), openShortcuts: () => connect(), copy, paste: () => '', share: t => navigator.share ? navigator.share({ text: t }).catch(() => {}) : copy(t),
    saveFile: (name, mime, d) => { const f = new File([bin(d)], name, { type: mime }); if (navigator.canShare?.({ files: [f] })) navigator.share({ files: [f] }).catch(() => {}); else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); } },
    setPop() {}, tryPop: (a, b, c) => bell() ? sw?.showNotification(a, { body: b + '\n' + c, icon: 'icon.png', lang: 'ko', data: {} }).catch(() => say('알림을 띄우지 못했어요. 설정 앱의 알림에서 머니레스트를 켜 주세요.')) : connect(0), fresh: () => '{"can":false,"name":"2.0"}',
  };
  // 누른 알림에 맞는 화면을 연다
  function goTo(p) { if (location.hash) history.replaceState(history.state, '', location.pathname + location.search); if (['budget', 'stat', 'report', 'asks'].includes(p)) setTimeout(() => window.onGo?.(p)); }
  // ---- 알림을 눌러 들어오면 그 내역의 답만 고르는 창을 띄운다. 웹 앱의 알림에는 단추를 달 수 없어서다. 고를 것은 알림에 적힌 것이 아니라 지금 가계부에서 다시 만들고, 답은 안드로이드의 뜨는 창과 같은 applyFix가 적는다
  async function tapped(t) {
    if (t === undefined) try { t = (await DB.read()).tap; } catch {} if (!t || stale) return;
    if (document.getElementById('boot') || shut || !window.onTap) return setTimeout(tapped, 150); if (!document.getElementById('ob').hidden) return;
    DB.set({ tap: undefined }).catch(() => {}); if (Date.now() - t.at > 18e4) return; let f; try { f = JSON.parse(t.what); } catch { return; } if (!f || typeof f !== 'object' || f.week !== undefined && typeof f.week !== 'string') return; window.onTap(f);
  }
  function noMail(text) { const d = el(`<div class="c w" style="margin:0"><h2>메일 앱이 열리지 않았나요?</h2><p>글을 복사해 ${window.mailAt}으로 보내 주세요.</p><button class="p w" data-m="1">글 복사</button><button class="t w" data-m="0">닫기</button></div>`, 'position:fixed;left:16px;right:16px;bottom:24px;z-index:98'); d.onclick = e => { const k = e.target.dataset.m; if (k === '1') copy(text); if (k) d.remove(); }; document.body.append(d); }
  function copy(t) { navigator.clipboard.writeText(t).then(() => say('복사했어요'), () => say('복사하지 못했어요. 다시 눌러 주세요.')); }

  // 화면이 떠 있을 때 온 결제는 이 화면이 적고, 띄울 알림만 뒤쪽에 돌려준다
  navigator.serviceWorker.addEventListener('message', async e => {
    if (e.data?.zzuk === 'go') { goTo(e.data.page); return tapped(); }
    if (e.data?.zzuk !== 'inbox' || !window.onPhone) return;
    try { await line; const n = await pull(); if ((n[0].v || 0) !== v) return again(); kv.heard = n[0].heard; inbox = n[1]; joined(n[0]); bells = []; onPhone(); const b = bells; bells = null; await line; if (!stale) e.ports[0].postMessage({ bells: b, face: kv.face, lock: !!kv.lock }); } catch { bells = null; }
  });
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) return;
    try { await line; const n = await pull(); if ((n[0].v || 0) !== v) return again(); kv.heard = n[0].heard; kv.rv = n[0].rv; joined(n[0]); inbox = n[1]; if (inbox.length) window.onPhone?.(); redraw(); tapped(n[0].tap); check(); sw?.update().catch(() => {}); } catch {}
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
    if (!('PushManager' in window)) throw Error('아이폰을 최신 버전으로 업데이트해 주세요');
    if (await Notification.requestPermission() !== 'granted') throw Error('설정 앱의 알림에서 머니레스트를 켜 주세요');
    const r = await navigator.serviceWorker.ready, old = await r.pushManager.getSubscription(); if (old) await old.unsubscribe();
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']), own = (await crypto.subtle.exportKey('jwk', k.privateKey)).d, pub = await crypto.subtle.exportKey('raw', k.publicKey);
    const s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pub });
    put({ link: btoa(JSON.stringify({ to: s.endpoint, key: b64u(s.getKey('p256dh')), auth: b64u(s.getKey('auth')), own, sub: location.origin + location.pathname })), rang: undefined, base: undefined }); await line;
  }
  // 애플이 연결을 끊었는지 열 때마다 본다. 끊기면 연결 코드가 바뀌므로 단축어에도 다시 알려 줘야 한다
  async function check() { if (!kv.link || !sw || !('PushManager' in window)) return; const s = await sw.pushManager.getSubscription().catch(() => null); if (!s || Notification.permission !== 'granted' || JSON.parse(atob(kv.link)).to !== s.endpoint) { put({ link: undefined }); connect(); say('자동 기록 연결이 끊겼어요. 다시 연결하면 그동안의 결제도 채워요.'); window.onPhone?.(); } else if (old() && !document.getElementById('cn')) { connect(); say('자동 기록이 더 좋아졌어요. 단축어에 연결하기를 한 번만 눌러 주세요.'); } }
  // 단축어가 쓰는 코드는 파일로 따로 두어, 바뀌어도 단축어를 다시 받지 않고 단추 한 번으로 새로 받는다
  const old = () => kv.rv && kv.rv < +'5';
  // 단축어가 보낸 것이 처음 오면 연결된 것이다. 열려 있는 안내를 다음 단계로 넘긴다
  const joined = k => { const was = kv.rang, n = kv.hits, at = kv.rang = k.rang; kv.hits = k.hits; if (at && !kv.got) put({ got: 1 }); if (!was && at) put({ base: (kv.hits || 1) - 1, ran: at }); if (at !== was || n !== kv.hits) redraw(); };
  // 연결 검사. 단축어가 결제 글 없이 보낸 신호를 세어(hits) 어디까지 되는지 본다. base는 검사를 시작할 때까지 온 수라서, 하나 더 오면 단축어 연결이, 둘 더 오면 자동화가 된 것이다
  // 신호는 내역에 남지 않는다. 자동화 스위치는 앱이 볼 수 없어, 고른 앱을 열게 하고 신호가 오는지로 안다. 첫 결제는 내역에 적혀야 된 것이다
  const clock = t => new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  function paid() { if (kv.paid) return true; if (!kv.heard) return false; try { if (JSON.parse(kv.book || '{}').tx?.some(t => t.log?.length)) put({ paid: 1 }); } catch {} return !!kv.paid; }
  const redraw = () => { const c = document.getElementById('cn'); if (c) connect(c.dataset.now === '4' ? 4 : undefined); };
  function look() {
    const n = kv.base == null ? 0 : (kv.hits || 0) - kv.base, b = (c, t, x = '', p = 'p ') => `<button class="${p}w" style="margin-top:10px" data-c="${c}" ${x}>${t}</button>`;
    const l = [
      ['알림 허용', bell(), ''],
      ['자동 기록', !!kv.agreed, '<p>꺼져 있어요. 이 화면을 닫고 전체의 자동 기록에서 켜 주세요.</p>'],
      ['단축어 연결', n > 0, kv.base == null ? '<p>누르고 남은 돈 알림이 뜨면 여기로 돌아오세요.</p>' + b('try', '검사하기') : Date.now() - kv.ran < 2e4 ? '<p>단축어에서 오기를 기다리고 있어요.</p>'
        : '<p>단축어에서 아무것도 오지 않았어요. 다시 연결해 주세요. 단축어 앱에 AutoLedger가 두 개면 모두 지우고 다시 받아 주세요.</p>' + b('open', '다시 연결하기', 'data-i="2"') + b('try', '한 번 더 검사하기', '', '')],
      ['자동화', n > 1, '<p>쿠팡이나 배달의민족을 열었다가 여기로 돌아오세요. 신호가 오면 저절로 ✓가 돼요.</p><p>열어도 남은 돈 알림이 안 뜨면 스위치 5개가 꺼져 있는 거예요.</p>' + b('open', '자동화 켜는 법 보기', 'data-i="3"')],
      ['첫 결제', paid(), `<p>준비가 끝났어요. 결제하면 저절로 적히고 ✓가 돼요.</p><p class="m">${kv.heard ? '알림은 읽었지만 결제로 적은 것은 아직 없어요. ' : ''}은행이나 카드 앱의 알림이 아이폰에 뜨지 않은 결제는 읽을 수 없어요. 설정 앱의 알림에서 그 앱을 켜 주세요.</p>`]];
    const at = l.findIndex(x => !x[1]);
    return l.map(([t, ok, h], i) => `<div style="margin:12px 0"><b>${ok ? '✓' : i === at ? '●' : '○'} ${t}</b>${i === at ? h : ''}</div>`).join('') + (at < 0 || at > 2 ? b('try', '다시 검사하기', '', '') : '');
  }
  // 지금 할 일 하나만 펼친다. 끝난 일은 저절로 접히고, 제목을 누르면 다시 볼 수 있다
  function connect(open) {
    document.getElementById('cn')?.remove();
    const pin = String(1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000), on = bell(), link = 'https://range1004.github.io/smart-ledger-app/AutoLedger.shortcut', apple = link.startsWith('https://www.icloud.com/'), page = new URL('../shortcut.html', location.href).href;
    const steps = [
      ['알림 허용', on, '<p>결제를 적고 남은 돈을 알려 드려요.</p><button class="p w" data-c="bell">알림 켜기</button><p class="m" id="cne" role="alert"></p>'],
      ['단축어 받기', kv.got, link ? `<p>은행, 카드, 배달 앱은 미리 골라 두었어요.</p><button class="p w" data-c="get">단축어 받기</button><button class="w" style="margin-top:10px" data-c="next">받았어요</button>${apple ? '' : '<button class="t" data-c="addr">안 열리면 주소 복사</button><p class="m">사파리가 열리면 화면에 적힌 대로 해요. 주소를 복사했다면 사파리 주소 칸에 붙여 넣어요.</p>'}` : '<p>나눠 줄 단축어를 준비하고 있어요.</p>'],
      ['단축어에 연결하기', kv.rang > 0 && !old(), `<p>단축어가 물으면 이 숫자를 적고, 그다음 뜨는 창은 모두 <b>허용</b>을 눌러요. 남은 돈 알림이 오면 끝이에요.</p><p id="pin" style="font-size:2.4rem;font-weight:700;letter-spacing:.2em;margin:0 0 12px">${pin}</p><button class="p w" data-c="link">단축어에 연결하기</button><button class="t" data-c="back">단축어를 못 찾는다고 나와요</button><p class="m">내가 누르지 않았는데 단축어가 숫자를 물으면 취소하세요.</p>`],
      ['자동화 켜기', kv.auto || kv.heard, '<ol style="margin:0 0 14px;padding-left:20px"><li>단축어 앱에서 왼쪽 위 <b>‹</b>를 눌러 <b>보관함</b>으로 가요</li><li><b>자동화</b>를 눌러요</li><li><b>AutoLedger</b>라고 적힌 스위치 5개를 모두 켜요. 단축어 안은 열지 않아도 돼요</li></ol><button class="p w" data-c="app">단축어 앱 열기</button><button class="w" style="margin-top:10px" data-c="done">다 켰어요</button><p class="m">하나쯤 꺼 두어도 되지만 "23개의 앱 중 하나에서 알림을 받을 때"와 "원"이 든 메시지는 꼭 켜요. 카카오페이를 쓰면 카카오톡 알림도 켜요. 결제 알림만 적고 대화는 저장하지 않아요.</p><p class="m">"제목을 구성하십시오"라며 안 켜지면, "제목 다음을 포함" 줄의 <b>⊖</b>를 눌러 지우고 다시 켜요. 앱 목록은 지우지 않아요.</p>'],
      ['잘 되는지 보기', paid(), look()]];
    const now = open ?? steps.findIndex(x => !x[1]);
    const d = el(`<div class="w"><div style="display:flex;align-items:center;justify-content:space-between"><h2 style="font-size:1.5rem;margin:0">단축어 연결</h2><button data-c="x">닫기</button></div><p class="m">${now < 0 ? `잘 되고 있어요. 마지막 결제 알림은 ${clock(kv.heard || Date.now())}에 읽었어요.` : now === 4 ? '어디까지 됐는지 앱이 직접 보고 있어요.' : '처음 한 번만 하면 돼요. iOS 27부터 쓸 수 있어요.'}</p>`
      + steps.map(([t, ok, h], i) => `<div class="c">${i === now ? `<h2>${i + 1}. ${t}</h2>${h}` : `<button class="t w" style="text-align:left;margin:0" data-c="open" data-i="${i}" ${on ? '' : 'disabled'}>${i + 1}. ${t}${ok ? ' ✓' : ''}</button>`}</div>`).join('') + '</div>', wall);
    d.id = 'cn'; d.dataset.now = now; d.onclick = async e => {
      const b = e.target.closest('[data-c]'), c = b?.dataset.c; if (c === 'x') { d.remove(); window.onPhone?.(); document.querySelector('#ob:not([hidden]) [data-s="3"]')?.click(); } // 처음 준비 중이면 같은 안내를 또 보이지 않고 다음 화면으로 간다
      if (c === 'open') connect(+b.dataset.i); if (c === 'next') { put({ got: 1 }); connect(); } if (c === 'back') { put({ got: undefined }); connect(1); } if (c === 'done') { put({ auto: 1, base: (kv.hits || 1) - 1 }); connect(); } if (c === 'app') location.href = 'shortcuts://';
      if (c === 'try') { put({ ran: Date.now(), base: kv.hits || 0 }); connect(4); setTimeout(redraw, 21e3); location.href = 'shortcuts://run-shortcut?name=AutoLedger'; }
      if (c === 'get') apple ? window.open(link) : location.href = 'x-safari-' + page; if (c === 'addr') copy(page); // 홈 화면 앱 안에서는 파일을 받지 못하고 흰 화면만 나와서 사파리로 보낸다
      if (c === 'link') location.href = 'shortcuts://run-shortcut?name=' + 'AutoLedger' + '&input=text&text=' + encodeURIComponent('zzuk:' + pin + ':' + kv.link);
      if (c === 'bell') { e.target.disabled = true; try { await subscribe(); connect(); } catch (x) { e.target.disabled = false; document.getElementById('cne').textContent = '켜지 못했어요. ' + (/[가-힣]/.test(x.message) ? x.message : x.name === 'NotAllowedError' ? '설정 앱의 알림에서 머니레스트를 켜고 다시 눌러 주세요' : '인터넷 연결을 확인하고 다시 눌러 주세요'); } }
    };
    document.body.append(d);
  }

  for (const s of document.querySelectorAll('script[data-app]')) { const n = document.createElement('script'); n.textContent = s.textContent; document.body.append(n); }
  if (kv.tap && Date.now() - kv.tap.at < 18e4) window.bootOut = 1; tapped(kv.tap); // 답하러 들어왔으면 로딩 화면을 짧게 보여 준다
  const go = location.hash.slice(1), ready = () => document.getElementById('boot') ? setTimeout(ready, 100) : goTo(go); if (go) ready(); // 첫 화면이 다 나온 다음에 연다
})();
addEventListener('load', () => { let n = 0; setInterval(async () => { try { document.title = [typeof Notification === 'undefined' ? '없음' : Notification.permission, !!document.getElementById('qk'), !!window.onTap, n].join(); if (Notification.permission !== 'granted' || n || document.getElementById('boot')) return; n = 1; if (!localStorage.prep) { localStorage.prep = 1; localStorage.setItem('ledger-start', 'done'); await DB.set({ agreed: true }); return location.reload(); } if (sessionStorage.fired) return; sessionStorage.fired = 1; const r = await navigator.serviceWorker.ready; await new Promise(f => setTimeout(f, 6000)); await r.showNotification('시험 알림', { body: '눌러 보세요', data: { what: '{"week":"지난주 52,000원 썼어요"}' } }); } catch (e) { document.body.append('시험 오류 ' + e.message); } }, 1500); });
