// 화면이 닫혀 있어도 도는 코드. 단축어가 보낸 결제 알림을 받아 적고, 결과를 알림으로 보여 준다.
importScripts('db.js', 'rules.js', 'quiet.js');
const NAME = 'zzuk-faa0e47f12f6', FILES = ["./", "boot.js", "db.js", "font-license.txt", "font.woff2", "icon.png", "manifest.json", "quiet.js", "rules.js", "xlsx-license.txt", "xlsx.js"];

addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k !== NAME).map(k => caches.delete(k)))).then(() => clients.claim())));
// 인터넷이 없어도 열리게 받아 둔 파일을 먼저 준다
addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method === 'GET' && u.origin === location.origin) e.respondWith(caches.open(NAME).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });

const codeOf = async () => { const r = await (await caches.open(NAME)).match('./') || await fetch('./'); return (await r.text()).split('<script type="text/plain" data-app>').slice(1).map(x => x.split('</scr' + 'ipt>')[0]); };

/** 화면 없이 가계부를 적는다. 화면과 똑같은 코드를 돌려 읽는 규칙이 하나만 있게 한다. */
function work(code, st, box) {
  const bells = [], tells = [], left = [...box]; let calm = false;
  const native = (k, a) => {
    switch (k) {
      case 'on': case 'agreed': return true; case 'locked': return st.lock; case 'load': return st.book || ''; case 'save': st.book = a[0]; return true;
      case 'take': return JSON.stringify(left.slice(0, 500)); case 'done': while (left.length && left[0].id <= a[0]) left.shift(); return '';
      case 'tell': tells.push(a[0] === 14 ? [a[1], '눌러서 자세히 보거나 그만 받을 수 있어요', 'week', JSON.stringify({ week: a[1] })] : a.slice(1)); return true; case 'left': st.face = [a[0], a[1]]; return ''; case 'health': return '{"access":true,"bound":true}';
      case 'pop': bells.push([a[0], [a[1], a[2]].filter(Boolean).join('\n')]); return ''; case 'popCat': bells.push([a[0], [a[1], a[2]].filter(Boolean).join('\n'), a[4]]); return '';
      case 'popAsk': if (bells.at(-1)?.[3]) bells.pop(); bells.push([a[1], `${a[2]}\n눌러서 바로 답해 주세요`, a[3]]); return true; case 'hush': calm = true; return ''; case 'ask': bells.push([`확인할 내역 ${a[1]}건`, a[0], undefined, 'asks']); return ''; default: return '';
    }
  };
  const env = { native }; for (const k of ['window', 'self', 'document', 'navigator', 'getComputedStyle', 'matchMedia', 'addEventListener', 'requestAnimationFrame', 'localStorage', 'sessionStorage', 'performance', 'location', 'history', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'fetch', 'Phone', 'quietCode', 'quietEnd', 'RATES', 'onPhone', 'onOld', 'onFresh', 'onShare', 'onFile', 'onSwipe', 'onerror']) env[k] = undefined;
  env.globalThis = env; quietSetup(env);
  new Function('env', `with(env){${code.join('\n;')}\n;quietEnd()}`)(env);
  return { bells, tells, left, calm };
}

/** 받은 글을 저장한다. 새로 저장했으면 true. 끊겼다가 다시 보낸 같은 알림은 번호로 알아본다. */
const keep = m => DB.tx('readwrite', (t, set) => DB.all(t.kv, kv => {
  const seen = kv.seen || [], now = Date.now(), d = /^(\d{4})-?(\d\d)-?(\d\d)[T ]?(\d\d):?(\d\d):?(\d\d)/.exec(m.id || ''), was = d ? +new Date(+d[1], d[2] - 1, +d[3], +d[4], +d[5], +d[6]) : 0;
  const at = was && was <= now + 6e4 && now - was < 40 * 864e5 ? was : now; // 같은 글이 또 왔는지는 가계부의 규칙 하나로만 가린다
  if (kv.since && (was || now) < Math.floor(kv.since / 1e3) * 1e3) return set(false); // 모두 삭제하기 전의 글은 단축어가 다시 보내도 적지 않는다
  const r = kv.agreed && !seen.includes(m.id) && RULES.take(m.app, m.raw); if (!r) return set(false);
  if (m.id) seen.push(m.id);
  t.kv.put(seen.slice(-5000), 'seen'); t.kv.put(now, 'heard');
  // 아이폰을 다시 켜면 앱이 지난 알림을 새 시각으로 또 띄우기도 한다. 잔액이나 누적 금액까지 똑같은 글이 하루 안에 이미 적혀 있으면 가계부가 한 번만 적게 표시해 둔다
  let old = false; const text = told(r.raw); if (/잔액|누적/.test(m.raw)) try { old = JSON.parse(kv.book || '{}').tx?.some(x => (x.log || []).some(l => told(l.raw) === text && Math.abs(at - l.at) < 864e5)); } catch {}
  t.inbox.add({ name: (old ? ':again|' : '') + r.mark + m.app, raw: r.raw, at }); set(true);
}));

// 같은 주소의 다른 화면(pay/)은 빼고 가계부 창만 고른다
const pages = async () => (await clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => c.url.startsWith(registration.scope));

/** 가계부 화면이 떠 있으면 그 화면이 적게 한다. 같은 가계부를 두 곳에서 고치지 않기 위해서다. */
async function asked() {
  for (const c of await pages()) if (c.visibilityState === 'visible') {
    const r = await new Promise(ok => { const ch = new MessageChannel(); ch.port1.onmessage = e => ok(e.data); setTimeout(ok, 2500, null); c.postMessage({ zzuk: 'inbox' }, [ch.port2]); });
    if (r) return r;
  }
  return null;
}

async function write() {
  const code = await codeOf();
  return DB.tx('readwrite', (t, set) => DB.all(t.kv, kv => t.inbox.getAll().onsuccess = e => {
    const st = { book: kv.book, face: kv.face, lock: !!kv.lock }, r = work(code, st, e.target.result), rest = new Set(r.left.map(x => x.id));
    if (st.book !== kv.book) { t.kv.put(st.book, 'book'); t.kv.put((kv.v || 0) + 1, 'v'); }
    const club = b => { try { return (JSON.parse(b || '{}').clubtx || []).at(-1)?.id || 0; } catch { return 0; } }; r.club = club(st.book) > club(kv.book);
    t.kv.put(st.face, 'face'); for (const x of e.target.result) if (!rest.has(x.id)) t.inbox.delete(x.id);
    set({ bells: r.bells, tells: r.tells, face: st.face, lock: st.lock, calm: r.calm, club: r.club });
  }));
}

// 다 답한 질문의 알림은 치운다
const clear = async () => { for (const n of await registration.getNotifications().catch(() => [])) if (/^\{"q"/.test(n.data?.what || '')) n.close(); };

// 알림에는 번호만 담는다. 금액과 고를 것은 누른 뒤 가계부에서 다시 만든다
const slim = w => { try { const o = JSON.parse(w); return JSON.stringify(o.week ? { week: o.week } : o.q != null ? { q: o.q } : { id: o.id }); } catch {} };

async function got(m) {
  // 같은 이름(tag)으로 다시 띄우면 소리 없이 글만 바뀔 수 있어, 앞의 것을 치우고 새 알림으로 띄운다. 그래야 앱을 열 때마다 보인다
  const show = async (t, b, kind, page, what) => { if (kind) for (const n of await registration.getNotifications().catch(() => [])) if (n.data?.kind === kind) n.close(); return registration.showNotification(t, { body: b || '', icon: 'icon.png', lang: 'ko', data: { kind, page, what: slim(what) } }); };
  if (m?.rv) await DB.tx('readwrite', (t, set) => t.kv.get('hits').onsuccess = e => { t.kv.put(m.rv, 'rv'); t.kv.put(Date.now(), 'rang'); if (!m.raw) t.kv.put((e.target.result || 0) + 1, 'hits'); set(true); }).catch(() => {}); // hits: 결제 글이 없는 신호의 수. 연결 검사에 쓴다
  if (!m) return show('머니레스트', '받은 알림을 읽지 못했어요');
  let neu = false;
  if (m.raw) for (let i = 0; ; i++) try { neu = await keep(m); break; } catch (e) {
    if (i < 3) await new Promise(ok => setTimeout(ok, 400)); else return show('결제를 받았지만 저장하지 못했어요', "가계부의 자동 기록에서 '단축어에 연결하기'를 누르면 빠진 결제를 다시 채워요");
  }
  try {
    const r = await asked() || await write(), tells = r.tells || [];
    if (r.calm) await clear();
    // 애플은 받은 뒤 아무 알림도 띄우지 않는 앱의 연결을 끊는다. 그래서 적을 것이 없어도 남은 돈을 보여 준다
    // 잠갔으면 정해진 제목만 쓴다. 결제나 질문의 제목에는 이름과 금액이 들어 있다
    if (r.lock) await show(!neu || !r.bells.length ? '머니레스트' : r.bells[0][3] || /^\{"q"/.test(r.bells[0][2] || '') ? '확인할 내역이 있어요' : '새 내역을 적었어요', '앱을 열어 확인하세요', undefined, neu && r.bells[0]?.[3] || undefined, neu ? r.bells[0]?.[2] : undefined);
    else if (neu && r.bells.length || tells.length) { if (neu) for (const b of r.bells) await show(b[0], b[1], undefined, b[3] || undefined, b[2]); for (const [t, b, page, what] of tells) await show(t, b, 'tell-' + page, what ? undefined : page, what); }
    else if (neu && r.club) await show('모임 돈은 따로 적었어요', '내 지출과 수입에는 넣지 않았어요', 'left');
    else await show(...(/어요$/.test(r.face?.[0]) ? r.face : ['돈 쓰기 전에', '가계부를 열면 남은 돈이 채워져요']), 'left');
  } catch (e) { await show('결제를 받았지만 아직 적지 못했어요', '가계부를 열면 다시 적어요'); }
}
let line = Promise.resolve();
addEventListener('push', e => { let m = null; try { m = e.data.json(); } catch {} e.waitUntil(line = line.then(() => got(m), () => got(m))); });
// 웹 앱의 알림에는 답 단추를 달 수 없다. 대신 누르면 그 내역의 답만 고르는 창이 바로 열리게, 무엇을 눌렀는지 적어 두고 연다
async function hit({ page, what }) {
  if (what) await DB.set({ tap: { what, at: Date.now() } }).catch(() => {});
  const l = await pages(); if (!l[0]) return clients.openWindow(page ? './#' + page : './');
  if (page || what) l[0].postMessage({ zzuk: 'go', page }); return l[0].focus();
}
addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(hit(e.notification.data || {})); });
