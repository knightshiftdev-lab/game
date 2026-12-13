// Firebase for the website (see SETUP-FIREBASE.md). null: no sign-in, the game plays offline and saves in this browser.
// To go online, replace null with the config of your Firebase web app (Project settings > General > Your apps), for example:
// window.KS_FIREBASE = {
//   apiKey: "AIza...",
//   authDomain: "your-project.firebaseapp.com",
//   databaseURL: "https://your-project-default-rtdb.europe-west1.firebasedatabase.app",
//   projectId: "your-project",
//   storageBucket: "your-project.firebasestorage.app",
//   messagingSenderId: "123456789012",
//   appId: "1:123456789012:web:abc123"
// };
// These values are not secret: every visitor's browser gets them. The rules files keep the data safe.
window.KS_FIREBASE = null;
