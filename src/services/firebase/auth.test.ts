import { describe, expect, it } from 'vitest';
import { resolveIsDeveloperEmail, resolveIsGmEmail } from './auth';

describe('resolveIsGmEmail', () => {
  it('matches GM email case-insensitively and rejects others', () => {
    expect(resolveIsGmEmail(null, 'gm@outer-worlds.local')).toBe(false);
    expect(resolveIsGmEmail('party@outer-worlds.local', 'gm@outer-worlds.local')).toBe(false);
    expect(resolveIsGmEmail('dev@outer-worlds.local', 'gm@outer-worlds.local')).toBe(false);
    expect(resolveIsGmEmail('  GM@Outer-Worlds.local ', 'gm@outer-worlds.local')).toBe(true);
  });
});

describe('resolveIsDeveloperEmail', () => {
  it('returns false for empty, null, or GM emails', () => {
    expect(resolveIsDeveloperEmail(null, 'party@outer-worlds.local', '')).toBe(false);
    expect(resolveIsDeveloperEmail('', 'party@outer-worlds.local', '')).toBe(false);
    expect(resolveIsDeveloperEmail('   ', 'party@outer-worlds.local', 'dev@outer-worlds.local')).toBe(
      false,
    );
    expect(
      resolveIsDeveloperEmail(
        'gm@outer-worlds.local',
        'party@outer-worlds.local',
        '',
        'gm@outer-worlds.local',
      ),
    ).toBe(false);
  });

  it('matches explicit dev email case-insensitively when configured', () => {
    expect(
      resolveIsDeveloperEmail(
        '  DEV@Outer-Worlds.local ',
        'party@outer-worlds.local',
        'dev@outer-worlds.local',
      ),
    ).toBe(true);
    expect(
      resolveIsDeveloperEmail(
        'other@outer-worlds.local',
        'party@outer-worlds.local',
        'dev@outer-worlds.local',
      ),
    ).toBe(false);
    expect(
      resolveIsDeveloperEmail(
        'party@outer-worlds.local',
        'party@outer-worlds.local',
        'dev@outer-worlds.local',
      ),
    ).toBe(false);
  });

  it('treats any non-party, non-gm Firebase account as developer when DEV_EMAIL is not configured', () => {
    expect(
      resolveIsDeveloperEmail('party@outer-worlds.local', 'party@outer-worlds.local', ''),
    ).toBe(false);
    expect(
      resolveIsDeveloperEmail('PARTY@outer-worlds.local', 'party@outer-worlds.local', ''),
    ).toBe(false);
    expect(
      resolveIsDeveloperEmail('owner@example.com', 'party@outer-worlds.local', ''),
    ).toBe(true);
  });
});
