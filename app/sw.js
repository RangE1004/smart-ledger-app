// 화면이 닫혀 있어도 도는 코드. 단축어가 보낸 결제 알림을 받아 적고, 결과를 알림으로 보여 준다.
importScripts('db.js', 'rules.js', 'quiet.js');
const NAME = 'zzuk-66a75b113c2d', FILES = ["./", "boot.js", "db.js", "font-license.txt", "font.woff2", "icon.png", "manifest.json", "quiet.js", "rules.js", "xlsx-license.txt", "xlsx.js"];

addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k !== NAME).map(k => caches.delete(k)))).then(() => clients.claim())));
// 인터넷이 없어도 열리게 받아 둔 파일을 먼저 준다
addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method === 'GET' && u.origin === location.origin) e.respondWith(caches.open(NAME).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });

const codeOf = async () => { const r = await (await caches.open(NAME)).match('./') || await fetch('./'); return (await r.text()).split('<script type="text/plain" data-app>').slice(1).map(x => x.split('</scr' + 'ipt>')[0]); };

/** 화면 없이 가계부를 적는다. 화면과 똑같은 코드를 돌려 읽는 규칙이 하나만 있게 한다. */
function work(code, st, box) {
  const bells = [], left = [...box];
  const native = (k, a) => {
    switch (k) {
      case 'on': case 'agreed': return true; case 'locked': return st.lock; case 'load': return st.book || ''; case 'save': st.book = a[0]; return true;
      case 'take': return JSON.stringify(left.slice(0, 500)); case 'done': while (left.length && left[0].id <= a[0]) left.shift(); return '';
      case 'widget': st.face = [a[0], a[1]]; return ''; case 'health': return '{"access":true,"bound":true}';
      case 'pop': case 'popCat': bells.push([a[0], [a[1], a[2]].filter(Boolean).join('\n')]); return ''; case 'ask': bells.push([`확인할 내역 ${a[1]}건`, a[0]]); return ''; default: return '';
    }
  };
  const env = { native }; for (const k of ['window', 'self', 'document', 'navigator', 'getComputedStyle', 'matchMedia', 'addEventListener', 'requestAnimationFrame', 'localStorage', 'sessionStorage', 'performance', 'location', 'history', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'fetch', 'Phone', 'quietCode', 'quietEnd', 'RATES', 'onPhone', 'onOld', 'onFresh', 'onShare', 'onFile', 'onSwipe', 'onerror']) env[k] = undefined;
  env.globalThis = env; quietSetup(env);
  new Function('env', `with(env){${code.join('\n;')}\n;quietEnd()}`)(env);
  return { bells, left };
}

/** 받은 글을 저장한다. 새로 저장했으면 true. 끊겼다가 다시 보낸 같은 알림은 번호로 알아본다. */
const keep = m => DB.tx('readwrite', (t, set) => DB.all(t.kv, kv => {
  const seen = kv.seen || [], now = Date.now(), d = /^(\d{4})-?(\d\d)-?(\d\d)[T ]?(\d\d):?(\d\d):?(\d\d)/.exec(m.id || ''), was = d ? +new Date(+d[1], d[2] - 1, +d[3], +d[4], +d[5], +d[6]) : 0;
  const at = was && was <= now + 6e4 && now - was < 40 * 864e5 ? was : now, twin = kv.mark && kv.mark.raw === m.raw && kv.mark.app === m.app && Math.abs(at - kv.mark.at) < 1e4;
  if (kv.since && (was || now) < Math.floor(kv.since / 1e3) * 1e3) return set(false); // 모두 삭제하기 전의 글은 단축어가 다시 보내도 적지 않는다
  if (!kv.agreed || seen.includes(m.id) || twin || !RULES.keep(m.raw, RULES.chat(m.app))) return set(false);
  if (m.id) seen.push(m.id);
  t.kv.put(seen.slice(-500), 'seen'); t.kv.put({ raw: m.raw, app: m.app, at }, 'mark'); t.kv.put(now, 'heard');
  // 아이폰을 다시 켜면 앱이 지난 알림을 새 시각으로 또 띄우기도 한다. 잔액이나 누적 금액까지 똑같은 글이 하루 안에 이미 적혀 있으면 가계부가 한 번만 적게 표시해 둔다
  let old = false; if (/잔액|누적/.test(m.raw)) try { old = JSON.parse(kv.book || '{}').tx?.some(x => (x.log || []).some(l => l.raw === m.raw && Math.abs(at - l.at) < 864e5)); } catch {}
  t.inbox.add({ name: (old ? ':again|' : '') + m.app, raw: m.raw, at }); set(true);
}));

/** 가계부 화면이 떠 있으면 그 화면이 적게 한다. 같은 가계부를 두 곳에서 고치지 않기 위해서다. */
async function asked() {
  for (const c of await clients.matchAll({ type: 'window', includeUncontrolled: true })) if (c.visibilityState === 'visible') {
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
    t.kv.put(st.face, 'face'); for (const x of e.target.result) if (!rest.has(x.id)) t.inbox.delete(x.id);
    set({ bells: r.bells, face: st.face, lock: st.lock });
  }));
}

async function got(m) {
  const show = (t, b, tag) => registration.showNotification(t, { body: b || '', icon: 'icon.png', tag, lang: 'ko' });
  if (m?.rv) await DB.set({ rv: m.rv, rang: Date.now() }).catch(() => {});
  if (!m) return show('머니레스트', '받은 알림을 읽지 못했어요');
  try {
    const neu = m.raw ? await keep(m) : false, r = await asked() || await write();
    // 애플은 받은 뒤 아무 알림도 띄우지 않는 앱의 연결을 끊는다. 그래서 적을 것이 없어도 남은 돈을 보여 준다
    if (r.lock) await show(neu && r.bells.length ? r.bells[0][0] : '머니레스트', '앱을 열어 확인하세요');
    else if (neu && r.bells.length) for (const b of r.bells) await show(b[0], b[1]);
    else { const [sum, note] = r.face || ['', '']; await show('돈 쓰기 전에', !sum ? '가계부를 열면 남은 돈이 채워져요' : (sum.endsWith(' 넘음') ? `오늘 ${sum.slice(0, -3)} 넘게 썼어요` : sum.startsWith('오늘') ? `${sum} 남았어요` : `${sum} 썼어요`) + '\n' + note, 'left'); }
  } catch (e) { await show('결제를 받았지만 아직 적지 못했어요', '가계부를 열면 다시 적어요'); }
}
let line = Promise.resolve();
addEventListener('push', e => { let m = null; try { m = e.data.json(); } catch {} e.waitUntil(line = line.then(() => got(m), () => got(m))); });
addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l[0] ? l[0].focus() : clients.openWindow('./'))); });
