import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  MAX_CUSTOM_LEVELS,
  resolveLevelSystem,
  sanitizeLevelSystem,
  suggestNextLevelThreshold,
  validateLevelSystem,
} from '../../domain/levelSystem';
import { computeCharacterStats } from '../../domain/rules';
import type { CharacterDoc, LevelSystemConfig } from '../../domain/types';

interface LevelSystemModalProps {
  isOpen: boolean;
  currentConfig?: LevelSystemConfig | null;
  characters: CharacterDoc[];
  onSave: (config: LevelSystemConfig | null) => Promise<void>;
  onClose: () => void;
}

export function LevelSystemModal({
  isOpen,
  currentConfig,
  characters,
  onSave,
  onClose,
}: LevelSystemModalProps) {
  const [draft, setDraft] = useState<LevelSystemConfig>(() =>
    resolveLevelSystem(currentConfig),
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(resolveLevelSystem(currentConfig));
  }, [isOpen, currentConfig]);

  const errors = useMemo(() => validateLevelSystem(draft), [draft]);
  const isValid = errors.length === 0;

  const partyPreview = useMemo(() => {
    if (!isValid || characters.length === 0) return [];
    const effectiveCurrent = resolveLevelSystem(currentConfig);
    return characters.map((char) => {
      const before = computeCharacterStats(char, undefined, effectiveCurrent);
      const after = computeCharacterStats(char, undefined, draft);
      return {
        id: char.id,
        name: char.name,
        xp: char.xp,
        beforeLevel: before.level,
        afterLevel: after.level,
        beforePoints: before.totalPoints,
        afterPoints: after.totalPoints,
        afterUnspent: after.unspentPoints,
      };
    });
  }, [isValid, characters, currentConfig, draft]);

  if (!isOpen) return null;

  const updateNumberField = (
    field:
      | 'startingSkillPoints'
      | 'pointsPerLevel'
      | 'brilliantMindStartBonus'
      | 'brilliantMindEveryLevels',
    raw: string,
  ) => {
    const parsed = raw === '' ? Number.NaN : Number.parseInt(raw, 10);
    setDraft((prev) => ({ ...prev, [field]: parsed }));
  };

  const updateThreshold = (index: number, raw: string) => {
    const parsed = raw === '' ? Number.NaN : Number.parseInt(raw, 10);
    setDraft((prev) => {
      const next = [...prev.thresholds];
      next[index] = parsed;
      return { ...prev, thresholds: next };
    });
  };

  const handleAddLevel = () => {
    if (draft.thresholds.length >= MAX_CUSTOM_LEVELS) return;
    const validNums = draft.thresholds.filter((n) => Number.isFinite(n) && n > 0);
    const suggested = suggestNextLevelThreshold(validNums);
    setDraft((prev) => ({
      ...prev,
      thresholds: [...prev.thresholds, suggested],
    }));
  };

  const handleRemoveLevel = (index: number) => {
    if (draft.thresholds.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      thresholds: prev.thresholds.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValid || saving) return;
    setSaving(true);
    try {
      await onSave(sanitizeLevelSystem(draft));
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    if (saving) return;
    const confirmed = window.confirm(
      'Скинути систему рівнів до стандартних правил (10 рівнів: 350..50000 ОД, 2 старт, +3 за рівень)?',
    );
    if (!confirmed) return;
    setSaving(true);
    try {
      await onSave(null);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="paper-card flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-sm border-2 border-[#1b1a17] bg-[#faf7f0] font-mono shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#1b1a17] bg-[#1e2629] px-4 py-3 text-[#faf7f0]">
          <h2 className="flex items-center gap-2 font-display text-base font-bold uppercase tracking-wider text-[#e8a317]">
            <SlidersHorizontal className="h-4 w-4" />
            Налаштування системи рівнів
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

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-5 overflow-y-auto p-4 text-xs">
            {/* Skill points config */}
            <section className="space-y-2.5">
              <h3 className="font-bold uppercase tracking-wide text-[#1e4e5f]">
                Очки навичок
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold text-[#1b1a17]/80">
                    Старт (рів. 0)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={Number.isFinite(draft.startingSkillPoints) ? draft.startingSkillPoints : ''}
                    onChange={(e) => updateNumberField('startingSkillPoints', e.target.value)}
                    className="w-full rounded border border-[#1b1a17]/35 bg-white px-2.5 py-1.5 text-sm font-bold text-[#1b1a17] outline-none focus:border-[#1e4e5f]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold text-[#1b1a17]/80">
                    За кожен рівень
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={Number.isFinite(draft.pointsPerLevel) ? draft.pointsPerLevel : ''}
                    onChange={(e) => updateNumberField('pointsPerLevel', e.target.value)}
                    className="w-full rounded border border-[#1b1a17]/35 bg-white px-2.5 py-1.5 text-sm font-bold text-[#1b1a17] outline-none focus:border-[#1e4e5f]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold text-[#1b1a17]/80">
                    Визначний ум (+старт)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={
                      Number.isFinite(draft.brilliantMindStartBonus)
                        ? draft.brilliantMindStartBonus
                        : ''
                    }
                    onChange={(e) => updateNumberField('brilliantMindStartBonus', e.target.value)}
                    className="w-full rounded border border-[#1b1a17]/35 bg-white px-2.5 py-1.5 text-sm font-bold text-[#1b1a17] outline-none focus:border-[#1e4e5f]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold text-[#1b1a17]/80">
                    Визначний ум (кожні N)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={
                      Number.isFinite(draft.brilliantMindEveryLevels)
                        ? draft.brilliantMindEveryLevels
                        : ''
                    }
                    onChange={(e) => updateNumberField('brilliantMindEveryLevels', e.target.value)}
                    title="Кожні N рівнів додає +1 очко навичок (0 = вимкнено)"
                    className="w-full rounded border border-[#1b1a17]/35 bg-white px-2.5 py-1.5 text-sm font-bold text-[#1b1a17] outline-none focus:border-[#1e4e5f]"
                  />
                </label>
              </div>
            </section>

            {/* Thresholds table */}
            <section className="space-y-2.5 border-t border-[#1b1a17]/15 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold uppercase tracking-wide text-[#1e4e5f]">
                  Пороги досвіду (ОД) • Рівнів: {draft.thresholds.length}
                </h3>
                <button
                  type="button"
                  disabled={draft.thresholds.length >= MAX_CUSTOM_LEVELS}
                  onClick={handleAddLevel}
                  className="inline-flex items-center gap-1 rounded border border-[#1b1a17] bg-[#e8a317] px-2.5 py-1 text-[11px] font-bold text-[#1b1a17] hover:bg-[#f5b935] disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Додати рівень
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {draft.thresholds.map((threshold, idx) => {
                  const prevVal = idx > 0 ? draft.thresholds[idx - 1] : 0;
                  const invalidRow =
                    !Number.isFinite(threshold) ||
                    !Number.isInteger(threshold) ||
                    threshold < 1 ||
                    (idx > 0 && Number.isFinite(prevVal) && threshold <= prevVal);

                  return (
                    <div
                      key={idx}
                      className={`flex items-center gap-2 rounded border px-2.5 py-1.5 ${
                        invalidRow
                          ? 'border-red-600 bg-red-50'
                          : 'border-[#1b1a17]/25 bg-white'
                      }`}
                    >
                      <span className="w-16 shrink-0 text-[11px] font-bold text-[#1b1a17]">
                        Рівень {idx + 1}
                      </span>
                      <input
                        type="number"
                        min={1}
                        step={1}
                        value={Number.isFinite(threshold) ? threshold : ''}
                        onChange={(e) => updateThreshold(idx, e.target.value)}
                        className="min-w-0 flex-1 rounded border border-[#1b1a17]/25 bg-[#faf7f0] px-2 py-1 text-right text-xs font-bold tabular-nums text-[#1b1a17] outline-none focus:border-[#1e4e5f] focus:bg-white"
                      />
                      <span className="text-[10px] text-[#1b1a17]/55">ОД</span>
                      <button
                        type="button"
                        disabled={draft.thresholds.length <= 1}
                        onClick={() => handleRemoveLevel(idx)}
                        title="Видалити рівень"
                        className="rounded p-1 text-red-700/75 hover:bg-red-100 hover:text-red-900 disabled:opacity-25"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {errors.length > 0 && (
                <div className="rounded border border-red-400 bg-red-50 p-2.5 text-[11px] text-red-900">
                  <div className="mb-1 flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    Виправте помилки перед збереженням:
                  </div>
                  <ul className="list-disc space-y-0.5 pl-4">
                    {errors.slice(0, 4).map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                    {errors.length > 4 && <li>…та ще {errors.length - 4}</li>}
                  </ul>
                </div>
              )}
            </section>

            {/* Live party impact preview */}
            {partyPreview.length > 0 && (
              <section className="space-y-2 border-t border-[#1b1a17]/15 pt-4">
                <h3 className="font-bold uppercase tracking-wide text-[#1e4e5f]">
                  Попередній перегляд впливу на партію
                </h3>
                <div className="divide-y divide-[#1b1a17]/10 rounded border border-[#1b1a17]/20 bg-white">
                  {partyPreview.map((row) => {
                    const levelChanged = row.beforeLevel !== row.afterLevel;
                    const pointsChanged = row.beforePoints !== row.afterPoints;
                    return (
                      <div
                        key={row.id}
                        className="px-3 py-2.5 text-[11px]"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-bold text-[#1b1a17]">
                            {row.name}
                          </span>
                          <span className="shrink-0 text-[10px] tabular-nums text-[#1b1a17]/60">
                            {row.xp} ОД
                          </span>
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 tabular-nums">
                          <span
                            className={`rounded px-2 py-0.5 font-bold ${
                              levelChanged
                                ? 'bg-amber-100 text-amber-950'
                                : 'bg-[#f2e8d5] text-[#1b1a17]/80'
                            }`}
                          >
                            Рів. {row.beforeLevel}
                            {levelChanged ? ` → ${row.afterLevel}` : ''}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 font-bold ${
                              pointsChanged
                                ? 'bg-sky-100 text-sky-950'
                                : 'bg-[#f2e8d5] text-[#1b1a17]/80'
                            }`}
                          >
                            Очки: {row.beforePoints}
                            {pointsChanged ? ` → ${row.afterPoints}` : ''}
                          </span>
                          {row.afterUnspent < 0 && (
                            <span className="rounded bg-red-100 px-2 py-0.5 font-bold text-red-900">
                              Перевитрата: {Math.abs(row.afterUnspent)}
                            </span>
                          )}
                          {row.afterUnspent > 0 && (
                            <span className="rounded bg-emerald-100 px-2 py-0.5 font-bold text-emerald-900">
                              Вільних: +{row.afterUnspent}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#1b1a17]/15 bg-[#f2e8d5]/80 px-4 py-3">
            <button
              type="button"
              disabled={saving}
              onClick={handleResetDefaults}
              className="inline-flex items-center justify-center gap-1.5 rounded border-2 border-red-800/35 bg-white px-3 py-2 font-display text-xs font-bold uppercase tracking-wider text-red-900 hover:bg-red-50 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Скинути до стандартних
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-w-[116px] items-center justify-center rounded border-2 border-[#1b1a17]/35 bg-white px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#1b1a17] hover:bg-[#faf7f0]"
              >
                Скасувати
              </button>
              <button
                type="submit"
                disabled={!isValid || saving}
                className="inline-flex min-w-[116px] items-center justify-center rounded border-2 border-[#1b1a17] bg-[#e8a317] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#1b1a17] shadow-sm hover:bg-[#f5b935] disabled:opacity-45"
              >
                {saving ? 'Збереження...' : 'Зберегти'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
