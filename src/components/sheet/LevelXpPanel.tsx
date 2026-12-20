import { useState, type FormEvent } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { resolveLevelSystem } from '../../domain/levelSystem';
import type { ComputedCharacterStats, LevelSystemConfig } from '../../domain/types';
import { OrnateFrame } from './OrnateFrames';

interface LevelXpPanelProps {
  xp: number;
  stats: ComputedCharacterStats;
  levelSystem?: LevelSystemConfig | null;
  isGm: boolean;
  onChangeXp: (nextXp: number, deltaLabel: string) => void;
}

export function LevelXpPanel({
  xp,
  stats,
  levelSystem,
  isGm,
  onChangeXp,
}: LevelXpPanelProps) {
  const [addInput, setAddInput] = useState('');
  const [gmXpInput, setGmXpInput] = useState(String(xp));
  const [editingDirect, setEditingDirect] = useState(false);
  const thresholds = resolveLevelSystem(levelSystem).thresholds;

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
    <OrnateFrame className="w-full">
      <div className="bg-white font-mono text-[#16232e]">
        {/* Header matching original "Рівень: досвід" */}
        <div className="border-b-[1.5px] border-[#16232e] px-3 py-2 text-center">
          <h3 className="font-serif text-[16px] font-bold tracking-tight">Рівень: досвід</h3>
          <div className="mt-0.5 flex items-center justify-center gap-2 text-[11px]">
            <span className="rounded bg-[#16232e] px-1.5 py-0.5 font-bold text-[#e8a317]">
              Рів. {stats.level}
            </span>
            <span className="font-semibold text-[#16232e]/80">
              {xp} ОД
            </span>
          </div>
          {stats.unspentPoints > 0 && (
            <div className="mt-1 inline-flex items-center gap-1 rounded bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-950">
              <Sparkles className="h-3 w-3" />+{stats.unspentPoints} очк. навичок
            </div>
          )}
          {stats.unspentPoints < 0 && (
            <div className="mt-1 inline-flex items-center gap-1 rounded bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-900">
              Перевитрата: {Math.abs(stats.unspentPoints)} очк.
            </div>
          )}
        </div>

        {/* Dynamic 1..N level rows */}
        <div
          className={`divide-y divide-[#16232e]/35 text-center text-[12px] ${
            thresholds.length > 10 ? 'max-h-[290px] overflow-y-auto' : ''
          }`}
        >
          {thresholds.map((threshold, idx) => {
            const lvl = idx + 1;
            const reached = stats.level >= lvl;
            const isCurrent = stats.level === lvl;
            return (
              <div
                key={lvl}
                className={`relative px-2 py-[4.5px] tabular-nums ${
                  isCurrent
                    ? 'bg-[#e8a317]/30 font-bold text-[#16232e]'
                    : reached
                      ? 'bg-[#16232e]/[0.05] text-[#16232e]/85'
                      : 'text-[#16232e]/65'
                }`}
              >
                <span>
                  {lvl}: {threshold}
                </span>
                {isCurrent && (
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-bold text-[#16232e]">
                    ◀
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Compact XP add bar inside bottom of table */}
        <div className="border-t-[1.5px] border-[#16232e] bg-[#faf7f0] p-2">
          <div className="flex items-center gap-1">
            {[50, 100].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => handleAddXp(val)}
                className="rounded border border-[#16232e]/35 bg-white px-1.5 py-0.5 text-[10px] font-bold hover:bg-[#e8a317]/25"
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
                className="w-full min-w-[44px] rounded border border-[#16232e]/35 bg-white px-1.5 py-0.5 text-[11px] focus:border-[#1e4e5f] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!addInput.trim()}
                title="Додати досвід"
                className="inline-flex items-center rounded bg-[#16232e] p-1 text-[#e8a317] hover:bg-[#243747] disabled:opacity-35"
              >
                <Plus className="h-3 w-3" />
              </button>
            </form>
          </div>

          {isGm && (
            <div className="mt-1.5 text-center text-[10px]">
              {editingDirect ? (
                <form
                  onSubmit={handleDirectSubmit}
                  className="flex items-center justify-center gap-1"
                >
                  <input
                    type="number"
                    autoFocus
                    value={gmXpInput}
                    onChange={(e) => setGmXpInput(e.target.value)}
                    className="w-20 rounded border border-[#16232e] bg-white px-1 py-0.5 text-center text-[11px]"
                  />
                  <button
                    type="submit"
                    className="rounded bg-[#1e4e5f] px-1.5 py-0.5 font-bold text-white"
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
                  className="text-[#1e4e5f] underline hover:text-[#16232e]"
                >
                  GM: задати точні ОД
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </OrnateFrame>
  );
}
