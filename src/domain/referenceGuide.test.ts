import { describe, expect, it } from 'vitest';
import {
  parseFormattedBody,
  parseInlineFormatting,
} from '../components/reference/FormattedText';
import {
  loadReferenceHistoryForGuide,
  writePersistedReferenceHistory,
} from './referenceHistory';
import {
  addCardItem,
  addReferenceBlock,
  addReferenceTab,
  addTableColumn,
  addTableRow,
  createDefaultReferenceGuide,
  cycleCardTone,
  cycleTableCellTone,
  cycleWholeRowCellTones,
  deleteCardItem,
  deleteReferenceBlock,
  deleteReferenceTab,
  deleteTableColumn,
  deleteTableRow,
  getUniformRowTone,
  moveReferenceBlock,
  moveReferenceTab,
  renameReferenceTab,
  resolveReferenceGuide,
  sanitizeReferenceGuide,
  type CardsReferenceBlock,
  type TableReferenceBlock,
} from './referenceGuide';

describe('Reference guide domain', () => {
  it('creates default guide with 4 populated tabs and no nested arrays', () => {
    const guide = createDefaultReferenceGuide();
    expect(guide.tabs.map((t) => t.id)).toEqual(['injuries', 'checks', 'weapons', 'traits']);
    for (const tab of guide.tabs) {
      expect(tab.blocks.length).toBeGreaterThan(0);
    }

    // Firestore forbids nested arrays (Array inside Array)
    const hasNestedArray = (val: unknown): boolean => {
      if (Array.isArray(val)) {
        return val.some((item) => Array.isArray(item) || hasNestedArray(item));
      }
      if (val && typeof val === 'object') {
        return Object.values(val).some(hasNestedArray);
      }
      return false;
    };
    expect(hasNestedArray(guide)).toBe(false);

    const checksTab = guide.tabs.find((t) => t.id === 'checks');
    expect(checksTab?.blocks.some((b) => b.id === 'checks-reputation')).toBe(true);
    expect(checksTab?.blocks.some((b) => b.id === 'checks-reputation-scale')).toBe(true);
  });

  it('resolves custom guide when non-empty and falls back to default otherwise', () => {
    const fallback = resolveReferenceGuide(null);
    expect(fallback.tabs).toHaveLength(4);

    const emptyFallback = resolveReferenceGuide({ tabs: [] });
    expect(emptyFallback.tabs).toHaveLength(4);

    const custom = resolveReferenceGuide({
      tabs: [{ id: 'rep', title: 'Репутація', blocks: [] }],
    });
    expect(custom.tabs).toHaveLength(1);
    expect(custom.tabs[0].title).toBe('Репутація');
  });

  it('supports adding, renaming, moving, and deleting tabs while keeping at least 1 tab', () => {
    let guide = createDefaultReferenceGuide();
    const added = addReferenceTab(guide, 'Крафт');
    guide = added.guide;
    expect(guide.tabs).toHaveLength(5);
    expect(guide.tabs[4].title).toBe('Крафт');

    guide = renameReferenceTab(guide, added.tabId, 'Крафт і лут');
    expect(guide.tabs[4].title).toBe('Крафт і лут');

    guide = moveReferenceTab(guide, added.tabId, 'left');
    expect(guide.tabs[3].id).toBe(added.tabId);

    guide = deleteReferenceTab(guide, added.tabId);
    expect(guide.tabs).toHaveLength(4);

    // Cannot delete the last remaining tab
    const single = { tabs: [guide.tabs[0]] };
    expect(deleteReferenceTab(single, single.tabs[0].id).tabs).toHaveLength(1);
  });

  it('supports adding, moving, and deleting blocks within a tab', () => {
    let guide = createDefaultReferenceGuide();
    const tabId = 'checks';
    const initialCount = guide.tabs[1].blocks.length;

    guide = addReferenceBlock(guide, tabId, 'callout');
    expect(guide.tabs[1].blocks).toHaveLength(initialCount + 1);
    const createdId = guide.tabs[1].blocks[initialCount].id;

    guide = moveReferenceBlock(guide, tabId, createdId, 'up');
    expect(guide.tabs[1].blocks[initialCount - 1].id).toBe(createdId);

    guide = deleteReferenceBlock(guide, tabId, createdId);
    expect(guide.tabs[1].blocks).toHaveLength(initialCount);
  });

  it('maintains column/row cell alignment when mutating tables', () => {
    let table: TableReferenceBlock = {
      id: 't1',
      type: 'table',
      title: 'Тест',
      headers: ['А', 'Б'],
      rows: [{ id: 'r1', cells: ['1', '2'] }],
    };

    table = addTableColumn(table, 'В');
    expect(table.headers).toEqual(['А', 'Б', 'В']);
    expect(table.rows[0].cells).toEqual(['1', '2', '']);

    table = addTableRow(table);
    expect(table.rows).toHaveLength(2);
    expect(table.rows[1].cells).toEqual(['', '', '']);

    table = deleteTableColumn(table, 1);
    expect(table.headers).toEqual(['А', 'В']);
    expect(table.rows[0].cells).toEqual(['1', '']);
    expect(table.rows[1].cells).toEqual(['', '']);

    table = deleteTableRow(table, 'r1');
    expect(table.rows).toHaveLength(1);

    expect(cycleTableCellTone(undefined)).toBe('amber');
    expect(cycleTableCellTone('amber')).toBe('red');
    expect(cycleTableCellTone('red')).toBe('green');
    expect(cycleTableCellTone('green')).toBe('default');

    // Whole-row fill sets all cells to the same tone and resets mixed rows back to default
    const filled = cycleWholeRowCellTones({ id: 'r2', cells: ['a', 'b'] }, 2);
    expect(filled.cellTones).toEqual(['amber', 'amber']);
    expect(getUniformRowTone(filled, 2)).toBe('amber');
    expect(
      getUniformRowTone({ id: 'r3', cells: ['a', 'b'], cellTones: ['red', 'default'] }, 2),
    ).toBe('mixed');
    expect(
      cycleWholeRowCellTones({ id: 'r3', cells: ['a', 'b'], cellTones: ['red', 'default'] }, 2)
        .cellTones,
    ).toEqual(['default', 'default']);

    // Verify default damage types table assigns amber to ×2 and red to -1/3
    const guide = createDefaultReferenceGuide();
    const weaponsTab = guide.tabs.find((t) => t.id === 'weapons');
    const dmgBlock = weaponsTab?.blocks.find((b) => b.id === 'weapons-damage-types');
    expect(dmgBlock?.type).toBe('table');
    if (dmgBlock?.type === 'table') {
      // Row 2: Людина в обл. рядов. -> Фіз ×1, Плазм ×1, Струм -1/3 (red), Кисл ×2 (amber), Н-пр ×1
      expect(dmgBlock.rows[2].cellTones).toEqual([
        'default',
        'default',
        'default',
        'red',
        'amber',
        'default',
      ]);
    }

    // Verify critical injuries (1-5) use unified cellTones ['red', 'red']
    const injTab = guide.tabs.find((t) => t.id === 'injuries');
    const injBlock = injTab?.blocks.find((b) => b.id === 'injuries-table');
    expect(injBlock?.type).toBe('table');
    if (injBlock?.type === 'table') {
      const headInjury = injBlock.rows.find((r) => r.cells[0] === '1');
      expect(headInjury?.cellTones).toEqual(['red', 'red']);
    }
  });

  it('uses detailed and compact cards blocks for default Traits & Professions tab', () => {
    const guide = createDefaultReferenceGuide();
    const traitsTab = guide.tabs.find((t) => t.id === 'traits');
    expect(traitsTab?.blocks).toHaveLength(2);
    expect(traitsTab?.blocks[0].type).toBe('cards');
    expect(traitsTab?.blocks[1].type).toBe('cards');
    if (traitsTab?.blocks[0].type === 'cards') {
      expect(traitsTab.blocks[0].layout).toBe('detailed');
      expect(traitsTab.blocks[0].items.length).toBeGreaterThan(0);
    }
    if (traitsTab?.blocks[1].type === 'cards') {
      expect(traitsTab.blocks[1].layout).toBe('compact');
      expect(traitsTab.blocks[1].items.length).toBe(18);
    }

    let cardsBlock: CardsReferenceBlock = {
      id: 'c1',
      type: 'cards',
      layout: 'detailed',
      items: [{ id: 'i1', title: 'Тест', badge: 'позитивна', description: 'Опис' }],
    };
    cardsBlock = addCardItem(cardsBlock);
    expect(cardsBlock.items).toHaveLength(2);
    cardsBlock = deleteCardItem(cardsBlock, 'i1');
    expect(cardsBlock.items).toHaveLength(1);
    expect(cycleCardTone(undefined)).toBe('negative');
    expect(cycleCardTone('negative')).toBe('accent');
    expect(cycleCardTone('accent')).toBe('default');
  });

  it('sanitizes whitespace, empty titles, and undefined fields before Firestore write', () => {
    const raw = {
      tabs: [
        {
          id: 't1',
          title: '   ',
          blocks: [
            { id: 'b1', type: 'text' as const, title: '  ', body: '  Текст  ' },
            {
              id: 'b3',
              type: 'table' as const,
              headers: ['  Колонка 1 ', ' '],
              rows: [{ id: 'r1', cells: ['  x  '], cellTones: ['default' as const] }],
            },
          ],
        },
      ],
    };

    const clean = sanitizeReferenceGuide(raw);
    expect(clean.tabs[0].title).toBe('Вкладка 1');
    expect('title' in clean.tabs[0].blocks[0]).toBe(false);
    expect(clean.tabs[0].blocks[1]).toEqual({
      id: 'b3',
      type: 'table',
      headers: ['Колонка 1', 'Кол. 2'],
      rows: [{ id: 'r1', cells: ['x', ''] }],
    });
    expect(JSON.stringify(clean)).not.toContain('undefined');
  });

  it('migrates legacy list blocks into markdown-bullet text blocks', () => {
    const legacy = {
      tabs: [
        {
          id: 't1',
          title: 'Стара вкладка',
          blocks: [
            { id: 'l1', type: 'list', title: 'Список', items: ['Один', 'Два'] },
          ],
        },
      ],
    } as unknown as Parameters<typeof resolveReferenceGuide>[0];

    const resolved = resolveReferenceGuide(legacy);
    expect(resolved.tabs[0].blocks[0]).toEqual({
      id: 'l1',
      type: 'text',
      title: 'Список',
      body: '- Один\n- Два',
    });
  });

  it('parses inline formatting and multiline bullet lists inside text/callout bodies', () => {
    const tokens = parseInlineFormatting('Привіт **жирний**, *курсив* і __підкресл.__!');
    expect(tokens).toEqual([
      { type: 'text', value: 'Привіт ' },
      { type: 'bold', children: [{ type: 'text', value: 'жирний' }] },
      { type: 'text', value: ', ' },
      { type: 'italic', children: [{ type: 'text', value: 'курсив' }] },
      { type: 'text', value: ' і ' },
      { type: 'underline', children: [{ type: 'text', value: 'підкресл.' }] },
      { type: 'text', value: '!' },
    ]);

    const nested = parseInlineFormatting('**__важливо__**');
    expect(nested).toEqual([
      {
        type: 'bold',
        children: [{ type: 'underline', children: [{ type: 'text', value: 'важливо' }] }],
      },
    ]);

    const segments = parseFormattedBody('Вступ:\n- Перший пункт\n- Другий пункт\nФінал');
    expect(segments).toEqual([
      { kind: 'paragraph', lines: ['Вступ:'] },
      { kind: 'list', items: ['Перший пункт', 'Другий пункт'] },
      { kind: 'paragraph', lines: ['Фінал'] },
    ]);
  });

  it('persists undo/redo history across editing sessions and external updates', () => {
    const store = new Map<string, string>();
    const memoryStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };

    const v1 = createDefaultReferenceGuide();
    const { guide: v2 } = addReferenceTab(v1, 'Сесія 1');

    // Session 1 saves v2 with v1 in past
    writePersistedReferenceHistory({ past: [v1], present: v2, future: [] }, memoryStorage);

    // Session 2 reopens with v2 -> past still contains v1 for Undo
    const reopened = loadReferenceHistoryForGuide(v2, memoryStorage);
    expect(reopened.past).toHaveLength(1);
    expect(reopened.past[0].tabs).toHaveLength(4);
    expect(reopened.present.tabs).toHaveLength(5);

    // Session 2 undoes to v1 and saves -> v2 moves to future for Redo in Session 3
    writePersistedReferenceHistory({ past: [], present: v1, future: [v2] }, memoryStorage);
    const session3 = loadReferenceHistoryForGuide(v1, memoryStorage);
    expect(session3.past).toHaveLength(0);
    expect(session3.future).toHaveLength(1);
    expect(session3.future[0].tabs).toHaveLength(5);

    // External update on another device (v3) preserves previous present (v1) in past
    const { guide: v3 } = addReferenceTab(v1, 'Зовнішня зміна');
    const afterExternal = loadReferenceHistoryForGuide(v3, memoryStorage);
    expect(afterExternal.past).toHaveLength(1);
    expect(afterExternal.past[0].tabs).toHaveLength(4);
    expect(afterExternal.present.tabs[4].title).toBe('Зовнішня зміна');
    expect(afterExternal.future).toHaveLength(0);
  });
});
