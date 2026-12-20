import { useEffect, useState } from 'react';
import { GmSettingsModal } from './components/gm/GmSettingsModal';
import { LevelSystemModal } from './components/gm/LevelSystemModal';
import { TopBar } from './components/layout/TopBar';
import { QuestFormModal } from './components/quests/QuestFormModal';
import { RulesReferenceDrawer } from './components/reference/RulesReferenceDrawer';
import { FactionFormModal } from './components/reputation/FactionFormModal';
import { CharacterFormModal } from './components/sheet/CharacterFormModal';
import {
  CHANGELOG_RELEASES,
  LATEST_APP_VERSION,
} from './domain/changelog';
import {
  formatRewardSummary,
  getEffectiveQuestReward,
  getQuestBranch,
  getQuestRecipients,
  hasNumericReward,
} from './domain/quests';
import {
  applyReputationDelta,
  createFaction,
  deleteFactionFromList,
  formatReputationDelta,
  formatReputationScore,
  removeFactionKeyFromReputation,
  updateFactionInList,
} from './domain/reputation';
import { createEmptyMainSkills, createEmptySubSkills } from './domain/rules';
import type {
  CampaignMetaDoc,
  CharacterDoc,
  FactionDef,
  GameEventDoc,
  LevelSystemConfig,
  QuestDoc,
  QuestStatus,
  ReferenceGuideDoc,
  ReputationEventDoc,
} from './domain/types';
import { useChangelogSeen } from './hooks/useChangelogSeen';
import { useSessionRole } from './hooks/useSessionRole';
import { ChangelogPage } from './pages/ChangelogPage';
import { CharacterSheetPage } from './pages/CharacterSheetPage';
import { GmDashboardPage } from './pages/GmDashboardPage';
import { LoginPage } from './pages/LoginPage';
import { RoleSelectPage } from './pages/RoleSelectPage';
import { logoutParty, subscribeAuth, type AuthState } from './services/firebase/auth';
import {
  deleteCharacter,
  patchCharacter,
  saveCharacter,
  seedInitialCharacters,
  subscribeCharacters,
} from './services/firebase/characters';
import {
  clearDevGameEvents,
  logGameEvent,
  subscribeGameEvents,
} from './services/firebase/events';
import {
  resetDevSandbox,
  syncProdDataToDevSandbox,
} from './services/firebase/devSandbox';
import { setDevSandboxEnabled } from './services/firebase/storageScope';
import {
  subscribeCampaignMeta,
  updateFactions,
  updateGmPinHash,
  updateLevelSystem,
  updateReferenceGuide,
} from './services/firebase/meta';
import {
  deleteQuest,
  patchQuest,
  saveQuest,
  subscribeQuests,
} from './services/firebase/quests';
import {
  clearDevReputationEvents,
  deleteReputationEvent,
  deleteReputationEventsByFaction,
  logReputationEvent,
  subscribeReputationEvents,
  updateReputationEventReason,
} from './services/firebase/reputationEvents';

export function App() {
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    isLoading: true,
    isDemoMode: false,
    isGmAccount: false,
    isDeveloper: false,
    userEmail: null,
  });

  const [characters, setCharacters] = useState<CharacterDoc[]>([]);
  const [events, setEvents] = useState<GameEventDoc[]>([]);
  const [reputationEvents, setReputationEvents] = useState<ReputationEventDoc[]>([]);
  const [quests, setQuests] = useState<QuestDoc[]>([]);
  const [meta, setMeta] = useState<CampaignMetaDoc>({
    title: 'Позамежні світи',
    gmPinHash: null,
    updatedAt: 0,
  });

  const [busyQuestId, setBusyQuestId] = useState<string | null>(null);
  const [devSandboxMode, setDevSandboxMode] = useState<boolean>(true);
  const [devHideGmQuests, setDevHideGmQuests] = useState<boolean>(true);
  const [toast, setToast] = useState<string | null>(null);
  const [isChangelogOpen, setIsChangelogOpen] = useState(false);
  const [isReferenceOpen, setIsReferenceOpen] = useState(false);
  const [isGmSettingsOpen, setIsGmSettingsOpen] = useState(false);
  const [isLevelSystemOpen, setIsLevelSystemOpen] = useState(false);
  const [formState, setFormState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    character?: CharacterDoc;
  }>({ isOpen: false, mode: 'create' });
  const [questFormState, setQuestFormState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    quest?: QuestDoc;
    defaultAssigneeId?: string;
  }>({ isOpen: false, mode: 'create' });
  const [factionFormState, setFactionFormState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    faction?: FactionDef;
  }>({ isOpen: false, mode: 'create' });

  const { role, characterId, selectPlayer, selectGm, clearSelection } = useSessionRole();
  const { hasUnseenUpdate, markLatestSeen } = useChangelogSeen(LATEST_APP_VERSION);

  useEffect(() => {
    return subscribeAuth(setAuthState);
  }, []);

  const isDevSandboxActive = authState.isDeveloper && devSandboxMode;

  useEffect(() => {
    if (!authState.isAuthenticated) {
      setIsChangelogOpen(false);
      setDevSandboxEnabled(true);
      setDevSandboxMode(true);
      setDevHideGmQuests(true);
      setCharacters([]);
      setEvents([]);
      setReputationEvents([]);
      setQuests([]);
      setMeta({
        title: 'Позамежні світи',
        gmPinHash: null,
        factions: [],
        updatedAt: 0,
      });
      return;
    }
    setDevSandboxEnabled(devSandboxMode);
    const scopeOpts = { isDev: isDevSandboxActive };
    const unsubChars = subscribeCharacters(setCharacters, undefined, scopeOpts);
    const unsubMeta = subscribeCampaignMeta(setMeta, scopeOpts);
    const unsubQuests = subscribeQuests(setQuests, undefined, scopeOpts);
    const unsubEvents = subscribeGameEvents(setEvents, undefined, scopeOpts);
    const unsubRepEvents = subscribeReputationEvents(
      setReputationEvents,
      undefined,
      scopeOpts,
    );
    return () => {
      unsubChars();
      unsubMeta();
      unsubQuests();
      unsubEvents();
      unsubRepEvents();
    };
  }, [authState.isAuthenticated, devSandboxMode, isDevSandboxActive]);

  const isGmSessionAuthorized =
    role !== 'gm' || authState.isDeveloper || authState.isGmAccount;

  useEffect(() => {
    if (!authState.isAuthenticated || role !== 'gm') return;
    if (!authState.isGmAccount && !authState.isDeveloper) {
      clearSelection();
      setIsGmSettingsOpen(false);
      const msg = 'Доступ до панелі можливий лише через вхід Генерального директора.';
      setToast(msg);
      window.setTimeout(() => {
        setToast((curr) => (curr === msg ? null : curr));
      }, 2600);
    }
  }, [
    authState.isAuthenticated,
    authState.isGmAccount,
    authState.isDeveloper,
    role,
    clearSelection,
  ]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const handleLogout = async () => {
    setIsChangelogOpen(false);
    clearSelection();
    await logoutParty();
  };

  const handleToggleChangelog = () => {
    setIsChangelogOpen((prev) => {
      const next = !prev;
      if (next) markLatestSeen();
      return next;
    });
  };

  const handleSwitchRole = () => {
    setIsChangelogOpen(false);
    clearSelection();
  };

  const handleRequestGmAccess = () => {
    if (authState.isDeveloper || authState.isGmAccount) {
      selectGm(null, null);
    }
  };

  const handleSaveGmPinHash = async (hash: string | null) => {
    await updateGmPinHash(hash);
    if (role === 'gm') {
      selectGm(characterId, hash);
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

  const handleResetAllPartySkills = async (): Promise<number> => {
    const targets = characters.filter(
      (char) =>
        Object.values(char.lockedMainSkills).some((v) => v > 0) ||
        Object.values(char.lockedSubSkills).some((v) => v > 0),
    );
    if (targets.length === 0) return 0;

    await Promise.all(
      targets.map((char) =>
        patchCharacter(char.id, {
          lockedMainSkills: createEmptyMainSkills(),
          lockedSubSkills: createEmptySubSkills(),
        }),
      ),
    );
    await logGameEvent({
      characterId: 'party',
      characterName: 'Уся партія',
      actor: 'gm',
      type: 'gm_edit',
      summary: `GM скинув очки навичок для перерозподілу (${targets.length})`,
    });
    showToast(`Скинуто очки навичок для персонажів: ${targets.length}`);
    return targets.length;
  };

  const handleSaveReferenceGuide = async (guide: ReferenceGuideDoc | null): Promise<void> => {
    await updateReferenceGuide(guide);
    await logGameEvent({
      characterId: 'party',
      characterName: 'Довідник Halcyon',
      actor: 'gm',
      type: 'gm_edit',
      summary: guide
        ? 'GM оновив довідник правил'
        : 'GM скинув довідник правил до стандартного',
    });
    showToast(
      guide
        ? 'Довідник правил збережено ✓'
        : 'Довідник повернуто до стандартних правил',
    );
  };

  const handleSaveLevelSystem = async (
    config: LevelSystemConfig | null,
  ): Promise<void> => {
    await updateLevelSystem(config);
    await logGameEvent({
      characterId: 'party',
      characterName: 'Уся партія',
      actor: 'gm',
      type: 'gm_edit',
      summary: config
        ? `GM оновив систему рівнів (${config.thresholds.length} рів., старт ${config.startingSkillPoints}, +${config.pointsPerLevel}/рів.)`
        : 'GM скинув систему рівнів до стандартної',
    });
    showToast(
      config
        ? 'Систему рівнів збережено ✓'
        : 'Систему рівнів повернуто до стандартної',
    );
  };

  const factions = meta.factions ?? [];

  const handleSaveFaction = async (payload: {
    id?: string;
    name: string;
    description?: string;
    hiddenFromPlayers: boolean;
  }) => {
    if (payload.id) {
      const next = updateFactionInList(factions, payload.id, {
        name: payload.name,
        description: payload.description,
        hiddenFromPlayers: payload.hiddenFromPlayers,
      });
      await updateFactions(next);
      showToast(`Оновлено фракцію: ${payload.name}`);
    } else {
      const created = createFaction({
        name: payload.name,
        description: payload.description,
        hiddenFromPlayers: payload.hiddenFromPlayers,
      });
      await updateFactions([...factions, created]);
      showToast(`Створено фракцію: ${created.name}`);
    }
  };

  const handleToggleFactionVisibility = async (faction: FactionDef) => {
    const nextHidden = !faction.hiddenFromPlayers;
    const next = updateFactionInList(factions, faction.id, {
      hiddenFromPlayers: nextHidden,
    });
    await updateFactions(next);
    showToast(
      nextHidden
        ? `Фракцію «${faction.name}» приховано від гравців`
        : `Фракцію «${faction.name}» відкрито для гравців`,
    );
  };

  const handleDeleteFaction = async (faction: FactionDef) => {
    const nextFactions = deleteFactionFromList(factions, faction.id);
    await updateFactions(nextFactions);
    const affectedChars = characters.filter(
      (c) => c.reputation && faction.id in c.reputation,
    );
    await Promise.all([
      ...affectedChars.map((c) =>
        patchCharacter(c.id, {
          reputation: removeFactionKeyFromReputation(c.reputation, faction.id),
        }),
      ),
      deleteReputationEventsByFaction(reputationEvents, faction.id),
    ]);
    await logGameEvent({
      characterId: 'party',
      characterName: 'Уся партія',
      actor: 'gm',
      type: 'gm_edit',
      summary: `GM видалив фракцію «${faction.name}»`,
    });
    showToast(`Видалено фракцію: ${faction.name}`);
  };

  const handleAdjustCharacterReputation = async (
    character: CharacterDoc,
    faction: FactionDef,
    delta: number,
    reason?: string,
  ) => {
    const res = applyReputationDelta(character, faction.id, delta);
    if (res.next === res.previous) {
      if (res.clampedByTrait) {
        showToast(`${character.name}: досягнуто межі риси`);
      }
      return;
    }
    await patchCharacter(character.id, {
      reputation: {
        ...(character.reputation ?? {}),
        [faction.id]: res.next,
      },
    });
    const reasonSuffix = reason ? ` • ${reason}` : '';
    await Promise.all([
      logReputationEvent({
        factionId: faction.id,
        factionName: faction.name,
        scope: 'character',
        characterId: character.id,
        characterName: character.name,
        delta: res.appliedDelta,
        previous: res.previous,
        next: res.next,
        reason,
      }),
      logGameEvent({
        characterId: character.id,
        characterName: character.name,
        actor: 'gm',
        type: 'reputation_change',
        summary: `Репутація «${faction.name}»: ${formatReputationScore(res.previous)} → ${formatReputationScore(res.next)} (${formatReputationDelta(res.appliedDelta)})${reasonSuffix}`,
      }),
    ]);
  };

  const handleAdjustPartyReputation = async (
    faction: FactionDef,
    delta: number,
    reason?: string,
  ) => {
    const evaluated = characters.map((char) => ({
      char,
      res: applyReputationDelta(char, faction.id, delta),
    }));
    const updates = evaluated.filter((item) => item.res.next !== item.res.previous);

    if (updates.length === 0) {
      showToast(`Репутацію «${faction.name}» не змінено (досягнуто межі)`);
      return;
    }

    await Promise.all(
      updates.map(({ char, res }) =>
        patchCharacter(char.id, {
          reputation: {
            ...(char.reputation ?? {}),
            [faction.id]: res.next,
          },
        }),
      ),
    );

    const clampedNames = evaluated
      .filter((item) => item.res.clampedByTrait !== null)
      .map((item) => item.char.name);
    const reasonSuffix = reason ? ` • ${reason}` : '';
    const clampedSuffix =
      clampedNames.length > 0 ? ` (обмежено рисою: ${clampedNames.join(', ')})` : '';

    await Promise.all([
      logReputationEvent({
        factionId: faction.id,
        factionName: faction.name,
        scope: 'party',
        characterId: 'party',
        characterName: 'Уся партія',
        delta,
        reason,
        clampedNames,
      }),
      logGameEvent({
        characterId: 'party',
        characterName: 'Уся партія',
        actor: 'gm',
        type: 'reputation_change',
        summary: `Репутація «${faction.name}» для партії (${formatReputationDelta(delta)})${reasonSuffix}${clampedSuffix}`,
      }),
    ]);
    showToast(`Репутація «${faction.name}»: ${formatReputationDelta(delta)} для партії`);
  };

  const handleUpdateReputationEventReason = async (
    eventId: string,
    reason: string,
  ) => {
    await updateReputationEventReason(eventId, reason);
    showToast(reason.trim() ? 'Коментар збережено' : 'Коментар очищено');
  };

  const handleDeleteReputationEvent = async (eventId: string) => {
    await deleteReputationEvent(eventId);
    showToast('Запис видалено з історії репутації');
  };

  const getQuestTargetMeta = (quest: QuestDoc): { id: string; label: string } => {
    if (quest.scope === 'party') {
      return { id: 'party', label: 'Уся партія' };
    }
    const recipients = getQuestRecipients(quest, characters);
    if (recipients.length === 1) {
      return { id: recipients[0].id, label: recipients[0].name };
    }
    if (recipients.length > 1) {
      return { id: 'party', label: recipients.map((c) => c.name).join(', ') };
    }
    return { id: 'party', label: 'Вибірковий квест' };
  };

  const handleSaveQuest = async (quest: QuestDoc) => {
    const isNew = questFormState.mode === 'create';
    const questToSave: QuestDoc =
      isNew && authState.isDeveloper ? { ...quest, createdByDev: true } : quest;
    await saveQuest(questToSave);
    const target = getQuestTargetMeta(questToSave);
    await logGameEvent({
      characterId: target.id,
      characterName: target.label,
      actor: 'gm',
      type: 'quest_change',
      summary: isNew
        ? `Новий квест: «${questToSave.title}»`
        : `Оновлено квест: «${questToSave.title}»`,
    });
    showToast(
      isNew ? `Створено квест: ${questToSave.title}` : `Оновлено квест: ${questToSave.title}`,
    );
  };

  const handleToggleQuestObjective = async (
    quest: QuestDoc,
    objectiveId: string,
    branchId?: string,
  ) => {
    if (busyQuestId) return;
    setBusyQuestId(quest.id);
    try {
      if (branchId && quest.branches) {
        const nextBranches = quest.branches.map((branch) =>
          branch.id === branchId
            ? {
                ...branch,
                objectives: branch.objectives.map((obj) =>
                  obj.id === objectiveId ? { ...obj, done: !obj.done } : obj,
                ),
              }
            : branch,
        );
        await patchQuest(quest.id, { branches: nextBranches });
      } else {
        const nextObjectives = quest.objectives.map((obj) =>
          obj.id === objectiveId ? { ...obj, done: !obj.done } : obj,
        );
        await patchQuest(quest.id, { objectives: nextObjectives });
      }
    } catch {
      showToast('Не вдалося оновити підзавдання.');
    } finally {
      setBusyQuestId(null);
    }
  };

  const handleCompleteQuest = async (
    quest: QuestDoc,
    grantRewards: boolean,
    branchId?: string,
  ) => {
    if (busyQuestId) return;
    setBusyQuestId(quest.id);
    try {
      const now = Date.now();
      const effectiveReward = getEffectiveQuestReward(quest, branchId);
      const chosenBranch = getQuestBranch(quest, branchId);
      const isRegrant = Boolean(quest.rewardGranted);
      const shouldGrant = grantRewards && hasNumericReward(effectiveReward);
      const recipients = shouldGrant ? getQuestRecipients(quest, characters) : [];

      await patchQuest(quest.id, {
        status: 'completed',
        completedAt: now,
        ...(branchId ? { completedBranchId: branchId } : {}),
        ...(shouldGrant ? { rewardGranted: true } : {}),
      });

      if (shouldGrant && recipients.length > 0) {
        const xpDelta = effectiveReward.rewardXp ?? 0;
        const bitsDelta = effectiveReward.rewardBits ?? 0;
        await Promise.all(
          recipients.map((char) => {
            const patch: Partial<CharacterDoc> = {};
            if (xpDelta > 0) patch.xp = char.xp + xpDelta;
            if (bitsDelta !== 0) patch.bits = Math.max(0, char.bits + bitsDelta);
            return patchCharacter(char.id, patch);
          }),
        );
      }

      const target = getQuestTargetMeta(quest);
      const rewardSummary = shouldGrant ? formatRewardSummary(effectiveReward) : '';
      const branchSuffix = chosenBranch ? ` — шлях «${chosenBranch.title}»` : '';
      const grantLabel = isRegrant ? 'повторно видано' : 'видано';
      await logGameEvent({
        characterId: target.id,
        characterName: target.label,
        actor: 'gm',
        type: 'quest_change',
        summary:
          shouldGrant && rewardSummary
            ? `Виконано квест «${quest.title}»${branchSuffix} (${grantLabel}: ${rewardSummary})`
            : `Виконано квест «${quest.title}»${branchSuffix}`,
      });

      showToast(
        shouldGrant
          ? `Квест виконано, нагороду нараховано (${recipients.length}) ✓`
          : `Квест «${quest.title}» позначено виконаним`,
      );
    } catch {
      showToast('Не вдалося завершити квест. Перевірте з’єднання.');
    } finally {
      setBusyQuestId(null);
    }
  };

  const handleSetQuestStatus = async (quest: QuestDoc, status: QuestStatus) => {
    if (busyQuestId) return;
    setBusyQuestId(quest.id);
    try {
      await patchQuest(quest.id, {
        status,
        ...(status === 'failed' ? { completedAt: Date.now() } : {}),
      });
      const target = getQuestTargetMeta(quest);
      const label =
        status === 'failed'
          ? `Квест «${quest.title}» провалено`
          : `Квест «${quest.title}» повернуто в активні`;
      await logGameEvent({
        characterId: target.id,
        characterName: target.label,
        actor: 'gm',
        type: 'quest_change',
        summary: label,
      });
      showToast(label);
    } catch {
      showToast('Не вдалося оновити статус квесту.');
    } finally {
      setBusyQuestId(null);
    }
  };

  const handleRevealQuest = async (quest: QuestDoc, category: 'main' | 'side') => {
    if (busyQuestId) return;
    setBusyQuestId(quest.id);
    try {
      await patchQuest(quest.id, { category });
      const target = getQuestTargetMeta(quest);
      const categoryLabel = category === 'main' ? 'Основний' : 'Побічний';
      await logGameEvent({
        characterId: target.id,
        characterName: target.label,
        actor: 'gm',
        type: 'quest_change',
        summary: `Розкрито квест «${quest.title}» (${categoryLabel})`,
      });
      showToast(`Квест «${quest.title}» розкрито для гравців`);
    } catch {
      showToast('Не вдалося розкрити квест.');
    } finally {
      setBusyQuestId(null);
    }
  };

  const handleDeleteQuest = async (quest: QuestDoc) => {
    if (busyQuestId) return;
    setBusyQuestId(quest.id);
    try {
      await deleteQuest(quest.id);
      const target = getQuestTargetMeta(quest);
      await logGameEvent({
        characterId: target.id,
        characterName: target.label,
        actor: 'gm',
        type: 'quest_change',
        summary: `Видалено квест: «${quest.title}»`,
      });
      showToast(`Квест «${quest.title}» видалено`);
    } catch {
      showToast('Не вдалося видалити квест.');
    } finally {
      setBusyQuestId(null);
    }
  };

  const handleClearDevEvents = async () => {
    if (!authState.isDeveloper) return;
    try {
      await clearDevGameEvents({ isDev: true });
      showToast('DEV-лог подій очищено');
    } catch {
      showToast('Не вдалося очистити DEV-лог подій.');
    }
  };

  const handleClearDevReputationEvents = async () => {
    if (!authState.isDeveloper) return;
    try {
      await clearDevReputationEvents({ isDev: true });
      showToast('DEV-історію репутації очищено');
    } catch {
      showToast('Не вдалося очистити DEV-історію репутації.');
    }
  };

  const handleToggleDevDataSource = () => {
    if (!authState.isDeveloper) return;
    if (devSandboxMode) {
      const confirmed = window.confirm(
        'Перемкнутися на БОЙОВУ базу гри? Будь-які зміни впливатимуть на реальну кампанію.',
      );
      if (!confirmed) return;
      setDevSandboxEnabled(false);
      setDevSandboxMode(false);
      setDevHideGmQuests(true);
      showToast('Відкрито БОЙОВУ базу (анти-спойлер квестів увімкнено)');
    } else {
      setDevSandboxEnabled(true);
      setDevSandboxMode(true);
      showToast('Повернуто в ізольовану DEV-пісочницю');
    }
  };

  const handleToggleDevHideGmQuests = () => {
    setDevHideGmQuests((prev) => {
      const next = !prev;
      showToast(
        next
          ? 'Анти-спойлер увімкнено: бойові квести Генерального директора приховані'
          : 'Анти-спойлер вимкнено: показано всі бойові квести',
      );
      return next;
    });
  };

  const handleSyncProdToDev = async (): Promise<number> => {
    if (!authState.isDeveloper) return 0;
    const result = await syncProdDataToDevSandbox({ isDev: true });
    showToast(
      `Скопійовано в DEV: анкет ${result.charactersCopied}${result.metaCopied ? ' + довідник і фракції' : ''}`,
    );
    return result.charactersCopied;
  };

  const handleResetDevSandbox = async (): Promise<void> => {
    if (!authState.isDeveloper) return;
    await resetDevSandbox({ isDev: true });
    if (role === 'gm' && characterId) {
      selectGm(null);
    } else if (role === 'player') {
      clearSelection();
    }
    showToast('DEV-пісочницю повністю очищено');
  };

  if (authState.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#e5ddd0] font-mono text-sm">
        Підключення до терміналу Halcyon...
      </div>
    );
  }

  if (!authState.isAuthenticated) {
    return <LoginPage onGmLoginSuccess={() => selectGm(null, null)} />;
  }

  const activeCharacter = characterId
    ? characters.find((c) => c.id === characterId) ?? null
    : null;

  const isProdSpoilerShieldOn =
    authState.isDeveloper && !isDevSandboxActive && devHideGmQuests;

  const visibleQuests = isDevSandboxActive
    ? quests
    : isProdSpoilerShieldOn
      ? quests.filter((q) => q.createdByDev === true)
      : authState.isDeveloper
        ? quests
        : quests.filter((q) => q.createdByDev !== true);
  const visibleEvents = isProdSpoilerShieldOn
    ? events.filter((e) => e.type !== 'quest_change')
    : events;

  const topSubtitle = isChangelogOpen
    ? `Журнал змін • v${LATEST_APP_VERSION}`
    : role === 'gm'
      ? activeCharacter
        ? `Режим GM • Редагування: ${activeCharacter.name}`
        : 'Панель Генерального директора'
      : activeCharacter
        ? `Анкета гравця • ${activeCharacter.name}`
        : 'Вибір персонажа';

  return (
    <div className="min-h-screen bg-[#e5ddd0] text-[#1b1a17]">
      <TopBar
        title="Позамежні світи"
        subtitle={topSubtitle}
        appVersion={LATEST_APP_VERSION}
        hasUnseenChangelog={hasUnseenUpdate}
        isChangelogOpen={isChangelogOpen}
        isDemoMode={authState.isDemoMode}
        isDeveloper={authState.isDeveloper}
        isDevSandbox={devSandboxMode}
        onToggleDevSandbox={handleToggleDevDataSource}
        hideGmQuests={devHideGmQuests}
        onToggleHideGmQuests={handleToggleDevHideGmQuests}
        onOpenChangelog={handleToggleChangelog}
        onOpenReference={() => setIsReferenceOpen(true)}
        onSwitchRole={handleSwitchRole}
        onLogout={handleLogout}
      />

      {isChangelogOpen && (
        <ChangelogPage
          releases={CHANGELOG_RELEASES}
          latestVersion={LATEST_APP_VERSION}
          isDeveloper={authState.isDeveloper}
          onBack={() => setIsChangelogOpen(false)}
        />
      )}

      {!isChangelogOpen && role === null && (
        <RoleSelectPage
          characters={characters}
          levelSystem={meta.levelSystem}
          isGmAccount={authState.isGmAccount}
          isDeveloper={authState.isDeveloper}
          onSelectGm={handleRequestGmAccess}
          onSelectCharacter={(id) => selectPlayer(id)}
          onCreateCharacter={() => setFormState({ isOpen: true, mode: 'create' })}
          onSyncProdToDev={isDevSandboxActive ? handleSyncProdToDev : undefined}
        />
      )}

      {!isChangelogOpen && role === 'player' && activeCharacter && (
        <CharacterSheetPage
          character={activeCharacter}
          characters={characters}
          quests={visibleQuests}
          factions={factions}
          levelSystem={meta.levelSystem}
          mode="player"
          onEditCharacter={(char) =>
            setFormState({ isOpen: true, mode: 'edit', character: char })
          }
          onNotify={showToast}
        />
      )}

      {!isChangelogOpen && role === 'player' && !activeCharacter && (
        <RoleSelectPage
          characters={characters}
          levelSystem={meta.levelSystem}
          isGmAccount={authState.isGmAccount}
          isDeveloper={authState.isDeveloper}
          onSelectGm={handleRequestGmAccess}
          onSelectCharacter={(id) => selectPlayer(id)}
          onCreateCharacter={() => setFormState({ isOpen: true, mode: 'create' })}
          onSyncProdToDev={isDevSandboxActive ? handleSyncProdToDev : undefined}
        />
      )}

      {!isChangelogOpen && role === 'gm' && isGmSessionAuthorized && !activeCharacter && (
        <GmDashboardPage
          characters={characters}
          events={visibleEvents}
          reputationEvents={reputationEvents}
          quests={visibleQuests}
          factions={factions}
          levelSystem={meta.levelSystem}
          busyQuestId={busyQuestId}
          isDeveloper={isDevSandboxActive}
          onClearDevEvents={isDevSandboxActive ? handleClearDevEvents : undefined}
          onClearDevReputationEvents={
            isDevSandboxActive ? handleClearDevReputationEvents : undefined
          }
          onOpenCharacter={(id) => selectGm(id)}
          onCreateCharacter={() => setFormState({ isOpen: true, mode: 'create' })}
          onOpenSettings={() => setIsGmSettingsOpen(true)}
          onCreateQuest={(defaultAssigneeId) =>
            setQuestFormState({ isOpen: true, mode: 'create', defaultAssigneeId })
          }
          onEditQuest={(quest) =>
            setQuestFormState({ isOpen: true, mode: 'edit', quest })
          }
          onToggleQuestObjective={handleToggleQuestObjective}
          onCompleteQuest={handleCompleteQuest}
          onSetQuestStatus={handleSetQuestStatus}
          onRevealQuest={handleRevealQuest}
          onDeleteQuest={handleDeleteQuest}
          onCreateFaction={() => setFactionFormState({ isOpen: true, mode: 'create' })}
          onEditFaction={(faction) =>
            setFactionFormState({ isOpen: true, mode: 'edit', faction })
          }
          onToggleFactionVisibility={handleToggleFactionVisibility}
          onDeleteFaction={handleDeleteFaction}
          onAdjustCharacterReputation={handleAdjustCharacterReputation}
          onAdjustPartyReputation={handleAdjustPartyReputation}
          onUpdateReputationEventReason={handleUpdateReputationEventReason}
          onDeleteReputationEvent={handleDeleteReputationEvent}
        />
      )}

      {!isChangelogOpen && role === 'gm' && isGmSessionAuthorized && activeCharacter && (
        <CharacterSheetPage
          character={activeCharacter}
          characters={characters}
          quests={visibleQuests}
          factions={factions}
          levelSystem={meta.levelSystem}
          mode="gm"
          busyQuestId={busyQuestId}
          onEditCharacter={(char) =>
            setFormState({ isOpen: true, mode: 'edit', character: char })
          }
          onBackToGm={() => selectGm(null)}
          onCreateQuest={(defaultAssigneeId) =>
            setQuestFormState({ isOpen: true, mode: 'create', defaultAssigneeId })
          }
          onEditQuest={(quest) =>
            setQuestFormState({ isOpen: true, mode: 'edit', quest })
          }
          onToggleQuestObjective={handleToggleQuestObjective}
          onCompleteQuest={handleCompleteQuest}
          onSetQuestStatus={handleSetQuestStatus}
          onRevealQuest={handleRevealQuest}
          onDeleteQuest={handleDeleteQuest}
          onAdjustReputation={handleAdjustCharacterReputation}
        />
      )}

      <RulesReferenceDrawer
        isOpen={isReferenceOpen}
        isGm={role === 'gm' && isGmSessionAuthorized}
        customGuide={meta.referenceGuide}
        onSaveGuide={handleSaveReferenceGuide}
        onClose={() => setIsReferenceOpen(false)}
      />

      <CharacterFormModal
        isOpen={formState.isOpen}
        mode={formState.mode}
        isGm={role === 'gm' && isGmSessionAuthorized}
        initialCharacter={formState.character}
        onClose={() => setFormState({ isOpen: false, mode: 'create' })}
        onSave={handleSaveCharacter}
        onDelete={handleDeleteCharacter}
      />

      <GmSettingsModal
        isOpen={isGmSettingsOpen && isGmSessionAuthorized}
        hasPin={Boolean(meta.gmPinHash)}
        characterCount={characters.length}
        isDemoMode={authState.isDemoMode}
        isDeveloper={isDevSandboxActive}
        onSavePinHash={handleSaveGmPinHash}
        onOpenLevelSystem={() => setIsLevelSystemOpen(true)}
        onSeedCharacters={
          isDevSandboxActive
            ? () =>
                seedInitialCharacters(
                  characters.map((c) => c.id),
                  { isDev: true },
                )
            : undefined
        }
        onResetAllPartySkills={handleResetAllPartySkills}
        onSyncProdToDev={isDevSandboxActive ? handleSyncProdToDev : undefined}
        onResetDevSandbox={isDevSandboxActive ? handleResetDevSandbox : undefined}
        onClose={() => setIsGmSettingsOpen(false)}
      />

      {isGmSessionAuthorized && (
        <LevelSystemModal
          isOpen={isLevelSystemOpen}
          currentConfig={meta.levelSystem}
          characters={characters}
          onSave={handleSaveLevelSystem}
          onClose={() => setIsLevelSystemOpen(false)}
        />
      )}

      {role === 'gm' && isGmSessionAuthorized && (
        <QuestFormModal
          isOpen={questFormState.isOpen}
          mode={questFormState.mode}
          characters={characters}
          initialQuest={questFormState.quest}
          defaultAssigneeId={questFormState.defaultAssigneeId}
          onSave={handleSaveQuest}
          onClose={() => setQuestFormState({ isOpen: false, mode: 'create' })}
        />
      )}

      {role === 'gm' && isGmSessionAuthorized && (
        <FactionFormModal
          isOpen={factionFormState.isOpen}
          mode={factionFormState.mode}
          initialFaction={factionFormState.faction}
          onSave={handleSaveFaction}
          onClose={() => setFactionFormState({ isOpen: false, mode: 'create' })}
        />
      )}

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 rounded border-2 border-[#1b1a17] bg-[#1e2629] px-4 py-2.5 font-mono text-xs font-bold text-[#e8a317] shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
