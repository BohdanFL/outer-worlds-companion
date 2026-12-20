# Reputation System (Factions) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the Outer Worlds TTRPG faction reputation system (`-10` to `+10` with `0.5` step), personal per-character scores, dynamic GM faction management, party-wide adjustments, trait rules (`shrewd`, `loudmouth`, `oblivious`), character sheet display, and event logging.

**Architecture:** Store the campaign's dynamic faction list (`factions?: FactionDef[]`, empty by default) in `meta/campaign` (`CampaignMetaDoc`), and store each character's scores in `CharacterDoc.reputation?: Record<string, number>`. Pure domain rules live in `src/domain/reputation.ts` (normalization, `0.5` step math, trait bounds, status tiers, visibility, CRUD/sanitization), consumed by dedicated UI components under `src/components/reputation/` and wired through `App.tsx`, `GmDashboardPage.tsx`, and `CharacterSheetPage.tsx`.

**Tech Stack:** React 19, TypeScript, Tailwind CSS v4, Lucide icons, Vite 6, Firebase Firestore (+ `localStorage` demo fallback), Vitest.

## Global Constraints

- Reputation scale is `-10` to `+10` with `0` = indifference (`Байдужість`) and step `0.5` (`Math.round(v * 2) / 2`, normalize `-0` to `0`).
- Continuous symmetric status tiers: `-10..-7.5` (`Ненависть`), `-7..-3.5` (`Ворожість`), `-3..-0.5` (`Недовіра`), `0` (`Байдужість`), `+0.5..+3` (`Прихильність`), `+3.5..+7` (`Повага`), `+7.5..+10` (`Захоплення`).
- Trait bounds: `shrewd` (`Метикуватий`/`Метикувата`) = `[0, 10]`; `loudmouth` (`Язикатий`/`Язиката`) = `[-10, 0]`; both = `[0, 0]`.
- `oblivious` (`Неуважний`/`Неуважна`) in player mode: show atmospheric placeholder notice (no faction list, no scores, no reputation toast notifications); in GM mode: full view/edit + badge noting it is hidden from the player.
- Default factions list is empty (`[]`) — no pre-seeded corporations.
- Quick adjustment buttons in both GM party bar and individual character rows are strictly `-1`, `-0.5`, `+0.5`, `+1` (no `-2`/`+2`), with instant click response (no slow transition lag).
- Firestore compatibility: no nested arrays and no `undefined` field values written to Firestore.
- All UI copy is in Ukrainian and respects character gender feminatives via `resolveCharacterGender` and `getTraitName`.

---

## File Structure

- **Modify:** `src/domain/types.ts` — add `FactionDef`, `CharacterDoc.reputation`, `GameEventType: 'reputation_change'`, `CampaignMetaDoc.factions`.
- **Create:** `src/domain/reputation.ts` — pure domain math, trait bounds, status tiers, visibility helpers, faction CRUD & Firestore sanitization.
- **Create:** `src/domain/reputation.test.ts` — Vitest unit tests covering every domain function and edge case.
- **Modify:** `src/services/firebase/meta.ts` — default `factions: []` and `updateFactions` helper.
- **Modify:** `src/components/gm/EventLogPanel.tsx` — add `reputation_change` border color mapping.
- **Create:** `src/components/reputation/ReputationScaleBar.tsx` — bidirectional `-10..0..+10` bar with dimmed trait-blocked zones, formatted number, and tier badge.
- **Create:** `src/components/reputation/FactionFormModal.tsx` — modal for creating/editing a faction (`name`, `description`, `hiddenFromPlayers`).
- **Create:** `src/components/reputation/GmReputationPanel.tsx` — GM tab content with faction cards, visibility toggle, edit/delete, party-wide `-1 / -0.5 / +0.5 / +1` + reason input, and per-character rows.
- **Create:** `src/components/reputation/CharacterReputationPanel.tsx` — Appendix №3 for Character Sheet (player read-only, oblivious atmospheric notice, GM inline editing + hidden badges).
- **Modify:** `src/pages/GmDashboardPage.tsx` — add 3rd tab `Репутація` and pass reputation callbacks.
- **Modify:** `src/pages/CharacterSheetPage.tsx` — add Appendix №3, mobile `Фракції` tab with fallback effect, and player toast notifications.
- **Modify:** `src/App.tsx` — wire faction CRUD, orphan key cleanup on faction deletion, character & party reputation handlers, and `FactionFormModal`.

---

### Task 1: Domain Types, Pure Reputation Logic, and Unit Tests (TDD)

**Files:**
- Modify: `src/domain/types.ts`
- Create: `src/domain/reputation.ts`
- Create: `src/domain/reputation.test.ts`

**Interfaces:**
- Produces in `src/domain/types.ts`:
  - `FactionDef`: `{ id: string; name: string; description?: string; hiddenFromPlayers?: boolean; createdAt: number; updatedAt: number }`
  - `CharacterDoc.reputation?: Record<string, number>`
  - `GameEventType` includes `'reputation_change'`
  - `CampaignMetaDoc.factions?: FactionDef[]`
- Produces in `src/domain/reputation.ts`:
  - `REPUTATION_MIN`, `REPUTATION_MAX`, `REPUTATION_STEP`, `REPUTATION_DELTAS` (`[-1, -0.5, 0.5, 1]`)
  - `ReputationTierId`, `ReputationTier`, `ReputationBounds`, `ReputationDeltaResult`
  - `normalizeReputationValue(value: number): number`
  - `formatReputationScore(value: number): string`
  - `formatReputationDelta(delta: number): string`
  - `getReputationTier(value: number): ReputationTier`
  - `getCharacterReputationBounds(traitIds: readonly TraitId[]): ReputationBounds`
  - `getEffectiveReputation(character: Pick<CharacterDoc, 'traitIds' | 'reputation'>, factionId: string): number`
  - `applyReputationDelta(character: Pick<CharacterDoc, 'traitIds' | 'reputation'>, factionId: string, delta: number): ReputationDeltaResult`
  - `isObliviousCharacter(character: Pick<CharacterDoc, 'traitIds'>): boolean`
  - `canCharacterSeeReputation(character: Pick<CharacterDoc, 'traitIds'>, mode: 'player' | 'gm'): boolean`
  - `getVisibleFactions(factions: readonly FactionDef[], mode: 'player' | 'gm'): FactionDef[]`
  - `createFaction(input: { name: string; description?: string; hiddenFromPlayers?: boolean }, now?: number): FactionDef`
  - `updateFactionInList(factions: readonly FactionDef[], factionId: string, patch: Partial<Pick<FactionDef, 'name' | 'description' | 'hiddenFromPlayers'>>, now?: number): FactionDef[]`
  - `deleteFactionFromList(factions: readonly FactionDef[], factionId: string): FactionDef[]`
  - `removeFactionKeyFromReputation(reputation: Record<string, number> | undefined, factionId: string): Record<string, number>`
  - `sanitizeFactions(factions: readonly FactionDef[]): FactionDef[]`

- [ ] **Step 1: Add reputation types to `src/domain/types.ts`**

Edit `src/domain/types.ts` to add:
1. On `CharacterDoc` (after `blockedMainSkills: MainSkillId[];`):
```ts
  reputation?: Record<string, number>;
```
2. On `GameEventType`:
```ts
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
```
3. Before `CampaignMetaDoc`, add `FactionDef` and update `CampaignMetaDoc`:
```ts
export interface FactionDef {
  id: string;
  name: string;
  description?: string;
  hiddenFromPlayers?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface CampaignMetaDoc {
  title: string;
  gmPinHash?: string | null;
  referenceGuide?: ReferenceGuideDoc | null;
  factions?: FactionDef[];
  updatedAt: number;
}
```

- [ ] **Step 2: Write the failing unit tests in `src/domain/reputation.test.ts`**

Create `src/domain/reputation.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import {
  applyReputationDelta,
  canCharacterSeeReputation,
  createFaction,
  deleteFactionFromList,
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
  updateFactionInList,
} from './reputation';
import type { CharacterDoc, FactionDef } from './types';

function makeChar(overrides: Partial<CharacterDoc> = {}): Pick<CharacterDoc, 'traitIds' | 'reputation'> {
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

    const regularHalf = applyReputationDelta(makeChar({ reputation: { f1: 1.5 } }), 'f1', 0.5);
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

    const updated = updateFactionInList([created], created.id, {
      name: 'Гефест Майнінг',
      description: 'Шахтарі',
      hiddenFromPlayers: true,
    }, 200);
    expect(updated[0].name).toBe('Гефест Майнінг');
    expect(updated[0].description).toBe('Шахтарі');
    expect(updated[0].hiddenFromPlayers).toBe(true);

    const sanitized = sanitizeFactions([
      { id: 'a', name: '  Тест ', description: undefined, hiddenFromPlayers: undefined, createdAt: 1, updatedAt: 1 },
    ]);
    expect(sanitized).toEqual([
      { id: 'a', name: 'Тест', hiddenFromPlayers: false, createdAt: 1, updatedAt: 1 },
    ]);

    expect(deleteFactionFromList(updated, created.id)).toEqual([]);
    expect(removeFactionKeyFromReputation({ a: 2, b: -0.5 }, 'a')).toEqual({ b: -0.5 });
  });
});
```

- [ ] **Step 3: Run the new test file to verify it fails**

Run: `npx vitest run src/domain/reputation.test.ts`
Expected: FAIL because `./reputation` does not exist yet.

- [ ] **Step 4: Implement `src/domain/reputation.ts`**

Create `src/domain/reputation.ts`:
```ts
import type { CharacterDoc, FactionDef, TraitId } from './types';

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
```

- [ ] **Step 5: Run unit tests to verify they pass**

Run: `npx vitest run src/domain/reputation.test.ts`
Expected: PASS (all 8 tests in `reputation.test.ts`).

---

### Task 2: Firebase Meta Persistence & Event Log Styling

**Files:**
- Modify: `src/services/firebase/meta.ts`
- Modify: `src/components/gm/EventLogPanel.tsx`

**Interfaces:**
- Consumes: `FactionDef` from `src/domain/types.ts`, `sanitizeFactions` from `src/domain/reputation.ts`.
- Produces: `updateFactions(factions: FactionDef[]): Promise<void>` in `src/services/firebase/meta.ts`.

- [ ] **Step 1: Update `src/services/firebase/meta.ts`**

Import `FactionDef` from `../../domain/types` and `sanitizeFactions` from `../../domain/reputation`.
Add `factions: []` to `DEFAULT_META`:
```ts
const DEFAULT_META: CampaignMetaDoc = {
  title: 'Позамежні світи',
  gmPinHash: null,
  referenceGuide: null,
  factions: [],
  updatedAt: 0,
};
```
Add `updateFactions` at the bottom of `src/services/firebase/meta.ts`:
```ts
export async function updateFactions(factions: FactionDef[]): Promise<void> {
  await updateCampaignMeta({
    title: 'Позамежні світи',
    factions: sanitizeFactions(factions),
  });
}
```

- [ ] **Step 2: Add `reputation_change` color to `src/components/gm/EventLogPanel.tsx`**

Update `EVENT_COLORS`:
```ts
const EVENT_COLORS: Record<GameEventType, string> = {
  hp_change: 'border-l-red-600',
  armor_change: 'border-l-amber-600',
  bits_change: 'border-l-yellow-600',
  xp_change: 'border-l-sky-600',
  injury_change: 'border-l-rose-700',
  level_up_confirm: 'border-l-emerald-700',
  gm_edit: 'border-l-[#1e4e5f]',
  quest_change: 'border-l-violet-700',
  reputation_change: 'border-l-teal-700',
};
```

- [ ] **Step 3: Typecheck and run existing tests**

Run: `npx tsc -b; npm test`
Expected: TypeScript builds with 0 errors and all tests pass.

---

### Task 3: Reusable UI Components (`ReputationScaleBar` & `FactionFormModal`)

**Files:**
- Create: `src/components/reputation/ReputationScaleBar.tsx`
- Create: `src/components/reputation/FactionFormModal.tsx`

**Interfaces:**
- Consumes: `FactionDef` (`types.ts`), `ReputationBounds`, `ReputationTierId`, `formatReputationScore`, `getReputationTier`, `REPUTATION_MAX` (`reputation.ts`).
- Produces:
  - `ReputationScaleBar({ value, bounds, compact? })`
  - `FactionFormModal({ isOpen, mode, initialFaction?, onSave, onClose })`

- [ ] **Step 1: Create `src/components/reputation/ReputationScaleBar.tsx`**

```tsx
import {
  formatReputationScore,
  getReputationTier,
  REPUTATION_MAX,
  type ReputationBounds,
  type ReputationTierId,
} from '../../domain/reputation';

interface ReputationScaleBarProps {
  value: number;
  bounds?: ReputationBounds;
  compact?: boolean;
}

const TIER_BADGE_STYLES: Record<ReputationTierId, string> = {
  hatred: 'border-red-900/50 bg-red-950/15 text-red-950',
  hostile: 'border-red-600/40 bg-red-100 text-red-900',
  distrust: 'border-orange-600/40 bg-orange-100 text-orange-950',
  neutral: 'border-[#1b1a17]/20 bg-[#f2e8d5] text-[#1b1a17]/80',
  friendly: 'border-teal-700/35 bg-teal-50 text-teal-900',
  respected: 'border-emerald-700/40 bg-emerald-100 text-emerald-950',
  admired: 'border-amber-600/60 bg-emerald-800 text-[#faf7f0]',
};

const TIER_BAR_FILL: Record<ReputationTierId, string> = {
  hatred: 'bg-red-900',
  hostile: 'bg-red-600',
  distrust: 'bg-orange-500',
  neutral: 'bg-stone-400',
  friendly: 'bg-teal-600',
  respected: 'bg-emerald-600',
  admired: 'bg-emerald-700',
};

export function ReputationScaleBar({
  value,
  bounds,
  compact = false,
}: ReputationScaleBarProps) {
  const tier = getReputationTier(value);
  const formatted = formatReputationScore(value);
  const percent = (Math.abs(value) / REPUTATION_MAX) * 50;
  const leftBlocked = (bounds?.min ?? -REPUTATION_MAX) >= 0;
  const rightBlocked = (bounds?.max ?? REPUTATION_MAX) <= 0;

  return (
    <div className={compact ? 'min-w-[160px] flex-1' : 'w-full'}>
      <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[11px]">
        <span className="font-bold text-[#1b1a17]">{formatted}</span>
        <span
          className={`rounded border px-1.5 py-0.5 text-[10px] font-bold leading-none ${TIER_BADGE_STYLES[tier.id]}`}
        >
          {tier.label}
        </span>
      </div>

      <div
        className="relative h-2.5 w-full overflow-hidden rounded-sm border border-[#1b1a17]/35 bg-[#f7f2e8]"
        aria-label={`Репутація ${formatted} (${tier.label})`}
      >
        {leftBlocked && (
          <div
            title="Обмежено рисою: не падає нижче 0"
            className="absolute inset-y-0 left-0 w-1/2 bg-[#1b1a17]/12"
            style={{
              backgroundImage:
                'repeating-linear-gradient(-45deg, transparent, transparent 3px, rgba(27,26,23,0.12) 3px, rgba(27,26,23,0.12) 6px)',
            }}
          />
        )}

        {rightBlocked && (
          <div
            title="Обмежено рисою: не піднімається вище 0"
            className="absolute inset-y-0 right-0 w-1/2 bg-[#1b1a17]/12"
            style={{
              backgroundImage:
                'repeating-linear-gradient(-45deg, transparent, transparent 3px, rgba(27,26,23,0.12) 3px, rgba(27,26,23,0.12) 6px)',
            }}
          />
        )}

        {value > 0 && (
          <div
            className={`absolute inset-y-0 left-1/2 ${TIER_BAR_FILL[tier.id]}`}
            style={{ width: `${percent}%` }}
          />
        )}

        {value < 0 && (
          <div
            className={`absolute inset-y-0 right-1/2 ${TIER_BAR_FILL[tier.id]}`}
            style={{ width: `${percent}%` }}
          />
        )}

        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-[#1b1a17]/75" />
      </div>

      {!compact && (
        <div className="mt-0.5 flex justify-between font-mono text-[9px] text-[#1b1a17]/50">
          <span>-10</span>
          <span>0</span>
          <span>+10</span>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Create `src/components/reputation/FactionFormModal.tsx`**

```tsx
import { useEffect, useState } from 'react';
import { EyeOff, Flag, X } from 'lucide-react';
import type { FactionDef } from '../../domain/types';

interface FactionFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialFaction?: FactionDef;
  onSave: (payload: {
    id?: string;
    name: string;
    description?: string;
    hiddenFromPlayers: boolean;
  }) => Promise<void>;
  onClose: () => void;
}

export function FactionFormModal({
  isOpen,
  mode,
  initialFaction,
  onSave,
  onClose,
}: FactionFormModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [hiddenFromPlayers, setHiddenFromPlayers] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialFaction) {
      setName(initialFaction.name);
      setDescription(initialFaction.description ?? '');
      setHiddenFromPlayers(Boolean(initialFaction.hiddenFromPlayers));
    } else {
      setName('');
      setDescription('');
      setHiddenFromPlayers(false);
    }
  }, [isOpen, mode, initialFaction]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      await onSave({
        id: initialFaction?.id,
        name: trimmed,
        description: description.trim() || undefined,
        hiddenFromPlayers,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#16232e]/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="paper-card w-full max-w-md overflow-hidden rounded-sm border-2 border-[#1b1a17] shadow-2xl">
        <div className="flex items-center justify-between border-b-2 border-[#1b1a17] bg-[#1e2629] px-4 py-3 text-[#faf7f0]">
          <h2 className="flex items-center gap-2 font-display text-base font-bold uppercase tracking-wider text-[#e8a317]">
            <Flag className="h-4 w-4" />
            {mode === 'create' ? 'Нова фракція' : 'Редагувати фракцію'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#faf7f0]/75 hover:bg-white/10 hover:text-white"
            aria-label="Закрити"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-4 font-mono text-xs">
          <div>
            <label className="mb-1 block font-bold uppercase tracking-wide text-[#1b1a17]">
              Назва фракції *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Напр.: Рада Гальціону, Дезертири, Іконокласти..."
              className="w-full rounded border-2 border-[#1b1a17]/40 bg-white px-3 py-2 text-sm text-[#1b1a17] outline-none focus:border-[#1e4e5f]"
            />
          </div>

          <div>
            <label className="mb-1 block font-bold uppercase tracking-wide text-[#1b1a17]">
              Короткий опис / примітка
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Хто вони або де їх зустріла партія (необов’язково)"
              className="w-full resize-none rounded border-2 border-[#1b1a17]/40 bg-white px-3 py-2 text-xs text-[#1b1a17] outline-none focus:border-[#1e4e5f]"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded border border-[#1b1a17]/20 bg-[#f2e8d5]/70 p-2.5">
            <input
              type="checkbox"
              checked={hiddenFromPlayers}
              onChange={(e) => setHiddenFromPlayers(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#1e4e5f]"
            />
            <div>
              <div className="flex items-center gap-1.5 font-bold text-[#1b1a17]">
                <EyeOff className="h-3.5 w-3.5 text-[#1e4e5f]" />
                Прихована від гравців
              </div>
              <p className="mt-0.5 text-[11px] text-[#1b1a17]/70">
                Фракцію бачитиме лише GM. Зручно вести облік, поки партія ще не знає про неї.
              </p>
            </div>
          </label>

          <div className="flex justify-end gap-2 border-t border-[#1b1a17]/15 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-[#1b1a17]/30 bg-white px-3.5 py-2 font-bold text-[#1b1a17] hover:bg-[#f2e8d5]"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="rounded border-2 border-[#1b1a17] bg-[#e8a317] px-4 py-2 font-display text-sm font-bold uppercase tracking-wider text-[#1b1a17] shadow hover:bg-[#f5b935] disabled:opacity-50"
            >
              {saving ? 'Збереження...' : mode === 'create' ? 'Створити' : 'Зберегти'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Typecheck**

Run: `npx tsc -b`
Expected: 0 errors.

---

### Task 4: GM Reputation Panel & Dashboard Tab Integration

**Files:**
- Create: `src/components/reputation/GmReputationPanel.tsx`
- Modify: `src/pages/GmDashboardPage.tsx`

**Interfaces:**
- Consumes: `ReputationScaleBar`, `REPUTATION_DELTAS`, `formatReputationDelta`, `getCharacterReputationBounds`, `getEffectiveReputation`, `isObliviousCharacter`, `getTraitName`, `resolveCharacterGender`.
- Produces: `GmReputationPanel` and updated `GmDashboardPage` props:
  - `factions: FactionDef[]`
  - `onCreateFaction: () => void`
  - `onEditFaction: (faction: FactionDef) => void`
  - `onToggleFactionVisibility: (faction: FactionDef) => void`
  - `onDeleteFaction: (faction: FactionDef) => void`
  - `onAdjustCharacterReputation: (character: CharacterDoc, faction: FactionDef, delta: number, reason?: string) => void`
  - `onAdjustPartyReputation: (faction: FactionDef, delta: number, reason?: string) => void`

- [ ] **Step 1: Create `src/components/reputation/GmReputationPanel.tsx`**

```tsx
import { useState } from 'react';
import { Eye, EyeOff, Flag, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { getTraitName, resolveCharacterGender } from '../../domain/constants';
import {
  formatReputationDelta,
  getCharacterReputationBounds,
  getEffectiveReputation,
  isObliviousCharacter,
  REPUTATION_DELTAS,
} from '../../domain/reputation';
import type { CharacterDoc, FactionDef } from '../../domain/types';
import { ReputationScaleBar } from './ReputationScaleBar';

interface GmReputationPanelProps {
  factions: FactionDef[];
  characters: CharacterDoc[];
  onCreateFaction: () => void;
  onEditFaction: (faction: FactionDef) => void;
  onToggleFactionVisibility: (faction: FactionDef) => void;
  onDeleteFaction: (faction: FactionDef) => void;
  onAdjustCharacterReputation: (
    character: CharacterDoc,
    faction: FactionDef,
    delta: number,
    reason?: string,
  ) => void;
  onAdjustPartyReputation: (
    faction: FactionDef,
    delta: number,
    reason?: string,
  ) => void;
}

export function GmReputationPanel({
  factions,
  characters,
  onCreateFaction,
  onEditFaction,
  onToggleFactionVisibility,
  onDeleteFaction,
  onAdjustCharacterReputation,
  onAdjustPartyReputation,
}: GmReputationPanelProps) {
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handlePartyDelta = (faction: FactionDef, delta: number) => {
    const reason = reasons[faction.id]?.trim() || undefined;
    onAdjustPartyReputation(faction, delta, reason);
    if (reason) {
      setReasons((prev) => ({ ...prev, [faction.id]: '' }));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-xs text-[#1b1a17]/75">
          Шкала від <strong className="text-red-900">-10</strong> (ненависть) до{' '}
          <strong className="text-emerald-900">+10</strong> (захоплення), крок{' '}
          <strong>0.5</strong>. Риси застосовуються автоматично.
        </p>
        <button
          type="button"
          onClick={onCreateFaction}
          className="inline-flex items-center gap-1.5 rounded border-2 border-[#1b1a17] bg-[#e8a317] px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#1b1a17] shadow-sm hover:bg-[#f5b935]"
        >
          <Plus className="h-3.5 w-3.5" />
          Нова фракція
        </button>
      </div>

      {factions.length === 0 ? (
        <div className="paper-card rounded border-2 border-dashed border-[#1b1a17]/35 p-8 text-center font-mono text-xs">
          <Flag className="mx-auto mb-2 h-7 w-7 text-[#1b1a17]/35" />
          <p className="font-bold text-[#1b1a17]">Фракцій ще немає</p>
          <p className="mt-1 text-[#1b1a17]/70">
            Додайте першу фракцію, з якою взаємодіє партія — для всіх персонажів репутація
            стартує з 0 (байдужість).
          </p>
          <button
            type="button"
            onClick={onCreateFaction}
            className="mt-4 inline-flex items-center gap-1.5 rounded border-2 border-[#1b1a17] bg-[#1e2629] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#e8a317] shadow hover:bg-[#2a363b]"
          >
            <Plus className="h-3.5 w-3.5" />
            Створити першу фракцію
          </button>
        </div>
      ) : (
        factions.map((faction) => {
          const isHidden = Boolean(faction.hiddenFromPlayers);
          const isConfirmingDelete = confirmDeleteId === faction.id;

          return (
            <section
              key={faction.id}
              className="paper-card overflow-hidden rounded-sm border-2 border-[#1b1a17] shadow-md"
            >
              {/* Faction header */}
              <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-[#1b1a17]/15 bg-[#f2e8d5]/85 px-3.5 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-[#1b1a17]">
                      {faction.name}
                    </h3>
                    {isHidden && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#1e4e5f]/40 bg-[#1e4e5f]/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#1e4e5f]">
                        <EyeOff className="h-3 w-3" />
                        Приховано від гравців
                      </span>
                    )}
                  </div>
                  {faction.description && (
                    <p className="mt-0.5 font-mono text-xs text-[#1b1a17]/75">
                      {faction.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 font-mono text-[11px]">
                  <button
                    type="button"
                    onClick={() => onToggleFactionVisibility(faction)}
                    title={isHidden ? 'Показати гравцям' : 'Приховати від гравців'}
                    className="inline-flex items-center gap-1 rounded border border-[#1b1a17]/25 bg-white px-2 py-1 font-bold text-[#1b1a17] hover:bg-[#faf7f0]"
                  >
                    {isHidden ? (
                      <>
                        <Eye className="h-3.5 w-3.5 text-[#1e4e5f]" />
                        <span className="hidden sm:inline">Показати</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5 text-[#1b1a17]/65" />
                        <span className="hidden sm:inline">Сховати</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditFaction(faction)}
                    title="Редагувати фракцію"
                    className="rounded border border-[#1b1a17]/25 bg-white p-1.5 text-[#1b1a17] hover:bg-[#faf7f0]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {isConfirmingDelete ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteFaction(faction);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded border border-red-800 bg-red-700 px-2 py-1 font-bold text-white hover:bg-red-800"
                      >
                        Видалити
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded border border-[#1b1a17]/25 bg-white px-2 py-1 font-bold text-[#1b1a17]"
                      >
                        Ні
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(faction.id)}
                      title="Видалити фракцію"
                      className="rounded border border-red-700/30 bg-white p-1.5 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Party-wide quick actions */}
              {characters.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 border-b border-[#1b1a17]/15 bg-[#faf7f0]/80 px-3.5 py-2 font-mono text-xs">
                  <span className="inline-flex items-center gap-1 font-bold text-[#1e4e5f]">
                    <Users className="h-3.5 w-3.5" />
                    Всій партії:
                  </span>
                  <div className="flex items-center gap-1">
                    {REPUTATION_DELTAS.map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => handlePartyDelta(faction, delta)}
                        className={`rounded border px-2 py-1 text-[11px] font-bold ${
                          delta < 0
                            ? 'border-red-700/35 bg-red-50 text-red-900 hover:bg-red-100'
                            : 'border-emerald-700/35 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                        }`}
                      >
                        {formatReputationDelta(delta)}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={reasons[faction.id] ?? ''}
                    onChange={(e) =>
                      setReasons((prev) => ({ ...prev, [faction.id]: e.target.value }))
                    }
                    placeholder="Причина для логу (необов’язково)"
                    className="min-w-[180px] flex-1 rounded border border-[#1b1a17]/25 bg-white px-2.5 py-1 text-[11px] text-[#1b1a17] outline-none focus:border-[#1e4e5f]"
                  />
                </div>
              )}

              {/* Per-character rows */}
              {characters.length === 0 ? (
                <p className="p-3.5 font-mono text-xs italic text-[#1b1a17]/60">
                  Персонажів у партії ще немає.
                </p>
              ) : (
                <div className="divide-y divide-[#1b1a17]/10">
                  {characters.map((char) => {
                    const gender = resolveCharacterGender(char);
                    const bounds = getCharacterReputationBounds(char.traitIds);
                    const value = getEffectiveReputation(char, faction.id);
                    const oblivious = isObliviousCharacter(char);
                    const reason = reasons[faction.id]?.trim() || undefined;

                    return (
                      <div
                        key={char.id}
                        className="flex flex-col gap-2 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-[150px] sm:w-48">
                          <div className="font-mono text-xs font-bold text-[#1b1a17]">
                            {char.name}
                          </div>
                          {(bounds.limitedBy.length > 0 || oblivious) && (
                            <div className="mt-0.5 flex flex-wrap gap-1 font-mono text-[9px] font-bold">
                              {bounds.limitedBy.includes('shrewd') && (
                                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-900">
                                  {getTraitName('shrewd', gender)} ≥0
                                </span>
                              )}
                              {bounds.limitedBy.includes('loudmouth') && (
                                <span className="rounded bg-red-100 px-1.5 py-0.5 text-red-900">
                                  {getTraitName('loudmouth', gender)} ≤0
                                </span>
                              )}
                              {oblivious && (
                                <span className="rounded bg-stone-200 px-1.5 py-0.5 text-stone-800">
                                  {getTraitName('oblivious', gender)} · не бачить
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <ReputationScaleBar value={value} bounds={bounds} compact />

                        <div className="flex shrink-0 items-center gap-1 font-mono">
                          {REPUTATION_DELTAS.map((delta) => {
                            const disabled =
                              (delta < 0 && value <= bounds.min) ||
                              (delta > 0 && value >= bounds.max);
                            return (
                              <button
                                key={delta}
                                type="button"
                                disabled={disabled}
                                onClick={() =>
                                  onAdjustCharacterReputation(char, faction, delta, reason)
                                }
                                className={`rounded border px-2 py-1 text-[11px] font-bold disabled:cursor-not-allowed disabled:opacity-35 ${
                                  delta < 0
                                    ? 'border-red-700/35 bg-white text-red-900 hover:bg-red-50'
                                    : 'border-emerald-700/35 bg-white text-emerald-900 hover:bg-emerald-50'
                                }`}
                              >
                                {formatReputationDelta(delta)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}
```

- [ ] **Step 2: Integrate the `Репутація` tab into `src/pages/GmDashboardPage.tsx`**

Modify `src/pages/GmDashboardPage.tsx`:
1. Import `Flag` from `lucide-react`, `GmReputationPanel` from `../components/reputation/GmReputationPanel`, and `FactionDef` from `../domain/types`.
2. Update `type GmMainTab = 'party' | 'quests' | 'reputation';`.
3. Add reputation props to `GmDashboardPageProps`:
```ts
  factions: FactionDef[];
  onCreateFaction: () => void;
  onEditFaction: (faction: FactionDef) => void;
  onToggleFactionVisibility: (faction: FactionDef) => void;
  onDeleteFaction: (faction: FactionDef) => void;
  onAdjustCharacterReputation: (
    character: CharacterDoc,
    faction: FactionDef,
    delta: number,
    reason?: string,
  ) => void;
  onAdjustPartyReputation: (
    faction: FactionDef,
    delta: number,
    reason?: string,
  ) => void;
```
4. Add the 3rd tab button inside the tab bar right after `Квести`:
```tsx
            <button
              type="button"
              onClick={() => setActiveTab('reputation')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 transition ${
                activeTab === 'reputation'
                  ? 'bg-[#1e2629] text-[#e8a317] shadow-sm'
                  : 'text-[#1b1a17]/80 hover:bg-white/70'
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              Репутація ({factions.length})
            </button>
```
5. Render `<GmReputationPanel ... />` when `activeTab === 'reputation'` right before the `activeTab === 'quests'` ternary branch.

- [ ] **Step 3: Typecheck**

Run: `npx tsc -b`
Expected: `App.tsx` may report missing props on `GmDashboardPage` until Task 6 (or check `GmReputationPanel.tsx` and `GmDashboardPage.tsx` have zero internal errors).

---

### Task 5: Character Sheet Reputation Panel, Mobile Tab & Player Toast

**Files:**
- Create: `src/components/reputation/CharacterReputationPanel.tsx`
- Modify: `src/pages/CharacterSheetPage.tsx`

**Interfaces:**
- Consumes: `ReputationScaleBar`, `REPUTATION_DELTAS`, `canCharacterSeeReputation`, `formatReputationDelta`, `getCharacterReputationBounds`, `getEffectiveReputation`, `getVisibleFactions`, `isObliviousCharacter`, `getTraitName`, `resolveCharacterGender`.
- Produces: `CharacterReputationPanel` and updated `CharacterSheetPage` props:
  - `factions: readonly FactionDef[]`
  - `onAdjustReputation?: (character: CharacterDoc, faction: FactionDef, delta: number) => void`

- [ ] **Step 1: Create `src/components/reputation/CharacterReputationPanel.tsx`**

```tsx
import { EyeOff, Flag } from 'lucide-react';
import { getTraitName, resolveCharacterGender } from '../../domain/constants';
import {
  canCharacterSeeReputation,
  formatReputationDelta,
  getCharacterReputationBounds,
  getEffectiveReputation,
  getVisibleFactions,
  isObliviousCharacter,
  REPUTATION_DELTAS,
} from '../../domain/reputation';
import type { CharacterDoc, FactionDef } from '../../domain/types';
import { ReputationScaleBar } from './ReputationScaleBar';

interface CharacterReputationPanelProps {
  character: CharacterDoc;
  factions: readonly FactionDef[];
  isGm: boolean;
  onAdjustReputation?: (
    character: CharacterDoc,
    faction: FactionDef,
    delta: number,
  ) => void;
}

export function CharacterReputationPanel({
  character,
  factions,
  isGm,
  onAdjustReputation,
}: CharacterReputationPanelProps) {
  const mode = isGm ? 'gm' : 'player';
  const visibleFactions = getVisibleFactions(factions, mode);
  const canSee = canCharacterSeeReputation(character, mode);
  const oblivious = isObliviousCharacter(character);
  const gender = resolveCharacterGender(character);
  const bounds = getCharacterReputationBounds(character.traitIds);

  if (!isGm && visibleFactions.length === 0) {
    return null;
  }

  return (
    <section className="paper-card overflow-hidden rounded-sm border-2 border-[#16232e] shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#16232e] bg-[#1e2629] px-4 py-2.5 text-[#faf7f0]">
        <div className="flex items-center gap-2">
          <Flag className="h-4 w-4 text-[#e8a317]" />
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#e8a317]">
            Відносини з фракціями
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
          {bounds.limitedBy.includes('shrewd') && (
            <span className="rounded bg-emerald-800/80 px-2 py-0.5 font-bold text-emerald-100">
              {getTraitName('shrewd', gender)}: не нижче 0
            </span>
          )}
          {bounds.limitedBy.includes('loudmouth') && (
            <span className="rounded bg-red-900/80 px-2 py-0.5 font-bold text-red-100">
              {getTraitName('loudmouth', gender)}: не вище 0
            </span>
          )}
          {isGm && oblivious && (
            <span className="inline-flex items-center gap-1 rounded bg-amber-500/25 px-2 py-0.5 font-bold text-[#e8a317]">
              <EyeOff className="h-3 w-3" />
              Приховано від гравця ({getTraitName('oblivious', gender)})
            </span>
          )}
        </div>
      </div>

      {!canSee ? (
        <div className="flex items-start gap-3 bg-[#f7f2e8]/90 p-4 font-mono text-xs text-[#16232e]">
          <EyeOff className="mt-0.5 h-5 w-5 shrink-0 text-[#1e4e5f]" />
          <div>
            <p className="font-bold text-[#16232e]">
              Риса «{getTraitName('oblivious', gender)}»
            </p>
            <p className="mt-1 leading-relaxed text-[#16232e]/75">
              Ви не здатні точно оцінити, як фракції ставляться до вас і як ваші вчинки
              впливають на репутацію.
            </p>
          </div>
        </div>
      ) : visibleFactions.length === 0 ? (
        <p className="p-4 font-mono text-xs italic text-[#16232e]/65">
          Фракцій ще немає — створіть їх у вкладці «Репутація» на панелі Ведучого (GM).
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2">
          {visibleFactions.map((faction) => {
            const value = getEffectiveReputation(character, faction.id);
            return (
              <div
                key={faction.id}
                className="rounded border border-[#16232e]/20 bg-white/75 p-3"
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="font-display text-sm font-bold text-[#16232e]">
                        {faction.name}
                      </h3>
                      {isGm && faction.hiddenFromPlayers && (
                        <span className="inline-flex items-center gap-1 rounded border border-[#1e4e5f]/35 bg-[#1e4e5f]/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#1e4e5f]">
                          <EyeOff className="h-2.5 w-2.5" />
                          Приховано
                        </span>
                      )}
                    </div>
                    {faction.description && (
                      <p className="mt-0.5 font-mono text-[11px] text-[#16232e]/70">
                        {faction.description}
                      </p>
                    )}
                  </div>

                  {isGm && onAdjustReputation && (
                    <div className="flex shrink-0 items-center gap-1 font-mono">
                      {REPUTATION_DELTAS.map((delta) => {
                        const disabled =
                          (delta < 0 && value <= bounds.min) ||
                          (delta > 0 && value >= bounds.max);
                        return (
                          <button
                            key={delta}
                            type="button"
                            disabled={disabled}
                            onClick={() => onAdjustReputation(character, faction, delta)}
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-bold disabled:cursor-not-allowed disabled:opacity-35 ${
                              delta < 0
                                ? 'border-red-700/35 bg-white text-red-900 hover:bg-red-50'
                                : 'border-emerald-700/35 bg-white text-emerald-900 hover:bg-emerald-50'
                            }`}
                          >
                            {formatReputationDelta(delta)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <ReputationScaleBar value={value} bounds={bounds} />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
```

- [ ] **Step 2: Wire `CharacterReputationPanel`, mobile tab, and player toast into `src/pages/CharacterSheetPage.tsx`**

Modify `src/pages/CharacterSheetPage.tsx`:
1. Import `CharacterReputationPanel` from `../components/reputation/CharacterReputationPanel`, `FactionDef` from `../domain/types`, and helpers `canCharacterSeeReputation`, `formatReputationDelta`, `getEffectiveReputation`, `getReputationTier`, `getVisibleFactions` from `../domain/reputation`.
2. Add props to `CharacterSheetPageProps`:
```ts
  factions: readonly FactionDef[];
  onAdjustReputation?: (
    character: CharacterDoc,
    faction: FactionDef,
    delta: number,
  ) => void;
```
3. Extend `MobileTab`:
```ts
type MobileTab = 'profile' | 'skills' | 'quests' | 'inventory' | 'reputation';
```
4. Compute `visiblePlayerFactions = useMemo(() => getVisibleFactions(factions, 'player'), [factions])` and `showReputationSection = isGm || visiblePlayerFactions.length > 0`.
5. Add fallback effect so if `mobileTab === 'reputation'` and `!showReputationSection`, reset `setMobileTab('profile')`.
6. Add `seenReputationRef = useRef<Record<string, number> | null>(null)` (reset to `null` when `character.id` changes) and an effect watching `visiblePlayerFactions`, `character.reputation`, `character.traitIds`, `isGm`, `onNotify`:
   - If `isGm || !onNotify || !canCharacterSeeReputation(character, 'player')`, keep `seenReputationRef.current = null` and return.
   - Build current map `{ [f.id]: getEffectiveReputation(character, f.id) }` for `visiblePlayerFactions`.
   - On first run (`seenReputationRef.current === null`), store snapshot without notifying.
   - On subsequent updates, collect entries where `prev[f.id] !== undefined && curr[f.id] !== prev[f.id]`, update ref, and notify:
     - 1 change: `Репутація «${changed[0].faction.name}»: ${formatReputationDelta(changed[0].delta)} (${getReputationTier(changed[0].next).label})`
     - >1 changes: `Оновлено репутацію з фракціями (${changed.length})`
7. In mobile tabs grid: when `showReputationSection`, use `grid-cols-5` and include `['reputation', 'Фракції']`; otherwise `grid-cols-4`.
8. Hide `<article className="a4-sheet ...">` when `mobileTab === 'inventory' || mobileTab === 'quests' || mobileTab === 'reputation'`.
9. Render **APPENDIX SHEET №3: Faction Reputation** right below Appendix №2 (`CharacterQuestsPanel`):
```tsx
            {showReputationSection && (
                <div
                    className={`${
                        mobileTab === 'reputation' ? 'block' : 'hidden lg:block'
                    } mt-5`}>
                    <CharacterReputationPanel
                        character={character}
                        factions={factions}
                        isGm={isGm}
                        onAdjustReputation={onAdjustReputation}
                    />
                </div>
            )}
```

---

### Task 6: Wire Everything in `App.tsx` and Run Full Verification

**Files:**
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `FactionFormModal`, `updateFactions`, `applyReputationDelta`, `createFaction`, `deleteFactionFromList`, `formatReputationDelta`, `formatReputationScore`, `removeFactionKeyFromReputation`, `updateFactionInList`.

- [ ] **Step 1: Add faction state and handlers in `src/App.tsx`**

1. Add imports:
   - `FactionFormModal` from `./components/reputation/FactionFormModal`
   - `applyReputationDelta`, `createFaction`, `deleteFactionFromList`, `formatReputationDelta`, `formatReputationScore`, `removeFactionKeyFromReputation`, `updateFactionInList` from `./domain/reputation`
   - `FactionDef` from `./domain/types`
   - `updateFactions` from `./services/firebase/meta`
2. Add modal state:
```ts
  const [factionFormState, setFactionFormState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    faction?: FactionDef;
  }>({ isOpen: false, mode: 'create' });
```
3. Derive `const factions = meta.factions ?? [];`.
4. Add handlers:
```ts
  const handleSaveFaction = async (payload: {
    id?: string;
    name: string;
    description?: string;
    hiddenFromPlayers: boolean;
  }) => {
    if (payload.id) {
      const next = updateFactionInList(factions, payload.id, {
        name: payload.name,
        description: payload.description,
        hiddenFromPlayers: payload.hiddenFromPlayers,
      });
      await updateFactions(next);
      showToast(`Оновлено фракцію: ${payload.name}`);
    } else {
      const created = createFaction({
        name: payload.name,
        description: payload.description,
        hiddenFromPlayers: payload.hiddenFromPlayers,
      });
      await updateFactions([...factions, created]);
      showToast(`Створено фракцію: ${created.name}`);
    }
  };

  const handleToggleFactionVisibility = async (faction: FactionDef) => {
    const nextHidden = !faction.hiddenFromPlayers;
    const next = updateFactionInList(factions, faction.id, {
      hiddenFromPlayers: nextHidden,
    });
    await updateFactions(next);
    showToast(
      nextHidden
        ? `Фракцію «${faction.name}» приховано від гравців`
        : `Фракцію «${faction.name}» відкрито для гравців`,
    );
  };

  const handleDeleteFaction = async (faction: FactionDef) => {
    const nextFactions = deleteFactionFromList(factions, faction.id);
    await updateFactions(nextFactions);
    const affectedChars = characters.filter(
      (c) => c.reputation && faction.id in c.reputation,
    );
    await Promise.all(
      affectedChars.map((c) =>
        patchCharacter(c.id, {
          reputation: removeFactionKeyFromReputation(c.reputation, faction.id),
        }),
      ),
    );
    await logGameEvent({
      characterId: 'party',
      characterName: 'Партія',
      actor: 'gm',
      type: 'gm_edit',
      summary: `GM видалив фракцію «${faction.name}»`,
    });
    showToast(`Видалено фракцію: ${faction.name}`);
  };

  const handleAdjustCharacterReputation = async (
    character: CharacterDoc,
    faction: FactionDef,
    delta: number,
    reason?: string,
  ) => {
    const res = applyReputationDelta(character, faction.id, delta);
    if (res.next === res.previous) {
      if (res.clampedByTrait) {
        showToast(`${character.name}: досягнуто межі риси`);
      }
      return;
    }
    await patchCharacter(character.id, {
      reputation: {
        ...(character.reputation ?? {}),
        [faction.id]: res.next,
      },
    });
    const reasonSuffix = reason ? ` • ${reason}` : '';
    await logGameEvent({
      characterId: character.id,
      characterName: character.name,
      actor: 'gm',
      type: 'reputation_change',
      summary: `Репутація «${faction.name}»: ${formatReputationScore(res.previous)} → ${formatReputationScore(res.next)} (${formatReputationDelta(res.appliedDelta)})${reasonSuffix}`,
    });
  };

  const handleAdjustPartyReputation = async (
    faction: FactionDef,
    delta: number,
    reason?: string,
  ) => {
    const updates = characters
      .map((char) => ({
        char,
        res: applyReputationDelta(char, faction.id, delta),
      }))
      .filter((item) => item.res.next !== item.res.previous);

    if (updates.length === 0) {
      showToast(`Репутацію «${faction.name}» не змінено (досягнуто межі)`);
      return;
    }

    await Promise.all(
      updates.map(({ char, res }) =>
        patchCharacter(char.id, {
          reputation: {
            ...(char.reputation ?? {}),
            [faction.id]: res.next,
          },
        }),
      ),
    );

    const clampedNames = characters
      .filter((char) => {
        const res = applyReputationDelta(char, faction.id, delta);
        return res.clampedByTrait !== null;
      })
      .map((c) => c.name);

    const reasonSuffix = reason ? ` • ${reason}` : '';
    const clampedSuffix =
      clampedNames.length > 0 ? ` (обмежено рисою: ${clampedNames.join(', ')})` : '';

    await logGameEvent({
      characterId: 'party',
      characterName: 'Партія',
      actor: 'gm',
      type: 'reputation_change',
      summary: `Репутація «${faction.name}» для партії (${formatReputationDelta(delta)})${reasonSuffix}${clampedSuffix}`,
    });
    showToast(`Репутація «${faction.name}»: ${formatReputationDelta(delta)} для партії`);
  };
```
5. Pass `factions` to `CharacterSheetPage` (both player and GM renders), pass `onAdjustReputation={handleAdjustCharacterReputation}` to GM `CharacterSheetPage`, pass all faction/reputation props to `GmDashboardPage`, and render `<FactionFormModal ... />` when `role === 'gm'`.

- [ ] **Step 2: Run all tests and production build**

Run: `npm test; if ($LASTEXITCODE -eq 0) { npm run build }`
Expected:
- All Vitest suites pass (7 test files, 39/39 tests passed).
- `tsc -b && vite build` succeeds cleanly with 0 TypeScript or Vite errors.
