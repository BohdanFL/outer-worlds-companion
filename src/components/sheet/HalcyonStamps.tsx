import type { CorporationId } from '../../domain/types';

export function OuterWorldsLogo({ className = 'w-44' }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 110" className={className} aria-label="The Outer Worlds">
      <g transform="rotate(-11 130 55)">
        <text
          x="132"
          y="28"
          textAnchor="middle"
          fill="#e29612"
          fontFamily="Oswald, sans-serif"
          fontSize="16"
          fontWeight="700"
          letterSpacing="4"
        >
          THE
        </text>
        <circle
          cx="46"
          cy="56"
          r="26"
          fill="none"
          stroke="#e29612"
          strokeWidth="6.5"
          strokeDasharray="130 34"
          strokeDashoffset="16"
        />
        <text
          x="148"
          y="63"
          textAnchor="middle"
          fill="#e29612"
          fontFamily="Oswald, sans-serif"
          fontSize="37"
          fontWeight="700"
          letterSpacing="2"
        >
          UTER
        </text>
        <text
          x="146"
          y="96"
          textAnchor="middle"
          fill="#e29612"
          fontFamily="Oswald, sans-serif"
          fontSize="36"
          fontWeight="700"
          letterSpacing="2"
        >
          WORLDS
        </text>
        <line x1="76" y1="68" x2="225" y2="68" stroke="#e29612" strokeWidth="2.5" />
      </g>
    </svg>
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
    <svg viewBox="0 0 120 120" className={className} aria-label="Печатка Halcyon">
      <g transform="rotate(11 60 60)" opacity="0.72">
        <circle
          cx="60"
          cy="60"
          r="53"
          fill="none"
          stroke="#1b1a17"
          strokeWidth="4"
          strokeDasharray="18 3 40 2 22 4"
        />
        <circle cx="60" cy="60" r="45" fill="none" stroke="#1b1a17" strokeWidth="1.2" />
        <line x1="16" y1="45" x2="104" y2="45" stroke="#1b1a17" strokeWidth="1.5" />
        <line x1="16" y1="75" x2="104" y2="75" stroke="#1b1a17" strokeWidth="1.5" />
        <text
          x="60"
          y="67"
          textAnchor="middle"
          fill="#1b1a17"
          fontFamily="Oswald, sans-serif"
          fontSize="22"
          fontWeight="700"
          letterSpacing="1.5"
        >
          HALCYON
        </text>
        <text
          x="60"
          y="36"
          textAnchor="middle"
          fill="#1b1a17"
          fontFamily="IBM Plex Mono, monospace"
          fontSize="7.5"
          fontWeight="700"
        >
          APPROVED
        </text>
        <text
          x="60"
          y="91"
          textAnchor="middle"
          fill="#1b1a17"
          fontFamily="IBM Plex Mono, monospace"
          fontSize="7"
          fontWeight="600"
        >
          COLONY BOARD
        </text>
      </g>
    </svg>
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
      <svg viewBox="0 0 210 86" className={className} aria-label="Hephaestos">
        <g opacity="0.86">
          <path
            d="M14 70 L58 14 L88 42 L118 8 L194 70 Z"
            fill="#2b2a27"
          />
          <path
            d="M58 14 L74 36 L58 32 L46 42 Z M118 8 L138 35 L118 28 L104 38 Z"
            fill="#faf7f0"
            fillOpacity="0.24"
          />
          <rect x="8" y="47" width="194" height="27" fill="#2b2a27" />
          <text
            x="105"
            y="67"
            textAnchor="middle"
            fill="#faf7f0"
            fontFamily="Oswald, sans-serif"
            fontSize="24"
            fontWeight="700"
            letterSpacing="3"
          >
            HEPHAESTOS
          </text>
        </g>
      </svg>
    );
  }

  const labelMap: Record<Exclude<CorporationId, 'none' | 'hephaestos'>, { title: string; sub: string }> = {
    halcyon: { title: 'HALCYON', sub: 'HOLDINGS BOARD' },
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
