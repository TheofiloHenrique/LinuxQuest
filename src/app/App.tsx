import { lazy, Suspense, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { ProgressProvider, useProgress } from '@/features/progress/ProgressContext';

const LearningMapPage = lazy(() => import('@/features/learn/LearningMapPage'));
const MissionPage = lazy(() => import('@/features/missions/MissionPage'));
const SandboxPage = lazy(() => import('@/features/sandbox/SandboxPage'));
const ProgressPage = lazy(() => import('@/features/progress/ProgressPage'));

function RouteLoadingFallback() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background text-body-md text-text-muted">
      {t('status.loading')}
    </div>
  );
}

function AppRoutes() {
  const { i18n } = useTranslation();
  const { progress } = useProgress();

  useEffect(() => {
    if (i18n.language !== progress.settings.locale) {
      void i18n.changeLanguage(progress.settings.locale);
    }
    document.documentElement.lang = progress.settings.locale;
  }, [i18n, progress.settings.locale]);

  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        <Route path="/" element={<Navigate to="/learn" replace />} />
        <Route path="/learn" element={<LearningMapPage />} />
        <Route path="/learn/:trailId/:missionId" element={<MissionPage />} />
        <Route path="/sandbox" element={<SandboxPage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/settings" element={<Navigate to="/progress" replace />} />
        <Route path="*" element={<Navigate to="/learn" replace />} />
      </Routes>
    </Suspense>
  );
}

export function App() {
  return (
    <ProgressProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ProgressProvider>
  );
}
