import { useMemo, useState } from 'react';
import { Filter, Plus, ScrollText } from 'lucide-react';
import { isQuestAssignedToCharacter } from '../../domain/quests';
import type { CharacterDoc, QuestDoc, QuestStatus } from '../../domain/types';
import { QuestCard } from './QuestCard';

type StatusFilter = 'active' | 'completed' | 'failed' | 'all';

interface GmQuestsPanelProps {
  quests: readonly QuestDoc[];
  characters: readonly CharacterDoc[];
  assigneeFilter: string; // 'all' | 'party' | characterId
  onChangeAssigneeFilter: (filter: string) => void;
  busyQuestId: string | null;
  onCreateQuest: (defaultAssigneeId?: string) => void;
  onEditQuest: (quest: QuestDoc) => void;
  onToggleObjective: (quest: QuestDoc, objectiveId: string, branchId?: string) => void;
  onCompleteQuest: (quest: QuestDoc, grantRewards: boolean, branchId?: string) => void;
  onSetQuestStatus: (quest: QuestDoc, status: QuestStatus) => void;
  onRevealQuest: (quest: QuestDoc, category: 'main' | 'side') => void;
  onDeleteQuest: (quest: QuestDoc) => void;
}

export function GmQuestsPanel({
  quests,
  characters,
  assigneeFilter,
  onChangeAssigneeFilter,
  busyQuestId,
  onCreateQuest,
  onEditQuest,
  onToggleObjective,
  onCompleteQuest,
  onSetQuestStatus,
  onRevealQuest,
  onDeleteQuest,
}: GmQuestsPanelProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');

  const assigneeFiltered = useMemo(() => {
    if (assigneeFilter === 'all') return quests;
    if (assigneeFilter === 'party') return quests.filter((q) => q.scope === 'party');
    return quests.filter((q) => isQuestAssignedToCharacter(q, assigneeFilter));
  }, [quests, assigneeFilter]);

  const counts = useMemo(() => {
    let active = 0;
    let completed = 0;
    let failed = 0;
    for (const q of assigneeFiltered) {
      if (q.status === 'active') active += 1;
      else if (q.status === 'completed') completed += 1;
      else failed += 1;
    }
    return { active, completed, failed, all: assigneeFiltered.length };
  }, [assigneeFiltered]);

  const visibleQuests = useMemo(() => {
    if (statusFilter === 'all') return assigneeFiltered;
    return assigneeFiltered.filter((q) => q.status === statusFilter);
  }, [assigneeFiltered, statusFilter]);

  const defaultAssigneeForCreate =
    assigneeFilter !== 'all' && assigneeFilter !== 'party' ? assigneeFilter : undefined;

  return (
    <div className="space-y-3.5">
      {/* Filter bar */}
      <div className="paper-card flex flex-wrap items-center justify-between gap-2.5 rounded-sm border-2 border-[#1b1a17] p-3 font-mono text-xs shadow-sm">
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              ['active', `Активні (${counts.active})`],
              ['completed', `Виконані (${counts.completed})`],
              ['failed', `Провалені (${counts.failed})`],
              ['all', `Усі (${counts.all})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setStatusFilter(id)}
              className={`rounded px-2.5 py-1 font-bold transition ${
                statusFilter === id
                  ? 'bg-[#1e2629] text-[#e8a317]'
                  : 'bg-[#f2e8d5]/80 text-[#1b1a17]/80 hover:bg-[#e8dcc4]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <Filter className="h-3.5 w-3.5 text-[#1b1a17]/60" />
          <select
            value={assigneeFilter}
            onChange={(e) => onChangeAssigneeFilter(e.target.value)}
            aria-label="Фільтр квестів за персонажем"
            className="rounded border border-[#1b1a17]/30 bg-white px-2.5 py-1 text-xs font-semibold focus:border-[#1e4e5f] focus:outline-none"
          >
            <option value="all">Усі квести партії</option>
            <option value="party">Лише спільні (вся партія)</option>
            {characters.map((c) => (
              <option key={c.id} value={c.id}>
                Квести: {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quests list */}
      {visibleQuests.length === 0 ? (
        <div className="paper-card flex flex-col items-center justify-center gap-3 rounded-sm border-2 border-dashed border-[#1b1a17]/35 p-8 text-center font-mono text-xs">
          <ScrollText className="h-8 w-8 text-[#1b1a17]/30" />
          <p className="text-[#1b1a17]/70">
            {quests.length === 0
              ? 'Квестів ще немає. Створіть перше завдання для партії або конкретного гравця.'
              : 'За вибраним фільтром квестів не знайдено.'}
          </p>
          <button
            type="button"
            onClick={() => onCreateQuest(defaultAssigneeForCreate)}
            className="inline-flex items-center gap-1.5 rounded border-2 border-[#1b1a17] bg-[#e8a317] px-3.5 py-1.5 font-display text-sm font-bold uppercase tracking-wider text-[#1b1a17] shadow transition hover:bg-[#f5b935]"
          >
            <Plus className="h-4 w-4" />
            Створити квест
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleQuests.map((quest) => (
            <QuestCard
              key={quest.id}
              quest={quest}
              characters={characters}
              mode="gm"
              busy={busyQuestId === quest.id}
              onToggleObjective={onToggleObjective}
              onComplete={onCompleteQuest}
              onSetStatus={onSetQuestStatus}
              onReveal={onRevealQuest}
              onEdit={onEditQuest}
              onDelete={onDeleteQuest}
            />
          ))}
        </div>
      )}
    </div>
  );
}
