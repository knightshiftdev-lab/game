// Knight Shift on the website: window.claude ('db', 'room', 'user') built on Firebase, so the game runs unchanged.
// build.py marks the game's script type="text/plain" id="ks-game" and inlines this file after it. With window.KS_FIREBASE null
// (firebase-config.js) the game starts at once, offline, exactly as before. Otherwise it starts once auth is settled: signed in, or
// "Play offline" (window.claude stays undefined). db = Firestore, room = Realtime Database, user = Firebase Auth (Google).
(() => {
  const CDN = n => `https://www.gstatic.com/firebasejs/13.5.0/firebase-${n}.js`;
  let started = false;
  function start(claude) {
    if (started) return;
    started = true;
    if (claude) window.claude = claude;
    const old = document.getElementById('ks-game'), s = document.createElement('script');
    s.textContent = old.textContent;
    old.replaceWith(s);
  }
  if (!window.KS_FIREBASE) return start();

  // the gate: shown at once with only "Play offline"; Sign in appears when auth is settled and nobody is signed in
  const el = document.createElement('div');
  el.id = 'ks-auth';
  el.className = 'wait';
  el.innerHTML = `<style>
#ks-auth{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;background:#14100b radial-gradient(ellipse at 50% 0,#33261a,#14100b 70%)}
#ks-auth .card{width:min(380px,100%);padding:26px 24px 18px;text-align:center;color:#2a1c0e;background:linear-gradient(#f3e6c4,#e2cc98);border:3px solid #8a5a2b;border-radius:6px;box-shadow:inset 0 0 0 2px #f5b942,0 12px 40px #000a;font:17px/1.45 "Alegreya Sans",system-ui,sans-serif}
#ks-auth h2{margin:0 0 8px;font:900 30px/1.1 Cinzel,serif;letter-spacing:1px}#ks-auth h2 b{color:#9a6210}
#ks-auth p{margin:0 0 16px}
#ks-auth button{display:block;width:100%;margin:8px 0;padding:10px 14px;font:700 16px "Alegreya Sans",system-ui,sans-serif;color:#2a1c0e;border:2px solid #8a5a2b;border-radius:4px;cursor:pointer}
#ks-auth #ks-g{background:#f5b942;box-shadow:inset 1px 1px 0 #ffe6a6}#ks-auth #ks-o{background:transparent}
#ks-auth button:focus-visible{outline:3px solid #2a1c0e;outline-offset:2px}#ks-auth button:disabled{opacity:.6;cursor:wait}
#ks-auth.wait #ks-g{display:none}#ks-auth small{display:block;min-height:1.4em;font-size:15px;color:#7a2716}
</style><div class="card" role="dialog" aria-modal="true" aria-labelledby="ks-ah"><h2 id="ks-ah">Knight <b>Shift</b></h2>
<p>Sign in with Google to save your knight and see other knights.</p>
<button id="ks-g">Sign in with Google</button><button id="ks-o">Play offline</button><small id="ks-n" role="status">Opening the gate …</small></div>`;
  document.body.append(el);
  const $ = id => el.querySelector('#' + id), note = t => { $('ks-n').textContent = t };
  $('ks-o').onclick = () => { el.remove(); start() };

  const fail = e => { // the SDK did not load or start: the gate stays with only Play offline
    console.warn('Knight Shift: Firebase is out of reach.', e);
    if (!started) { el.className = 'wait'; document.body.append(el); note('The cloud cannot be reached right now. You can play offline.') }
  };
  boot().catch(fail);

  async function boot() {
    const [{ initializeApp }, A, F, D] = await Promise.all(['app', 'auth', 'firestore', 'database'].map(n => import(CDN(n))));
    const app = initializeApp(window.KS_FIREBASE), auth = A.getAuth(app);
    const tried = sessionStorage.getItem('ks-redirect');
    sessionStorage.removeItem('ks-redirect');
    let err = null;
    if (tried) await A.getRedirectResult(auth).catch(e => { err = e }); // back from Google on a phone
    await auth.authStateReady();
    if (started) return; // chose Play offline meanwhile
    if (auth.currentUser) return go(auth.currentUser);
    el.classList.remove('wait');
    note(err ? `Sign-in failed (${err.code || 'unknown'}). Try again or play offline.` : tried ? 'Sign-in did not come back. Try once more.' : '');
    $('ks-g').focus();
    $('ks-g').onclick = async () => {
      const g = new A.GoogleAuthProvider();
      // phones go to Google and back, since popups get blocked there. If that came back empty (some browsers block it when the
      // sign-in domain is not this site's), the second try uses a popup.
      // popup everywhere: redirect sign-in breaks on phones whose browser blocks the third-party auth domain
      $('ks-g').disabled = true;
      try { const c = await A.signInWithPopup(auth, g); if (!started) go(c.user) }
      catch (e) { note(e && e.code === 'auth/popup-closed-by-user' ? 'The sign-in window was closed. Try again or play offline.' : `Sign-in failed (${(e && e.code) || 'unknown'}). Try again or play offline.`) }
      $('ks-g').disabled = false;
    };

    function go(u) { try { play(u) } catch (e) { fail(e) } }
    function play(u) {
      el.remove();
      const me = u.uid, tab = Math.random().toString(36).slice(2, 12), peerId = me + ':' + tab;
      const name = String(u.displayName || '').trim().split(/\s+/)[0].replace(/[^\p{L}\p{N}'-]/gu, '').slice(0, 20) || 'Knight';
      const fs = F.initializeFirestore(app, { ignoreUndefinedProperties: true }), rt = D.getDatabase(app);
      F.setDoc(F.doc(fs, 'profiles', me), { name }).catch(() => {});
      // a knight played on this device before signing in comes along once; savedAt 0, so a save already in the cloud always wins
      try {
        const L = 'knightshift-v2-', s = localStorage.getItem(L + 'local');
        if (s && !localStorage.getItem(L + me)) localStorage.setItem(L + me, JSON.stringify({ ...JSON.parse(s), savedAt: 0 }));
      } catch (e) {}

      // ---- db: Firestore, in the shape the game uses ----
      const snap = s => ({ id: s.id, exists: s.exists(), data: () => s.data() });
      const many = q => ({ docs: q.docs.map(snap), size: q.size, empty: q.empty });
      // v0.15, fewer reads (the free tier allows 50,000 a day). Another knight's save is kept for 30 s: the game asks for a nearby knight's
      // every 4 s for the horse and house look, which was 900 reads an hour for each pair and is now 120. So a knight who mounts or changes
      // the house shows up to 30 s later. Your own save, the market and the plots are always read fresh.
      const kept = new Map(), keep = (key, ms, read) => {
        const c = kept.get(key), now = Date.now();
        if (c && now - c.at < ms) return c.p;
        const p = read();
        kept.set(key, { at: now, p });
        p.catch(() => kept.delete(key)); // a failed read is not remembered
        return p;
      };
      const db = {
        doc(path) {
          const r = F.doc(fs, path), other = path.startsWith('players/') && path !== 'players/' + me;
          return {
            id: r.id, path,
            get: () => other ? keep(path, 30000, () => F.getDoc(r).then(snap)) : F.getDoc(r).then(snap),
            set: d => F.setDoc(r, d),
            update: d => F.updateDoc(r, d),
            delete: () => F.deleteDoc(r),
            // shortcut: every lease is granted. The rules refuse a second buyer, a second payout and a taken plot instead, so a
            // race ends in the game's "fell through" message. Upgrade to a locks collection if a flow ever needs a real lease.
            acquire: async o => ({ acquired: true, holder: o && o.holder }),
          };
        },
        collection: function col(name, n) {
          const c = F.collection(fs, name), q = n ? F.query(c, F.limit(n)) : c;
          // shortcut: the only list of players the game reads is the Undercroft ledger (top 10 by deepest floor, 1 to 999), so the server
          // sorts it and sends 25 saves instead of up to 500, kept for a minute. Upgrade if the game ever needs another list of players.
          const top = () => F.getDocs(F.query(c, F.where('deep', '>', 0), F.where('deep', '<', 1000), F.orderBy('deep', 'desc'), F.limit(25))).then(many);
          return {
            limit: k => col(name, k),
            add: d => F.addDoc(c, d).then(r => db.doc(r.path)),
            get: () => name === 'players' ? keep('players?top', 60000, top) : F.getDocs(q).then(many),
            onSnapshot: (next, error) => F.onSnapshot(q, s => next(many(s)), error),
          };
        },
      };

      // ---- room: Realtime Database. /presence/{uid}/{tab} = JSON of the game's presence; /msgs/{topic}/{push id} ----
      let online = false, offset = 0, pres = null, presAt = 0, presT = 0;
      const conn = new Set(), pruned = {}, mine = D.ref(rt, `presence/${me}/${tab}`);
      const putPres = () => { presT = 0; presAt = Date.now(); D.set(mine, pres).catch(() => {}) };
      D.onValue(D.ref(rt, '.info/serverTimeOffset'), s => { offset = s.val() || 0 });
      D.onValue(D.ref(rt, '.info/connected'), s => {
        online = s.val() === true;
        if (online) { D.onDisconnect(mine).remove().catch(() => {}); if (pres) putPres() } // after a drop the server removed us: arm and write again
        conn.forEach(f => f(online));
      });
      async function prune(topic) { // messages older than 90 s go; the rules let anyone delete those older than 60 s
        const r = D.ref(rt, 'msgs/' + topic), old = {}, cut = Date.now() + offset - 90000;
        (await D.get(D.query(r, D.limitToFirst(50)))).forEach(c => { if (c.val().at < cut) old[c.key] = null });
        if (Object.keys(old).length) await D.update(r, old);
      }
      const room = {
        async presence(p) { pres = JSON.stringify(p); if (!presT) presT = setTimeout(putPres, Math.max(0, presAt + 125 - Date.now())) }, // at most 8 writes a second, the latest wins
        onPeers(cb, error) {
          let was = new Map();
          return D.onValue(D.ref(rt, 'presence'), s => {
            const cur = new Map();
            s.forEach(u => {
              u.forEach(t => {
                let p = null;
                try { p = JSON.parse(t.val()) } catch (e) {}
                const id = u.key + ':' + t.key; // the same knight on a phone and a PC: same by, two peers, only this tab is sameTab
                if (p && typeof p === 'object') cur.set(id, { peer: id, by: u.key, kind: 'viewer', guest: false, isMe: u.key === me, sameTab: id === peerId, presence: p });
              });
            });
            const peers = [...cur.values()], joined = peers.filter(p => !was.has(p.peer)), left = [...was.values()].filter(p => !cur.has(p.peer));
            was = cur;
            cb({ peers, joined, left });
          }, error);
        },
        async emit(topic, data) {
          await D.push(D.ref(rt, 'msgs/' + topic), { by: me, peer: peerId, at: D.serverTimestamp(), d: JSON.stringify(data) });
          if (Date.now() - (pruned[topic] || 0) > 30000) { pruned[topic] = Date.now(); prune(topic).catch(() => {}) }
        },
        on(topic, cb, error) {
          const q = D.query(D.ref(rt, 'msgs/' + topic), D.limitToLast(50));
          let live = false; // the first children are the past; value fires after them, and every child after that is news
          const off = D.onChildAdded(q, s => {
            const m = s.val();
            if (!live || !m) return;
            let data;
            try { data = JSON.parse(m.d) } catch (e) { return }
            cb({ topic, data, by: m.by, peer: m.peer, at: m.at, isMe: m.by === me, sameTab: m.peer === peerId, kind: 'viewer', guest: false });
          }, error);
          D.onValue(q, () => { live = true }, { onlyOnce: true });
          return off;
        },
        connected: () => online,
        onConnection(cb) { conn.add(cb); return () => conn.delete(cb) },
      };

      // ---- user: the Google account; other knights' names from profiles/{uid} ----
      const user = {
        id: async () => me,
        profiles: async ids => Object.fromEntries(await Promise.all(ids.map(async id => {
          if (id === me) return [id, { name }];
          try { const s = await F.getDoc(F.doc(fs, 'profiles', id)); return [id, s.exists() ? { name: String(s.data().name || '').slice(0, 20) } : null] }
          catch (e) { return [id, null] }
        }))),
      };

      const api = { db, room, user };
      start({ use: async n => api[n] || null }); // 'downloads' is null: Export save falls back to a plain download link
      const b = document.createElement('button');
      b.className = 'ghost';
      b.id = 'ks-out';
      b.textContent = `Sign out (${name})`;
      b.onclick = () => A.signOut(auth).then(() => location.reload());
      (document.getElementById('saveb') || document.body).append(b); // the game menu, under the "Signed in as …" line
    }
  }
})();
