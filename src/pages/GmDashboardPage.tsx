import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Coins,
  ExternalLink,
  Flag,
  Heart,
  Plus,
  ScrollText,
  Settings,
  Shield,
  Star,
  User,
  Users,
} from 'lucide-react';
import { EventLogPanel } from '../components/gm/EventLogPanel';
import { GmQuestsPanel } from '../components/quests/GmQuestsPanel';
import { GmReputationPanel } from '../components/reputation/GmReputationPanel';
import {
  getProfessionName,
  MAIN_SKILLS,
  PROFESSION_MAP,
  resolveCharacterGender,
  SUB_SKILL_MAP,
} from '../domain/constants';
import { isQuestAssignedToCharacter } from '../domain/quests';
import { computeCharacterStats } from '../domain/rules';
import type {
  CharacterDoc,
  FactionDef,
  GameEventDoc,
  LevelSystemConfig,
  QuestDoc,
  QuestStatus,
  ReputationEventDoc,
} from '../domain/types';

type GmMainTab = 'party' | 'quests' | 'reputation';

const SKILL_GRID_LAYOUT =
  'grid grid-cols-2 grid-rows-[repeat(4,auto)] grid-flow-col md:grid-cols-4 md:grid-rows-none md:grid-flow-row';

interface GmDashboardPageProps {
  characters: CharacterDoc[];
  events: GameEventDoc[];
  reputationEvents: ReputationEventDoc[];
  quests: QuestDoc[];
  factions: FactionDef[];
  levelSystem?: LevelSystemConfig | null;
  busyQuestId: string | null;
  isDeveloper?: boolean;
  onClearDevEvents?: () => void;
  onClearDevReputationEvents?: () => void;
  onOpenCharacter: (characterId: string) => void;
  onCreateCharacter: () => void;
  onOpenSettings: () => void;
  onCreateQuest: (defaultAssigneeId?: string) => void;
  onEditQuest: (quest: QuestDoc) => void;
  onToggleQuestObjective: (quest: QuestDoc, objectiveId: string, branchId?: string) => void;
  onCompleteQuest: (quest: QuestDoc, grantRewards: boolean, branchId?: string) => void;
  onSetQuestStatus: (quest: QuestDoc, status: QuestStatus) => void;
  onRevealQuest: (quest: QuestDoc, category: 'main' | 'side') => void;
  onDeleteQuest: (quest: QuestDoc) => void;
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

export function GmDashboardPage({
  characters,
  events,
  reputationEvents,
  quests,
  factions,
  levelSystem,
  busyQuestId,
  isDeveloper = false,
  onClearDevEvents,
  onClearDevReputationEvents,
  onOpenCharacter,
  onCreateCharacter,
  onOpenSettings,
  onCreateQuest,
  onEditQuest,
  onToggleQuestObjective,
  onCompleteQuest,
  onSetQuestStatus,
  onRevealQuest,
  onDeleteQuest,
  onCreateFaction,
  onEditFaction,
  onToggleFactionVisibility,
  onDeleteFaction,
  onAdjustCharacterReputation,
  onAdjustPartyReputation,
  onUpdateReputationEventReason,
  onDeleteReputationEvent,
}: GmDashboardPageProps) {
  const [activeTab, setActiveTab] = useState<GmMainTab>('party');
  const [questAssigneeFilter, setQuestAssigneeFilter] = useState<string>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const activeQuests = useMemo(
    () => quests.filter((q) => q.status === 'active'),
    [quests],
  );

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openCharacterQuests = (characterId: string) => {
    setQuestAssigneeFilter(characterId);
    setActiveTab('quests');
  };

  return (
    <main className="mx-auto max-w-7xl px-3 py-5 sm:px-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1b1a17]/20 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-[#1b1a17]">
            Панель Генерального директора
          </h1>
          <p className="font-mono text-xs text-[#1b1a17]/70">
            Компактний огляд партії в реальному часі • Натисніть на персонажа для повного
            редагування
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onCreateQuest()}
            className="inline-flex items-center gap-1.5 rounded border-2 border-[#1b1a17] bg-[#1e4e5f] px-3.5 py-2 font-display text-sm font-bold uppercase tracking-wider text-white shadow transition hover:bg-[#163a47]"
          >
            <ScrollText className="h-4 w-4 text-[#e8a317]" />
            Новий квест
          </button>

          <button
            type="button"
            onClick={onCreateCharacter}
            className="inline-flex items-center gap-1.5 rounded border-2 border-[#1b1a17] bg-[#e8a317] px-3.5 py-2 font-display text-sm font-bold uppercase tracking-wider text-[#1b1a17] shadow transition hover:bg-[#f5b935]"
          >
            <Plus className="h-4 w-4" />
            Нова анкета
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 rounded border-2 border-[#1b1a17] bg-[#1e2629] px-3.5 py-2 font-display text-sm font-bold uppercase tracking-wider text-[#faf7f0] shadow transition hover:bg-[#2a363b]"
          >
            <Settings className="h-4 w-4 text-[#e8a317]" />
            Налаштування GM
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Main area: Party Overview | Quests */}
        <div className="space-y-3.5 xl:col-span-8">
          <div className="inline-flex rounded border-2 border-[#1b1a17] bg-[#f2e8d5] p-1 font-mono text-xs font-bold shadow-sm">
            <button
              type="button"
              onClick={() => setActiveTab('party')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 transition ${
                activeTab === 'party'
                  ? 'bg-[#1e2629] text-[#e8a317] shadow-sm'
                  : 'text-[#1b1a17]/80 hover:bg-white/70'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Партія ({characters.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('quests')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 transition ${
                activeTab === 'quests'
                  ? 'bg-[#1e2629] text-[#e8a317] shadow-sm'
                  : 'text-[#1b1a17]/80 hover:bg-white/70'
              }`}
            >
              <ScrollText className="h-3.5 w-3.5" />
              Квести ({activeQuests.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reputation')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 transition ${
                activeTab === 'reputation'
                  ? 'bg-[#1e2629] text-[#e8a317] shadow-sm'
                  : 'text-[#1b1a17]/80 hover:bg-white/70'
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              Репутація ({factions.length})
            </button>
          </div>

          {activeTab === 'reputation' ? (
            <GmReputationPanel
              factions={factions}
              characters={characters}
              reputationEvents={reputationEvents}
              onCreateFaction={onCreateFaction}
              onEditFaction={onEditFaction}
              onToggleFactionVisibility={onToggleFactionVisibility}
              onDeleteFaction={onDeleteFaction}
              onAdjustCharacterReputation={onAdjustCharacterReputation}
              onAdjustPartyReputation={onAdjustPartyReputation}
              onUpdateReputationEventReason={onUpdateReputationEventReason}
              onDeleteReputationEvent={onDeleteReputationEvent}
            />
          ) : activeTab === 'quests' ? (
            <GmQuestsPanel
              quests={quests}
              characters={characters}
              assigneeFilter={questAssigneeFilter}
              onChangeAssigneeFilter={setQuestAssigneeFilter}
              busyQuestId={busyQuestId}
              onCreateQuest={onCreateQuest}
              onEditQuest={onEditQuest}
              onToggleObjective={onToggleQuestObjective}
              onCompleteQuest={onCompleteQuest}
              onSetQuestStatus={onSetQuestStatus}
              onRevealQuest={onRevealQuest}
              onDeleteQuest={onDeleteQuest}
            />
          ) : characters.length === 0 ? (
            <div className="paper-card rounded border-2 border-dashed border-[#1b1a17]/35 p-8 text-center font-mono text-xs">
              Персонажів ще немає. Натисніть «Нова анкета», щоб створити першого персонажа.
            </div>
          ) : (
            characters.map((char) => {
              const stats = computeCharacterStats(char, undefined, levelSystem);
              const profession = PROFESSION_MAP[char.professionId];
              const professionName =
                getProfessionName(profession, resolveCharacterGender(char)) || char.professionId;
              const isExpanded = Boolean(expandedIds[char.id]);
              const isLowHp = char.hpCurrent <= Math.ceil(stats.maxHp * 0.35);
              const charActiveQuestsCount = activeQuests.filter((q) =>
                isQuestAssignedToCharacter(q, char.id),
              ).length;

              return (
                <article
                  key={char.id}
                  className="paper-card overflow-hidden rounded-sm border-2 border-[#1b1a17] shadow-md"
                >
                  <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="ornate-border h-14 w-12 shrink-0 overflow-hidden bg-[#d8d0c1]">
                        {char.portraitUrl ? (
                          <img
                            src={char.portraitUrl}
                            alt={char.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#1b1a17]/35">
                            <User className="h-6 w-6" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 font-mono">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-xl font-bold text-[#1b1a17]">
                            {char.name}
                          </h2>
                          <span className="rounded bg-[#1e2629] px-2 py-0.5 text-[11px] font-bold text-[#e8a317]">
                            Рів. {stats.level} ({char.xp} ОД)
                          </span>
                        </div>
                        <p className="text-xs text-[#1e4e5f]">
                          {professionName} • {char.archetype || '—'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 font-mono text-xs font-bold">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-2 py-1 ${
                          char.hpCurrent <= 0
                            ? 'border-red-600 bg-red-100 text-red-900'
                            : isLowHp
                              ? 'border-amber-500 bg-amber-100 text-amber-950'
                              : 'border-emerald-700/30 bg-emerald-50 text-emerald-900'
                        }`}
                      >
                        <Heart className="h-3.5 w-3.5 fill-current" />
                        {char.hpCurrent}/{stats.maxHp}
                      </span>

                      <span className="inline-flex items-center gap-0.5 rounded border border-amber-700/30 bg-amber-50 px-2 py-1 text-amber-900">
                        <Shield className="mr-0.5 h-3.5 w-3.5" />
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3 w-3 ${
                              i < char.armor
                                ? 'fill-amber-500 text-amber-600'
                                : 'text-[#1b1a17]/20'
                            }`}
                          />
                        ))}
                      </span>

                      <span className="inline-flex items-center gap-1 rounded border border-[#1b1a17]/20 bg-white px-2 py-1">
                        <Coins className="h-3.5 w-3.5 text-amber-700" />
                        {char.bits}
                      </span>

                      <button
                        type="button"
                        onClick={() => openCharacterQuests(char.id)}
                        title="Переглянути квести персонажа"
                        className="inline-flex items-center gap-1 rounded border border-violet-700/30 bg-violet-50 px-2 py-1 text-violet-950 transition hover:bg-violet-100"
                      >
                        <ScrollText className="h-3.5 w-3.5 text-violet-700" />
                        {charActiveQuestsCount}
                      </button>

                      <button
                        type="button"
                        onClick={() => onCreateQuest(char.id)}
                        title={`Призначити квест для ${char.name}`}
                        className="inline-flex items-center gap-0.5 rounded border border-[#1e4e5f]/35 bg-white px-2 py-1 text-[#1e4e5f] transition hover:bg-[#1e4e5f]/10"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Квест
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenCharacter(char.id)}
                        className="inline-flex items-center gap-1 rounded bg-[#1e4e5f] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#163a47]"
                      >
                        Анкета
                        <ExternalLink className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Active injuries row */}
                  {char.injuries.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 border-t border-red-200 bg-red-50/75 px-3.5 py-1.5 font-mono text-[11px]">
                      <span className="font-bold text-red-900">Травми:</span>
                      {char.injuries.map((inj, i) => (
                        <span
                          key={`${inj}-${i}`}
                          className="rounded border border-red-300 bg-white px-2 py-0.5 text-red-950"
                        >
                          {inj}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Unified responsive skills grid (2x4 columns on mobile, 4x2 rows on md+) with in-place sub-skills */}
                  <div className="border-t border-[#1b1a17]/15 bg-[#f2e8d5]/60 px-3.5 py-2.5 font-mono">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#1b1a17]/60">
                        Навички
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleExpand(char.id)}
                        aria-expanded={isExpanded}
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold transition ${
                          isExpanded
                            ? 'border-[#1e4e5f] bg-[#1e4e5f] text-white hover:bg-[#163a47]'
                            : 'border-[#1b1a17]/25 bg-white text-[#1b1a17] hover:bg-[#faf7f0]'
                        }`}
                      >
                        Вузькі навички
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

                    <ul className={`${SKILL_GRID_LAYOUT} gap-1.5 sm:gap-2`}>
                      {MAIN_SKILLS.map((skill) => {
                        const blocked = stats.blockedMainSet.has(skill.id);
                        const val = stats.effectiveMainSkills[skill.id];
                        return (
                          <li
                            key={skill.id}
                            title={`${skill.name}: ${blocked ? 'Заблоковано' : val}`}
                            className={`min-w-0 rounded border transition-colors ${
                              isExpanded ? 'p-2' : 'px-2 py-1'
                            } ${
                              blocked
                                ? `border-red-300/80 bg-red-50/75 ${isExpanded ? 'opacity-65' : ''}`
                                : val >= 5
                                  ? 'border-[#1e4e5f]/50 bg-[#1e4e5f]/10'
                                  : val > 0
                                    ? 'border-[#1b1a17]/15 bg-white/80'
                                    : isExpanded
                                      ? 'border-[#1b1a17]/15 bg-white/75'
                                      : 'border-[#1b1a17]/10 bg-white/45'
                            }`}
                          >
                            <div
                              className={`flex items-baseline justify-between gap-1.5 text-[11px] leading-snug sm:text-xs ${
                                isExpanded ? 'border-b border-[#1b1a17]/10 pb-1 font-bold' : ''
                              } ${
                                blocked
                                  ? 'text-red-700/80 line-through'
                                  : val >= 5
                                    ? 'font-bold text-[#1e4e5f]'
                                    : val > 0
                                      ? 'text-[#1b1a17]'
                                      : 'text-[#1b1a17]/55'
                              }`}
                            >
                              <span className="truncate">{skill.name}</span>
                              <span className="shrink-0 font-bold tabular-nums">
                                {blocked ? '✕' : val}
                              </span>
                            </div>

                            {isExpanded && (
                              <ul className="mt-1 space-y-0.5 text-[11px]">
                                {skill.subSkills.map((subId) => {
                                  const subVal = stats.effectiveSubSkills[subId];
                                  return (
                                    <li
                                      key={subId}
                                      className={`flex items-baseline justify-between gap-1 ${
                                        subVal > 0 ? 'font-bold text-[#1b1a17]' : 'text-[#1b1a17]/55'
                                      }`}
                                    >
                                      <span className="truncate">{SUB_SKILL_MAP[subId].name}</span>
                                      <span className="shrink-0 tabular-nums">{subVal}</span>
                                    </li>
                                  );
                                })}
                              </ul>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Live Event Log */}
        <div className="xl:col-span-4">
          <div className="xl:sticky xl:top-16">
            <EventLogPanel
              events={events}
              reputationEvents={reputationEvents}
              isDeveloper={isDeveloper}
              onClearDevEvents={onClearDevEvents}
              onClearDevReputationEvents={onClearDevReputationEvents}
              onUpdateReputationEventReason={onUpdateReputationEventReason}
              onDeleteReputationEvent={onDeleteReputationEvent}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
