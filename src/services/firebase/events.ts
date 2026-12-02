import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import type { GameEventDoc } from '../../domain/types';
import { db, isFirebaseConfigured } from './config';

const COLLECTION_NAME = 'events';
const LOCAL_EVENTS_KEY = 'ow_local_events_v1';
const LOCAL_EVENTS_EVENT = 'ow-local-events-change';
const MAX_EVENTS = 50;

function readLocalEvents(): GameEventDoc[] {
  try {
    const raw = localStorage.getItem(LOCAL_EVENTS_KEY);
    if (!raw) return [];
    return (JSON.parse(raw) as GameEventDoc[]).slice(0, MAX_EVENTS);
  } catch {
    return [];
  }
}

export async function logGameEvent(
  event: Omit<GameEventDoc, 'id' | 'createdAt'>,
): Promise<void> {
  const createdAt = Date.now();
  if (!isFirebaseConfigured || !db) {
    const list = readLocalEvents();
    const item: GameEventDoc = {
      ...event,
      id: `evt-${createdAt}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt,
    };
    const next = [item, ...list].slice(0, MAX_EVENTS);
    localStorage.setItem(LOCAL_EVENTS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(LOCAL_EVENTS_EVENT));
    return;
  }

  await addDoc(collection(db, COLLECTION_NAME), {
    ...event,
    createdAt,
  });
}

export function subscribeGameEvents(
  onData: (events: GameEventDoc[]) => void,
  onError?: (error: Error) => void,
): () => void {
  if (!isFirebaseConfigured || !db) {
    const emit = () => onData(readLocalEvents());
    emit();
    window.addEventListener(LOCAL_EVENTS_EVENT, emit);
    window.addEventListener('storage', emit);
    return () => {
      window.removeEventListener(LOCAL_EVENTS_EVENT, emit);
      window.removeEventListener('storage', emit);
    };
  }

  const q = query(
    collection(db, COLLECTION_NAME),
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
