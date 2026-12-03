import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { MedicalStamp, PaidStamp } from './HalcyonStamps';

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
    <section className="relative select-none pb-1">
      {/* Real torn parchment slip with silver paperclip from original template */}
      <div className="relative min-h-[205px] px-5 pb-7 pt-4 sm:px-6 sm:pt-4">
        <img
          src="/assets/health-slip-paper.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow-[0_4px_10px_rgba(22,35,46,0.18)]"
          draggable={false}
        />

        {/* Background red winged medical caduceus stamp */}
        <div className="pointer-events-none absolute right-4 top-10 z-0 opacity-60">
          <MedicalStamp className="w-32 sm:w-36" />
        </div>

        {/* Certificate copy with inline interactive HP fraction */}
        <div className="relative z-10 pr-8 text-[#16232e]">
          <h3 className="font-serif text-[17px] font-bold leading-tight tracking-tight">
            Довідка про здоров’я
          </h3>

          <p className="mt-2 font-serif text-[12px] leading-[1.5] text-[#16232e]/95">
            Здоров’я працівника відповідає мінімальним показникам, необхідним для виконання
            праці{' '}
            <span className="inline-flex items-baseline whitespace-nowrap font-mono font-bold">
              (
              {editing ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    commitDirectInput();
                  }}
                  className="inline-flex items-baseline"
                >
                  <input
                    type="number"
                    autoFocus
                    value={rawInput}
                    onChange={(e) => setRawInput(e.target.value)}
                    onBlur={commitDirectInput}
                    className="mx-0.5 w-11 rounded border border-[#16232e] bg-white px-1 py-0 text-center text-xs font-bold"
                  />
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setRawInput(String(hpCurrent));
                    setEditing(true);
                  }}
                  title="Натисніть, щоб ввести точне ОЗ"
                  className={`mx-0.5 border-b-2 px-1 text-[14px] font-bold transition hover:bg-white/70 ${
                    isCritical
                      ? 'border-red-700 text-red-700'
                      : isLow
                        ? 'border-amber-700 text-amber-800'
                        : 'border-[#16232e] text-[#16232e]'
                  }`}
                >
                  {hpCurrent}
                </button>
              )}
              <span>/{hpMax})</span>
            </span>
            . Рекомендується залучати до фізичної праці на тяжких роботах.
          </p>

          <p className="mt-2 font-serif text-[11px] text-[#16232e]/85">
            Лікар Дж. Острів’яненко
          </p>

          {/* Compact tactile HP bar & +/- buttons */}
          <div className="mt-3 max-w-[230px]">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#16232e]/15">
              <div
                className={`h-full transition-all duration-300 ${
                  isCritical ? 'bg-red-600' : isLow ? 'bg-amber-600' : 'bg-emerald-700'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="mt-1.5 grid grid-cols-4 gap-1 font-mono text-[11px] font-bold">
              <button
                type="button"
                onClick={() => onChangeHp(Math.max(0, hpCurrent - 5))}
                className="rounded border border-[#16232e]/30 bg-white/80 py-1 text-red-900 shadow-xs transition hover:bg-red-100"
              >
                -5
              </button>
              <button
                type="button"
                onClick={() => onChangeHp(Math.max(0, hpCurrent - 1))}
                className="rounded border border-[#16232e]/30 bg-white/80 py-1 text-red-900 shadow-xs transition hover:bg-red-50"
              >
                -1
              </button>
              <button
                type="button"
                onClick={() => onChangeHp(Math.min(hpMax, hpCurrent + 1))}
                className="rounded border border-[#16232e]/30 bg-white/80 py-1 text-emerald-900 shadow-xs transition hover:bg-emerald-50"
              >
                +1
              </button>
              <button
                type="button"
                onClick={() => onChangeHp(Math.min(hpMax, hpCurrent + 5))}
                className="rounded border border-[#16232e]/30 bg-white/80 py-1 text-emerald-900 shadow-xs transition hover:bg-emerald-100"
              >
                +5
              </button>
            </div>
          </div>

          {isCritical && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded border border-red-600 bg-red-100/95 px-2 py-1.5 font-mono text-[10px] font-bold text-red-900">
              <span className="flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                ОЗ = 0! Киньте к20 на травму!
              </span>
              {onOpenInjuries && (
                <button
                  type="button"
                  onClick={onOpenInjuries}
                  className="shrink-0 rounded bg-red-700 px-1.5 py-0.5 text-[10px] text-white"
                >
                  Травми
                </button>
              )}
            </div>
          )}
        </div>

        {/* Authentic overlapping red СПЛАЧЕНО stamp at bottom-right corner */}
        <div className="pointer-events-none absolute -bottom-5 right-1 z-20 sm:right-2">
          <PaidStamp className="w-28 drop-shadow-[0_1px_2px_rgba(22,35,46,0.2)] sm:w-32" />
        </div>
      </div>
    </section>
  );
}
