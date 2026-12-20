import type {
  CharacterDoc,
  QuestBranch,
  QuestCategory,
  QuestDoc,
  QuestReward,
} from './types';

const CATEGORY_ORDER: Record<QuestCategory, number> = {
  main: 0,
  secret: 1,
  side: 2,
};

export function isQuestAssignedToCharacter(quest: QuestDoc, characterId: string): boolean {
  if (quest.scope === 'party') return true;
  return quest.assigneeIds.includes(characterId);
}

export function isQuestVisibleToCharacter(quest: QuestDoc, characterId: string): boolean {
  if (quest.category === 'secret') return false;
  return isQuestAssignedToCharacter(quest, characterId);
}

export function sortQuests(quests: readonly QuestDoc[]): QuestDoc[] {
  return [...quests].sort((a, b) => {
    const aActive = a.status === 'active';
    const bActive = b.status === 'active';

    if (aActive !== bActive) {
      return aActive ? -1 : 1;
    }

    if (aActive && bActive) {
      const catDiff = CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category];
      if (catDiff !== 0) return catDiff;
      return b.createdAt - a.createdAt;
    }

    const aDoneAt = a.completedAt ?? a.updatedAt;
    const bDoneAt = b.completedAt ?? b.updatedAt;
    return bDoneAt - aDoneAt;
  });
}

export function filterQuestsForCharacter(
  quests: readonly QuestDoc[],
  characterId: string,
  options?: { includeSecret?: boolean },
): QuestDoc[] {
  const predicate = options?.includeSecret
    ? isQuestAssignedToCharacter
    : isQuestVisibleToCharacter;
  return sortQuests(quests.filter((q) => predicate(q, characterId)));
}

export function getQuestRecipients(
  quest: QuestDoc,
  characters: readonly CharacterDoc[],
): CharacterDoc[] {
  if (quest.scope === 'party') {
    return [...characters];
  }
  const assigneeSet = new Set(quest.assigneeIds);
  return characters.filter((c) => assigneeSet.has(c.id));
}

export function isBranchedQuest(quest: QuestDoc): boolean {
  return Array.isArray(quest.branches) && quest.branches.length > 0;
}

export function getQuestBranch(quest: QuestDoc, branchId?: string): QuestBranch | undefined {
  if (!branchId || !quest.branches) return undefined;
  return quest.branches.find((b) => b.id === branchId);
}

export function getEffectiveQuestReward(quest: QuestDoc, branchId?: string): QuestReward {
  if (isBranchedQuest(quest)) {
    const branch = getQuestBranch(quest, branchId ?? quest.completedBranchId);
    if (!branch) return {};
    return {
      rewardXp: branch.rewardXp,
      rewardBits: branch.rewardBits,
      rewardText: branch.rewardText,
    };
  }
  return {
    rewardXp: quest.rewardXp,
    rewardBits: quest.rewardBits,
    rewardText: quest.rewardText,
  };
}

export function hasNumericReward(reward: QuestReward): boolean {
  return (reward.rewardXp ?? 0) > 0 || (reward.rewardBits ?? 0) !== 0;
}

export function formatRewardSummary(reward: QuestReward): string {
  const parts: string[] = [];
  if (reward.rewardXp && reward.rewardXp > 0) {
    parts.push(`+${reward.rewardXp} ОД`);
  }
  if (reward.rewardBits && reward.rewardBits !== 0) {
    const sign = reward.rewardBits > 0 ? '+' : '';
    parts.push(`${sign}${reward.rewardBits} біт.`);
  }
  if (reward.rewardText && reward.rewardText.trim().length > 0) {
    parts.push(reward.rewardText.trim());
  }
  return parts.join(', ');
}
