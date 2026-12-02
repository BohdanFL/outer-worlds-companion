import type { MainSkillId } from '../../domain/types';

export function SkillIcon({
  skillId,
  className = 'w-9 h-9',
}: {
  skillId: MainSkillId;
  className?: string;
}) {
  switch (skillId) {
    case 'melee':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 9 L35 35 M39 9 L13 35" />
          <path d="M7 13 L15 5 M41 13 L33 5" />
          <path d="M29 39 L39 29 M9 29 L19 39" />
          <path d="M35 35 L41 41 M13 35 L7 41" />
        </svg>
      );
    case 'ranged':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <circle cx="24" cy="24" r="13" />
          <circle cx="24" cy="24" r="3" fill="currentColor" />
          <path d="M24 5 V15 M24 33 V43 M5 24 H15 M33 24 H43" />
          <path d="M12 12 L17 17 M36 12 L31 17 M12 36 L17 31 M36 36 L31 31" strokeWidth="1.8" />
        </svg>
      );
    case 'explosives':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 5 L27 13 L36 8 L33 17 L43 18 L35 24 L42 32 L33 32 L35 42 L26 36 L22 43 L19 35 L10 39 L14 30 L5 26 L14 21 L9 12 L19 15 Z" />
          <rect x="20" y="19" width="8" height="11" rx="3" fill="currentColor" />
          <path d="M24 19 V15 H27" strokeWidth="2.2" />
        </svg>
      );
    case 'defense':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 11 L36 15 V26 C36 33 29 38 24 41 C19 38 14 33 14 26 V15 Z" fill="currentColor" fillOpacity="0.14" />
          <path d="M6 12 L14 18 M5 20 L13 24 M7 28 L13 30" strokeWidth="2" />
        </svg>
      );
    case 'perception':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 24 C12 14 36 14 42 24 C36 34 12 34 6 24 Z" />
          <circle cx="24" cy="24" r="6" />
          <circle cx="24" cy="24" r="2.2" fill="currentColor" />
          <path d="M24 6 V11 M24 37 V42 M13 10 L16 14 M35 10 L32 14 M13 38 L16 34 M35 38 L32 34" strokeWidth="2" />
        </svg>
      );
    case 'stealth':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="currentColor">
          <circle cx="27" cy="11" r="4.5" />
          <path d="M24 17 L16 24 L21 28 L14 39 L19 41 L26 30 L32 34 L31 42 L36 42 L37 31 L29 25 L34 20 L39 22 L40 18 L31 15 Z" />
        </svg>
      );
    case 'speech':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 10 H40 V31 H24 L14 40 V31 H8 Z" fill="currentColor" fillOpacity="0.14" />
          <circle cx="17" cy="21" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="24" cy="21" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="31" cy="21" r="2.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'tech':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 10 V38 M8 10 H16" />
          <path d="M32 10 C28 11 26 15 28 19 L21 26 C17 25 13 28 14 32 L18 29 L21 32 L18 36 C22 37 26 34 25 30 L32 23 C36 24 40 21 39 17 L35 20 L32 17 L35 13 C34 11 33 10 32 10 Z" fill="currentColor" fillOpacity="0.14" />
        </svg>
      );
  }
}
