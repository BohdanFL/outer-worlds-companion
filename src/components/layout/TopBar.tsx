import { BookOpen, LogOut, RefreshCw, Shield, Users } from 'lucide-react';

interface TopBarProps {
  title: string;
  subtitle?: string;
  isDemoMode: boolean;
  isRefreshing: boolean;
  onForceRefresh: () => void;
  onOpenReference: () => void;
  onSwitchRole: () => void;
  onLogout: () => void;
}

export function TopBar({
  title,
  subtitle,
  isDemoMode,
  isRefreshing,
  onForceRefresh,
  onOpenReference,
  onSwitchRole,
  onLogout,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-[#1b1a17] bg-[#1e2629] text-[#faf7f0] shadow-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#e8a317] bg-[#e8a317]/15 text-[#e8a317]">
            <Shield className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate font-display text-base font-bold uppercase tracking-wider text-[#e8a317] sm:text-lg">
                {title}
              </span>
              {isDemoMode && (
                <span className="hidden rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300 sm:inline">
                  ЛОКАЛЬНИЙ РЕЖИМ
                </span>
              )}
            </div>
            {subtitle && (
              <p className="truncate font-mono text-[11px] text-[#faf7f0]/70">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onForceRefresh}
            disabled={isRefreshing}
            title="Примусово оновити дані з бази"
            className="inline-flex items-center gap-1.5 rounded border border-[#faf7f0]/25 bg-[#faf7f0]/10 px-2.5 py-1.5 font-mono text-xs font-medium text-[#faf7f0] transition hover:bg-[#faf7f0]/20 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span className="hidden md:inline">Оновити дані</span>
          </button>

          <button
            type="button"
            onClick={onOpenReference}
            title="Довідник правил (травми к20, зброя, перевірки)"
            className="inline-flex items-center gap-1.5 rounded border border-[#e8a317]/50 bg-[#e8a317]/15 px-2.5 py-1.5 font-mono text-xs font-medium text-[#f5d078] transition hover:bg-[#e8a317]/25"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Довідник</span>
          </button>

          <button
            type="button"
            onClick={onSwitchRole}
            title="Змінити персонажа або роль"
            className="inline-flex items-center gap-1.5 rounded border border-[#faf7f0]/25 bg-[#faf7f0]/10 px-2.5 py-1.5 font-mono text-xs font-medium text-[#faf7f0] transition hover:bg-[#faf7f0]/20"
          >
            <Users className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Змінити персонажа</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            title="Вийти з акаунта компанії"
            className="inline-flex items-center gap-1 rounded border border-red-400/35 bg-red-500/15 px-2 py-1.5 font-mono text-xs font-medium text-red-200 transition hover:bg-red-500/30"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Вийти</span>
          </button>
        </div>
      </div>
    </header>
  );
}
