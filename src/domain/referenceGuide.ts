import {
  CHECK_DIFFICULTY_TABLE,
  CHECK_FAILURE_TABLE,
  DAMAGE_TYPES_TABLE,
  INJURY_TABLE_D20,
  MELEE_WEAPONS,
  PROFESSIONS,
  RANGED_WEAPONS,
  TRAITS,
} from './constants';
import type {
  ReferenceBlock,
  ReferenceCardItem,
  ReferenceCardTone,
  ReferenceCellTone,
  ReferenceGuideDoc,
  ReferenceTab,
  ReferenceTableRow,
} from './types';

let idCounter = 0;

export function createReferenceId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

export function createDefaultReferenceGuide(): ReferenceGuideDoc {
  const tabs: ReferenceTab[] = [
    {
      id: 'injuries',
      title: 'Травми к20',
      blocks: [
        {
          id: 'injuries-intro',
          type: 'callout',
          tone: 'amber',
          body: 'Коли ОЗ падає до **0**, гравець кидає **к20**, отримує травму та **виходить із бою**, доки його не приведуть до тями або поки він не помре від стікання кров’ю.\nТравми **1–5** потребують негайного лікування!',
        },
        {
          id: 'injuries-resilient',
          type: 'callout',
          tone: 'teal',
          title: 'Риса «Неймовірно стійкий»',
          body: 'Гравець не помирає з першого разу, якщо відсутня беззаперечна загроза смерті (підрив вибухівки у тісному приміщенні, стрибок із великої висоти тощо). При **0 ОЗ** може обрати:\n- Кинути **к20**: якщо випало **більше 6** — опритомніти й продовжити бій;\n- Якщо випало **менше 6** — перекинути **к20** (працює лише **раз за бій**);\n- Або застосувати ефект к20, якщо випало менше 6.',
        },
        {
          id: 'injuries-table',
          type: 'table',
          title: 'Таблиця травм (к20)',
          headers: ['к20', 'Травма'],
          rows: INJURY_TABLE_D20.map((row) => ({
            id: `inj-${row.roll}`,
            cells: [String(row.roll), row.name],
            ...(row.critical ? { cellTones: ['red', 'red'] as ReferenceCellTone[] } : {}),
          })),
        },
      ],
    },
    {
      id: 'checks',
      title: 'Перевірки',
      blocks: [
        {
          id: 'checks-formula',
          type: 'text',
          title: 'Перевірка навичок (к6)',
          body: '**Навичка + к6 > ПС** — перевірка вдала.\n**Навичка + к6 = ПС** — вдала, але з випадковою невдачею.',
        },
        {
          id: 'checks-failures',
          type: 'table',
          title: 'Наслідки провалу',
          headers: ['Нижче від ПС на', 'Результат'],
          rows: CHECK_FAILURE_TABLE.map((row, idx) => ({
            id: `fail-${idx}`,
            cells: [row.diff, row.result],
          })),
        },
        {
          id: 'checks-dc',
          type: 'table',
          title: 'Орієнтовний показник складності (ПС)',
          headers: ['ПС', 'Рівень складності'],
          rows: CHECK_DIFFICULTY_TABLE.map((row) => ({
            id: `dc-${row.dc}`,
            cells: [String(row.dc), row.label],
          })),
        },
        {
          id: 'checks-combat',
          type: 'text',
          title: 'Переміщення та бій',
          body: [
            '- Люди: **4 клітинки** з дією (**5** для *Спритника*) або **10 клітинок** без дії.',
            '- Автоматони: **2** (ходючі) / **5** (летючі).',
            '- Порядок ходу: ініціатор → гравці за спаданням **Спостережливості**.',
          ].join('\n'),
        },
        {
          id: 'checks-reputation',
          type: 'callout',
          tone: 'teal',
          title: 'Система репутації',
          body: [
            'Кожна дія впливає на відносини з фракціями; конкретну зміну визначає **Великий Архітектор (GM)** (крок **0.5**).',
            '- Шкала від **-10** (абсолютна ненависть) до **+10** (абсолютне захоплення), **0** — повна байдужість.',
            '- **Метикуватий**: репутація не падає нижче нейтральної (**0 .. +10**).',
            '- **Язикатий**: репутація не піднімається вище нейтральної (**-10 .. 0**).',
            '- **Неуважний**: не бачить своїх відносин із фракціями та впливу своїх дій.',
          ].join('\n'),
        },
        {
          id: 'checks-reputation-scale',
          type: 'table',
          title: 'Шкала ставлення фракцій',
          headers: ['Бали', 'Статус'],
          rows: [
            { id: 'rep-admired', cells: ['+7.5 .. +10', 'Захоплення'], cellTones: ['green', 'green'] },
            { id: 'rep-respected', cells: ['+3.5 .. +7', 'Повага'], cellTones: ['green', 'green'] },
            { id: 'rep-friendly', cells: ['+0.5 .. +3', 'Прихильність'], cellTones: ['green', 'default'] },
            { id: 'rep-neutral', cells: ['0', 'Байдужість'] },
            { id: 'rep-distrust', cells: ['-3 .. -0.5', 'Недовіра'], cellTones: ['amber', 'default'] },
            { id: 'rep-hostile', cells: ['-7 .. -3.5', 'Ворожість'], cellTones: ['red', 'red'] },
            { id: 'rep-hatred', cells: ['-10 .. -7.5', 'Ненависть'], cellTones: ['red', 'red'] },
          ],
        },
      ],
    },
    {
      id: 'weapons',
      title: 'Зброя і шкода',
      blocks: [
        {
          id: 'weapons-melee',
          type: 'table',
          title: 'Зброя ближнього бою',
          headers: ['Зброя', 'Шкода'],
          rows: MELEE_WEAPONS.map((w, idx) => ({
            id: `melee-${idx}`,
            cells: [w.name, w.damage],
          })),
        },
        {
          id: 'weapons-ranged',
          type: 'table',
          title: 'Дистанційна зброя',
          headers: ['Зброя', 'Шкода'],
          rows: RANGED_WEAPONS.map((w, idx) => ({
            id: `ranged-${idx}`,
            cells: [w.name, w.damage],
          })),
        },
        {
          id: 'weapons-damage-types',
          type: 'table',
          title: 'Види шкоди (множники по цілях)',
          headers: ['Ціль', 'Фіз.', 'Плазм.', 'Струм.', 'Кисл.', 'Н-пр.'],
          rows: DAMAGE_TYPES_TABLE.map((row, idx) => {
            const cells = [
              row.target,
              row.physical,
              row.plasma,
              row.shock,
              row.corrosive,
              row.nRay,
            ];
            const cellTones: ReferenceCellTone[] = cells.map((val, colIdx) => {
              if (colIdx === 0) return 'default';
              if (val === '×2') return 'amber';
              if (val === '-1/3') return 'red';
              return 'default';
            });
            return {
              id: `dmg-${idx}`,
              cells,
              cellTones,
            };
          }),
        },
      ],
    },
    {
      id: 'traits',
      title: 'Риси й Проф.',
      blocks: [
        {
          id: 'traits-cards',
          type: 'cards',
          layout: 'detailed',
          title: 'Риси (1 позитивна або 2 позитивні + 1 негативна)',
          items: TRAITS.map((t) => ({
            id: `trait-${t.id}`,
            title: t.name,
            badge: t.polarity === 'positive' ? 'позитивна' : 'негативна',
            description: t.description,
            tone: t.polarity === 'negative' ? 'negative' : 'default',
          })),
        },
        {
          id: 'professions-cards',
          type: 'cards',
          layout: 'compact',
          title: `Професії (${PROFESSIONS.length})`,
          items: PROFESSIONS.map((p) => ({
            id: `prof-${p.id}`,
            title: p.id === 'nurse' ? 'Медсестра / Медбрат' : p.name,
            badge: p.bonusText,
          })),
        },
      ],
    },
  ];

  return { tabs };
}

export function cloneReferenceGuide(guide: ReferenceGuideDoc): ReferenceGuideDoc {
  return {
    ...(guide.updatedAt !== undefined ? { updatedAt: guide.updatedAt } : {}),
    tabs: guide.tabs.map((tab) => ({
      id: tab.id,
      title: tab.title,
      blocks: tab.blocks.map((block): ReferenceBlock => {
        const legacy = block as ReferenceBlock | { id: string; type: 'list'; title?: string; items: string[] };
        if (legacy.type === 'list') {
          return {
            id: legacy.id,
            type: 'text',
            ...(legacy.title ? { title: legacy.title } : {}),
            body: (legacy.items ?? []).map((item) => `- ${item}`).join('\n'),
          };
        }
        if (block.type === 'cards') {
          return {
            ...block,
            items: block.items.map((item) => ({ ...item })),
          };
        }
        if (block.type === 'table') {
          const colCount = Math.max(1, block.headers.length);
          return {
            ...block,
            headers: [...block.headers],
            rows: block.rows.map((row) => {
              const legacyTone = (row as ReferenceTableRow & { tone?: string }).tone;
              const migratedTones: ReferenceCellTone[] | undefined = row.cellTones
                ? [...row.cellTones]
                : legacyTone === 'critical'
                  ? Array.from({ length: colCount }, () => 'red' as const)
                  : legacyTone === 'accent'
                    ? Array.from({ length: colCount }, () => 'amber' as const)
                    : undefined;
              return {
                id: row.id,
                cells: [...row.cells],
                ...(migratedTones ? { cellTones: migratedTones } : {}),
              };
            }),
          };
        }
        return { ...block };
      }),
    })),
  };
}

export function resolveReferenceGuide(
  customGuide?: ReferenceGuideDoc | null,
): ReferenceGuideDoc {
  if (customGuide && Array.isArray(customGuide.tabs) && customGuide.tabs.length > 0) {
    return cloneReferenceGuide(customGuide);
  }
  return createDefaultReferenceGuide();
}

export function createEmptyReferenceBlock(type: ReferenceBlock['type']): ReferenceBlock {
  const id = createReferenceId(type);
  switch (type) {
    case 'text':
      return { id, type: 'text', title: 'Новий розділ', body: '' };
    case 'callout':
      return { id, type: 'callout', tone: 'amber', title: 'Примітка', body: '' };
    case 'cards':
      return {
        id,
        type: 'cards',
        layout: 'detailed',
        title: 'Список блоків',
        items: [
          {
            id: createReferenceId('card'),
            title: 'Нова картка',
            badge: '',
            description: '',
          },
        ],
      };
    case 'table':
      return {
        id,
        type: 'table',
        title: 'Нова таблиця',
        headers: ['Назва', 'Значення'],
        rows: [{ id: createReferenceId('row'), cells: ['', ''] }],
      };
  }
}

export function addReferenceTab(
  guide: ReferenceGuideDoc,
  title = 'Нова вкладка',
): { guide: ReferenceGuideDoc; tabId: string } {
  const tabId = createReferenceId('tab');
  const nextTab: ReferenceTab = {
    id: tabId,
    title,
    blocks: [createEmptyReferenceBlock('text')],
  };
  return {
    tabId,
    guide: {
      ...guide,
      tabs: [...guide.tabs, nextTab],
    },
  };
}

export function renameReferenceTab(
  guide: ReferenceGuideDoc,
  tabId: string,
  title: string,
): ReferenceGuideDoc {
  return {
    ...guide,
    tabs: guide.tabs.map((tab) => (tab.id === tabId ? { ...tab, title } : tab)),
  };
}

export function moveReferenceTab(
  guide: ReferenceGuideDoc,
  tabId: string,
  direction: 'left' | 'right',
): ReferenceGuideDoc {
  const idx = guide.tabs.findIndex((t) => t.id === tabId);
  if (idx < 0) return guide;
  const targetIdx = direction === 'left' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= guide.tabs.length) return guide;
  const nextTabs = [...guide.tabs];
  const [moved] = nextTabs.splice(idx, 1);
  nextTabs.splice(targetIdx, 0, moved);
  return { ...guide, tabs: nextTabs };
}

export function deleteReferenceTab(
  guide: ReferenceGuideDoc,
  tabId: string,
): ReferenceGuideDoc {
  if (guide.tabs.length <= 1) return guide;
  return {
    ...guide,
    tabs: guide.tabs.filter((t) => t.id !== tabId),
  };
}

export function addReferenceBlock(
  guide: ReferenceGuideDoc,
  tabId: string,
  type: ReferenceBlock['type'],
): ReferenceGuideDoc {
  const block = createEmptyReferenceBlock(type);
  return {
    ...guide,
    tabs: guide.tabs.map((tab) =>
      tab.id === tabId ? { ...tab, blocks: [...tab.blocks, block] } : tab,
    ),
  };
}

export function updateReferenceBlock(
  guide: ReferenceGuideDoc,
  tabId: string,
  blockId: string,
  updater: (block: ReferenceBlock) => ReferenceBlock,
): ReferenceGuideDoc {
  return {
    ...guide,
    tabs: guide.tabs.map((tab) =>
      tab.id === tabId
        ? {
            ...tab,
            blocks: tab.blocks.map((b) => (b.id === blockId ? updater(b) : b)),
          }
        : tab,
    ),
  };
}

export function moveReferenceBlock(
  guide: ReferenceGuideDoc,
  tabId: string,
  blockId: string,
  direction: 'up' | 'down',
): ReferenceGuideDoc {
  return {
    ...guide,
    tabs: guide.tabs.map((tab) => {
      if (tab.id !== tabId) return tab;
      const idx = tab.blocks.findIndex((b) => b.id === blockId);
      if (idx < 0) return tab;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= tab.blocks.length) return tab;
      const nextBlocks = [...tab.blocks];
      const [moved] = nextBlocks.splice(idx, 1);
      nextBlocks.splice(targetIdx, 0, moved);
      return { ...tab, blocks: nextBlocks };
    }),
  };
}

export function deleteReferenceBlock(
  guide: ReferenceGuideDoc,
  tabId: string,
  blockId: string,
): ReferenceGuideDoc {
  return {
    ...guide,
    tabs: guide.tabs.map((tab) =>
      tab.id === tabId
        ? { ...tab, blocks: tab.blocks.filter((b) => b.id !== blockId) }
        : tab,
    ),
  };
}

export type TableReferenceBlock = Extract<ReferenceBlock, { type: 'table' }>;
export type CardsReferenceBlock = Extract<ReferenceBlock, { type: 'cards' }>;

export function addCardItem(block: CardsReferenceBlock): CardsReferenceBlock {
  const nextItem: ReferenceCardItem = {
    id: createReferenceId('card'),
    title: '',
    badge: '',
    description: '',
  };
  return {
    ...block,
    items: [...block.items, nextItem],
  };
}

export function deleteCardItem(
  block: CardsReferenceBlock,
  itemId: string,
): CardsReferenceBlock {
  return {
    ...block,
    items: block.items.filter((item) => item.id !== itemId),
  };
}

export function cycleCardTone(tone?: ReferenceCardTone): ReferenceCardTone {
  if (!tone || tone === 'default') return 'negative';
  if (tone === 'negative') return 'accent';
  return 'default';
}

export function addTableRow(block: TableReferenceBlock): TableReferenceBlock {
  const colCount = Math.max(1, block.headers.length);
  const nextRow: ReferenceTableRow = {
    id: createReferenceId('row'),
    cells: Array.from({ length: colCount }, () => ''),
  };
  return {
    ...block,
    rows: [...block.rows, nextRow],
  };
}

export function deleteTableRow(
  block: TableReferenceBlock,
  rowId: string,
): TableReferenceBlock {
  return {
    ...block,
    rows: block.rows.filter((r) => r.id !== rowId),
  };
}

export function cycleTableCellTone(tone?: ReferenceCellTone): ReferenceCellTone {
  if (!tone || tone === 'default') return 'amber';
  if (tone === 'amber') return 'red';
  if (tone === 'red') return 'green';
  return 'default';
}

export function getUniformRowTone(
  row: ReferenceTableRow,
  colCount: number,
): ReferenceCellTone | 'mixed' {
  const count = Math.max(1, colCount);
  const first = row.cellTones?.[0] ?? 'default';
  for (let i = 1; i < count; i++) {
    if ((row.cellTones?.[i] ?? 'default') !== first) {
      return 'mixed';
    }
  }
  return first;
}

export function cycleWholeRowCellTones(
  row: ReferenceTableRow,
  colCount: number,
): ReferenceTableRow {
  const uniform = getUniformRowTone(row, colCount);
  const nextTone: ReferenceCellTone =
    uniform === 'mixed' ? 'default' : cycleTableCellTone(uniform);
  return {
    ...row,
    cellTones: Array.from({ length: Math.max(1, colCount) }, () => nextTone),
  };
}

export function addTableColumn(
  block: TableReferenceBlock,
  header = 'Колонка',
): TableReferenceBlock {
  return {
    ...block,
    headers: [...block.headers, header],
    rows: block.rows.map((row) => ({
      ...row,
      cells: [...row.cells, ''],
      ...(row.cellTones ? { cellTones: [...row.cellTones, 'default' as const] } : {}),
    })),
  };
}

export function deleteTableColumn(
  block: TableReferenceBlock,
  colIndex: number,
): TableReferenceBlock {
  if (block.headers.length <= 1) return block;
  if (colIndex < 0 || colIndex >= block.headers.length) return block;
  return {
    ...block,
    headers: block.headers.filter((_, idx) => idx !== colIndex),
    rows: block.rows.map((row) => ({
      ...row,
      cells: row.cells.filter((_, idx) => idx !== colIndex),
      ...(row.cellTones
        ? { cellTones: row.cellTones.filter((_, idx) => idx !== colIndex) }
        : {}),
    })),
  };
}

export function sanitizeReferenceGuide(guide: ReferenceGuideDoc): ReferenceGuideDoc {
  const sanitizedTabs: ReferenceTab[] = guide.tabs.map((tab, tabIdx) => {
    const title = tab.title.trim() || `Вкладка ${tabIdx + 1}`;
    const blocks: ReferenceBlock[] = tab.blocks.map((block) => {
      const cleanTitle = block.title?.trim();
      const titleProp = cleanTitle ? { title: cleanTitle } : {};

      if (block.type === 'text') {
        return {
          id: block.id,
          type: 'text',
          ...titleProp,
          body: block.body.trim(),
        };
      }
      if (block.type === 'callout') {
        return {
          id: block.id,
          type: 'callout',
          tone: block.tone,
          ...titleProp,
          body: block.body.trim(),
        };
      }
      if (block.type === 'cards') {
        const items: ReferenceCardItem[] = block.items
          .map((item) => {
            const title = item.title.trim();
            const badge = item.badge?.trim();
            const description = item.description?.trim();
            const tone = item.tone && item.tone !== 'default' ? { tone: item.tone } : {};
            return {
              id: item.id,
              title,
              ...(badge ? { badge } : {}),
              ...(description ? { description } : {}),
              ...tone,
            };
          })
          .filter((item) => Boolean(item.title || item.badge || item.description));
        return {
          id: block.id,
          type: 'cards',
          layout: block.layout,
          ...titleProp,
          items,
        };
      }
      const headers =
        block.headers.length > 0
          ? block.headers.map((h, i) => h.trim() || `Кол. ${i + 1}`)
          : ['Значення'];
      const rows: ReferenceTableRow[] = block.rows.map((row) => {
        const normalizedCells = Array.from({ length: headers.length }, (_, idx) =>
          (row.cells[idx] ?? '').trim(),
        );
        const normalizedTones = row.cellTones
          ? Array.from(
              { length: headers.length },
              (_, idx) => row.cellTones?.[idx] ?? 'default',
            )
          : undefined;
        const hasAnyCellTone = Boolean(normalizedTones?.some((t) => t !== 'default'));
        return {
          id: row.id,
          cells: normalizedCells,
          ...(hasAnyCellTone && normalizedTones ? { cellTones: normalizedTones } : {}),
        };
      });
      return {
        id: block.id,
        type: 'table',
        ...titleProp,
        headers,
        rows,
      };
    });

    return {
      id: tab.id,
      title,
      blocks,
    };
  });

  return {
    tabs: sanitizedTabs,
    updatedAt: Date.now(),
  };
}
