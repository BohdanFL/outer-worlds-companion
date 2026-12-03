import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Coins,
  Heart,
  Pencil,
  Shield,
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
import { OrnateFrame, ScrollNameplate } from '../components/sheet/OrnateFrames';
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

  useEffect(() => {
    setDraft(createEmptyDraftSkills());
  }, [character.id]);

  const stats = useMemo(
    () => computeCharacterStats(character, isGm ? undefined : draft),
    [character, draft, isGm],
  );

  const profession = PROFESSION_MAP[character.professionId];
  const traits = character.traitIds.map((id) => TRAIT_MAP[id]).filter(Boolean);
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
    <main className="mx-auto max-w-[1060px] px-2.5 pb-14 pt-3 sm:px-5 sm:py-6">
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
            className="inline-flex items-center gap-1.5 rounded bg-[#e8a317] px-3 py-1 text-xs font-bold text-[#16232e] hover:bg-[#f5b935]"
          >
            <Pencil className="h-3.5 w-3.5" />
            Редагувати анкету (GM)
          </button>
        </div>
      )}

      {/* Mobile sticky compact resource bar + 3 tabs */}
      <div className="sticky top-[50px] z-20 -mx-2.5 mb-3 border-b-2 border-[#16232e] bg-[#f2e8d5]/95 px-3 py-2 backdrop-blur lg:hidden">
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
          <span className="inline-flex items-center gap-1 text-[#16232e]">
            <Coins className="h-3.5 w-3.5 text-amber-700" />
            {character.bits}
          </span>
          <span className="rounded bg-[#16232e] px-2 py-0.5 text-[11px] text-[#e8a317]">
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
                  ? 'bg-[#16232e] text-[#e8a317] shadow-sm'
                  : 'bg-white/70 text-[#16232e]/80 hover:bg-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* MAIN AUTHENTIC A4 WHITE CHARACTER SHEET (2-column asymmetric blueprint: 56% / 44%) */}
      <article
        className={`a4-sheet relative border border-[#16232e]/15 px-3.5 pb-8 pt-4 sm:px-7 sm:pb-10 sm:pt-6 ${
          mobileTab === 'inventory' ? 'hidden lg:block' : 'block'
        }`}
      >
        <div className="grid grid-cols-1 gap-x-5 gap-y-6 lg:grid-cols-[56%_44%]">
          {/* ================= LEFT COLUMN (56%): Identity + Ruled Lines + 8x19 Skills + Signature ================= */}
          <div className="flex flex-col justify-between gap-5">
            {/* Upper-left sub-grid: Portrait (left) + Ruled Fields (center) */}
            <div
              className={`grid grid-cols-1 gap-5 sm:grid-cols-[46%_54%] ${
                mobileTab === 'profile' ? 'grid' : 'hidden lg:grid'
              }`}
            >
              {/* Logo + Ornate Portrait + Scroll Nameplate */}
              <div className="flex flex-col items-center">
                <OuterWorldsLogo className="w-[88%] max-w-[230px]" />

                <OrnateFrame className="mt-2 w-full max-w-[225px]" innerClassName="overflow-hidden bg-[#d8d0c1]">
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

                <ScrollNameplate name={character.name} className="mt-2.5 w-full max-w-[230px]" />

                {!isGm && (
                  <button
                    type="button"
                    onClick={() => onEditCharacter(character)}
                    className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[#1e4e5f] hover:underline"
                  >
                    <Pencil className="h-3 w-3" />
                    Редагувати анкету
                  </button>
                )}
              </div>

              {/* Center ruled lines: Profession, Archetype, Traits + useful blocks on empty lines */}
              <div className="flex flex-col justify-start gap-2.5 pt-2 font-mono text-[#16232e] sm:pt-7">
                <div className="border-b border-[#16232e]/80 pb-1 text-[14px]">
                  <span className="font-normal">Професія: </span>
                  <span className="font-bold">
                    {profession?.name ?? character.professionId}
                  </span>
                </div>

                <div className="border-b border-[#16232e]/80 pb-1 text-[14px]">
                  <span className="font-normal">Архетип: </span>
                  <span className="font-bold">{character.archetype || '—'}</span>
                </div>

                <div className="border-b border-[#16232e]/80 pb-1.5 text-[13.5px] leading-relaxed">
                  <span className="font-normal">Риси: </span>
                  {traits.length === 0 ? (
                    <span className="italic text-[#16232e]/50">не вказано</span>
                  ) : (
                    <span>
                      {traits.map((t, i) => (
                        <span key={t.id}>
                          <span
                            title={t.description}
                            className={`cursor-help font-bold ${
                              t.polarity === 'negative'
                                ? 'underline decoration-red-600 decoration-2 underline-offset-2'
                                : ''
                            }`}
                          >
                            {t.name}
                          </span>
                          {i < traits.length - 1 ? ', ' : ''}
                        </span>
                      ))}
                    </span>
                  )}
                </div>

                {/* Passive bonuses written cleanly on the ruled lines below Traits */}
                <div className="border-b border-[#16232e]/70 pb-2 text-[11px] leading-[1.45] text-[#16232e]/85">
                  {profession && (
                    <p>
                      <strong className="text-[#1e4e5f]">{profession.name}:</strong>{' '}
                      {profession.bonusText}
                    </p>
                  )}
                  {traits.map((t) => (
                    <p key={t.id} className="mt-0.5">
                      <strong className={t.polarity === 'negative' ? 'text-red-900' : ''}>
                        {t.name}:
                      </strong>{' '}
                      {t.description}
                    </p>
                  ))}
                </div>

                {/* Compact Bits & Active Injuries integrated directly into the ruled zone */}
                <BitsCounter bits={character.bits} onChangeBits={handleBitsChange} />

                <InjuriesPanel
                  injuries={character.injuries}
                  onChangeInjuries={handleInjuriesChange}
                />
              </div>
            </div>

            {/* Dense 8x19 Skill Matrix directly beneath header */}
            <div className={mobileTab === 'skills' ? 'block' : 'hidden lg:block'}>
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

            {/* Bottom-left Fingerprint & Signature */}
            <div className={mobileTab === 'profile' ? 'block' : 'hidden lg:block'}>
              <SignatureBlock character={character} />
            </div>
          </div>

          {/* ================= RIGHT COLUMN (44%): Health Slip + Level Table + Corp & Armor + Bio Card ================= */}
          <div
            className={`flex flex-col justify-between gap-4 ${
              mobileTab === 'profile' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {/* Flush top-right torn Health Certificate + Paid stamp */}
            <div className="lg:-mr-7 lg:-mt-6">
              <HealthCertificate
                hpCurrent={character.hpCurrent}
                hpMax={stats.maxHp}
                onChangeHp={handleHpChange}
                onOpenInjuries={() => setMobileTab('profile')}
              />
            </div>

            {/* Ornate Level/XP Table aligned right beneath Health Certificate */}
            <div className="px-1">
              <LevelXpPanel
                xp={character.xp}
                stats={stats}
                isGm={isGm}
                onChangeXp={handleXpChange}
              />
            </div>

            {/* Corporation Seal + 5 Armor Stars side by side directly on white paper */}
            <div className="flex flex-wrap items-end justify-between gap-3 py-1">
              <CorporationStamp corporation={character.corporation} className="w-40 sm:w-44" />
              <ArmorStars armor={character.armor} onChangeArmor={handleArmorChange} />
            </div>

            {/* Pinned Peach Autobiography Card + Overlapping Circular Halcyon Stamp */}
            <div className="mt-1 lg:-mr-3">
              <BiographyCard character={character} />
            </div>
          </div>
        </div>
      </article>

      {/* APPENDIX SHEET №1: Inventory & Personal Notes (below main A4 sheet so A4 proportions stay pure) */}
      <div
        className={`${
          mobileTab === 'inventory' ? 'block' : 'hidden lg:block'
        } mt-5`}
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
    </main>
  );
}
