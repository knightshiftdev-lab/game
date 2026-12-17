// Knight Shift as an app you can install (build.py inlines this file after the sign-in shim). It registers sw.js, offers "Install the
// game" on the sign-in and title screens when the browser allows it (on an iPhone or iPad a hint instead: there is no such button
// there), and says so when a newer version of the page is on the server. It talks only to this site's own files.
(() => {
  const css = document.createElement('style');
  css.textContent = `
#ks-inst,#ks-new{position:fixed;z-index:2147483001;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 12px);width:max-content;max-width:calc(100% - 24px);display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 12px;padding:8px 12px;text-align:center;color:#efe6cc;font:700 15px/1.35 "Alegreya Sans",system-ui,sans-serif;background:#2a2018;border:2px solid #8a5a2b;border-radius:4px;box-shadow:inset 1px 1px 0 #c9ad7c,inset -1px -1px 0 #120c06,0 3px 10px #0007}
.ph #ks-inst{bottom:calc(env(safe-area-inset-bottom) + 76px)} /* above the phone's tab bar */
#ks-new{bottom:auto;top:calc(env(safe-area-inset-top) + 12px)}
#ks-inst[hidden],#ks-new[hidden]{display:none}
#ks-inst button,#ks-new button,#ks-auth #ks-inst button{display:inline-block;width:auto;margin:0;min-height:36px;padding:4px 12px;font:700 15px "Alegreya Sans",system-ui,sans-serif;color:#1b1206;background:#f5b942;border:2px solid #7a4f1c;border-radius:4px;box-shadow:inset 0 1px 0 #ffe9a8;cursor:pointer}
#ks-inst button.ghost,#ks-new button.ghost,#ks-auth #ks-inst button.ghost{background:transparent;color:inherit;border-color:#8a5a2b;box-shadow:none}
#ks-inst button:focus-visible,#ks-new button:focus-visible{outline:3px solid #fff;outline-offset:2px}
#ks-auth #ks-inst{position:static;transform:none;width:auto;max-width:none;margin:10px 0 0;padding:10px 0 0;color:#2a1c0e;background:none;border:0;border-top:1px solid #8a5a2b88;border-radius:0;box-shadow:none}
#ks-auth #ks-inst button:focus-visible{outline-color:#2a1c0e}`;
  document.head.append(css);
  const box = (id, html) => { const d = document.createElement('div'); d.id = id; d.hidden = true; d.innerHTML = html; document.body.append(d); return d };

  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});

  // ---- a newer version on the server: say so and let the knight choose when to reload ----
  // shortcut: the whole page is asked again each time the window comes back into view (the server answers "unchanged" in a few bytes).
  // Upgrade to a small version file if the page ever grows past a few MB.
  const build = (document.querySelector('meta[name="ks-build"]') || {}).content, fresh = box('ks-new', '');
  fresh.setAttribute('role', 'status');
  async function check() {
    if (!build || document.hidden || !fresh.hidden || !/^https?:/.test(location.protocol)) return;
    try {
      const m = /name="ks-build" content="([0-9a-f]+)"/.exec(await (await fetch(location.pathname, { cache: 'no-cache' })).text());
      if (!m || m[1] === build || !fresh.hidden) return;
      fresh.innerHTML = '<span>A new version of Knight Shift is ready.</span><button id="ks-rl">Reload</button><button id="ks-rx" class="ghost">Later</button>';
      fresh.hidden = false;
      fresh.querySelector('#ks-rl').onclick = () => location.reload();
      fresh.querySelector('#ks-rx').onclick = () => { fresh.hidden = true };
    } catch (e) {} // no connection: nothing to say
  }
  document.addEventListener('visibilitychange', check);
  addEventListener('online', check);

  // ---- install: only in a browser tab, never inside the installed app ----
  if (matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone === true) return;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1; // an iPad says it is a Mac
  let seen = false, ask = null;
  try { seen = !!localStorage.getItem('ks-pwa-hint') } catch (e) {}
  const inst = box('ks-inst', ios ? '<span>To install the game: tap Share, then "Add to Home Screen".</span><button id="ks-hx" class="ghost">Got it</button>'
    : '<button id="ks-ib">Install the game</button>');
  if (ios) { inst.setAttribute('role', 'note'); inst.querySelector('#ks-hx').onclick = () => { seen = true; try { localStorage.setItem('ks-pwa-hint', '1') } catch (e) {} place() } }
  else inst.querySelector('#ks-ib').onclick = () => { const e = ask; ask = null; place(); if (e) e.prompt() };
  // on the sign-in card while it stands (inside the dialog, so a screen reader finds it), then at the foot of the title screen; gone once the game starts
  const stage = document.getElementById('stage');
  function place() {
    const card = document.querySelector('#ks-auth .card'), host = card || document.body;
    if (inst.parentNode !== host) host.append(inst);
    inst.hidden = !(ios ? !seen : ask) || !(card || stage && stage.classList.contains('title'));
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; place() });
  addEventListener('appinstalled', () => { ask = null; place() });
  new MutationObserver(place).observe(document.body, { childList: true });
  if (stage) new MutationObserver(place).observe(stage, { attributes: true, attributeFilter: ['class'] });
  place();
})();
