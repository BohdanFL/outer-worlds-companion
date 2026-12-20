import { useState } from 'react';
import { Activity, Flag, Trash2 } from 'lucide-react';
import type { GameEventDoc, GameEventType, ReputationEventDoc } from '../../domain/types';
import { ReputationEventList } from '../reputation/ReputationEventList';

interface EventLogPanelProps {
  events: GameEventDoc[];
  reputationEvents?: ReputationEventDoc[];
  isDeveloper?: boolean;
  onClearDevEvents?: () => void;
  onClearDevReputationEvents?: () => void;
  onUpdateReputationEventReason?: (eventId: string, reason: string) => void;
  onDeleteReputationEvent?: (eventId: string) => void;
}

type LogTab = 'all' | 'reputation';

const EVENT_COLORS: Record<GameEventType, string> = {
  hp_change: 'border-l-red-600',
  armor_change: 'border-l-amber-600',
  bits_change: 'border-l-yellow-600',
  xp_change: 'border-l-sky-600',
  injury_change: 'border-l-rose-700',
  level_up_confirm: 'border-l-emerald-700',
  gm_edit: 'border-l-[#1e4e5f]',
  quest_change: 'border-l-violet-700',
  reputation_change: 'border-l-teal-700',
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

export function EventLogPanel({
  events,
  reputationEvents = [],
  isDeveloper = false,
  onClearDevEvents,
  onClearDevReputationEvents,
  onUpdateReputationEventReason,
  onDeleteReputationEvent,
}: EventLogPanelProps) {
  const [activeTab, setActiveTab] = useState<LogTab>('all');

  const canClearCurrentDevLog =
    isDeveloper &&
    ((activeTab === 'all' && events.length > 0 && Boolean(onClearDevEvents)) ||
      (activeTab === 'reputation' &&
        reputationEvents.length > 0 &&
        Boolean(onClearDevReputationEvents)));

  const handleClearCurrentDevLog = () => {
    if (activeTab === 'all' && onClearDevEvents) {
      if (window.confirm('Очистити всі записи в ізольованому DEV-лозі подій?')) {
        onClearDevEvents();
      }
    } else if (activeTab === 'reputation' && onClearDevReputationEvents) {
      if (window.confirm('Очистити всі записи в ізольованій DEV-історії репутації?')) {
        onClearDevReputationEvents();
      }
    }
  };

  return (
    <section className="paper-card flex flex-col rounded-sm border-2 border-[#1b1a17] shadow-md">
      <div className="border-b-2 border-[#1b1a17] bg-[#1e2629] px-3.5 py-2.5 text-[#faf7f0]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-[#e8a317]">
            {activeTab === 'all' ? (
              <>
                <Activity className="h-4 w-4" />
                Лог подій (Real-time)
              </>
            ) : (
              <>
                <Flag className="h-4 w-4" />
                Історія репутації
              </>
            )}
            {isDeveloper && (
              <span
                title="Окрема DEV-колекція: тестові записи не потрапляють у бойовий лог гри"
                className="rounded bg-emerald-500/25 px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-normal text-emerald-300"
              >
                DEV
              </span>
            )}
          </h2>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-[#faf7f0]/65">
              {activeTab === 'all'
                ? `Останні ${events.length}`
                : `Усього ${reputationEvents.length}`}
            </span>
            {canClearCurrentDevLog && (
              <button
                type="button"
                onClick={handleClearCurrentDevLog}
                title="Очистити DEV-лог"
                className="inline-flex items-center gap-1 rounded border border-red-400/40 bg-red-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-red-200 hover:bg-red-500/30"
              >
                <Trash2 className="h-3 w-3" />
                Очистити
              </button>
            )}
          </div>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-1 rounded bg-[#141a1d] p-0.5 font-mono text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`rounded px-2 py-1 text-center ${
              activeTab === 'all'
                ? 'bg-[#e8a317] text-[#1b1a17]'
                : 'text-[#faf7f0]/75 hover:bg-white/10'
            }`}
          >
            Усі події ({events.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reputation')}
            className={`rounded px-2 py-1 text-center ${
              activeTab === 'reputation'
                ? 'bg-[#e8a317] text-[#1b1a17]'
                : 'text-[#faf7f0]/75 hover:bg-white/10'
            }`}
          >
            Репутація ({reputationEvents.length})
          </button>
        </div>
      </div>

      {activeTab === 'reputation' ? (
        <ReputationEventList
          events={reputationEvents}
          showFactionBadge
          maxHeightClass="max-h-[460px]"
          emptyText="Історія репутації ще порожня. Зміни з коментарями зберігатимуться тут окремо від бойового логу (до 300 записів)."
          onUpdateReason={onUpdateReputationEventReason}
          onDeleteEvent={onDeleteReputationEvent}
        />
      ) : events.length === 0 ? (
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
