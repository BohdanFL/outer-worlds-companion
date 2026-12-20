import { useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  CheckSquare,
  Eye,
  EyeOff,
  GitBranch,
  Pencil,
  RotateCcw,
  Square,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  formatRewardSummary,
  getEffectiveQuestReward,
  hasNumericReward,
  isBranchedQuest,
} from '../../domain/quests';
import type { CharacterDoc, QuestCategory, QuestDoc, QuestStatus } from '../../domain/types';

interface QuestCardProps {
  quest: QuestDoc;
  characters: readonly CharacterDoc[];
  mode: 'gm' | 'player';
  busy?: boolean;
  onToggleObjective?: (quest: QuestDoc, objectiveId: string, branchId?: string) => void;
  onComplete?: (quest: QuestDoc, grantRewards: boolean, branchId?: string) => void;
  onSetStatus?: (quest: QuestDoc, status: QuestStatus) => void;
  onReveal?: (quest: QuestDoc, category: 'main' | 'side') => void;
  onEdit?: (quest: QuestDoc) => void;
  onDelete?: (quest: QuestDoc) => void;
}

const CATEGORY_LABELS: Record<QuestCategory, string> = {
  main: 'Основний',
  side: 'Побічний',
  secret: 'Таємний',
};

const STATUS_LABELS: Record<QuestStatus, string> = {
  active: 'Активний',
  completed: 'Виконано',
  failed: 'Провалено',
};

export function QuestCard({
  quest,
  characters,
  mode,
  busy = false,
  onToggleObjective,
  onComplete,
  onSetStatus,
  onReveal,
  onEdit,
  onDelete,
}: QuestCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pickingRevealCategory, setPickingRevealCategory] = useState(false);
  const [confirmingBranchId, setConfirmingBranchId] = useState<string | null>(null);

  const isGm = mode === 'gm';

  // Player view: clean card with title + description; reward is revealed ONLY after completion
  if (!isGm) {
    const completedRewardSummary =
      quest.status === 'completed' ? formatRewardSummary(getEffectiveQuestReward(quest)) : '';

    return (
      <article
        className={`rounded-sm border border-[#16232e]/30 bg-white/85 px-4 py-3 font-mono ${
          quest.status !== 'active' ? 'opacity-80' : ''
        }`}
      >
        <h3
          className={`font-display text-lg font-bold tracking-wide text-[#16232e] ${
            quest.status === 'completed'
              ? 'line-through decoration-emerald-800/60'
              : quest.status === 'failed'
                ? 'line-through decoration-red-700/60'
                : ''
          }`}
        >
          {quest.title}
        </h3>
        {quest.description.trim().length > 0 && (
          <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-[#16232e]/85">
            {quest.description}
          </p>
        )}
        {completedRewardSummary && (
          <div className="mt-2.5 inline-flex flex-wrap items-center gap-1.5 rounded border border-amber-700/30 bg-amber-50/90 px-2.5 py-1 text-[11px] font-semibold text-amber-950">
            <Award className="h-3.5 w-3.5 shrink-0 text-amber-700" />
            <span>Отримана нагорода: {completedRewardSummary}</span>
          </div>
        )}
      </article>
    );
  }

  const branched = isBranchedQuest(quest);
  const branches = quest.branches ?? [];
  const rewardSummary = !branched ? formatRewardSummary(quest) : '';
  const hasLinearNumericReward = !branched && hasNumericReward(quest);
  const canGrantReward = hasLinearNumericReward && !quest.rewardGranted;
  const canRegrantReward = hasLinearNumericReward && Boolean(quest.rewardGranted);

  const charById = new Map(characters.map((c) => [c.id, c]));
  const assignedChars = quest.assigneeIds
    .map((id) => charById.get(id))
    .filter((c): c is CharacterDoc => Boolean(c));

  const assigneeLabel =
    quest.scope === 'party'
      ? 'Уся партія'
      : assignedChars.length > 0
        ? assignedChars.map((c) => c.name).join(', ')
        : 'Персонажа видалено';

  const doneCount = quest.objectives.filter((o) => o.done).length;

  return (
    <article
      className={`paper-card rounded-sm border-2 font-mono shadow-sm transition ${
        quest.status === 'completed'
          ? 'border-emerald-900/45 opacity-90'
          : quest.status === 'failed'
            ? 'border-red-900/40 opacity-85'
            : 'border-[#1b1a17]'
      }`}
    >
      {/* Clean GM Card Header */}
      <div className="border-b border-[#1b1a17]/15 px-3.5 py-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3
              className={`font-display text-lg font-bold tracking-wide text-[#1b1a17] ${
                quest.status === 'completed'
                  ? 'line-through decoration-emerald-800/60'
                  : quest.status === 'failed'
                    ? 'line-through decoration-red-700/60'
                    : ''
              }`}
            >
              {quest.title}
            </h3>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-[#1b1a17]/65">
              {quest.category === 'secret' && (
                <span className="inline-flex items-center gap-1 rounded border border-violet-400/70 bg-violet-100/90 px-1.5 py-0.5 text-[10px] font-bold text-violet-950">
                  <EyeOff className="h-3 w-3" />
                  Лише GM
                </span>
              )}
              <span>
                {CATEGORY_LABELS[quest.category]} • {assigneeLabel} • {STATUS_LABELS[quest.status]}
              </span>
            </p>
          </div>

          {branched ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#1e2629] px-2 py-0.5 text-[11px] font-bold text-[#e8a317]">
              <GitBranch className="h-3 w-3" />
              Шляхів: {branches.length}
            </span>
          ) : (
            quest.objectives.length > 0 && (
              <span className="shrink-0 rounded bg-[#1e2629] px-2 py-0.5 text-[11px] font-bold text-[#e8a317]">
                {doneCount}/{quest.objectives.length}
              </span>
            )
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="space-y-3 px-3.5 py-3 text-xs">
        {quest.description.trim().length > 0 && (
          <p className="whitespace-pre-wrap leading-relaxed text-[#1b1a17]/90">
            {quest.description}
          </p>
        )}

        {branched ? (
          /* Branched resolution paths (GM-only until completed, when only reward is revealed to players) */
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wider text-[#1b1a17]/65">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1">
                  <GitBranch className="h-3 w-3 text-[#1e4e5f]" />
                  Шляхи вирішення
                </span>
                {quest.rewardGranted && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold normal-case tracking-normal text-emerald-900">
                    <Check className="h-3 w-3" />
                    Нагороду вже видано
                  </span>
                )}
              </span>
              <span className="inline-flex items-center gap-1 font-normal normal-case">
                <EyeOff className="h-3 w-3" />
                приховано від гравців
              </span>
            </div>

            {branches.map((branch) => {
              const isChosen =
                quest.status === 'completed' && quest.completedBranchId === branch.id;
              const isDimmed =
                quest.status === 'completed' &&
                Boolean(quest.completedBranchId) &&
                !isChosen;
              const branchDoneCount = branch.objectives.filter((o) => o.done).length;
              const branchRewardSummary = formatRewardSummary(branch);
              const branchHasNumeric = hasNumericReward(branch);
              const isConfirming = confirmingBranchId === branch.id;

              return (
                <div
                  key={branch.id}
                  className={`space-y-2 rounded border p-2.5 transition ${
                    isChosen
                      ? 'border-emerald-700/60 bg-emerald-50/55'
                      : isDimmed
                        ? 'border-[#1b1a17]/15 bg-white/40 opacity-55'
                        : 'border-[#1b1a17]/20 bg-white/70'
                  }`}
                >
                  {/* Branch header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-center gap-1.5">
                      <span className="font-bold text-[#1b1a17]">{branch.title}</span>
                      {isChosen && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          <Check className="h-3 w-3" />
                          Обрано
                        </span>
                      )}
                    </div>

                    {branch.objectives.length > 0 && (
                      <span className="shrink-0 rounded bg-[#1b1a17]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#1b1a17]/80">
                        {branchDoneCount}/{branch.objectives.length}
                      </span>
                    )}
                  </div>

                  {/* Branch checklist */}
                  {branch.objectives.length > 0 && (
                    <ul className="space-y-1">
                      {branch.objectives.map((obj) => (
                        <li key={obj.id}>
                          <button
                            type="button"
                            disabled={busy || !onToggleObjective}
                            onClick={() => onToggleObjective?.(quest, obj.id, branch.id)}
                            className="flex w-full items-start gap-2 text-left transition hover:text-[#1e4e5f] disabled:opacity-50"
                          >
                            {obj.done ? (
                              <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                            ) : (
                              <Square className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1b1a17]/45" />
                            )}
                            <span
                              className={
                                obj.done ? 'text-[#1b1a17]/50 line-through' : 'text-[#1b1a17]'
                              }
                            >
                              {obj.text}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Branch reward + completion trigger */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    {branchRewardSummary ? (
                      <div className="inline-flex flex-wrap items-center gap-1.5 rounded border border-amber-700/25 bg-amber-50/85 px-2 py-1 text-[11px] font-semibold text-amber-950">
                        <Award className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                        <span>{branchRewardSummary}</span>
                        {isChosen && quest.rewardGranted && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-900">
                            <Check className="h-3 w-3" />
                            Видано
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11px] italic text-[#1b1a17]/45">Без нагороди</span>
                    )}

                    {quest.status === 'active' && onComplete && (
                      isConfirming ? (
                        <div className="flex flex-wrap items-center gap-1">
                          {quest.rewardGranted ? (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setConfirmingBranchId(null);
                                  onComplete(quest, false, branch.id);
                                }}
                                className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2 py-1 text-[11px] font-bold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                Без нагороди
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setConfirmingBranchId(null);
                                  onComplete(quest, true, branch.id);
                                }}
                                title="Нагороду вже видавали раніше — натисніть, якщо справді хочете нарахувати повторно"
                                className="rounded border border-amber-700/50 bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-950 transition hover:bg-amber-100 disabled:opacity-50"
                              >
                                Видати повторно
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setConfirmingBranchId(null);
                                  onComplete(quest, true, branch.id);
                                }}
                                className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2 py-1 text-[11px] font-bold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                + нагорода
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setConfirmingBranchId(null);
                                  onComplete(quest, false, branch.id);
                                }}
                                className="rounded border border-emerald-800/35 bg-white px-2 py-1 text-[11px] font-bold text-emerald-900 transition hover:bg-emerald-50 disabled:opacity-50"
                              >
                                Без нагороди
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setConfirmingBranchId(null)}
                            className="rounded border border-[#1b1a17]/25 bg-white px-1.5 py-1 text-[11px] hover:bg-black/5"
                          >
                            Ні
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (branchHasNumeric) {
                              setConfirmingBranchId(branch.id);
                            } else {
                              onComplete(quest, false, branch.id);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Завершити шлях
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <>
            {/* Objectives checklist */}
            {quest.objectives.length > 0 && (
              <ul className="space-y-1.5 rounded border border-[#1b1a17]/15 bg-white/60 p-2.5">
                {quest.objectives.map((obj) => (
                  <li key={obj.id}>
                    <button
                      type="button"
                      disabled={busy || !onToggleObjective}
                      onClick={() => onToggleObjective?.(quest, obj.id)}
                      className="flex w-full items-start gap-2 text-left transition hover:text-[#1e4e5f] disabled:opacity-50"
                    >
                      {obj.done ? (
                        <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      ) : (
                        <Square className="mt-0.5 h-4 w-4 shrink-0 text-[#1b1a17]/45" />
                      )}
                      <span
                        className={
                          obj.done ? 'text-[#1b1a17]/50 line-through' : 'text-[#1b1a17]'
                        }
                      >
                        {obj.text}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Rewards strip */}
            {rewardSummary && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-amber-700/30 bg-amber-50/85 px-2.5 py-1.5 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-950">
                  <Award className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <span>Нагорода: {rewardSummary}</span>
                </span>
                {quest.rewardGranted ? (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-900">
                    <Check className="h-3 w-3" />
                    {quest.status === 'active' ? 'Нагороду вже видано' : 'Видано'}
                  </span>
                ) : (
                  quest.status === 'active' && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-amber-900/70">
                      <EyeOff className="h-3 w-3" />
                      приховано до виконання
                    </span>
                  )
                )}
              </div>
            )}
          </>
        )}

        {/* GM-only secret notes */}
        {quest.gmNotes && quest.gmNotes.trim().length > 0 && (
          <div className="rounded border border-dashed border-[#1e4e5f]/45 bg-[#1e4e5f]/5 px-2.5 py-2 text-[11px] text-[#1e4e5f]">
            <div className="mb-0.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider">
              <EyeOff className="h-3 w-3" />
              Нотатка GM (приховано від гравців)
            </div>
            <p className="whitespace-pre-wrap text-[#1b1a17]/85">{quest.gmNotes}</p>
          </div>
        )}
      </div>

      {/* GM Controls Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1b1a17]/15 bg-[#f2e8d5]/60 px-3.5 py-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          {quest.status === 'active' ? (
            <>
              {!branched && canGrantReward && onComplete && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onComplete(quest, true)}
                  className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 font-bold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Виконано + нагорода
                </button>
              )}

              {!branched && onComplete && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onComplete(quest, false)}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-bold transition disabled:opacity-50 ${
                    canGrantReward
                      ? 'border border-emerald-800/35 bg-white text-emerald-900 hover:bg-emerald-50'
                      : 'bg-emerald-700 text-white hover:bg-emerald-800'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {canGrantReward
                    ? 'Просто виконано'
                    : canRegrantReward
                      ? 'Виконано (без нагороди)'
                      : 'Виконано'}
                </button>
              )}

              {!branched && canRegrantReward && onComplete && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onComplete(quest, true)}
                  title="Нагороду вже видавали раніше — натисніть, якщо справді хочете нарахувати повторно"
                  className="inline-flex items-center gap-1 rounded border border-amber-700/50 bg-amber-50 px-2.5 py-1 font-bold text-amber-950 transition hover:bg-amber-100 disabled:opacity-50"
                >
                  <Award className="h-3.5 w-3.5 text-amber-700" />
                  Видати повторно
                </button>
              )}

              {onSetStatus && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onSetStatus(quest, 'failed')}
                  className="inline-flex items-center gap-1 rounded border border-red-800/35 bg-white px-2 py-1 font-semibold text-red-900 transition hover:bg-red-50 disabled:opacity-50"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Провалено
                </button>
              )}
            </>
          ) : (
            onSetStatus && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onSetStatus(quest, 'active')}
                className="inline-flex items-center gap-1 rounded border border-[#1b1a17]/30 bg-white px-2.5 py-1 font-semibold text-[#1b1a17] transition hover:bg-[#faf7f0] disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Повернути в активні
              </button>
            )
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {quest.category === 'secret' && onReveal && (
            pickingRevealCategory ? (
              <div className="flex flex-wrap items-center gap-1 rounded border border-violet-300 bg-violet-50/90 px-1.5 py-0.5">
                <span className="text-[10px] font-bold text-violet-950">Розкрити як:</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setPickingRevealCategory(false);
                    onReveal(quest, 'main');
                  }}
                  className="rounded bg-[#1e2629] px-2 py-0.5 font-bold text-[#e8a317] transition hover:bg-[#2a363b] disabled:opacity-50"
                >
                  Основний
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setPickingRevealCategory(false);
                    onReveal(quest, 'side');
                  }}
                  className="rounded bg-[#1e4e5f] px-2 py-0.5 font-bold text-white transition hover:bg-[#163a47] disabled:opacity-50"
                >
                  Побічний
                </button>
                <button
                  type="button"
                  onClick={() => setPickingRevealCategory(false)}
                  className="rounded border border-[#1b1a17]/25 bg-white px-1.5 py-0.5 text-[#1b1a17] hover:bg-black/5"
                >
                  Ні
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => setPickingRevealCategory(true)}
                title="Зробити квест видимим для призначених гравців"
                className="inline-flex items-center gap-1 rounded border border-violet-500/50 bg-violet-50 px-2 py-1 font-bold text-violet-950 transition hover:bg-violet-100 disabled:opacity-50"
              >
                <Eye className="h-3.5 w-3.5" />
                Розкрити
              </button>
            )
          )}

          {onEdit && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onEdit(quest)}
              className="inline-flex items-center gap-1 rounded border border-[#1b1a17]/25 bg-white px-2 py-1 font-semibold text-[#1b1a17] transition hover:bg-[#faf7f0] disabled:opacity-50"
            >
              <Pencil className="h-3 w-3" />
              Ред.
            </button>
          )}

          {onDelete &&
            (confirmDelete ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setConfirmDelete(false);
                    onDelete(quest);
                  }}
                  className="rounded bg-red-700 px-2 py-1 font-bold text-white hover:bg-red-800 disabled:opacity-50"
                >
                  Видалити!
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded border border-[#1b1a17]/25 bg-white px-2 py-1 hover:bg-black/5"
                >
                  Ні
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDelete(true)}
                title="Видалити квест"
                className="inline-flex items-center rounded border border-red-300 bg-white p-1 text-red-800 transition hover:bg-red-50 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            ))}
        </div>
      </div>
    </article>
  );
}
