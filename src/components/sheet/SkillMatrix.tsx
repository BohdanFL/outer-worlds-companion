import { Check, Lock, RotateCcw, Sparkles } from 'lucide-react';
import {
  MAIN_SKILLS,
  MAX_SKILL_LEVEL,
  SUB_SKILL_MAP,
} from '../../domain/constants';
import {
  canDecrementDraftMainSkill,
  canDecrementDraftSubSkill,
  canIncrementMainSkill,
  canIncrementSubSkill,
  hasAnyDraftChanges,
} from '../../domain/rules';
import type {
  CharacterDoc,
  CharacterDraftSkills,
  ComputedCharacterStats,
  MainSkillId,
  SubSkillId,
} from '../../domain/types';
import { SkillIcon } from './SkillIcons';

interface SkillMatrixProps {
  character: CharacterDoc;
  stats: ComputedCharacterStats;
  draft: CharacterDraftSkills;
  isGm: boolean;
  onDraftChange: (nextDraft: CharacterDraftSkills) => void;
  onConfirmDraft: () => void;
  onResetDraft: () => void;
  onGmSetMainSkill: (skillId: MainSkillId, lockedValue: number) => void;
  onGmSetSubSkill: (subId: SubSkillId, lockedValue: number) => void;
}

function SubPipIcon({
  shape,
  fillState,
  accentColor,
}: {
  shape: 'star' | 'hex';
  fillState: 'empty' | 'bonus' | 'locked' | 'draft';
  accentColor: string;
}) {
  const fill =
    fillState === 'bonus'
      ? '#e8a317'
      : fillState === 'locked'
        ? accentColor
        : fillState === 'draft'
          ? accentColor
          : '#ffffff';

  const fillOpacity = fillState === 'draft' ? 0.55 : 1;
  const stroke = fillState === 'draft' ? '#c82333' : '#16232e';

  if (shape === 'hex') {
    return (
      <svg viewBox="0 0 28 20" className="h-[20px] w-[27px]">
        <polygon
          points="6,1.5 22,1.5 26.5,10 22,18.5 6,18.5 1.5,10"
          fill={fill}
          fillOpacity={fillOpacity}
          stroke={stroke}
          strokeWidth={fillState === 'draft' ? '2.1' : '1.5'}
          strokeDasharray={fillState === 'draft' ? '3 2' : undefined}
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 26 26" className="h-[25px] w-[25px]">
      <polygon
        points="13,1.5 16.4,5.4 21.6,5.4 21.6,10.6 24.5,13 21.6,15.4 21.6,20.6 16.4,20.6 13,24.5 9.6,20.6 4.4,20.6 4.4,15.4 1.5,13 4.4,10.6 4.4,5.4 9.6,5.4"
        fill={fill}
        fillOpacity={fillOpacity}
        stroke={stroke}
        strokeWidth={fillState === 'draft' ? '2.0' : '1.5'}
        strokeDasharray={fillState === 'draft' ? '3 2' : undefined}
      />
    </svg>
  );
}

export function SkillMatrix({
  character,
  stats,
  draft,
  isGm,
  onDraftChange,
  onConfirmDraft,
  onResetDraft,
  onGmSetMainSkill,
  onGmSetSubSkill,
}: SkillMatrixProps) {
  const hasDraft = hasAnyDraftChanges(draft);

  const handleMainPipClick = (skillId: MainSkillId, pipIndex: number) => {
    const targetEffective = pipIndex + 1;
    const bonus =
      stats.professionBonus?.kind === 'main' && stats.professionBonus.id === skillId ? 1 : 0;

    if (isGm) {
      const currentLocked = character.lockedMainSkills[skillId] ?? 0;
      const currentEff = Math.min(MAX_SKILL_LEVEL, currentLocked + bonus);
      const nextEff = targetEffective === currentEff ? targetEffective - 1 : targetEffective;
      const nextLocked = Math.max(0, Math.min(MAX_SKILL_LEVEL - bonus, nextEff - bonus));
      onGmSetMainSkill(skillId, nextLocked);
      return;
    }

    if (stats.blockedMainSet.has(skillId)) return;

    const currentEff = stats.effectiveMainSkills[skillId];
    if (targetEffective > currentEff) {
      if (canIncrementMainSkill(stats, skillId)) {
        onDraftChange({
          ...draft,
          main: { ...draft.main, [skillId]: draft.main[skillId] + 1 },
        });
      }
    } else if (
      targetEffective <= currentEff &&
      canDecrementDraftMainSkill(draft, skillId)
    ) {
      const lockedPlusBonus = (character.lockedMainSkills[skillId] ?? 0) + bonus;
      if (targetEffective > lockedPlusBonus) {
        onDraftChange({
          ...draft,
          main: { ...draft.main, [skillId]: Math.max(0, draft.main[skillId] - 1) },
        });
      }
    }
  };

  const handleSubPipClick = (subId: SubSkillId, pipIndex: number) => {
    const targetEffective = pipIndex + 1;
    const bonus =
      stats.professionBonus?.kind === 'sub' && stats.professionBonus.id === subId ? 1 : 0;

    if (isGm) {
      const currentLocked = character.lockedSubSkills[subId] ?? 0;
      const currentEff = Math.min(MAX_SKILL_LEVEL, currentLocked + bonus);
      const nextEff = targetEffective === currentEff ? targetEffective - 1 : targetEffective;
      const nextLocked = Math.max(0, Math.min(MAX_SKILL_LEVEL - bonus, nextEff - bonus));
      onGmSetSubSkill(subId, nextLocked);
      return;
    }

    if (stats.blockedSubSet.has(subId)) return;

    const currentEff = stats.effectiveSubSkills[subId];
    if (targetEffective > currentEff) {
      if (canIncrementSubSkill(stats, subId)) {
        onDraftChange({
          ...draft,
          sub: { ...draft.sub, [subId]: draft.sub[subId] + 1 },
        });
      }
    } else if (
      targetEffective <= currentEff &&
      canDecrementDraftSubSkill(draft, subId)
    ) {
      const lockedPlusBonus = (character.lockedSubSkills[subId] ?? 0) + bonus;
      if (targetEffective > lockedPlusBonus) {
        onDraftChange({
          ...draft,
          sub: { ...draft.sub, [subId]: Math.max(0, draft.sub[subId] - 1) },
        });
      }
    }
  };

  return (
    <section className="space-y-2">
      {/* Subtle interactive status strip (only shows points & GM badge) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1 font-mono text-[11px]">
        <div className="flex items-center gap-2 text-[#16232e]/70">
          <span>
            Очки навичок: <strong className="text-[#16232e]">{stats.spentPoints}</strong>/
            {stats.totalPoints}
          </span>
          {isGm && (
            <span className="rounded bg-[#1e4e5f] px-1.5 py-0.5 text-[10px] font-bold text-white">
              GM: ВІЛЬНЕ РЕДАГУВАННЯ
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {stats.unspentPoints > 0 && !isGm && (
            <span className="inline-flex items-center gap-1 rounded border border-amber-500 bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-950">
              <Sparkles className="h-3 w-3" />
              Доступно: {stats.unspentPoints}
            </span>
          )}
          {stats.unspentPoints < 0 && (
            <span className="rounded border border-red-400 bg-red-100 px-2 py-0.5 font-bold text-red-900">
              Перевитрата: {Math.abs(stats.unspentPoints)}
            </span>
          )}
        </div>
      </div>

      {hasDraft && !isGm && (
        <div className="sticky top-14 z-20 flex flex-wrap items-center justify-between gap-2 rounded border-2 border-[#16232e] bg-[#1e2629] px-3 py-2 font-mono text-xs text-[#faf7f0] shadow-lg">
          <span>
            Чернетка: <strong className="text-[#e8a317]">+{stats.spentDraftPoints}</strong> очк.
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onResetDraft}
              className="inline-flex items-center gap-1 rounded border border-[#faf7f0]/30 px-2 py-1 text-[11px] hover:bg-[#faf7f0]/15"
            >
              <RotateCcw className="h-3 w-3" />
              Скинути
            </button>
            <button
              type="button"
              onClick={onConfirmDraft}
              className="inline-flex items-center gap-1 rounded bg-[#e8a317] px-2.5 py-1 text-[11px] font-bold text-[#16232e] transition hover:bg-[#f5b935]"
            >
              <Check className="h-3.5 w-3.5" />
              Підтвердити прокачування
            </button>
          </div>
        </div>
      )}

      {/* Dense 8-row matrix directly on white A4 paper — no per-row cards! */}
      <div className="space-y-2">
        {MAIN_SKILLS.map((skill) => {
          const isBlocked = stats.blockedMainSet.has(skill.id);
          const hasProfBonus =
            stats.professionBonus?.kind === 'main' && stats.professionBonus.id === skill.id;
          const bonusCount = hasProfBonus ? 1 : 0;
          const lockedCount = character.lockedMainSkills[skill.id] ?? 0;
          const draftCount = draft.main[skill.id] ?? 0;
          const effValue = stats.effectiveMainSkills[skill.id];
          const usesHex = skill.subSkills.length === 3;

          return (
            <div
              key={skill.id}
              className={`relative px-1 py-1 ${
                isBlocked ? 'border-[1.5px] border-[#f0535b] bg-red-50/15' : ''
              }`}
            >
              {/* Exact thin red X overlay for Fool ("Дурень") */}
              {isBlocked && (
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                  aria-hidden="true"
                >
                  <line x1="0" y1="0" x2="100" y2="100" stroke="#f0535b" strokeWidth="1.2" />
                  <line x1="100" y1="0" x2="0" y2="100" stroke="#f0535b" strokeWidth="1.2" />
                </svg>
              )}

              <div
                className={`flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2 ${
                  isBlocked ? 'opacity-35 grayscale' : ''
                }`}
              >
                {/* Icon + 5 tall rectangular bars */}
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex w-12 shrink-0 flex-col items-center justify-center text-[#16232e]"
                    title={`${skill.name} (${effValue}/${MAX_SKILL_LEVEL})`}
                  >
                    <SkillIcon skillId={skill.id} className="h-11 w-11" />
                    <span className="mt-0.5 max-w-[54px] truncate font-mono text-[9px] font-semibold leading-none text-[#16232e]/65">
                      {skill.shortName}
                      {hasProfBonus ? ' ★' : ''}
                    </span>
                  </div>

                  <div className="flex items-center gap-[6px]">
                    {Array.from({ length: MAX_SKILL_LEVEL }).map((_, idx) => {
                      const pipNumber = idx + 1;
                      let fillState: 'empty' | 'bonus' | 'locked' | 'draft' = 'empty';
                      if (pipNumber <= bonusCount) {
                        fillState = 'bonus';
                      } else if (pipNumber <= bonusCount + lockedCount) {
                        fillState = 'locked';
                      } else if (pipNumber <= bonusCount + lockedCount + draftCount) {
                        fillState = 'draft';
                      }

                      const canClick =
                        isGm ||
                        (!isBlocked &&
                          ((pipNumber > effValue && canIncrementMainSkill(stats, skill.id)) ||
                            fillState === 'draft'));

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={!canClick}
                          onClick={() => handleMainPipClick(skill.id, idx)}
                          aria-label={`${skill.name}: рівень ${pipNumber}`}
                          title={`${skill.name}: ${effValue}/${MAX_SKILL_LEVEL}${
                            fillState === 'bonus' ? ' (Бонус професії)' : ''
                          }`}
                          className={`h-[52px] w-[26px] rounded-[2px] border-[1.8px] transition ${
                            canClick ? 'cursor-pointer hover:scale-[1.06]' : 'cursor-default'
                          } ${
                            fillState === 'draft'
                              ? 'border-dashed border-red-700'
                              : 'border-[#16232e]'
                          }`}
                          style={{
                            backgroundColor:
                              fillState === 'bonus'
                                ? '#e8a317'
                                : fillState === 'locked'
                                  ? character.accentColor
                                  : fillState === 'draft'
                                    ? `${character.accentColor}99`
                                    : '#ffffff',
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Sub-skills stacked snugly beside the 5 bars */}
                <div className="flex flex-1 flex-col gap-[4px] pl-1 sm:pl-1.5">
                  {skill.subSkills.map((subId) => {
                    const subDef = SUB_SKILL_MAP[subId];
                    const subProfBonus =
                      stats.professionBonus?.kind === 'sub' && stats.professionBonus.id === subId
                        ? 1
                        : 0;
                    const subLocked = character.lockedSubSkills[subId] ?? 0;
                    const subDraft = draft.sub[subId] ?? 0;
                    const subEff = stats.effectiveSubSkills[subId];
                    const unlocked = stats.unlockedSubSkills[subId];

                    return (
                      <div key={subId} className="flex items-center gap-1.5">
                        <div
                          className="flex w-[118px] shrink-0 items-center justify-center gap-1 rounded-[2px] border-[1.5px] border-[#16232e] bg-white px-2 py-[3px] font-mono text-[11.5px] font-semibold leading-tight text-[#16232e]"
                          title={
                            unlocked || isGm || isBlocked
                              ? `${subDef.name}: ${subEff}/${MAX_SKILL_LEVEL}`
                              : `${subDef.name} (відкриється на 5 рівні «${skill.name}»)`
                          }
                        >
                          <span className="truncate">{subDef.name}</span>
                          {!unlocked && !isGm && !isBlocked && (
                            <Lock className="h-2.5 w-2.5 shrink-0 text-[#16232e]/35" />
                          )}
                        </div>

                        <div className="flex items-center gap-[3px]">
                          {Array.from({ length: MAX_SKILL_LEVEL }).map((_, idx) => {
                            const pipNumber = idx + 1;
                            let fillState: 'empty' | 'bonus' | 'locked' | 'draft' = 'empty';
                            if (pipNumber <= subProfBonus) {
                              fillState = 'bonus';
                            } else if (pipNumber <= subProfBonus + subLocked) {
                              fillState = 'locked';
                            } else if (pipNumber <= subProfBonus + subLocked + subDraft) {
                              fillState = 'draft';
                            }

                            const canClick =
                              isGm ||
                              (!isBlocked &&
                                ((pipNumber > subEff && canIncrementSubSkill(stats, subId)) ||
                                  fillState === 'draft'));

                            return (
                              <button
                                key={idx}
                                type="button"
                                disabled={!canClick}
                                onClick={() => handleSubPipClick(subId, idx)}
                                aria-label={`${subDef.name}: рівень ${pipNumber}`}
                                title={
                                  fillState === 'bonus'
                                    ? 'Безкоштовний бонус професії (+1)'
                                    : !unlocked && !isGm
                                      ? 'Потрібен 5 рівень основної навички'
                                      : `${subDef.name} (${subEff}/${MAX_SKILL_LEVEL})`
                                }
                                className={`transition ${
                                  canClick ? 'cursor-pointer hover:scale-110' : 'cursor-default'
                                }`}
                              >
                                <SubPipIcon
                                  shape={usesHex ? 'hex' : 'star'}
                                  fillState={fillState}
                                  accentColor={character.accentColor}
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tiny legend */}
      <div className="flex flex-wrap items-center gap-3 pt-1 font-mono text-[10px] text-[#16232e]/60">
        <span className="inline-flex items-center gap-1">
          <span
            className="inline-block h-2.5 w-2.5 rounded-[1px] border border-[#16232e]"
            style={{ backgroundColor: character.accentColor }}
          />
          Зафіксовано
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-[1px] border border-[#16232e] bg-[#e8a317]" />
          Бонус професії (+1)
        </span>
        <span className="inline-flex items-center gap-1">
          <span
            className="inline-block h-2.5 w-2.5 rounded-[1px] border border-dashed border-red-700"
            style={{ backgroundColor: `${character.accentColor}99` }}
          />
          Чернетка
        </span>
      </div>
    </section>
  );
}
