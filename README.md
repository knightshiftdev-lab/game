# Knight Shift

A medieval pixel-art browser game about the night shift of an old watch. Light the lamps, hold the night.

Everything is drawn and played in code in a single HTML file: no images, no sound files, no libraries. The graphics are drawn with canvas rectangles and the music and sound effects are made by the browser while you play. The whole game is about 700 KB.

## Play

Open `index.html` in a browser. Arrow keys or WASD to walk, E to use, Q to roll, M for the map, K for your knight, U for full screen. On a phone it has a joystick and tabs.

Multiplayer (chat, other knights, shared Raid Night) works when the game runs as a Claude artifact, and on the website once Firebase is set up (see `SETUP-FIREBASE.md`): sign in with Google to save your knight in the cloud and see other knights. Played offline, you play alone and your progress saves in the browser.

## Install it as an app

The website can be installed, so Knight Shift gets its own icon and opens full screen without the browser bars. It is the same game and the same save.

- **Android (Chrome):** open the website and tap **Install the game** on the sign-in or title screen, or the browser menu and then "Install app" / "Add to Home screen".
- **Desktop Chrome or Edge:** click **Install the game**, or the install icon at the right end of the address bar.
- **iPhone or iPad (Safari):** tap the Share button, then **Add to Home Screen**.

The installed game always asks the server for the newest version first; when one arrives while you play, it says so and offers **Reload**. Without a connection it still opens, and **Play offline** plays the knight saved on that device, never the one in the cloud. The pieces: `manifest.webmanifest`, `sw.js`, `web/pwa.js`, `icons/` (drawn from the game's knight by `python3 tools/make_icons.py`) and the head tags `build.py` adds.

## What is in it (v0.17)

- A 1600×1200-tile world in 14 regions, with day and night, weather and the Shift Hour at dusk
- Four chapters of story: the Night Shift, Raid Night with the Hush Wyrm, the Undercroft under the village well, and The Long Watch
- 9 outposts with keepers, shops and side jobs, 54 places to discover, 5 landmarks and travellers on the roads
- Bosses with their own lairs, a procedural dungeon, fishing, mining, woodcutting, houses to build and a market
- 16 skills; fish, ore and tree kinds with a Fish Book; Smithing and Cooking at the smith and the cooking fires
- v0.17: living water with reflections, ground detail, ash, swamp mist and sun rays (Low detail in the Knight box for slow devices)

Saves are version 5 since v0.17. Older saves load as before and are written as version 5; an older page does not load a version 5 save.

## Source

`src/src.html` is the game with slots like `/*WORLD*/`; `src/parts/*.js` hold the world, art, monsters, interiors, audio and the places data. `python3 build.py` puts them together into `index.html` for the website, with the Google sign-in from `web/net-firebase.js` and `firebase-config.js`; `python3 build.py --plain` builds the game alone.

The game is built with Claude, and the comments on the YouTube channel Knight Shift (@knightshiftdev) help decide what comes next.
