import { useCallback, useState } from 'react';

export type SessionRole = 'gm' | 'player' | null;

export interface SessionSelection {
  role: SessionRole;
  characterId: string | null;
  verifiedPinHash?: string | null;
}

const STORAGE_KEY = 'ow_session_selection_v1';

export function isStoredGmSessionValid(
  selection: Pick<SessionSelection, 'role' | 'verifiedPinHash'>,
  currentGmPinHash: string | null | undefined,
  isDeveloper: boolean,
): boolean {
  if (selection.role !== 'gm') return true;
  if (isDeveloper) return true;
  if (!currentGmPinHash) return true;
  return selection.verifiedPinHash === currentGmPinHash;
}

function loadInitialSelection(): SessionSelection {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { role: null, characterId: null };
    const parsed = JSON.parse(raw) as Partial<SessionSelection>;
    if (parsed.role === 'gm') {
      return {
        role: 'gm',
        characterId: parsed.characterId ?? null,
        verifiedPinHash:
          typeof parsed.verifiedPinHash === 'string' ? parsed.verifiedPinHash : null,
      };
    }
    if (parsed.role === 'player' && typeof parsed.characterId === 'string') {
      return { role: 'player', characterId: parsed.characterId };
    }
    return { role: null, characterId: null };
  } catch {
    return { role: null, characterId: null };
  }
}

function writeSelection(next: SessionSelection): void {
  if (next.role === null) {
    localStorage.removeItem(STORAGE_KEY);
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
}

export function useSessionRole() {
  const [selection, setSelection] = useState<SessionSelection>(loadInitialSelection);

  const selectPlayer = useCallback((characterId: string) => {
    const next: SessionSelection = { role: 'player', characterId };
    writeSelection(next);
    setSelection(next);
  }, []);

  const selectGm = useCallback(
    (characterId: string | null = null, verifiedPinHash?: string | null) => {
      setSelection((prev) => {
        const nextPinHash =
          verifiedPinHash !== undefined
            ? verifiedPinHash
            : (prev.verifiedPinHash ?? null);
        const next: SessionSelection = {
          role: 'gm',
          characterId,
          verifiedPinHash: nextPinHash,
        };
        writeSelection(next);
        return next;
      });
    },
    [],
  );

  const clearSelection = useCallback(() => {
    const next: SessionSelection = { role: null, characterId: null };
    writeSelection(next);
    setSelection(next);
  }, []);

  return {
    role: selection.role,
    characterId: selection.characterId,
    verifiedPinHash: selection.verifiedPinHash ?? null,
    selectPlayer,
    selectGm,
    clearSelection,
  };
}
