import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
} from 'firebase/firestore';
import type { CampaignMetaDoc, CharacterDoc } from '../../domain/types';
import { isCurrentUserDeveloper } from './auth';
import { db, isFirebaseConfigured } from './config';
import {
  MANAGED_COLLECTIONS,
  resolveStoreTarget,
  type StoreScopeOptions,
} from './storageScope';

export interface DevSandboxSyncResult {
  charactersCopied: number;
  metaCopied: boolean;
}

/**
 * One-way READ-ONLY copy of non-spoiler production data (characters, reference guide,
 * factions) into the isolated DEV sandbox (`dev_characters`, `dev_meta`).
 * Never copies production quests, GM PIN, or event logs.
 */
export async function syncProdDataToDevSandbox(
  options?: StoreScopeOptions,
): Promise<DevSandboxSyncResult> {
  const isDev = options?.isDev ?? isCurrentUserDeveloper();
  if (!isDev) {
    throw new Error('Операція доступна лише в DEV-режимі.');
  }

  const prodChars = resolveStoreTarget('characters', { isDev: false });
  const devChars = resolveStoreTarget('characters', { isDev: true });
  const prodMeta = resolveStoreTarget('meta', { isDev: false });
  const devMeta = resolveStoreTarget('meta', { isDev: true });

  if (!isFirebaseConfigured || !db) {
    let charactersCopied = 0;
    let metaCopied = false;

    const rawChars = localStorage.getItem(prodChars.localKey);
    if (rawChars) {
      const parsed = JSON.parse(rawChars) as CharacterDoc[];
      localStorage.setItem(devChars.localKey, JSON.stringify(parsed));
      window.dispatchEvent(new Event(devChars.localEvent));
      charactersCopied = parsed.length;
    }

    const rawMeta = localStorage.getItem(prodMeta.localKey);
    if (rawMeta) {
      const parsedMeta = JSON.parse(rawMeta) as Partial<CampaignMetaDoc>;
      const sanitizedMeta: CampaignMetaDoc = {
        title: parsedMeta.title ?? 'Позамежні світи',
        gmPinHash: null,
        referenceGuide: parsedMeta.referenceGuide ?? null,
        factions: parsedMeta.factions ?? [],
        levelSystem: parsedMeta.levelSystem ?? null,
        updatedAt: Date.now(),
      };
      localStorage.setItem(devMeta.localKey, JSON.stringify(sanitizedMeta));
      window.dispatchEvent(new Event(devMeta.localEvent));
      metaCopied = true;
    }

    return { charactersCopied, metaCopied };
  }

  const firestore = db;

  // 1. Copy characters from prod -> dev_characters (read-only on prod)
  const charsSnap = await getDocs(collection(firestore, prodChars.collectionName));
  const copiedCharacters = charsSnap.docs.map((d) => ({
    ...(d.data() as CharacterDoc),
    id: d.id,
  }));

  await Promise.all(
    copiedCharacters.map((char) => {
      const clean = Object.fromEntries(
        Object.entries(char).filter(([, value]) => value !== undefined),
      );
      return setDoc(doc(firestore, devChars.collectionName, char.id), clean);
    }),
  );

  // 2. Copy meta/campaign (referenceGuide + factions, without GM PIN)
  let metaCopied = false;
  const metaSnap = await getDoc(doc(firestore, prodMeta.collectionName, 'campaign'));
  if (metaSnap.exists()) {
    const data = metaSnap.data() as Partial<CampaignMetaDoc>;
    await setDoc(
      doc(firestore, devMeta.collectionName, 'campaign'),
      {
        title: data.title ?? 'Позамежні світи',
        gmPinHash: null,
        referenceGuide: data.referenceGuide ?? null,
        factions: data.factions ?? [],
        levelSystem: data.levelSystem ?? null,
        updatedAt: Date.now(),
      },
      { merge: true },
    );
    metaCopied = true;
  }

  return {
    charactersCopied: copiedCharacters.length,
    metaCopied,
  };
}

/**
 * Deletes all documents across every `dev_*` collection in `MANAGED_COLLECTIONS`.
 * Never touches production collections.
 */
export async function resetDevSandbox(options?: StoreScopeOptions): Promise<void> {
  const isDev = options?.isDev ?? isCurrentUserDeveloper();
  if (!isDev) return;

  if (!isFirebaseConfigured || !db) {
    for (const baseName of MANAGED_COLLECTIONS) {
      const target = resolveStoreTarget(baseName, { isDev: true });
      localStorage.removeItem(target.localKey);
      window.dispatchEvent(new Event(target.localEvent));
    }
    return;
  }

  const firestore = db;
  await Promise.all(
    MANAGED_COLLECTIONS.map(async (baseName) => {
      const target = resolveStoreTarget(baseName, { isDev: true });
      const snap = await getDocs(collection(firestore, target.collectionName));
      await Promise.all(
        snap.docs.map((d) => deleteDoc(doc(firestore, target.collectionName, d.id))),
      );
    }),
  );
}
