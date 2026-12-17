"""Website build test: web/net-firebase.js on a fake Firebase (tests/fake/*.js served at the gstatic URLs), no real project needed.
python3 tests/web_test.py [SRC_DIR]   SRC_DIR holds src.html and parts/ (default: src/). It builds into a temp folder.
The fake keeps Firestore docs and the Realtime Database tree here in Python and mirrors firestore.rules and database.rules.json.
The app (PWA) checks at the end serve the build from a real local http server under /game/, with sw.js, the manifest and the icons.
KS_SHOTS=folder saves screenshots of the install button, the iPhone hint and the new-version notice there."""
import functools, http.server, json, os, re, shutil, struct, subprocess, sys, tempfile, threading, time
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'src')
OUT = os.path.join(tempfile.mkdtemp(), 'index.html')
subprocess.run([sys.executable, os.path.join(ROOT, 'build.py'), SRC, OUT], check=True)
HTML = open(OUT, encoding='utf-8').read()
FAKE = {n: open(os.path.join(HERE, 'fake', f'firebase-{n}.js'), encoding='utf-8').read() for n in ('app', 'auth', 'firestore', 'database')}
CFG_OFF = 'window.KS_FIREBASE = null;'  # v0.15: the shipped firebase-config.js went online on 13 Dec, so the offline case sets null itself
CFG_ON = 'window.KS_FIREBASE={apiKey:"test",authDomain:"ks-test.firebaseapp.com",databaseURL:"https://ks-test.example",projectId:"ks-test",appId:"1:1:web:1"};'

# ---------- the fake backend ----------
FS, RT, DISC, PRES, READS = {}, {}, {}, [], []  # DISC: page -> paths removed when it closes; PRES: (ms, path) of presence writes; READS: (uid, path, docs) of Firestore reads
ms = lambda: int(time.time() * 1000)
seq = [0]


def fs_ok(uid, path, new, old):  # firestore.rules
    col, _, id = path.partition('/')
    if not uid or '/' in id:
        return False
    if col == 'players':
        return id == uid
    if col == 'profiles':
        return id == uid and (new is None or set(new) <= {'name'} and isinstance(new.get('name'), str) and len(new['name']) <= 20)
    if col == 'plots':
        if new is None:
            return old is not None and old.get('owner') == uid
        good = set(new) <= {'owner', 'level', 'at'} and new.get('owner') == uid and type(new.get('level')) is int and 0 <= new['level'] <= 5
        return good and (old is None or old.get('owner') == uid)
    if col == 'market':
        if old is None:
            return new is not None and set(new) <= {'seller', 'item', 'qty', 'price', 'buyer', 'paid', 'at'} and new.get('seller') == uid \
                and new.get('buyer', 0) is None and new.get('paid') is False and isinstance(new.get('item'), str) \
                and type(new.get('qty')) is int and 0 < new['qty'] < 1000 and type(new.get('price')) is int and 0 < new['price'] < 10000
        if new is None:
            return old['seller'] == uid and (old['buyer'] is None or old['paid'] is True)
        ch = {k for k in set(new) | set(old) if new.get(k, ...) != old.get(k, ...)}
        buy = old['buyer'] is None and old['seller'] != uid and new.get('buyer') == uid and ch <= {'buyer', 'soldAt'}
        pay = old['seller'] == uid and old['buyer'] is not None and old['paid'] is False and new.get('paid') is True and ch <= {'paid'}
        return buy or pay
    return False


def rt_get(path):
    n = RT
    for k in path.split('/'):
        n = n.get(k) if isinstance(n, dict) else None
    return n


def rt_put(path, v):
    ks = path.split('/')
    if v is None:
        chain = [RT]
        for k in ks[:-1]:
            if not isinstance(chain[-1].get(k), dict):
                return
            chain.append(chain[-1][k])
        chain[-1].pop(ks[-1], None)
        for i in range(len(chain) - 1, 0, -1):  # empty parents vanish, as in the real database
            if not chain[i]:
                chain[i - 1].pop(ks[i - 1], None)
    else:
        n = RT
        for k in ks[:-1]:
            n = n.setdefault(k, {})
        n[ks[-1]] = v


def rt_ok(uid, path, new):  # database.rules.json
    k, old = path.split('/'), rt_get(path)
    if not uid or len(k) != 3:
        return False
    if k[0] == 'presence':
        return k[1] == uid and (new is None or isinstance(new, str) and len(new) <= 400 and bool(re.fullmatch(r'[a-z0-9]{6,16}', k[2])))
    if k[0] == 'msgs':
        if new is None:
            return old is None or old['at'] < ms() - 60000
        return old is None and isinstance(new, dict) and set(new) == {'by', 'peer', 'at', 'd'} and new['by'] == uid \
            and isinstance(new['peer'], str) and new['peer'].startswith(uid + ':') and isinstance(new['d'], str) and len(new['d']) <= 500 \
            and bool(re.fullmatch(r'[a-z]{1,16}', k[1]))
    return False


def rt_write(uid, changes):
    changes = {p: ({**v, 'at': ms()} if isinstance(v, dict) and v.get('at') == {'.sv': 'timestamp'} else v) for p, v in changes.items()}
    if not all(rt_ok(uid, p, v) for p, v in changes.items()):
        return {'error': 'PERMISSION_DENIED'}
    for p, v in changes.items():
        rt_put(p, v)
        if p.startswith('presence/') and v is not None:
            PRES.append((ms(), p))
    return {}


def B(source, op, uid, *a):
    if op in ('fs_get', 'fs_list') and not uid:
        return {'error': 'permission-denied'}
    if op == 'fs_get':
        READS.append((uid, a[0], 1))
        return {'data': FS.get(a[0])}
    if op == 'fs_list':
        pre = a[0] + '/'
        l = [[k[len(pre):], v] for k, v in sorted(FS.items()) if k.startswith(pre) and '/' not in k[len(pre):]]
        q = a[2] if len(a) > 2 else {}
        num = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)
        for f, o, v in q.get('wheres') or []:  # as Firestore: a range filter only matches values of the same type (numbers here)
            l = [d for d in l if num(d[1].get(f)) and {'>': d[1][f] > v, '<': d[1][f] < v}[o]]
        if q.get('orderBy'):  # as Firestore: docs without the field are left out
            f, dr = q['orderBy']
            l = sorted([d for d in l if num(d[1].get(f))], key=lambda d: d[1][f], reverse=dr == 'desc')
        l = l[:a[1]] if a[1] else l
        READS.append((uid, a[0], len(l)))
        return {'list': l}
    if op in ('fs_set', 'fs_update', 'fs_delete'):
        old = FS.get(a[0])
        if op == 'fs_update' and old is None:
            return {'error': 'not-found'}
        new = None if op == 'fs_delete' else {**old, **a[1]} if op == 'fs_update' else a[1]
        if not fs_ok(uid, a[0], new, old):
            return {'error': 'permission-denied'}
        if new is None:
            FS.pop(a[0], None)
        else:
            FS[a[0]] = json.loads(json.dumps(new))
        return {}
    if op == 'rt_tree':
        return RT
    if op == 'rt_set':
        return rt_write(uid, {a[0]: a[1]})
    if op == 'rt_update':
        return rt_write(uid, {a[0] + '/' + k: v for k, v in a[1].items()})
    if op == 'rt_push':
        seq[0] += 1
        key = f'{ms():014d}{seq[0]:05d}'
        return rt_write(uid, {a[0] + '/' + key: a[1]}) or key
    if op == 'rt_ondisc':
        if a[0] not in DISC.setdefault(source['page'], []):
            DISC[source['page']].append(a[0])
        return {}
    raise ValueError(op)


# ---------- pages ----------
ERRS, REQS = [], []
PHONE = dict(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True,
             user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')


def open_page(br, who='', name='', cfg=CFG_ON, phone=False, local=None):
    # no service worker on the made-up https://ks.test: these pages test the shim, the app checks at the end have their own server
    ctx = br.new_context(service_workers='block', **(PHONE if phone else dict(viewport={'width': 1200, 'height': 820})))
    ctx.expose_binding('__fb', B)
    if who:
        ctx.add_init_script(f'window.__FAKE_GOOGLE={json.dumps({"uid": who, "displayName": name})};')
    if local:
        ctx.add_init_script(f'localStorage.getItem("knightshift-v2-local")||localStorage.setItem("knightshift-v2-local",{json.dumps(json.dumps(local))})')

    def route(r):
        u = r.request.url
        REQS.append(u)
        if u.startswith('https://ks.test/'):
            path = u[len('https://ks.test/'):].split('#')[0]
            if path in ('', 'index.html'):
                return r.fulfill(body=HTML, headers={'content-type': 'text/html'})
            if path == 'firebase-config.js':
                return r.fulfill(body=cfg, headers={'content-type': 'text/javascript'})
            if path == 'manifest.webmanifest' or path.startswith('icons/') and os.path.isfile(os.path.join(ROOT, path)):
                return r.fulfill(path=os.path.join(ROOT, path))
            return r.fulfill(status=404, body='')
        m = re.match(r'https://www\.gstatic\.com/firebasejs/[\d.]+/firebase-(\w+)\.js$', u)
        if m and m.group(1) in FAKE:
            return r.fulfill(body=FAKE[m.group(1)], headers={'content-type': 'text/javascript', 'access-control-allow-origin': '*'})
        if 'fonts.googleapis.com' in u:
            return r.fulfill(body='', headers={'content-type': 'text/css'})
        r.abort()
    ctx.route('**/*', route)
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(f'{who or "offline"}: {e}'))
    pg.on('console', lambda m: m.type == 'error' and ERRS.append(f'{who or "offline"} console: {m.text}'))
    pg.on('close', lambda: [rt_put(p, None) for p in DISC.pop(pg, [])])  # the server runs onDisconnect when the socket drops
    pg.goto('https://ks.test/index.html#play')
    return pg


FAILS = []


def check(cond, what):
    print(('PASS ' if cond else 'FAIL ') + what)
    if not cond:
        FAILS.append(what)


def wait(pg, js, arg=None, ms_=20000):
    try:
        pg.wait_for_function(js, arg=arg, timeout=ms_)
        return True
    except Exception as e:
        print('   (timed out:', js[:90], ')')
        return False


def sign_in(pg):
    pg.wait_for_selector('#ks-g', state='visible', timeout=20000)
    pg.click('#ks-g')
    return wait(pg, 'window.KS&&KS.NET.loaded', ms_=30000)


def peer_ids(pg):
    return pg.evaluate('Object.values(KS.peers).map(p=>p.id)')


def log_has(pg, t):
    return f'document.querySelector("#log").innerText.includes({json.dumps(t)})'


SAVE_NOW = 'document.getElementById("savenow").click()'


def until(pg, fn, ms_=15000):  # poll the Python side while the pages run
    for _ in range(ms_ // 100):
        if fn():
            return True
        pg.wait_for_timeout(100)
    return fn()

with sync_playwright() as p:
    br = p.chromium.launch()

    print('-- offline: firebase-config.js with null')
    o = open_page(br, cfg=CFG_OFF)
    check(wait(o, 'window.KS&&KS.S'), 'the game starts without a config')
    check(o.evaluate('!document.getElementById("ks-auth")&&typeof window.claude==="undefined"&&KS.NET.db===null'), 'no sign-in screen, no window.claude, no db')
    check(not any('gstatic' in u for u in REQS), 'no Firebase download')
    o.context.close()

    print('-- Play offline with a config')
    o = open_page(br, 'uX', 'Xena')
    o.wait_for_selector('#ks-o', state='visible')
    check(o.evaluate('!window.KS'), 'the game waits behind the sign-in screen')
    o.click('#ks-o')
    check(wait(o, 'window.KS&&KS.S') and o.evaluate('typeof window.claude==="undefined"&&KS.NET.db===null&&!document.getElementById("ks-auth")'), 'Play offline starts the game alone')
    o.context.close()

    print('-- sign-in loads the cloud save')
    rt_put('msgs/chat/00000000000000000001', {'by': 'uZ', 'peer': 'uZ:zzzzzz', 'at': ms() - 120000, 'd': json.dumps({'t': 'from long ago'})})
    FS['players/uA'] = {'v': 4, 'gold': 777, 'stage': 2, 'savedAt': 1}
    a = open_page(br, 'uA', 'Lucas Hansen')
    a.wait_for_selector('#ks-g', state='visible')
    check(a.evaluate('!window.KS') and 'Sign in with Google to save your knight and see other knights.' in a.inner_text('#ks-auth'), 'sign-in screen, game not started')
    check(sign_in(a), 'Sign in with Google (popup on desktop) starts the game with a db')
    check(a.evaluate('KS.S.gold') == 777, 'the cloud save is loaded (777 gold)')
    check(a.evaluate('sessionStorage.getItem("fake-how")') == 'popup', 'desktop used the popup')
    check(FS.get('profiles/uA') == {'name': 'Lucas'}, f'profile written with the first name: {FS.get("profiles/uA")}')
    check(a.evaluate('document.getElementById("ks-out").textContent') == 'Sign out (Lucas)', 'Sign out (Lucas) in the game menu')

    print('-- two knights see each other and chat')
    b = open_page(br, 'uB', 'Magnus Berg')
    check(sign_in(b), 'B signs in')
    check(wait(a, 'Object.values(KS.peers).some(p=>p.id==="uB")'), 'A sees B')
    check(wait(b, 'Object.values(KS.peers).some(p=>p.id==="uA")'), 'B sees A')
    check(wait(a, log_has(a, 'Magnus has entered the village')), 'A is told Magnus entered (joined + profiles)')
    bx = b.evaluate('KS.S.x+=48')
    check(wait(a, 'x=>Object.values(KS.peers).some(p=>p.id==="uB"&&Math.abs(p.tx-x)<1)', bx), 'B walks, A sees the new spot')
    a.fill('#chati', 'Hail Magnus')
    a.press('#chati', 'Enter')
    check(wait(b, log_has(b, 'Hail Magnus')), 'chat A -> B')
    b.fill('#chati', 'Well met')
    b.press('#chati', 'Enter')
    check(wait(a, log_has(a, 'Well met')), 'chat B -> A')
    a.wait_for_timeout(600)
    check(a.evaluate('document.querySelector("#log").innerText.split("Hail Magnus").length-1') == 1, 'A sees its own line once')
    check(until(a, lambda: rt_get('msgs/chat/00000000000000000001') is None), 'a message older than 90 s was pruned when A sent')

    print('-- v0.15 fewer reads: a nearby knight\'s save is read once in 30 s, not every 4 s')
    FS['players/uB'] = {**FS.get('players/uB', {'v': 4}), 'hz': 128 + 2}  # B rides a horse
    a.evaluate('{const d=Date.now;window.__off=0;Date.now=()=>d()+window.__off}')
    a.evaluate('window.__off+=31000')  # past anything kept so far
    check(wait(a, 'KS.PDOC.uB&&KS.PDOC.uB.hz===130'), 'A learns that B rides')
    READS.clear()
    a.wait_for_timeout(13000)  # the game asks 3 times in 13 s
    n = len([r for r in READS if r[0] == 'uA' and r[1] == 'players/uB'])
    check(n == 0, f"13 s beside B: {n} reads of B's save (v0.14: 3)")
    FS['players/uB']['hz'] = 2  # B gets down
    a.evaluate('window.__off+=31000')
    check(wait(a, 'KS.PDOC.uB.hz===2'), 'after 30 s the save is read again: A sees B on foot')
    READS.clear()
    a.evaluate('KS.S.gold=901')
    a.evaluate(SAVE_NOW)
    check(until(a, lambda: FS['players/uA'].get('gold') == 901) and a.evaluate('KS.NET.db.doc("players/uA").get().then(s=>s.data().gold)') == 901
          and a.evaluate('KS.NET.db.doc("players/uA").get().then(s=>s.data().gold)') == 901 and len([r for r in READS if r[1] == 'players/uA']) == 2, 'your own save is never kept: every read is fresh')
    FS['market/t1'] = {'seller': 'uB', 'item': 'wood', 'qty': 1, 'price': 3, 'buyer': None, 'paid': False, 'at': 1}
    READS.clear()
    a.evaluate('Promise.all([1,2].map(()=>KS.NET.db.doc("market/t1").get()))')
    check(len([r for r in READS if r[1] == 'market/t1']) == 2, 'market docs are read fresh too (a sale must see the latest)')
    del FS['market/t1']

    print('-- v0.15 fewer reads: the Undercroft ledger asks for the top 25, not 500 saves')
    for i in range(40):
        FS[f'players/z{i:02d}'] = {'v': 4, 'deep': i + 1}
    FS['players/zj1'] = {'v': 4, 'deep': 5000}; FS['players/zj2'] = {'v': 4, 'deep': '999'}; FS['players/zj3'] = {'v': 4, 'deep': -4}; FS['players/zj4'] = {'v': 4}; FS['players/zj5'] = {'v': 4, 'deep': 39.5}
    READS.clear()
    a.evaluate('KS.openKnight(2)')
    check(wait(a, 'document.querySelectorAll(".lb li").length>=10'), 'the ledger lists ten knights')
    floors = a.evaluate('[...document.querySelectorAll(".lb li b")].map(b=>b.textContent)')
    check(floors == [f'Floor {n}' for n in range(40, 30, -1)], f'the ten deepest, in order, junk left out: {floors[:3]} …')
    got = [r for r in READS if r[1] == 'players']
    check(len(got) == 1 and got[0][2] <= 25, f'one list read of {got[0][2] if got else "?"} saves (v0.14: up to 500)')
    a.evaluate('KS.openKnight(2)')
    a.wait_for_timeout(500)
    check(len([r for r in READS if r[1] == 'players']) == 1 and a.evaluate('document.querySelectorAll(".lb li").length') == 10, 'opened again within a minute: no new read, the same list')
    a.keyboard.press('Escape')
    for k in [k for k in FS if k.startswith('players/z')]:
        del FS[k]
    a.evaluate('window.__off=0')

    print('-- the same knight on a phone (popup, as on desktop) and the PC')
    c = open_page(br, 'uA', 'Lucas Hansen', phone=True)
    c.wait_for_selector('#ks-g', state='visible')
    c.click('#ks-g')
    check(wait(c, 'window.KS&&KS.NET.loaded', ms_=30000), 'the phone signs in')
    check(c.evaluate('sessionStorage.getItem("fake-how")') != 'redirect', 'the phone used the popup, not a redirect')
    check(wait(a, 'Object.values(KS.peers).filter(p=>p.id==="uA").length===1'), 'the PC sees the phone (same uid, other device)')
    check(wait(c, 'Object.values(KS.peers).some(p=>p.id==="uA")&&Object.values(KS.peers).some(p=>p.id==="uB")'), 'the phone sees the PC and B')
    check(not a.evaluate(log_has(a, 'Lucas has entered')), 'no "entered" line for your own other device')
    c.evaluate('KS.setSheet("chat")')  # on a phone the chat is a tab
    c.fill('#chati', 'From my phone')
    c.press('#chati', 'Enter')
    check(wait(a, log_has(a, 'From my phone')) and wait(b, log_has(b, 'From my phone')), 'the phone chat reaches the PC and B')
    check(not any(pg.evaluate(log_has(pg, 'from long ago')) for pg in (a, b, c)), 'messages from before joining are not delivered')

    print('-- presence writes: at most 8 a second')
    t0 = ms()
    last = c.evaluate("""async()=>{let i=0;const end=performance.now()+2500;while(performance.now()<end){for(let k=0;k<5;k++)
      KS.NET.room.presence({x:Math.round(KS.S.x)+i++%3,y:Math.round(KS.S.y),f:'down',w:0,b:0,id:'uA',in:0,uc:0,lk:-1});await new Promise(r=>setTimeout(r,10))}return i}""")
    a.wait_for_timeout(500)
    by = {}
    for t, path in PRES:
        if t >= t0:
            by.setdefault(path, []).append(t)
    path, ws = max(by.items(), key=lambda kv: len(kv[1]))
    peak = max(sum(1 for u in ws if t <= u < t + 1000) for t in ws)
    check(5 <= len(ws) and peak <= 9, f'{last} presence calls in {ms() - t0} ms became {len(ws)} writes, at most {peak} in any second')
    check(json.loads(rt_get(path))['x'] == c.evaluate('Math.round(KS.S.x)') + (last - 1) % 3, 'the last presence is the one kept')

    print('-- market: A posts, B buys, the seller settles once though A and the phone both try')
    g0 = a.evaluate('KS.S.gold') + c.evaluate('KS.S.gold')
    lid = a.evaluate('KS.NET.db.collection("market").add({seller:"uA",item:"stone",qty:2,price:7,buyer:null,paid:false,at:Date.now()}).then(r=>r.id)')
    buy = '''async id=>{const ref=KS.NET.db.doc('market/'+id);const r=await ref.acquire({holder:'uB',ttlMs:5000});const s=await ref.get();
      try{await ref.update({buyer:'uB',soldAt:Date.now()});return 'bought'}catch(e){return e.code}}'''
    check(b.evaluate(buy, lid) == 'bought', 'B buys like the game does (acquire, get, update)')
    check(b.evaluate(buy, lid) in ('permission-denied', 'not-found'), 'a second buy is refused (or the listing is already settled)')
    check(until(a, lambda: f'market/{lid}' not in FS), 'the listing is settled and gone')
    a.wait_for_timeout(1500)
    check(a.evaluate('KS.S.gold') + c.evaluate('KS.S.gold') - g0 == 7, 'the seller is paid exactly once across PC and phone')
    check(b.evaluate('KS.NET.db.doc("players/uA").set({v:4,gold:1}).then(()=>"ok",e=>e.code)') == 'permission-denied', "B cannot write A's save")
    check(b.evaluate('KS.NET.db.collection("market").add({seller:"uA",item:"stone",qty:1,price:1,buyer:null,paid:false,at:1}).then(()=>"ok",e=>e.code)') == 'permission-denied', 'B cannot post as A')
    c.close()
    c.context.close()

    print('-- leaving removes the peer (onDisconnect)')
    b.close()
    check(wait(a, '!Object.values(KS.peers).some(p=>p.id==="uB")'), 'A no longer sees B')
    b.context.close()

    print('-- saves persist through the fake Firestore')
    a.evaluate('KS.S.gold=4321')
    a.evaluate(SAVE_NOW)
    check(until(a, lambda: (FS.get('players/uA') or {}).get('gold') == 4321), 'Save now writes players/uA')
    d = open_page(br, 'uA', 'Lucas Hansen', local={'v': 4, 'gold': 55, 'savedAt': ms()})
    check(sign_in(d) and d.evaluate('KS.S.gold') == 4321, 'a new device loads the cloud knight (an offline knight there does not overwrite it)')
    d.context.close()
    a.reload()
    check(wait(a, 'window.KS&&KS.NET.loaded', ms_=30000) and a.evaluate('!document.getElementById("ks-auth")&&KS.S.gold===4321'), 'a reload signs in by itself and keeps 4321 gold')

    print('-- a new account brings the offline knight along; odd names are cleaned; sign out')
    e = open_page(br, 'uE', 'Øyvind<b>' + 'x' * 30 + ' Q', local={'v': 4, 'gold': 55, 'savedAt': 1})
    check(sign_in(e) and e.evaluate('KS.S.gold') == 55, 'the offline knight of this device comes along')
    check(until(e, lambda: (FS.get('players/uE') or {}).get('gold') == 55), 'and is saved to the cloud')
    check(FS.get('profiles/uE') == {'name': 'Øyvindb' + 'x' * 13}, f'name cleaned to 20 characters: {FS.get("profiles/uE")}')
    with e.expect_navigation():
        e.evaluate('document.getElementById("ks-out").click()')
    e.wait_for_selector('#ks-g', state='visible')
    check(e.evaluate('!window.KS'), 'Sign out returns to the sign-in screen')
    e.context.close()
    a.context.close()

    # ================= the installable app (PWA) =================
    print('-- app: manifest, icons and head tags')
    man = json.load(open(os.path.join(ROOT, 'manifest.webmanifest'), encoding='utf-8'))
    check(man.get('name') == 'Knight Shift' and man.get('short_name') and man.get('description'), 'manifest is valid JSON with name, short_name and description')
    check(man.get('start_url') == './' and man.get('scope') == './', 'start_url and scope are relative (./), so they follow the /game/ path')
    check(man.get('display') == 'fullscreen' and man.get('display_override') == ['fullscreen', 'standalone'] and man.get('orientation') == 'any', 'display fullscreen, then standalone; any orientation')
    hexc = lambda c: bool(re.fullmatch(r'#[0-9a-f]{6}', c or ''))
    check(hexc(man.get('theme_color')) and hexc(man.get('background_color')) and f'<meta name="theme-color" content="{man["theme_color"]}">' in HTML, 'theme and background colours, the same theme colour in the page')

    def png_size(rel):  # the width and height in a PNG header, None when the file is missing or no PNG
        try:
            b = open(os.path.join(ROOT, rel), 'rb').read(24)
            return struct.unpack('>II', b[16:24]) if b[:8] == b'\x89PNG\r\n\x1a\n' else None
        except OSError:
            return None
    icons = {(i.get('sizes'), i.get('purpose')): i.get('src') for i in man.get('icons', [])}
    check({('192x192', 'any'), ('512x512', 'any'), ('512x512', 'maskable')} <= set(icons), 'icons: 192, 512 and a maskable 512')
    bad = [src for (sz, _), src in icons.items() if png_size(src) != tuple(int(n) for n in sz.split('x'))]
    check(not bad, 'every manifest icon is a PNG of the stated size' + (f': {bad}' if bad else ''))
    check(png_size('icons/apple-touch-icon.png') == (180, 180) and png_size('icons/favicon.png') == (32, 32), 'apple-touch-icon 180 and favicon 32 exist')
    head = HTML.split('</head>')[0]
    need = ['<link rel="manifest" href="manifest.webmanifest">', 'name="apple-mobile-web-app-capable" content="yes"', 'name="apple-mobile-web-app-status-bar-style"',
            'rel="apple-touch-icon" href="icons/apple-touch-icon.png"', 'rel="icon" type="image/png" href="icons/favicon.png"', 'viewport-fit=cover', 'env(safe-area-inset-top)']
    check(all(t in head for t in need), 'head: manifest, iPhone tags, icons, viewport-fit=cover and safe-area padding' + ''.join(f' (missing {t})' for t in need if t not in head))
    plain = os.path.join(os.path.dirname(OUT), 'plain.html')
    subprocess.run([sys.executable, os.path.join(ROOT, 'build.py'), '--plain', SRC, plain], check=True, stdout=subprocess.DEVNULL)
    check(not re.search('manifest|serviceWorker|ks-build', open(plain, encoding='utf-8').read()), 'the --plain build (the artifact) has none of it')

    # a real server: SITE/game/ holds what GitHub Pages serves under /game/
    SITE = tempfile.mkdtemp()
    GAME = os.path.join(SITE, 'game')
    os.makedirs(GAME)
    for f in ('sw.js', 'manifest.webmanifest'):
        shutil.copy(os.path.join(ROOT, f), GAME)
    shutil.copytree(os.path.join(ROOT, 'icons'), os.path.join(GAME, 'icons'))
    open(os.path.join(GAME, 'firebase-config.js'), 'w').write(CFG_ON)
    INDEX = os.path.join(GAME, 'index.html')
    open(INDEX, 'w', encoding='utf-8').write(HTML)

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    def serve(port=0):
        s = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Quiet, directory=SITE))
        threading.Thread(target=s.serve_forever, daemon=True).start()
        return s
    srv = serve()
    PORT = srv.server_address[1]
    URL = f'http://127.0.0.1:{PORT}/game/'
    CLOUD = {'up': True, 'asked': 0}  # the fake Firebase downloads; not up = as without a connection

    def app_page(who='', name='', standalone=False, **look):
        ctx = br.new_context(**(look or dict(viewport={'width': 1200, 'height': 820})))
        ctx.expose_binding('__fb', B)
        if who:
            ctx.add_init_script(f'window.__FAKE_GOOGLE={json.dumps({"uid": who, "displayName": name})};')

        def route(r):  # only what leaves the site comes here: the local server answers the rest itself
            u = r.request.url
            m = re.match(r'https://www\.gstatic\.com/firebasejs/[\d.]+/firebase-(\w+)\.js$', u)
            if m and m.group(1) in FAKE:
                CLOUD['asked'] += 1
                if CLOUD['up']:
                    return r.fulfill(body=FAKE[m.group(1)], headers={'content-type': 'text/javascript', 'access-control-allow-origin': '*'})
            elif 'fonts.googleapis.com' in u:
                return r.fulfill(body='', headers={'content-type': 'text/css'})
            r.abort()
        ctx.route(re.compile(r'^https://'), route)
        if standalone:  # as inside the installed app. This Chromium cannot emulate display-mode, so matchMedia answers for it
            ctx.add_init_script('{const m=window.matchMedia.bind(window);window.matchMedia=q=>/display-mode:\\s*standalone/.test(q)?{matches:true,media:q,addEventListener(){},removeEventListener(){}}:m(q)}')
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: ERRS.append(f'app {who}: {e}'))
        pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and ERRS.append(f'app {who} console: {m.text}'))  # failed loads are the point of the offline checks
        return pg

    def shot(pg, name):
        if os.environ.get('KS_SHOTS'):
            pg.wait_for_timeout(400)
            pg.screenshot(path=os.path.join(os.environ['KS_SHOTS'], name + '.png'))
    BUILD = 'document.querySelector("meta[name=ks-build]").content'
    CACHED = 'caches.keys().then(async ks=>{const u=[];for(const k of ks)for(const r of await(await caches.open(k)).keys())u.push(r.url);return u})'

    print(f'-- app: the service worker under {URL}')
    FS['players/uP'] = {'v': 4, 'gold': 777, 'stage': 2, 'savedAt': 1}
    pw = app_page('uP', 'Petra Holm')
    pw.goto(URL + '#play')
    check(pw.evaluate('navigator.serviceWorker.ready.then(r=>r.scope)') == URL, 'sw.js registers with the scope /game/')
    check(wait(pw, 'navigator.serviceWorker.controller'), 'the worker takes over the open page')
    check(wait(pw, 'u=>caches.match(u).then(r=>!!r)', URL), 'the page is kept for offline use')
    cdp = pw.context.new_cdp_session(pw)  # Chromium's own install check (what Lighthouse's installable audit asks); no Lighthouse here
    am, ie = cdp.send('Page.getAppManifest'), cdp.send('Page.getInstallabilityErrors')
    check(am.get('url') == URL + 'manifest.webmanifest' and not am.get('errors') and not ie.get('installabilityErrors'),
          f"Chromium finds the manifest with no errors and the app installable: {am.get('errors')} {ie.get('installabilityErrors')}")
    check(sign_in(pw) and pw.evaluate('KS.S.gold') == 777, 'Google sign-in (popup) still works with the worker in place; the cloud save loads')
    pw.evaluate('KS.S.gold=800')
    pw.evaluate(SAVE_NOW)
    check(until(pw, lambda: FS['players/uP'].get('gold') == 800), 'the knight saves to the cloud: 800 gold')

    print('-- app: network first, and a notice instead of a silent swap')
    b1 = pw.evaluate(BUILD)
    open(INDEX, 'w', encoding='utf-8').write(HTML.replace(f'content="{b1}"', 'content="feedfacecafe"').replace('</head>', '<meta name="ks-test" content="v2"></head>'))
    os.utime(INDEX, (time.time() + 10, time.time() + 10))  # If-Modified-Since counts whole seconds
    check(pw.evaluate('document.getElementById("ks-new").hidden'), 'no notice while the page is the latest')
    pw.evaluate('document.dispatchEvent(new Event("visibilitychange"))')
    check(wait(pw, '!document.getElementById("ks-new").hidden') and 'A new version of Knight Shift is ready.' in pw.inner_text('#ks-new')
          and pw.evaluate('document.getElementById("ks-new").getAttribute("role")') == 'status', 'a new build on the server: "A new version of Knight Shift is ready." (role=status)')
    check(pw.evaluate(BUILD) == b1 and pw.evaluate('KS.S.gold') == 800, 'the open game is not swapped: same build, still playing')
    shot(pw, 'new-version-notice')
    pw.focus('#ks-rl')
    with pw.expect_navigation():
        pw.keyboard.press('Enter')
    check(pw.evaluate(BUILD) == 'feedfacecafe' and pw.evaluate('!!document.querySelector("meta[name=ks-test]")'), 'Reload (by keyboard) gets the changed index.html from the server, not an old copy')
    check(wait(pw, 'window.KS&&KS.NET.loaded', ms_=30000) and pw.evaluate('KS.S.gold') == 800, 'and the knight is back with 800 gold')

    print('-- app: without a connection (server stopped, Firebase out of reach)')
    srv.shutdown()
    srv.server_close()
    CLOUD['up'] = False
    asked = CLOUD['asked']
    pw.reload()
    check(pw.evaluate(BUILD) == 'feedfacecafe', 'the page opens from the kept copy, the latest one')
    check(wait(pw, 'document.getElementById("ks-n").textContent.includes("You can play offline")') and pw.evaluate('!window.KS'), 'the gate says the cloud cannot be reached and offers Play offline')
    check(CLOUD['asked'] > asked, 'the Firebase files were asked from the network again: the worker keeps and answers none of them')
    pw.click('#ks-o')
    check(wait(pw, 'window.KS&&KS.S') and pw.evaluate('typeof window.claude==="undefined"&&KS.NET.db===null'), 'Play offline starts the game in its local mode')
    pw.evaluate('KS.S.gold=5')
    pw.evaluate(SAVE_NOW)
    pw.wait_for_timeout(1500)
    slots = pw.evaluate('["local","uP"].map(k=>(JSON.parse(localStorage.getItem("knightshift-v2-"+k))||{}).gold)')
    check(slots == [5, 800] and FS['players/uP']['gold'] == 800, f'offline play saves to the local knight only; the signed-in knight on this device and in the cloud keep 800: {slots}')

    print('-- app: the connection returns')
    srv = serve(PORT)
    CLOUD['up'] = True
    pw.reload()
    check(wait(pw, 'window.KS&&KS.NET.loaded', ms_=30000) and pw.evaluate('KS.S.gold') == 800, 'signed in again by itself with the cloud knight: 800 gold, not the offline 5')
    pw.evaluate(SAVE_NOW)
    pw.wait_for_timeout(1500)
    check(FS['players/uP']['gold'] == 800, 'and the cloud save is not written over')
    kept = pw.evaluate(CACHED)
    check(kept and all(u.startswith(URL) for u in kept) and pw.evaluate('caches.keys()') == ['knight-shift-v1'], f'one versioned cache, {len(kept)} files, all the game\'s own (no Firebase, Google or fonts)')
    pw.evaluate('caches.open("knight-shift-v0").then(()=>caches.open("other-site-v1"))')  # an older cache of ours, and one of another site on the same address
    open(os.path.join(GAME, 'sw.js'), 'w').write(open(os.path.join(ROOT, 'sw.js')).read().replace("'knight-shift-v1'", "'knight-shift-v2'"))
    pw.evaluate('navigator.serviceWorker.ready.then(r=>r.update())')
    check(wait(pw, 'caches.keys().then(k=>k.sort().join()==="knight-shift-v2,other-site-v1")'), 'a worker with a new cache name deletes the older knight-shift caches and leaves other sites\' caches alone')
    pw.context.close()

    print('-- app: the install button')
    ev = 'window.dispatchEvent(Object.assign(new Event("beforeinstallprompt",{cancelable:true}),{prompt(){window.__asked=(window.__asked||0)+1;return Promise.resolve()}}))'
    shown = '!!document.getElementById("ks-inst")&&!document.getElementById("ks-inst").hidden'
    for nm, look in (('desktop', {}), ('phone', dict(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True,
                     user_agent='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'))):
        q = app_page(**look)
        q.goto(URL)
        q.wait_for_selector('#ks-g', state='visible')
        check(not q.evaluate(shown), f'{nm}: no install button before the browser offers an install')
        q.evaluate(ev)
        check(q.evaluate(shown) and q.evaluate('document.querySelector("#ks-auth .card #ks-ib").textContent') == 'Install the game', f'{nm}: beforeinstallprompt shows "Install the game" on the sign-in card')
        shot(q, f'install-signin-{nm}')
        q.focus('#ks-ib')
        q.keyboard.press('Enter')
        check(q.evaluate('window.__asked') == 1 and not q.evaluate(shown), f'{nm}: Enter on it opens the browser\'s install prompt once and the button goes')
        q.evaluate(ev)
        q.click('#ks-o')
        check(wait(q, 'window.KS&&KS.title') and q.evaluate(shown) and q.evaluate('document.getElementById("ks-inst").parentNode===document.body'), f'{nm}: on the title screen the button stands at the foot of the page')
        shot(q, f'install-title-{nm}')
        q.evaluate('KS.startGame()')
        check(wait(q, '!KS.title') and not q.evaluate(shown), f'{nm}: it goes when the game starts')
        q.context.close()
    q = app_page(standalone=True)
    q.goto(URL)
    q.wait_for_selector('#ks-g', state='visible')
    q.evaluate(ev)
    check(q.evaluate('matchMedia("(display-mode:standalone)").matches') and not q.evaluate(shown), 'inside the installed app (display-mode standalone): no install button')
    q.context.close()

    print('-- app: the iPhone hint')
    q = app_page(**PHONE)
    q.goto(URL)
    q.wait_for_selector('#ks-g', state='visible')
    check(q.evaluate(shown) and 'tap Share, then "Add to Home Screen"' in q.inner_text('#ks-auth .card #ks-inst') and not q.evaluate('!!document.getElementById("ks-ib")'), 'an iPhone gets the hint: tap Share, then "Add to Home Screen" (no install button)')
    shot(q, 'ios-hint')
    q.focus('#ks-hx')
    q.keyboard.press('Enter')
    check(not q.evaluate(shown), '"Got it" (by keyboard) sends the hint away')
    q.reload()
    q.wait_for_selector('#ks-g', state='visible')
    check(not q.evaluate(shown), 'and it stays away after a reload')
    q.context.close()
    srv.shutdown()
    srv.server_close()

    check(not ERRS, 'no page errors' + ('' if not ERRS else ': ' + ' | '.join(ERRS[:8])))
    br.close()

print('ALL PASSED' if not FAILS else f'{len(FAILS)} FAILED')
sys.exit(1 if FAILS else 0)
