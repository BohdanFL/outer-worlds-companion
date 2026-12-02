import { MAX_ARMOR } from '../../domain/constants';

interface ArmorStarsProps {
  armor: number;
  onChangeArmor: (nextArmor: number) => void;
}

export function ArmorStars({ armor, onChangeArmor }: ArmorStarsProps) {
  const handleClick = (starValue: number) => {
    // Clicking the currently active highest star lowers it by 1 (allows setting to 0)
    if (starValue === armor) {
      onChangeArmor(starValue - 1);
    } else {
      onChangeArmor(starValue);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div className="mb-1 flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1b1a17]/75">
        <span>Броня</span>
        <span className="rounded bg-[#1b1a17]/10 px-1.5 py-0.5 text-[#1b1a17]">
          {armor} / {MAX_ARMOR}
        </span>
      </div>
      <div className="flex items-center gap-1.5" role="group" aria-label="Рівень броні">
        {Array.from({ length: MAX_ARMOR }).map((_, idx) => {
          const val = idx + 1;
          const active = val <= armor;
          return (
            <button
              key={val}
              type="button"
              onClick={() => handleClick(val)}
              aria-label={`Встановити броню ${val}`}
              title={
                val === armor
                  ? `Зменшити броню до ${val - 1}`
                  : `Встановити броню ${val}`
              }
              className="group p-0.5 transition-transform hover:scale-110 active:scale-95"
            >
              <svg viewBox="0 0 32 32" className="h-8 w-8">
                <polygon
                  points="16,2.5 20.1,10.8 29.3,12.1 22.6,18.6 24.2,27.8 16,23.4 7.8,27.8 9.4,18.6 2.7,12.1 11.9,10.8"
                  fill={active ? '#e8a317' : 'transparent'}
                  stroke="#1b1a17"
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                  className={
                    active
                      ? 'transition-colors'
                      : 'transition-colors group-hover:fill-[#e8a317]/30'
                  }
                />
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
}
