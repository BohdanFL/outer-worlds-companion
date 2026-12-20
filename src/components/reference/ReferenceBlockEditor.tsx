import { useRef } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bold,
  Columns3,
  Italic,
  LayoutList,
  List,
  MessageSquareWarning,
  Plus,
  Table2,
  Trash2,
  Type,
  Underline,
  X,
} from 'lucide-react';
import {
  addCardItem,
  addTableColumn,
  addTableRow,
  cycleCardTone,
  cycleTableCellTone,
  cycleWholeRowCellTones,
  deleteCardItem,
  deleteTableColumn,
  deleteTableRow,
  getUniformRowTone,
} from '../../domain/referenceGuide';
import type {
  ReferenceBlock,
  ReferenceCalloutTone,
  ReferenceCardsLayout,
  ReferenceCardTone,
  ReferenceCellTone,
} from '../../domain/types';

interface ReferenceBlockEditorProps {
  block: ReferenceBlock;
  index: number;
  totalBlocks: number;
  onChange: (next: ReferenceBlock) => void;
  onMove: (direction: 'up' | 'down') => void;
  onDelete: () => void;
}

const BLOCK_META: Record<ReferenceBlock['type'], { label: string; Icon: typeof Type }> = {
  text: { label: 'Текст', Icon: Type },
  callout: { label: 'Примітка', Icon: MessageSquareWarning },
  cards: { label: 'Картки', Icon: LayoutList },
  table: { label: 'Таблиця', Icon: Table2 },
};

const CARD_TONE_META: Record<ReferenceCardTone, { label: string; cls: string }> = {
  default: { label: 'Звич.', cls: 'border-[#1b1a17]/25 bg-white text-[#1b1a17]/75' },
  negative: { label: 'Негат.', cls: 'border-red-400 bg-red-100 text-red-900 font-bold' },
  accent: { label: 'Акц.', cls: 'border-amber-600 bg-amber-100 text-amber-950 font-bold' },
};

const CELL_TONE_META: Record<
  ReferenceCellTone,
  { label: string; dotCls: string; tdCls: string }
> = {
  default: {
    label: 'Звичайна',
    dotCls: 'border-[#1b1a17]/35 bg-white hover:border-[#1b1a17]',
    tdCls: '',
  },
  amber: {
    label: 'Жовта',
    dotCls: 'border-amber-700 bg-amber-400',
    tdCls: 'bg-amber-200/75',
  },
  red: {
    label: 'Червона',
    dotCls: 'border-red-700 bg-red-500',
    tdCls: 'bg-red-100/85',
  },
  green: {
    label: 'Зелена',
    dotCls: 'border-emerald-700 bg-emerald-500',
    tdCls: 'bg-emerald-100/85',
  },
};

function wrapSelection(
  el: HTMLTextAreaElement | HTMLInputElement | null,
  currentValue: string,
  marker: '**' | '*' | '__',
  onUpdate: (nextValue: string) => void,
) {
  if (!el) {
    onUpdate(`${currentValue}${marker}текст${marker}`);
    return;
  }
  const start = el.selectionStart ?? currentValue.length;
  const end = el.selectionEnd ?? currentValue.length;
  const selected = currentValue.slice(start, end) || 'текст';
  const nextValue =
    currentValue.slice(0, start) + marker + selected + marker + currentValue.slice(end);
  onUpdate(nextValue);

  window.requestAnimationFrame(() => {
    el.focus();
    const cursorStart = start + marker.length;
    const cursorEnd = cursorStart + selected.length;
    el.setSelectionRange(cursorStart, cursorEnd);
  });
}

function insertBulletLine(
  el: HTMLTextAreaElement | null,
  currentValue: string,
  onUpdate: (nextValue: string) => void,
) {
  if (!el) {
    const prefix = currentValue && !currentValue.endsWith('\n') ? '\n- ' : '- ';
    onUpdate(`${currentValue}${prefix}`);
    return;
  }
  const start = el.selectionStart ?? currentValue.length;
  const end = el.selectionEnd ?? currentValue.length;
  const lineStart = currentValue.lastIndexOf('\n', start - 1) + 1;
  const lineEndIdx = currentValue.indexOf('\n', end);
  const blockEnd = lineEndIdx === -1 ? currentValue.length : lineEndIdx;
  const targetSlice = currentValue.slice(lineStart, blockEnd);
  const nextSlice = targetSlice
    .split('\n')
    .map((line) => (/^\s*-\s+/.test(line) ? line : `- ${line}`))
    .join('\n');
  const nextValue =
    currentValue.slice(0, lineStart) + nextSlice + currentValue.slice(blockEnd);
  onUpdate(nextValue);

  window.requestAnimationFrame(() => {
    el.focus();
    const pos = lineStart + nextSlice.length;
    el.setSelectionRange(pos, pos);
  });
}

function FormatToolbar({
  onWrap,
  onInsertBullet,
}: {
  onWrap: (marker: '**' | '*' | '__') => void;
  onInsertBullet: () => void;
}) {
  return (
    <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onWrap('**')}
          title="Жирний (**текст**)"
          className="inline-flex items-center gap-1 rounded border border-[#1b1a17]/25 bg-[#faf7f0] px-1.5 py-0.5 text-[10px] font-bold hover:bg-[#e8a317]/25"
        >
          <Bold className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => onWrap('*')}
          title="Курсив (*текст*)"
          className="inline-flex items-center gap-1 rounded border border-[#1b1a17]/25 bg-[#faf7f0] px-1.5 py-0.5 text-[10px] font-bold hover:bg-[#e8a317]/25"
        >
          <Italic className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => onWrap('__')}
          title="Підкреслений (__текст__)"
          className="inline-flex items-center gap-1 rounded border border-[#1b1a17]/25 bg-[#faf7f0] px-1.5 py-0.5 text-[10px] font-bold hover:bg-[#e8a317]/25"
        >
          <Underline className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={onInsertBullet}
          title="Список (- пункт)"
          className="inline-flex items-center gap-1 rounded border border-[#1b1a17]/25 bg-[#faf7f0] px-1.5 py-0.5 text-[10px] font-bold hover:bg-[#e8a317]/25"
        >
          <List className="h-3 w-3" />
        </button>
      </div>
      <span className="text-[10px] text-[#1b1a17]/50">
        **жирний** • *курсив* • __підкресл.__ • - список
      </span>
    </div>
  );
}

export function ReferenceBlockEditor({
  block,
  index,
  totalBlocks,
  onChange,
  onMove,
  onDelete,
}: ReferenceBlockEditorProps) {
  const { label, Icon } = BLOCK_META[block.type];
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  return (
    <div className="rounded border-2 border-[#1b1a17]/25 bg-white/90 p-3 shadow-sm">
      {/* Block toolbar */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#1b1a17]/15 pb-2">
        <span className="inline-flex items-center gap-1.5 rounded bg-[#1e2629] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#e8a317]">
          <Icon className="h-3 w-3" />
          {label}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove('up')}
            title="Перемістити вгору"
            className="rounded border border-[#1b1a17]/25 bg-[#faf7f0] p-1 text-[#1b1a17] hover:bg-[#e8a317]/25 disabled:opacity-30"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={index === totalBlocks - 1}
            onClick={() => onMove('down')}
            title="Перемістити вниз"
            className="rounded border border-[#1b1a17]/25 bg-[#faf7f0] p-1 text-[#1b1a17] hover:bg-[#e8a317]/25 disabled:opacity-30"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            title="Видалити блок"
            className="rounded border border-red-400/60 bg-red-50 p-1 text-red-800 hover:bg-red-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Optional title input (shared by all block types) */}
      <div className="mb-2">
        <input
          type="text"
          value={block.title ?? ''}
          onChange={(e) => onChange({ ...block, title: e.target.value })}
          placeholder="Заголовок блоку (необов’язково)..."
          className="w-full rounded border border-[#1b1a17]/30 bg-[#faf7f0] px-2.5 py-1.5 text-xs font-bold text-[#1e4e5f] focus:border-[#1e4e5f] focus:bg-white focus:outline-none"
        />
      </div>

      {/* TEXT BLOCK */}
      {block.type === 'text' && (
        <div>
          <FormatToolbar
            onWrap={(marker) =>
              wrapSelection(textareaRef.current, block.body, marker, (nextBody) =>
                onChange({ ...block, body: nextBody }),
              )
            }
            onInsertBullet={() =>
              insertBulletLine(textareaRef.current, block.body, (nextBody) =>
                onChange({ ...block, body: nextBody }),
              )
            }
          />
          <textarea
            ref={textareaRef}
            rows={4}
            value={block.body}
            onChange={(e) => onChange({ ...block, body: e.target.value })}
            placeholder="Введіть текст правила... Для списку починайте рядок із «- »"
            className="w-full rounded border border-[#1b1a17]/30 bg-white px-2.5 py-1.5 text-xs leading-relaxed focus:border-[#1e4e5f] focus:outline-none"
          />
        </div>
      )}

      {/* CALLOUT BLOCK */}
      {block.type === 'callout' && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase text-[#1b1a17]/65">Колір:</span>
            {(
              [
                ['amber', 'Бурштин', 'border-amber-600 bg-amber-100 text-amber-950'],
                ['teal', 'Бірюза', 'border-[#1e4e5f] bg-[#1e4e5f]/15 text-[#1e4e5f]'],
                ['red', 'Червоний', 'border-red-600 bg-red-100 text-red-900'],
              ] as const
            ).map(([tone, toneLabel, cls]) => (
              <button
                key={tone}
                type="button"
                onClick={() => onChange({ ...block, tone: tone as ReferenceCalloutTone })}
                className={`rounded border px-2 py-0.5 text-[10px] font-bold transition ${cls} ${
                  block.tone === tone ? 'ring-2 ring-[#1b1a17]' : 'opacity-65 hover:opacity-100'
                }`}
              >
                {toneLabel}
              </button>
            ))}
          </div>

          <div>
            <FormatToolbar
              onWrap={(marker) =>
                wrapSelection(textareaRef.current, block.body, marker, (nextBody) =>
                  onChange({ ...block, body: nextBody }),
                )
              }
              onInsertBullet={() =>
                insertBulletLine(textareaRef.current, block.body, (nextBody) =>
                  onChange({ ...block, body: nextBody }),
                )
              }
            />
            <textarea
              ref={textareaRef}
              rows={4}
              value={block.body}
              onChange={(e) => onChange({ ...block, body: e.target.value })}
              placeholder="Текст примітки... Для списку починайте рядок із «- »"
              className="w-full rounded border border-[#1b1a17]/30 bg-white px-2.5 py-1.5 text-xs leading-relaxed focus:border-[#1e4e5f] focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* CARDS BLOCK */}
      {block.type === 'cards' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase text-[#1b1a17]/65">Вигляд:</span>
              {(
                [
                  ['detailed', 'Детальні (як Риси)'],
                  ['compact', 'Компактні (як Професії)'],
                ] as const
              ).map(([layout, layoutLabel]) => (
                <button
                  key={layout}
                  type="button"
                  onClick={() =>
                    onChange({ ...block, layout: layout as ReferenceCardsLayout })
                  }
                  className={`rounded border px-2 py-0.5 text-[10px] font-bold transition ${
                    block.layout === layout
                      ? 'border-[#1b1a17] bg-[#1e2629] text-[#e8a317]'
                      : 'border-[#1b1a17]/25 bg-[#faf7f0] text-[#1b1a17]/75 hover:bg-[#f2e8d5]'
                  }`}
                >
                  {layoutLabel}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onChange(addCardItem(block))}
              className="inline-flex items-center gap-1 rounded border border-[#1e4e5f]/40 bg-[#1e4e5f]/10 px-2 py-1 text-[10px] font-bold text-[#1e4e5f] hover:bg-[#1e4e5f]/20"
            >
              <Plus className="h-3 w-3" />+ Картка
            </button>
          </div>

          <div className="space-y-2">
            {block.items.map((item) => {
              const tone = item.tone ?? 'default';
              const toneMeta = CARD_TONE_META[tone];
              return (
                <div
                  key={item.id}
                  className={`space-y-1.5 rounded border p-2 ${
                    tone === 'negative'
                      ? 'border-red-300 bg-red-50/70'
                      : tone === 'accent'
                        ? 'border-amber-500/50 bg-amber-50/70'
                        : 'border-[#1b1a17]/20 bg-[#faf7f0]/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => {
                        const nextItems = block.items.map((it) =>
                          it.id === item.id ? { ...it, title: e.target.value } : it,
                        );
                        onChange({ ...block, items: nextItems });
                      }}
                      placeholder="Назва..."
                      className="min-w-[140px] flex-1 rounded border border-[#1b1a17]/30 bg-white px-2 py-1 text-xs font-bold focus:border-[#1e4e5f] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={item.badge ?? ''}
                      onChange={(e) => {
                        const nextItems = block.items.map((it) =>
                          it.id === item.id ? { ...it, badge: e.target.value } : it,
                        );
                        onChange({ ...block, items: nextItems });
                      }}
                      placeholder={
                        block.layout === 'compact'
                          ? 'Бонус / підпис праворуч...'
                          : 'Мітка (напр. позитивна)...'
                      }
                      className="min-w-[140px] flex-1 rounded border border-[#1b1a17]/30 bg-white px-2 py-1 text-xs focus:border-[#1e4e5f] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const nextTone = cycleCardTone(item.tone);
                        const nextItems = block.items.map((it) =>
                          it.id === item.id ? { ...it, tone: nextTone } : it,
                        );
                        onChange({ ...block, items: nextItems });
                      }}
                      title="Колір картки (Звичайний → Негативний → Акцент)"
                      className={`rounded border px-1.5 py-1 text-[10px] ${toneMeta.cls}`}
                    >
                      {toneMeta.label}
                    </button>
                    <button
                      type="button"
                      onClick={() => onChange(deleteCardItem(block, item.id))}
                      title="Видалити картку"
                      className="rounded p-1 text-red-700 hover:bg-red-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {block.layout === 'detailed' && (
                    <textarea
                      rows={2}
                      value={item.description ?? ''}
                      onChange={(e) => {
                        const nextItems = block.items.map((it) =>
                          it.id === item.id ? { ...it, description: e.target.value } : it,
                        );
                        onChange({ ...block, items: nextItems });
                      }}
                      placeholder="Опис ефекту..."
                      className="w-full rounded border border-[#1b1a17]/25 bg-white px-2 py-1 text-[11px] leading-snug focus:border-[#1e4e5f] focus:outline-none"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TABLE BLOCK */}
      {block.type === 'table' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] text-[#1b1a17]/60">
              Крапка в комірці — колір комірки • Крапка праворуч — залити весь рядок
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChange(addTableColumn(block))}
                className="inline-flex items-center gap-1 rounded border border-[#1b1a17]/30 bg-[#faf7f0] px-2 py-1 text-[10px] font-bold hover:bg-[#f2e8d5]"
              >
                <Columns3 className="h-3 w-3 text-[#1e4e5f]" />+ Колонка
              </button>
              <button
                type="button"
                onClick={() => onChange(addTableRow(block))}
                className="inline-flex items-center gap-1 rounded border border-[#1e4e5f]/40 bg-[#1e4e5f]/10 px-2 py-1 text-[10px] font-bold text-[#1e4e5f] hover:bg-[#1e4e5f]/20"
              >
                <Plus className="h-3 w-3" />+ Рядок
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-[#1b1a17]/30 text-[11px]">
              <thead>
                <tr className="bg-[#1e2629] text-[#faf7f0]">
                  {block.headers.map((header, colIdx) => (
                    <th
                      key={`${block.id}-eh-${colIdx}`}
                      className="min-w-[84px] border border-[#1b1a17]/40 p-1"
                    >
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={header}
                          onChange={(e) => {
                            const nextHeaders = [...block.headers];
                            nextHeaders[colIdx] = e.target.value;
                            onChange({ ...block, headers: nextHeaders });
                          }}
                          className="w-full rounded bg-white/10 px-1.5 py-0.5 text-[11px] font-bold text-[#faf7f0] placeholder:text-white/40 focus:bg-white/20 focus:outline-none"
                          placeholder={`Кол. ${colIdx + 1}`}
                        />
                        {block.headers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onChange(deleteTableColumn(block, colIdx))}
                            title="Видалити колонку"
                            className="shrink-0 rounded p-0.5 text-red-300 hover:bg-red-500/30"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </th>
                  ))}
                  <th className="w-20 border border-[#1b1a17]/40 px-1 py-1 text-center text-[10px]">
                    Рядок
                  </th>
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row) => {
                  const uniformTone = getUniformRowTone(row, block.headers.length);
                  const rowDotCls =
                    uniformTone === 'mixed'
                      ? 'border-[#1b1a17]/50 bg-gradient-to-tr from-amber-400 via-red-400 to-emerald-400'
                      : CELL_TONE_META[uniformTone].dotCls;
                  const rowDotTitle =
                    uniformTone === 'mixed'
                      ? 'Змішані кольори (клік — скинути заливку всього рядка)'
                      : `Залити весь рядок (зараз: ${CELL_TONE_META[uniformTone].label})`;
                  return (
                    <tr key={row.id} className="odd:bg-[#faf7f0]/50">
                      {block.headers.map((_, colIdx) => {
                        const cellTone = row.cellTones?.[colIdx] ?? 'default';
                        const cellMeta = CELL_TONE_META[cellTone];
                        return (
                          <td
                            key={`${row.id}-ec-${colIdx}`}
                            className={`border border-[#1b1a17]/20 p-1 ${cellMeta.tdCls}`}
                          >
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={row.cells[colIdx] ?? ''}
                                onChange={(e) => {
                                  const nextRows = block.rows.map((r) => {
                                    if (r.id !== row.id) return r;
                                    const nextCells = Array.from(
                                      { length: block.headers.length },
                                      (_, i) =>
                                        i === colIdx ? e.target.value : (r.cells[i] ?? ''),
                                    );
                                    return { ...r, cells: nextCells };
                                  });
                                  onChange({ ...block, rows: nextRows });
                                }}
                                className="min-w-0 flex-1 rounded border border-transparent bg-white/80 px-1.5 py-0.5 text-[11px] focus:border-[#1e4e5f] focus:bg-white focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const nextRows = block.rows.map((r) => {
                                    if (r.id !== row.id) return r;
                                    const nextTones = Array.from(
                                      { length: block.headers.length },
                                      (_, i) =>
                                        i === colIdx
                                          ? cycleTableCellTone(r.cellTones?.[i])
                                          : (r.cellTones?.[i] ?? 'default'),
                                    );
                                    return { ...r, cellTones: nextTones };
                                  });
                                  onChange({ ...block, rows: nextRows });
                                }}
                                title={`Колір комірки: ${cellMeta.label} (клік — змінити)`}
                                className={`h-3.5 w-3.5 shrink-0 rounded-full border ${cellMeta.dotCls}`}
                              />
                            </div>
                          </td>
                        );
                      })}
                      <td className="border border-[#1b1a17]/20 p-1 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const nextRows = block.rows.map((r) =>
                                r.id === row.id
                                  ? cycleWholeRowCellTones(r, block.headers.length)
                                  : r,
                              );
                              onChange({ ...block, rows: nextRows });
                            }}
                            title={rowDotTitle}
                            className={`h-4 w-4 rounded-full border ${rowDotCls}`}
                          />
                          <button
                            type="button"
                            onClick={() => onChange(deleteTableRow(block, row.id))}
                            title="Видалити рядок"
                            className="rounded p-0.5 text-red-700 hover:bg-red-100"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
