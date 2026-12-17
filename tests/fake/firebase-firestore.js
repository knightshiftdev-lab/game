// Fake Firestore: docs in Python (rules mirrored there), listeners poll.
const uid = () => globalThis.__fakeUid && globalThis.__fakeUid();
const B = async (...a) => { const r = await window.__fb(a[0], uid(), ...a.slice(1)); if (r && r.error) throw Object.assign(new Error(r.error), { code: r.error }); return r };
const dsnap = (id, d) => ({ id, exists: () => d != null, data: () => d == null ? undefined : structuredClone(d) });
const qsnap = l => ({ docs: l.map(([id, d]) => dsnap(id, d)), size: l.length, empty: !l.length });
export const initializeFirestore = () => ({});
export const doc = (fs, ...p) => { const path = p.join('/'); return { path, id: path.split('/').pop() } };
export const collection = (fs, path) => ({ path });
export const limit = n => ({ limit: n });
export const where = (f, op, v) => ({ where: [f, op, v] });
export const orderBy = (f, dir) => ({ orderBy: [f, dir || 'asc'] });
export const query = (c, ...cs) => { const q = { ...c, wheres: [...(c.wheres || [])] }; for (const x of cs) x.where ? q.wheres.push(x.where) : Object.assign(q, x); return q };
export const getDoc = async r => dsnap(r.id, (await B('fs_get', r.path)).data);
export const setDoc = async (r, d) => { await B('fs_set', r.path, d) };
export const updateDoc = async (r, d) => { await B('fs_update', r.path, d) };
export const deleteDoc = async r => { await B('fs_delete', r.path) };
export const addDoc = async (c, d) => { const r = doc(0, c.path, Math.random().toString(36).slice(2, 12)); await setDoc(r, d); return r };
export const getDocs = async q => qsnap((await B('fs_list', q.path, q.limit || 0, { wheres: q.wheres || [], orderBy: q.orderBy || null })).list);
export function onSnapshot(q, next, error) {
  let last = null, on = true;
  (async function tick() {
    if (!on) return;
    try { const l = (await B('fs_list', q.path, q.limit || 0)).list, k = JSON.stringify(l); if (k !== last) { last = k; next(qsnap(l)) } } catch (e) { error && error(e) }
    setTimeout(tick, 150);
  })();
  return () => { on = false };
}
