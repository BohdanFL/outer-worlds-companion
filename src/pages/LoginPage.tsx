import { useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Crown, Lock, Mail, Users } from 'lucide-react';
import { HalcyonStamp, OuterWorldsLogo } from '../components/sheet/HalcyonStamps';
import {
  loginWithDeveloperAccount,
  loginWithGmPassword,
  loginWithPartyPassword,
} from '../services/firebase/auth';
import { DEV_EMAIL, isFirebaseConfigured } from '../services/firebase/config';

type LoginMode = 'party' | 'gm' | 'dev';

interface LoginPageProps {
  onGmLoginSuccess?: () => void;
}

function getInitialLoginMode(): LoginMode {
  try {
    return new URLSearchParams(window.location.search).get('dev') === '1'
      ? 'dev'
      : 'party';
  } catch {
    return 'party';
  }
}

const DEV_TAP_TARGET = 5;
const DEV_TAP_WINDOW_MS = 1500;

export function LoginPage({ onGmLoginSuccess }: LoginPageProps) {
  const [loginMode, setLoginMode] = useState<LoginMode>(getInitialLoginMode);
  const [devEmail, setDevEmail] = useState<string>(DEV_EMAIL);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const stampTapRef = useRef<{ count: number; lastTapAt: number }>({
    count: 0,
    lastTapAt: 0,
  });

  const switchMode = (next: LoginMode) => {
    setLoginMode(next);
    setPassword('');
    setError(null);
  };

  const handleStampTap = () => {
    if (loginMode === 'dev') return;
    const now = Date.now();
    const withinWindow = now - stampTapRef.current.lastTapAt <= DEV_TAP_WINDOW_MS;
    const nextCount = withinWindow ? stampTapRef.current.count + 1 : 1;

    if (nextCount >= DEV_TAP_TARGET) {
      stampTapRef.current = { count: 0, lastTapAt: 0 };
      switchMode('dev');
    } else {
      stampTapRef.current = { count: nextCount, lastTapAt: now };
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (loginMode === 'dev') {
        await loginWithDeveloperAccount(devEmail, password);
      } else if (loginMode === 'gm') {
        await loginWithGmPassword(password);
        onGmLoginSuccess?.();
      } else {
        await loginWithPartyPassword(password);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Помилка авторизації.');
    } finally {
      setLoading(false);
    }
  };

  const isDevMode = loginMode === 'dev';
  const isGmMode = loginMode === 'gm';

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#e5ddd0] p-4">
      <div className="paper-card relative w-full max-w-md overflow-hidden rounded border-2 border-[#1b1a17] p-6 shadow-2xl sm:p-8">
        <div className="mb-4 flex flex-col items-center text-center">
          <OuterWorldsLogo className="w-52" />
          <div className="mt-2 inline-block border-y border-[#1b1a17]/30 px-4 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#1e4e5f]">
            {isDevMode
              ? 'Термінал розробника Halcyon'
              : isGmMode
                ? 'Термінал Генерального директора'
                : 'Система обліку кадрів Halcyon'}
          </div>
        </div>

        {!isDevMode && (
          <div
            role="tablist"
            aria-label="Тип входу"
            className="mt-5 grid grid-cols-2 gap-1 rounded border-2 border-[#1b1a17] bg-[#f2e8d5] p-1 font-mono text-xs font-bold"
          >
            <button
              type="button"
              role="tab"
              aria-selected={loginMode === 'party'}
              onClick={() => switchMode('party')}
              className={`inline-flex items-center justify-center gap-1.5 rounded px-3 py-2 transition ${
                loginMode === 'party'
                  ? 'bg-[#1e2629] text-[#e8a317] shadow-sm'
                  : 'text-[#1b1a17]/75 hover:bg-white/70'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Гравці
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={loginMode === 'gm'}
              onClick={() => switchMode('gm')}
              className={`inline-flex items-center justify-center gap-1.5 rounded px-3 py-2 transition ${
                loginMode === 'gm'
                  ? 'bg-[#1e2629] text-[#e8a317] shadow-sm'
                  : 'text-[#1b1a17]/75 hover:bg-white/70'
              }`}
            >
              <Crown className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Генеральний директор</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4 font-mono">
          {isDevMode && (
            <div>
              <label
                htmlFor="dev-email"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1b1a17]"
              >
                <Mail className="h-3.5 w-3.5 text-[#1e4e5f]" />
                Email розробника
              </label>
              <input
                id="dev-email"
                type="email"
                autoFocus={!devEmail}
                autoComplete="username"
                value={devEmail}
                onChange={(e) => setDevEmail(e.target.value)}
                placeholder="dev@outer-worlds.local"
                className="w-full rounded border-2 border-[#1b1a17] bg-white px-3.5 py-2.5 text-sm focus:border-[#1e4e5f] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="party-password"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1b1a17]"
            >
              {isGmMode ? (
                <Crown className="h-3.5 w-3.5 text-[#1e4e5f]" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-[#1e4e5f]" />
              )}
              {isDevMode
                ? 'Пароль розробника'
                : isGmMode
                  ? 'Пароль Генерального директора'
                  : 'Спільний пароль компанії'}
            </label>
            <input
              id="party-password"
              type="password"
              autoFocus={!isDevMode || Boolean(devEmail)}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                isFirebaseConfigured
                  ? isDevMode
                    ? 'Введіть пароль розробника...'
                    : isGmMode
                      ? 'Введіть пароль Генерального директора...'
                      : 'Введіть пароль доступу...'
                  : 'Будь-який пароль (локальний режим)'
              }
              className="w-full rounded border-2 border-[#1b1a17] bg-white px-3.5 py-2.5 text-sm focus:border-[#1e4e5f] focus:outline-none"
            />
          </div>

          {!isFirebaseConfigured && (
            <div className="rounded border border-amber-700/35 bg-amber-50 p-2.5 text-[11px] text-amber-950">
              <strong>Локальний режим розробки:</strong> конфігурацію Firebase ще не додано в{' '}
              <code>.env.local</code>. Введіть будь-який пароль, щоб переглянути та протестувати
              додаток локально.
            </div>
          )}

          {error && (
            <div className="rounded border border-red-400 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded border-2 border-[#1b1a17] bg-[#1e2629] px-4 py-3 font-display text-base font-bold uppercase tracking-widest text-[#e8a317] shadow transition hover:bg-[#2a363b] disabled:opacity-60"
          >
            {loading
              ? 'Авторизація...'
              : isDevMode
                ? 'Увійти як розробник'
                : isGmMode
                  ? 'Увійти як Генеральний директор'
                  : 'Увійти до архіву Halcyon'}
          </button>

          {isDevMode && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => switchMode('party')}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1e4e5f]/80 underline-offset-2 transition hover:text-[#1e4e5f] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Звичайний вхід компанії
              </button>
            </div>
          )}
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-[#1b1a17]/15 pt-4">
          <p className="font-mono text-[10px] leading-relaxed text-[#1b1a17]/60">
            Сесія зберігається автоматично.
            <br />
            Рада Колонії схвалює вашу працю.
          </p>
          <span onClick={handleStampTap} className="shrink-0 select-none">
            <HalcyonStamp className="h-16 w-16" />
          </span>
        </div>
      </div>
    </div>
  );
}
