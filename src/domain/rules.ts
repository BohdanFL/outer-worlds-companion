import {
  BASE_HP,
  FOOL_BLOCKED_COUNT,
  IMPENETRABLE_HP_BONUS,
  LEVEL_THRESHOLDS,
  MAIN_SKILLS,
  MAX_LEVEL,
  MAX_SKILL_LEVEL,
  PROFESSION_MAP,
  SICKLY_HP_PENALTY,
  SUB_SKILLS,
  SUB_SKILL_MAP,
  TRAIT_MAP,
} from './constants';
import type {
  CharacterDoc,
  CharacterDraftSkills,
  ComputedCharacterStats,
  MainSkillId,
  ProfessionId,
  ProfessionSkillBonus,
  SubSkillId,
  TraitId,
} from './types';

export function createEmptyMainSkills(): Record<MainSkillId, number> {
  return {
    melee: 0,
    ranged: 0,
    explosives: 0,
    defense: 0,
    perception: 0,
    stealth: 0,
    speech: 0,
    tech: 0,
  };
}

export function createEmptySubSkills(): Record<SubSkillId, number> {
  return {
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
  };
}

export function createEmptyDraftSkills(): CharacterDraftSkills {
  return {
    main: createEmptyMainSkills(),
    sub: createEmptySubSkills(),
  };
}

export function calculateMaxHp(traitIds: readonly TraitId[]): number {
  let hp = BASE_HP;
  if (traitIds.includes('impenetrable')) {
    hp += IMPENETRABLE_HP_BONUS;
  }
  if (traitIds.includes('sickly')) {
    hp -= SICKLY_HP_PENALTY;
  }
  return Math.max(1, hp);
}

export function calculateLevel(xp: number): number {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = 0;
  for (let i = 1; i <= MAX_LEVEL; i++) {
    if (safeXp >= LEVEL_THRESHOLDS[i]) {
      level = i;
    } else {
      break;
    }
  }
  return level;
}

export function getNextLevelXp(level: number): number | null {
  if (level >= MAX_LEVEL) return null;
  return LEVEL_THRESHOLDS[level + 1] ?? null;
}

export function calculateTotalSkillPoints(
  level: number,
  traitIds: readonly TraitId[],
): number {
  const clampedLevel = Math.max(0, Math.min(MAX_LEVEL, level));
  const isBrilliant = traitIds.includes('brilliant_mind');
  let total = isBrilliant ? 3 : 2;
  total += clampedLevel * 3;
  if (isBrilliant) {
    if (clampedLevel >= 3) total += 1;
    if (clampedLevel >= 6) total += 1;
    if (clampedLevel >= 9) total += 1;
  }
  return total;
}

export function getProfessionSkillBonus(
  professionId: ProfessionId,
): ProfessionSkillBonus | null {
  return PROFESSION_MAP[professionId]?.skillBonus ?? null;
}

export function validateTraitsSoft(
  traitIds: readonly TraitId[],
  blockedMainSkills: readonly MainSkillId[] = [],
): string[] {
  const warnings: string[] = [];
  const positives = traitIds.filter((id) => TRAIT_MAP[id]?.polarity === 'positive');
  const negatives = traitIds.filter((id) => TRAIT_MAP[id]?.polarity === 'negative');

  if (traitIds.length === 0) {
    warnings.push('За правилами персонаж починає щонайменше з 1 рисою.');
  } else if (positives.length === 2 && negatives.length === 0) {
    warnings.push(
      'Обрано 2 позитивні риси — за правилами потрібно також обрати 1 негативну рису.',
    );
  } else if (positives.length > 2) {
    warnings.push(
      'За стандартними правилами персонаж може мати максимум 2 позитивні риси (із 1 негативною).',
    );
  }

  if (traitIds.includes('fool') && blockedMainSkills.length !== FOOL_BLOCKED_COUNT) {
    warnings.push(
      `Риса «Дурень» має блокувати рівно ${FOOL_BLOCKED_COUNT} основні навички (зараз обрано: ${blockedMainSkills.length}).`,
    );
  }

  return warnings;
}

export function computeCharacterStats(
  character: CharacterDoc,
  draft?: CharacterDraftSkills,
): ComputedCharacterStats {
  const maxHp = calculateMaxHp(character.traitIds);
  const level = calculateLevel(character.xp);
  const nextLevelXp = getNextLevelXp(level);
  const prevLevelXp = LEVEL_THRESHOLDS[level] ?? 0;
  const totalPoints = calculateTotalSkillPoints(level, character.traitIds);
  const professionBonus = getProfessionSkillBonus(character.professionId);

  const hasFool = character.traitIds.includes('fool');
  const blockedMainSet = new Set<MainSkillId>(hasFool ? character.blockedMainSkills : []);
  const blockedSubSet = new Set<SubSkillId>();
  for (const sub of SUB_SKILLS) {
    if (blockedMainSet.has(sub.parentId)) {
      blockedSubSet.add(sub.id);
    }
  }

  const effectiveMainSkills = createEmptyMainSkills();
  const effectiveSubSkills = createEmptySubSkills();
  const unlockedSubSkills = {} as Record<SubSkillId, boolean>;

  let spentLockedPoints = 0;
  let spentDraftPoints = 0;

  for (const skill of MAIN_SKILLS) {
    const locked = Math.max(0, character.lockedMainSkills[skill.id] ?? 0);
    const added = Math.max(0, draft?.main[skill.id] ?? 0);
    const bonus =
      professionBonus?.kind === 'main' && professionBonus.id === skill.id ? 1 : 0;

    spentLockedPoints += locked;
    spentDraftPoints += added;

    effectiveMainSkills[skill.id] = Math.min(MAX_SKILL_LEVEL, locked + added + bonus);
  }

  for (const sub of SUB_SKILLS) {
    const locked = Math.max(0, character.lockedSubSkills[sub.id] ?? 0);
    const added = Math.max(0, draft?.sub[sub.id] ?? 0);
    const bonus =
      professionBonus?.kind === 'sub' && professionBonus.id === sub.id ? 1 : 0;

    spentLockedPoints += locked;
    spentDraftPoints += added;

    effectiveSubSkills[sub.id] = Math.min(MAX_SKILL_LEVEL, locked + added + bonus);
    unlockedSubSkills[sub.id] =
      !blockedSubSet.has(sub.id) &&
      effectiveMainSkills[sub.parentId] >= MAX_SKILL_LEVEL;
  }

  const spentPoints = spentLockedPoints + spentDraftPoints;
  const unspentPoints = totalPoints - spentPoints;

  return {
    maxHp,
    level,
    nextLevelXp,
    prevLevelXp,
    totalPoints,
    spentLockedPoints,
    spentDraftPoints,
    spentPoints,
    unspentPoints,
    professionBonus,
    effectiveMainSkills,
    effectiveSubSkills,
    unlockedSubSkills,
    blockedMainSet,
    blockedSubSet,
  };
}

export function canIncrementMainSkill(
  stats: ComputedCharacterStats,
  skillId: MainSkillId,
): boolean {
  if (stats.unspentPoints <= 0) return false;
  if (stats.blockedMainSet.has(skillId)) return false;
  return stats.effectiveMainSkills[skillId] < MAX_SKILL_LEVEL;
}

export function canDecrementDraftMainSkill(
  draft: CharacterDraftSkills,
  skillId: MainSkillId,
): boolean {
  return (draft.main[skillId] ?? 0) > 0;
}

export function canIncrementSubSkill(
  stats: ComputedCharacterStats,
  subSkillId: SubSkillId,
): boolean {
  if (stats.unspentPoints <= 0) return false;
  if (stats.blockedSubSet.has(subSkillId)) return false;
  if (!stats.unlockedSubSkills[subSkillId]) return false;
  return stats.effectiveSubSkills[subSkillId] < MAX_SKILL_LEVEL;
}

export function canDecrementDraftSubSkill(
  draft: CharacterDraftSkills,
  subSkillId: SubSkillId,
): boolean {
  return (draft.sub[subSkillId] ?? 0) > 0;
}

export function hasAnyDraftChanges(draft: CharacterDraftSkills): boolean {
  return (
    Object.values(draft.main).some((v) => v > 0) ||
    Object.values(draft.sub).some((v) => v > 0)
  );
}

export function summarizeDraftChanges(draft: CharacterDraftSkills): string {
  const parts: string[] = [];
  for (const skill of MAIN_SKILLS) {
    const delta = draft.main[skill.id];
    if (delta > 0) parts.push(`${skill.name} +${delta}`);
  }
  for (const sub of SUB_SKILLS) {
    const delta = draft.sub[sub.id];
    if (delta > 0) {
      const parent = SUB_SKILL_MAP[sub.id].parentId;
      const parentShort = MAIN_SKILLS.find((m) => m.id === parent)?.shortName ?? '';
      parts.push(`${sub.name} (${parentShort}) +${delta}`);
    }
  }
  return parts.join(', ');
}
