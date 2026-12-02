export type MainSkillId =
  | 'melee'
  | 'ranged'
  | 'explosives'
  | 'defense'
  | 'perception'
  | 'stealth'
  | 'speech'
  | 'tech';

export type SubSkillId =
  | 'strength'
  | 'meleeAccuracy'
  | 'rangedAccuracy'
  | 'damage'
  | 'crafting'
  | 'throwing'
  | 'dodge'
  | 'block'
  | 'sight'
  | 'hearing'
  | 'sneak'
  | 'lockpick'
  | 'hacking'
  | 'persuasion'
  | 'lie'
  | 'intimidation'
  | 'engineering'
  | 'medicine'
  | 'science';

export type TraitId =
  | 'tough_nut'
  | 'brilliant_mind'
  | 'agile'
  | 'incredibly_resilient'
  | 'shrewd'
  | 'lucky'
  | 'impenetrable'
  | 'loudmouth'
  | 'fool'
  | 'oblivious'
  | 'sickly';

export type ProfessionId =
  | 'bureaucrat'
  | 'gravedigger'
  | 'electrician'
  | 'safety_inspector_assistant'
  | 'storekeeper'
  | 'cook'
  | 'nurse'
  | 'guard_recruit'
  | 'automaton_operator'
  | 'drill_operator'
  | 'blaster'
  | 'welder'
  | 'junior_hr'
  | 'geologist_assistant'
  | 'janitor'
  | 'handyman'
  | 'board_governor'
  | 'digger';

export type CorporationId =
  | 'hephaestos'
  | 'halcyon'
  | 'spacers_choice'
  | 'auntie_cleo'
  | 'msi'
  | 'sublight'
  | 'none';

export interface MainSkillDef {
  id: MainSkillId;
  name: string;
  shortName: string;
  subSkills: SubSkillId[];
}

export interface SubSkillDef {
  id: SubSkillId;
  name: string;
  parentId: MainSkillId;
}

export interface TraitDef {
  id: TraitId;
  name: string;
  description: string;
  polarity: 'positive' | 'negative';
}

export type ProfessionSkillBonus =
  | { kind: 'main'; id: MainSkillId }
  | { kind: 'sub'; id: SubSkillId };

export interface ProfessionDef {
  id: ProfessionId;
  name: string;
  bonusText: string;
  skillBonus?: ProfessionSkillBonus;
  passiveEffect?: string;
}

export interface CharacterDoc {
  id: string;
  name: string;
  professionId: ProfessionId;
  archetype: string;
  traitIds: TraitId[];
  corporation: CorporationId;
  accentColor: string;
  biography: string;
  biometrics: string;
  portraitUrl?: string;
  signatureUrl?: string;
  hasFingerprint?: boolean;

  hpCurrent: number;
  armor: number;
  xp: number;
  bits: number;
  injuries: string[];
  inventory: string;
  notes: string;

  lockedMainSkills: Record<MainSkillId, number>;
  lockedSubSkills: Record<SubSkillId, number>;
  blockedMainSkills: MainSkillId[];

  order?: number;
  createdAt: number;
  updatedAt: number;
}

export interface CharacterDraftSkills {
  main: Record<MainSkillId, number>;
  sub: Record<SubSkillId, number>;
}

export interface ComputedCharacterStats {
  maxHp: number;
  level: number;
  nextLevelXp: number | null;
  prevLevelXp: number;
  totalPoints: number;
  spentLockedPoints: number;
  spentDraftPoints: number;
  spentPoints: number;
  unspentPoints: number;
  professionBonus: ProfessionSkillBonus | null;
  effectiveMainSkills: Record<MainSkillId, number>;
  effectiveSubSkills: Record<SubSkillId, number>;
  unlockedSubSkills: Record<SubSkillId, boolean>;
  blockedMainSet: Set<MainSkillId>;
  blockedSubSet: Set<SubSkillId>;
}

export type GameEventType =
  | 'hp_change'
  | 'armor_change'
  | 'bits_change'
  | 'xp_change'
  | 'injury_change'
  | 'level_up_confirm'
  | 'gm_edit';

export interface GameEventDoc {
  id: string;
  characterId: string;
  characterName: string;
  actor: 'player' | 'gm';
  type: GameEventType;
  summary: string;
  createdAt: number;
}

export interface CampaignMetaDoc {
  title: string;
  gmPinHash?: string | null;
  updatedAt: number;
}
