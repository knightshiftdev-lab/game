// Fake Google auth: window.__FAKE_GOOGLE = {uid, displayName} is the account Google "returns". Signed-in state persists in localStorage.
const KEY = 'fake-auth', red = sessionStorage.getItem('fake-redirect');
let current = JSON.parse(localStorage.getItem(KEY) || 'null');
if (red) { sessionStorage.removeItem('fake-redirect'); current = JSON.parse(red); localStorage.setItem(KEY, red) }
globalThis.__fakeUid = () => current && current.uid;
const google = how => { const g = window.__FAKE_GOOGLE; if (!g) throw Object.assign(new Error('closed'), { code: 'auth/popup-closed-by-user' }); sessionStorage.setItem('fake-how', how); return { ...g } };
export class GoogleAuthProvider {}
export const getAuth = () => ({ get currentUser() { return current }, authStateReady: async () => {} });
export const getRedirectResult = async () => red ? { user: current } : null;
export const signInWithPopup = async () => { current = google('popup'); localStorage.setItem(KEY, JSON.stringify(current)); return { user: current } };
export const signInWithRedirect = async () => { sessionStorage.setItem('fake-redirect', JSON.stringify(google('redirect'))); location.reload(); await new Promise(() => {}) };
export const signOut = async () => { current = null; localStorage.removeItem(KEY) };
