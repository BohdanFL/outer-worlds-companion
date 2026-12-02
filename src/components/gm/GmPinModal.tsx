import { useState, type FormEvent } from 'react';
import { KeyRound, X } from 'lucide-react';
import { verifyPin } from '../../services/firebase/pin';

interface GmPinModalProps {
  isOpen: boolean;
  expectedHash: string;
  onSuccess: () => void;
  onClose: () => void;
}

export function GmPinModal({
  isOpen,
  expectedHash,
  onSuccess,
  onClose,
}: GmPinModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setChecking(true);
    try {
      const ok = await verifyPin(pin, expectedHash);
      if (ok) {
        setPin('');
        onSuccess();
      } else {
        setError('Невірний PIN-код ведучого.');
      }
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
              Доступ Ведучого (GM)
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
              Введіть 4-значний PIN-код
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••"
              className="w-full rounded border-2 border-[#1b1a17] bg-white px-3 py-2 text-center text-xl tracking-[0.5em] focus:border-[#1e4e5f] focus:outline-none"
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
              disabled={checking || pin.trim().length === 0}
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
