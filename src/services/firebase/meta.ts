import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import type { CampaignMetaDoc } from '../../domain/types';
import { db, isFirebaseConfigured } from './config';

const LOCAL_META_KEY = 'ow_local_meta_v1';
const LOCAL_META_EVENT = 'ow-local-meta-change';

const DEFAULT_META: CampaignMetaDoc = {
  title: 'Позамежні світи',
  gmPinHash: null,
  updatedAt: 0,
};

function readLocalMeta(): CampaignMetaDoc {
  try {
    const raw = localStorage.getItem(LOCAL_META_KEY);
    if (!raw) return DEFAULT_META;
    return { ...DEFAULT_META, ...(JSON.parse(raw) as Partial<CampaignMetaDoc>) };
  } catch {
    return DEFAULT_META;
  }
}

export function subscribeCampaignMeta(
  onData: (meta: CampaignMetaDoc) => void,
): () => void {
  if (!isFirebaseConfigured || !db) {
    const emit = () => onData(readLocalMeta());
    emit();
    window.addEventListener(LOCAL_META_EVENT, emit);
    return () => window.removeEventListener(LOCAL_META_EVENT, emit);
  }

  return onSnapshot(
    doc(db, 'meta', 'campaign'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_META);
        return;
      }
      onData({ ...DEFAULT_META, ...(snap.data() as Partial<CampaignMetaDoc>) });
    },
    () => onData(DEFAULT_META),
  );
}

export async function updateGmPinHash(gmPinHash: string | null): Promise<void> {
  const payload: CampaignMetaDoc = {
    title: 'Позамежні світи',
    gmPinHash,
    updatedAt: Date.now(),
  };

  if (!isFirebaseConfigured || !db) {
    localStorage.setItem(LOCAL_META_KEY, JSON.stringify(payload));
    window.dispatchEvent(new Event(LOCAL_META_EVENT));
    return;
  }

  await setDoc(doc(db, 'meta', 'campaign'), payload, { merge: true });
}
