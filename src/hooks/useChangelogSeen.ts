import { useCallback, useState } from 'react';

export const CHANGELOG_SEEN_STORAGE_KEY = 'ow_changelog_seen_version_v1';

export function readSeenChangelogVersion(
  storage: Pick<Storage, 'getItem'> | undefined = typeof localStorage !== 'undefined'
    ? localStorage
    : undefined,
): string | null {
  try {
    const raw = storage?.getItem(CHANGELOG_SEEN_STORAGE_KEY);
    return raw && raw.trim() ? raw.trim() : null;
  } catch {
    return null;
  }
}

export function writeSeenChangelogVersion(
  version: string,
  storage: Pick<Storage, 'setItem'> | undefined = typeof localStorage !== 'undefined'
    ? localStorage
    : undefined,
): void {
  const normalized = version.trim();
  if (!normalized) return;
  try {
    storage?.setItem(CHANGELOG_SEEN_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage quota/privacy-mode errors gracefully
  }
}

export function hasUnseenChangelogVersion(
  latestVersion: string,
  seenVersion: string | null,
): boolean {
  const normalized = latestVersion.trim();
  if (!normalized) return false;
  return seenVersion !== normalized;
}

export function useChangelogSeen(latestVersion: string) {
  const [seenVersion, setSeenVersion] = useState<string | null>(() =>
    readSeenChangelogVersion(),
  );

  const markLatestSeen = useCallback(() => {
    if (!latestVersion.trim()) return;
    writeSeenChangelogVersion(latestVersion);
    setSeenVersion(latestVersion);
  }, [latestVersion]);

  const hasUnseenUpdate = hasUnseenChangelogVersion(latestVersion, seenVersion);

  return {
    seenVersion,
    hasUnseenUpdate,
    markLatestSeen,
  };
}
