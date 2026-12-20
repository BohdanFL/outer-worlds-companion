import rawChangelog from '../../CHANGELOG.md?raw';

export type ChangelogCategory = 'added' | 'improved' | 'fixed' | 'security' | 'dev';

export interface ChangelogEntry {
  category: ChangelogCategory;
  text: string;
  isDev: boolean;
}

export interface ChangelogRelease {
  version: string;
  date: string;
  title: string;
  summary?: string;
  entries: ChangelogEntry[];
}

const RELEASE_HEADING_RE =
  /^##\s+\[([^\]]+)\]\s*(?:—|--|-)\s*(\d{4}-\d{2}-\d{2})(?:\s*(?:—|--|-)\s*(.+))?$/;
const CATEGORY_HEADING_RE = /^###\s+(.+)$/;
const BULLET_RE = /^[-*•]\s+(.+)$/;
const SUMMARY_RE = /^>\s*(.+)$/;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function resolveCategory(rawHeading: string): ChangelogCategory | null {
  const normalized = rawHeading.trim().toLowerCase();
  if (normalized === 'нове' || normalized === 'додано' || normalized === 'added') {
    return 'added';
  }
  if (
    normalized === 'покращено' ||
    normalized === 'змінено' ||
    normalized === 'improved' ||
    normalized === 'changed'
  ) {
    return 'improved';
  }
  if (normalized === 'виправлено' || normalized === 'fixed') {
    return 'fixed';
  }
  if (normalized === 'безпека' || normalized === 'security') {
    return 'security';
  }
  if (
    normalized === 'dev / технічне' ||
    normalized === 'технічне' ||
    normalized === 'dev'
  ) {
    return 'dev';
  }
  return null;
}

function stripHtmlComments(raw: string): string {
  return raw.replace(/<!--[\s\S]*?-->/g, '');
}

export function parseChangelogMarkdown(raw: string): ChangelogRelease[] {
  const cleaned = stripHtmlComments(raw);
  const lines = cleaned.split(/\r?\n/);

  const releases: ChangelogRelease[] = [];
  let currentRelease: ChangelogRelease | null = null;
  let currentCategory: ChangelogCategory | null = null;
  let summaryLines: string[] = [];

  const finalizeSummary = () => {
    if (currentRelease && summaryLines.length > 0 && !currentRelease.summary) {
      currentRelease.summary = summaryLines.join(' ');
    }
    summaryLines = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const releaseMatch = RELEASE_HEADING_RE.exec(line);
    if (releaseMatch) {
      finalizeSummary();
      currentRelease = {
        version: releaseMatch[1].trim(),
        date: releaseMatch[2].trim(),
        title: (releaseMatch[3] ?? '').trim(),
        entries: [],
      };
      releases.push(currentRelease);
      currentCategory = null;
      summaryLines = [];
      continue;
    }

    if (!currentRelease) continue;

    const categoryMatch = CATEGORY_HEADING_RE.exec(line);
    if (categoryMatch) {
      finalizeSummary();
      currentCategory = resolveCategory(categoryMatch[1]);
      continue;
    }

    if (!currentCategory) {
      const summaryMatch = SUMMARY_RE.exec(line);
      if (summaryMatch) {
        const text = summaryMatch[1].trim();
        if (text) summaryLines.push(text);
      }
      continue;
    }

    const bulletMatch = BULLET_RE.exec(line);
    if (bulletMatch) {
      const text = bulletMatch[1].trim();
      if (text) {
        currentRelease.entries.push({
          category: currentCategory,
          text,
          isDev: currentCategory === 'dev',
        });
      }
    }
  }

  finalizeSummary();
  return releases;
}

export function filterReleasesForAudience(
  releases: ChangelogRelease[],
  showDevNotes: boolean,
): ChangelogRelease[] {
  if (showDevNotes) return releases;
  return releases
    .map((release) => ({
      ...release,
      entries: release.entries.filter((entry) => !entry.isDev),
    }))
    .filter((release) => release.entries.length > 0);
}

export function formatReleaseDate(isoDate: string): string {
  const match = ISO_DATE_RE.exec(isoDate.trim());
  if (!match) return isoDate;
  return `${match[3]}.${match[2]}.${match[1]}`;
}

export const CHANGELOG_RELEASES: ChangelogRelease[] =
  parseChangelogMarkdown(rawChangelog);

export const LATEST_APP_VERSION: string = CHANGELOG_RELEASES[0]?.version ?? '0.0.0';
