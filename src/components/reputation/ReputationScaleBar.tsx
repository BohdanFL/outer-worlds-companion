import {
  formatReputationScore,
  getReputationTier,
  REPUTATION_MAX,
  type ReputationBounds,
  type ReputationTierId,
} from '../../domain/reputation';

interface ReputationScaleBarProps {
  value: number;
  bounds?: ReputationBounds;
  compact?: boolean;
}

const TIER_BADGE_STYLES: Record<ReputationTierId, string> = {
  hatred: 'border-red-900/50 bg-red-950/15 text-red-950',
  hostile: 'border-red-600/40 bg-red-100 text-red-900',
  distrust: 'border-orange-600/40 bg-orange-100 text-orange-950',
  neutral: 'border-[#1b1a17]/20 bg-[#f2e8d5] text-[#1b1a17]/80',
  friendly: 'border-teal-700/35 bg-teal-50 text-teal-900',
  respected: 'border-emerald-700/40 bg-emerald-100 text-emerald-950',
  admired: 'border-amber-600/60 bg-emerald-800 text-[#faf7f0]',
};

const TIER_BAR_FILL: Record<ReputationTierId, string> = {
  hatred: 'bg-red-900',
  hostile: 'bg-red-600',
  distrust: 'bg-orange-500',
  neutral: 'bg-stone-400',
  friendly: 'bg-teal-600',
  respected: 'bg-emerald-600',
  admired: 'bg-emerald-700',
};

export function ReputationScaleBar({
  value,
  bounds,
  compact = false,
}: ReputationScaleBarProps) {
  const tier = getReputationTier(value);
  const formatted = formatReputationScore(value);
  const percent = (Math.abs(value) / REPUTATION_MAX) * 50;
  const leftBlocked = (bounds?.min ?? -REPUTATION_MAX) >= 0;
  const rightBlocked = (bounds?.max ?? REPUTATION_MAX) <= 0;

  return (
    <div className={compact ? 'min-w-[160px] flex-1' : 'w-full'}>
      <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[11px]">
        <span className="font-bold text-[#1b1a17]">{formatted}</span>
        <span
          className={`rounded border px-1.5 py-0.5 text-[10px] font-bold leading-none ${TIER_BADGE_STYLES[tier.id]}`}
        >
          {tier.label}
        </span>
      </div>

      <div
        className="relative h-2.5 w-full overflow-hidden rounded-sm border border-[#1b1a17]/35 bg-[#f7f2e8]"
        aria-label={`Репутація ${formatted} (${tier.label})`}
      >
        {leftBlocked && (
          <div
            title="Обмежено рисою: не падає нижче 0"
            className="absolute inset-y-0 left-0 w-1/2 bg-[#1b1a17]/12"
            style={{
              backgroundImage:
                'repeating-linear-gradient(-45deg, transparent, transparent 3px, rgba(27,26,23,0.12) 3px, rgba(27,26,23,0.12) 6px)',
            }}
          />
        )}

        {rightBlocked && (
          <div
            title="Обмежено рисою: не піднімається вище 0"
            className="absolute inset-y-0 right-0 w-1/2 bg-[#1b1a17]/12"
            style={{
              backgroundImage:
                'repeating-linear-gradient(-45deg, transparent, transparent 3px, rgba(27,26,23,0.12) 3px, rgba(27,26,23,0.12) 6px)',
            }}
          />
        )}

        {value > 0 && (
          <div
            className={`absolute inset-y-0 left-1/2 ${TIER_BAR_FILL[tier.id]}`}
            style={{ width: `${percent}%` }}
          />
        )}

        {value < 0 && (
          <div
            className={`absolute inset-y-0 right-1/2 ${TIER_BAR_FILL[tier.id]}`}
            style={{ width: `${percent}%` }}
          />
        )}

        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-[#1b1a17]/75" />
      </div>

      {!compact && (
        <div className="mt-0.5 flex justify-between font-mono text-[9px] text-[#1b1a17]/50">
          <span>-10</span>
          <span>0</span>
          <span>+10</span>
        </div>
      )}
    </div>
  );
}
