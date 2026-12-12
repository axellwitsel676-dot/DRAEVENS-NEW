import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BookOpen,
  Compass,
  DoorOpen,
  Film,
  Home,
  LogIn,
  Megaphone,
  Menu,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { KeepersSection } from './KeepersSection';
import { DRAEVEN_LOGO_URL } from '../data/draevenData';
import { draevenConfig } from '../data/draevenConfig';
import { useSound } from '../audio/SoundContext';
import { useFirebaseSession } from '../firebase/FirebaseContext';

const NAV_ITEMS = [
  { to: '/', label: 'Beranda', icon: Compass },
  { to: '/lore', label: 'Lore', icon: BookOpen },
  { to: '/unit', label: 'Grup & Unit', icon: Users },
  { to: '/magical-app', label: 'Magical App', icon: Sparkles },
  { to: '/editing-app', label: 'Editing App', icon: Film },
  { to: '/pendaftaran', label: 'Pendaftaran', icon: DoorOpen },
];

const MOBILE_APP_TABS = [
  { to: '/', label: 'Beranda', icon: Home },
  { to: '/unit', label: 'Unit', icon: Users },
  { to: '/magical-app', label: 'Magical', icon: Sparkles },
  { to: '/editing-app', label: 'Editing', icon: Film },
  { to: '/pendaftaran', label: 'Daftar', icon: DoorOpen },
];

export function Layout({
  children,
  hideFooterKeepers = false,
}: {
  children: ReactNode;
  hideFooterKeepers?: boolean;
}) {
  const location = useLocation();
  const shouldReduceMotion = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { soundEnabled, toggleSound, playNav, playClick } = useSound();
  const { user, isAdmin, identity } = useFirebaseSession();

  const accountShortLabel = user
    ? isAdmin
      ? 'Admin'
      : (identity?.givenName || user.displayName?.split(' ')[0] || 'Akun').slice(0, 12)
    : 'Masuk';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else {
      const targetId = location.hash.replace('#', '');
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location.pathname, location.hash, location.search]);

  const isNavActive = (path: string, isActive: boolean) => {
    if (path === '/lore') {
      return (
        isActive ||
        location.pathname.startsWith('/dominions') ||
        location.pathname === '/system' ||
        location.pathname === '/archive'
      );
    }
    if (path === '/editing-app') {
      return (
        isActive ||
        location.pathname === '/editing-cover' ||
        location.pathname === '/tiktok-cover' ||
        location.pathname === '/edit-ccl'
      );
    }
    if (path === '/unit') {
      return (
        isActive ||
        location.pathname === '/grup' ||
        location.pathname === '/units' ||
        location.pathname === '/unit-profiles'
      );
    }
    if (path === '/pendaftaran') {
      return isActive || location.pathname === '/gate';
    }
    return isActive;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0C1110] text-[#F1F5F3]">
      {/* Top App Bar */}
      <header
        className={`sticky top-0 z-40 h-14 lg:h-16 border-b transition-colors duration-200 backdrop-blur-md ${
          scrolled
            ? 'border-white/12 bg-[#0C1110]/95'
            : 'border-white/8 bg-[#0C1110]/88'
        }`}
      >
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Brand + Mobile Drawer Trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playClick();
                setDrawerOpen(true);
              }}
              aria-label="Buka menu navigasi"
              aria-expanded={drawerOpen}
              className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#141C19] text-[#F1F5F3] hover:border-[#5CD69C]/45"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <Link
              to="/"
              onClick={() => playNav()}
              className="inline-flex items-center gap-2.5 font-serif text-base sm:text-lg font-semibold tracking-[0.14em] text-[#F1F5F3] whitespace-nowrap shrink-0"
            >
              <span className="relative h-8 w-8 overflow-hidden rounded-full border border-white/20 bg-[#141C19] shrink-0">
                <img
                  src={DRAEVEN_LOGO_URL}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover scale-110"
                />
              </span>
              <span>DRAEVEN’S</span>
            </Link>
          </div>

          {/* Desktop App Tab Switcher */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden lg:flex items-center gap-1 rounded-xl border border-white/8 bg-[#141C19] p-1"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => playNav()}
                  className={({ isActive }) => {
                    const active = isNavActive(item.to, isActive);
                    return `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#1D6B48] text-white shadow-sm'
                        : 'text-[#C0CCC6] hover:bg-white/5 hover:text-white'
                    }`;
                  }}
                >
                  <Icon className="h-3.5 w-3.5 opacity-85" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Compact Utility & Account */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Nonaktifkan Sound FX' : 'Aktifkan Sound FX'}
              title={
                soundEnabled ? 'Suara Efek Aktif' : 'Suara Efek Mati'
              }
              className="inline-flex h-9 w-9 sm:w-auto sm:px-3 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#141C19] text-xs font-medium text-[#C0CCC6] transition-colors hover:border-[#5CD69C]/40 hover:text-white whitespace-nowrap shrink-0"
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-[#5CD69C]" aria-hidden="true" />
                  <span className="hidden sm:inline">SFX</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5 text-[#8A9991]" aria-hidden="true" />
                  <span className="hidden sm:inline">Mute</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playClick();
                window.dispatchEvent(new Event('draeven:replay-ritual'));
              }}
              className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-[#141C19] px-3 text-xs font-medium text-[#C0CCC6] transition-colors hover:border-[#5CD69C]/40 hover:text-white whitespace-nowrap shrink-0"
              title="Putar ulang animasi pembukaan gerbang"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#5CD69C]" aria-hidden="true" />
              <span>Ritual</span>
            </button>

            <NavLink
              to="/akun"
              onClick={() => playNav()}
              aria-label={user ? 'Buka Akun DRAEVEN' : 'Masuk ke Akun DRAEVEN'}
              className={({ isActive }) =>
                `inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-[#5CD69C] bg-[#1D6B48] text-white'
                    : user
                    ? 'border-white/12 bg-[#141C19] text-[#F1F5F3] hover:border-[#5CD69C]/50'
                    : 'border-[#5CD69C]/40 bg-[#1D6B48] text-white hover:bg-[#248057]'
                }`
              }
            >
              {user ? (
                isAdmin ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-[#5CD69C] shrink-0" aria-hidden="true" />
                ) : user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    aria-hidden="true"
                    className="h-4 w-4 rounded-full object-cover border border-[#5CD69C]/60 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <UserCheck className="h-3.5 w-3.5 text-[#5CD69C] shrink-0" aria-hidden="true" />
                )
              ) : (
                <LogIn className="h-3.5 w-3.5 text-white shrink-0" aria-hidden="true" />
              )}
              <span>{accountShortLabel}</span>
            </NavLink>
          </div>
        </div>
      </header>

      {/* Left Side Drawer Menu (Mobile & Tablet) */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0.1 : 0.2 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm lg:hidden"
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: shouldReduceMotion ? 0.12 : 0.26, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              aria-label="Menu Samping DRAEVEN'S"
              className="flex h-full w-72 max-w-[82vw] flex-col justify-between border-r border-white/10 bg-[#0F1613] p-5"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="h-8 w-8 overflow-hidden rounded-full border border-white/20 bg-[#141C19]">
                      <img
                        src={DRAEVEN_LOGO_URL}
                        alt=""
                        aria-hidden="true"
                        className="h-full w-full object-cover scale-110"
                      />
                    </span>
                    <span className="font-serif text-base font-semibold tracking-[0.14em] text-[#F1F5F3]">
                      DRAEVEN’S
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Tutup menu"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#141C19] text-[#C0CCC6] hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <nav aria-label="Menu Utama" className="space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to === '/'}
                        onClick={() => {
                          playNav();
                          setDrawerOpen(false);
                        }}
                        className={({ isActive }) => {
                          const active = isNavActive(item.to, isActive);
                          return `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-colors ${
                            active
                              ? 'bg-[#1D6B48] text-white'
                              : 'text-[#C0CCC6] hover:bg-white/5 hover:text-white'
                          }`;
                        }}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                  <NavLink
                    to="/pengumuman"
                    onClick={() => {
                      playNav();
                      setDrawerOpen(false);
                    }}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[#1D6B48] text-white'
                          : 'text-[#C0CCC6] hover:bg-white/5 hover:text-white'
                      }`
                    }
                  >
                    <Megaphone className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Pengumuman</span>
                  </NavLink>
                </nav>
              </div>

              <div className="border-t border-white/10 pt-4 space-y-2">
                {isAdmin && (
                  <Link
                    to="/pendaftaran?tab=admin"
                    onClick={() => {
                      playNav();
                      setDrawerOpen(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl bg-[#1D6B48] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#248057]"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#5CD69C]" aria-hidden="true" />
                    <span>Konsol Admin</span>
                  </Link>
                )}
                <Link
                  to="/akun"
                  onClick={() => {
                    playNav();
                    setDrawerOpen(false);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#141C19] px-4 py-2.5 text-xs font-medium text-[#F1F5F3] hover:border-[#5CD69C]/45"
                >
                  {user ? (
                    <UserCheck className="h-4 w-4 text-[#5CD69C]" aria-hidden="true" />
                  ) : (
                    <LogIn className="h-4 w-4 text-[#5CD69C]" aria-hidden="true" />
                  )}
                  <span>{user ? `Paspor · ${accountShortLabel}` : 'Masuk dengan Google'}</span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setDrawerOpen(false);
                    window.dispatchEvent(new Event('draeven:replay-ritual'));
                  }}
                  className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#141C19] px-4 py-2.5 text-xs font-medium text-[#C0CCC6] hover:text-white"
                >
                  <RotateCcw className="h-4 w-4 text-[#5CD69C]" aria-hidden="true" />
                  <span>Ulangi Animasi Gerbang</span>
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1 pb-20 lg:pb-0">{children}</main>

      {!hideFooterKeepers && <KeepersSection id="contact" />}

      {/* Clean Footer */}
      <footer className="border-t border-white/8 bg-[#090D0C] pt-10 pb-24 lg:pb-10 px-5 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-white/8">
            <div className="flex items-center gap-3.5">
              <div className="h-10 w-10 overflow-hidden rounded-full border border-white/15 bg-[#141C19] shrink-0">
                <img
                  src={DRAEVEN_LOGO_URL}
                  alt="Logo DRAEVEN'S ENTERTAINMENT"
                  className="h-full w-full object-cover scale-110"
                />
              </div>
              <div>
                <p className="font-serif text-base tracking-[0.14em] text-[#F1F5F3]">
                  DRAEVEN’S ENTERTAINMENT
                </p>
                <p className="font-serif italic text-xs text-[#C0CCC6]/80">
                  Beyond Reality, Beneath Existence.
                </p>
              </div>
            </div>

            <nav aria-label="Menu Footer" className="flex flex-wrap items-center gap-x-6 gap-y-2">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="text-xs font-medium text-[#C0CCC6] hover:text-white whitespace-nowrap"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                to="/pengumuman"
                className="text-xs font-medium text-[#5CD69C] hover:text-white whitespace-nowrap"
              >
                Pengumuman
              </Link>
            </nav>
          </div>

          <div className="pt-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-[#8A9991]">
            <p className="max-w-xl leading-relaxed">
              An independent fan-made RVN entertainment project. DRAEVEN’S merupakan proyek
              komunitas kreatif dan tidak berafiliasi dengan agensi K-pop atau perusahaan hiburan
              nyata.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] shrink-0">
              <span>CP: Xevian · 0881036802811</span>
              <span aria-hidden="true">·</span>
              {draevenConfig.socials.map((soc) => (
                <a
                  key={soc.id}
                  href={soc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#C0CCC6] hover:text-[#5CD69C] transition-colors"
                >
                  {soc.platform}: {soc.id === 'whatsapp-channel' ? 'Channel WA' : soc.handle}
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom App Tab Bar */}
      <nav
        aria-label="Navigasi Cepat Aplikasi"
        className="fixed bottom-0 inset-x-0 z-40 lg:hidden border-t border-white/10 bg-[#0F1613]/95 backdrop-blur-lg"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 h-16">
          {MOBILE_APP_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.to === '/'}
                onClick={() => playNav()}
                className={({ isActive }) => {
                  const active = isNavActive(tab.to, isActive);
                  return `flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    active ? 'text-[#5CD69C]' : 'text-[#8A9991] hover:text-[#F1F5F3]'
                  }`;
                }}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{tab.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
