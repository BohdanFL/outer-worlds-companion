import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Flag,
  History,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { getTraitName, resolveCharacterGender } from '../../domain/constants';
import {
  filterReputationEventsByFaction,
  formatReputationDelta,
  getCharacterReputationBounds,
  getEffectiveReputation,
  isObliviousCharacter,
  REPUTATION_DELTAS,
} from '../../domain/reputation';
import type { CharacterDoc, FactionDef, ReputationEventDoc } from '../../domain/types';
import { ReputationEventList } from './ReputationEventList';
import { ReputationScaleBar } from './ReputationScaleBar';

interface GmReputationPanelProps {
  factions: FactionDef[];
  characters: CharacterDoc[];
  reputationEvents: ReputationEventDoc[];
  onCreateFaction: () => void;
  onEditFaction: (faction: FactionDef) => void;
  onToggleFactionVisibility: (faction: FactionDef) => void;
  onDeleteFaction: (faction: FactionDef) => void;
  onAdjustCharacterReputation: (
    character: CharacterDoc,
    faction: FactionDef,
    delta: number,
    reason?: string,
  ) => void;
  onAdjustPartyReputation: (
    faction: FactionDef,
    delta: number,
    reason?: string,
  ) => void;
  onUpdateReputationEventReason: (eventId: string, reason: string) => void;
  onDeleteReputationEvent: (eventId: string) => void;
}

export function GmReputationPanel({
  factions,
  characters,
  reputationEvents,
  onCreateFaction,
  onEditFaction,
  onToggleFactionVisibility,
  onDeleteFaction,
  onAdjustCharacterReputation,
  onAdjustPartyReputation,
  onUpdateReputationEventReason,
  onDeleteReputationEvent,
}: GmReputationPanelProps) {
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [openHistoryIds, setOpenHistoryIds] = useState<Record<string, boolean>>({});

  const toggleHistory = (factionId: string) => {
    setOpenHistoryIds((prev) => ({ ...prev, [factionId]: !prev[factionId] }));
  };

  const handlePartyDelta = (faction: FactionDef, delta: number) => {
    const reason = reasons[faction.id]?.trim() || undefined;
    onAdjustPartyReputation(faction, delta, reason);
    if (reason) {
      setReasons((prev) => ({ ...prev, [faction.id]: '' }));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-xs text-[#1b1a17]/75">
          Шкала від <strong className="text-red-900">-10</strong> (ненависть) до{' '}
          <strong className="text-emerald-900">+10</strong> (захоплення), крок{' '}
          <strong>0.5</strong>. Риси застосовуються автоматично.
        </p>
        <button
          type="button"
          onClick={onCreateFaction}
          className="inline-flex items-center gap-1.5 rounded border-2 border-[#1b1a17] bg-[#e8a317] px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#1b1a17] shadow-sm hover:bg-[#f5b935]"
        >
          <Plus className="h-3.5 w-3.5" />
          Нова фракція
        </button>
      </div>

      {factions.length === 0 ? (
        <div className="paper-card rounded border-2 border-dashed border-[#1b1a17]/35 p-8 text-center font-mono text-xs">
          <Flag className="mx-auto mb-2 h-7 w-7 text-[#1b1a17]/35" />
          <p className="font-bold text-[#1b1a17]">Фракцій ще немає</p>
          <p className="mt-1 text-[#1b1a17]/70">
            Додайте першу фракцію, з якою взаємодіє партія — для всіх персонажів репутація
            стартує з 0 (байдужість).
          </p>
          <button
            type="button"
            onClick={onCreateFaction}
            className="mt-4 inline-flex items-center gap-1.5 rounded border-2 border-[#1b1a17] bg-[#1e2629] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#e8a317] shadow hover:bg-[#2a363b]"
          >
            <Plus className="h-3.5 w-3.5" />
            Створити першу фракцію
          </button>
        </div>
      ) : (
        factions.map((faction) => {
          const isHidden = Boolean(faction.hiddenFromPlayers);
          const isConfirmingDelete = confirmDeleteId === faction.id;
          const factionEvents = filterReputationEventsByFaction(
            reputationEvents,
            faction.id,
          );
          const isHistoryOpen = Boolean(openHistoryIds[faction.id]);

          return (
            <section
              key={faction.id}
              className="paper-card overflow-hidden rounded-sm border-2 border-[#1b1a17] shadow-md"
            >
              {/* Faction header */}
              <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-[#1b1a17]/15 bg-[#f2e8d5]/85 px-3.5 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-[#1b1a17]">
                      {faction.name}
                    </h3>
                    {isHidden && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#1e4e5f]/40 bg-[#1e4e5f]/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#1e4e5f]">
                        <EyeOff className="h-3 w-3" />
                        Приховано від гравців
                      </span>
                    )}
                  </div>
                  {faction.description && (
                    <p className="mt-0.5 font-mono text-xs text-[#1b1a17]/75">
                      {faction.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 font-mono text-[11px]">
                  <button
                    type="button"
                    onClick={() => onToggleFactionVisibility(faction)}
                    title={isHidden ? 'Показати гравцям' : 'Приховати від гравців'}
                    className="inline-flex items-center gap-1 rounded border border-[#1b1a17]/25 bg-white px-2 py-1 font-bold text-[#1b1a17] hover:bg-[#faf7f0]"
                  >
                    {isHidden ? (
                      <>
                        <Eye className="h-3.5 w-3.5 text-[#1e4e5f]" />
                        <span className="hidden sm:inline">Показати</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5 text-[#1b1a17]/65" />
                        <span className="hidden sm:inline">Сховати</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditFaction(faction)}
                    title="Редагувати фракцію"
                    className="rounded border border-[#1b1a17]/25 bg-white p-1.5 text-[#1b1a17] hover:bg-[#faf7f0]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {isConfirmingDelete ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteFaction(faction);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded border border-red-800 bg-red-700 px-2 py-1 font-bold text-white hover:bg-red-800"
                      >
                        Видалити
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded border border-[#1b1a17]/25 bg-white px-2 py-1 font-bold text-[#1b1a17]"
                      >
                        Ні
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(faction.id)}
                      title="Видалити фракцію"
                      className="rounded border border-red-700/30 bg-white p-1.5 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Party-wide quick actions */}
              {characters.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 border-b border-[#1b1a17]/15 bg-[#faf7f0]/80 px-3.5 py-2 font-mono text-xs">
                  <span className="inline-flex items-center gap-1 font-bold text-[#1e4e5f]">
                    <Users className="h-3.5 w-3.5" />
                    Всій партії:
                  </span>
                  <div className="flex items-center gap-1">
                    {REPUTATION_DELTAS.map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => handlePartyDelta(faction, delta)}
                        className={`rounded border px-2 py-1 text-[11px] font-bold ${
                          delta < 0
                            ? 'border-red-700/35 bg-red-50 text-red-900 hover:bg-red-100'
                            : 'border-emerald-700/35 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                        }`}
                      >
                        {formatReputationDelta(delta)}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={reasons[faction.id] ?? ''}
                    onChange={(e) =>
                      setReasons((prev) => ({ ...prev, [faction.id]: e.target.value }))
                    }
                    placeholder="Причина для логу (необов’язково)"
                    className="min-w-[180px] flex-1 rounded border border-[#1b1a17]/25 bg-white px-2.5 py-1 text-[11px] text-[#1b1a17] outline-none focus:border-[#1e4e5f]"
                  />
                </div>
              )}

              {/* Per-character rows */}
              {characters.length === 0 ? (
                <p className="p-3.5 font-mono text-xs italic text-[#1b1a17]/60">
                  Персонажів у партії ще немає.
                </p>
              ) : (
                <div className="divide-y divide-[#1b1a17]/10">
                  {characters.map((char) => {
                    const gender = resolveCharacterGender(char);
                    const bounds = getCharacterReputationBounds(char.traitIds);
                    const value = getEffectiveReputation(char, faction.id);
                    const oblivious = isObliviousCharacter(char);
                    const reason = reasons[faction.id]?.trim() || undefined;

                    return (
                      <div
                        key={char.id}
                        className="flex flex-col gap-2 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-[150px] sm:w-48">
                          <div className="font-mono text-xs font-bold text-[#1b1a17]">
                            {char.name}
                          </div>
                          {(bounds.limitedBy.length > 0 || oblivious) && (
                            <div className="mt-0.5 flex flex-wrap gap-1 font-mono text-[9px] font-bold">
                              {bounds.limitedBy.includes('shrewd') && (
                                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-900">
                                  {getTraitName('shrewd', gender)} ≥0
                                </span>
                              )}
                              {bounds.limitedBy.includes('loudmouth') && (
                                <span className="rounded bg-red-100 px-1.5 py-0.5 text-red-900">
                                  {getTraitName('loudmouth', gender)} ≤0
                                </span>
                              )}
                              {oblivious && (
                                <span className="rounded bg-stone-200 px-1.5 py-0.5 text-stone-800">
                                  {getTraitName('oblivious', gender)} · не бачить
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <ReputationScaleBar value={value} bounds={bounds} compact />

                        <div className="flex shrink-0 items-center gap-1 font-mono">
                          {REPUTATION_DELTAS.map((delta) => {
                            const disabled =
                              (delta < 0 && value <= bounds.min) ||
                              (delta > 0 && value >= bounds.max);
                            return (
                              <button
                                key={delta}
                                type="button"
                                disabled={disabled}
                                onClick={() =>
                                  onAdjustCharacterReputation(char, faction, delta, reason)
                                }
                                className={`rounded border px-2 py-1 text-[11px] font-bold disabled:cursor-not-allowed disabled:opacity-35 ${
                                  delta < 0
                                    ? 'border-red-700/35 bg-white text-red-900 hover:bg-red-50'
                                    : 'border-emerald-700/35 bg-white text-emerald-900 hover:bg-emerald-50'
                                }`}
                              >
                                {formatReputationDelta(delta)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Collapsible per-faction reputation history */}
              <div className="border-t border-[#1b1a17]/15 bg-[#f2e8d5]/45">
                <button
                  type="button"
                  onClick={() => toggleHistory(faction.id)}
                  className="flex w-full items-center justify-between px-3.5 py-2 font-mono text-[11px] font-bold text-[#1e4e5f] hover:bg-[#f2e8d5]/80"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <History className="h-3.5 w-3.5" />
                    Історія змін ({factionEvents.length})
                  </span>
                  {isHistoryOpen ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
                {isHistoryOpen && (
                  <div className="border-t border-[#1b1a17]/10 bg-[#faf7f0]/75">
                    <ReputationEventList
                      events={factionEvents}
                      maxHeightClass="max-h-[260px]"
                      emptyText="По цій фракції змін ще не зафіксовано."
                      onUpdateReason={onUpdateReputationEventReason}
                      onDeleteEvent={onDeleteReputationEvent}
                    />
                  </div>
                )}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
