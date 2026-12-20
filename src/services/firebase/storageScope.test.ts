import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyMainSkills, createEmptySubSkills } from '../../domain/rules';
import type { CampaignMetaDoc, CharacterDoc, QuestDoc } from '../../domain/types';

vi.mock('./config', () => ({
  auth: null,
  db: null,
  isFirebaseConfigured: false,
  PARTY_EMAIL: 'party@outer-worlds.local',
  DEV_EMAIL: 'dev@outer-worlds.local',
}));

import {
  saveCharacter,
  subscribeCharacters,
} from './characters';
import { resetDevSandbox, syncProdDataToDevSandbox } from './devSandbox';
import { subscribeCampaignMeta, updateCampaignMeta } from './meta';
import { saveQuest, subscribeQuests } from './quests';
import {
  isDevSandboxEnabled,
  MANAGED_COLLECTIONS,
  resolveStorageScope,
  resolveStoreTarget,
  setDevSandboxEnabled,
} from './storageScope';

function makeChar(id: string, name: string): CharacterDoc {
  return {
    id,
    name,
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
    bits: 100,
    injuries: [],
    inventory: '',
    notes: '',
    lockedMainSkills: createEmptyMainSkills(),
    lockedSubSkills: createEmptySubSkills(),
    blockedMainSkills: [],
    createdAt: 1,
    updatedAt: 1,
  };
}

function makeQuest(id: string, title: string): QuestDoc {
  return {
    id,
    title,
    description: '',
    scope: 'party',
    assigneeIds: [],
    category: 'main',
    status: 'active',
    objectives: [],
    createdAt: 1,
    updatedAt: 1,
  };
}

describe('storageScope and full DEV sandbox isolation', () => {
  beforeEach(() => {
    localStorage.clear();
    setDevSandboxEnabled(true);
  });

  it('switches default scope between dev sandbox and prod via setDevSandboxEnabled', () => {
    localStorage.setItem('ow_local_auth_v1', 'dev');
    expect(isDevSandboxEnabled()).toBe(true);
    expect(resolveStorageScope()).toBe('dev');

    setDevSandboxEnabled(false);
    expect(isDevSandboxEnabled()).toBe(false);
    expect(resolveStorageScope()).toBe('prod');

    // Explicit options still take precedence
    expect(resolveStorageScope({ isDev: true })).toBe('dev');
    setDevSandboxEnabled(true);
  });

  it('resolves prod and dev targets consistently for current and future collections', () => {
    for (const name of MANAGED_COLLECTIONS) {
      const prod = resolveStoreTarget(name, { isDev: false });
      const dev = resolveStoreTarget(name, { isDev: true });
      expect(prod.scope).toBe('prod');
      expect(prod.collectionName).toBe(name);
      expect(dev.scope).toBe('dev');
      expect(dev.collectionName).toBe(`dev_${name}`);
      expect(dev.localKey).not.toBe(prod.localKey);
      expect(dev.localEvent).not.toBe(prod.localEvent);
    }

    // Future feature scaling check (e.g. 'npc_roster')
    expect(resolveStoreTarget('npc_roster', { isDev: true })).toEqual({
      scope: 'dev',
      collectionName: 'dev_npc_roster',
      localKey: 'ow_local_dev_npc_roster_v1',
      localEvent: 'ow-local-dev-npc-roster-change',
    });
  });

  it('completely isolates quests, characters, and meta between prod and dev scopes', async () => {
    let prodQuests: QuestDoc[] = [];
    let devQuests: QuestDoc[] = [];
    let prodMeta: CampaignMetaDoc | null = null;
    let devMeta: CampaignMetaDoc | null = null;

    const unsubProdQ = subscribeQuests((q) => {
      prodQuests = q;
    }, undefined, { isDev: false });
    const unsubDevQ = subscribeQuests((q) => {
      devQuests = q;
    }, undefined, { isDev: true });
    const unsubProdM = subscribeCampaignMeta((m) => {
      prodMeta = m;
    }, { isDev: false });
    const unsubDevM = subscribeCampaignMeta((m) => {
      devMeta = m;
    }, { isDev: true });

    await saveQuest(makeQuest('q-gm', 'Секретний квест GM'), { isDev: false });
    await saveQuest(makeQuest('q-dev', 'Тестовий квест DEV'), { isDev: true });

    expect(prodQuests.map((q) => q.id)).toEqual(['q-gm']);
    expect(devQuests.map((q) => q.id)).toEqual(['q-dev']);

    await updateCampaignMeta(
      {
        title: 'Позамежні світи',
        gmPinHash: 'secret-pin-hash',
        factions: [
          {
            id: 'fac-prod',
            name: 'Рада',
            hiddenFromPlayers: false,
            createdAt: 1,
            updatedAt: 1,
          },
        ],
      },
      { isDev: false },
    );
    await updateCampaignMeta(
      {
        title: 'Позамежні світи',
        factions: [
          {
            id: 'fac-dev',
            name: 'Тест-фракція',
            hiddenFromPlayers: false,
            createdAt: 2,
            updatedAt: 2,
          },
        ],
      },
      { isDev: true },
    );

    expect(prodMeta!.factions?.map((f) => f.id)).toEqual(['fac-prod']);
    expect(devMeta!.factions?.map((f) => f.id)).toEqual(['fac-dev']);

    unsubProdQ();
    unsubDevQ();
    unsubProdM();
    unsubDevM();
  });

  it('copies characters and meta (without GM PIN or quests) from prod to DEV and resets DEV cleanly', async () => {
    await saveCharacter(makeChar('prod-hero', 'Бойовий Герой'), { isDev: false });
    await saveQuest(makeQuest('prod-secret', 'Секретний сюжет'), { isDev: false });
    await updateCampaignMeta(
      {
        title: 'Позамежні світи',
        gmPinHash: 'real-pin-hash',
        factions: [
          {
            id: 'fac-1',
            name: 'Гефест',
            hiddenFromPlayers: false,
            createdAt: 1,
            updatedAt: 1,
          },
        ],
      },
      { isDev: false },
    );

    const syncRes = await syncProdDataToDevSandbox({ isDev: true });
    expect(syncRes.charactersCopied).toBeGreaterThanOrEqual(1);
    expect(syncRes.metaCopied).toBe(true);

    let devChars: CharacterDoc[] = [];
    let devQuests: QuestDoc[] = [];
    let devMeta: CampaignMetaDoc | null = null;

    const unsubC = subscribeCharacters((c) => {
      devChars = c;
    }, undefined, { isDev: true });
    const unsubQ = subscribeQuests((q) => {
      devQuests = q;
    }, undefined, { isDev: true });
    const unsubM = subscribeCampaignMeta((m) => {
      devMeta = m;
    }, { isDev: true });

    expect(devChars.some((c) => c.id === 'prod-hero')).toBe(true);
    expect(devQuests).toHaveLength(0); // GM quests NEVER copied!
    expect(devMeta!.gmPinHash).toBeNull(); // GM PIN NEVER copied!
    expect(devMeta!.factions?.map((f) => f.id)).toEqual(['fac-1']);

    await saveQuest(makeQuest('dev-temp', 'Тимчасовий квест'), { isDev: true });
    expect(devQuests).toHaveLength(1);

    await resetDevSandbox({ isDev: true });
    expect(devQuests).toHaveLength(0);
    expect(devMeta!.factions).toEqual([]);

    // Production data remains completely untouched
    let prodQuests: QuestDoc[] = [];
    const unsubProdQ = subscribeQuests((q) => {
      prodQuests = q;
    }, undefined, { isDev: false });
    expect(prodQuests.map((q) => q.id)).toEqual(['prod-secret']);

    unsubC();
    unsubQ();
    unsubM();
    unsubProdQ();
  });
});
