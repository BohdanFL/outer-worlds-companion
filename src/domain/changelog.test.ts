import { describe, expect, it } from 'vitest';
import packageJson from '../../package.json';
import {
  CHANGELOG_RELEASES,
  LATEST_APP_VERSION,
  filterReleasesForAudience,
  formatReleaseDate,
  parseChangelogMarkdown,
} from './changelog';

describe('parseChangelogMarkdown', () => {
  it('parses releases, summary, categories, and DEV entries cleanly', () => {
    const sample = `
# Журнал змін

<!--
  Коментар із прикладом:
  ## [9.9.9] — 2099-01-01 — Ігнорувати
-->

## [1.2.0] — 2026-12-21 — Тестовий реліз

> Короткий опис релізу.
> Другий рядок опису.

### Нове
- **Квести** — додано журнал завдань.
- Підтримка \`dev_*\` колекцій.

### Покращено
- Швидше завантаження.

### Виправлено
- Виправлено верстку на мобільних.

### Безпека
- Посилено правила Firestore.

### DEV / Технічне
- Додано \`storageScope.ts\`.

## [1.1.0] — 2026-12-01 — Лише технічний реліз

### DEV / Технічне
- Внутрішній рефакторинг.
`;

    const releases = parseChangelogMarkdown(sample);
    expect(releases).toHaveLength(2);

    const latest = releases[0];
    expect(latest.version).toBe('1.2.0');
    expect(latest.date).toBe('2026-12-21');
    expect(latest.title).toBe('Тестовий реліз');
    expect(latest.summary).toBe('Короткий опис релізу. Другий рядок опису.');
    expect(latest.entries).toEqual([
      { category: 'added', text: '**Квести** — додано журнал завдань.', isDev: false },
      { category: 'added', text: 'Підтримка `dev_*` колекцій.', isDev: false },
      { category: 'improved', text: 'Швидше завантаження.', isDev: false },
      { category: 'fixed', text: 'Виправлено верстку на мобільних.', isDev: false },
      { category: 'security', text: 'Посилено правила Firestore.', isDev: false },
      { category: 'dev', text: 'Додано `storageScope.ts`.', isDev: true },
    ]);

    expect(releases[1]).toEqual({
      version: '1.1.0',
      date: '2026-12-01',
      title: 'Лише технічний реліз',
      entries: [{ category: 'dev', text: 'Внутрішній рефакторинг.', isDev: true }],
    });
  });

  it('filters out DEV entries and DEV-only releases for non-developer audience', () => {
    const releases = parseChangelogMarkdown(`
## [1.2.0] — 2026-12-21 — Реліз
### Нове
- Нова фіча
### DEV / Технічне
- Технічна деталь

## [1.1.0] — 2026-12-01 — Тільки DEV
### DEV / Технічне
- Внутрішня зміна
`);

    const forPlayers = filterReleasesForAudience(releases, false);
    expect(forPlayers).toHaveLength(1);
    expect(forPlayers[0].version).toBe('1.2.0');
    expect(forPlayers[0].entries).toHaveLength(1);
    expect(forPlayers[0].entries[0].isDev).toBe(false);

    const forDev = filterReleasesForAudience(releases, true);
    expect(forDev).toHaveLength(2);
    expect(forDev[0].entries).toHaveLength(2);
  });

  it('formats ISO release dates to DD.MM.YYYY', () => {
    expect(formatReleaseDate('2026-12-21')).toBe('21.12.2026');
    expect(formatReleaseDate('2026-01-05')).toBe('05.01.2026');
    expect(formatReleaseDate('невідома дата')).toBe('невідома дата');
  });
});

describe('project CHANGELOG.md integrity', () => {
  it('parses the real CHANGELOG.md with valid unique SemVer versions', () => {
    expect(CHANGELOG_RELEASES.length).toBeGreaterThanOrEqual(4);

    const seen = new Set<string>();
    for (const release of CHANGELOG_RELEASES) {
      expect(release.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(release.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(release.title.trim().length).toBeGreaterThan(0);
      expect(release.entries.length).toBeGreaterThan(0);
      expect(seen.has(release.version)).toBe(false);
      seen.add(release.version);
    }
  });

  it('keeps latest CHANGELOG.md version in sync with package.json', () => {
    expect(LATEST_APP_VERSION).toBe(packageJson.version);
  });
});
