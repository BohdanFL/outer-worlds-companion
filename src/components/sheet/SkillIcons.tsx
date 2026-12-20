import type { MainSkillId } from '../../domain/types';

const SKILL_ICON_PATHS: Record<MainSkillId, string> = {
  melee: '/assets/skills/melee.png',
  ranged: '/assets/skills/ranged.png',
  explosives: '/assets/skills/explosives.png',
  defense: '/assets/skills/defense.png',
  perception: '/assets/skills/perception.png',
  stealth: '/assets/skills/stealth.png',
  speech: '/assets/skills/speech.png',
  tech: '/assets/skills/tech.png',
};

export function SkillIcon({
  skillId,
  className = 'w-9 h-9',
}: {
  skillId: MainSkillId;
  className?: string;
}) {
  return (
    <img
      src={SKILL_ICON_PATHS[skillId]}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`select-none object-contain ${className}`}
    />
  );
}
