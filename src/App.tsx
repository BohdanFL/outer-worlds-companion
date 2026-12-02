import { useEffect, useState } from 'react';
import { GmPinModal } from './components/gm/GmPinModal';
import { GmSettingsModal } from './components/gm/GmSettingsModal';
import { TopBar } from './components/layout/TopBar';
import { RulesReferenceDrawer } from './components/reference/RulesReferenceDrawer';
import { CharacterFormModal } from './components/sheet/CharacterFormModal';
import type { CampaignMetaDoc, CharacterDoc, GameEventDoc } from './domain/types';
import { useSessionRole } from './hooks/useSessionRole';
import { CharacterSheetPage } from './pages/CharacterSheetPage';
import { GmDashboardPage } from './pages/GmDashboardPage';
import { LoginPage } from './pages/LoginPage';
import { RoleSelectPage } from './pages/RoleSelectPage';
import { logoutParty, subscribeAuth, type AuthState } from './services/firebase/auth';
import {
  deleteCharacter,
  forceRefreshCharacters,
  saveCharacter,
  seedInitialCharacters,
  subscribeCharacters,
} from './services/firebase/characters';
import { logGameEvent, subscribeGameEvents } from './services/firebase/events';
import { subscribeCampaignMeta, updateGmPinHash } from './services/firebase/meta';

export function App() {
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    isLoading: true,
    isDemoMode: false,
    userEmail: null,
  });

  const [characters, setCharacters] = useState<CharacterDoc[]>([]);
  const [events, setEvents] = useState<GameEventDoc[]>([]);
  const [meta, setMeta] = useState<CampaignMetaDoc>({
    title: 'Позамежні світи',
    gmPinHash: null,
    updatedAt: 0,
  });

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isReferenceOpen, setIsReferenceOpen] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [isGmSettingsOpen, setIsGmSettingsOpen] = useState(false);
  const [formState, setFormState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    character?: CharacterDoc;
  }>({ isOpen: false, mode: 'create' });

  const { role, characterId, selectPlayer, selectGm, clearSelection } = useSessionRole();

  useEffect(() => {
    return subscribeAuth(setAuthState);
  }, []);

  useEffect(() => {
    if (!authState.isAuthenticated) return;
    const unsubChars = subscribeCharacters(setCharacters);
    const unsubEvents = subscribeGameEvents(setEvents);
    const unsubMeta = subscribeCampaignMeta(setMeta);
    return () => {
      unsubChars();
      unsubEvents();
      unsubMeta();
    };
  }, [authState.isAuthenticated]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const handleForceRefresh = async () => {
    setIsRefreshing(true);
    try {
      const fresh = await forceRefreshCharacters();
      setCharacters(fresh);
      showToast('Дані синхронізовано з базою ✓');
    } catch {
      showToast('Не вдалося оновити дані. Перевірте з’єднання.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleLogout = async () => {
    clearSelection();
    await logoutParty();
  };

  const handleRequestGmAccess = () => {
    if (meta.gmPinHash) {
      setIsPinModalOpen(true);
    } else {
      selectGm(null);
    }
  };

  const handleSaveCharacter = async (char: CharacterDoc) => {
    const isNew = formState.mode === 'create';
    await saveCharacter(char);
    if (role === 'gm' && !isNew) {
      await logGameEvent({
        characterId: char.id,
        characterName: char.name,
        actor: 'gm',
        type: 'gm_edit',
        summary: 'GM оновив основні параметри анкети',
      });
    }
    showToast(isNew ? `Створено анкету: ${char.name}` : `Оновлено: ${char.name}`);
  };

  const handleDeleteCharacter = async (id: string) => {
    await deleteCharacter(id);
    if (characterId === id) {
      if (role === 'gm') selectGm(null);
      else clearSelection();
    }
    showToast('Анкету видалено');
  };

  if (authState.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#e5ddd0] font-mono text-sm">
        Підключення до терміналу Halcyon...
      </div>
    );
  }

  if (!authState.isAuthenticated) {
    return <LoginPage />;
  }

  const activeCharacter = characterId
    ? characters.find((c) => c.id === characterId) ?? null
    : null;

  const topSubtitle =
    role === 'gm'
      ? activeCharacter
        ? `Режим GM • Редагування: ${activeCharacter.name}`
        : 'Панель Ведучого (GM)'
      : activeCharacter
        ? `Анкета гравця • ${activeCharacter.name}`
        : 'Вибір персонажа';

  return (
    <div className="min-h-screen bg-[#e5ddd0] text-[#1b1a17]">
      <TopBar
        title="Позамежні світи"
        subtitle={topSubtitle}
        isDemoMode={authState.isDemoMode}
        isRefreshing={isRefreshing}
        onForceRefresh={handleForceRefresh}
        onOpenReference={() => setIsReferenceOpen(true)}
        onSwitchRole={clearSelection}
        onLogout={handleLogout}
      />

      {role === null && (
        <RoleSelectPage
          characters={characters}
          hasGmPin={Boolean(meta.gmPinHash)}
          onSelectGm={handleRequestGmAccess}
          onSelectCharacter={(id) => selectPlayer(id)}
          onCreateCharacter={() => setFormState({ isOpen: true, mode: 'create' })}
        />
      )}

      {role === 'player' && activeCharacter && (
        <CharacterSheetPage
          character={activeCharacter}
          mode="player"
          onEditCharacter={(char) =>
            setFormState({ isOpen: true, mode: 'edit', character: char })
          }
        />
      )}

      {role === 'player' && !activeCharacter && (
        <RoleSelectPage
          characters={characters}
          hasGmPin={Boolean(meta.gmPinHash)}
          onSelectGm={handleRequestGmAccess}
          onSelectCharacter={(id) => selectPlayer(id)}
          onCreateCharacter={() => setFormState({ isOpen: true, mode: 'create' })}
        />
      )}

      {role === 'gm' && !activeCharacter && (
        <GmDashboardPage
          characters={characters}
          events={events}
          onOpenCharacter={(id) => selectGm(id)}
          onCreateCharacter={() => setFormState({ isOpen: true, mode: 'create' })}
          onOpenSettings={() => setIsGmSettingsOpen(true)}
        />
      )}

      {role === 'gm' && activeCharacter && (
        <CharacterSheetPage
          character={activeCharacter}
          mode="gm"
          onEditCharacter={(char) =>
            setFormState({ isOpen: true, mode: 'edit', character: char })
          }
          onBackToGm={() => selectGm(null)}
        />
      )}

      <RulesReferenceDrawer
        isOpen={isReferenceOpen}
        onClose={() => setIsReferenceOpen(false)}
      />

      <CharacterFormModal
        isOpen={formState.isOpen}
        mode={formState.mode}
        isGm={role === 'gm'}
        initialCharacter={formState.character}
        onClose={() => setFormState({ isOpen: false, mode: 'create' })}
        onSave={handleSaveCharacter}
        onDelete={handleDeleteCharacter}
      />

      {meta.gmPinHash && (
        <GmPinModal
          isOpen={isPinModalOpen}
          expectedHash={meta.gmPinHash}
          onSuccess={() => {
            setIsPinModalOpen(false);
            selectGm(null);
          }}
          onClose={() => setIsPinModalOpen(false)}
        />
      )}

      <GmSettingsModal
        isOpen={isGmSettingsOpen}
        hasPin={Boolean(meta.gmPinHash)}
        onSavePinHash={updateGmPinHash}
        onSeedCharacters={() => seedInitialCharacters(characters.map((c) => c.id))}
        onClose={() => setIsGmSettingsOpen(false)}
      />

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 rounded border-2 border-[#1b1a17] bg-[#1e2629] px-4 py-2.5 font-mono text-xs font-bold text-[#e8a317] shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
