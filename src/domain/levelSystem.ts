import { LEVEL_THRESHOLDS } from './constants';
import type { LevelSystemConfig } from './types';

export const MAX_CUSTOM_LEVELS = 30;

export const DEFAULT_LEVEL_SYSTEM: LevelSystemConfig = {
  thresholds: [...LEVEL_THRESHOLDS.slice(1)],
  startingSkillPoints: 2,
  pointsPerLevel: 3,
  brilliantMindStartBonus: 1,
  brilliantMindEveryLevels: 3,
};

export function cloneLevelSystem(config: LevelSystemConfig): LevelSystemConfig {
  return {
    thresholds: [...config.thresholds],
    startingSkillPoints: config.startingSkillPoints,
    pointsPerLevel: config.pointsPerLevel,
    brilliantMindStartBonus: config.brilliantMindStartBonus,
    brilliantMindEveryLevels: config.brilliantMindEveryLevels,
    ...(typeof config.updatedAt === 'number' ? { updatedAt: config.updatedAt } : {}),
  };
}

export function validateLevelSystem(config: LevelSystemConfig): string[] {
  const errors: string[] = [];

  if (!Array.isArray(config.thresholds) || config.thresholds.length === 0) {
    errors.push('Має бути щонайменше 1 рівень.');
  } else if (config.thresholds.length > MAX_CUSTOM_LEVELS) {
    errors.push(`Максимальна кількість рівнів — ${MAX_CUSTOM_LEVELS}.`);
  } else {
    for (let i = 0; i < config.thresholds.length; i++) {
      const val = config.thresholds[i];
      if (!Number.isFinite(val) || !Number.isInteger(val) || val < 1) {
        errors.push(`Рівень ${i + 1}: поріг ОД має бути цілим числом не менше 1.`);
      } else if (i > 0 && val <= config.thresholds[i - 1]) {
        errors.push(
          `Рівень ${i + 1}: поріг ОД (${val}) має бути більшим за рівень ${i} (${config.thresholds[i - 1]}).`,
        );
      }
    }
  }

  if (
    !Number.isFinite(config.startingSkillPoints) ||
    !Number.isInteger(config.startingSkillPoints) ||
    config.startingSkillPoints < 0 ||
    config.startingSkillPoints > 20
  ) {
    errors.push('Стартові очки навичок мають бути цілим числом від 0 до 20.');
  }

  if (
    !Number.isFinite(config.pointsPerLevel) ||
    !Number.isInteger(config.pointsPerLevel) ||
    config.pointsPerLevel < 0 ||
    config.pointsPerLevel > 10
  ) {
    errors.push('Очки за кожен рівень мають бути цілим числом від 0 до 10.');
  }

  if (
    !Number.isFinite(config.brilliantMindStartBonus) ||
    !Number.isInteger(config.brilliantMindStartBonus) ||
    config.brilliantMindStartBonus < 0 ||
    config.brilliantMindStartBonus > 5
  ) {
    errors.push('Стартовий бонус «Визначного ума» має бути від 0 до 5.');
  }

  if (
    !Number.isFinite(config.brilliantMindEveryLevels) ||
    !Number.isInteger(config.brilliantMindEveryLevels) ||
    config.brilliantMindEveryLevels < 0 ||
    config.brilliantMindEveryLevels > 10
  ) {
    errors.push('Інтервал бонусу «Визначного ума» має бути від 0 (вимк.) до 10.');
  }

  return errors;
}

export function sanitizeLevelSystem(
  config: LevelSystemConfig,
  now = Date.now(),
): LevelSystemConfig {
  return {
    thresholds: config.thresholds.map((n) => Math.max(1, Math.floor(Number(n) || 0))),
    startingSkillPoints: Math.max(0, Math.min(20, Math.floor(config.startingSkillPoints))),
    pointsPerLevel: Math.max(0, Math.min(10, Math.floor(config.pointsPerLevel))),
    brilliantMindStartBonus: Math.max(
      0,
      Math.min(5, Math.floor(config.brilliantMindStartBonus)),
    ),
    brilliantMindEveryLevels: Math.max(
      0,
      Math.min(10, Math.floor(config.brilliantMindEveryLevels)),
    ),
    updatedAt: now,
  };
}

export function resolveLevelSystem(
  custom?: LevelSystemConfig | null,
): LevelSystemConfig {
  if (!custom || !Array.isArray(custom.thresholds) || custom.thresholds.length === 0) {
    return cloneLevelSystem(DEFAULT_LEVEL_SYSTEM);
  }
  const candidate: LevelSystemConfig = {
    thresholds: custom.thresholds,
    startingSkillPoints:
      typeof custom.startingSkillPoints === 'number'
        ? custom.startingSkillPoints
        : DEFAULT_LEVEL_SYSTEM.startingSkillPoints,
    pointsPerLevel:
      typeof custom.pointsPerLevel === 'number'
        ? custom.pointsPerLevel
        : DEFAULT_LEVEL_SYSTEM.pointsPerLevel,
    brilliantMindStartBonus:
      typeof custom.brilliantMindStartBonus === 'number'
        ? custom.brilliantMindStartBonus
        : DEFAULT_LEVEL_SYSTEM.brilliantMindStartBonus,
    brilliantMindEveryLevels:
      typeof custom.brilliantMindEveryLevels === 'number'
        ? custom.brilliantMindEveryLevels
        : DEFAULT_LEVEL_SYSTEM.brilliantMindEveryLevels,
    ...(typeof custom.updatedAt === 'number' ? { updatedAt: custom.updatedAt } : {}),
  };

  if (validateLevelSystem(candidate).length > 0) {
    return cloneLevelSystem(DEFAULT_LEVEL_SYSTEM);
  }
  return cloneLevelSystem(candidate);
}

export function suggestNextLevelThreshold(thresholds: readonly number[]): number {
  if (thresholds.length === 0) return DEFAULT_LEVEL_SYSTEM.thresholds[0];
  const last = thresholds[thresholds.length - 1];
  if (thresholds.length === 1) return last * 2;
  const step = Math.max(100, last - thresholds[thresholds.length - 2]);
  return last + step;
}
