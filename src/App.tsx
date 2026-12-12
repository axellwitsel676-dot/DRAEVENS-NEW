import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { HomePage } from './pages/HomePage';
import { LorePage } from './pages/LorePage';
import { DominionDetailPage } from './pages/DominionDetailPage';
import { GatePage } from './pages/GatePage';
import { MagicalAppPage } from './pages/MagicalAppPage';
import { EditingAppPage } from './pages/EditingAppPage';
import { AccountPage } from './pages/AccountPage';
import { AnnouncementsPage } from './pages/AnnouncementsPage';
import { UnitProfilesPage } from './pages/UnitProfilesPage';
import { Layout } from './components/Layout';
import { GateRitualOverlay } from './components/GateRitualOverlay';
import { SoundProvider } from './audio/SoundContext';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { FirebaseProvider } from './firebase/FirebaseContext';

function NotFoundPage() {
  return (
    <Layout>
      <section className="py-28 px-6 text-center">
        <p className="text-xs font-mono tracking-[0.22em] text-[#8A9991]">404 · UNCHARTED PATH</p>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl text-[#F1F5F3]">
          JALUR TIDAK DITEMUKAN
        </h1>
        <p className="mt-4 max-w-md mx-auto text-sm leading-relaxed text-[#C0CCC6]">
          Gerbang yang Anda tuju tidak tercatat dalam peta dimensi DRAEVEN. Kembali ke halaman utama
          untuk melanjutkan penjelajahan.
        </p>
        <div className="mt-8">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-[#248057] bg-[#1D6B48] px-6 py-2.5 text-xs font-medium tracking-[0.16em] text-[#F1F5F3] hover:bg-[#248057]"
          >
            KEMBALI KE HOME
          </Link>
        </div>
      </section>
    </Layout>
  );
}

const GATE_UNLOCKED_KEY = 'draeven_gate_unlocked_v1';

export default function App() {
  const [showRitual, setShowRitual] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(GATE_UNLOCKED_KEY) !== '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const handleReplay = () => {
      window.scrollTo({ top: 0, behavior: 'auto' });
      setShowRitual(true);
    };
    window.addEventListener('draeven:replay-ritual', handleReplay);
    return () => window.removeEventListener('draeven:replay-ritual', handleReplay);
  }, []);

  const handleRitualComplete = () => {
    try {
      window.sessionStorage.setItem(GATE_UNLOCKED_KEY, '1');
    } catch {
      // Ignore storage error
    }
    setShowRitual(false);
  };

  return (
    <AppErrorBoundary>
      <FirebaseProvider>
        <MotionConfig reducedMotion="user">
          <SoundProvider>
            <GateRitualOverlay isOpen={showRitual} onComplete={handleRitualComplete} />
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/lore" element={<LorePage />} />
                <Route path="/magical-app" element={<MagicalAppPage />} />
                <Route path="/editing-app" element={<EditingAppPage />} />
                <Route path="/editing-cover" element={<EditingAppPage defaultTab="cover" />} />
                <Route path="/tiktok-cover" element={<EditingAppPage defaultTab="short-cover" />} />
                <Route path="/edit-ccl" element={<EditingAppPage defaultTab="ccl" />} />
                <Route path="/pendaftaran" element={<GatePage />} />
                <Route path="/gate" element={<GatePage />} />
                <Route path="/judges" element={<Navigate to="/pendaftaran?tab=judges" replace />} />
                <Route path="/juri" element={<Navigate to="/pendaftaran?tab=judges" replace />} />
                <Route path="/sample" element={<Navigate to="/pendaftaran" replace />} />
                <Route path="/samples" element={<Navigate to="/pendaftaran" replace />} />
                <Route path="/pengumuman" element={<AnnouncementsPage />} />
                <Route path="/unit" element={<UnitProfilesPage />} />
                <Route path="/grup" element={<Navigate to="/unit" replace />} />
                <Route path="/units" element={<Navigate to="/unit" replace />} />
                <Route path="/unit-profiles" element={<Navigate to="/unit" replace />} />
                <Route path="/akun" element={<AccountPage />} />
                <Route path="/dominions" element={<Navigate to="/lore?tab=dominions" replace />} />
                <Route path="/dominions/:slug" element={<DominionDetailPage />} />
                <Route path="/system" element={<Navigate to="/lore?tab=terms" replace />} />
                <Route path="/archive" element={<Navigate to="/lore?tab=archive" replace />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </BrowserRouter>
          </SoundProvider>
        </MotionConfig>
      </FirebaseProvider>
    </AppErrorBoundary>
  );
}
