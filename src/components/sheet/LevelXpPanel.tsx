import { useState, type FormEvent } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { LEVEL_THRESHOLDS } from '../../domain/constants';
import type { ComputedCharacterStats } from '../../domain/types';

interface LevelXpPanelProps {
  xp: number;
  stats: ComputedCharacterStats;
  isGm: boolean;
  onChangeXp: (nextXp: number, deltaLabel: string) => void;
}

export function LevelXpPanel({ xp, stats, isGm, onChangeXp }: LevelXpPanelProps) {
  const [addInput, setAddInput] = useState('');
  const [gmXpInput, setGmXpInput] = useState(String(xp));
  const [editingDirect, setEditingDirect] = useState(false);

  const progressPct =
    stats.nextLevelXp === null
      ? 100
      : Math.max(
          0,
          Math.min(
            100,
            Math.round(
              ((xp - stats.prevLevelXp) /
                Math.max(1, stats.nextLevelXp - stats.prevLevelXp)) *
                100,
            ),
          ),
        );

  const handleAddXp = (amount: number) => {
    if (amount === 0) return;
    const next = Math.max(0, xp + amount);
    onChangeXp(next, amount > 0 ? `+${amount}` : `${amount}`);
  };

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(addInput, 10);
    if (!Number.isNaN(parsed) && parsed !== 0) {
      handleAddXp(parsed);
      setAddInput('');
    }
  };

  const handleDirectSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(gmXpInput, 10);
    if (!Number.isNaN(parsed)) {
      const next = Math.max(0, parsed);
      if (next !== xp) {
        onChangeXp(next, `${xp} → ${next}`);
      }
    }
    setEditingDirect(false);
  };

  return (
    <section className="ornate-border rounded-sm bg-[#faf7f0] p-3.5 font-mono">
      <div className="flex items-center justify-between border-b-2 border-[#1b1a17] pb-2">
        <div>
          <h3 className="font-display text-base font-bold uppercase tracking-wider">
            Рівень: досвід
          </h3>
          <p className="text-[11px] text-[#1b1a17]/70">
            Поточний: <strong className="text-[#1b1a17]">{xp} ОД</strong>
            {stats.nextLevelXp !== null && ` / ${stats.nextLevelXp}`}
          </p>
        </div>

        <div className="flex flex-col items-end">
          <span className="rounded bg-[#1e2629] px-2.5 py-0.5 font-display text-lg font-bold text-[#e8a317]">
            Рів. {stats.level}
          </span>
          {stats.unspentPoints > 0 && (
            <span className="mt-1 inline-flex items-center gap-1 rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-950">
              <Sparkles className="h-3 w-3" />
              +{stats.unspentPoints} очк. навичок
            </span>
          )}
        </div>
      </div>

      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full border border-[#1b1a17]/25 bg-[#1b1a17]/10">
        <div
          className="h-full bg-[#e8a317] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {[50, 100, 250].map((val) => (
          <button
            key={val}
            type="button"
            onClick={() => handleAddXp(val)}
            className="rounded border border-[#1b1a17]/30 bg-[#f2e8d5] px-2 py-1 text-[11px] font-bold transition hover:bg-[#e8a317]/30"
          >
            +{val}
          </button>
        ))}

        <form onSubmit={handleCustomSubmit} className="flex flex-1 items-center gap-1">
          <input
            type="number"
            value={addInput}
            onChange={(e) => setAddInput(e.target.value)}
            placeholder="+ОД"
            className="w-full min-w-[68px] rounded border border-[#1b1a17]/40 bg-white px-2 py-1 text-xs focus:border-[#1e4e5f] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!addInput.trim()}
            title="Додати досвід"
            className="inline-flex items-center rounded bg-[#1e2629] px-2 py-1 text-xs font-bold text-[#e8a317] hover:bg-[#2c383d] disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>

      {isGm && (
        <div className="mt-2 border-t border-[#1b1a17]/15 pt-2 text-[11px]">
          {editingDirect ? (
            <form onSubmit={handleDirectSubmit} className="flex items-center gap-1.5">
              <span className="text-[#1b1a17]/70">GM ОД:</span>
              <input
                type="number"
                autoFocus
                value={gmXpInput}
                onChange={(e) => setGmXpInput(e.target.value)}
                className="w-24 rounded border border-[#1b1a17] bg-white px-1.5 py-0.5 text-xs"
              />
              <button
                type="submit"
                className="rounded bg-[#1e4e5f] px-2 py-0.5 font-bold text-white"
              >
                OK
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setGmXpInput(String(xp));
                setEditingDirect(true);
              }}
              className="text-[#1e4e5f] underline hover:text-[#1b1a17]"
            >
              GM: задати точну кількість ОД
            </button>
          )}
        </div>
      )}

      <div className="mt-3 divide-y divide-[#1b1a17]/15 border-t border-[#1b1a17]/30 text-xs">
        {LEVEL_THRESHOLDS.slice(1).map((threshold, idx) => {
          const lvl = idx + 1;
          const reached = stats.level >= lvl;
          const isCurrent = stats.level === lvl;
          return (
            <div
              key={lvl}
              className={`flex items-center justify-between px-2 py-1 ${
                isCurrent
                  ? 'bg-[#e8a317]/30 font-bold text-[#1b1a17]'
                  : reached
                    ? 'bg-emerald-50/70 text-[#1b1a17]/80'
                    : 'text-[#1b1a17]/55'
              }`}
            >
              <span>
                {lvl}: {threshold}
              </span>
              <span className="text-[10px]">
                {isCurrent ? '◀ ПОТОЧНИЙ' : reached ? '✓' : ''}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
