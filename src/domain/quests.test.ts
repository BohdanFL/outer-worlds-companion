import { describe, expect, it } from 'vitest';
import {
  filterQuestsForCharacter,
  formatRewardSummary,
  getEffectiveQuestReward,
  getQuestBranch,
  getQuestRecipients,
  hasNumericReward,
  isBranchedQuest,
  isQuestAssignedToCharacter,
  isQuestVisibleToCharacter,
  sortQuests,
} from './quests';
import type { CharacterDoc, QuestDoc } from './types';

function makeChar(id: string, name: string): CharacterDoc {
  return {
    id,
    name,
    professionId: 'digger',
    archetype: 'Піхота',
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
    lockedMainSkills: {
      melee: 0,
      ranged: 0,
      explosives: 0,
      defense: 0,
      perception: 0,
      stealth: 0,
      speech: 0,
      tech: 0,
    },
    lockedSubSkills: {
      strength: 0,
      meleeAccuracy: 0,
      rangedAccuracy: 0,
      damage: 0,
      crafting: 0,
      throwing: 0,
      dodge: 0,
      block: 0,
      sight: 0,
      hearing: 0,
      sneak: 0,
      lockpick: 0,
      hacking: 0,
      persuasion: 0,
      lie: 0,
      intimidation: 0,
      engineering: 0,
      medicine: 0,
      science: 0,
    },
    blockedMainSkills: [],
    createdAt: 1,
    updatedAt: 1,
  };
}

function makeQuest(overrides: Partial<QuestDoc> = {}): QuestDoc {
  return {
    id: 'q-1',
    title: 'Тестовий квест',
    description: '',
    scope: 'party',
    assigneeIds: [],
    category: 'side',
    status: 'active',
    objectives: [],
    createdAt: 1000,
    updatedAt: 1000,
    ...overrides,
  };
}

describe('domain/quests', () => {
  const hrisha = makeChar('hrisha', 'Гріша');
  const walter = makeChar('walter', 'Волтер');
  const allChars = [hrisha, walter];

  it('shows non-secret party quests to everyone, assigned quests only to assignees, and hides secret quests from all players', () => {
    const partyQuest = makeQuest({ id: 'q-party', scope: 'party', category: 'main' });
    const personalQuest = makeQuest({
      id: 'q-personal',
      scope: 'assigned',
      assigneeIds: ['walter'],
      category: 'side',
    });
    const secretAssignedQuest = makeQuest({
      id: 'q-secret-assigned',
      scope: 'assigned',
      assigneeIds: ['walter'],
      category: 'secret',
    });
    const secretPartyQuest = makeQuest({
      id: 'q-secret-party',
      scope: 'party',
      category: 'secret',
    });

    // Player visibility
    expect(isQuestVisibleToCharacter(partyQuest, 'hrisha')).toBe(true);
    expect(isQuestVisibleToCharacter(partyQuest, 'walter')).toBe(true);
    expect(isQuestVisibleToCharacter(personalQuest, 'walter')).toBe(true);
    expect(isQuestVisibleToCharacter(personalQuest, 'hrisha')).toBe(false);
    expect(isQuestVisibleToCharacter(secretAssignedQuest, 'walter')).toBe(false);
    expect(isQuestVisibleToCharacter(secretAssignedQuest, 'hrisha')).toBe(false);
    expect(isQuestVisibleToCharacter(secretPartyQuest, 'walter')).toBe(false);
    expect(isQuestVisibleToCharacter(secretPartyQuest, 'hrisha')).toBe(false);

    // GM assignment checks still match secret quests
    expect(isQuestAssignedToCharacter(secretAssignedQuest, 'walter')).toBe(true);
    expect(isQuestAssignedToCharacter(secretAssignedQuest, 'hrisha')).toBe(false);
    expect(isQuestAssignedToCharacter(secretPartyQuest, 'hrisha')).toBe(true);

    const allQuests = [partyQuest, personalQuest, secretAssignedQuest, secretPartyQuest];

    // Default filter (player view) excludes all secret quests
    expect(filterQuestsForCharacter(allQuests, 'walter').map((q) => q.id)).toEqual([
      'q-party',
      'q-personal',
    ]);
    expect(filterQuestsForCharacter(allQuests, 'hrisha').map((q) => q.id)).toEqual(['q-party']);

    // GM view with includeSecret keeps secret quests assigned to that character
    expect(
      filterQuestsForCharacter(allQuests, 'walter', { includeSecret: true }).map((q) => q.id),
    ).toEqual(['q-party', 'q-secret-assigned', 'q-secret-party', 'q-personal']);
  });

  it('resolves reward recipients and safely skips deleted characters', () => {
    const partyQuest = makeQuest({ scope: 'party' });
    expect(getQuestRecipients(partyQuest, allChars).map((c) => c.id)).toEqual([
      'hrisha',
      'walter',
    ]);

    const assignedWithDeleted = makeQuest({
      scope: 'assigned',
      assigneeIds: ['walter', 'deleted-char'],
    });
    expect(getQuestRecipients(assignedWithDeleted, allChars).map((c) => c.id)).toEqual(['walter']);
  });

  it('sorts active quests above archived ones and orders active by category then newest', () => {
    const qSideOld = makeQuest({ id: 'side-old', category: 'side', createdAt: 100 });
    const qSideNew = makeQuest({ id: 'side-new', category: 'side', createdAt: 200 });
    const qMain = makeQuest({ id: 'main', category: 'main', createdAt: 50 });
    const qSecret = makeQuest({ id: 'secret', category: 'secret', createdAt: 150 });
    const qDoneOld = makeQuest({
      id: 'done-old',
      status: 'completed',
      completedAt: 300,
      updatedAt: 300,
    });
    const qFailedNew = makeQuest({
      id: 'failed-new',
      status: 'failed',
      updatedAt: 500,
    });

    const sorted = sortQuests([qDoneOld, qSideOld, qFailedNew, qSideNew, qSecret, qMain]);
    expect(sorted.map((q) => q.id)).toEqual([
      'main',
      'secret',
      'side-new',
      'side-old',
      'failed-new',
      'done-old',
    ]);
  });

  it('detects numeric rewards and formats readable reward summary', () => {
    expect(hasNumericReward(makeQuest())).toBe(false);
    expect(hasNumericReward(makeQuest({ rewardText: 'Ключ-картка' }))).toBe(false);
    expect(hasNumericReward(makeQuest({ rewardXp: 250 }))).toBe(true);
    expect(hasNumericReward(makeQuest({ rewardBits: 50 }))).toBe(true);
    expect(hasNumericReward(makeQuest({ rewardBits: -75 }))).toBe(true);

    expect(
      formatRewardSummary(
        makeQuest({ rewardXp: 250, rewardBits: 100, rewardText: 'Доступ до складу' }),
      ),
    ).toBe('+250 ОД, +100 біт., Доступ до складу');

    expect(
      formatRewardSummary(makeQuest({ rewardXp: 100, rewardBits: -50, rewardText: 'Штраф' })),
    ).toBe('+100 ОД, -50 біт., Штраф');

    expect(formatRewardSummary(makeQuest())).toBe('');
  });

  it('resolves branched quest paths and effective rewards', () => {
    const linearQuest = makeQuest({
      rewardXp: 100,
      rewardBits: 50,
      rewardText: 'Доступ до складу',
    });
    expect(isBranchedQuest(linearQuest)).toBe(false);
    expect(getEffectiveQuestReward(linearQuest)).toEqual({
      rewardXp: 100,
      rewardBits: 50,
      rewardText: 'Доступ до складу',
    });

    const branchedQuest = makeQuest({
      branches: [
        {
          id: 'b-peace',
          title: 'Домовитися мирно',
          objectives: [{ id: 'o1', text: 'Поговорити з інженером', done: true }],
          rewardXp: 200,
          rewardText: '+репутація',
        },
        {
          id: 'b-corp',
          title: 'Здати корпорації',
          objectives: [{ id: 'o2', text: 'Передати диск керівнику', done: false }],
          rewardBits: 400,
        },
      ],
    });

    expect(isBranchedQuest(branchedQuest)).toBe(true);
    expect(getQuestBranch(branchedQuest, 'b-peace')?.title).toBe('Домовитися мирно');
    expect(getQuestBranch(branchedQuest, 'missing')).toBeUndefined();

    // Without completedBranchId or explicit branchId, effective reward is empty (no spoilers)
    expect(getEffectiveQuestReward(branchedQuest)).toEqual({});
    expect(formatRewardSummary(getEffectiveQuestReward(branchedQuest))).toBe('');

    // Explicit branchId resolves that branch's reward
    const corpReward = getEffectiveQuestReward(branchedQuest, 'b-corp');
    expect(hasNumericReward(corpReward)).toBe(true);
    expect(formatRewardSummary(corpReward)).toBe('+400 біт.');

    // Completed quest resolves reward from completedBranchId
    const completedBranched = {
      ...branchedQuest,
      status: 'completed' as const,
      completedBranchId: 'b-peace',
    };
    expect(formatRewardSummary(getEffectiveQuestReward(completedBranched))).toBe(
      '+200 ОД, +репутація',
    );
  });
});
