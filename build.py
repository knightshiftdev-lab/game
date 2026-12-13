"""Build index.html from src/src.html and the parts in src/parts/: python3 build.py [--plain] [SRC_DIR] [OUT_FILE]

Each part foo_bar.js fills the slot /*FOOBAR*/. The website build (the default) hides the game script as type="text/plain" id="ks-game",
inlines web/net-firebase.js after it and loads firebase-config.js; the shim starts the game after sign-in, or at once when the config
is null. --plain builds the game alone, as the Claude artifact runs it."""
import os, sys
here = os.path.dirname(os.path.abspath(__file__))
args = [a for a in sys.argv[1:] if a != '--plain']
src = args[0] if args else os.path.join(here, 'src')
out = args[1] if len(args) > 1 else os.path.join(here, 'index.html')
s = open(os.path.join(src, 'src.html'), encoding='utf-8').read()
if '--plain' not in sys.argv:
    shim = open(os.path.join(here, 'web', 'net-firebase.js'), encoding='utf-8').read()
    assert s.count('<script>') == 1 and s.count('</body>') == 1 and '</script' not in shim
    s = s.replace('<script>', '<script type="text/plain" id="ks-game">').replace(
        '</body>', '<script src="firebase-config.js"></script>\n<script>\n' + shim + '</script>\n</body>')
for f in sorted(os.listdir(os.path.join(src, 'parts'))):
    if f.endswith('.js'):
        tag = '/*' + f[:-3].upper().replace('_', '') + '*/'
        assert s.count(tag) == 1, tag
        s = s.replace(tag, open(os.path.join(src, 'parts', f), encoding='utf-8').read())
open(out, 'w', encoding='utf-8').write(s)
print('built', out, len(s), 'bytes')
