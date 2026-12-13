# Put Knight Shift online with Firebase

With Firebase the website gets Google sign-in, saves in the cloud and other knights in the world. It fits in the free Spark plan. Until you do this, `firebase-config.js` holds `null` and the website plays offline as before.

1. Go to <https://console.firebase.google.com>, click **Create a project**, name it (for example `knight-shift`). Google Analytics is not needed.
2. **Build > Authentication > Get started > Sign-in method > Google**: turn it on, pick your support email, **Save**.
3. **Authentication > Settings > Authorized domains > Add domain**: `knightshiftdev-lab.github.io`.
4. **Build > Firestore Database > Create database**: pick a location near your players (for example `eur3`), start in **production mode**. Open the **Rules** tab, replace everything with the contents of `firestore.rules`, **Publish**.
5. **Build > Realtime Database > Create database**: pick a location (for example Belgium, `europe-west1`), start in **locked mode**. Open the **Rules** tab, replace everything with the contents of `database.rules.json`, **Publish**.
6. **Project settings** (the gear) **> General > Your apps > Web** (`</>`): register an app called `Knight Shift` (no Firebase Hosting). Copy the `firebaseConfig` values it shows. Check that they include `databaseURL`; if not, copy the URL at the top of **Realtime Database > Data** (it looks like `https://knight-shift-default-rtdb.europe-west1.firebasedatabase.app`).
7. In `firebase-config.js`, replace `null` with those values, as the comment in the file shows. Commit and push.
8. Open <https://knightshiftdev-lab.github.io/game/>, click **Sign in with Google**, and play. Open it on a second device or in a private window with another account to see a second knight.

The values in `firebase-config.js` are not secret: every visitor's browser gets them. The rules decide who may read and write what. When you change `firestore.rules` or `database.rules.json` later, paste and publish them again in the console.

Good to know:

- **Phones** sign in by going to Google and back. Some phone browsers block that when the sign-in domain (`…firebaseapp.com`) is not the site's own domain; the game then says "Sign-in did not come back" and the second try uses a popup, which works.
- **Free limits** (Spark): Firestore 50,000 reads and 20,000 writes a day; Realtime Database 100 players at once and 10 GB downloaded a month. A handful of knights playing a few hours a day stays well inside. **Usage and billing** in the console shows where you are.
- **Rebuilding**: `python3 build.py` builds the website `index.html` (with the sign-in); `python3 build.py --plain` builds the game alone, as a Claude artifact runs it. `python3 tests/web_test.py` tests the website build against a fake Firebase.
