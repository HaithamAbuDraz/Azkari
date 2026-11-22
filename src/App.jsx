import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { getAzkarByCategory } from './utils/azkar';
import { warmSavedAdhanAudio } from './utils/sound';
import {
  Header,
  MobileNav,
  Hero,
  Footer,
  AmbientBackground,
} from './components/layout';
import { Toast, ScrollTop } from './components/common';
import { AzkarPanel } from './features/azkar';
import { HomePage } from './features/home';

// Lazy-loaded secondary & heavy feature bundles for optimal Core Web Vitals (FCP / LCP)
const TasbihPanel = React.lazy(() =>
  import('./features/tasbih').then((m) => ({ default: m.TasbihPanel }))
);
const PrayerTimesPanel = React.lazy(() =>
  import('./features/prayers').then((m) => ({ default: m.PrayerTimesPanel }))
);
const NotFoundPage = React.lazy(() =>
  import('./components/common').then((m) => ({ default: m.NotFoundPage }))
);

function RouteLoadingFallback() {
  return (
    <div
      role='status'
      aria-live='polite'
      className='w-full min-h-[45vh] flex flex-col items-center justify-center p-8'>
      <div className='w-12 h-12 rounded-2xl bg-gold/15 border border-gold/30 flex items-center justify-center text-gold text-xl animate-pulse shadow-md mb-3'>
        <i className='fas fa-mosque'></i>
      </div>
      <p className='text-xs font-tajawal text-text-muted'>
        جاري تحميل المحتوى المبارك...
      </p>
    </div>
  );
}
import {
  useTheme,
  useToast,
  useFavorites,
  useTasbihFavorites,
  useRouter,
  useAzkarCounters,
  usePageSEO,
} from './hooks';
import { PANELS, TAB_TITLES, TAB_DESCRIPTIONS } from './constants/tabs';
import { MUEZZINS } from './constants/prayers';
import { PAGE_TRANSITION_VARIANTS } from './constants/motion';

import { PrayerProvider, usePrayerContext } from './context/PrayerContext';
import AdhanPermissionBanner from './components/common/AdhanPermissionBanner';
import LocationOnboardingWelcome from './components/common/LocationOnboardingWelcome';
import AdhanBanner from './features/prayers/components/AdhanBanner';
import AdhanDebugTester from './components/common/AdhanDebugTester';

function GlobalAdhanBanner({ onSelectTab }) {
  const {
    isAdhanPlaying,
    activeAdhanPrayer,
    autoplayBlocked,
    startAdhan,
    stopAdhan,
    currentMuezzin,
    alertType,
  } = usePrayerContext();

  return (
    <AdhanBanner
      isAdhanPlaying={isAdhanPlaying}
      activePrayer={activeAdhanPrayer}
      autoplayBlocked={autoplayBlocked}
      onStartAdhan={startAdhan}
      onStopAdhan={stopAdhan}
      currentMuezzin={currentMuezzin}
      onSelectTab={onSelectTab}
      alertType={alertType}
    />
  );
}

export default function App() {
  const { currentRoute: activeTab, navigate: switchTab } = useRouter();

  // Dynamic Route-level SEO updates (document.title, description, canonical, OG, Twitter)
  usePageSEO({
    title: TAB_TITLES[activeTab] || 'أذكاري',
    description: TAB_DESCRIPTIONS[activeTab],
    path: activeTab === 'home' ? '/' : `/${activeTab}`,
  });
  const { theme, toggleTheme } = useTheme();
  const { toast, showToast, closeToast } = useToast();
  const { toggleFavorite, isFavorite, favoritesCount } =
    useFavorites(showToast);
  const { favoritesCount: tasbihFavoritesCount } = useTasbihFavorites();
  const { counters, decrementCounter, resetCardCounter, resetPanel } =
    useAzkarCounters(showToast);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  // Pre-warm active muezzin Adhan audio during browser idle for instant playback
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let idleId = null;
    const warm = () => warmSavedAdhanAudio(MUEZZINS);

    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(warm, { timeout: 2500 });
      return () => window.cancelIdleCallback(idleId);
    }

    idleId = setTimeout(warm, 1200);
    return () => clearTimeout(idleId);
  }, []);

  const renderActivePage = () => {
    return (
      <React.Suspense fallback={<RouteLoadingFallback />}>
        {(() => {
          if (activeTab === 'home') {
            return (
              <HomePage
                counters={counters}
                favoritesCount={favoritesCount}
                tasbihFavoritesCount={tasbihFavoritesCount}
                onSelectTab={switchTab}
                onShowToast={showToast}
              />
            );
          }

          if (activeTab === 'tasbih') {
            return (
              <TasbihPanel
                isActive={true}
                showToast={showToast}
              />
            );
          }

          if (activeTab === 'prayers') {
            return (
              <PrayerTimesPanel
                showToast={showToast}
                onSelectTab={switchTab}
              />
            );
          }

          const meta = PANELS[activeTab];
          if (meta) {
            return (
              <AzkarPanel
                tabKey={activeTab}
                title={meta.title}
                icon={meta.icon}
                items={getAzkarByCategory(activeTab)}
                counters={counters}
                onDecrement={decrementCounter}
                onResetCard={resetCardCounter}
                onResetPanel={resetPanel}
                isFavorite={isFavorite}
                onToggleFavorite={toggleFavorite}
                onShowToast={showToast}
              />
            );
          }

          return <NotFoundPage onSelectTab={switchTab} />;
        })()}
      </React.Suspense>
    );
  };

  // Azkar category pages lead directly with their category banner, keeping Hero only on Tasbih & Prayers
  const showSharedHero = activeTab === 'tasbih' || activeTab === 'prayers';

  return (
    <PrayerProvider showToast={showToast}>
      <MotionConfig reducedMotion='user'>
        <div className='relative min-h-screen w-full min-w-full flex flex-col font-tajawal text-text-main selection:bg-gold/25 selection:text-text-arabic'>
          <AmbientBackground />
          <LocationOnboardingWelcome />
          <Toast
            toast={toast}
            onClose={closeToast}
          />
          <MobileNav
            isOpen={isMobileNavOpen}
            onClose={() => setIsMobileNavOpen(false)}
            activeTab={activeTab}
            onSelectTab={switchTab}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
          <Header
            activeTab={activeTab}
            onSelectTab={switchTab}
            theme={theme}
            onToggleTheme={toggleTheme}
            onOpenMobileNav={() => setIsMobileNavOpen(true)}
            favoritesCount={favoritesCount}
          />
          <AdhanPermissionBanner />
          <AdhanDebugTester />
          <div className='relative flex-1 w-full flex flex-col'>
            <AnimatePresence initial={false}>
              {showSharedHero && (
                <motion.div
                  key='shared-hero-banner'
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                  className='w-full'>
                  <Hero activeTab={activeTab} />
                </motion.div>
              )}
            </AnimatePresence>

            <main
              id='main-content'
              className='flex-1 w-full py-2 sm:py-4'>
              <AnimatePresence
                mode='wait'
                initial={false}>
                <motion.div
                  key={activeTab}
                  variants={PAGE_TRANSITION_VARIANTS}
                  initial='initial'
                  animate='animate'
                  exit='exit'
                  className='w-full'>
                  {renderActivePage()}
                </motion.div>
              </AnimatePresence>
            </main>

            <ScrollTop />

            <Footer
              onShowToast={showToast}
              onSelectTab={switchTab}
            />
          </div>
          <GlobalAdhanBanner onSelectTab={switchTab} />
        </div>
      </MotionConfig>
    </PrayerProvider>
  );
}
