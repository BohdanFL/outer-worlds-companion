import { useState, type FormEvent } from 'react';
import { KeyRound, X } from 'lucide-react';
import { loginWithGmPassword } from '../../services/firebase/auth';
import { verifyPin } from '../../services/firebase/pin';

interface GmPinModalProps {
  isOpen: boolean;
  authMode: 'firebase-password' | 'local-pin';
  expectedHash?: string | null;
  onSuccess: () => void;
  onClose: () => void;
}

export function GmPinModal({
  isOpen,
  authMode,
  expectedHash,
  onSuccess,
  onClose,
}: GmPinModalProps) {
  const [secret, setSecret] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  if (!isOpen) return null;

  const isPasswordMode = authMode === 'firebase-password';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setChecking(true);
    try {
      if (isPasswordMode) {
        await loginWithGmPassword(secret);
        setSecret('');
        onSuccess();
      } else if (expectedHash) {
        const ok = await verifyPin(secret, expectedHash);
        if (ok) {
          setSecret('');
          onSuccess();
        } else {
          setError('Невірний PIN-код Генерального директора.');
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Не вдалося підтвердити доступ GM.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
      <div className="w-full max-w-sm rounded border-2 border-[#1b1a17] bg-[#faf7f0] p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-[#1b1a17]/20 pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#1e4e5f]" />
            <h2 className="font-display text-lg font-bold uppercase tracking-wide">
              Доступ Генерального директора
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 hover:bg-black/10"
            aria-label="Закрити"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 font-mono">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-[#1b1a17]/75">
              {isPasswordMode ? 'Введіть пароль Генерального директора' : 'Введіть 4-значний PIN-код'}
            </label>
            <input
              type="password"
              inputMode={isPasswordMode ? 'text' : 'numeric'}
              maxLength={isPasswordMode ? undefined : 6}
              autoFocus
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder={isPasswordMode ? 'Пароль доступу GM...' : '••••'}
              className={
                isPasswordMode
                  ? 'w-full rounded border-2 border-[#1b1a17] bg-white px-3 py-2 text-sm focus:border-[#1e4e5f] focus:outline-none'
                  : 'w-full rounded border-2 border-[#1b1a17] bg-white px-3 py-2 text-center text-xl tracking-[0.5em] focus:border-[#1e4e5f] focus:outline-none'
              }
            />
          </div>

          {error && (
            <p className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-[#1b1a17]/30 px-3 py-1.5 text-xs font-semibold hover:bg-black/5"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={checking || secret.trim().length === 0}
              className="rounded bg-[#1e2629] px-4 py-1.5 text-xs font-semibold text-[#e8a317] transition hover:bg-[#2a363b] disabled:opacity-50"
            >
              {checking ? 'Перевірка...' : 'Увійти як GM'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
