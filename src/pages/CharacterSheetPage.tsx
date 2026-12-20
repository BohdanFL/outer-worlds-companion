import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Coins, Heart, Pencil, Shield, User } from 'lucide-react';
import { CharacterQuestsPanel } from '../components/quests/CharacterQuestsPanel';
import { CharacterReputationPanel } from '../components/reputation/CharacterReputationPanel';
import { ArmorStars } from '../components/sheet/ArmorStars';
import {
    BiographyCard,
    BitsCounter,
    InventoryAndNotesPanel,
    SignatureBlock,
} from '../components/sheet/BioAndNotesPanel';
import {
    CorporationStamp,
    OuterWorldsLogo,
} from '../components/sheet/HalcyonStamps';
import { HealthCertificate } from '../components/sheet/HealthCertificate';
import { InjuriesPanel } from '../components/sheet/InjuriesPanel';
import { LevelXpPanel } from '../components/sheet/LevelXpPanel';
import { OrnateFrame, ScrollNameplate } from '../components/sheet/OrnateFrames';
import { SkillMatrix } from '../components/sheet/SkillMatrix';
import {
    getProfessionName,
    getTraitName,
    PROFESSION_MAP,
    resolveCharacterGender,
    TRAIT_MAP,
} from '../domain/constants';
import { filterQuestsForCharacter } from '../domain/quests';
import {
    canCharacterSeeReputation,
    formatReputationDelta,
    getEffectiveReputation,
    getReputationTier,
    getVisibleFactions,
} from '../domain/reputation';
import {
    computeCharacterStats,
    createEmptyDraftSkills,
    createEmptyMainSkills,
    createEmptySubSkills,
    summarizeDraftChanges,
} from '../domain/rules';
import type {
    CharacterDoc,
    CharacterDraftSkills,
    FactionDef,
    LevelSystemConfig,
    MainSkillId,
    QuestDoc,
    QuestStatus,
    SubSkillId,
} from '../domain/types';
import { patchCharacter } from '../services/firebase/characters';
import { logGameEvent } from '../services/firebase/events';

interface CharacterSheetPageProps {
    character: CharacterDoc;
    characters: readonly CharacterDoc[];
    quests: readonly QuestDoc[];
    factions: readonly FactionDef[];
    levelSystem?: LevelSystemConfig | null;
    mode: 'player' | 'gm';
    busyQuestId?: string | null;
    onEditCharacter: (char: CharacterDoc) => void;
    onBackToGm?: () => void;
    onNotify?: (message: string) => void;
    onCreateQuest?: (defaultAssigneeId?: string) => void;
    onEditQuest?: (quest: QuestDoc) => void;
    onToggleQuestObjective?: (quest: QuestDoc, objectiveId: string, branchId?: string) => void;
    onCompleteQuest?: (quest: QuestDoc, grantRewards: boolean, branchId?: string) => void;
    onSetQuestStatus?: (quest: QuestDoc, status: QuestStatus) => void;
    onRevealQuest?: (quest: QuestDoc, category: 'main' | 'side') => void;
    onDeleteQuest?: (quest: QuestDoc) => void;
    onAdjustReputation?: (
        character: CharacterDoc,
        faction: FactionDef,
        delta: number,
    ) => void;
}

type MobileTab = 'profile' | 'skills' | 'quests' | 'inventory' | 'reputation';

export function CharacterSheetPage({
    character,
    characters,
    quests,
    factions,
    levelSystem,
    mode,
    busyQuestId = null,
    onEditCharacter,
    onBackToGm,
    onNotify,
    onCreateQuest,
    onEditQuest,
    onToggleQuestObjective,
    onCompleteQuest,
    onSetQuestStatus,
    onRevealQuest,
    onDeleteQuest,
    onAdjustReputation,
}: CharacterSheetPageProps) {
    const isGm = mode === 'gm';
    const [mobileTab, setMobileTab] = useState<MobileTab>('profile');
    const [draft, setDraft] = useState<CharacterDraftSkills>(
        createEmptyDraftSkills,
    );
    const seenActiveQuestIdsRef = useRef<Set<string> | null>(null);
    const seenReputationRef = useRef<Record<string, number> | null>(null);

    useEffect(() => {
        setDraft(createEmptyDraftSkills());
        seenActiveQuestIdsRef.current = null;
        seenReputationRef.current = null;
    }, [character.id]);

    const visiblePlayerFactions = useMemo(
        () => getVisibleFactions(factions, 'player'),
        [factions],
    );
    const showReputationSection = isGm || visiblePlayerFactions.length > 0;

    useEffect(() => {
        if (mobileTab === 'reputation' && !showReputationSection) {
            setMobileTab('profile');
        }
    }, [mobileTab, showReputationSection]);

    useEffect(() => {
        if (isGm || !onNotify || !canCharacterSeeReputation(character, 'player')) {
            seenReputationRef.current = null;
            return;
        }
        const currentScores: Record<string, number> = {};
        for (const faction of visiblePlayerFactions) {
            currentScores[faction.id] = getEffectiveReputation(character, faction.id);
        }
        if (seenReputationRef.current === null) {
            seenReputationRef.current = currentScores;
            return;
        }
        const prev = seenReputationRef.current;
        const changed: { faction: FactionDef; delta: number; next: number }[] = [];
        for (const faction of visiblePlayerFactions) {
            const prevVal = prev[faction.id];
            const nextVal = currentScores[faction.id];
            if (prevVal !== undefined && nextVal !== prevVal) {
                changed.push({
                    faction,
                    delta: Math.round((nextVal - prevVal) * 2) / 2,
                    next: nextVal,
                });
            }
        }
        seenReputationRef.current = currentScores;
        if (changed.length === 1) {
            const item = changed[0];
            onNotify(
                `Репутація «${item.faction.name}»: ${formatReputationDelta(item.delta)} (${getReputationTier(item.next).label})`,
            );
        } else if (changed.length > 1) {
            onNotify(`Оновлено репутацію з фракціями (${changed.length})`);
        }
    }, [
        visiblePlayerFactions,
        character.reputation,
        character.traitIds,
        isGm,
        onNotify,
        character,
    ]);

    const characterActiveQuests = useMemo(
        () =>
            filterQuestsForCharacter(quests, character.id, {
                includeSecret: isGm,
            }).filter((q) => q.status === 'active'),
        [quests, character.id, isGm],
    );

    useEffect(() => {
        if (isGm || !onNotify) return;
        const currentIds = new Set(characterActiveQuests.map((q) => q.id));
        if (seenActiveQuestIdsRef.current === null) {
            seenActiveQuestIdsRef.current = currentIds;
            return;
        }
        const newlyAdded = characterActiveQuests.filter(
            (q) => !seenActiveQuestIdsRef.current?.has(q.id),
        );
        seenActiveQuestIdsRef.current = currentIds;
        if (newlyAdded.length === 1) {
            onNotify(`Новий квест: «${newlyAdded[0].title}»`);
        } else if (newlyAdded.length > 1) {
            onNotify(`Нові квести (${newlyAdded.length})`);
        }
    }, [characterActiveQuests, isGm, onNotify]);

    const stats = useMemo(
        () => computeCharacterStats(character, isGm ? undefined : draft, levelSystem),
        [character, draft, isGm, levelSystem],
    );

    const characterGender = resolveCharacterGender(character);
    const profession = PROFESSION_MAP[character.professionId];
    const professionName = getProfessionName(profession, characterGender) || character.professionId;
    const traits = character.traitIds
        .map((id) => TRAIT_MAP[id])
        .filter(Boolean);
    const actor = isGm ? 'gm' : 'player';

    const handleHpChange = async (nextHp: number) => {
        if (nextHp === character.hpCurrent) return;
        const diff = nextHp - character.hpCurrent;
        const sign = diff > 0 ? `+${diff}` : `${diff}`;
        await patchCharacter(character.id, { hpCurrent: nextHp });
        await logGameEvent({
            characterId: character.id,
            characterName: character.name,
            actor,
            type: 'hp_change',
            summary: `ОЗ: ${character.hpCurrent} → ${nextHp} (${sign})`,
        });
    };

    const handleArmorChange = async (nextArmor: number) => {
        if (nextArmor === character.armor) return;
        await patchCharacter(character.id, { armor: nextArmor });
        await logGameEvent({
            characterId: character.id,
            characterName: character.name,
            actor,
            type: 'armor_change',
            summary: `Броня: ${character.armor} → ${nextArmor} ★`,
        });
    };

    const handleXpChange = async (nextXp: number, deltaLabel: string) => {
        if (nextXp === character.xp) return;
        await patchCharacter(character.id, { xp: nextXp });
        await logGameEvent({
            characterId: character.id,
            characterName: character.name,
            actor,
            type: 'xp_change',
            summary: `Досвід: ${character.xp} → ${nextXp} ОД (${deltaLabel})`,
        });
    };

    const handleBitsChange = async (nextBits: number, summary: string) => {
        await patchCharacter(character.id, { bits: nextBits });
        await logGameEvent({
            characterId: character.id,
            characterName: character.name,
            actor,
            type: 'bits_change',
            summary,
        });
    };

    const handleInjuriesChange = async (
        nextInjuries: string[],
        summary: string,
    ) => {
        await patchCharacter(character.id, { injuries: nextInjuries });
        await logGameEvent({
            characterId: character.id,
            characterName: character.name,
            actor,
            type: 'injury_change',
            summary,
        });
    };

    const handleConfirmDraft = async () => {
        const nextMain = { ...character.lockedMainSkills };
        for (const [k, v] of Object.entries(draft.main)) {
            if (v > 0) {
                const id = k as MainSkillId;
                nextMain[id] = (nextMain[id] ?? 0) + v;
            }
        }

        const nextSub = { ...character.lockedSubSkills };
        for (const [k, v] of Object.entries(draft.sub)) {
            if (v > 0) {
                const id = k as SubSkillId;
                nextSub[id] = (nextSub[id] ?? 0) + v;
            }
        }

        const summary = summarizeDraftChanges(draft);
        await patchCharacter(character.id, {
            lockedMainSkills: nextMain,
            lockedSubSkills: nextSub,
        });
        setDraft(createEmptyDraftSkills());

        if (summary) {
            await logGameEvent({
                characterId: character.id,
                characterName: character.name,
                actor: 'player',
                type: 'level_up_confirm',
                summary: `Прокачування: ${summary}`,
            });
        }
    };

    const handleGmSetMainSkill = async (
        skillId: MainSkillId,
        lockedValue: number,
    ) => {
        const nextMain = {
            ...character.lockedMainSkills,
            [skillId]: lockedValue,
        };
        await patchCharacter(character.id, { lockedMainSkills: nextMain });
        await logGameEvent({
            characterId: character.id,
            characterName: character.name,
            actor: 'gm',
            type: 'gm_edit',
            summary: `GM змінив навичку ${skillId} → ${lockedValue}`,
        });
    };

    const handleGmSetSubSkill = async (
        subId: SubSkillId,
        lockedValue: number,
    ) => {
        const nextSub = { ...character.lockedSubSkills, [subId]: lockedValue };
        await patchCharacter(character.id, { lockedSubSkills: nextSub });
        await logGameEvent({
            characterId: character.id,
            characterName: character.name,
            actor: 'gm',
            type: 'gm_edit',
            summary: `GM змінив піднавичку ${subId} → ${lockedValue}`,
        });
    };

    const handleGmResetAllSkills = async () => {
        await patchCharacter(character.id, {
            lockedMainSkills: createEmptyMainSkills(),
            lockedSubSkills: createEmptySubSkills(),
        });
        setDraft(createEmptyDraftSkills());
        await logGameEvent({
            characterId: character.id,
            characterName: character.name,
            actor: 'gm',
            type: 'gm_edit',
            summary: 'GM скинув усі очки навичок для перерозподілу',
        });
        onNotify?.(`Скинуто очки навичок: ${character.name}`);
    };

    return (
        <main className="mx-auto max-w-[1120px] px-2.5 pb-14 pt-3 sm:px-5 sm:py-6">
            {/* GM return bar */}
            {isGm && onBackToGm && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded border-2 border-[#1e4e5f] bg-[#1e4e5f] px-3.5 py-2 font-mono text-xs text-white shadow">
                    <button
                        type="button"
                        onClick={onBackToGm}
                        className="inline-flex items-center gap-1.5 font-bold hover:underline">
                        <ArrowLeft className="h-4 w-4" />
                        Назад до дашборду GM
                    </button>
                    <button
                        type="button"
                        onClick={() => onEditCharacter(character)}
                        className="inline-flex items-center gap-1.5 rounded bg-[#e8a317] px-3 py-1 text-xs font-bold text-[#16232e] hover:bg-[#f5b935]">
                        <Pencil className="h-3.5 w-3.5" />
                        Редагувати анкету (GM)
                    </button>
                </div>
            )}

            {/* Mobile sticky compact resource bar + 4 tabs */}
            <div
                className={`sticky top-[58px] z-30 -mx-2.5 mb-3 border-b-2 border-[#16232e] bg-[#f2e8d5]/95 px-3 py-2 backdrop-blur sm:top-[62px] sm:-mx-5 sm:px-5 lg:hidden ${
                    isGm && onBackToGm ? '' : '-mt-3 sm:-mt-6'
                }`}>
                <div className="mb-2 flex items-center justify-between gap-2 font-mono text-xs font-bold">
                    <span
                        className={`inline-flex items-center gap-1 ${
                            character.hpCurrent <= 0
                                ? 'text-red-700'
                                : 'text-emerald-900'
                        }`}>
                        <Heart className="h-3.5 w-3.5 fill-current" />
                        {character.hpCurrent}/{stats.maxHp}
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-800">
                        <Shield className="h-3.5 w-3.5" />
                        {character.armor}/5 ★
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#16232e]">
                        <Coins className="h-3.5 w-3.5 text-amber-700" />
                        {character.bits}
                    </span>
                    <span className="rounded bg-[#16232e] px-2 py-0.5 text-[11px] text-[#e8a317]">
                        Рів. {stats.level}
                        {stats.unspentPoints > 0 &&
                            ` (+${stats.unspentPoints})`}
                    </span>
                </div>

                <div
                    className={`grid gap-1 font-mono text-[11px] font-bold ${
                        showReputationSection ? 'grid-cols-5' : 'grid-cols-4'
                    }`}>
                    {(
                        [
                            ['profile', 'Профіль'],
                            [
                                'skills',
                                stats.unspentPoints > 0
                                    ? `Нав. (+${stats.unspentPoints})`
                                    : 'Навички',
                            ],
                            [
                                'quests',
                                characterActiveQuests.length > 0
                                    ? `Квести (${characterActiveQuests.length})`
                                    : 'Квести',
                            ],
                            ['inventory', 'Інвентар'],
                            ...(showReputationSection
                                ? ([['reputation', 'Фракції']] as const)
                                : []),
                        ] as readonly (readonly [MobileTab, string])[]
                    ).map(([id, label]) => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => setMobileTab(id)}
                            className={`truncate rounded px-1 py-1.5 text-center transition ${
                                mobileTab === id
                                    ? 'bg-[#16232e] text-[#e8a317] shadow-sm'
                                    : 'bg-white/70 text-[#16232e]/80 hover:bg-white'
                            }`}>
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            {/* MAIN AUTHENTIC A4 WHITE CHARACTER SHEET (2-column asymmetric blueprint: 58% / 42%) */}
            <article
                className={`a4-sheet relative overflow-x-clip border border-[#16232e]/15 px-3.5 pb-8 pt-4 sm:px-7 sm:pb-10 sm:pt-6 lg:overflow-visible ${
                    mobileTab === 'inventory' ||
                    mobileTab === 'quests' ||
                    mobileTab === 'reputation'
                        ? 'hidden lg:block'
                        : 'block'
                }`}>
                <div className="grid grid-cols-1 gap-x-5 gap-y-6 lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)]">
                    {/* ================= LEFT COLUMN (58%): Identity + Ruled Lines + Larger 8x19 Skills + Signature ================= */}
                    <div className="flex min-w-0 flex-col justify-between gap-5">
                        {/* Upper-left sub-grid: Portrait (left) + Ruled Fields (center) */}
                        <div
                            className={`grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] ${
                                mobileTab === 'profile'
                                    ? 'grid'
                                    : 'hidden lg:grid'
                            }`}>
                            {/* Logo + Ornate Portrait + Scroll Nameplate */}
                            <div className="flex min-w-0 flex-col items-center">
                                <OuterWorldsLogo className="w-[88%] max-w-[235px]" />

                                <OrnateFrame
                                    className="mt-2 w-full max-w-[230px]"
                                    innerClassName="overflow-hidden bg-[#d8d0c1]">
                                    <div className="aspect-[4/5] w-full">
                                        {character.portraitUrl ? (
                                            <img
                                                src={character.portraitUrl}
                                                alt={character.name}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center text-[#16232e]/35">
                                                <User className="h-16 w-16" />
                                            </div>
                                        )}
                                    </div>
                                </OrnateFrame>

                                <ScrollNameplate
                                    name={character.name}
                                    className="mt-2.5 w-full max-w-[235px]"
                                />

                                {!isGm && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            onEditCharacter(character)
                                        }
                                        className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[#1e4e5f] hover:underline">
                                        <Pencil className="h-3 w-3" />
                                        Редагувати анкету
                                    </button>
                                )}
                            </div>

                            {/* Center ruled lines: Profession, Archetype, Traits (bonuses ONLY as hover tooltips!) + Bits + Injuries */}
                            <div className="flex min-w-0 flex-col justify-start gap-3 pt-2 font-mono text-[#16232e] sm:pt-8">
                                <div className="relative border-b border-[#16232e]/80 pb-1 text-[14.5px]">
                                    <span className="font-normal">
                                        Професія:{' '}
                                    </span>
                                    <span
                                        tabIndex={0}
                                        className="group inline-block cursor-help font-bold underline decoration-[#1e4e5f]/40 decoration-dotted underline-offset-4 outline-none">
                                        {professionName}
                                        {profession && (
                                            <span
                                                role="tooltip"
                                                className="pointer-events-none absolute left-0 top-full z-40 mt-1.5 hidden w-full max-w-[260px] rounded border border-[#16232e] bg-[#1e2629] px-2.5 py-1.5 text-[11px] font-normal leading-snug text-[#faf7f0] shadow-lg group-hover:block group-focus-within:block">
                                                <strong className="text-[#e8a317]">
                                                    {professionName}:
                                                </strong>{' '}
                                                {profession.bonusText}
                                            </span>
                                        )}
                                    </span>
                                </div>

                                <div className="border-b border-[#16232e]/80 pb-1 text-[14.5px]">
                                    <span className="font-normal">
                                        Архетип:{' '}
                                    </span>
                                    <span className="font-bold">
                                        {character.archetype || '—'}
                                    </span>
                                </div>

                                <div className="relative border-b border-[#16232e]/80 pb-2 text-[14px] leading-relaxed">
                                    <span className="font-normal">Риси: </span>
                                    {traits.length === 0 ? (
                                        <span className="italic text-[#16232e]/50">
                                            не вказано
                                        </span>
                                    ) : (
                                        <span>
                                            {traits.map((t, i) => (
                                                <span key={t.id}>
                                                    <span
                                                        tabIndex={0}
                                                        className="group inline-block cursor-help font-bold outline-none">
                                                        <span
                                                            className={
                                                                t.polarity ===
                                                                'negative'
                                                                    ? 'underline decoration-red-600 decoration-2 underline-offset-2'
                                                                    : 'underline decoration-[#16232e]/35 decoration-dotted underline-offset-4'
                                                            }>
                                                            {getTraitName(t, characterGender)}
                                                        </span>
                                                        <span
                                                            role="tooltip"
                                                            className="pointer-events-none absolute left-0 top-full z-40 mt-1.5 hidden w-full max-w-[260px] rounded border border-[#16232e] bg-[#1e2629] px-2.5 py-1.5 text-[11px] font-normal leading-snug text-[#faf7f0] shadow-lg group-hover:block group-focus-within:block">
                                                            <strong
                                                                className={
                                                                    t.polarity ===
                                                                    'negative'
                                                                        ? 'text-red-300'
                                                                        : 'text-[#e8a317]'
                                                                }>
                                                                {getTraitName(t, characterGender)}:
                                                            </strong>{' '}
                                                            {t.description}
                                                        </span>
                                                    </span>
                                                    {i < traits.length - 1
                                                        ? ', '
                                                        : ''}
                                                </span>
                                            ))}
                                        </span>
                                    )}
                                </div>

                                {/* Compact Bits & Active Injuries integrated directly into the ruled zone */}
                                <div className="mt-1 space-y-3">
                                    <BitsCounter
                                        bits={character.bits}
                                        onChangeBits={handleBitsChange}
                                    />
                                    <InjuriesPanel
                                        injuries={character.injuries}
                                        onChangeInjuries={handleInjuriesChange}
                                    />
                                </div>
                                <div className="lg:w-105 border-b border-[#16232e]/80 pb-5 text-[14.5px]"></div>
                                <div className="lg:w-105 border-b border-[#16232e]/80 pb-5 text-[14.5px]"></div>
                                <div className="lg:w-105 border-b border-[#16232e]/80 pb-5 text-[14.5px]"></div>
                                <div className="lg:w-105 border-b border-[#16232e]/80 pb-5 text-[14.5px]"></div>
                                <div className="lg:w-105 border-b border-[#16232e]/80 pb-5 text-[14.5px]"></div>
                            </div>
                        </div>

                        {/* Enlarged 8x19 Skill Matrix */}
                        <div
                            className={
                                mobileTab === 'skills'
                                    ? 'block'
                                    : 'hidden lg:block'
                            }>
                            <SkillMatrix
                                character={character}
                                stats={stats}
                                draft={draft}
                                isGm={isGm}
                                onDraftChange={setDraft}
                                onConfirmDraft={handleConfirmDraft}
                                onResetDraft={() =>
                                    setDraft(createEmptyDraftSkills())
                                }
                                onGmSetMainSkill={handleGmSetMainSkill}
                                onGmSetSubSkill={handleGmSetSubSkill}
                                onGmResetAllSkills={handleGmResetAllSkills}
                            />
                        </div>

                        {/* Bottom-left Fingerprint & Signature */}
                        <div
                            className={
                                mobileTab === 'profile'
                                    ? 'block'
                                    : 'hidden lg:block'
                            }>
                            <SignatureBlock character={character} />
                        </div>
                    </div>

                    {/* ================= RIGHT COLUMN (42%): Health Slip + Snug Levels + Stamp & Centered Armor + Full-Height Bio ================= */}
                    <div
                        className={`min-w-0 flex-col ${
                            mobileTab === 'profile' ? 'flex' : 'hidden lg:flex'
                        }`}>
                        {/* Flush top-right torn Health Certificate + Paid stamp */}
                        <div className="lg:-mr-7 lg:-mt-6">
                            <HealthCertificate
                                hpCurrent={character.hpCurrent}
                                hpMax={stats.maxHp}
                                onChangeHp={handleHpChange}
                                onOpenInjuries={() => setMobileTab('profile')}
                            />
                        </div>

                        {/* Middle-right 2-col sub-grid: Corporation Stamp (left pocket beside lower Level Table) + Level Table & Centered Armor (right 252px track) */}
                        <div className="relative z-10 mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[1fr_252px] lg:gap-x-2">
                            {/* Left pocket: Corporation Stamp lifted cleanly between SkillMatrix and lower rows of LevelXpPanel */}
                            <div className="order-2 flex items-center justify-center lg:order-1 lg:items-end lg:pb-10 lg:mr-8">
                                <CorporationStamp
                                    corporation={character.corporation}
                                    className="w-36 sm:w-44"
                                />
                            </div>

                            {/* Right 252px track: LevelXpPanel + ArmorStars strictly centered directly underneath */}
                            <div className="order-1 flex flex-col gap-3 lg:order-2">
                                <LevelXpPanel
                                    xp={character.xp}
                                    stats={stats}
                                    levelSystem={levelSystem}
                                    isGm={isGm}
                                    onChangeXp={handleXpChange}
                                />
                                <div className="flex justify-center">
                                    <ArmorStars
                                        armor={character.armor}
                                        onChangeArmor={handleArmorChange}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Pinned Peach Autobiography Card — lifted close and fills full vertical height even when empty */}
                        <div className="mt-4 flex flex-1 flex-col">
                            <BiographyCard character={character} />
                        </div>
                    </div>
                </div>
            </article>

            {/* APPENDIX SHEET №1: Inventory & Personal Notes */}
            <div
                className={`${
                    mobileTab === 'inventory' ? 'block' : 'hidden lg:block'
                } mt-5`}>
                <InventoryAndNotesPanel
                    inventory={character.inventory}
                    notes={character.notes}
                    isGm={isGm}
                    onSaveInventory={async (value) => {
                        await patchCharacter(character.id, {
                            inventory: value,
                        });
                    }}
                    onSaveNotes={async (value) => {
                        await patchCharacter(character.id, { notes: value });
                    }}
                />
            </div>

            {/* APPENDIX SHEET №2: Assigned & Party Quests */}
            <div
                className={`${
                    mobileTab === 'quests' ? 'block' : 'hidden lg:block'
                } mt-5`}>
                <CharacterQuestsPanel
                    character={character}
                    characters={characters}
                    quests={quests}
                    isGm={isGm}
                    busyQuestId={busyQuestId}
                    onCreateQuest={onCreateQuest}
                    onEditQuest={onEditQuest}
                    onToggleObjective={onToggleQuestObjective}
                    onCompleteQuest={onCompleteQuest}
                    onSetQuestStatus={onSetQuestStatus}
                    onRevealQuest={onRevealQuest}
                    onDeleteQuest={onDeleteQuest}
                />
            </div>

            {/* APPENDIX SHEET №3: Faction Reputation */}
            {showReputationSection && (
                <div
                    className={`${
                        mobileTab === 'reputation' ? 'block' : 'hidden lg:block'
                    } mt-5`}>
                    <CharacterReputationPanel
                        character={character}
                        factions={factions}
                        isGm={isGm}
                        onAdjustReputation={onAdjustReputation}
                    />
                </div>
            )}
        </main>
    );
}
