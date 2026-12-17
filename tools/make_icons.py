"""Draw the app icons from the game's own knight sprite: python3 tools/make_icons.py   (needs playwright and Pillow; run again when the knight changes)
Builds the game alone into a temp folder, lets its knight() paint once while every fillRect is written down, and repaints those rectangles
with Pillow at whole-number scales, so every icon is pixel-crisp. Writes icons/*.png. No image comes from anywhere else."""
import os, re, subprocess, sys, tempfile
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tmp = os.path.join(tempfile.mkdtemp(), 'plain.html')
subprocess.run([sys.executable, os.path.join(ROOT, 'build.py'), '--plain', os.path.join(ROOT, 'src'), tmp], check=True, stdout=subprocess.DEVNULL)
s = open(tmp, encoding='utf-8').read()
assert s.count('window.KS={') == 1, 'the game no longer sets window.KS={ : hand knight and ctx out another way'
open(tmp, 'w', encoding='utf-8').write(s.replace('window.KS={', 'window.__k=[knight,ctx];window.KS={'))  # the game's script is a block, so this copy hands the two out

with sync_playwright() as p:
    br = p.chromium.launch()
    pg = br.new_page()
    pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    pg.goto('file://' + tmp + '#play')
    pg.wait_for_function('window.KS&&KS.S')
    rects = pg.evaluate('''()=>{const [knight,ctx]=window.__k,out=[],f=ctx.fillRect,t=ctx.getTransform();
      // the knight as the game draws it standing, facing us, with a parchment tabard (the page's --ink)
      ctx.setTransform(1,0,0,1,0,0);ctx.fillRect=(x,y,w,h)=>out.push([x,y,w,h,ctx.fillStyle]);
      try{knight(0,0,'down',0,'#efe6cc',0,0,0,null,1)}finally{ctx.fillRect=f;ctx.setTransform(t)}
      return out}''')
    br.close()


def rgba(c):
    if c.startswith('#'):
        return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
    v = [float(n) for n in re.findall(r'[\d.]+', c)]
    return (int(v[0]), int(v[1]), int(v[2]), round(255 * (v[3] if len(v) > 3 else 1)))


rects = [(x, y, w, h, rgba(c)) for x, y, w, h, c in rects if w > 0 and h > 0]
X0, Y0 = min(r[0] for r in rects), min(r[1] for r in rects)
W, H = max(r[0] + r[2] for r in rects) - X0, max(r[1] + r[3] for r in rects) - Y0
BG, LINE, GOLD = (0x14, 0x10, 0x0b, 255), (0x8a, 0x5a, 0x2b, 255), (0xf5, 0xb9, 0x42, 255)  # the page's --bg, --line and --gold


def icon(name, size, u, frame=0, bg=BG, rows=None):  # u: screen pixels per sprite pixel; frame: border width in sprite pixels; rows: only the top rows (favicon)
    im = Image.new('RGBA', (size, size), bg)
    d = ImageDraw.Draw(im)
    if frame:
        d.rectangle([0, 0, size - 1, size - 1], LINE)
        d.rectangle([frame * u, frame * u, size - 1 - frame * u, size - 1 - frame * u], GOLD)
        d.rectangle([(frame + 1) * u, (frame + 1) * u, size - 1 - (frame + 1) * u, size - 1 - (frame + 1) * u], bg)
    h = rows or H
    ox, oy = (size - W * u) // 2, (size - h * u) // 2
    for x, y, w, hh, c in rects:
        if y - Y0 < h:
            y2 = min(y + hh, Y0 + h)
            im.alpha_composite(Image.new('RGBA', (w * u, (y2 - y) * u), c), (ox + (x - X0) * u, oy + (y - Y0) * u))  # blends the see-through shadow
    im.save(os.path.join(ROOT, 'icons', name))
    print(name, im.size)


print('knight sprite', W, 'x', H, len(rects), 'rectangles')
icon('icon-192.png', 192, 6, 1)
icon('icon-512.png', 512, 16, 1)
icon('icon-maskable-512.png', 512, 11)  # the knight's diagonal stays inside the middle 80 % that any mask keeps
icon('apple-touch-icon.png', 180, 6)
icon('favicon.png', 32, 2, bg=(0, 0, 0, 0), rows=16)
