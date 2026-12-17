"""Build index.html from src/src.html and the parts in src/parts/: python3 build.py [--plain] [SRC_DIR] [OUT_FILE]

Each part foo_bar.js fills the slot /*FOOBAR*/. The website build (the default) hides the game script as type="text/plain" id="ks-game",
inlines web/net-firebase.js after it and loads firebase-config.js; the shim starts the game after sign-in, or at once when the config
is null. --plain builds the game alone, as the Claude artifact runs it.

The website build is also an installable app (PWA): the head gets the manifest, icon, theme and iPhone tags, viewport-fit=cover with
padding for a notch, and a ks-build stamp (a hash of the page); web/pwa.js is inlined after the shim. It registers sw.js, shows the
install button and says when a newer build is on the server. All of it is added here, so src/ needs to know nothing about it."""
import hashlib, os, re, sys
here = os.path.dirname(os.path.abspath(__file__))
args = [a for a in sys.argv[1:] if a != '--plain']
src = args[0] if args else os.path.join(here, 'src')
out = args[1] if len(args) > 1 else os.path.join(here, 'index.html')
s = open(os.path.join(src, 'src.html'), encoding='utf-8').read()
if '--plain' not in sys.argv:
    shim = open(os.path.join(here, 'web', 'net-firebase.js'), encoding='utf-8').read()
    pwa = open(os.path.join(here, 'web', 'pwa.js'), encoding='utf-8').read()
    assert s.count('<script>') == 1 and s.count('</body>') == 1 and s.count('</head>') == 1 and '</script' not in shim + pwa
    s = s.replace('<script>', '<script type="text/plain" id="ks-game">').replace(
        '</body>', '<script src="firebase-config.js"></script>\n<script>\n' + shim + '</script>\n<script>\n' + pwa + '</script>\n</body>')
    # the app shell. The page may reach under a notch (viewport-fit=cover), so the body and the full-screen stage keep clear of it.
    s, n = re.subn(r'<meta name="viewport" content="([^"]*)">', lambda m: m.group(0) if 'viewport-fit' in m.group(1) else
                   f'<meta name="viewport" content="{m.group(1)},viewport-fit=cover">', s)
    assert n == 1, 'src.html needs one <meta name="viewport" content="...">'
    SAFE = 'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'
    s = s.replace('</head>', f'''<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#14100b">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="apple-mobile-web-app-title" content="Knight Shift">
<link rel="icon" type="image/png" href="icons/favicon.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="ks-build" content="KSBUILDID">
<style>body{{padding:{SAFE}}}.ov #stage{{inset:{SAFE}!important}}</style>
</head>''')
for f in sorted(os.listdir(os.path.join(src, 'parts'))):
    if f.endswith('.js'):
        tag = '/*' + f[:-3].upper().replace('_', '') + '*/'
        assert s.count(tag) == 1, tag
        s = s.replace(tag, open(os.path.join(src, 'parts', f), encoding='utf-8').read())
s = s.replace('KSBUILDID', hashlib.sha1(s.encode()).hexdigest()[:12])  # changes whenever anything in the page does
open(out, 'w', encoding='utf-8').write(s)
print('built', out, len(s), 'bytes')
