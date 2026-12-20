import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { SEED_CHARACTERS } from '../../data/seedCharacters';
import type { CharacterDoc } from '../../domain/types';
import { db, isFirebaseConfigured } from './config';
import {
  resolveStoreTarget,
  type StoreScopeOptions,
  type StoreTarget,
} from './storageScope';

function sortCharacters(list: CharacterDoc[]): CharacterDoc[] {
  return [...list].sort((a, b) => {
    const orderDiff = (a.order ?? 999) - (b.order ?? 999);
    if (orderDiff !== 0) return orderDiff;
    return a.name.localeCompare(b.name, 'uk');
  });
}

function readLocalCharacters(target: StoreTarget): CharacterDoc[] {
  try {
    const raw = localStorage.getItem(target.localKey);
    if (!raw) {
      localStorage.setItem(target.localKey, JSON.stringify(SEED_CHARACTERS));
      return sortCharacters([...SEED_CHARACTERS]);
    }
    return sortCharacters(JSON.parse(raw) as CharacterDoc[]);
  } catch {
    return sortCharacters([...SEED_CHARACTERS]);
  }
}

function writeLocalCharacters(target: StoreTarget, list: CharacterDoc[]): void {
  localStorage.setItem(target.localKey, JSON.stringify(list));
  window.dispatchEvent(new Event(target.localEvent));
}

export function subscribeCharacters(
  onData: (characters: CharacterDoc[]) => void,
  onError?: (error: Error) => void,
  options?: StoreScopeOptions,
): () => void {
  const target = resolveStoreTarget('characters', options);

  if (!isFirebaseConfigured || !db) {
    const emit = () => onData(readLocalCharacters(target));
    emit();
    window.addEventListener(target.localEvent, emit);
    window.addEventListener('storage', emit);
    return () => {
      window.removeEventListener(target.localEvent, emit);
      window.removeEventListener('storage', emit);
    };
  }

  return onSnapshot(
    collection(db, target.collectionName),
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        ...(d.data() as CharacterDoc),
        id: d.id,
      }));
      onData(sortCharacters(items));
    },
    (err) => {
      onError?.(err);
    },
  );
}

export async function saveCharacter(
  character: CharacterDoc,
  options?: StoreScopeOptions,
): Promise<void> {
  const target = resolveStoreTarget('characters', options);
  const payload: CharacterDoc = {
    ...character,
    updatedAt: Date.now(),
  };

  if (!isFirebaseConfigured || !db) {
    const list = readLocalCharacters(target);
    const idx = list.findIndex((c) => c.id === payload.id);
    if (idx >= 0) {
      list[idx] = payload;
    } else {
      list.push(payload);
    }
    writeLocalCharacters(target, list);
    return;
  }

  const cleanPayload = Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined),
  );
  await setDoc(doc(db, target.collectionName, payload.id), cleanPayload);
}

export async function patchCharacter(
  characterId: string,
  patch: Partial<CharacterDoc>,
  options?: StoreScopeOptions,
): Promise<void> {
  const target = resolveStoreTarget('characters', options);
  const cleanPatch = Object.fromEntries(
    Object.entries({ ...patch, updatedAt: Date.now() }).filter(
      ([, value]) => value !== undefined,
    ),
  );

  if (!isFirebaseConfigured || !db) {
    const list = readLocalCharacters(target);
    const idx = list.findIndex((c) => c.id === characterId);
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...cleanPatch } as CharacterDoc;
      writeLocalCharacters(target, list);
    }
    return;
  }

  await updateDoc(doc(db, target.collectionName, characterId), cleanPatch);
}

export async function deleteCharacter(
  characterId: string,
  options?: StoreScopeOptions,
): Promise<void> {
  const target = resolveStoreTarget('characters', options);

  if (!isFirebaseConfigured || !db) {
    const list = readLocalCharacters(target).filter((c) => c.id !== characterId);
    writeLocalCharacters(target, list);
    return;
  }

  await deleteDoc(doc(db, target.collectionName, characterId));
}

export async function seedInitialCharacters(
  existingIds: readonly string[],
  options?: StoreScopeOptions,
): Promise<number> {
  const existingSet = new Set(existingIds);
  let added = 0;
  for (const char of SEED_CHARACTERS) {
    if (!existingSet.has(char.id)) {
      await saveCharacter(
        { ...char, createdAt: Date.now(), updatedAt: Date.now() },
        options,
      );
      added += 1;
    }
  }
  return added;
}
