// Fake Realtime Database: the tree lives in Python (rules mirrored there). One poll a tick runs every listener in the order they
// were added, so a child listener's first batch comes before a value listener's first call, as in the real SDK.
const uid = () => globalThis.__fakeUid && globalThis.__fakeUid();
const B = async (...a) => { const r = await window.__fb(a[0], uid(), ...a.slice(1)); if (r && r.error) throw Object.assign(new Error(r.error), { code: r.error }); return r };
const at = (t, path) => path.split('/').reduce((o, k) => o && typeof o === 'object' ? o[k] : undefined, t) ?? null;
function snap(key, v, q = {}) {
  let keys = v && typeof v === 'object' ? Object.keys(v).sort() : [];
  if (q.last) keys = keys.slice(-q.last);
  if (q.first) keys = keys.slice(0, q.first);
  const val = v && typeof v === 'object' ? (keys.length ? Object.fromEntries(keys.map(k => [k, v[k]])) : null) : v;
  return { key, keys, val: () => structuredClone(val), exists: () => val != null, forEach(f) { for (const k of keys) if (f(snap(k, v[k]))) return true; return false } };
}
const subs = [];
let connected = false;
setTimeout(() => { connected = true }, 80);
(async function tick() {
  try {
    const tree = await B('rt_tree');
    for (const s of [...subs]) {
      if (s.q.path.startsWith('.info/')) {
        const v = s.q.path === '.info/connected' ? connected : 0;
        if (s.last !== v) { s.last = v; s.cb(snap(s.q.path.slice(6), v)) }
        continue;
      }
      const sn = snap(s.q.path.split('/').pop(), at(tree, s.q.path), s.q);
      if (s.kind === 'value') { const k = JSON.stringify(sn.val()); if (k !== s.last) { s.last = k; if (s.once) subs.splice(subs.indexOf(s), 1); s.cb(sn) } }
      else for (const k of sn.keys) if (!s.seen.has(k)) { s.seen.add(k); s.cb(snap(k, at(tree, s.q.path)[k])) }
    }
  } catch (e) { console.warn('fake rtdb', e) }
  setTimeout(tick, 100);
})();
const sub = (q, kind, cb, o) => { const s = { q, kind, cb, seen: new Set(), once: o && o.onlyOnce }; subs.push(s); return () => { const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1) } };
export const getDatabase = () => ({});
export const ref = (db, path) => ({ path: path.replace(/^\/+|\/+$/g, '') });
export const query = (r, ...c) => Object.assign({ path: r.path }, ...c);
export const limitToLast = n => ({ last: n });
export const limitToFirst = n => ({ first: n });
export const serverTimestamp = () => ({ '.sv': 'timestamp' });
export const onValue = (q, cb, a, b) => sub(q, 'value', cb, typeof a === 'object' ? a : b);
export const onChildAdded = (q, cb) => sub(q, 'child', cb);
export const get = async q => snap(q.path.split('/').pop(), at(await B('rt_tree'), q.path), q);
export const set = async (r, v) => { await B('rt_set', r.path, v ?? null) };
export const update = async (r, v) => { await B('rt_update', r.path, v) };
export const push = async (r, v) => ref(0, r.path + '/' + await B('rt_push', r.path, v));
export const onDisconnect = r => ({ remove: () => B('rt_ondisc', r.path) });
