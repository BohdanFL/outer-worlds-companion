import type { ReactNode } from 'react';

function CornerFlourish({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      className={`pointer-events-none h-7 w-7 text-[#16232e] ${className ?? ''}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 33 V12 C3 6 7 3 13 3 H33" />
      <path d="M9 28 V14 C9 10 11 9 15 9 H28" strokeWidth="1.4" />
      <path d="M5 17 C1 15 2 9 7 10 C10 10.5 9 14 7 14" strokeWidth="1.6" />
      <path d="M17 5 C15 1 9 2 10 7 C10.5 10 14 9 14 7" strokeWidth="1.6" />
      <circle cx="5.5" cy="5.5" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function OrnateFrame({
  children,
  className = '',
  innerClassName = '',
}: {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
}) {
  return (
    <div className={`relative p-[6px] ${className}`}>
      <CornerFlourish className="absolute -left-1.5 -top-1.5 z-10" />
      <CornerFlourish className="absolute -right-1.5 -top-1.5 z-10 scale-x-[-1]" />
      <CornerFlourish className="absolute -bottom-1.5 -left-1.5 z-10 scale-y-[-1]" />
      <CornerFlourish className="absolute -bottom-1.5 -right-1.5 z-10 scale-x-[-1] scale-y-[-1]" />
      <div
        className={`relative border-[2px] border-[#16232e] bg-white outline outline-1 outline-offset-[2px] outline-[#16232e]/85 ${innerClassName}`}
      >
        {children}
      </div>
    </div>
  );
}

export function ScrollNameplate({
  name,
  className = '',
}: {
  name: string;
  className?: string;
}) {
  return (
    <div className={`relative w-full ${className}`}>
      <img
        src="/assets/name-frame.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="block h-auto w-full select-none"
      />
      <div className="absolute inset-0 flex items-center justify-center pl-[9%] pr-[5%] pt-[2%]">
        <h1 className="line-clamp-2 text-center font-serif text-[17px] font-bold leading-[1.15] tracking-tight text-[#16232e]">
          {name}
        </h1>
      </div>
    </div>
  );
}
