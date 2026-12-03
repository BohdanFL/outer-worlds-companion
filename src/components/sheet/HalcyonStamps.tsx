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

export function PaidStamp({ className = 'w-32' }: { className?: string }) {
  return (
    <img
      src="/assets/paid-stamp.png"
      alt="Сплачено — Усі збори"
      className={`h-auto select-none object-contain ${className}`}
      draggable={false}
    />
  );
}

export function MedicalStamp({ className = 'w-28' }: { className?: string }) {
  return (
    <img
      src="/assets/medical-stamp.png"
      alt=""
      aria-hidden="true"
      className={`h-auto select-none object-contain mix-blend-multiply ${className}`}
      draggable={false}
    />
  );
}

export function RedPin({ className = 'w-9' }: { className?: string }) {
  return (
    <img
      src="/assets/red-pin.png"
      alt=""
      aria-hidden="true"
      className={`h-auto select-none object-contain [filter:drop-shadow(3px_5px_3px_rgba(22,35,46,0.42))] ${className}`}
      draggable={false}
    />
  );
}

export function HalcyonStamp({ className = 'w-28 h-28' }: { className?: string }) {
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
  className = 'w-40',
}: {
  corporation: CorporationId;
  className?: string;
}) {
  if (corporation === 'none') {
    return (
      <div className="border border-dashed border-[#16232e]/35 px-3 py-2 text-center font-mono text-[10px] uppercase tracking-wider text-[#16232e]/45">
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
    <div className="inline-flex flex-col items-center border-2 border-[#16232e]/80 bg-[#16232e]/5 px-4 py-2 text-center">
      <span className="font-display text-lg font-bold tracking-widest text-[#16232e]">
        {info.title}
      </span>
      <span className="font-mono text-[9px] font-semibold tracking-wider text-[#16232e]/70">
        {info.sub}
      </span>
    </div>
  );
}
