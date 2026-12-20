import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  LayoutList,
  MessageSquareWarning,
  Pencil,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Table2,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import {
  addReferenceBlock,
  addReferenceTab,
  cloneReferenceGuide,
  deleteReferenceBlock,
  deleteReferenceTab,
  moveReferenceBlock,
  moveReferenceTab,
  renameReferenceTab,
  resolveReferenceGuide,
  sanitizeReferenceGuide,
  updateReferenceBlock,
} from '../../domain/referenceGuide';
import {
  guidesEqual,
  loadReferenceHistoryForGuide,
  MAX_REFERENCE_HISTORY,
  writePersistedReferenceHistory,
  type DraftHistoryState,
} from '../../domain/referenceHistory';
import type { ReferenceBlock, ReferenceGuideDoc } from '../../domain/types';
import { ReferenceBlockEditor } from './ReferenceBlockEditor';
import { ReferenceBlockView } from './ReferenceBlockView';

interface RulesReferenceDrawerProps {
  isOpen: boolean;
  isGm: boolean;
  customGuide?: ReferenceGuideDoc | null;
  onSaveGuide?: (guide: ReferenceGuideDoc | null) => Promise<void>;
  onClose: () => void;
}

const COALESCE_WINDOW_MS = 800;

export function RulesReferenceDrawer({
  isOpen,
  isGm,
  customGuide,
  onSaveGuide,
  onClose,
}: RulesReferenceDrawerProps) {
  const effectiveGuide = useMemo(() => resolveReferenceGuide(customGuide), [customGuide]);
  const isCustomized = Boolean(customGuide && customGuide.tabs.length > 0);

  const [isEditing, setIsEditing] = useState(false);
  const [history, setHistory] = useState<DraftHistoryState>(() => ({
    past: [],
    present: cloneReferenceGuide(effectiveGuide),
    future: [],
  }));
  const lastEditMetaRef = useRef<{ key: string | null; at: number }>({ key: null, at: 0 });
  const [activeTabId, setActiveTabId] = useState<string>(effectiveGuide.tabs[0]?.id ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const draftGuide = history.present;
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;
  const displayedGuide = isEditing ? draftGuide : effectiveGuide;

  const commitDraft = useCallback(
    (updater: (prev: ReferenceGuideDoc) => ReferenceGuideDoc, coalesceKey?: string) => {
      const now = Date.now();
      const shouldCoalesce =
        Boolean(coalesceKey) &&
        lastEditMetaRef.current.key === coalesceKey &&
        now - lastEditMetaRef.current.at < COALESCE_WINDOW_MS;

      lastEditMetaRef.current = { key: coalesceKey ?? null, at: now };

      setHistory((prev) => {
        const nextPresent = updater(prev.present);
        if (nextPresent === prev.present) return prev;
        if (shouldCoalesce && prev.past.length > 0) {
          return {
            past: prev.past,
            present: nextPresent,
            future: [],
          };
        }
        const nextPast =
          prev.past.length >= MAX_REFERENCE_HISTORY
            ? [...prev.past.slice(prev.past.length - MAX_REFERENCE_HISTORY + 1), prev.present]
            : [...prev.past, prev.present];
        return {
          past: nextPast,
          present: nextPresent,
          future: [],
        };
      });
    },
    [],
  );

  const handleUndo = useCallback(() => {
    lastEditMetaRef.current = { key: null, at: 0 };
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1];
      return {
        past: prev.past.slice(0, -1),
        present: previous,
        future: [prev.present, ...prev.future],
      };
    });
  }, []);

  const handleRedo = useCallback(() => {
    lastEditMetaRef.current = { key: null, at: 0 };
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const [next, ...rest] = prev.future;
      return {
        past: [...prev.past, prev.present],
        present: next,
        future: rest,
      };
    });
  }, []);

  // Reset edit mode when drawer closes or user leaves GM mode
  useEffect(() => {
    if (!isOpen || !isGm) {
      setIsEditing(false);
      setError(null);
    }
  }, [isOpen, isGm]);

  // Keyboard Undo/Redo while editing (when focus is outside text inputs)
  useEffect(() => {
    if (!isOpen || !isEditing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isEditing, handleUndo, handleRedo]);

  // Keep active tab valid whenever tabs change
  useEffect(() => {
    if (!displayedGuide.tabs.some((t) => t.id === activeTabId)) {
      setActiveTabId(displayedGuide.tabs[0]?.id ?? '');
    }
  }, [displayedGuide.tabs, activeTabId]);

  if (!isOpen) return null;

  const activeTab =
    displayedGuide.tabs.find((t) => t.id === activeTabId) ?? displayedGuide.tabs[0];
  const activeTabIndex = displayedGuide.tabs.findIndex((t) => t.id === activeTab?.id);

  const startEditing = () => {
    lastEditMetaRef.current = { key: null, at: 0 };
    setHistory(loadReferenceHistoryForGuide(effectiveGuide));
    setError(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setError(null);
  };

  const handleSave = async () => {
    if (!onSaveGuide) return;
    setSaving(true);
    setError(null);
    try {
      const sanitized = sanitizeReferenceGuide(draftGuide);
      await onSaveGuide(sanitized);
      const savedHistory: DraftHistoryState = {
        past: history.past,
        present: cloneReferenceGuide(sanitized),
        future: history.future,
      };
      setHistory(savedHistory);
      writePersistedReferenceHistory(savedHistory);
      setIsEditing(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Не вдалося зберегти довідник.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    if (!onSaveGuide) return;
    const confirmed = window.confirm(
      'Скинути весь Довідник Halcyon до стандартних правил? Усі кастомні вкладки й правки буде видалено.',
    );
    if (!confirmed) return;

    setSaving(true);
    setError(null);
    try {
      const defaults = resolveReferenceGuide(null);
      await onSaveGuide(null);
      const nextPast = guidesEqual(draftGuide, defaults)
        ? history.past
        : [...history.past.slice(-(MAX_REFERENCE_HISTORY - 1)), cloneReferenceGuide(draftGuide)];
      const resetHistory: DraftHistoryState = {
        past: nextPast,
        present: cloneReferenceGuide(defaults),
        future: [],
      };
      setHistory(resetHistory);
      writePersistedReferenceHistory(resetHistory);
      setIsEditing(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Не вдалося скинути довідник.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddTab = () => {
    const { guide, tabId } = addReferenceTab(draftGuide);
    commitDraft(() => guide);
    setActiveTabId(tabId);
  };

  const handleDeleteActiveTab = () => {
    if (!activeTab || draftGuide.tabs.length <= 1) return;
    const confirmed = window.confirm(`Видалити вкладку «${activeTab.title}» разом з усіма блоками?`);
    if (!confirmed) return;
    commitDraft((prev) => deleteReferenceTab(prev, activeTab.id));
  };

  const handleAddBlock = (type: ReferenceBlock['type']) => {
    if (!activeTab) return;
    commitDraft((prev) => addReferenceBlock(prev, activeTab.id, type));
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside
        className={`relative z-10 flex h-full w-full flex-col border-l-2 border-[#1b1a17] bg-[#faf7f0] shadow-2xl transition-[max-width] duration-200 ${
          isEditing ? 'max-w-3xl' : 'max-w-lg'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#1b1a17] bg-[#1e2629] px-4 py-3 text-[#faf7f0]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[#e8a317]">
                Довідник Halcyon
              </h2>
              {isCustomized && (
                <span className="rounded bg-[#e8a317]/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#e8a317]">
                  Змінено GM
                </span>
              )}
              {isEditing && (
                <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-200">
                  Редактор
                </span>
              )}
            </div>
            <p className="font-mono text-[11px] text-[#faf7f0]/70">
              {isEditing
                ? 'Редагуйте вкладки, таблиці, списки та текстові блоки'
                : 'Таблиці травм, ПС перевірок, зброї, видів шкоди та рис'}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {isEditing && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={!canUndo}
                  onClick={handleUndo}
                  title="Скасувати дію (Undo / Ctrl+Z)"
                  aria-label="Скасувати дію"
                  className="inline-flex items-center gap-1 rounded border border-[#faf7f0]/30 px-2 py-1 font-mono text-xs font-bold text-[#faf7f0] hover:bg-[#faf7f0]/15 disabled:opacity-30"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!canRedo}
                  onClick={handleRedo}
                  title="Повернути дію (Redo / Ctrl+Y)"
                  aria-label="Повернути дію"
                  className="inline-flex items-center gap-1 rounded border border-[#faf7f0]/30 px-2 py-1 font-mono text-xs font-bold text-[#faf7f0] hover:bg-[#faf7f0]/15 disabled:opacity-30"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            {isGm && onSaveGuide && !isEditing && (
              <button
                type="button"
                onClick={startEditing}
                className="inline-flex items-center gap-1 rounded border border-[#e8a317]/60 bg-[#e8a317] px-2.5 py-1 font-mono text-xs font-bold text-[#1b1a17] hover:bg-[#f5b935]"
              >
                <Pencil className="h-3.5 w-3.5" />
                Редагувати
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-[#faf7f0]/30 p-1.5 text-[#faf7f0] hover:bg-[#faf7f0]/15"
              aria-label="Закрити довідник"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tab strip */}
        <div className="flex flex-wrap items-center gap-1 border-b border-[#1b1a17]/20 bg-[#f2e8d5] p-1.5 font-mono text-xs">
          {displayedGuide.tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTabId(tab.id)}
              className={`rounded px-2.5 py-1.5 font-semibold transition ${
                activeTab?.id === tab.id
                  ? 'bg-[#1e2629] text-[#e8a317]'
                  : 'text-[#1b1a17]/80 hover:bg-[#1b1a17]/10'
              }`}
            >
              {tab.title || 'Без назви'}
            </button>
          ))}

          {isEditing && (
            <button
              type="button"
              onClick={handleAddTab}
              className="inline-flex items-center gap-1 rounded border border-dashed border-[#1e4e5f] bg-white/80 px-2 py-1 text-[11px] font-bold text-[#1e4e5f] hover:bg-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Вкладка
            </button>
          )}
        </div>

        {/* Active tab controls in edit mode */}
        {isEditing && activeTab && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1b1a17]/15 bg-white/75 px-4 py-2 font-mono text-xs">
            <div className="flex flex-1 items-center gap-2 min-w-[200px]">
              <span className="shrink-0 text-[10px] font-bold uppercase text-[#1b1a17]/65">
                Назва вкладки:
              </span>
              <input
                type="text"
                value={activeTab.title}
                onChange={(e) =>
                  commitDraft(
                    (prev) => renameReferenceTab(prev, activeTab.id, e.target.value),
                    `rename-tab:${activeTab.id}`,
                  )
                }
                placeholder="Назва вкладки..."
                className="w-full max-w-xs rounded border border-[#1b1a17]/35 bg-white px-2 py-1 text-xs font-bold focus:border-[#1e4e5f] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={activeTabIndex <= 0}
                onClick={() =>
                  commitDraft((prev) => moveReferenceTab(prev, activeTab.id, 'left'))
                }
                title="Пересунути вкладку ліворуч"
                className="rounded border border-[#1b1a17]/25 bg-[#faf7f0] p-1 hover:bg-[#e8a317]/25 disabled:opacity-30"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={activeTabIndex >= draftGuide.tabs.length - 1}
                onClick={() =>
                  commitDraft((prev) => moveReferenceTab(prev, activeTab.id, 'right'))
                }
                title="Пересунути вкладку праворуч"
                className="rounded border border-[#1b1a17]/25 bg-[#faf7f0] p-1 hover:bg-[#e8a317]/25 disabled:opacity-30"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={draftGuide.tabs.length <= 1}
                onClick={handleDeleteActiveTab}
                title="Видалити вкладку"
                className="inline-flex items-center gap-1 rounded border border-red-400/60 bg-red-50 px-2 py-1 text-[11px] font-bold text-red-800 hover:bg-red-100 disabled:opacity-30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Видалити вкладку
              </button>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 font-mono text-xs">
          {error && (
            <div className="mb-3 rounded border border-red-400 bg-red-50 px-3 py-2 font-semibold text-red-900">
              {error}
            </div>
          )}

          {!activeTab ? (
            <p className="text-[#1b1a17]/60">Немає вкладок для відображення.</p>
          ) : isEditing ? (
            <div className="space-y-3">
              {activeTab.blocks.length === 0 && (
                <p className="rounded border border-dashed border-[#1b1a17]/30 bg-white/50 p-4 text-center text-[#1b1a17]/60">
                  У цій вкладці ще немає блоків. Додайте текст, примітку, список або таблицю нижче.
                </p>
              )}

              {activeTab.blocks.map((block, idx) => (
                <ReferenceBlockEditor
                  key={block.id}
                  block={block}
                  index={idx}
                  totalBlocks={activeTab.blocks.length}
                  onChange={(nextBlock) => {
                    const isStructuralChange =
                      (block.type === 'table' &&
                        nextBlock.type === 'table' &&
                        (block.rows.length !== nextBlock.rows.length ||
                          block.headers.length !== nextBlock.headers.length)) ||
                      (block.type === 'cards' &&
                        nextBlock.type === 'cards' &&
                        (block.items.length !== nextBlock.items.length ||
                          block.layout !== nextBlock.layout));
                    commitDraft(
                      (prev) =>
                        updateReferenceBlock(prev, activeTab.id, block.id, () => nextBlock),
                      isStructuralChange ? undefined : `edit-block:${block.id}`,
                    );
                  }}
                  onMove={(direction) =>
                    commitDraft((prev) =>
                      moveReferenceBlock(prev, activeTab.id, block.id, direction),
                    )
                  }
                  onDelete={() =>
                    commitDraft((prev) => deleteReferenceBlock(prev, activeTab.id, block.id))
                  }
                />
              ))}

              {/* Add block toolbar */}
              <div className="rounded border-2 border-dashed border-[#1e4e5f]/40 bg-[#1e4e5f]/5 p-3">
                <p className="mb-2 text-[11px] font-bold uppercase text-[#1e4e5f]">
                  + Додати блок у цю вкладку:
                </p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['text', 'Текст', Type],
                      ['callout', 'Примітка', MessageSquareWarning],
                      ['cards', 'Картки', LayoutList],
                      ['table', 'Таблиця', Table2],
                    ] as const
                  ).map(([type, label, Icon]) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleAddBlock(type)}
                      className="inline-flex items-center gap-1.5 rounded border border-[#1b1a17]/30 bg-white px-3 py-1.5 text-xs font-bold text-[#1b1a17] shadow-sm hover:border-[#1e4e5f] hover:bg-[#f2e8d5]"
                    >
                      <Icon className="h-3.5 w-3.5 text-[#1e4e5f]" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {activeTab.blocks.length === 0 ? (
                <p className="italic text-[#1b1a17]/60">Ця вкладка поки порожня.</p>
              ) : (
                activeTab.blocks.map((block) => (
                  <ReferenceBlockView key={block.id} block={block} />
                ))
              )}
            </div>
          )}
        </div>

        {/* Sticky edit footer */}
        {isEditing && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#1b1a17] bg-[#f2e8d5] px-4 py-3 font-mono text-xs">
            <button
              type="button"
              disabled={saving}
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 rounded border border-red-800/40 bg-red-50 px-3 py-1.5 font-bold text-red-900 hover:bg-red-100 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Скинути до стандартних
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={cancelEditing}
                className="rounded border border-[#1b1a17]/35 bg-white px-3 py-1.5 font-bold hover:bg-[#faf7f0] disabled:opacity-40"
              >
                Скасувати
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded border-2 border-[#1b1a17] bg-[#1e4e5f] px-4 py-1.5 font-bold text-white shadow hover:bg-[#163a47] disabled:opacity-40"
              >
                <Save className="h-3.5 w-3.5 text-[#e8a317]" />
                {saving ? 'Збереження...' : 'Зберегти зміни'}
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
