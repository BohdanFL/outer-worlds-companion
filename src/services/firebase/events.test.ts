import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameEventDoc, ReputationEventDoc } from '../../domain/types';

vi.mock('./config', () => ({
  auth: null,
  db: null,
  isFirebaseConfigured: false,
  PARTY_EMAIL: 'party@outer-worlds.local',
  DEV_EMAIL: 'dev@outer-worlds.local',
}));

import {
  clearDevGameEvents,
  logGameEvent,
  resolveGameEventsTarget,
  subscribeGameEvents,
} from './events';
import {
  clearDevReputationEvents,
  deleteReputationEvent,
  logReputationEvent,
  resolveReputationEventsTarget,
  subscribeReputationEvents,
  updateReputationEventReason,
} from './reputationEvents';

describe('DEV vs standard event collections isolation', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('routes standard and DEV game events to separate collections and storage keys', () => {
    expect(resolveGameEventsTarget(false)).toEqual({
      scope: 'prod',
      collectionName: 'events',
      localKey: 'ow_local_events_v1',
      localEvent: 'ow-local-events-change',
    });
    expect(resolveGameEventsTarget(true)).toEqual({
      scope: 'dev',
      collectionName: 'dev_events',
      localKey: 'ow_local_dev_events_v1',
      localEvent: 'ow-local-dev-events-change',
    });
  });

  it('routes standard and DEV reputation events to separate collections and storage keys', () => {
    expect(resolveReputationEventsTarget(false)).toEqual({
      scope: 'prod',
      collectionName: 'reputation_events',
      localKey: 'ow_local_reputation_events_v1',
      localEvent: 'ow-local-reputation-events-change',
    });
    expect(resolveReputationEventsTarget(true)).toEqual({
      scope: 'dev',
      collectionName: 'dev_reputation_events',
      localKey: 'ow_local_dev_reputation_events_v1',
      localEvent: 'ow-local-dev-reputation-events-change',
    });
  });

  it('isolates DEV game events from standard game events and only clears DEV on clearDevGameEvents', async () => {
    let prodEvents: GameEventDoc[] = [];
    let devEvents: GameEventDoc[] = [];

    const unsubProd = subscribeGameEvents((list) => {
      prodEvents = list;
    }, undefined, { isDev: false });
    const unsubDev = subscribeGameEvents((list) => {
      devEvents = list;
    }, undefined, { isDev: true });

    await logGameEvent(
      {
        characterId: 'c1',
        characterName: 'Гріша',
        actor: 'player',
        type: 'hp_change',
        summary: 'Бойова зміна ОЗ',
      },
      { isDev: false },
    );

    await logGameEvent(
      {
        characterId: 'c1',
        characterName: 'Гріша',
        actor: 'gm',
        type: 'gm_edit',
        summary: 'Тест у DEV',
      },
      { isDev: true },
    );

    expect(prodEvents).toHaveLength(1);
    expect(prodEvents[0].summary).toBe('Бойова зміна ОЗ');
    expect(devEvents).toHaveLength(1);
    expect(devEvents[0].summary).toBe('Тест у DEV');

    // Calling clearDevGameEvents with isDev: false is a no-op
    await clearDevGameEvents({ isDev: false });
    expect(prodEvents).toHaveLength(1);
    expect(devEvents).toHaveLength(1);

    // Clearing DEV log never affects production log
    await clearDevGameEvents({ isDev: true });
    expect(devEvents).toHaveLength(0);
    expect(prodEvents).toHaveLength(1);

    unsubProd();
    unsubDev();
  });

  it('isolates DEV reputation events from standard reputation events', async () => {
    let prodRep: ReputationEventDoc[] = [];
    let devRep: ReputationEventDoc[] = [];

    const unsubProd = subscribeReputationEvents((list) => {
      prodRep = list;
    }, undefined, { isDev: false });
    const unsubDev = subscribeReputationEvents((list) => {
      devRep = list;
    }, undefined, { isDev: true });

    await logReputationEvent(
      {
        factionId: 'f1',
        factionName: 'Гефест',
        scope: 'character',
        characterId: 'c1',
        characterName: 'Волтер',
        delta: 1,
        previous: 0,
        next: 1,
        reason: 'Ігрова причина',
      },
      { isDev: false },
    );

    await logReputationEvent(
      {
        factionId: 'f1',
        factionName: 'Гефест',
        scope: 'character',
        characterId: 'c1',
        characterName: 'Волтер',
        delta: -0.5,
        previous: 1,
        next: 0.5,
        reason: 'Тестова причина',
      },
      { isDev: true },
    );

    expect(prodRep).toHaveLength(1);
    expect(devRep).toHaveLength(1);
    expect(prodRep[0].reason).toBe('Ігрова причина');
    expect(devRep[0].reason).toBe('Тестова причина');

    await updateReputationEventReason(devRep[0].id, 'Оновлено в DEV', { isDev: true });
    expect(devRep[0].reason).toBe('Оновлено в DEV');
    expect(prodRep[0].reason).toBe('Ігрова причина');

    await deleteReputationEvent(devRep[0].id, { isDev: true });
    expect(devRep).toHaveLength(0);
    expect(prodRep).toHaveLength(1);

    await logReputationEvent(
      {
        factionId: 'f1',
        factionName: 'Гефест',
        scope: 'party',
        characterId: 'party',
        characterName: 'Уся партія',
        delta: 0.5,
      },
      { isDev: true },
    );
    expect(devRep).toHaveLength(1);

    await clearDevReputationEvents({ isDev: true });
    expect(devRep).toHaveLength(0);
    expect(prodRep).toHaveLength(1);

    unsubProd();
    unsubDev();
  });
});
