import { Fragment, useMemo, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  Calendar,
  Eye,
  EyeOff,
  History,
  Sparkles,
  Terminal,
} from 'lucide-react';
import {
  filterReleasesForAudience,
  formatReleaseDate,
  type ChangelogCategory,
  type ChangelogEntry,
  type ChangelogRelease,
} from '../domain/changelog';

interface ChangelogPageProps {
  releases: ChangelogRelease[];
  latestVersion: string;
  isDeveloper: boolean;
  onBack: () => void;
}

const CATEGORY_META: Record<
  ChangelogCategory,
  { label: string; badgeClass: string; dotClass: string }
> = {
  added: {
    label: 'Нове',
    badgeClass: 'border-emerald-700/35 bg-emerald-50 text-emerald-900',
    dotClass: 'bg-emerald-600',
  },
  improved: {
    label: 'Покращено',
    badgeClass: 'border-[#1e4e5f]/35 bg-[#1e4e5f]/10 text-[#1e4e5f]',
    dotClass: 'bg-[#1e4e5f]',
  },
  fixed: {
    label: 'Виправлено',
    badgeClass: 'border-amber-700/35 bg-amber-50 text-amber-900',
    dotClass: 'bg-amber-600',
  },
  security: {
    label: 'Безпека',
    badgeClass: 'border-red-700/35 bg-red-50 text-red-900',
    dotClass: 'bg-red-600',
  },
  dev: {
    label: 'DEV',
    badgeClass: 'border-violet-700/35 bg-violet-50 text-violet-900',
    dotClass: 'bg-violet-600',
  },
};

const INLINE_TOKEN_RE = /(\*\*[^*]+\*\*|`[^`]+`)/g;

function renderInlineChangelogText(text: string): ReactNode[] {
  const parts = text.split(INLINE_TOKEN_RE);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[#1b1a17]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded border border-[#1b1a17]/15 bg-[#f2e8d5] px-1 py-0.5 font-mono text-[11px] font-semibold text-[#1e4e5f]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function EntryRow({ entry }: { entry: ChangelogEntry }) {
  const meta = CATEGORY_META[entry.category];
  return (
    <li className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3">
      <span
        className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider sm:mt-0.5 sm:w-[92px] sm:justify-center ${meta.badgeClass}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
        {meta.label}
      </span>
      <p className="min-w-0 flex-1 text-sm leading-relaxed text-[#1b1a17]/90">
        {renderInlineChangelogText(entry.text)}
      </p>
    </li>
  );
}

export function ChangelogPage({
  releases,
  latestVersion,
  isDeveloper,
  onBack,
}: ChangelogPageProps) {
  const [showDevNotes, setShowDevNotes] = useState(isDeveloper);
  const effectiveShowDev = isDeveloper && showDevNotes;

  const visibleReleases = useMemo(
    () => filterReleasesForAudience(releases, effectiveShowDev),
    [releases, effectiveShowDev],
  );

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded border-2 border-[#1b1a17] bg-[#faf7f0] px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#1b1a17] shadow-sm transition hover:bg-[#f2e8d5]"
        >
          <ArrowLeft className="h-4 w-4" />
          Назад
        </button>

        {isDeveloper && (
          <button
            type="button"
            onClick={() => setShowDevNotes((prev) => !prev)}
            className={`inline-flex items-center gap-2 rounded border-2 px-3 py-1.5 font-mono text-xs font-bold transition ${
              effectiveShowDev
                ? 'border-violet-800/60 bg-violet-950/90 text-violet-100 hover:bg-violet-900'
                : 'border-[#1b1a17]/40 bg-[#faf7f0] text-[#1b1a17]/80 hover:bg-[#f2e8d5]'
            }`}
            title="Перемкнути відображення внутрішніх технічних нотаток із секції DEV / Технічне"
          >
            {effectiveShowDev ? (
              <Eye className="h-3.5 w-3.5 text-violet-300" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" />
            )}
            <span>{effectiveShowDev ? 'DEV-нотатки: увімкнено' : 'Вигляд гравця (без DEV)'}</span>
          </button>
        )}
      </div>

      <div className="mb-6 border-b-2 border-[#1b1a17]/20 pb-5">
        <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#1e4e5f]">
          <History className="h-3.5 w-3.5" />
          Бюлетень оновлень колонії Halcyon
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-[#1b1a17] sm:text-3xl">
            Журнал змін
          </h1>
          <span className="inline-flex items-center gap-1 rounded border border-[#1b1a17] bg-[#1e2629] px-2.5 py-0.5 font-mono text-xs font-bold text-[#e8a317]">
            v{latestVersion}
          </span>
        </div>
        <p className="mt-1.5 font-mono text-xs text-[#1b1a17]/70">
          Історія всіх версій, нових механік та виправлень застосунку «Позамежні світи».
          {isDeveloper && (
            <span className="ml-1 text-[#1e4e5f]">
              Синхронізується автоматично з <code>CHANGELOG.md</code>.
            </span>
          )}
        </p>
      </div>

      {visibleReleases.length === 0 ? (
        <div className="paper-card rounded border-2 border-dashed border-[#1b1a17]/40 p-10 text-center font-mono text-sm text-[#1b1a17]/70">
          Записів про оновлення ще немає.
        </div>
      ) : (
        <div className="space-y-5">
          {visibleReleases.map((release) => {
            const isLatest = release.version === latestVersion;
            const userEntries = release.entries.filter((entry) => !entry.isDev);
            const devEntries = release.entries.filter((entry) => entry.isDev);

            return (
              <article
                key={release.version}
                className="paper-card overflow-hidden rounded border-2 border-[#1b1a17] shadow-md"
              >
                <header className="border-b border-[#1b1a17]/15 bg-[#f2e8d5]/85 px-4 py-3.5 sm:px-6">
                  <div className="flex flex-wrap items-center gap-2 font-mono">
                    <span className="rounded bg-[#1e2629] px-2.5 py-0.5 text-xs font-bold text-[#e8a317]">
                      v{release.version}
                    </span>
                    {isLatest && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#e8a317] bg-[#e8a317]/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1b1a17]">
                        <Sparkles className="h-3 w-3" />
                        Актуальна
                      </span>
                    )}
                    <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-[#1b1a17]/70">
                      <Calendar className="h-3.5 w-3.5 text-[#1e4e5f]" />
                      {formatReleaseDate(release.date)}
                    </span>
                  </div>

                  {release.title && (
                    <h2 className="mt-2 font-display text-xl font-bold tracking-wide text-[#1b1a17] sm:text-2xl">
                      {release.title}
                    </h2>
                  )}

                  {release.summary && (
                    <p className="mt-1.5 font-serif text-sm leading-relaxed text-[#1b1a17]/80">
                      {release.summary}
                    </p>
                  )}
                </header>

                <div className="px-4 py-4 sm:px-6 sm:py-5">
                  {userEntries.length > 0 && (
                    <ul className="space-y-3">
                      {userEntries.map((entry, idx) => (
                        <EntryRow key={`${release.version}-u-${idx}`} entry={entry} />
                      ))}
                    </ul>
                  )}

                  {effectiveShowDev && devEntries.length > 0 && (
                    <div
                      className={
                        userEntries.length > 0
                          ? 'mt-5 border-t border-dashed border-violet-800/30 pt-4'
                          : ''
                      }
                    >
                      <div className="mb-3 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-violet-900">
                        <Terminal className="h-3.5 w-3.5" />
                        Технічні нотатки (лише DEV)
                      </div>
                      <ul className="space-y-2.5">
                        {devEntries.map((entry, idx) => (
                          <EntryRow key={`${release.version}-d-${idx}`} entry={entry} />
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
