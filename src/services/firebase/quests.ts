import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { sortQuests } from '../../domain/quests';
import type { QuestDoc } from '../../domain/types';
import { db, isFirebaseConfigured } from './config';
import {
  resolveStoreTarget,
  type StoreScopeOptions,
  type StoreTarget,
} from './storageScope';

function readLocalQuests(target: StoreTarget): QuestDoc[] {
  try {
    const raw = localStorage.getItem(target.localKey);
    if (!raw) return [];
    return sortQuests(JSON.parse(raw) as QuestDoc[]);
  } catch {
    return [];
  }
}

function writeLocalQuests(target: StoreTarget, list: QuestDoc[]): void {
  localStorage.setItem(target.localKey, JSON.stringify(list));
  window.dispatchEvent(new Event(target.localEvent));
}

export function subscribeQuests(
  onData: (quests: QuestDoc[]) => void,
  onError?: (error: Error) => void,
  options?: StoreScopeOptions,
): () => void {
  const target = resolveStoreTarget('quests', options);

  if (!isFirebaseConfigured || !db) {
    const emit = () => onData(readLocalQuests(target));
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
        ...(d.data() as QuestDoc),
        id: d.id,
      }));
      onData(sortQuests(items));
    },
    (err) => {
      onError?.(err);
    },
  );
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      if (val !== undefined) {
        result[key] = stripUndefinedDeep(val);
      }
    }
    return result as T;
  }
  return value;
}

export async function saveQuest(
  quest: QuestDoc,
  options?: StoreScopeOptions,
): Promise<void> {
  const target = resolveStoreTarget('quests', options);
  const payload: QuestDoc = stripUndefinedDeep({
    ...quest,
    updatedAt: Date.now(),
  });

  if (!isFirebaseConfigured || !db) {
    const list = readLocalQuests(target);
    const idx = list.findIndex((q) => q.id === payload.id);
    if (idx >= 0) {
      list[idx] = payload;
    } else {
      list.push(payload);
    }
    writeLocalQuests(target, list);
    return;
  }

  await setDoc(doc(db, target.collectionName, payload.id), payload);
}

export async function patchQuest(
  questId: string,
  patch: Partial<QuestDoc>,
  options?: StoreScopeOptions,
): Promise<void> {
  const target = resolveStoreTarget('quests', options);
  const cleanPatch = stripUndefinedDeep({ ...patch, updatedAt: Date.now() });

  if (!isFirebaseConfigured || !db) {
    const list = readLocalQuests(target);
    const idx = list.findIndex((q) => q.id === questId);
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...cleanPatch } as QuestDoc;
      writeLocalQuests(target, list);
    }
    return;
  }

  await updateDoc(doc(db, target.collectionName, questId), cleanPatch);
}

export async function deleteQuest(
  questId: string,
  options?: StoreScopeOptions,
): Promise<void> {
  const target = resolveStoreTarget('quests', options);

  if (!isFirebaseConfigured || !db) {
    const list = readLocalQuests(target).filter((q) => q.id !== questId);
    writeLocalQuests(target, list);
    return;
  }

  await deleteDoc(doc(db, target.collectionName, questId));
}
