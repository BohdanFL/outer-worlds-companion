import { cloneReferenceGuide } from './referenceGuide';
import type { ReferenceGuideDoc } from './types';

export const MAX_REFERENCE_HISTORY = 30;
export const REFERENCE_HISTORY_STORAGE_KEY = 'ow_reference_history_v1';

export interface DraftHistoryState {
  past: ReferenceGuideDoc[];
  present: ReferenceGuideDoc;
  future: ReferenceGuideDoc[];
}

export function guidesEqual(a: ReferenceGuideDoc, b: ReferenceGuideDoc): boolean {
  return JSON.stringify(a.tabs) === JSON.stringify(b.tabs);
}

export function readPersistedReferenceHistory(
  storage: Pick<Storage, 'getItem'> = localStorage,
): DraftHistoryState | null {
  try {
    const raw = storage.getItem(REFERENCE_HISTORY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DraftHistoryState>;
    if (
      !Array.isArray(parsed.past) ||
      !Array.isArray(parsed.future) ||
      !parsed.present ||
      !Array.isArray(parsed.present.tabs)
    ) {
      return null;
    }
    return {
      past: parsed.past.slice(-MAX_REFERENCE_HISTORY),
      present: parsed.present,
      future: parsed.future.slice(0, MAX_REFERENCE_HISTORY),
    };
  } catch {
    return null;
  }
}

export function writePersistedReferenceHistory(
  state: DraftHistoryState,
  storage: Pick<Storage, 'setItem'> = localStorage,
): void {
  const trimmed: DraftHistoryState = {
    past: state.past.slice(-MAX_REFERENCE_HISTORY),
    present: state.present,
    future: state.future.slice(0, MAX_REFERENCE_HISTORY),
  };
  try {
    storage.setItem(REFERENCE_HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    try {
      storage.setItem(
        REFERENCE_HISTORY_STORAGE_KEY,
        JSON.stringify({
          past: trimmed.past.slice(-5),
          present: trimmed.present,
          future: trimmed.future.slice(0, 5),
        }),
      );
    } catch {
      // ignore storage quota errors
    }
  }
}

export function loadReferenceHistoryForGuide(
  currentGuide: ReferenceGuideDoc,
  storage: Pick<Storage, 'getItem'> = localStorage,
): DraftHistoryState {
  const clonedCurrent = cloneReferenceGuide(currentGuide);
  const stored = readPersistedReferenceHistory(storage);
  if (!stored) {
    return { past: [], present: clonedCurrent, future: [] };
  }
  if (guidesEqual(stored.present, clonedCurrent)) {
    return {
      past: stored.past.map(cloneReferenceGuide),
      present: clonedCurrent,
      future: stored.future.map(cloneReferenceGuide),
    };
  }
  return {
    past: [...stored.past.slice(-(MAX_REFERENCE_HISTORY - 1)), stored.present].map(
      cloneReferenceGuide,
    ),
    present: clonedCurrent,
    future: [],
  };
}
