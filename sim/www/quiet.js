function quietSetup(env) { with (env) {
// 화면 없이 가계부를 적을 때 쓰는 빈 화면. 화면 코드가 만지는 것은 모두 받아 주되 아무 일도 하지 않는다. Quiet.swift가 돌린다.
var window = globalThis, self = globalThis;
(() => {
  const none = new Proxy(function () {}, {
    get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : k === 'then' ? undefined : none,
    set: () => true, has: () => true, apply: () => none, construct: () => none, deleteProperty: () => true,
  });
  const queue = []; let n = 0;
  Object.assign(globalThis, {
    document: none, navigator: none, getComputedStyle: () => none, matchMedia: () => none, addEventListener() {}, requestAnimationFrame: f => setTimeout(f),
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, performance: { now: () => Date.now() }, location: { hash: '', pathname: '', search: '', protocol: 'file:' }, history: { replaceState() {}, pushState() {}, back() {}, state: null },
    setTimeout: (f, ms) => { queue.push({ f, ms: ms || 0, id: ++n }); return n; }, clearTimeout: id => { const i = queue.findIndex(x => x.id === id); if (i >= 0) queue.splice(i, 1); }, setInterval: () => 0, clearInterval() {},
    fetch: () => Promise.reject(Error('화면 없이는 받지 않는다')),
  });
  if (typeof console === 'undefined') globalThis.console = { log() {}, warn() {}, error() {} };
  const o = { ios: true };
  for (const k of ['on', 'agreed', 'locked', 'load', 'save', 'take', 'done', 'widget', 'ask', 'pop', 'popCat', 'health', 'booted', 'rest', 'fresh']) o[k] = (...a) => native(k, a);
  globalThis.Phone = o;
  // 화면 글에서 코드만 꺼낸다. 앱이 하나씩 돌린 다음 quietEnd로 미뤄 둔 저장까지 마친다
  globalThis.quietCode = page => [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  globalThis.quietEnd = () => { for (let i = 0; queue.length && i < 200; i++) { queue.sort((a, b) => a.ms - b.ms); const q = queue.shift(); if (q.ms <= 300) q.f(); } };
})();

globalThis.nyOn = () => null; Phone.left = (...a) => native("left", a); Phone.tell = (...a) => native("tell", a); Phone.popAsk = (...a) => native("popAsk", a) === true; Phone.hush = () => native("hush", []);
} }
