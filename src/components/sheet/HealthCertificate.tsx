import { useState } from 'react';
import { AlertTriangle, Minus, Paperclip, Plus } from 'lucide-react';
import { PaidStamp } from './HalcyonStamps';

interface HealthCertificateProps {
  hpCurrent: number;
  hpMax: number;
  onChangeHp: (nextHp: number) => void;
  onOpenInjuries?: () => void;
}

export function HealthCertificate({
  hpCurrent,
  hpMax,
  onChangeHp,
  onOpenInjuries,
}: HealthCertificateProps) {
  const [editing, setEditing] = useState(false);
  const [rawInput, setRawInput] = useState(String(hpCurrent));

  const pct = Math.max(0, Math.min(100, Math.round((hpCurrent / Math.max(1, hpMax)) * 100)));
  const isCritical = hpCurrent <= 0;
  const isLow = hpCurrent > 0 && pct <= 35;

  const commitDirectInput = () => {
    const parsed = Number.parseInt(rawInput, 10);
    if (!Number.isNaN(parsed)) {
      const clamped = Math.max(0, Math.min(hpMax + 10, parsed));
      if (clamped !== hpCurrent) {
        onChangeHp(clamped);
      }
    }
    setEditing(false);
  };

  return (
    <section className="health-slip relative rounded-sm border border-[#1b1a17]/40 p-4 shadow-md sm:p-5">
      <div
        className="pointer-events-none absolute -top-2.5 right-6 rotate-12 text-[#575248]"
        aria-hidden="true"
      >
        <Paperclip className="h-7 w-7 stroke-[2.2]" />
      </div>

      <div className="relative z-10 pr-6">
        <h3 className="font-serif text-lg font-bold tracking-tight text-[#1b1a17]">
          Довідка про здоров’я
        </h3>
        <p className="mt-1 font-serif text-xs leading-relaxed text-[#1b1a17]/85">
          Здоров’я працівника відповідає мінімальним показникам, необхідним для виконання праці.
          Рекомендується залучати до фізичної праці на тяжких роботах.
        </p>
        <p className="mt-1.5 font-serif text-[11px] italic text-[#1b1a17]/70">
          Лікар Дж. Острів’яненко
        </p>
      </div>

      <div className="relative z-10 mt-3 rounded border-2 border-[#1b1a17] bg-[#faf7f0]/90 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#1b1a17]/70">
            Очки здоров’я (ОЗ)
          </span>
          {editing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                commitDirectInput();
              }}
              className="flex items-center gap-1 font-mono"
            >
              <input
                type="number"
                autoFocus
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                onBlur={commitDirectInput}
                className="w-16 rounded border border-[#1b1a17] bg-white px-1.5 py-0.5 text-center text-base font-bold"
              />
              <span className="text-sm font-bold text-[#1b1a17]/60">/ {hpMax}</span>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setRawInput(String(hpCurrent));
                setEditing(true);
              }}
              title="Натисніть, щоб ввести точне значення ОЗ"
              className={`font-display text-2xl font-bold tracking-wide transition hover:underline ${
                isCritical
                  ? 'text-red-700'
                  : isLow
                    ? 'text-amber-700'
                    : 'text-emerald-900'
              }`}
            >
              {hpCurrent} <span className="text-base text-[#1b1a17]/55">/ {hpMax}</span>
            </button>
          )}
        </div>

        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full border border-[#1b1a17]/30 bg-[#1b1a17]/10">
          <div
            className={`h-full transition-all duration-300 ${
              isCritical ? 'bg-red-600' : isLow ? 'bg-amber-500' : 'bg-emerald-700'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="mt-2.5 grid grid-cols-4 gap-1.5 font-mono text-xs font-bold">
          <button
            type="button"
            onClick={() => onChangeHp(Math.max(0, hpCurrent - 5))}
            className="rounded border border-red-900/30 bg-red-100/80 py-1.5 text-red-900 transition hover:bg-red-200"
          >
            -5
          </button>
          <button
            type="button"
            onClick={() => onChangeHp(Math.max(0, hpCurrent - 1))}
            className="inline-flex items-center justify-center gap-0.5 rounded border border-red-900/30 bg-red-50 py-1.5 text-red-900 transition hover:bg-red-100"
          >
            <Minus className="h-3 w-3" />1
          </button>
          <button
            type="button"
            onClick={() => onChangeHp(Math.min(hpMax, hpCurrent + 1))}
            className="inline-flex items-center justify-center gap-0.5 rounded border border-emerald-900/30 bg-emerald-50 py-1.5 text-emerald-900 transition hover:bg-emerald-100"
          >
            <Plus className="h-3 w-3" />1
          </button>
          <button
            type="button"
            onClick={() => onChangeHp(Math.min(hpMax, hpCurrent + 5))}
            className="rounded border border-emerald-900/30 bg-emerald-100/80 py-1.5 text-emerald-900 transition hover:bg-emerald-200"
          >
            +5
          </button>
        </div>

        {isCritical && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded border border-red-500 bg-red-100 px-2.5 py-2 font-mono text-[11px] font-bold text-red-900">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              ОЗ = 0! Киньте к20 на травму!
            </span>
            {onOpenInjuries && (
              <button
                type="button"
                onClick={onOpenInjuries}
                className="shrink-0 rounded bg-red-700 px-2 py-0.5 text-[10px] text-white hover:bg-red-800"
              >
                Травми
              </button>
            )}
          </div>
        )}
      </div>

      <div className="pointer-events-none absolute right-2 top-8 z-20 hidden sm:block">
        <PaidStamp className="w-20 opacity-85" />
      </div>
    </section>
  );
}
