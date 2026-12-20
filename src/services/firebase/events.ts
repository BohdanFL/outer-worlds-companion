import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import type { GameEventDoc } from '../../domain/types';
import { isCurrentUserDeveloper } from './auth';
import { db, isFirebaseConfigured } from './config';
import { resolveStoreTarget, type StoreScopeOptions } from './storageScope';

const MAX_EVENTS = 50;

export function resolveGameEventsTarget(isDev: boolean) {
  return resolveStoreTarget('events', { isDev });
}

function readLocalEvents(localKey: string): GameEventDoc[] {
  try {
    const raw = localStorage.getItem(localKey);
    if (!raw) return [];
    return (JSON.parse(raw) as GameEventDoc[]).slice(0, MAX_EVENTS);
  } catch {
    return [];
  }
}

export async function logGameEvent(
  event: Omit<GameEventDoc, 'id' | 'createdAt'>,
  options?: StoreScopeOptions,
): Promise<void> {
  const target = resolveStoreTarget('events', options);
  const createdAt = Date.now();

  if (!isFirebaseConfigured || !db) {
    const list = readLocalEvents(target.localKey);
    const item: GameEventDoc = {
      ...event,
      id: `evt-${createdAt}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt,
    };
    const next = [item, ...list].slice(0, MAX_EVENTS);
    localStorage.setItem(target.localKey, JSON.stringify(next));
    window.dispatchEvent(new Event(target.localEvent));
    return;
  }

  await addDoc(collection(db, target.collectionName), {
    ...event,
    createdAt,
  });
}

export async function clearDevGameEvents(options?: StoreScopeOptions): Promise<void> {
  const isDev = options?.isDev ?? isCurrentUserDeveloper();
  if (!isDev) return;

  const target = resolveStoreTarget('events', { isDev: true });
  if (!isFirebaseConfigured || !db) {
    localStorage.setItem(target.localKey, JSON.stringify([]));
    window.dispatchEvent(new Event(target.localEvent));
    return;
  }

  const firestore = db;
  const snapshot = await getDocs(collection(firestore, target.collectionName));
  await Promise.all(
    snapshot.docs.map((d) => deleteDoc(doc(firestore, target.collectionName, d.id))),
  );
}

export function subscribeGameEvents(
  onData: (events: GameEventDoc[]) => void,
  onError?: (error: Error) => void,
  options?: StoreScopeOptions,
): () => void {
  const target = resolveStoreTarget('events', options);

  if (!isFirebaseConfigured || !db) {
    const emit = () => onData(readLocalEvents(target.localKey));
    emit();
    window.addEventListener(target.localEvent, emit);
    window.addEventListener('storage', emit);
    return () => {
      window.removeEventListener(target.localEvent, emit);
      window.removeEventListener('storage', emit);
    };
  }

  const q = query(
    collection(db, target.collectionName),
    orderBy('createdAt', 'desc'),
    limit(MAX_EVENTS),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        ...(d.data() as GameEventDoc),
        id: d.id,
      }));
      onData(items);
    },
    (err) => onError?.(err),
  );
}
