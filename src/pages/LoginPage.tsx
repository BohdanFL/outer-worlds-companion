import { useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import { HalcyonStamp, OuterWorldsLogo } from '../components/sheet/HalcyonStamps';
import { loginWithPartyPassword } from '../services/firebase/auth';
import { isFirebaseConfigured } from '../services/firebase/config';

export function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await loginWithPartyPassword(password);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Помилка авторизації.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#e5ddd0] p-4">
      <div className="paper-card relative w-full max-w-md overflow-hidden rounded border-2 border-[#1b1a17] p-6 shadow-2xl sm:p-8">
        <div className="mb-4 flex flex-col items-center text-center">
          <OuterWorldsLogo className="w-52" />
          <div className="mt-2 inline-block border-y border-[#1b1a17]/30 px-4 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#1e4e5f]">
            Система обліку кадрів Halcyon
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4 font-mono">
          <div>
            <label
              htmlFor="party-password"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1b1a17]"
            >
              <Lock className="h-3.5 w-3.5 text-[#1e4e5f]" />
              Спільний пароль компанії
            </label>
            <input
              id="party-password"
              type="password"
              autoFocus
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                isFirebaseConfigured
                  ? 'Введіть пароль доступу...'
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
            {loading ? 'Авторизація...' : 'Увійти до архіву Halcyon'}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-[#1b1a17]/15 pt-4">
          <p className="font-mono text-[10px] leading-relaxed text-[#1b1a17]/60">
            Сесія зберігається автоматично.
            <br />
            Рада Колонії схвалює вашу працю.
          </p>
          <HalcyonStamp className="h-16 w-16 shrink-0" />
        </div>
      </div>
    </div>
  );
}
