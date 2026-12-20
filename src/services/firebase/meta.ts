import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { sanitizeLevelSystem } from '../../domain/levelSystem';
import { sanitizeFactions } from '../../domain/reputation';
import type {
  CampaignMetaDoc,
  FactionDef,
  LevelSystemConfig,
  ReferenceGuideDoc,
} from '../../domain/types';
import { db, isFirebaseConfigured } from './config';
import {
  resolveStoreTarget,
  type StoreScopeOptions,
  type StoreTarget,
} from './storageScope';

const DEFAULT_META: CampaignMetaDoc = {
  title: 'Позамежні світи',
  gmPinHash: null,
  referenceGuide: null,
  factions: [],
  levelSystem: null,
  updatedAt: 0,
};

function readLocalMeta(target: StoreTarget): CampaignMetaDoc {
  try {
    const raw = localStorage.getItem(target.localKey);
    if (!raw) return DEFAULT_META;
    return { ...DEFAULT_META, ...(JSON.parse(raw) as Partial<CampaignMetaDoc>) };
  } catch {
    return DEFAULT_META;
  }
}

export function subscribeCampaignMeta(
  onData: (meta: CampaignMetaDoc) => void,
  options?: StoreScopeOptions,
  onError?: (error: Error) => void,
): () => void {
  const target = resolveStoreTarget('meta', options);

  if (!isFirebaseConfigured || !db) {
    const emit = () => onData(readLocalMeta(target));
    emit();
    window.addEventListener(target.localEvent, emit);
    window.addEventListener('storage', emit);
    return () => {
      window.removeEventListener(target.localEvent, emit);
      window.removeEventListener('storage', emit);
    };
  }

  return onSnapshot(
    doc(db, target.collectionName, 'campaign'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_META);
        return;
      }
      onData({ ...DEFAULT_META, ...(snap.data() as Partial<CampaignMetaDoc>) });
    },
    (err) => {
      onError?.(err);
    },
  );
}

export async function updateCampaignMeta(
  patch: Partial<CampaignMetaDoc>,
  options?: StoreScopeOptions,
): Promise<void> {
  const target = resolveStoreTarget('meta', options);
  const payload = {
    ...patch,
    updatedAt: Date.now(),
  };

  if (!isFirebaseConfigured || !db) {
    const current = readLocalMeta(target);
    const merged: CampaignMetaDoc = { ...current, ...payload };
    localStorage.setItem(target.localKey, JSON.stringify(merged));
    window.dispatchEvent(new Event(target.localEvent));
    return;
  }

  await setDoc(doc(db, target.collectionName, 'campaign'), payload, { merge: true });
}

export async function updateGmPinHash(
  gmPinHash: string | null,
  options?: StoreScopeOptions,
): Promise<void> {
  await updateCampaignMeta({ title: 'Позамежні світи', gmPinHash }, options);
}

export async function updateReferenceGuide(
  referenceGuide: ReferenceGuideDoc | null,
  options?: StoreScopeOptions,
): Promise<void> {
  await updateCampaignMeta({ title: 'Позамежні світи', referenceGuide }, options);
}

export async function updateFactions(
  factions: FactionDef[],
  options?: StoreScopeOptions,
): Promise<void> {
  await updateCampaignMeta(
    {
      title: 'Позамежні світи',
      factions: sanitizeFactions(factions),
    },
    options,
  );
}

export async function updateLevelSystem(
  levelSystem: LevelSystemConfig | null,
  options?: StoreScopeOptions,
): Promise<void> {
  await updateCampaignMeta(
    {
      title: 'Позамежні світи',
      levelSystem: levelSystem ? sanitizeLevelSystem(levelSystem) : null,
    },
    options,
  );
}
