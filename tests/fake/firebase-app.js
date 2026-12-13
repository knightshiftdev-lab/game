// Fake Firebase for tests/web_test.py: served at the gstatic URLs. State lives in Python behind window.__fb(op, uid, ...args).
export const initializeApp = options => ({ options });
