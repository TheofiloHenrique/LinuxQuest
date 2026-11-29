import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';
import { useProgress } from '@/features/progress/ProgressContext';
import { AlertIcon, AwardIcon, BookOpenIcon, SettingsIcon, TerminalIcon } from './Icons';

interface AppShellProps {
  children: ReactNode;
  hideBottomNav?: boolean;
}

export function AppShell({ children, hideBottomNav = false }: AppShellProps) {
  const { t, i18n } = useTranslation();
  const { progress, updateSettings, storageAvailable } = useProgress();

  const currentLang = progress.settings.locale;

  const handleLangChange = (locale: 'en-US' | 'pt-BR') => {
    updateSettings({ locale });
    void i18n.changeLanguage(locale);
  };

  const navItems = [
    { to: '/learn', label: t('nav.learn'), icon: BookOpenIcon },
    { to: '/sandbox', label: t('nav.sandbox'), icon: TerminalIcon },
    { to: '/progress', label: t('nav.progress'), icon: AwardIcon },
    { to: '/settings', label: t('nav.settings'), icon: SettingsIcon },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-background text-text">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-[64px] w-full max-w-[var(--container-content)] items-center justify-between gap-md px-md lg:px-lg">
          <div className="flex items-center gap-lg">
            <NavLink
              to="/learn"
              className="lq-pressable inline-flex min-h-[44px] items-center gap-sm rounded-md px-xs text-text"
            >
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-surface-raised font-mono text-code text-primary"
                aria-hidden="true"
              >
                &gt;_
              </span>
              <span className="text-label-md font-semibold tracking-tight">{t('appName')}</span>
            </NavLink>

            <nav aria-label="Main navigation" className="hidden items-center gap-xs md:flex">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `lq-pressable inline-flex min-h-[44px] items-center gap-xs rounded-md px-3 text-label-md transition-colors ${
                      isActive
                        ? 'bg-surface text-primary'
                        : 'text-text-muted hover:bg-surface/70 hover:text-text'
                    }`
                  }
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-md">
            <span className="hidden items-center gap-xs text-label-md text-text-muted lg:inline-flex">
              <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
              <span>{t('status.savedOnDevice')}</span>
            </span>

            <div
              className="inline-flex items-center gap-xs rounded-md border border-border bg-surface p-xs"
              role="group"
              aria-label={t('nav.language')}
            >
              <button
                type="button"
                onClick={() => handleLangChange('en-US')}
                aria-pressed={currentLang === 'en-US'}
                className={`lq-pressable min-h-[36px] min-w-[44px] rounded-sm px-sm text-label-md transition-colors ${
                  currentLang === 'en-US'
                    ? 'bg-surface-raised text-text'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => handleLangChange('pt-BR')}
                aria-pressed={currentLang === 'pt-BR'}
                className={`lq-pressable min-h-[36px] min-w-[44px] rounded-sm px-sm text-label-md transition-colors ${
                  currentLang === 'pt-BR'
                    ? 'bg-surface-raised text-text'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                PT
              </button>
            </div>
          </div>
        </div>
      </header>

      {!storageAvailable && (
        <div
          role="status"
          className="border-b border-border bg-surface px-md py-sm text-label-md text-danger"
        >
          <div className="mx-auto flex max-w-[var(--container-content)] items-center gap-sm">
            <AlertIcon className="h-4 w-4 shrink-0" />
            <p className="text-body-md text-text">{t('status.storageUnavailable')}</p>
          </div>
        </div>
      )}

      <main
        className={`mx-auto flex w-full max-w-[var(--container-content)] flex-1 flex-col px-md pt-md lg:px-lg lg:pt-lg ${
          hideBottomNav ? 'pb-md' : 'pb-[88px] md:pb-lg'
        }`}
      >
        {children}
      </main>

      {!hideBottomNav && (
        <nav
          aria-label="Mobile navigation"
          className="fixed right-0 bottom-0 left-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-md md:hidden"
        >
          <div className="grid grid-cols-4">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `lq-pressable relative flex min-h-[58px] flex-col items-center justify-center gap-xs px-xs py-sm text-xs font-semibold transition-colors ${
                    isActive ? 'text-primary' : 'text-text-muted hover:text-text'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      aria-hidden="true"
                      className={`absolute top-0 h-0.5 w-7 rounded-full transition-opacity duration-150 ${
                        isActive ? 'bg-primary opacity-100' : 'opacity-0'
                      }`}
                    />
                    <item.icon className="h-5 w-5 shrink-0" />
                    <span className="max-w-full truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
