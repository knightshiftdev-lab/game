"""Build index.html from src/src.html and the parts in src/parts/: python3 build.py"""
import os
here = os.path.dirname(os.path.abspath(__file__))
s = open(os.path.join(here, 'src', 'src.html'), encoding='utf-8').read()
for tag, f in (('/*PLACES*/', 'places.js'), ('/*WORLD*/', 'world.js'), ('/*SPRITES*/', 'sprites.js'), ('/*PLACESART*/', 'places_art.js'),
               ('/*ACTORS*/', 'actors.js'), ('/*MONSTERS*/', 'monsters.js'), ('/*INTERIOR*/', 'interior.js'), ('/*AUDIO*/', 'audio.js')):
    assert s.count(tag) == 1, tag
    s = s.replace(tag, open(os.path.join(here, 'src', 'parts', f), encoding='utf-8').read())
open(os.path.join(here, 'index.html'), 'w', encoding='utf-8').write(s)
print('built', len(s), 'bytes')
