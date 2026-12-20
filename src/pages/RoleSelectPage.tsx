import { useState } from 'react';
import { Crown, Download, Heart, Plus, Shield, Sparkles, Star, User } from 'lucide-react';
import { OuterWorldsLogo } from '../components/sheet/HalcyonStamps';
import {
  getProfessionName,
  PROFESSION_MAP,
  resolveCharacterGender,
} from '../domain/constants';
import { computeCharacterStats } from '../domain/rules';
import type { CharacterDoc, LevelSystemConfig } from '../domain/types';

interface RoleSelectPageProps {
  characters: CharacterDoc[];
  levelSystem?: LevelSystemConfig | null;
  isGmAccount: boolean;
  isDeveloper: boolean;
  onSelectGm: () => void;
  onSelectCharacter: (characterId: string) => void;
  onCreateCharacter: () => void;
  onSyncProdToDev?: () => Promise<number>;
}

export function RoleSelectPage({
  characters,
  levelSystem,
  isGmAccount,
  isDeveloper,
  onSelectGm,
  onSelectCharacter,
  onCreateCharacter,
  onSyncProdToDev,
}: RoleSelectPageProps) {
  const [syncingDev, setSyncingDev] = useState(false);
  const canAccessGm = isGmAccount || isDeveloper;

  const handleSyncDev = async () => {
    if (!onSyncProdToDev || syncingDev) return;
    setSyncingDev(true);
    try {
      await onSyncProdToDev();
    } finally {
      setSyncingDev(false);
    }
  };
  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-col items-start justify-between gap-4 border-b-2 border-[#1b1a17]/20 pb-5 lg:flex-row lg:items-center">
        <div className="flex items-center gap-4">
          <OuterWorldsLogo className="hidden w-36 shrink-0 sm:block" />
          <div>
            <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-[#1b1a17] sm:text-3xl">
              {canAccessGm ? 'Вибір ролі та анкети' : 'Вибір анкети персонажа'}
            </h1>
            <p className="font-mono text-xs text-[#1b1a17]/70">
              {canAccessGm
                ? 'Оберіть персонажа або перейдіть до панелі Генерального директора'
                : 'Оберіть свого персонажа для ігрової сесії'}
            </p>
          </div>
        </div>

        <div className="flex w-full shrink-0 flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
          {canAccessGm && (
            <button
              type="button"
              onClick={onSelectGm}
              className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded border-2 border-[#1b1a17] bg-[#1e2629] px-4 py-2.5 font-display text-sm font-bold uppercase tracking-wider text-[#e8a317] shadow transition hover:bg-[#2a363b] sm:w-auto"
            >
              <Crown className="h-4 w-4 shrink-0" />
              Панель Генерального директора
            </button>
          )}

          <button
            type="button"
            onClick={onCreateCharacter}
            className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded border-2 border-[#1b1a17] bg-[#e8a317] px-4 py-2.5 font-display text-sm font-bold uppercase tracking-wider text-[#1b1a17] shadow transition hover:bg-[#f0b429] sm:w-auto"
          >
            <Plus className="h-4 w-4 shrink-0" />
            Створити анкету
          </button>
        </div>
      </div>

      {characters.length === 0 ? (
        <div className="paper-card rounded border-2 border-dashed border-[#1b1a17]/40 p-10 text-center font-mono">
          <p className="text-sm font-semibold">
            {isDeveloper
              ? 'DEV-пісочниця порожня (ізольована колекція dev_characters).'
              : 'У базі ще немає анкет персонажів.'}
          </p>
          <p className="mt-1 text-xs text-[#1b1a17]/70">
            {isDeveloper
              ? 'Скопіюйте актуальних персонажів, довідник і фракції з гри (без квестів і логів) або створіть тестову анкету.'
              : 'Створіть першу анкету кнопкою вище.'}
          </p>
          {isDeveloper && onSyncProdToDev && (
            <button
              type="button"
              disabled={syncingDev}
              onClick={handleSyncDev}
              className="mt-4 inline-flex items-center gap-2 rounded border-2 border-[#1b1a17] bg-[#1e4e5f] px-4 py-2 text-xs font-bold text-white shadow transition hover:bg-[#163a47] disabled:opacity-50"
            >
              <Download className="h-4 w-4 text-[#e8a317]" />
              {syncingDev
                ? 'Копіювання...'
                : 'Скопіювати анкети з гри в DEV (без квестів)'}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {characters.map((char) => {
            const stats = computeCharacterStats(char, undefined, levelSystem);
            const profession = PROFESSION_MAP[char.professionId];
            const professionName =
              getProfessionName(profession, resolveCharacterGender(char)) || char.professionId;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => onSelectCharacter(char.id)}
                className="paper-card group flex flex-col overflow-hidden rounded border-2 border-[#1b1a17] text-left shadow-md transition hover:-translate-y-0.5 hover:shadow-xl"
              >
                <div className="flex gap-3.5 p-4">
                  <div className="ornate-border h-24 w-20 shrink-0 overflow-hidden bg-[#d8d0c1]">
                    {char.portraitUrl ? (
                      <img
                        src={char.portraitUrl}
                        alt={char.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#1b1a17]/40">
                        <User className="h-8 w-8" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 font-mono">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="truncate font-display text-xl font-bold tracking-wide text-[#1b1a17] group-hover:text-[#1e4e5f]">
                        {char.name}
                      </h2>
                      <span className="shrink-0 rounded bg-[#1e2629] px-2 py-0.5 text-[11px] font-bold text-[#e8a317]">
                        Рів. {stats.level}
                      </span>
                    </div>

                    <p className="mt-0.5 truncate text-xs font-semibold text-[#1e4e5f]">
                      {professionName}
                    </p>
                    <p className="truncate text-[11px] text-[#1b1a17]/70">{char.archetype}</p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2.5 text-xs font-bold">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          char.hpCurrent <= 0
                            ? 'text-red-700'
                            : char.hpCurrent <= Math.ceil(stats.maxHp * 0.35)
                              ? 'text-amber-700'
                              : 'text-emerald-800'
                        }`}
                      >
                        <Heart className="h-3.5 w-3.5 fill-current" />
                        {char.hpCurrent}/{stats.maxHp}
                      </span>

                      <span className="inline-flex items-center gap-0.5 text-amber-700">
                        <Shield className="mr-0.5 h-3.5 w-3.5" />
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3 w-3 ${
                              i < char.armor
                                ? 'fill-amber-500 text-amber-600'
                                : 'text-[#1b1a17]/25'
                            }`}
                          />
                        ))}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between border-t border-[#1b1a17]/15 bg-[#f2e8d5]/80 px-4 py-2 font-mono text-[11px]">
                  <span className="text-[#1b1a17]/75">
                    ОД: <strong>{char.xp}</strong> • Біти: <strong>{char.bits}</strong>
                  </span>
                  {stats.unspentPoints > 0 && (
                    <span className="inline-flex items-center gap-1 rounded bg-amber-200 px-1.5 py-0.5 font-bold text-amber-950">
                      <Sparkles className="h-3 w-3" />+{stats.unspentPoints} очк.
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </main>
  );
}
