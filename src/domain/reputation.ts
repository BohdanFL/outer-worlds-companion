import type { CharacterDoc, FactionDef, ReputationEventDoc, TraitId } from './types';

export const REPUTATION_MIN = -10;
export const REPUTATION_MAX = 10;
export const REPUTATION_STEP = 0.5;
export const REPUTATION_DELTAS = [-1, -0.5, 0.5, 1] as const;

export type ReputationTierId =
  | 'hatred'
  | 'hostile'
  | 'distrust'
  | 'neutral'
  | 'friendly'
  | 'respected'
  | 'admired';

export interface ReputationTier {
  id: ReputationTierId;
  label: string;
}

export interface ReputationBounds {
  min: number;
  max: number;
  limitedBy: ('shrewd' | 'loudmouth')[];
}

export interface ReputationDeltaResult {
  previous: number;
  rawNext: number;
  next: number;
  appliedDelta: number;
  clampedByTrait: 'shrewd' | 'loudmouth' | null;
}

function makeFactionId(): string {
  return `fac_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizeReputationValue(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const clamped = Math.max(REPUTATION_MIN, Math.min(REPUTATION_MAX, value));
  const rounded = Math.round(clamped * 2) / 2;
  return rounded === 0 ? 0 : rounded;
}

export function formatReputationScore(value: number): string {
  const normalized = normalizeReputationValue(value);
  if (normalized === 0) return '0';
  const text = Number.isInteger(normalized) ? String(normalized) : normalized.toFixed(1);
  return normalized > 0 ? `+${text}` : text;
}

export function formatReputationDelta(delta: number): string {
  const rounded = Math.round(delta * 2) / 2;
  if (rounded === 0) return '0';
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return rounded > 0 ? `+${text}` : text;
}

export function getReputationTier(value: number): ReputationTier {
  const v = normalizeReputationValue(value);
  if (v <= -7.5) return { id: 'hatred', label: 'Ненависть' };
  if (v <= -3.5) return { id: 'hostile', label: 'Ворожість' };
  if (v < 0) return { id: 'distrust', label: 'Недовіра' };
  if (v === 0) return { id: 'neutral', label: 'Байдужість' };
  if (v <= 3) return { id: 'friendly', label: 'Прихильність' };
  if (v <= 7) return { id: 'respected', label: 'Повага' };
  return { id: 'admired', label: 'Захоплення' };
}

export function getCharacterReputationBounds(
  traitIds: readonly TraitId[],
): ReputationBounds {
  const hasShrewd = traitIds.includes('shrewd');
  const hasLoudmouth = traitIds.includes('loudmouth');
  const limitedBy: ('shrewd' | 'loudmouth')[] = [];
  if (hasShrewd) limitedBy.push('shrewd');
  if (hasLoudmouth) limitedBy.push('loudmouth');
  return {
    min: hasShrewd ? 0 : REPUTATION_MIN,
    max: hasLoudmouth ? 0 : REPUTATION_MAX,
    limitedBy,
  };
}

export function getEffectiveReputation(
  character: Pick<CharacterDoc, 'traitIds' | 'reputation'>,
  factionId: string,
): number {
  const bounds = getCharacterReputationBounds(character.traitIds);
  const raw = normalizeReputationValue(character.reputation?.[factionId] ?? 0);
  const clamped = Math.max(bounds.min, Math.min(bounds.max, raw));
  return clamped === 0 ? 0 : clamped;
}

export function applyReputationDelta(
  character: Pick<CharacterDoc, 'traitIds' | 'reputation'>,
  factionId: string,
  delta: number,
): ReputationDeltaResult {
  const bounds = getCharacterReputationBounds(character.traitIds);
  const previous = getEffectiveReputation(character, factionId);
  const rawNext = normalizeReputationValue(previous + delta);

  let next = rawNext;
  let clampedByTrait: 'shrewd' | 'loudmouth' | null = null;

  if (rawNext < bounds.min) {
    next = bounds.min;
    if (bounds.limitedBy.includes('shrewd')) {
      clampedByTrait = 'shrewd';
    }
  } else if (rawNext > bounds.max) {
    next = bounds.max;
    if (bounds.limitedBy.includes('loudmouth')) {
      clampedByTrait = 'loudmouth';
    }
  }

  const normalizedNext = next === 0 ? 0 : next;
  const appliedDelta = Math.round((normalizedNext - previous) * 2) / 2;

  return {
    previous,
    rawNext,
    next: normalizedNext,
    appliedDelta: appliedDelta === 0 ? 0 : appliedDelta,
    clampedByTrait,
  };
}

export function isObliviousCharacter(
  character: Pick<CharacterDoc, 'traitIds'>,
): boolean {
  return character.traitIds.includes('oblivious');
}

export function canCharacterSeeReputation(
  character: Pick<CharacterDoc, 'traitIds'>,
  mode: 'player' | 'gm',
): boolean {
  if (mode === 'gm') return true;
  return !isObliviousCharacter(character);
}

export function getVisibleFactions(
  factions: readonly FactionDef[],
  mode: 'player' | 'gm',
): FactionDef[] {
  if (mode === 'gm') return [...factions];
  return factions.filter((f) => !f.hiddenFromPlayers);
}

export function sanitizeFaction(faction: FactionDef): FactionDef {
  const clean: FactionDef = {
    id: faction.id,
    name: faction.name.trim() || 'Фракція',
    hiddenFromPlayers: Boolean(faction.hiddenFromPlayers),
    createdAt: faction.createdAt,
    updatedAt: faction.updatedAt,
  };
  const description = faction.description?.trim();
  if (description) {
    clean.description = description;
  }
  return clean;
}

export function sanitizeFactions(factions: readonly FactionDef[]): FactionDef[] {
  return factions.map(sanitizeFaction);
}

export function createFaction(
  input: { name: string; description?: string; hiddenFromPlayers?: boolean },
  now = Date.now(),
): FactionDef {
  return sanitizeFaction({
    id: makeFactionId(),
    name: input.name,
    description: input.description,
    hiddenFromPlayers: Boolean(input.hiddenFromPlayers),
    createdAt: now,
    updatedAt: now,
  });
}

export function updateFactionInList(
  factions: readonly FactionDef[],
  factionId: string,
  patch: Partial<Pick<FactionDef, 'name' | 'description' | 'hiddenFromPlayers'>>,
  now = Date.now(),
): FactionDef[] {
  return factions.map((f) => {
    if (f.id !== factionId) return f;
    return sanitizeFaction({
      ...f,
      ...patch,
      updatedAt: now,
    });
  });
}

export function deleteFactionFromList(
  factions: readonly FactionDef[],
  factionId: string,
): FactionDef[] {
  return factions.filter((f) => f.id !== factionId);
}

export function removeFactionKeyFromReputation(
  reputation: Record<string, number> | undefined,
  factionId: string,
): Record<string, number> {
  if (!reputation) return {};
  const next: Record<string, number> = {};
  for (const [key, value] of Object.entries(reputation)) {
    if (key !== factionId) {
      next[key] = value;
    }
  }
  return next;
}

export type NewReputationEventInput = Omit<ReputationEventDoc, 'id' | 'createdAt'>;

export function sanitizeReputationEventInput(
  input: NewReputationEventInput,
): NewReputationEventInput {
  const clean: NewReputationEventInput = {
    factionId: input.factionId,
    factionName: input.factionName.trim() || 'Фракція',
    scope: input.scope,
    characterId: input.characterId,
    characterName: input.characterName.trim() || 'Персонаж',
    delta: Math.round(input.delta * 2) / 2 === 0 ? 0 : Math.round(input.delta * 2) / 2,
  };
  if (typeof input.previous === 'number' && Number.isFinite(input.previous)) {
    clean.previous = normalizeReputationValue(input.previous);
  }
  if (typeof input.next === 'number' && Number.isFinite(input.next)) {
    clean.next = normalizeReputationValue(input.next);
  }
  const trimmedReason = input.reason?.trim();
  if (trimmedReason) {
    clean.reason = trimmedReason;
  }
  if (input.clampedNames && input.clampedNames.length > 0) {
    clean.clampedNames = input.clampedNames.map((n) => n.trim()).filter(Boolean);
  }
  return clean;
}

export function filterReputationEventsByFaction(
  events: readonly ReputationEventDoc[],
  factionId: string,
): ReputationEventDoc[] {
  return events.filter((e) => e.factionId === factionId);
}
