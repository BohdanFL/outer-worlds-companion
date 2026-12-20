import { describe, expect, it } from 'vitest';
import { LEVEL_THRESHOLDS } from './constants';
import {
  DEFAULT_LEVEL_SYSTEM,
  resolveLevelSystem,
  sanitizeLevelSystem,
  suggestNextLevelThreshold,
  validateLevelSystem,
} from './levelSystem';
import {
  calculateLevel,
  calculateTotalSkillPoints,
  computeCharacterStats,
  createEmptyMainSkills,
  createEmptySubSkills,
  getNextLevelXp,
} from './rules';
import type { CharacterDoc, LevelSystemConfig } from './types';

function makeChar(overrides: Partial<CharacterDoc> = {}): CharacterDoc {
  return {
    id: 'test-char',
    name: 'Тест',
    professionId: 'bureaucrat',
    archetype: 'Піхота',
    traitIds: [],
    corporation: 'none',
    accentColor: '#2f6df6',
    biography: '',
    biometrics: '',
    hpCurrent: 15,
    armor: 0,
    xp: 0,
    bits: 0,
    injuries: [],
    inventory: '',
    notes: '',
    lockedMainSkills: createEmptyMainSkills(),
    lockedSubSkills: createEmptySubSkills(),
    blockedMainSkills: [],
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  };
}

describe('levelSystem domain rules', () => {
  it('matches default constants and resolves null/invalid configs back to defaults', () => {
    expect(DEFAULT_LEVEL_SYSTEM.thresholds).toEqual(LEVEL_THRESHOLDS.slice(1));
    expect(resolveLevelSystem(null)).toEqual(DEFAULT_LEVEL_SYSTEM);
    expect(resolveLevelSystem(undefined)).toEqual(DEFAULT_LEVEL_SYSTEM);
    expect(
      resolveLevelSystem({
        ...DEFAULT_LEVEL_SYSTEM,
        thresholds: [],
      }),
    ).toEqual(DEFAULT_LEVEL_SYSTEM);
  });

  it('validates strictly increasing positive thresholds and numeric bounds', () => {
    expect(validateLevelSystem(DEFAULT_LEVEL_SYSTEM)).toEqual([]);

    const nonIncreasing: LevelSystemConfig = {
      ...DEFAULT_LEVEL_SYSTEM,
      thresholds: [350, 1000, 1000, 2000],
    };
    const errors = validateLevelSystem(nonIncreasing);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.includes('Рівень 3'))).toBe(true);

    const zeroFirst: LevelSystemConfig = {
      ...DEFAULT_LEVEL_SYSTEM,
      thresholds: [0, 500],
    };
    expect(validateLevelSystem(zeroFirst).some((e) => e.includes('Рівень 1'))).toBe(true);

    const negativePoints: LevelSystemConfig = {
      ...DEFAULT_LEVEL_SYSTEM,
      startingSkillPoints: -1,
      pointsPerLevel: -2,
    };
    expect(validateLevelSystem(negativePoints).length).toBeGreaterThanOrEqual(2);
  });

  it('suggests sensible next thresholds when adding a level', () => {
    expect(suggestNextLevelThreshold([])).toBe(350);
    expect(suggestNextLevelThreshold([500])).toBe(1000);
    expect(suggestNextLevelThreshold([350, 1000, 2500])).toBe(4000);
    expect(suggestNextLevelThreshold([35000, 50000])).toBe(65000);
  });

  it('sanitizes config without undefined fields', () => {
    const clean = sanitizeLevelSystem(
      {
        thresholds: [100.8, 300.2, 600],
        startingSkillPoints: 3.4,
        pointsPerLevel: 2.9,
        brilliantMindStartBonus: 1,
        brilliantMindEveryLevels: 4,
      },
      12345,
    );
    expect(clean).toEqual({
      thresholds: [100, 300, 600],
      startingSkillPoints: 3,
      pointsPerLevel: 2,
      brilliantMindStartBonus: 1,
      brilliantMindEveryLevels: 4,
      updatedAt: 12345,
    });
  });

  it('drives calculateLevel, getNextLevelXp, skill points, and computeCharacterStats with custom config', () => {
    const custom: LevelSystemConfig = {
      thresholds: [100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500, 5500, 7000, 9000],
      startingSkillPoints: 4,
      pointsPerLevel: 2,
      brilliantMindStartBonus: 2,
      brilliantMindEveryLevels: 4,
    };

    expect(calculateLevel(0, custom)).toBe(0);
    expect(calculateLevel(99, custom)).toBe(0);
    expect(calculateLevel(100, custom)).toBe(1);
    expect(calculateLevel(7000, custom)).toBe(11);
    expect(calculateLevel(99999, custom)).toBe(12);

    expect(getNextLevelXp(0, custom)).toBe(100);
    expect(getNextLevelXp(11, custom)).toBe(9000);
    expect(getNextLevelXp(12, custom)).toBeNull();

    // Level 12, normal: 4 + 12*2 = 28
    expect(calculateTotalSkillPoints(12, [], custom)).toBe(28);
    // Level 12, brilliant_mind: 4 + 2 + 12*2 + floor(12/4)=3 => 33
    expect(calculateTotalSkillPoints(12, ['brilliant_mind'], custom)).toBe(33);

    // Brilliant mind interval disabled (0)
    const noInterval: LevelSystemConfig = { ...custom, brilliantMindEveryLevels: 0 };
    expect(calculateTotalSkillPoints(12, ['brilliant_mind'], noInterval)).toBe(30);

    const char = makeChar({ xp: 7000, traitIds: ['brilliant_mind'] });
    const stats = computeCharacterStats(char, undefined, custom);
    expect(stats.level).toBe(11);
    expect(stats.prevLevelXp).toBe(7000);
    expect(stats.nextLevelXp).toBe(9000);
    // 4 + 2 + 11*2 + floor(11/4)=2 => 30
    expect(stats.totalPoints).toBe(30);
  });
});
