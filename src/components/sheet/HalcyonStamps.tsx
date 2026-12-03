import type { CorporationId } from '../../domain/types';

export function OuterWorldsLogo({ className = 'w-44' }: { className?: string }) {
  return (
    <img
      src="/assets/outer-worlds-logo.png"
      alt="The Outer Worlds"
      className={`h-auto select-none object-contain ${className}`}
      draggable={false}
    />
  );
}

export function PaidStamp({ className = 'w-28' }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 88" className={className} aria-label="Сплачено">
      <g transform="rotate(-14 70 44)" opacity="0.9">
        <ellipse
          cx="70"
          cy="44"
          rx="62"
          ry="34"
          fill="#c82333"
          fillOpacity="0.88"
          stroke="#8f121f"
          strokeWidth="2.5"
        />
        <ellipse
          cx="70"
          cy="44"
          rx="55"
          ry="28"
          fill="none"
          stroke="#faf7f0"
          strokeWidth="1.2"
          strokeDasharray="4 2"
        />
        <text
          x="70"
          y="26"
          textAnchor="middle"
          fill="#faf7f0"
          fontFamily="IBM Plex Mono, monospace"
          fontSize="8"
          fontWeight="700"
          letterSpacing="2"
        >
          ★ УСІ ЗБОРИ ★
        </text>
        <text
          x="70"
          y="50"
          textAnchor="middle"
          fill="#faf7f0"
          fontFamily="Oswald, sans-serif"
          fontSize="20"
          fontWeight="700"
          letterSpacing="2"
        >
          СПЛАЧЕНО
        </text>
        <text
          x="70"
          y="66"
          textAnchor="middle"
          fill="#faf7f0"
          fontFamily="IBM Plex Mono, monospace"
          fontSize="7"
          letterSpacing="1.5"
        >
          HALCYON HOLDINGS
        </text>
      </g>
    </svg>
  );
}

export function HalcyonStamp({ className = 'w-24 h-24' }: { className?: string }) {
  return (
    <img
      src="/assets/halcyon-logo.png"
      alt="Печатка Halcyon"
      className={`select-none object-contain mix-blend-multiply ${className}`}
      draggable={false}
    />
  );
}

export function CorporationStamp({
  corporation,
  className = 'w-44',
}: {
  corporation: CorporationId;
  className?: string;
}) {
  if (corporation === 'none') {
    return (
      <div className="border border-dashed border-[#1b1a17]/40 px-3 py-2 text-center font-mono text-[10px] uppercase tracking-wider text-[#1b1a17]/50">
        Місце для печатки корпорації
      </div>
    );
  }

  if (corporation === 'hephaestos') {
    return (
      <img
        src="/assets/hephaestos-logo.png"
        alt="Hephaestos Mining Co."
        className={`h-auto max-h-28 select-none object-contain mix-blend-multiply ${className}`}
        draggable={false}
      />
    );
  }

  if (corporation === 'halcyon') {
    return (
      <img
        src="/assets/halcyon-logo.png"
        alt="Halcyon Holdings"
        className="h-24 w-24 select-none object-contain mix-blend-multiply"
        draggable={false}
      />
    );
  }

  const labelMap: Record<
    Exclude<CorporationId, 'none' | 'hephaestos' | 'halcyon'>,
    { title: string; sub: string }
  > = {
    spacers_choice: { title: "SPACER'S CHOICE", sub: 'IT’S NOT THE BEST CHOICE' },
    auntie_cleo: { title: 'AUNTIE CLEO', sub: 'BETTER THAN NATURE' },
    msi: { title: 'M.S.I.', sub: 'MONARCH STELLAR IND.' },
    sublight: { title: 'SUBLIGHT', sub: 'SALVAGE & SHIPPING' },
  };
  const info = labelMap[corporation];

  return (
    <div className="inline-flex flex-col items-center border-2 border-[#1b1a17]/80 bg-[#1b1a17]/5 px-4 py-2 text-center">
      <span className="font-display text-lg font-bold tracking-widest text-[#1b1a17]">
        {info.title}
      </span>
      <span className="font-mono text-[9px] font-semibold tracking-wider text-[#1b1a17]/70">
        {info.sub}
      </span>
    </div>
  );
}
