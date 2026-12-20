import {
  BookOpen,
  Database,
  Eye,
  EyeOff,
  FlaskConical,
  History,
  LogOut,
  Shield,
  Users,
} from 'lucide-react';

interface TopBarProps {
  title: string;
  subtitle?: string;
  appVersion: string;
  hasUnseenChangelog?: boolean;
  isChangelogOpen?: boolean;
  isDemoMode: boolean;
  isDeveloper: boolean;
  isDevSandbox?: boolean;
  onToggleDevSandbox?: () => void;
  hideGmQuests?: boolean;
  onToggleHideGmQuests?: () => void;
  onOpenChangelog: () => void;
  onOpenReference: () => void;
  onSwitchRole: () => void;
  onLogout: () => void;
}

export function TopBar({
  title,
  subtitle,
  appVersion,
  hasUnseenChangelog = false,
  isChangelogOpen = false,
  isDemoMode,
  isDeveloper,
  isDevSandbox = true,
  onToggleDevSandbox,
  hideGmQuests = true,
  onToggleHideGmQuests,
  onOpenChangelog,
  onOpenReference,
  onSwitchRole,
  onLogout,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-[58px] items-center border-b-2 border-[#1b1a17] bg-[#1e2629] text-[#faf7f0] shadow-md sm:h-[62px]">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-3 sm:px-5">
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
              {isDeveloper && (
                <button
                  type="button"
                  onClick={onToggleDevSandbox}
                  title={
                    isDevSandbox
                      ? 'Активна ізольована DEV-пісочниця (колекції dev_*): зміни не впливають на гру. Натисніть, щоб перемкнутися на бойові дані.'
                      : 'УВАГА: відкрито БОЙОВУ базу гри! Зміни впливають на реальну кампанію. Натисніть, щоб повернутися в DEV-пісочницю.'
                  }
                  className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold transition ${
                    isDevSandbox
                      ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                      : 'border-red-400/70 bg-red-600/30 text-red-100 hover:bg-red-600/45'
                  }`}
                >
                  {isDevSandbox ? (
                    <>
                      <FlaskConical className="h-3 w-3" />
                      <span>DEV ПІСОЧНИЦЯ</span>
                    </>
                  ) : (
                    <>
                      <Database className="h-3 w-3" />
                      <span>БОЙОВА БАЗА</span>
                    </>
                  )}
                </button>
              )}
            </div>
            {subtitle && (
              <p className="truncate font-mono text-[11px] text-[#faf7f0]/70">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {isDeveloper && !isDevSandbox && onToggleHideGmQuests && (
            <button
              type="button"
              onClick={onToggleHideGmQuests}
              title={
                hideGmQuests
                  ? 'Анти-спойлер увімкнено: бойові квести Генерального директора приховані. Натисніть, щоб показати всі.'
                  : 'Зараз видно всі бойові квести Генерального директора. Натисніть, щоб приховати їх.'
              }
              className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 font-mono text-xs font-medium transition ${
                hideGmQuests
                  ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                  : 'border-amber-400/50 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
              }`}
            >
              {hideGmQuests ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {hideGmQuests ? 'Без спойлерів' : 'Усі квести'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenChangelog}
            title={
              hasUnseenChangelog
                ? `Журнал змін (нове оновлення v${appVersion})`
                : `Журнал змін (поточна версія v${appVersion})`
            }
            aria-label={`Журнал змін, версія ${appVersion}`}
            className={`relative inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 font-mono text-xs font-medium transition ${
              isChangelogOpen
                ? 'border-[#e8a317] bg-[#e8a317] text-[#1b1a17]'
                : 'border-[#faf7f0]/25 bg-[#faf7f0]/10 text-[#faf7f0] hover:bg-[#faf7f0]/20'
            }`}
          >
            <History className="h-3.5 w-3.5 shrink-0" />
            <span>v{appVersion}</span>
            {hasUnseenChangelog && !isChangelogOpen && (
              <span
                aria-hidden="true"
                className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#e8a317] ring-2 ring-[#1e2629]"
              />
            )}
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
