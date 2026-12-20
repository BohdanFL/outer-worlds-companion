import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  auth,
  DEV_EMAIL,
  GM_EMAIL,
  isFirebaseConfigured,
  PARTY_EMAIL,
} from './config';

const LOCAL_AUTH_KEY = 'ow_local_auth_v1';
const LOCAL_AUTH_EVENT = 'ow-local-auth-change';

export interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  isDemoMode: boolean;
  isGmAccount: boolean;
  isDeveloper: boolean;
  userEmail: string | null;
}

export function resolveIsGmEmail(
  email: string | null | undefined,
  gmEmail: string = GM_EMAIL,
): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const normalizedGm = gmEmail.trim().toLowerCase();
  if (!normalized || !normalizedGm) return false;
  return normalized === normalizedGm;
}

export function resolveIsDeveloperEmail(
  email: string | null | undefined,
  partyEmail: string = PARTY_EMAIL,
  devEmail: string = DEV_EMAIL,
  gmEmail: string = GM_EMAIL,
): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  if (resolveIsGmEmail(normalized, gmEmail)) return false;

  const normalizedDev = devEmail.trim().toLowerCase();
  if (normalizedDev) {
    return normalized === normalizedDev;
  }

  return normalized !== partyEmail.trim().toLowerCase();
}

export function isCurrentUserDeveloper(): boolean {
  if (!isFirebaseConfigured || !auth) {
    try {
      return localStorage.getItem(LOCAL_AUTH_KEY) === 'dev';
    } catch {
      return false;
    }
  }
  return resolveIsDeveloperEmail(auth.currentUser?.email);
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

export async function loginWithGmPassword(password: string): Promise<void> {
  const trimmed = password.trim();
  if (!trimmed) {
    throw new Error('Введіть пароль Генерального директора.');
  }

  if (!isFirebaseConfigured || !auth) {
    localStorage.setItem(LOCAL_AUTH_KEY, 'gm');
    window.dispatchEvent(new Event(LOCAL_AUTH_EVENT));
    return;
  }

  try {
    await signInWithEmailAndPassword(auth, GM_EMAIL, trimmed);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      throw new Error('Невірний пароль Генерального директора.');
    }
    if (code === 'auth/too-many-requests') {
      throw new Error('Забагато спроб входу. Спробуйте за хвилину.');
    }
    throw new Error('Помилка підключення до Firebase. Перевірте інтернет.');
  }
}

export async function loginWithDeveloperAccount(
  email: string,
  password: string,
): Promise<void> {
  const trimmedEmail = email.trim();
  const trimmedPassword = password.trim();
  if (!trimmedEmail || !trimmedPassword) {
    throw new Error('Введіть email та пароль розробника.');
  }

  if (!isFirebaseConfigured || !auth) {
    localStorage.setItem(LOCAL_AUTH_KEY, 'dev');
    window.dispatchEvent(new Event(LOCAL_AUTH_EVENT));
    return;
  }

  if (!resolveIsDeveloperEmail(trimmedEmail)) {
    throw new Error('Цей email не має прав доступу розробника.');
  }

  try {
    await signInWithEmailAndPassword(auth, trimmedEmail, trimmedPassword);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found' ||
      code === 'auth/invalid-email'
    ) {
      throw new Error('Невірний email або пароль розробника.');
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
      const stored = localStorage.getItem(LOCAL_AUTH_KEY);
      const authed = stored === '1' || stored === 'gm' || stored === 'dev';
      const isDeveloper = stored === 'dev';
      const isGmAccount = stored === 'gm';
      callback({
        isAuthenticated: authed,
        isLoading: false,
        isDemoMode: true,
        isGmAccount,
        isDeveloper,
        userEmail: isDeveloper
          ? DEV_EMAIL || 'dev-local@halcyon'
          : isGmAccount
            ? GM_EMAIL
            : authed
              ? 'local-demo@halcyon'
              : null,
      });
    };
    emit();
    window.addEventListener(LOCAL_AUTH_EVENT, emit);
    return () => window.removeEventListener(LOCAL_AUTH_EVENT, emit);
  }

  return onAuthStateChanged(auth, (user: User | null) => {
    const userEmail = user?.email ?? null;
    callback({
      isAuthenticated: Boolean(user),
      isLoading: false,
      isDemoMode: false,
      isGmAccount: resolveIsGmEmail(userEmail),
      isDeveloper: resolveIsDeveloperEmail(userEmail),
      userEmail,
    });
  });
}
