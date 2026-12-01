import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';

const required = ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID'] as const;
const missing = required.filter((key) => !String(import.meta.env[key] || '').trim());

export const isFirebaseConfigured = missing.length === 0;

if (!isFirebaseConfigured) {
  console.warn(`Firebase client configuration is incomplete: ${missing.join(', ')}`);
}

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let provider: GoogleAuthProvider | null = null;

if (isFirebaseConfigured) {
  try {
    app =
      getApps()[0] ||
      initializeApp({
        apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
        authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
        appId: import.meta.env.VITE_FIREBASE_APP_ID,
        messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      });
    auth = getAuth(app);
    provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
  } catch (err) {
    console.warn('Firebase client initialization skipped:', err);
    auth = null;
    provider = null;
  }
}

export const firebaseAuth = auth;
export const googleProvider = provider;
