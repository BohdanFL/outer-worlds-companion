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

export type CharacterGender = 'male' | 'female';

export interface TraitDef {
  id: TraitId;
  name: string;
  femaleName?: string;
  description: string;
  polarity: 'positive' | 'negative';
}

export type ProfessionSkillBonus =
  | { kind: 'main'; id: MainSkillId }
  | { kind: 'sub'; id: SubSkillId };

export interface ProfessionDef {
  id: ProfessionId;
  name: string;
  femaleName?: string;
  bonusText: string;
  skillBonus?: ProfessionSkillBonus;
  passiveEffect?: string;
}

export interface CharacterDoc {
  id: string;
  name: string;
  gender?: CharacterGender;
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
  reputation?: Record<string, number>;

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
  | 'gm_edit'
  | 'quest_change'
  | 'reputation_change';

export interface GameEventDoc {
  id: string;
  characterId: string;
  characterName: string;
  actor: 'player' | 'gm';
  type: GameEventType;
  summary: string;
  createdAt: number;
}

export interface ReputationEventDoc {
  id: string;
  factionId: string;
  factionName: string;
  scope: 'party' | 'character';
  characterId: string;
  characterName: string;
  delta: number;
  previous?: number;
  next?: number;
  reason?: string;
  clampedNames?: string[];
  createdAt: number;
}

export type QuestScope = 'party' | 'assigned';
export type QuestCategory = 'main' | 'side' | 'secret';
export type QuestStatus = 'active' | 'completed' | 'failed';

export interface QuestObjective {
  id: string;
  text: string;
  done: boolean;
}

export interface QuestReward {
  rewardXp?: number;
  rewardBits?: number;
  rewardText?: string;
}

export interface QuestBranch extends QuestReward {
  id: string;
  title: string;
  objectives: QuestObjective[];
}

export interface QuestDoc extends QuestReward {
  id: string;
  title: string;
  description: string;
  scope: QuestScope;
  assigneeIds: string[];
  category: QuestCategory;
  status: QuestStatus;
  objectives: QuestObjective[];
  rewardGranted?: boolean;
  branches?: QuestBranch[];
  completedBranchId?: string;
  createdByDev?: boolean;
  gmNotes?: string;
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
}

export type ReferenceCalloutTone = 'amber' | 'teal' | 'red';
export type ReferenceCellTone = 'default' | 'amber' | 'red' | 'green';
export type ReferenceCardTone = 'default' | 'negative' | 'accent';
export type ReferenceCardsLayout = 'detailed' | 'compact';

export interface ReferenceTableRow {
  id: string;
  cells: string[];
  cellTones?: ReferenceCellTone[];
}

export interface ReferenceCardItem {
  id: string;
  title: string;
  badge?: string;
  description?: string;
  tone?: ReferenceCardTone;
}

export type ReferenceBlock =
  | {
      id: string;
      type: 'text';
      title?: string;
      body: string;
    }
  | {
      id: string;
      type: 'callout';
      tone: ReferenceCalloutTone;
      title?: string;
      body: string;
    }
  | {
      id: string;
      type: 'cards';
      title?: string;
      layout: ReferenceCardsLayout;
      items: ReferenceCardItem[];
    }
  | {
      id: string;
      type: 'table';
      title?: string;
      headers: string[];
      rows: ReferenceTableRow[];
    };

export interface ReferenceTab {
  id: string;
  title: string;
  blocks: ReferenceBlock[];
}

export interface ReferenceGuideDoc {
  tabs: ReferenceTab[];
  updatedAt?: number;
}

export interface FactionDef {
  id: string;
  name: string;
  description?: string;
  hiddenFromPlayers?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface LevelSystemConfig {
  thresholds: number[];
  startingSkillPoints: number;
  pointsPerLevel: number;
  brilliantMindStartBonus: number;
  brilliantMindEveryLevels: number;
  updatedAt?: number;
}

export interface CampaignMetaDoc {
  title: string;
  gmPinHash?: string | null;
  referenceGuide?: ReferenceGuideDoc | null;
  factions?: FactionDef[];
  levelSystem?: LevelSystemConfig | null;
  updatedAt: number;
}
