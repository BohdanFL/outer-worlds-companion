import { describe, expect, it } from 'vitest';
import {
  applyReputationDelta,
  canCharacterSeeReputation,
  createFaction,
  deleteFactionFromList,
  filterReputationEventsByFaction,
  formatReputationDelta,
  formatReputationScore,
  getCharacterReputationBounds,
  getEffectiveReputation,
  getReputationTier,
  getVisibleFactions,
  isObliviousCharacter,
  normalizeReputationValue,
  removeFactionKeyFromReputation,
  sanitizeFactions,
  sanitizeReputationEventInput,
  updateFactionInList,
} from './reputation';
import type { CharacterDoc, FactionDef, ReputationEventDoc } from './types';

function makeChar(
  overrides: Partial<CharacterDoc> = {},
): Pick<CharacterDoc, 'traitIds' | 'reputation'> {
  return {
    traitIds: [],
    reputation: {},
    ...overrides,
  };
}

describe('reputation domain rules', () => {
  it('normalizes values to 0.5 increments within [-10, 10] and removes -0', () => {
    expect(normalizeReputationValue(0)).toBe(0);
    expect(Object.is(normalizeReputationValue(-0), 0)).toBe(true);
    expect(Object.is(normalizeReputationValue(-0.1), 0)).toBe(true);
    expect(normalizeReputationValue(0.5)).toBe(0.5);
    expect(normalizeReputationValue(0.3 + 0.2)).toBe(0.5);
    expect(normalizeReputationValue(2.74)).toBe(2.5);
    expect(normalizeReputationValue(2.76)).toBe(3);
    expect(normalizeReputationValue(-12)).toBe(-10);
    expect(normalizeReputationValue(15.5)).toBe(10);
  });

  it('formats scores and deltas without trailing .0', () => {
    expect(formatReputationScore(0)).toBe('0');
    expect(formatReputationScore(2)).toBe('+2');
    expect(formatReputationScore(2.5)).toBe('+2.5');
    expect(formatReputationScore(-0.5)).toBe('-0.5');
    expect(formatReputationScore(-10)).toBe('-10');

    expect(formatReputationDelta(0.5)).toBe('+0.5');
    expect(formatReputationDelta(-0.5)).toBe('-0.5');
    expect(formatReputationDelta(1)).toBe('+1');
    expect(formatReputationDelta(-1)).toBe('-1');
    expect(formatReputationDelta(0)).toBe('0');
  });

  it('maps continuous half-step tiers cleanly without gaps', () => {
    expect(getReputationTier(-10).id).toBe('hatred');
    expect(getReputationTier(-7.5).id).toBe('hatred');
    expect(getReputationTier(-7).id).toBe('hostile');
    expect(getReputationTier(-3.5).id).toBe('hostile');
    expect(getReputationTier(-3).id).toBe('distrust');
    expect(getReputationTier(-0.5).id).toBe('distrust');
    expect(getReputationTier(0).id).toBe('neutral');
    expect(getReputationTier(0.5).id).toBe('friendly');
    expect(getReputationTier(3).id).toBe('friendly');
    expect(getReputationTier(3.5).id).toBe('respected');
    expect(getReputationTier(7).id).toBe('respected');
    expect(getReputationTier(7.5).id).toBe('admired');
    expect(getReputationTier(10).id).toBe('admired');
  });

  it('computes trait bounds for shrewd, loudmouth, and combined traits', () => {
    expect(getCharacterReputationBounds([])).toEqual({
      min: -10,
      max: 10,
      limitedBy: [],
    });
    expect(getCharacterReputationBounds(['shrewd'])).toEqual({
      min: 0,
      max: 10,
      limitedBy: ['shrewd'],
    });
    expect(getCharacterReputationBounds(['loudmouth'])).toEqual({
      min: -10,
      max: 0,
      limitedBy: ['loudmouth'],
    });
    expect(getCharacterReputationBounds(['shrewd', 'loudmouth'])).toEqual({
      min: 0,
      max: 0,
      limitedBy: ['shrewd', 'loudmouth'],
    });
  });

  it('clamps effective reputation and deltas according to traits with 0.5 steps', () => {
    const shrewdChar = makeChar({ traitIds: ['shrewd'], reputation: { f1: -3 } });
    expect(getEffectiveReputation(shrewdChar, 'f1')).toBe(0);

    const shrewdDrop = applyReputationDelta(
      makeChar({ traitIds: ['shrewd'], reputation: { f1: 0.5 } }),
      'f1',
      -1,
    );
    expect(shrewdDrop).toEqual({
      previous: 0.5,
      rawNext: -0.5,
      next: 0,
      appliedDelta: -0.5,
      clampedByTrait: 'shrewd',
    });

    const loudmouthGain = applyReputationDelta(
      makeChar({ traitIds: ['loudmouth'], reputation: { f1: -0.5 } }),
      'f1',
      1,
    );
    expect(loudmouthGain).toEqual({
      previous: -0.5,
      rawNext: 0.5,
      next: 0,
      appliedDelta: 0.5,
      clampedByTrait: 'loudmouth',
    });

    const regularHalf = applyReputationDelta(
      makeChar({ reputation: { f1: 1.5 } }),
      'f1',
      0.5,
    );
    expect(regularHalf).toEqual({
      previous: 1.5,
      rawNext: 2,
      next: 2,
      appliedDelta: 0.5,
      clampedByTrait: null,
    });
  });

  it('hides reputation from oblivious players while allowing GM visibility', () => {
    const oblivious = makeChar({ traitIds: ['oblivious'] });
    const normal = makeChar({ traitIds: ['lucky'] });

    expect(isObliviousCharacter(oblivious)).toBe(true);
    expect(canCharacterSeeReputation(oblivious, 'player')).toBe(false);
    expect(canCharacterSeeReputation(oblivious, 'gm')).toBe(true);
    expect(canCharacterSeeReputation(normal, 'player')).toBe(true);
  });

  it('filters hidden factions for players only', () => {
    const factions: FactionDef[] = [
      { id: 'f1', name: 'Рада', hiddenFromPlayers: false, createdAt: 1, updatedAt: 1 },
      { id: 'f2', name: 'Таємний орден', hiddenFromPlayers: true, createdAt: 2, updatedAt: 2 },
    ];
    expect(getVisibleFactions(factions, 'player').map((f) => f.id)).toEqual(['f1']);
    expect(getVisibleFactions(factions, 'gm').map((f) => f.id)).toEqual(['f1', 'f2']);
  });

  it('supports faction CRUD, key removal, and Firestore sanitization', () => {
    const created = createFaction({ name: '  Гефест  ', description: '  ' }, 100);
    expect(created.name).toBe('Гефест');
    expect('description' in created).toBe(false);
    expect(created.hiddenFromPlayers).toBe(false);

    const updated = updateFactionInList(
      [created],
      created.id,
      {
        name: 'Гефест Майнінг',
        description: 'Шахтарі',
        hiddenFromPlayers: true,
      },
      200,
    );
    expect(updated[0].name).toBe('Гефест Майнінг');
    expect(updated[0].description).toBe('Шахтарі');
    expect(updated[0].hiddenFromPlayers).toBe(true);

    const clearedDesc = updateFactionInList(
      updated,
      created.id,
      { description: undefined },
      300,
    );
    expect('description' in clearedDesc[0]).toBe(false);

    const sanitized = sanitizeFactions([
      {
        id: 'a',
        name: '  Тест ',
        description: undefined,
        hiddenFromPlayers: undefined,
        createdAt: 1,
        updatedAt: 1,
      },
    ]);
    expect(sanitized).toEqual([
      { id: 'a', name: 'Тест', hiddenFromPlayers: false, createdAt: 1, updatedAt: 1 },
    ]);

    expect(deleteFactionFromList(updated, created.id)).toEqual([]);
    expect(removeFactionKeyFromReputation({ a: 2, b: -0.5 }, 'a')).toEqual({ b: -0.5 });
  });

  it('sanitizes reputation event payloads and filters by faction', () => {
    const clean = sanitizeReputationEventInput({
      factionId: 'f1',
      factionName: '  Рада ',
      scope: 'character',
      characterId: 'c1',
      characterName: ' Гріша ',
      delta: -0.5,
      previous: 1,
      next: 0.5,
      reason: '   ',
      clampedNames: [],
    });
    expect(clean).toEqual({
      factionId: 'f1',
      factionName: 'Рада',
      scope: 'character',
      characterId: 'c1',
      characterName: 'Гріша',
      delta: -0.5,
      previous: 1,
      next: 0.5,
    });
    expect('reason' in clean).toBe(false);
    expect('clampedNames' in clean).toBe(false);

    const withReason = sanitizeReputationEventInput({
      factionId: 'f1',
      factionName: 'Рада',
      scope: 'party',
      characterId: 'party',
      characterName: 'Уся партія',
      delta: 1,
      reason: '  Врятували караван ',
      clampedNames: ['Волтер'],
    });
    expect(withReason.reason).toBe('Врятували караван');
    expect(withReason.clampedNames).toEqual(['Волтер']);

    const list: ReputationEventDoc[] = [
      { ...withReason, id: 'e1', createdAt: 20 },
      { ...clean, id: 'e2', factionId: 'f2', createdAt: 10 },
    ];
    expect(filterReputationEventsByFaction(list, 'f1').map((e) => e.id)).toEqual(['e1']);
  });
});
