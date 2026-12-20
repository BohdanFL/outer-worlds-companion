import { describe, expect, it } from 'vitest';
import {
  getProfessionName,
  getTraitName,
  resolveCharacterGender,
} from './constants';
import {
  calculateLevel,
  calculateMaxHp,
  calculateTotalSkillPoints,
  canDecrementDraftMainSkill,
  canDecrementDraftSubSkill,
  canIncrementMainSkill,
  canIncrementSubSkill,
  computeCharacterStats,
  createEmptyDraftSkills,
  createEmptyMainSkills,
  createEmptySubSkills,
  validateTraitsSoft,
} from './rules';
import type { CharacterDoc } from './types';

function makeChar(overrides: Partial<CharacterDoc> = {}): CharacterDoc {
  return {
    id: 'test-1',
    name: 'Тест',
    professionId: 'electrician',
    archetype: 'Розвідник',
    traitIds: [],
    corporation: 'hephaestos',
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
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

describe('Outer Worlds rules engine', () => {
  it('calculates max HP with base 15, +10 Impenetrable, -5 Sickly', () => {
    expect(calculateMaxHp([])).toBe(15);
    expect(calculateMaxHp(['impenetrable'])).toBe(25);
    expect(calculateMaxHp(['sickly'])).toBe(10);
    expect(calculateMaxHp(['impenetrable', 'sickly'])).toBe(20);
  });

  it('calculates levels 0..10 accurately at exact XP thresholds', () => {
    expect(calculateLevel(-10)).toBe(0);
    expect(calculateLevel(0)).toBe(0);
    expect(calculateLevel(349)).toBe(0);
    expect(calculateLevel(350)).toBe(1);
    expect(calculateLevel(1000)).toBe(2);
    expect(calculateLevel(2500)).toBe(3);
    expect(calculateLevel(5000)).toBe(4);
    expect(calculateLevel(10000)).toBe(5);
    expect(calculateLevel(15000)).toBe(6);
    expect(calculateLevel(20000)).toBe(7);
    expect(calculateLevel(25000)).toBe(8);
    expect(calculateLevel(35000)).toBe(9);
    expect(calculateLevel(50000)).toBe(10);
    expect(calculateLevel(99999)).toBe(10);
  });

  it('calculates total skill points with and without Brilliant Mind', () => {
    expect(calculateTotalSkillPoints(0, [])).toBe(2);
    expect(calculateTotalSkillPoints(1, [])).toBe(5);
    expect(calculateTotalSkillPoints(3, [])).toBe(11);
    expect(calculateTotalSkillPoints(10, [])).toBe(32);

    expect(calculateTotalSkillPoints(0, ['brilliant_mind'])).toBe(3);
    expect(calculateTotalSkillPoints(2, ['brilliant_mind'])).toBe(9);
    expect(calculateTotalSkillPoints(3, ['brilliant_mind'])).toBe(13);
    expect(calculateTotalSkillPoints(6, ['brilliant_mind'])).toBe(23);
    expect(calculateTotalSkillPoints(7, ['brilliant_mind'])).toBe(26);
    expect(calculateTotalSkillPoints(9, ['brilliant_mind'])).toBe(33);
    expect(calculateTotalSkillPoints(10, ['brilliant_mind'])).toBe(36);
  });

  it('matches Grisha Kovshovyi: Digger free +1 Strength, 25 HP, Fool blocks 3 skills', () => {
    const grisha = makeChar({
      name: 'Гріша Ковшовий',
      professionId: 'digger',
      traitIds: ['incredibly_resilient', 'impenetrable', 'fool'],
      xp: 0,
      lockedMainSkills: { ...createEmptyMainSkills(), melee: 1, defense: 1 },
      blockedMainSkills: ['stealth', 'speech', 'tech'],
    });
    const stats = computeCharacterStats(grisha);
    expect(stats.maxHp).toBe(25);
    expect(stats.level).toBe(0);
    expect(stats.totalPoints).toBe(2);
    expect(stats.spentPoints).toBe(2);
    expect(stats.unspentPoints).toBe(0);
    expect(stats.effectiveMainSkills.melee).toBe(1);
    expect(stats.effectiveSubSkills.strength).toBe(1);
    expect(stats.blockedMainSet.has('stealth')).toBe(true);
    expect(stats.blockedSubSet.has('hacking')).toBe(true);
    expect(canIncrementMainSkill(stats, 'stealth')).toBe(false);
    expect(canIncrementSubSkill(stats, 'strength')).toBe(false);
  });

  it('matches Walter Watt: Level 7, Brilliant Mind, 10 HP, 24 spent / 2 unspent', () => {
    const walter = makeChar({
      name: 'Волтер Ватт',
      professionId: 'electrician',
      traitIds: ['brilliant_mind', 'shrewd', 'sickly'],
      xp: 20000,
      lockedMainSkills: {
        ...createEmptyMainSkills(),
        melee: 4,
        ranged: 4,
        perception: 4,
        stealth: 5,
        speech: 1,
        tech: 5,
      },
      lockedSubSkills: { ...createEmptySubSkills(), engineering: 1 },
    });
    const stats = computeCharacterStats(walter);
    expect(stats.maxHp).toBe(10);
    expect(stats.level).toBe(7);
    expect(stats.nextLevelXp).toBe(25000);
    expect(stats.totalPoints).toBe(26);
    expect(stats.spentPoints).toBe(24);
    expect(stats.unspentPoints).toBe(2);
    expect(canIncrementSubSkill(stats, 'engineering')).toBe(true);
    expect(canIncrementSubSkill(stats, 'sneak')).toBe(true);
    expect(canIncrementSubSkill(stats, 'strength')).toBe(false);
  });

  it('reports negative unspent points when spent skills exceed new level cap', () => {
    const walterDropped = makeChar({
      name: 'Волтер Ватт',
      professionId: 'electrician',
      traitIds: ['brilliant_mind', 'shrewd', 'sickly'],
      xp: 3500, // Level 3 under new thresholds -> 13 total points
      lockedMainSkills: {
        ...createEmptyMainSkills(),
        melee: 4,
        ranged: 4,
        perception: 4,
        stealth: 5,
        speech: 1,
        tech: 5,
      },
      lockedSubSkills: { ...createEmptySubSkills(), engineering: 1 },
    });
    const stats = computeCharacterStats(walterDropped);
    expect(stats.level).toBe(3);
    expect(stats.nextLevelXp).toBe(5000);
    expect(stats.totalPoints).toBe(13);
    expect(stats.spentPoints).toBe(24);
    expect(stats.unspentPoints).toBe(-11);
    expect(canIncrementMainSkill(stats, 'speech')).toBe(false);
  });

  it('caps skill with profession bonus at 5 and handles draft increment/decrement', () => {
    const blaster = makeChar({
      professionId: 'blaster', // +1 explosives
      xp: 10000,
      lockedMainSkills: { ...createEmptyMainSkills(), explosives: 4 },
    });
    const draft = createEmptyDraftSkills();
    draft.sub.crafting = 1;
    const stats = computeCharacterStats(blaster, draft);
    expect(stats.effectiveMainSkills.explosives).toBe(5);
    expect(stats.unlockedSubSkills.crafting).toBe(true);
    expect(canIncrementMainSkill(stats, 'explosives')).toBe(false);
    expect(canDecrementDraftSubSkill(draft, 'crafting')).toBe(true);
    expect(canDecrementDraftMainSkill(draft, 'explosives')).toBe(false);
  });

  it('returns soft trait warnings without blocking', () => {
    expect(validateTraitsSoft(['impenetrable'])).toEqual([]);
    expect(validateTraitsSoft(['impenetrable', 'lucky']).length).toBeGreaterThan(0);
    expect(validateTraitsSoft(['impenetrable', 'lucky', 'sickly'])).toEqual([]);
    expect(validateTraitsSoft(['impenetrable', 'lucky', 'agile', 'sickly']).length).toBeGreaterThan(0);
  });

  it('resolves feminatives for female characters and defaults Darmoslava Stuk to female', () => {
    expect(resolveCharacterGender({ id: 'darmoslava-stuk' })).toBe('female');
    expect(resolveCharacterGender({ id: 'grisha-kovshovyi' })).toBe('male');
    expect(resolveCharacterGender({ id: 'custom-1', gender: 'female' })).toBe('female');

    expect(getProfessionName('automaton_operator', 'female')).toBe('Операторка автоматонів');
    expect(getProfessionName('automaton_operator', 'male')).toBe('Оператор автоматонів');
    expect(getProfessionName('nurse', 'female')).toBe('Медсестра');
    expect(getProfessionName('nurse', 'male')).toBe('Медбрат');

    expect(getTraitName('agile', 'female')).toBe('Спритниця');
    expect(getTraitName('loudmouth', 'female')).toBe('Язиката');
    expect(getTraitName('brilliant_mind', 'female')).toBe('Визначний ум');
  });
});
