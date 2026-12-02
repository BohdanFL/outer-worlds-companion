import { Activity } from 'lucide-react';
import type { GameEventDoc, GameEventType } from '../../domain/types';

interface EventLogPanelProps {
  events: GameEventDoc[];
}

const EVENT_COLORS: Record<GameEventType, string> = {
  hp_change: 'border-l-red-600',
  armor_change: 'border-l-amber-600',
  bits_change: 'border-l-yellow-600',
  xp_change: 'border-l-sky-600',
  injury_change: 'border-l-rose-700',
  level_up_confirm: 'border-l-emerald-700',
  gm_edit: 'border-l-[#1e4e5f]',
};

function formatTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString('uk-UA', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '--:--';
  }
}

export function EventLogPanel({ events }: EventLogPanelProps) {
  return (
    <section className="paper-card flex flex-col rounded-sm border-2 border-[#1b1a17] shadow-md">
      <div className="flex items-center justify-between border-b-2 border-[#1b1a17] bg-[#1e2629] px-3.5 py-2.5 text-[#faf7f0]">
        <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-[#e8a317]">
          <Activity className="h-4 w-4" />
          Лог подій (Real-time)
        </h2>
        <span className="font-mono text-[10px] text-[#faf7f0]/65">Останні {events.length}</span>
      </div>

      {events.length === 0 ? (
        <p className="p-4 font-mono text-xs italic text-[#1b1a17]/55">
          Подій ще немає. Зміни ОЗ, броні, бітів, ОД, травм і прокачування з’являтимуться тут
          автоматично.
        </p>
      ) : (
        <ul className="max-h-[460px] divide-y divide-[#1b1a17]/10 overflow-y-auto p-2 font-mono text-xs">
          {events.map((ev) => (
            <li
              key={ev.id}
              className={`border-l-4 bg-white/65 px-2.5 py-2 ${EVENT_COLORS[ev.type] ?? 'border-l-stone-500'}`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-[#1b1a17]">{ev.characterName}</span>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                      ev.actor === 'gm'
                        ? 'bg-[#1e4e5f] text-white'
                        : 'bg-[#1b1a17]/10 text-[#1b1a17]/80'
                    }`}
                  >
                    {ev.actor === 'gm' ? 'GM' : 'Гравець'}
                  </span>
                  <span className="text-[#1b1a17]/55">{formatTime(ev.createdAt)}</span>
                </div>
              </div>
              <p className="mt-0.5 text-[#1b1a17]/85">{ev.summary}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
