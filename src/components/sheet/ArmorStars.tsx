import { MAX_ARMOR } from '../../domain/constants';

interface ArmorStarsProps {
  armor: number;
  onChangeArmor: (nextArmor: number) => void;
}

export function ArmorStars({ armor, onChangeArmor }: ArmorStarsProps) {
  const handleClick = (starValue: number) => {
    if (starValue === armor) {
      onChangeArmor(starValue - 1);
    } else {
      onChangeArmor(starValue);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center gap-1" role="group" aria-label="Рівень броні">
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
                  ? `Броня: зменшити до ${val - 1}`
                  : `Броня: встановити ${val}`
              }
              className="group p-0.5 transition-transform hover:scale-110 active:scale-95"
            >
              <svg viewBox="0 0 32 32" className="h-7 w-7 sm:h-8 sm:w-8">
                <polygon
                  points="16,2.5 20.1,10.8 29.3,12.1 22.6,18.6 24.2,27.8 16,23.4 7.8,27.8 9.4,18.6 2.7,12.1 11.9,10.8"
                  fill={active ? '#e8a317' : 'transparent'}
                  stroke="#16232e"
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
      <span className="mt-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#16232e]/60">
        Броня: {armor}/{MAX_ARMOR}
      </span>
    </div>
  );
}
