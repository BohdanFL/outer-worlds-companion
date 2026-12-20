import { useEffect, useState } from 'react';
import { EyeOff, Flag, X } from 'lucide-react';
import type { FactionDef } from '../../domain/types';

interface FactionFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialFaction?: FactionDef;
  onSave: (payload: {
    id?: string;
    name: string;
    description?: string;
    hiddenFromPlayers: boolean;
  }) => Promise<void>;
  onClose: () => void;
}

export function FactionFormModal({
  isOpen,
  mode,
  initialFaction,
  onSave,
  onClose,
}: FactionFormModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [hiddenFromPlayers, setHiddenFromPlayers] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialFaction) {
      setName(initialFaction.name);
      setDescription(initialFaction.description ?? '');
      setHiddenFromPlayers(Boolean(initialFaction.hiddenFromPlayers));
    } else {
      setName('');
      setDescription('');
      setHiddenFromPlayers(false);
    }
  }, [isOpen, mode, initialFaction]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      await onSave({
        id: initialFaction?.id,
        name: trimmed,
        description: description.trim() || undefined,
        hiddenFromPlayers,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#16232e]/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="paper-card w-full max-w-md overflow-hidden rounded-sm border-2 border-[#1b1a17] shadow-2xl">
        <div className="flex items-center justify-between border-b-2 border-[#1b1a17] bg-[#1e2629] px-4 py-3 text-[#faf7f0]">
          <h2 className="flex items-center gap-2 font-display text-base font-bold uppercase tracking-wider text-[#e8a317]">
            <Flag className="h-4 w-4" />
            {mode === 'create' ? 'Нова фракція' : 'Редагувати фракцію'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#faf7f0]/75 hover:bg-white/10 hover:text-white"
            aria-label="Закрити"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-4 font-mono text-xs">
          <div>
            <label className="mb-1 block font-bold uppercase tracking-wide text-[#1b1a17]">
              Назва фракції *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Напр.: Рада Гальціону, Дезертири, Іконокласти..."
              className="w-full rounded border-2 border-[#1b1a17]/40 bg-white px-3 py-2 text-sm text-[#1b1a17] outline-none focus:border-[#1e4e5f]"
            />
          </div>

          <div>
            <label className="mb-1 block font-bold uppercase tracking-wide text-[#1b1a17]">
              Короткий опис / примітка
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Хто вони або де їх зустріла партія (необов’язково)"
              className="w-full resize-none rounded border-2 border-[#1b1a17]/40 bg-white px-3 py-2 text-xs text-[#1b1a17] outline-none focus:border-[#1e4e5f]"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded border border-[#1b1a17]/20 bg-[#f2e8d5]/70 p-2.5">
            <input
              type="checkbox"
              checked={hiddenFromPlayers}
              onChange={(e) => setHiddenFromPlayers(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#1e4e5f]"
            />
            <div>
              <div className="flex items-center gap-1.5 font-bold text-[#1b1a17]">
                <EyeOff className="h-3.5 w-3.5 text-[#1e4e5f]" />
                Прихована від гравців
              </div>
              <p className="mt-0.5 text-[11px] text-[#1b1a17]/70">
                Фракцію бачитиме лише GM. Зручно вести облік, поки партія ще не знає про неї.
              </p>
            </div>
          </label>

          <div className="flex justify-end gap-2 border-t border-[#1b1a17]/15 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-[#1b1a17]/30 bg-white px-3.5 py-2 font-bold text-[#1b1a17] hover:bg-[#f2e8d5]"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="rounded border-2 border-[#1b1a17] bg-[#e8a317] px-4 py-2 font-display text-sm font-bold uppercase tracking-wider text-[#1b1a17] shadow hover:bg-[#f5b935] disabled:opacity-50"
            >
              {saving ? 'Збереження...' : mode === 'create' ? 'Створити' : 'Зберегти'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
