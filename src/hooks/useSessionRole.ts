import { useCallback, useState } from 'react';

export type SessionRole = 'gm' | 'player' | null;

export interface SessionSelection {
  role: SessionRole;
  characterId: string | null;
}

const STORAGE_KEY = 'ow_session_selection_v1';

function loadInitialSelection(): SessionSelection {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { role: null, characterId: null };
    const parsed = JSON.parse(raw) as Partial<SessionSelection>;
    if (parsed.role === 'gm') {
      return { role: 'gm', characterId: parsed.characterId ?? null };
    }
    if (parsed.role === 'player' && typeof parsed.characterId === 'string') {
      return { role: 'player', characterId: parsed.characterId };
    }
    return { role: null, characterId: null };
  } catch {
    return { role: null, characterId: null };
  }
}

export function useSessionRole() {
  const [selection, setSelection] = useState<SessionSelection>(loadInitialSelection);

  const persist = useCallback((next: SessionSelection) => {
    setSelection(next);
    if (next.role === null) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  }, []);

  const selectPlayer = useCallback(
    (characterId: string) => {
      persist({ role: 'player', characterId });
    },
    [persist],
  );

  const selectGm = useCallback(
    (characterId: string | null = null) => {
      persist({ role: 'gm', characterId });
    },
    [persist],
  );

  const clearSelection = useCallback(() => {
    persist({ role: null, characterId: null });
  }, [persist]);

  return {
    role: selection.role,
    characterId: selection.characterId,
    selectPlayer,
    selectGm,
    clearSelection,
  };
}
