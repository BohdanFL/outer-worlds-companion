import { useState } from 'react';
import { Check, MessageSquarePlus, Pencil, Trash2, X } from 'lucide-react';
import {
  formatReputationDelta,
  formatReputationScore,
} from '../../domain/reputation';
import type { ReputationEventDoc } from '../../domain/types';

interface ReputationEventListProps {
  events: readonly ReputationEventDoc[];
  showFactionBadge?: boolean;
  maxHeightClass?: string;
  emptyText?: string;
  onUpdateReason?: (eventId: string, reason: string) => void;
  onDeleteEvent?: (eventId: string) => void;
}

function formatDateTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString('uk-UA', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '--.-- --:--';
  }
}

export function ReputationEventList({
  events,
  showFactionBadge = false,
  maxHeightClass = 'max-h-[300px]',
  emptyText = 'Записів історії репутації ще немає.',
  onUpdateReason,
  onDeleteEvent,
}: ReputationEventListProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftReason, setDraftReason] = useState('');

  const startEdit = (ev: ReputationEventDoc) => {
    setEditingId(ev.id);
    setDraftReason(ev.reason ?? '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraftReason('');
  };

  const commitEdit = (eventId: string) => {
    onUpdateReason?.(eventId, draftReason);
    setEditingId(null);
    setDraftReason('');
  };

  if (events.length === 0) {
    return (
      <p className="p-3.5 font-mono text-xs italic text-[#1b1a17]/55">
        {emptyText}
      </p>
    );
  }

  return (
    <ul
      className={`${maxHeightClass} divide-y divide-[#1b1a17]/10 overflow-y-auto p-2 font-mono text-xs`}
    >
      {events.map((ev) => {
        const isPositive = ev.delta > 0;
        const isEditing = editingId === ev.id;

        return (
          <li
            key={ev.id}
            className={`border-l-4 bg-white/75 px-2.5 py-2 ${
              isPositive ? 'border-l-emerald-600' : 'border-l-red-600'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5">
                {showFactionBadge && (
                  <span className="rounded bg-[#1e2629] px-1.5 py-0.5 text-[10px] font-bold text-[#e8a317]">
                    {ev.factionName}
                  </span>
                )}
                <span className="font-bold text-[#1b1a17]">{ev.characterName}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    isPositive
                      ? 'bg-emerald-100 text-emerald-900'
                      : 'bg-red-100 text-red-900'
                  }`}
                >
                  {formatReputationDelta(ev.delta)}
                </span>
                {typeof ev.previous === 'number' && typeof ev.next === 'number' && (
                  <span className="text-[10px] text-[#1b1a17]/60">
                    ({formatReputationScore(ev.previous)} → {formatReputationScore(ev.next)})
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                <span className="text-[10px] text-[#1b1a17]/55">
                  {formatDateTime(ev.createdAt)}
                </span>
                {onUpdateReason && !isEditing && (
                  <button
                    type="button"
                    onClick={() => startEdit(ev)}
                    title={ev.reason ? 'Редагувати коментар' : 'Додати коментар'}
                    className="rounded p-0.5 text-[#1b1a17]/55 hover:bg-[#1b1a17]/10 hover:text-[#1b1a17]"
                  >
                    {ev.reason ? (
                      <Pencil className="h-3 w-3" />
                    ) : (
                      <MessageSquarePlus className="h-3 w-3" />
                    )}
                  </button>
                )}
                {onDeleteEvent && !isEditing && (
                  <button
                    type="button"
                    onClick={() => onDeleteEvent(ev.id)}
                    title="Видалити запис з історії"
                    className="rounded p-0.5 text-red-700/60 hover:bg-red-50 hover:text-red-800"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            {isEditing ? (
              <div className="mt-1.5 flex items-center gap-1">
                <input
                  type="text"
                  autoFocus
                  value={draftReason}
                  onChange={(e) => setDraftReason(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commitEdit(ev.id);
                    } else if (e.key === 'Escape') {
                      cancelEdit();
                    }
                  }}
                  placeholder="Коментар (порожнє — очистити)"
                  className="min-w-0 flex-1 rounded border border-[#1e4e5f] bg-white px-2 py-1 text-[11px] text-[#1b1a17] outline-none"
                />
                <button
                  type="button"
                  onClick={() => commitEdit(ev.id)}
                  title="Зберегти"
                  className="rounded bg-[#1e4e5f] p-1 text-white hover:bg-[#163a47]"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={cancelEdit}
                  title="Скасувати"
                  className="rounded border border-[#1b1a17]/25 bg-white p-1 text-[#1b1a17] hover:bg-[#f2e8d5]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <>
                {ev.reason && (
                  <p className="mt-1 text-[11px] leading-snug text-[#1b1a17]/90">
                    {ev.reason}
                  </p>
                )}
                {ev.clampedNames && ev.clampedNames.length > 0 && (
                  <p className="mt-0.5 text-[10px] italic text-[#1e4e5f]">
                    Обмежено рисою: {ev.clampedNames.join(', ')}
                  </p>
                )}
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}
