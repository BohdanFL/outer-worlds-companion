import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, isFirebaseConfigured, PARTY_EMAIL } from './config';

const LOCAL_AUTH_KEY = 'ow_local_auth_v1';
const LOCAL_AUTH_EVENT = 'ow-local-auth-change';

export interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  isDemoMode: boolean;
  userEmail: string | null;
}

export async function loginWithPartyPassword(password: string): Promise<void> {
  const trimmed = password.trim();
  if (!trimmed) {
    throw new Error('Введіть пароль доступу компанії.');
  }

  if (!isFirebaseConfigured || !auth) {
    localStorage.setItem(LOCAL_AUTH_KEY, '1');
    window.dispatchEvent(new Event(LOCAL_AUTH_EVENT));
    return;
  }

  try {
    await signInWithEmailAndPassword(auth, PARTY_EMAIL, trimmed);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      throw new Error('Невірний пароль доступу до терміналу Halcyon.');
    }
    if (code === 'auth/too-many-requests') {
      throw new Error('Забагато спроб входу. Спробуйте за хвилину.');
    }
    throw new Error('Помилка підключення до Firebase. Перевірте інтернет.');
  }
}

export async function logoutParty(): Promise<void> {
  if (!isFirebaseConfigured || !auth) {
    localStorage.removeItem(LOCAL_AUTH_KEY);
    window.dispatchEvent(new Event(LOCAL_AUTH_EVENT));
    return;
  }
  await signOut(auth);
}

export function subscribeAuth(callback: (state: AuthState) => void): () => void {
  if (!isFirebaseConfigured || !auth) {
    const emit = () => {
      const authed = localStorage.getItem(LOCAL_AUTH_KEY) === '1';
      callback({
        isAuthenticated: authed,
        isLoading: false,
        isDemoMode: true,
        userEmail: authed ? 'local-demo@halcyon' : null,
      });
    };
    emit();
    window.addEventListener(LOCAL_AUTH_EVENT, emit);
    return () => window.removeEventListener(LOCAL_AUTH_EVENT, emit);
  }

  return onAuthStateChanged(auth, (user: User | null) => {
    callback({
      isAuthenticated: Boolean(user),
      isLoading: false,
      isDemoMode: false,
      userEmail: user?.email ?? null,
    });
  });
}
