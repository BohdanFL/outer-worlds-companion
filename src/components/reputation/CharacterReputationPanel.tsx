import { EyeOff, Flag } from 'lucide-react';
import { getTraitName, resolveCharacterGender } from '../../domain/constants';
import {
  canCharacterSeeReputation,
  formatReputationDelta,
  getCharacterReputationBounds,
  getEffectiveReputation,
  getVisibleFactions,
  isObliviousCharacter,
  REPUTATION_DELTAS,
} from '../../domain/reputation';
import type { CharacterDoc, FactionDef } from '../../domain/types';
import { ReputationScaleBar } from './ReputationScaleBar';

interface CharacterReputationPanelProps {
  character: CharacterDoc;
  factions: readonly FactionDef[];
  isGm: boolean;
  onAdjustReputation?: (
    character: CharacterDoc,
    faction: FactionDef,
    delta: number,
  ) => void;
}

export function CharacterReputationPanel({
  character,
  factions,
  isGm,
  onAdjustReputation,
}: CharacterReputationPanelProps) {
  const mode = isGm ? 'gm' : 'player';
  const visibleFactions = getVisibleFactions(factions, mode);
  const canSee = canCharacterSeeReputation(character, mode);
  const oblivious = isObliviousCharacter(character);
  const gender = resolveCharacterGender(character);
  const bounds = getCharacterReputationBounds(character.traitIds);

  if (!isGm && visibleFactions.length === 0) {
    return null;
  }

  return (
    <section className="paper-card overflow-hidden rounded-sm border-2 border-[#16232e] shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#16232e] bg-[#1e2629] px-4 py-2.5 text-[#faf7f0]">
        <div className="flex items-center gap-2">
          <Flag className="h-4 w-4 text-[#e8a317]" />
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#e8a317]">
            Відносини з фракціями
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
          {bounds.limitedBy.includes('shrewd') && (
            <span className="rounded bg-emerald-800/80 px-2 py-0.5 font-bold text-emerald-100">
              {getTraitName('shrewd', gender)}: не нижче 0
            </span>
          )}
          {bounds.limitedBy.includes('loudmouth') && (
            <span className="rounded bg-red-900/80 px-2 py-0.5 font-bold text-red-100">
              {getTraitName('loudmouth', gender)}: не вище 0
            </span>
          )}
          {isGm && oblivious && (
            <span className="inline-flex items-center gap-1 rounded bg-amber-500/25 px-2 py-0.5 font-bold text-[#e8a317]">
              <EyeOff className="h-3 w-3" />
              Приховано від гравця ({getTraitName('oblivious', gender)})
            </span>
          )}
        </div>
      </div>

      {!canSee ? (
        <div className="flex items-start gap-3 bg-[#f7f2e8]/90 p-4 font-mono text-xs text-[#16232e]">
          <EyeOff className="mt-0.5 h-5 w-5 shrink-0 text-[#1e4e5f]" />
          <div>
            <p className="font-bold text-[#16232e]">
              Риса «{getTraitName('oblivious', gender)}»
            </p>
            <p className="mt-1 leading-relaxed text-[#16232e]/75">
              Ви не здатні точно оцінити, як фракції ставляться до вас і як ваші вчинки
              впливають на репутацію.
            </p>
          </div>
        </div>
      ) : visibleFactions.length === 0 ? (
        <p className="p-4 font-mono text-xs italic text-[#16232e]/65">
          Фракцій ще немає — створіть їх у вкладці «Репутація» на панелі Генерального директора.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2">
          {visibleFactions.map((faction) => {
            const value = getEffectiveReputation(character, faction.id);
            return (
              <div
                key={faction.id}
                className="rounded border border-[#16232e]/20 bg-white/75 p-3"
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="font-display text-sm font-bold text-[#16232e]">
                        {faction.name}
                      </h3>
                      {isGm && faction.hiddenFromPlayers && (
                        <span className="inline-flex items-center gap-1 rounded border border-[#1e4e5f]/35 bg-[#1e4e5f]/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#1e4e5f]">
                          <EyeOff className="h-2.5 w-2.5" />
                          Приховано
                        </span>
                      )}
                    </div>
                    {faction.description && (
                      <p className="mt-0.5 font-mono text-[11px] text-[#16232e]/70">
                        {faction.description}
                      </p>
                    )}
                  </div>

                  {isGm && onAdjustReputation && (
                    <div className="flex shrink-0 items-center gap-1 font-mono">
                      {REPUTATION_DELTAS.map((delta) => {
                        const disabled =
                          (delta < 0 && value <= bounds.min) ||
                          (delta > 0 && value >= bounds.max);
                        return (
                          <button
                            key={delta}
                            type="button"
                            disabled={disabled}
                            onClick={() => onAdjustReputation(character, faction, delta)}
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-bold disabled:cursor-not-allowed disabled:opacity-35 ${
                              delta < 0
                                ? 'border-red-700/35 bg-white text-red-900 hover:bg-red-50'
                                : 'border-emerald-700/35 bg-white text-emerald-900 hover:bg-emerald-50'
                            }`}
                          >
                            {formatReputationDelta(delta)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <ReputationScaleBar value={value} bounds={bounds} />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
