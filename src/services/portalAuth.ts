/**
 * Student Portal authentication.
 *
 * Login path, in order:
 * 1. Firebase Auth — email/password (create account / sign in) using the
 *    same Firebase project already configured for Google Chat
 *    (firebase-applet-config.json, project gen-lang-client-0843424946).
 *    The Email/Password provider is enabled in the Firebase console
 *    (Authentication → Sign-in method → Email/Password).
 * 2. Firebase Auth — Google sign-in (same provider already used by
 *    GoogleChatHub, so this path works today).
 *
 * There is no name+email preview sign-in: every login goes through
 * Firebase. The signed-in session is cached in localStorage on this
 * device so the portal remembers the student between visits.
 *
 * No secrets are added here — the Firebase web config is the public
 * client config already committed in firebase-applet-config.json.
 */
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export interface PortalStudent {
  name: string;
  email: string;
  /** 'firebase' when signed in with a real Firebase account, 'local' for preview sign-in. */
  method: 'firebase' | 'local';
  uid?: string;
}

const SESSION_KEY = 'pp_portal_session_v1';

function saveLocalSession(student: PortalStudent): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(student));
  } catch {
    /* storage unavailable (private mode) — session lasts for this tab only */
  }
}

export function loadLocalSession(): PortalStudent | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PortalStudent;
    if (parsed && typeof parsed.name === 'string' && typeof parsed.email === 'string') {
      return { ...parsed, method: 'firebase' };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearLocalSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

export async function firebaseSignInWithGoogle(): Promise<PortalStudent> {
  const result = await signInWithPopup(auth, googleProvider);
  const student: PortalStudent = {
    name: result.user.displayName || result.user.email || 'Student',
    email: (result.user.email || '').toLowerCase(),
    method: 'firebase',
    uid: result.user.uid,
  };
  saveLocalSession(student);
  return student;
}

export type EmailPasswordResult =
  | { ok: true; student: PortalStudent }
  | { ok: false; code: 'provider-not-enabled' | 'invalid-credentials' | 'email-in-use' | 'unknown'; message: string };

function mapAuthError(code: string): EmailPasswordResult {
  if (code === 'auth/operation-not-allowed') {
    return {
      ok: false,
      code: 'provider-not-enabled',
      message: 'Email/password sign-in is not enabled in this Firebase project yet. Enable it under Authentication → Sign-in method in the Firebase console.',
    };
  }
  if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
    return { ok: false, code: 'invalid-credentials', message: 'That email and password do not match an account. Check them and try again, or create an account.' };
  }
  if (code === 'auth/email-already-in-use') {
    return { ok: false, code: 'email-in-use', message: 'An account already exists for this email. Sign in with it instead.' };
  }
  if (code === 'auth/weak-password') {
    return { ok: false, code: 'unknown', message: 'Choose a stronger password (at least 6 characters).' };
  }
  return { ok: false, code: 'unknown', message: `Sign-in failed (${code}).` };
}

export async function firebaseSignInWithEmail(email: string, password: string): Promise<EmailPasswordResult> {
  try {
    const result = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
    const student: PortalStudent = {
      name: result.user.displayName || result.user.email || 'Student',
      email: (result.user.email || '').toLowerCase(),
      method: 'firebase',
      uid: result.user.uid,
    };
    saveLocalSession(student);
    return { ok: true, student };
  } catch (err) {
    const code = (err as { code?: string }).code || '';
    return mapAuthError(code);
  }
}

export async function firebaseCreateAccount(name: string, email: string, password: string): Promise<EmailPasswordResult> {
  try {
    const result = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
    if (name.trim()) {
      await updateProfile(result.user, { displayName: name.trim() }).catch(() => undefined);
    }
    const student: PortalStudent = {
      name: name.trim(),
      email: (result.user.email || '').toLowerCase(),
      method: 'firebase',
      uid: result.user.uid,
    };
    saveLocalSession(student);
    return { ok: true, student };
  } catch (err) {
    const code = (err as { code?: string }).code || '';
    return mapAuthError(code);
  }
}

export async function portalSignOut(): Promise<void> {
  clearLocalSession();
  try {
    await signOut(auth);
  } catch {
    /* already signed out */
  }
}

/** Observe Firebase auth state (used to restore a Firebase session on load). */
export function onFirebaseAuthChange(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}
