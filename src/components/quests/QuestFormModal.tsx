import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckSquare,
  EyeOff,
  GitBranch,
  ListChecks,
  Plus,
  ScrollText,
  Square,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { isBranchedQuest } from '../../domain/quests';
import type {
  CharacterDoc,
  QuestBranch,
  QuestCategory,
  QuestDoc,
  QuestObjective,
  QuestScope,
} from '../../domain/types';

interface QuestFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  characters: readonly CharacterDoc[];
  initialQuest?: QuestDoc;
  defaultAssigneeId?: string;
  onSave: (quest: QuestDoc) => Promise<void>;
  onClose: () => void;
}

type QuestStructureMode = 'linear' | 'branched';

interface BranchDraft {
  id: string;
  title: string;
  objectives: QuestObjective[];
  newObjectiveText: string;
  rewardXp: string;
  rewardBits: string;
  rewardText: string;
}

function makeObjectiveId(): string {
  return `obj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function makeBranchId(): string {
  return `branch-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function makeQuestId(): string {
  return `quest-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function createEmptyBranchDraft(): BranchDraft {
  return {
    id: makeBranchId(),
    title: '',
    objectives: [],
    newObjectiveText: '',
    rewardXp: '',
    rewardBits: '',
    rewardText: '',
  };
}

function branchToDraft(branch: QuestBranch): BranchDraft {
  return {
    id: branch.id,
    title: branch.title,
    objectives: branch.objectives,
    newObjectiveText: '',
    rewardXp: branch.rewardXp ? String(branch.rewardXp) : '',
    rewardBits: branch.rewardBits ? String(branch.rewardBits) : '',
    rewardText: branch.rewardText ?? '',
  };
}

export function QuestFormModal({
  isOpen,
  mode,
  characters,
  initialQuest,
  defaultAssigneeId,
  onSave,
  onClose,
}: QuestFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<QuestCategory>('side');
  const [scope, setScope] = useState<QuestScope>('party');
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);
  const [structure, setStructure] = useState<QuestStructureMode>('linear');
  const [objectives, setObjectives] = useState<QuestObjective[]>([]);
  const [newObjectiveText, setNewObjectiveText] = useState('');
  const [rewardXp, setRewardXp] = useState('');
  const [rewardBits, setRewardBits] = useState('');
  const [rewardText, setRewardText] = useState('');
  const [branches, setBranches] = useState<BranchDraft[]>([]);
  const [gmNotes, setGmNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (mode === 'edit' && initialQuest) {
      setTitle(initialQuest.title);
      setDescription(initialQuest.description);
      setCategory(initialQuest.category);
      setScope(initialQuest.scope);
      setAssigneeIds(initialQuest.assigneeIds);
      if (isBranchedQuest(initialQuest)) {
        setStructure('branched');
        setBranches((initialQuest.branches ?? []).map(branchToDraft));
        setObjectives([]);
        setRewardXp('');
        setRewardBits('');
        setRewardText('');
      } else {
        setStructure('linear');
        setBranches([]);
        setObjectives(initialQuest.objectives);
        setRewardXp(initialQuest.rewardXp ? String(initialQuest.rewardXp) : '');
        setRewardBits(initialQuest.rewardBits ? String(initialQuest.rewardBits) : '');
        setRewardText(initialQuest.rewardText ?? '');
      }
      setGmNotes(initialQuest.gmNotes ?? '');
    } else {
      setTitle('');
      setDescription('');
      setCategory(defaultAssigneeId ? 'side' : 'main');
      setScope(defaultAssigneeId ? 'assigned' : 'party');
      setAssigneeIds(defaultAssigneeId ? [defaultAssigneeId] : []);
      setStructure('linear');
      setBranches([]);
      setObjectives([]);
      setRewardXp('');
      setRewardBits('');
      setRewardText('');
      setGmNotes('');
    }
    setNewObjectiveText('');
    setError(null);
    setSaving(false);
  }, [isOpen, mode, initialQuest, defaultAssigneeId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, saving, onClose]);

  if (!isOpen) return null;

  const toggleAssignee = (charId: string) => {
    setAssigneeIds((prev) =>
      prev.includes(charId) ? prev.filter((id) => id !== charId) : [...prev, charId],
    );
  };

  const handleSwitchStructure = (next: QuestStructureMode) => {
    if (next === structure) return;
    setError(null);
    if (next === 'branched') {
      if (branches.length === 0) {
        const firstBranch: BranchDraft = {
          id: makeBranchId(),
          title: '',
          objectives: [...objectives],
          newObjectiveText,
          rewardXp,
          rewardBits,
          rewardText,
        };
        setBranches([firstBranch, createEmptyBranchDraft()]);
      }
      setStructure('branched');
    } else {
      const hasLinearData =
        objectives.length > 0 ||
        rewardXp.trim() !== '' ||
        rewardBits.trim() !== '' ||
        rewardText.trim() !== '';
      if (!hasLinearData && branches.length > 0) {
        const first = branches[0];
        setObjectives([...first.objectives]);
        setNewObjectiveText(first.newObjectiveText);
        setRewardXp(first.rewardXp);
        setRewardBits(first.rewardBits);
        setRewardText(first.rewardText);
      }
      setStructure('linear');
    }
  };

  const handleAddObjective = () => {
    const trimmed = newObjectiveText.trim();
    if (!trimmed) return;
    setObjectives((prev) => [...prev, { id: makeObjectiveId(), text: trimmed, done: false }]);
    setNewObjectiveText('');
  };

  const handleToggleObjective = (objId: string) => {
    setObjectives((prev) =>
      prev.map((obj) => (obj.id === objId ? { ...obj, done: !obj.done } : obj)),
    );
  };

  const handleRemoveObjective = (objId: string) => {
    setObjectives((prev) => prev.filter((obj) => obj.id !== objId));
  };

  const updateBranch = (branchId: string, updater: (b: BranchDraft) => BranchDraft) => {
    setBranches((prev) => prev.map((b) => (b.id === branchId ? updater(b) : b)));
  };

  const handleAddBranch = () => {
    setBranches((prev) => [...prev, createEmptyBranchDraft()]);
  };

  const handleRemoveBranch = (branchId: string) => {
    setBranches((prev) => prev.filter((b) => b.id !== branchId));
  };

  const handleAddBranchObjective = (branchId: string) => {
    updateBranch(branchId, (b) => {
      const trimmed = b.newObjectiveText.trim();
      if (!trimmed) return b;
      return {
        ...b,
        objectives: [...b.objectives, { id: makeObjectiveId(), text: trimmed, done: false }],
        newObjectiveText: '',
      };
    });
  };

  const handleToggleBranchObjective = (branchId: string, objId: string) => {
    updateBranch(branchId, (b) => ({
      ...b,
      objectives: b.objectives.map((obj) =>
        obj.id === objId ? { ...obj, done: !obj.done } : obj,
      ),
    }));
  };

  const handleRemoveBranchObjective = (branchId: string, objId: string) => {
    updateBranch(branchId, (b) => ({
      ...b,
      objectives: b.objectives.filter((obj) => obj.id !== objId),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Введіть назву квесту.');
      return;
    }

    if (scope === 'assigned' && assigneeIds.length === 0) {
      setError('Оберіть хоча б одного персонажа або перемкніть на «Уся партія».');
      return;
    }

    const now = Date.now();
    let questDoc: QuestDoc;

    if (structure === 'branched') {
      if (branches.length === 0) {
        setError('Додайте щонайменше один шлях вирішення або перемкніть на «Лінійний».');
        return;
      }

      const finalBranches: QuestBranch[] = [];
      for (let i = 0; i < branches.length; i += 1) {
        const b = branches[i];
        const bTitle = b.title.trim();
        if (!bTitle) {
          setError(`Введіть назву для шляху №${i + 1}.`);
          return;
        }
        const parsedXp = b.rewardXp.trim() === '' ? undefined : Number.parseInt(b.rewardXp, 10);
        if (parsedXp !== undefined && (Number.isNaN(parsedXp) || parsedXp < 0)) {
          setError(`Нагорода ОД у шляху «${bTitle}» має бути невід’ємним числом.`);
          return;
        }
        const parsedBits =
          b.rewardBits.trim() === '' ? undefined : Number.parseInt(b.rewardBits, 10);
        if (parsedBits !== undefined && Number.isNaN(parsedBits)) {
          setError(`Нагорода в бітах у шляху «${bTitle}» має бути цілим числом.`);
          return;
        }

        const branchObjectives = [...b.objectives];
        if (b.newObjectiveText.trim()) {
          branchObjectives.push({
            id: makeObjectiveId(),
            text: b.newObjectiveText.trim(),
            done: false,
          });
        }

        finalBranches.push({
          id: b.id,
          title: bTitle,
          objectives: branchObjectives,
          rewardXp: parsedXp && parsedXp > 0 ? parsedXp : undefined,
          rewardBits: parsedBits && parsedBits !== 0 ? parsedBits : undefined,
          rewardText: b.rewardText.trim() || undefined,
        });
      }

      const preservedCompletedBranchId =
        mode === 'edit' &&
        initialQuest?.completedBranchId &&
        finalBranches.some((b) => b.id === initialQuest.completedBranchId)
          ? initialQuest.completedBranchId
          : undefined;

      questDoc = {
        id: mode === 'edit' && initialQuest ? initialQuest.id : makeQuestId(),
        title: trimmedTitle,
        description: description.trim(),
        scope,
        assigneeIds: scope === 'party' ? [] : assigneeIds,
        category,
        status: mode === 'edit' && initialQuest ? initialQuest.status : 'active',
        objectives: [],
        branches: finalBranches,
        completedBranchId: preservedCompletedBranchId,
        createdByDev: mode === 'edit' && initialQuest ? initialQuest.createdByDev : undefined,
        rewardGranted: mode === 'edit' && initialQuest ? initialQuest.rewardGranted : undefined,
        gmNotes: gmNotes.trim() || undefined,
        createdAt: mode === 'edit' && initialQuest ? initialQuest.createdAt : now,
        updatedAt: now,
        completedAt: mode === 'edit' && initialQuest ? initialQuest.completedAt : undefined,
      };
    } else {
      const parsedXp = rewardXp.trim() === '' ? undefined : Number.parseInt(rewardXp, 10);
      if (parsedXp !== undefined && (Number.isNaN(parsedXp) || parsedXp < 0)) {
        setError('Нагорода ОД має бути невід’ємним числом.');
        return;
      }

      const parsedBits = rewardBits.trim() === '' ? undefined : Number.parseInt(rewardBits, 10);
      if (parsedBits !== undefined && Number.isNaN(parsedBits)) {
        setError('Нагорода в бітах має бути цілим числом.');
        return;
      }

      // Include unsaved draft objective if user typed one without pressing "+"
      const finalObjectives = [...objectives];
      if (newObjectiveText.trim()) {
        finalObjectives.push({
          id: makeObjectiveId(),
          text: newObjectiveText.trim(),
          done: false,
        });
      }

      questDoc = {
        id: mode === 'edit' && initialQuest ? initialQuest.id : makeQuestId(),
        title: trimmedTitle,
        description: description.trim(),
        scope,
        assigneeIds: scope === 'party' ? [] : assigneeIds,
        category,
        status: mode === 'edit' && initialQuest ? initialQuest.status : 'active',
        objectives: finalObjectives,
        rewardXp: parsedXp && parsedXp > 0 ? parsedXp : undefined,
        rewardBits: parsedBits && parsedBits !== 0 ? parsedBits : undefined,
        rewardText: rewardText.trim() || undefined,
        createdByDev: mode === 'edit' && initialQuest ? initialQuest.createdByDev : undefined,
        rewardGranted: mode === 'edit' && initialQuest ? initialQuest.rewardGranted : undefined,
        gmNotes: gmNotes.trim() || undefined,
        createdAt: mode === 'edit' && initialQuest ? initialQuest.createdAt : now,
        updatedAt: now,
        completedAt: mode === 'edit' && initialQuest ? initialQuest.completedAt : undefined,
      };
    }

    setSaving(true);
    try {
      await onSave(questDoc);
      onClose();
    } catch {
      setError('Не вдалося зберегти квест. Перевірте з’єднання.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[1px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quest-form-modal-title"
    >
      <div
        className="fixed inset-0"
        onClick={() => {
          if (!saving) onClose();
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-sm border-2 border-[#1b1a17] bg-[#faf7f0] font-mono shadow-2xl">
        <div className="flex items-center justify-between border-b-2 border-[#1b1a17] bg-[#1e2629] px-4 py-3 text-[#faf7f0]">
          <div className="flex items-center gap-2">
            <ScrollText className="h-5 w-5 text-[#e8a317]" />
            <h2
              id="quest-form-modal-title"
              className="font-display text-lg font-bold uppercase tracking-wider text-[#e8a317]"
            >
              {mode === 'edit' ? 'Редагувати квест' : 'Новий квест'}
            </h2>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded border border-[#faf7f0]/30 p-1.5 text-[#faf7f0] transition hover:bg-[#faf7f0]/15 disabled:opacity-50"
            aria-label="Закрити"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {error && (
            <p className="rounded border border-red-400 bg-red-50 px-3 py-2 text-xs font-semibold text-red-900">
              {error}
            </p>
          )}

          {/* Title */}
          <div>
            <label
              htmlFor="quest-title-input"
              className="mb-1 block text-xs font-bold uppercase text-[#1b1a17]/75"
            >
              Назва квесту *
            </label>
            <input
              id="quest-title-input"
              type="text"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Напр.: Знайти зниклу партію сольового тунця"
              className="w-full rounded border-2 border-[#1b1a17]/40 bg-white px-3 py-2 text-xs font-semibold focus:border-[#1e4e5f] focus:outline-none"
            />
          </div>

          {/* Category + Scope */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-xs font-bold uppercase text-[#1b1a17]/75">
                Тип квесту
              </span>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ['main', 'Основний'],
                    ['side', 'Побічний'],
                    ['secret', 'Таємний'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCategory(id)}
                    className={`rounded border px-2 py-1.5 text-[11px] font-bold transition ${
                      category === id
                        ? 'border-[#1b1a17] bg-[#1e2629] text-[#e8a317]'
                        : 'border-[#1b1a17]/25 bg-white text-[#1b1a17]/80 hover:bg-[#f2e8d5]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-bold uppercase text-[#1b1a17]/75">
                Призначення
              </span>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setScope('party')}
                  className={`inline-flex items-center justify-center gap-1 rounded border px-2 py-1.5 text-[11px] font-bold transition ${
                    scope === 'party'
                      ? 'border-[#1b1a17] bg-[#1e4e5f] text-white'
                      : 'border-[#1b1a17]/25 bg-white text-[#1b1a17]/80 hover:bg-[#f2e8d5]'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  Уся партія
                </button>
                <button
                  type="button"
                  onClick={() => setScope('assigned')}
                  className={`rounded border px-2 py-1.5 text-[11px] font-bold transition ${
                    scope === 'assigned'
                      ? 'border-[#1b1a17] bg-[#1e4e5f] text-white'
                      : 'border-[#1b1a17]/25 bg-white text-[#1b1a17]/80 hover:bg-[#f2e8d5]'
                  }`}
                >
                  Вибірково
                </button>
              </div>
            </div>
          </div>

          {/* Secret quest notice */}
          {category === 'secret' && (
            <div className="flex items-start gap-2 rounded border border-violet-300 bg-violet-50/85 px-3 py-2 text-[11px] text-violet-950">
              <EyeOff className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-700" />
              <span>
                Таємний квест бачить <strong>лише Генеральний директор</strong> — гравці його не побачать, доки
                ви не розкриєте його (перевівши в «Основний» або «Побічний»).
              </span>
            </div>
          )}

          {/* Character picker when scope === 'assigned' */}
          {scope === 'assigned' && (
            <div className="rounded border border-[#1b1a17]/20 bg-[#f2e8d5]/60 p-3">
              <span className="mb-2 block text-[11px] font-bold uppercase text-[#1b1a17]/75">
                {category === 'secret'
                  ? 'До кого прив’язаний (для обліку й нагороди; гравці не бачать):'
                  : 'Хто отримує та бачить цей квест:'}
              </span>
              {characters.length === 0 ? (
                <p className="text-xs italic text-[#1b1a17]/60">
                  У кампанії ще немає персонажів.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {characters.map((c) => {
                    const selected = assigneeIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleAssignee(c.id)}
                        className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-semibold transition ${
                          selected
                            ? 'border-[#1e4e5f] bg-[#1e4e5f] text-white'
                            : 'border-[#1b1a17]/25 bg-white text-[#1b1a17] hover:bg-[#faf7f0]'
                        }`}
                      >
                        {selected ? (
                          <CheckSquare className="h-3.5 w-3.5" />
                        ) : (
                          <Square className="h-3.5 w-3.5 opacity-50" />
                        )}
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Description */}
          <div>
            <label
              htmlFor="quest-desc-input"
              className="mb-1 block text-xs font-bold uppercase text-[#1b1a17]/75"
            >
              Опис (опціонально)
            </label>
            <textarea
              id="quest-desc-input"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Контекст завдання, умови, деталі для гравців..."
              className="w-full resize-y rounded border border-[#1b1a17]/35 bg-white px-3 py-2 text-xs leading-relaxed focus:border-[#1e4e5f] focus:outline-none"
            />
          </div>

          {/* Structure mode: Linear vs Branched */}
          <div className="space-y-2">
            <span className="block text-xs font-bold uppercase text-[#1b1a17]/75">
              Структура проходження
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleSwitchStructure('linear')}
                className={`inline-flex items-center justify-center gap-1.5 rounded border px-2.5 py-1.5 text-[11px] font-bold transition ${
                  structure === 'linear'
                    ? 'border-[#1b1a17] bg-[#1e2629] text-[#e8a317]'
                    : 'border-[#1b1a17]/25 bg-white text-[#1b1a17]/80 hover:bg-[#f2e8d5]'
                }`}
              >
                <ListChecks className="h-3.5 w-3.5" />
                Лінійний (1 шлях)
              </button>
              <button
                type="button"
                onClick={() => handleSwitchStructure('branched')}
                className={`inline-flex items-center justify-center gap-1.5 rounded border px-2.5 py-1.5 text-[11px] font-bold transition ${
                  structure === 'branched'
                    ? 'border-[#1b1a17] bg-[#1e2629] text-[#e8a317]'
                    : 'border-[#1b1a17]/25 bg-white text-[#1b1a17]/80 hover:bg-[#f2e8d5]'
                }`}
              >
                <GitBranch className="h-3.5 w-3.5" />
                Кілька шляхів вирішення
              </button>
            </div>
            <p className="flex items-center gap-1.5 text-[11px] text-[#1b1a17]/65">
              <EyeOff className="h-3.5 w-3.5 shrink-0 text-[#1e4e5f]" />
              <span>
                Чеклісти, шляхи й нагороди приховані від гравців; після виконання гравці бачать
                лише отриману нагороду.
              </span>
            </p>
          </div>

          {structure === 'linear' ? (
            <>
              {/* Subtasks / Objectives */}
              <div className="space-y-2">
                <span className="block text-xs font-bold uppercase text-[#1b1a17]/75">
                  Підзавдання / чекліст (опціонально)
                </span>

                {objectives.length > 0 && (
                  <ul className="space-y-1.5">
                    {objectives.map((obj) => (
                      <li
                        key={obj.id}
                        className="flex items-center justify-between gap-2 rounded border border-[#1b1a17]/20 bg-white px-2.5 py-1.5 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleObjective(obj.id)}
                          className="flex flex-1 items-center gap-2 text-left"
                        >
                          {obj.done ? (
                            <CheckSquare className="h-4 w-4 shrink-0 text-emerald-700" />
                          ) : (
                            <Square className="h-4 w-4 shrink-0 text-[#1b1a17]/40" />
                          )}
                          <span className={obj.done ? 'line-through opacity-55' : ''}>
                            {obj.text}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveObjective(obj.id)}
                          className="rounded p-0.5 text-red-700 hover:bg-red-100"
                          aria-label="Видалити підзавдання"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newObjectiveText}
                    onChange={(e) => setNewObjectiveText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddObjective();
                      }
                    }}
                    placeholder="Додати крок завдання..."
                    className="w-full rounded border border-[#1b1a17]/35 bg-white px-2.5 py-1.5 text-xs focus:border-[#1e4e5f] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddObjective}
                    disabled={!newObjectiveText.trim()}
                    className="inline-flex shrink-0 items-center gap-1 rounded border border-[#1b1a17]/30 bg-[#f2e8d5] px-3 py-1.5 text-xs font-bold text-[#1b1a17] transition hover:bg-[#e8dcc4] disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Крок
                  </button>
                </div>
              </div>

              {/* Rewards */}
              <div className="space-y-2 rounded border border-amber-700/25 bg-amber-50/55 p-3">
                <span className="block text-xs font-bold uppercase text-amber-950">
                  Нагорода (опціонально)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#1b1a17]/75">
                      Досвід (ОД)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={rewardXp}
                      onChange={(e) => setRewardXp(e.target.value)}
                      placeholder="0"
                      className="w-full rounded border border-[#1b1a17]/30 bg-white px-2.5 py-1.5 text-xs focus:border-[#1e4e5f] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#1b1a17]/75">
                      Біти (можна від’ємне)
                    </label>
                    <input
                      type="number"
                      step={1}
                      value={rewardBits}
                      onChange={(e) => setRewardBits(e.target.value)}
                      placeholder="0"
                      className="w-full rounded border border-[#1b1a17]/30 bg-white px-2.5 py-1.5 text-xs focus:border-[#1e4e5f] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#1b1a17]/75">
                    Предмет / інша нагорода
                  </label>
                  <input
                    type="text"
                    value={rewardText}
                    onChange={(e) => setRewardText(e.target.value)}
                    placeholder="Напр.: Ключ-картка нагляду, +репутація Hephaestos"
                    className="w-full rounded border border-[#1b1a17]/30 bg-white px-2.5 py-1.5 text-xs focus:border-[#1e4e5f] focus:outline-none"
                  />
                </div>
              </div>
            </>
          ) : (
            /* Branched quest paths */
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase text-[#1b1a17]/75">
                  Шляхи вирішення ({branches.length})
                </span>
                <button
                  type="button"
                  onClick={handleAddBranch}
                  className="inline-flex items-center gap-1 rounded border border-[#1b1a17]/30 bg-[#f2e8d5] px-2.5 py-1 text-[11px] font-bold text-[#1b1a17] transition hover:bg-[#e8dcc4]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Додати шлях
                </button>
              </div>

              {branches.map((branch, idx) => (
                <div
                  key={branch.id}
                  className="space-y-2.5 rounded border-2 border-[#1b1a17]/25 bg-[#f2e8d5]/45 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase text-[#1e4e5f]">
                      <GitBranch className="h-3.5 w-3.5" />
                      Шлях №{idx + 1}
                    </span>
                    {branches.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveBranch(branch.id)}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold text-red-800 hover:bg-red-100"
                        aria-label={`Видалити шлях №${idx + 1}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Видалити
                      </button>
                    )}
                  </div>

                  {/* Branch title */}
                  <input
                    type="text"
                    value={branch.title}
                    onChange={(e) =>
                      updateBranch(branch.id, (b) => ({ ...b, title: e.target.value }))
                    }
                    placeholder={
                      idx === 0
                        ? 'Напр.: Домовитися мирно з інженером'
                        : 'Напр.: Передати дані корпорації'
                    }
                    className="w-full rounded border border-[#1b1a17]/35 bg-white px-2.5 py-1.5 text-xs font-semibold focus:border-[#1e4e5f] focus:outline-none"
                  />

                  {/* Branch objectives */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-semibold text-[#1b1a17]/75">
                      Чекліст кроків шляху (опціонально)
                    </span>
                    {branch.objectives.length > 0 && (
                      <ul className="space-y-1">
                        {branch.objectives.map((obj) => (
                          <li
                            key={obj.id}
                            className="flex items-center justify-between gap-2 rounded border border-[#1b1a17]/20 bg-white px-2 py-1 text-xs"
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleBranchObjective(branch.id, obj.id)}
                              className="flex flex-1 items-center gap-2 text-left"
                            >
                              {obj.done ? (
                                <CheckSquare className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                              ) : (
                                <Square className="h-3.5 w-3.5 shrink-0 text-[#1b1a17]/40" />
                              )}
                              <span className={obj.done ? 'line-through opacity-55' : ''}>
                                {obj.text}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveBranchObjective(branch.id, obj.id)}
                              className="rounded p-0.5 text-red-700 hover:bg-red-100"
                              aria-label="Видалити підзавдання"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={branch.newObjectiveText}
                        onChange={(e) =>
                          updateBranch(branch.id, (b) => ({
                            ...b,
                            newObjectiveText: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddBranchObjective(branch.id);
                          }
                        }}
                        placeholder="Додати крок для цього шляху..."
                        className="w-full rounded border border-[#1b1a17]/30 bg-white px-2.5 py-1 text-xs focus:border-[#1e4e5f] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddBranchObjective(branch.id)}
                        disabled={!branch.newObjectiveText.trim()}
                        className="inline-flex shrink-0 items-center gap-1 rounded border border-[#1b1a17]/30 bg-white px-2.5 py-1 text-[11px] font-bold text-[#1b1a17] transition hover:bg-[#f2e8d5] disabled:opacity-40"
                      >
                        <Plus className="h-3 w-3" />
                        Крок
                      </button>
                    </div>
                  </div>

                  {/* Branch reward */}
                  <div className="space-y-1.5 rounded border border-amber-700/25 bg-amber-50/70 p-2.5">
                    <span className="block text-[11px] font-bold uppercase text-amber-950">
                      Нагорода за цей шлях
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-0.5 block text-[10px] font-semibold text-[#1b1a17]/75">
                          Досвід (ОД)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={branch.rewardXp}
                          onChange={(e) =>
                            updateBranch(branch.id, (b) => ({ ...b, rewardXp: e.target.value }))
                          }
                          placeholder="0"
                          className="w-full rounded border border-[#1b1a17]/30 bg-white px-2 py-1 text-xs focus:border-[#1e4e5f] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[10px] font-semibold text-[#1b1a17]/75">
                          Біти (можна від’ємне)
                        </label>
                        <input
                          type="number"
                          step={1}
                          value={branch.rewardBits}
                          onChange={(e) =>
                            updateBranch(branch.id, (b) => ({ ...b, rewardBits: e.target.value }))
                          }
                          placeholder="0"
                          className="w-full rounded border border-[#1b1a17]/30 bg-white px-2 py-1 text-xs focus:border-[#1e4e5f] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold text-[#1b1a17]/75">
                        Предмет / інша нагорода
                      </label>
                      <input
                        type="text"
                        value={branch.rewardText}
                        onChange={(e) =>
                          updateBranch(branch.id, (b) => ({ ...b, rewardText: e.target.value }))
                        }
                        placeholder="Напр.: Ключ-картка нагляду, +репутація"
                        className="w-full rounded border border-[#1b1a17]/30 bg-white px-2 py-1 text-xs focus:border-[#1e4e5f] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* GM-only notes */}
          <div>
            <label
              htmlFor="quest-gm-notes"
              className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase text-[#1e4e5f]"
            >
              <EyeOff className="h-3.5 w-3.5" />
              Прихована нотатка лише для GM (опціонально)
            </label>
            <textarea
              id="quest-gm-notes"
              rows={2}
              value={gmNotes}
              onChange={(e) => setGmNotes(e.target.value)}
              placeholder="Секретні умови, підказки, можливі наслідки — гравці цього не бачать..."
              className="w-full resize-y rounded border border-[#1e4e5f]/35 bg-white px-3 py-2 text-xs leading-relaxed focus:border-[#1e4e5f] focus:outline-none"
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 border-t border-[#1b1a17]/15 pt-3">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded border border-[#1b1a17]/30 px-3.5 py-1.5 text-xs font-semibold hover:bg-black/5 disabled:opacity-50"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded bg-[#1e2629] px-4 py-1.5 text-xs font-bold text-[#e8a317] transition hover:bg-[#2a363b] disabled:opacity-50"
            >
              {saving
                ? 'Збереження...'
                : mode === 'edit'
                  ? 'Зберегти зміни'
                  : 'Створити квест'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
