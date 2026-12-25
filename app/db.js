// 화면(boot.js)과 뒤에서 도는 코드(sw.js)가 함께 쓰는 저장소. 모두 이 아이폰 안에만 있다.
const DB = (() => {
  let open;
  const db = () => open ||= new Promise((ok, no) => {
    const q = indexedDB.open('zzuk', 1);
    q.onupgradeneeded = () => { q.result.createObjectStore('kv'); q.result.createObjectStore('inbox', { keyPath: 'id', autoIncrement: true }); q.result.createObjectStore('photo'); };
    q.onsuccess = () => { q.result.onversionchange = () => q.result.close(); q.result.onclose = () => open = null; ok(q.result); };
    q.onerror = () => { open = null; no(q.error); };
  });
  /** 읽고 쓰기를 한 묶음으로 한다. body(t, set)에서 set에 넣은 값을 돌려준다. */
  const tx = async (mode, body) => {
    const d = await db();
    return new Promise((ok, no) => { let out; const t = d.transaction(['kv', 'inbox', 'photo'], mode); t.oncomplete = () => ok(out); t.onabort = t.onerror = () => no(t.error || Error('저장하지 못했어요')); try { body({ kv: t.objectStore('kv'), inbox: t.objectStore('inbox'), photo: t.objectStore('photo'), abort: () => t.abort() }, v => out = v); } catch (e) { t.abort(); no(e); } });
  };
  const all = (store, done) => { const o = {}; store.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return done(o); o[c.key] = c.value; c.continue(); }; };
  return {
    tx, all,
    set: o => tx('readwrite', t => { for (const k in o) o[k] === undefined ? t.kv.delete(k) : t.kv.put(o[k], k); }),
    read: () => tx('readonly', (t, set) => all(t.kv, set)),
  };
})();
