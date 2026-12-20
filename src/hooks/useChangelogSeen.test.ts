import { beforeEach, describe, expect, it } from 'vitest';
import {
  CHANGELOG_SEEN_STORAGE_KEY,
  hasUnseenChangelogVersion,
  readSeenChangelogVersion,
  writeSeenChangelogVersion,
} from './useChangelogSeen';

describe('useChangelogSeen storage helpers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('reports unseen update when nothing is stored yet', () => {
    expect(readSeenChangelogVersion()).toBeNull();
    expect(hasUnseenChangelogVersion('0.2.0', readSeenChangelogVersion())).toBe(true);
  });

  it('clears unseen indicator once latest version is marked as seen', () => {
    writeSeenChangelogVersion('0.2.0');
    expect(localStorage.getItem(CHANGELOG_SEEN_STORAGE_KEY)).toBe('0.2.0');
    expect(readSeenChangelogVersion()).toBe('0.2.0');
    expect(hasUnseenChangelogVersion('0.2.0', readSeenChangelogVersion())).toBe(false);
  });

  it('flags unseen update again when a newer release arrives', () => {
    writeSeenChangelogVersion('0.2.0');
    expect(hasUnseenChangelogVersion('0.3.0', readSeenChangelogVersion())).toBe(true);
  });

  it('handles empty latestVersion gracefully', () => {
    expect(hasUnseenChangelogVersion('', null)).toBe(false);
  });
});
