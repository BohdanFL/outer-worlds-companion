import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
} from 'firebase/firestore';
import {
  sanitizeReputationEventInput,
  type NewReputationEventInput,
} from '../../domain/reputation';
import type { ReputationEventDoc } from '../../domain/types';
import { isCurrentUserDeveloper } from './auth';
import { db, isFirebaseConfigured } from './config';
import {
  resolveStoreTarget,
  type StoreScopeOptions,
  type StoreTarget,
} from './storageScope';

const MAX_REPUTATION_EVENTS = 300;

export function resolveReputationEventsTarget(isDev: boolean): StoreTarget {
  return resolveStoreTarget('reputation_events', { isDev });
}

function readLocalEvents(localKey: string): ReputationEventDoc[] {
  try {
    const raw = localStorage.getItem(localKey);
    if (!raw) return [];
    return (JSON.parse(raw) as ReputationEventDoc[]).slice(0, MAX_REPUTATION_EVENTS);
  } catch {
    return [];
  }
}

function writeLocalEvents(target: StoreTarget, events: ReputationEventDoc[]): void {
  localStorage.setItem(
    target.localKey,
    JSON.stringify(events.slice(0, MAX_REPUTATION_EVENTS)),
  );
  window.dispatchEvent(new Event(target.localEvent));
}

export async function logReputationEvent(
  input: NewReputationEventInput,
  options?: StoreScopeOptions,
): Promise<void> {
  const target = resolveStoreTarget('reputation_events', options);
  const createdAt = Date.now();
  const payload = sanitizeReputationEventInput(input);

  if (!isFirebaseConfigured || !db) {
    const list = readLocalEvents(target.localKey);
    const item: ReputationEventDoc = {
      ...payload,
      id: `rep-${createdAt}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt,
    };
    writeLocalEvents(target, [item, ...list]);
    return;
  }

  await addDoc(collection(db, target.collectionName), {
    ...payload,
    createdAt,
  });
}

export async function updateReputationEventReason(
  eventId: string,
  reason: string,
  options?: StoreScopeOptions,
): Promise<void> {
  const target = resolveStoreTarget('reputation_events', options);
  const trimmed = reason.trim();

  if (!isFirebaseConfigured || !db) {
    const next = readLocalEvents(target.localKey).map((ev) => {
      if (ev.id !== eventId) return ev;
      if (trimmed) {
        return { ...ev, reason: trimmed };
      }
      const copy = { ...ev };
      delete copy.reason;
      return copy;
    });
    writeLocalEvents(target, next);
    return;
  }

  await updateDoc(doc(db, target.collectionName, eventId), {
    reason: trimmed ? trimmed : deleteField(),
  });
}

export async function deleteReputationEvent(
  eventId: string,
  options?: StoreScopeOptions,
): Promise<void> {
  const target = resolveStoreTarget('reputation_events', options);

  if (!isFirebaseConfigured || !db) {
    writeLocalEvents(
      target,
      readLocalEvents(target.localKey).filter((ev) => ev.id !== eventId),
    );
    return;
  }

  await deleteDoc(doc(db, target.collectionName, eventId));
}

export async function deleteReputationEventsByFaction(
  events: readonly ReputationEventDoc[],
  factionId: string,
  options?: StoreScopeOptions,
): Promise<void> {
  const target = resolveStoreTarget('reputation_events', options);
  const toDelete = events.filter((ev) => ev.factionId === factionId);
  if (toDelete.length === 0) return;

  if (!isFirebaseConfigured || !db) {
    writeLocalEvents(
      target,
      readLocalEvents(target.localKey).filter((ev) => ev.factionId !== factionId),
    );
    return;
  }

  const firestore = db;
  await Promise.all(
    toDelete.map((ev) => deleteDoc(doc(firestore, target.collectionName, ev.id))),
  );
}

export async function clearDevReputationEvents(
  options?: StoreScopeOptions,
): Promise<void> {
  const isDev = options?.isDev ?? isCurrentUserDeveloper();
  if (!isDev) return;

  const target = resolveStoreTarget('reputation_events', { isDev: true });
  if (!isFirebaseConfigured || !db) {
    writeLocalEvents(target, []);
    return;
  }

  const firestore = db;
  const snapshot = await getDocs(collection(firestore, target.collectionName));
  await Promise.all(
    snapshot.docs.map((d) => deleteDoc(doc(firestore, target.collectionName, d.id))),
  );
}

export function subscribeReputationEvents(
  onData: (events: ReputationEventDoc[]) => void,
  onError?: (error: Error) => void,
  options?: StoreScopeOptions,
): () => void {
  const target = resolveStoreTarget('reputation_events', options);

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
    limit(MAX_REPUTATION_EVENTS),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        ...(d.data() as ReputationEventDoc),
        id: d.id,
      }));
      onData(items);
    },
    (err) => onError?.(err),
  );
}
