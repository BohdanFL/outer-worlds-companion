import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Coins,
  ExternalLink,
  Heart,
  Plus,
  Settings,
  Shield,
  Star,
  User,
} from 'lucide-react';
import { EventLogPanel } from '../components/gm/EventLogPanel';
import { MAIN_SKILLS, PROFESSION_MAP, SUB_SKILL_MAP } from '../domain/constants';
import { computeCharacterStats } from '../domain/rules';
import type { CharacterDoc, GameEventDoc } from '../domain/types';

interface GmDashboardPageProps {
  characters: CharacterDoc[];
  events: GameEventDoc[];
  onOpenCharacter: (characterId: string) => void;
  onCreateCharacter: () => void;
  onOpenSettings: () => void;
}

export function GmDashboardPage({
  characters,
  events,
  onOpenCharacter,
  onCreateCharacter,
  onOpenSettings,
}: GmDashboardPageProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <main className="mx-auto max-w-7xl px-3 py-5 sm:px-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1b1a17]/20 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-[#1b1a17]">
            Панель Ведучого (GM)
          </h1>
          <p className="font-mono text-xs text-[#1b1a17]/70">
            Компактний огляд партії в реальному часі • Натисніть на персонажа для повного
            редагування
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCreateCharacter}
            className="inline-flex items-center gap-1.5 rounded border-2 border-[#1b1a17] bg-[#e8a317] px-3.5 py-2 font-display text-sm font-bold uppercase tracking-wider text-[#1b1a17] shadow transition hover:bg-[#f5b935]"
          >
            <Plus className="h-4 w-4" />
            Нова анкета
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 rounded border-2 border-[#1b1a17] bg-[#1e2629] px-3.5 py-2 font-display text-sm font-bold uppercase tracking-wider text-[#faf7f0] shadow transition hover:bg-[#2a363b]"
          >
            <Settings className="h-4 w-4 text-[#e8a317]" />
            Налаштування GM
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Party Overview */}
        <div className="space-y-3.5 xl:col-span-8">
          {characters.length === 0 ? (
            <div className="paper-card rounded border-2 border-dashed border-[#1b1a17]/35 p-8 text-center font-mono text-xs">
              Персонажів ще немає. Створіть анкету або додайте стартових у «Налаштування GM».
            </div>
          ) : (
            characters.map((char) => {
              const stats = computeCharacterStats(char);
              const profession = PROFESSION_MAP[char.professionId];
              const isExpanded = Boolean(expandedIds[char.id]);
              const isLowHp = char.hpCurrent <= Math.ceil(stats.maxHp * 0.35);

              return (
                <article
                  key={char.id}
                  className="paper-card overflow-hidden rounded-sm border-2 border-[#1b1a17] shadow-md"
                >
                  <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="ornate-border h-14 w-12 shrink-0 overflow-hidden bg-[#d8d0c1]">
                        {char.portraitUrl ? (
                          <img
                            src={char.portraitUrl}
                            alt={char.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#1b1a17]/35">
                            <User className="h-6 w-6" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 font-mono">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-xl font-bold text-[#1b1a17]">
                            {char.name}
                          </h2>
                          <span className="rounded bg-[#1e2629] px-2 py-0.5 text-[11px] font-bold text-[#e8a317]">
                            Рів. {stats.level} ({char.xp} ОД)
                          </span>
                        </div>
                        <p className="text-xs text-[#1e4e5f]">
                          {profession?.name ?? char.professionId} • {char.archetype || '—'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 font-mono text-xs font-bold">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-2 py-1 ${
                          char.hpCurrent <= 0
                            ? 'border-red-600 bg-red-100 text-red-900'
                            : isLowHp
                              ? 'border-amber-500 bg-amber-100 text-amber-950'
                              : 'border-emerald-700/30 bg-emerald-50 text-emerald-900'
                        }`}
                      >
                        <Heart className="h-3.5 w-3.5 fill-current" />
                        {char.hpCurrent}/{stats.maxHp}
                      </span>

                      <span className="inline-flex items-center gap-0.5 rounded border border-amber-700/30 bg-amber-50 px-2 py-1 text-amber-900">
                        <Shield className="mr-0.5 h-3.5 w-3.5" />
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3 w-3 ${
                              i < char.armor
                                ? 'fill-amber-500 text-amber-600'
                                : 'text-[#1b1a17]/20'
                            }`}
                          />
                        ))}
                      </span>

                      <span className="inline-flex items-center gap-1 rounded border border-[#1b1a17]/20 bg-white px-2 py-1">
                        <Coins className="h-3.5 w-3.5 text-amber-700" />
                        {char.bits}
                      </span>

                      <button
                        type="button"
                        onClick={() => onOpenCharacter(char.id)}
                        className="inline-flex items-center gap-1 rounded bg-[#1e4e5f] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#163a47]"
                      >
                        Анкета
                        <ExternalLink className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Active injuries row */}
                  {char.injuries.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 border-t border-red-200 bg-red-50/75 px-3.5 py-1.5 font-mono text-[11px]">
                      <span className="font-bold text-red-900">Травми:</span>
                      {char.injuries.map((inj, i) => (
                        <span
                          key={`${inj}-${i}`}
                          className="rounded border border-red-300 bg-white px-2 py-0.5 text-red-950"
                        >
                          {inj}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Compact 8-skill summary strip */}
                  <div className="border-t border-[#1b1a17]/15 bg-[#f2e8d5]/60 px-3.5 py-2 font-mono">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="grid flex-1 grid-cols-4 gap-1.5 sm:grid-cols-8">
                        {MAIN_SKILLS.map((skill) => {
                          const blocked = stats.blockedMainSet.has(skill.id);
                          const val = stats.effectiveMainSkills[skill.id];
                          return (
                            <div
                              key={skill.id}
                              title={`${skill.name}: ${blocked ? 'Заблоковано' : val}`}
                              className={`rounded border px-1.5 py-1 text-center text-[11px] ${
                                blocked
                                  ? 'border-red-300 bg-red-50/80 text-red-700 line-through'
                                  : val >= 5
                                    ? 'border-[#1e4e5f] bg-[#1e4e5f]/15 font-bold text-[#1e4e5f]'
                                    : 'border-[#1b1a17]/20 bg-white/80'
                              }`}
                            >
                              <div className="text-[9px] uppercase opacity-70">
                                {skill.shortName}
                              </div>
                              <div className="text-xs font-bold">{blocked ? '✕' : val}</div>
                            </div>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleExpand(char.id)}
                        className="inline-flex items-center gap-1 rounded border border-[#1b1a17]/25 bg-white px-2 py-1 text-[11px] font-semibold hover:bg-[#faf7f0]"
                      >
                        Вузькі
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="mt-2.5 grid grid-cols-1 gap-2 border-t border-[#1b1a17]/15 pt-2.5 text-[11px] sm:grid-cols-2 md:grid-cols-4">
                        {MAIN_SKILLS.map((skill) => {
                          const blocked = stats.blockedMainSet.has(skill.id);
                          return (
                            <div
                              key={skill.id}
                              className={`rounded border p-2 ${
                                blocked
                                  ? 'border-red-200 bg-red-50/50 opacity-55'
                                  : 'border-[#1b1a17]/15 bg-white/80'
                              }`}
                            >
                              <div className="mb-1 font-bold text-[#1e4e5f]">
                                {skill.name}: {blocked ? '✕' : stats.effectiveMainSkills[skill.id]}
                              </div>
                              <ul className="space-y-0.5">
                                {skill.subSkills.map((subId) => {
                                  const subVal = stats.effectiveSubSkills[subId];
                                  return (
                                    <li
                                      key={subId}
                                      className={`flex justify-between ${
                                        subVal > 0 ? 'font-bold text-[#1b1a17]' : 'text-[#1b1a17]/55'
                                      }`}
                                    >
                                      <span>{SUB_SKILL_MAP[subId].name}</span>
                                      <span>{subVal}</span>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Live Event Log */}
        <div className="xl:col-span-4">
          <div className="xl:sticky xl:top-16">
            <EventLogPanel events={events} />
          </div>
        </div>
      </div>
    </main>
  );
}
