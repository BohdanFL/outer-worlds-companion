import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { filterQuestsForCharacter } from '../../domain/quests';
import type { CharacterDoc, QuestDoc, QuestStatus } from '../../domain/types';
import { QuestCard } from './QuestCard';

type AppendixTab = 'active' | 'archive';

interface CharacterQuestsPanelProps {
    character: CharacterDoc;
    characters: readonly CharacterDoc[];
    quests: readonly QuestDoc[];
    isGm: boolean;
    busyQuestId?: string | null;
    onCreateQuest?: (defaultAssigneeId?: string) => void;
    onEditQuest?: (quest: QuestDoc) => void;
    onToggleObjective?: (quest: QuestDoc, objectiveId: string, branchId?: string) => void;
    onCompleteQuest?: (quest: QuestDoc, grantRewards: boolean, branchId?: string) => void;
    onSetQuestStatus?: (quest: QuestDoc, status: QuestStatus) => void;
    onRevealQuest?: (quest: QuestDoc, category: 'main' | 'side') => void;
    onDeleteQuest?: (quest: QuestDoc) => void;
}

export function CharacterQuestsPanel({
    character,
    characters,
    quests,
    isGm,
    busyQuestId = null,
    onCreateQuest,
    onEditQuest,
    onToggleObjective,
    onCompleteQuest,
    onSetQuestStatus,
    onRevealQuest,
    onDeleteQuest,
}: CharacterQuestsPanelProps) {
    const [tab, setTab] = useState<AppendixTab>('active');

    const visibleQuests = useMemo(
        () =>
            filterQuestsForCharacter(quests, character.id, {
                includeSecret: isGm,
            }),
        [quests, character.id, isGm],
    );

    const activeQuests = useMemo(
        () => visibleQuests.filter((q) => q.status === 'active'),
        [visibleQuests],
    );

    const archivedQuests = useMemo(
        () => visibleQuests.filter((q) => q.status !== 'active'),
        [visibleQuests],
    );

    const shownQuests = tab === 'active' ? activeQuests : archivedQuests;

    return (
        <section className="paper-card rounded-sm border-2 border-[#16232e] p-4 shadow-md sm:p-6">
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#16232e] pb-2">
                <h2 className="font-display text-base font-bold uppercase tracking-widest text-[#16232e]">
                    Додаток №2 — Квести
                </h2>

                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    {archivedQuests.length > 0 && (
                        <div className="inline-flex rounded border border-[#16232e]/30 bg-[#f2e8d5]/80 p-0.5 font-bold">
                            <button
                                type="button"
                                onClick={() => setTab('active')}
                                className={`rounded px-2.5 py-0.5 transition ${
                                    tab === 'active'
                                        ? 'bg-[#16232e] text-[#e8a317]'
                                        : 'text-[#16232e]/75 hover:bg-white/70'
                                }`}>
                                Активні ({activeQuests.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setTab('archive')}
                                className={`rounded px-2.5 py-0.5 transition ${
                                    tab === 'archive'
                                        ? 'bg-[#16232e] text-[#e8a317]'
                                        : 'text-[#16232e]/75 hover:bg-white/70'
                                }`}>
                                Архів ({archivedQuests.length})
                            </button>
                        </div>
                    )}

                    {isGm && onCreateQuest && (
                        <button
                            type="button"
                            onClick={() => onCreateQuest(character.id)}
                            className="inline-flex items-center gap-1 rounded bg-[#1e4e5f] px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-[#163a47]">
                            <Plus className="h-3.5 w-3.5 text-[#e8a317]" />
                            Призначити квест
                        </button>
                    )}
                </div>
            </div>

            {shownQuests.length === 0 ? (
                <p className="font-mono text-xs italic text-[#16232e]/55">
                    {tab === 'active'
                        ? 'Активних квестів наразі немає.'
                        : 'Завершених квестів ще немає.'}
                </p>
            ) : (
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                    {shownQuests.map((quest) => (
                        <QuestCard
                            key={quest.id}
                            quest={quest}
                            characters={characters}
                            mode={isGm ? 'gm' : 'player'}
                            busy={busyQuestId === quest.id}
                            onToggleObjective={isGm ? onToggleObjective : undefined}
                            onComplete={isGm ? onCompleteQuest : undefined}
                            onSetStatus={isGm ? onSetQuestStatus : undefined}
                            onReveal={isGm ? onRevealQuest : undefined}
                            onEdit={isGm ? onEditQuest : undefined}
                            onDelete={isGm ? onDeleteQuest : undefined}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}
