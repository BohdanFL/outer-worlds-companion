import { useState, type FormEvent } from 'react';
import { Database, KeyRound, Settings, ShieldOff, X } from 'lucide-react';
import { hashPin } from '../../services/firebase/pin';

interface GmSettingsModalProps {
  isOpen: boolean;
  hasPin: boolean;
  onSavePinHash: (hash: string | null) => Promise<void>;
  onSeedCharacters: () => Promise<number>;
  onClose: () => void;
}

export function GmSettingsModal({
  isOpen,
  hasPin,
  onSavePinHash,
  onSeedCharacters,
  onClose,
}: GmSettingsModalProps) {
  const [pin, setPin] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const handleSetPin = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = pin.trim();
    if (cleaned.length < 4) {
      setMessage('PIN-код має містити щонайменше 4 цифри.');
      return;
    }
    setBusy(true);
    try {
      const hash = await hashPin(cleaned);
      await onSavePinHash(hash);
      setPin('');
      setMessage('PIN-код ведучого збережено.');
    } finally {
      setBusy(false);
    }
  };

  const handleDisablePin = async () => {
    setBusy(true);
    try {
      await onSavePinHash(null);
      setMessage('PIN-код ведучого вимкнено.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeed = async () => {
    setBusy(true);
    try {
      const count = await onSeedCharacters();
      setMessage(
        count > 0
          ? `Додано стартових анкет: ${count} (Гріша Ковшовий / Волтер Ватт).`
          : 'Усі стартові анкети вже присутні в базі.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
      <div className="w-full max-w-md rounded border-2 border-[#1b1a17] bg-[#faf7f0] p-5 font-mono shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-[#1b1a17]/20 pb-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide">
            <Settings className="h-5 w-5 text-[#1e4e5f]" />
            Налаштування Ведучого
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 hover:bg-black/10"
            aria-label="Закрити"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 text-xs">
          <form onSubmit={handleSetPin} className="space-y-2.5">
            <label className="flex items-center gap-1.5 font-bold uppercase">
              <KeyRound className="h-4 w-4 text-[#1e4e5f]" />
              PIN-код для панелі GM ({hasPin ? 'УВІМКНЕНО' : 'ВИМКНЕНО'})
            </label>
            <div className="flex gap-2">
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Новий PIN (4+ цифри)"
                className="flex-1 rounded border border-[#1b1a17]/40 bg-white px-3 py-1.5"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded bg-[#1e2629] px-3 py-1.5 font-bold text-[#e8a317] hover:bg-[#2a363b] disabled:opacity-50"
              >
                Зберегти
              </button>
            </div>

            {hasPin && (
              <button
                type="button"
                disabled={busy}
                onClick={handleDisablePin}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-800 underline hover:text-red-950"
              >
                <ShieldOff className="h-3.5 w-3.5" />
                Вимкнути PIN-захист
              </button>
            )}
          </form>

          <div className="border-t border-[#1b1a17]/20 pt-4">
            <p className="mb-2 font-bold uppercase">Стартові анкети кампанії</p>
            <button
              type="button"
              disabled={busy}
              onClick={handleSeed}
              className="inline-flex w-full items-center justify-center gap-2 rounded border border-[#1b1a17]/40 bg-white px-3 py-2 font-semibold hover:bg-[#f2e8d5] disabled:opacity-50"
            >
              <Database className="h-4 w-4 text-[#1e4e5f]" />
              Додати стартових персонажів (Гріша та Волтер)
            </button>
          </div>

          {message && (
            <p className="rounded border border-emerald-400 bg-emerald-50 px-3 py-2 font-semibold text-emerald-950">
              {message}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
