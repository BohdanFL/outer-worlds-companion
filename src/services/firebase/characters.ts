import {
  collection,
  deleteDoc,
  doc,
  getDocsFromServer,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { SEED_CHARACTERS } from '../../data/seedCharacters';
import type { CharacterDoc } from '../../domain/types';
import { db, isFirebaseConfigured } from './config';

const COLLECTION_NAME = 'characters';
const LOCAL_CHARS_KEY = 'ow_local_characters_v1';
const LOCAL_CHARS_EVENT = 'ow-local-characters-change';

function sortCharacters(list: CharacterDoc[]): CharacterDoc[] {
  return [...list].sort((a, b) => {
    const orderDiff = (a.order ?? 999) - (b.order ?? 999);
    if (orderDiff !== 0) return orderDiff;
    return a.name.localeCompare(b.name, 'uk');
  });
}

function readLocalCharacters(): CharacterDoc[] {
  try {
    const raw = localStorage.getItem(LOCAL_CHARS_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_CHARS_KEY, JSON.stringify(SEED_CHARACTERS));
      return sortCharacters([...SEED_CHARACTERS]);
    }
    return sortCharacters(JSON.parse(raw) as CharacterDoc[]);
  } catch {
    return sortCharacters([...SEED_CHARACTERS]);
  }
}

function writeLocalCharacters(list: CharacterDoc[]): void {
  localStorage.setItem(LOCAL_CHARS_KEY, JSON.stringify(list));
  window.dispatchEvent(new Event(LOCAL_CHARS_EVENT));
}

export function subscribeCharacters(
  onData: (characters: CharacterDoc[]) => void,
  onError?: (error: Error) => void,
): () => void {
  if (!isFirebaseConfigured || !db) {
    const emit = () => onData(readLocalCharacters());
    emit();
    window.addEventListener(LOCAL_CHARS_EVENT, emit);
    window.addEventListener('storage', emit);
    return () => {
      window.removeEventListener(LOCAL_CHARS_EVENT, emit);
      window.removeEventListener('storage', emit);
    };
  }

  return onSnapshot(
    collection(db, COLLECTION_NAME),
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

export async function forceRefreshCharacters(): Promise<CharacterDoc[]> {
  if (!isFirebaseConfigured || !db) {
    const list = readLocalCharacters();
    window.dispatchEvent(new Event(LOCAL_CHARS_EVENT));
    return list;
  }
  const snapshot = await getDocsFromServer(collection(db, COLLECTION_NAME));
  const items = snapshot.docs.map((d) => ({
    ...(d.data() as CharacterDoc),
    id: d.id,
  }));
  return sortCharacters(items);
}

export async function saveCharacter(character: CharacterDoc): Promise<void> {
  const payload: CharacterDoc = {
    ...character,
    updatedAt: Date.now(),
  };

  if (!isFirebaseConfigured || !db) {
    const list = readLocalCharacters();
    const idx = list.findIndex((c) => c.id === payload.id);
    if (idx >= 0) {
      list[idx] = payload;
    } else {
      list.push(payload);
    }
    writeLocalCharacters(list);
    return;
  }

  const cleanPayload = Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined),
  );
  await setDoc(doc(db, COLLECTION_NAME, payload.id), cleanPayload);
}

export async function patchCharacter(
  characterId: string,
  patch: Partial<CharacterDoc>,
): Promise<void> {
  const cleanPatch = Object.fromEntries(
    Object.entries({ ...patch, updatedAt: Date.now() }).filter(
      ([, value]) => value !== undefined,
    ),
  );

  if (!isFirebaseConfigured || !db) {
    const list = readLocalCharacters();
    const idx = list.findIndex((c) => c.id === characterId);
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...cleanPatch } as CharacterDoc;
      writeLocalCharacters(list);
    }
    return;
  }

  await updateDoc(doc(db, COLLECTION_NAME, characterId), cleanPatch);
}

export async function deleteCharacter(characterId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const list = readLocalCharacters().filter((c) => c.id !== characterId);
    writeLocalCharacters(list);
    return;
  }

  await deleteDoc(doc(db, COLLECTION_NAME, characterId));
}

export async function seedInitialCharacters(
  existingIds: readonly string[],
): Promise<number> {
  const existingSet = new Set(existingIds);
  let added = 0;
  for (const char of SEED_CHARACTERS) {
    if (!existingSet.has(char.id)) {
      await saveCharacter({ ...char, createdAt: Date.now(), updatedAt: Date.now() });
      added += 1;
    }
  }
  return added;
}
