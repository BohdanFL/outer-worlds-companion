import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Coins,
  Heart,
  Pencil,
  Shield,
  Sparkles,
  User,
} from 'lucide-react';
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
import { SkillMatrix } from '../components/sheet/SkillMatrix';
import { PROFESSION_MAP, TRAIT_MAP } from '../domain/constants';
import {
  computeCharacterStats,
  createEmptyDraftSkills,
  summarizeDraftChanges,
} from '../domain/rules';
import type {
  CharacterDoc,
  CharacterDraftSkills,
  MainSkillId,
  SubSkillId,
} from '../domain/types';
import { patchCharacter } from '../services/firebase/characters';
import { logGameEvent } from '../services/firebase/events';

interface CharacterSheetPageProps {
  character: CharacterDoc;
  mode: 'player' | 'gm';
  onEditCharacter: (char: CharacterDoc) => void;
  onBackToGm?: () => void;
}

type MobileTab = 'profile' | 'skills' | 'inventory';

export function CharacterSheetPage({
  character,
  mode,
  onEditCharacter,
  onBackToGm,
}: CharacterSheetPageProps) {
  const isGm = mode === 'gm';
  const [mobileTab, setMobileTab] = useState<MobileTab>('profile');
  const [draft, setDraft] = useState<CharacterDraftSkills>(createEmptyDraftSkills);

  // Reset draft whenever switching to a different character
  useEffect(() => {
    setDraft(createEmptyDraftSkills());
  }, [character.id]);

  const stats = useMemo(
    () => computeCharacterStats(character, isGm ? undefined : draft),
    [character, draft, isGm],
  );

  const profession = PROFESSION_MAP[character.professionId];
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

  const handleInjuriesChange = async (nextInjuries: string[], summary: string) => {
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

  const handleGmSetMainSkill = async (skillId: MainSkillId, lockedValue: number) => {
    const nextMain = { ...character.lockedMainSkills, [skillId]: lockedValue };
    await patchCharacter(character.id, { lockedMainSkills: nextMain });
    await logGameEvent({
      characterId: character.id,
      characterName: character.name,
      actor: 'gm',
      type: 'gm_edit',
      summary: `GM змінив навичку ${skillId} → ${lockedValue}`,
    });
  };

  const handleGmSetSubSkill = async (subId: SubSkillId, lockedValue: number) => {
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

  return (
    <main className="mx-auto max-w-6xl px-2.5 pb-12 pt-3 sm:px-5 sm:py-6">
      {/* GM return bar */}
      {isGm && onBackToGm && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded border-2 border-[#1e4e5f] bg-[#1e4e5f] px-3.5 py-2 font-mono text-xs text-white shadow">
          <button
            type="button"
            onClick={onBackToGm}
            className="inline-flex items-center gap-1.5 font-bold hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Назад до дашборду GM
          </button>
          <button
            type="button"
            onClick={() => onEditCharacter(character)}
            className="inline-flex items-center gap-1.5 rounded bg-[#e8a317] px-3 py-1 text-xs font-bold text-[#1b1a17] hover:bg-[#f5b935]"
          >
            <Pencil className="h-3.5 w-3.5" />
            Редагувати анкету (GM)
          </button>
        </div>
      )}

      {/* Mobile sticky compact resource bar + 3 tabs */}
      <div className="sticky top-[50px] z-20 -mx-2.5 mb-3 border-b-2 border-[#1b1a17] bg-[#f2e8d5]/95 px-3 py-2 backdrop-blur lg:hidden">
        <div className="mb-2 flex items-center justify-between gap-2 font-mono text-xs font-bold">
          <span
            className={`inline-flex items-center gap-1 ${
              character.hpCurrent <= 0 ? 'text-red-700' : 'text-emerald-900'
            }`}
          >
            <Heart className="h-3.5 w-3.5 fill-current" />
            {character.hpCurrent}/{stats.maxHp}
          </span>
          <span className="inline-flex items-center gap-1 text-amber-800">
            <Shield className="h-3.5 w-3.5" />
            {character.armor}/5 ★
          </span>
          <span className="inline-flex items-center gap-1 text-[#1b1a17]">
            <Coins className="h-3.5 w-3.5 text-amber-700" />
            {character.bits}
          </span>
          <span className="rounded bg-[#1e2629] px-2 py-0.5 text-[11px] text-[#e8a317]">
            Рів. {stats.level}
            {stats.unspentPoints > 0 && ` (+${stats.unspentPoints})`}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1 font-mono text-xs font-bold">
          {(
            [
              ['profile', 'Профіль'],
              ['skills', stats.unspentPoints > 0 ? `Навички (+${stats.unspentPoints})` : 'Навички'],
              ['inventory', 'Інвентар / Нот.'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMobileTab(id)}
              className={`rounded py-1.5 text-center transition ${
                mobileTab === id
                  ? 'bg-[#1e2629] text-[#e8a317] shadow-sm'
                  : 'bg-white/70 text-[#1b1a17]/80 hover:bg-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Halcyon Paper Sheet */}
      <article className="paper-card rounded-sm border-2 border-[#1b1a17] p-3.5 shadow-2xl sm:p-7">
        {/* TOP HEADER ROW (Profile section on mobile) */}
        <div className={mobileTab === 'profile' ? 'block' : 'hidden lg:block'}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left col: Logo + Ornate Portrait + Ribbon Nameplate */}
            <div className="flex flex-col items-center lg:col-span-3">
              <OuterWorldsLogo className="w-44" />

              <div className="ornate-border relative mt-3 h-56 w-44 overflow-hidden bg-[#d8d0c1] shadow-md">
                {character.portraitUrl ? (
                  <img
                    src={character.portraitUrl}
                    alt={character.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#1b1a17]/35">
                    <User className="h-16 w-16" />
                  </div>
                )}
              </div>

              <div className="mt-3 w-full max-w-[210px] rounded-sm border-2 border-[#1b1a17] bg-[#faf7f0] px-3 py-1.5 text-center shadow-sm">
                <h1 className="font-serif text-lg font-bold tracking-tight text-[#1b1a17]">
                  {character.name}
                </h1>
              </div>

              {!isGm && (
                <button
                  type="button"
                  onClick={() => onEditCharacter(character)}
                  className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#1e4e5f] underline hover:text-[#1b1a17]"
                >
                  <Pencil className="h-3 w-3" />
                  Редагувати профіль
                </button>
              )}
            </div>

            {/* Middle col: Profession, Archetype, Traits, Passive Bonuses, Bits */}
            <div className="flex flex-col justify-between gap-4 font-mono lg:col-span-5">
              <div className="space-y-3">
                <div className="border-b-2 border-[#1b1a17]/75 pb-1">
                  <span className="text-xs font-bold uppercase text-[#1b1a17]/65">Професія: </span>
                  <span className="text-base font-bold text-[#1b1a17]">
                    {profession?.name ?? character.professionId}
                  </span>
                </div>

                <div className="border-b-2 border-[#1b1a17]/75 pb-1">
                  <span className="text-xs font-bold uppercase text-[#1b1a17]/65">Архетип: </span>
                  <span className="text-base font-bold text-[#1b1a17]">
                    {character.archetype || '—'}
                  </span>
                </div>

                <div className="border-b-2 border-[#1b1a17]/75 pb-2">
                  <span className="text-xs font-bold uppercase text-[#1b1a17]/65">Риси: </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {traits.length === 0 ? (
                      <span className="text-xs italic text-[#1b1a17]/50">Не вказано</span>
                    ) : (
                      traits.map((t) => (
                        <span
                          key={t.id}
                          title={t.description}
                          className={`cursor-help rounded-sm border px-2 py-0.5 text-xs font-bold ${
                            t.polarity === 'negative'
                              ? 'border-red-400 bg-red-50 text-red-900'
                              : 'border-[#1e4e5f]/40 bg-[#1e4e5f]/10 text-[#1e4e5f]'
                          }`}
                        >
                          {t.name}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                {/* Passive Effects & Trait Notes (fills empty paper lines usefully!) */}
                <div className="rounded-sm border border-[#1b1a17]/20 bg-[#f2e8d5]/70 p-3 text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#1e4e5f]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Бонуси професії та рис
                  </div>
                  {profession && (
                    <p>
                      <strong>{profession.name}:</strong> {profession.bonusText}
                    </p>
                  )}
                  {traits.map((t) => (
                    <p key={t.id} className="text-[#1b1a17]/85">
                      <strong>{t.name}:</strong> {t.description}
                    </p>
                  ))}
                </div>
              </div>

              <BitsCounter bits={character.bits} onChangeBits={handleBitsChange} />
            </div>

            {/* Right col: Health Certificate + Armor & Corp Stamp */}
            <div className="flex flex-col gap-4 lg:col-span-4">
              <HealthCertificate
                hpCurrent={character.hpCurrent}
                hpMax={stats.maxHp}
                onChangeHp={handleHpChange}
                onOpenInjuries={() => setMobileTab('profile')}
              />

              <div className="flex flex-col items-center gap-3 rounded-sm border border-[#1b1a17]/20 bg-white/60 p-3.5">
                <CorporationStamp corporation={character.corporation} />
                <ArmorStars armor={character.armor} onChangeArmor={handleArmorChange} />
              </div>
            </div>
          </div>

          {/* Active Injuries on Profile tab */}
          <div className="mt-5">
            <InjuriesPanel
              injuries={character.injuries}
              onChangeInjuries={handleInjuriesChange}
            />
          </div>
        </div>

        {/* MIDDLE SECTION: Skill Matrix + Level/XP + Biography */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div
            className={`${
              mobileTab === 'skills' ? 'block' : 'hidden lg:block'
            } lg:col-span-8`}
          >
            <SkillMatrix
              character={character}
              stats={stats}
              draft={draft}
              isGm={isGm}
              onDraftChange={setDraft}
              onConfirmDraft={handleConfirmDraft}
              onResetDraft={() => setDraft(createEmptyDraftSkills())}
              onGmSetMainSkill={handleGmSetMainSkill}
              onGmSetSubSkill={handleGmSetSubSkill}
            />
          </div>

          <div
            className={`${
              mobileTab === 'profile' ? 'flex' : 'hidden lg:flex'
            } flex-col gap-5 lg:col-span-4`}
          >
            <LevelXpPanel
              xp={character.xp}
              stats={stats}
              isGm={isGm}
              onChangeXp={handleXpChange}
            />
            <BiographyCard character={character} />
          </div>
        </div>

        {/* BOTTOM SECTION: Inventory & Notes + Signature */}
        <div
          className={`${
            mobileTab === 'inventory' ? 'block' : 'hidden lg:block'
          } mt-8 border-t-2 border-[#1b1a17]/20 pt-6`}
        >
          <InventoryAndNotesPanel
            inventory={character.inventory}
            notes={character.notes}
            isGm={isGm}
            onSaveInventory={async (value) => {
              await patchCharacter(character.id, { inventory: value });
            }}
            onSaveNotes={async (value) => {
              await patchCharacter(character.id, { notes: value });
            }}
          />
        </div>

        <div
          className={`${
            mobileTab === 'profile' ? 'block' : 'hidden lg:block'
          } mt-6 border-t border-[#1b1a17]/15 pt-4`}
        >
          <SignatureBlock character={character} />
        </div>
      </article>
    </main>
  );
}
