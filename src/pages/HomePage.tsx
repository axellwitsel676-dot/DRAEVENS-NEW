import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, DoorOpen, Layers, Map, Megaphone, Pin, Sparkles, Users, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Layout } from '../components/Layout';
import { DimensionalImage } from '../components/DimensionalImage';
import { AtmosphereLayer } from '../components/AtmosphereLayer';
import { ResolvedMediaImage } from '../components/ResolvedMediaImage';
import {
  DRAEVEN_LOGO_URL,
  FEATURED_DISCOVERIES,
  HERO_GATE_IMAGE,
  type DiscoveryItem,
} from '../data/draevenData';
import { draevenConfig } from '../data/draevenConfig';
import { usePageMeta } from '../hooks/usePageMeta';
import { useSound } from '../audio/SoundContext';
import { useFirebaseSession } from '../firebase/FirebaseContext';
import {
  fetchPublicAnnouncements,
  fetchPublicSiteConfig,
  type AnnouncementRecord,
  type PublicSiteConfigRecord,
} from '../firebase/chronicleService';

export function HomePage() {
  usePageMeta(
    "DRAEVEN'S ENTERTAINMENT — THE WORLD BENEATH",
    'Beyond Reality, Beneath Existence. Portal resmi agensi fan-made K-pop RVN DRAEVEN’S ENTERTAINMENT.'
  );

  const [selectedDiscovery, setSelectedDiscovery] = useState<DiscoveryItem | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(true);
  const [publicConfig, setPublicConfig] = useState<PublicSiteConfigRecord | null>(null);
  const { playClick, playNav } = useSound();
  const { isAdmin } = useFirebaseSession();

  useEffect(() => {
    void fetchPublicAnnouncements(3)
      .then(setAnnouncements)
      .catch(() => setAnnouncements([]))
      .finally(() => setLoadingAnnouncements(false));

    void fetchPublicSiteConfig()
      .then(setPublicConfig)
      .catch(() => setPublicConfig(null));
  }, []);

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-9 space-y-7">
        {/* APP HERO PORTAL */}
        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#141C19] p-6 sm:p-10 lg:p-12">
          <div className="absolute inset-0">
            <DimensionalImage
              src={HERO_GATE_IMAGE}
              alt="Gerbang dimensi DRAEVEN"
              title="THE WORLD BENEATH"
              className="h-full w-full opacity-50"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0C1110]/95 via-[#0C1110]/85 to-[#0C1110]/65" />
          </div>

          <AtmosphereLayer subtle />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium">
                {publicConfig && !publicConfig.isRegistrationOpen ? (
                  <span className="rounded-lg bg-rose-950/60 border border-rose-400/35 px-2.5 py-1 text-rose-200">
                    Audisi Ditutup
                  </span>
                ) : publicConfig ? (
                  <span className="rounded-lg bg-[#1D6B48]/30 border border-[#5CD69C]/35 px-2.5 py-1 text-[#5CD69C]">
                    {publicConfig.isTraineeOpen &&
                    publicConfig.isStaffOpen &&
                    publicConfig.isEditorOpen
                      ? 'Pendaftaran Dibuka'
                      : `Dibuka: ${[
                          publicConfig.isTraineeOpen ? 'Trainee' : null,
                          publicConfig.isStaffOpen ? 'Staff' : null,
                          publicConfig.isEditorOpen ? 'Editor' : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}`}
                  </span>
                ) : (
                  <span className="rounded-lg bg-[#1D6B48]/30 border border-[#5CD69C]/35 px-2.5 py-1 text-[#5CD69C]">
                    Status: {draevenConfig.recruitment.status}
                  </span>
                )}
                <span className="text-[#8A9991]">·</span>
                <span className="text-[#C0CCC6] tracking-wide">The World Beneath</span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium tracking-wide text-[#F1F5F3]">
                DRAEVEN’S ENTERTAINMENT
              </h1>

              <p className="font-serif italic text-xl sm:text-2xl text-[#C0CCC6]">
                Beyond Reality, Beneath Existence.
              </p>

              <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-[#C0CCC6]">
                Di balik dunia yang kita kenal, terdapat sebuah dimensi dengan lima wilayah,
                rahasia yang belum terpecahkan, dan kekuatan suara bernama{' '}
                <strong className="font-semibold text-[#F1F5F3]">Resonance</strong>. Agensi
                fan-made K-pop cover berbasis RVN (Real Voice Note).
              </p>

              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to="/pendaftaran"
                  onClick={() => playNav()}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#1D6B48] px-6 py-3 text-xs font-semibold tracking-wide text-white transition-colors hover:bg-[#248057] whitespace-nowrap"
                >
                  <DoorOpen className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {publicConfig && !publicConfig.isRegistrationOpen
                      ? 'Cek Status Pendaftaran'
                      : 'Daftar Audisi Sekarang'}
                  </span>
                </Link>

                <Link
                  to="/unit"
                  onClick={() => playNav()}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/15 bg-[#0F1613]/85 px-5 py-3 text-xs font-medium text-[#F1F5F3] backdrop-blur-sm transition-colors hover:border-[#5CD69C]/45 whitespace-nowrap"
                >
                  <Users className="h-4 w-4 text-[#5CD69C]" aria-hidden="true" />
                  <span>Profil Grup &amp; Unit</span>
                </Link>

                <Link
                  to="/magical-app"
                  onClick={() => playNav()}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/15 bg-[#0F1613]/85 px-5 py-3 text-xs font-medium text-[#F1F5F3] backdrop-blur-sm transition-colors hover:border-[#5CD69C]/45 whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4 text-[#5CD69C]" aria-hidden="true" />
                  <span>Magical App</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-4 flex justify-center lg:justify-end">
              <div className="relative h-44 w-44 sm:h-52 sm:w-52 overflow-hidden rounded-full border border-white/20 bg-[#0C1110] shadow-[0_0_48px_rgba(29,107,72,0.3)]">
                <img
                  src={DRAEVEN_LOGO_URL}
                  alt="Lambang resmi DRAEVEN'S ENTERTAINMENT"
                  className="h-full w-full object-cover scale-105"
                />
                <div className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle,transparent_58%,rgba(12,17,16,0.8)_100%)]" />
              </div>
            </div>
          </div>
        </section>

        {/* APP QUICK MENU GRID */}
        <section aria-label="Menu Utama Aplikasi" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              to: '/pendaftaran',
              icon: DoorOpen,
              tag: 'Audisi & Seleksi',
              title: 'Daftar Trainee & Staff',
              desc: 'Pilih jalur Trainee, Staff (Divisi 01–06), atau Editor langsung di aplikasi.',
              accent: true,
            },
            {
              to: '/magical-app',
              icon: Sparkles,
              tag: 'Game & Identitas',
              title: 'Magical App',
              desc: 'Pelihara naga, kuis identitas 1-of-1, roh mitologi, peta, dan kartu anggota.',
              accent: false,
            },
            {
              to: '/editing-app',
              icon: Layers,
              tag: 'Studio Member',
              title: 'Editing App',
              desc: 'Buat cover RVN, TikTok short cover, Color Coded Lyrics 1–24 member, dan MVL.',
              accent: false,
            },
            {
              to: '/lore',
              icon: BookOpen,
              tag: 'Arsip Dimensi',
              title: 'Lore & 5 Wilayah',
              desc: 'Pelajari kisah retaknya dimensi, lima wilayah DRAEVEN, dan daftar istilah.',
              accent: false,
            },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.to}
                to={tile.to}
                onClick={() => playNav()}
                className={`group flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
                  tile.accent
                    ? 'border-[#5CD69C]/35 bg-[#13221C] hover:border-[#5CD69C]/65'
                    : 'border-white/10 bg-[#141C19] hover:border-white/25'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        tile.accent ? 'bg-[#1D6B48] text-white' : 'bg-[#0F1613] text-[#5CD69C]'
                      }`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-medium text-[#8A9991]">{tile.tag}</span>
                  </div>
                  <h2 className="font-serif text-2xl font-medium text-[#F1F5F3]">
                    {tile.title}
                  </h2>
                  <p className="text-xs sm:text-sm leading-relaxed text-[#C0CCC6]">
                    {tile.desc}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-white/8 flex items-center justify-between text-xs font-semibold text-[#5CD69C] group-hover:text-white">
                  <span>Buka Menu</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </div>
              </Link>
            );
          })}
        </section>

        {/* PAPAN PENGUMUMAN */}
        <section
          aria-label="Papan Pengumuman Resmi"
          className="rounded-2xl border border-white/10 bg-[#141C19] p-6 sm:p-7 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/8 pb-4">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#5CD69C]">
                <Megaphone className="h-4 w-4" aria-hidden="true" />
                <span>Papan Pengumuman Resmi</span>
              </p>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-[#F1F5F3]">
                Informasi &amp; Pengumuman Terbaru
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {isAdmin && (
                <Link
                  to="/pengumuman"
                  onClick={() => playNav()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#1D6B48] px-4 py-2 text-xs font-semibold text-white hover:bg-[#248057] whitespace-nowrap"
                >
                  <span>+ Kelola Pengumuman</span>
                </Link>
              )}
              <Link
                to="/pengumuman"
                onClick={() => playNav()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5CD69C] hover:text-white whitespace-nowrap"
              >
                <span>Lihat Semua</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {loadingAnnouncements ? (
            <p className="text-xs text-[#8A9991] py-2">Memuat pengumuman terbaru...</p>
          ) : announcements.length === 0 ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-white/8 bg-[#0F1613] p-5">
              <p className="text-sm text-[#C0CCC6]">
                Belum ada pengumuman terbaru yang diterbitkan. Informasi seleksi audisi dan jadwal
                unit DRAEVEN’S akan tampil di sini.
              </p>
              {isAdmin && (
                <Link
                  to="/pengumuman"
                  onClick={() => playNav()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D6B48] px-4 py-2 text-xs font-semibold text-white hover:bg-[#248057] whitespace-nowrap shrink-0"
                >
                  <span>Buat Pengumuman</span>
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {announcements.slice(0, 3).map((item) => (
                <article
                  key={item.id}
                  className={`flex flex-col justify-between rounded-xl border bg-[#0F1613] p-5 space-y-3 ${
                    item.isPinned ? 'border-[#5CD69C]/40' : 'border-white/8'
                  }`}
                >
                  <div className="space-y-2.5">
                    {item.imageUrl && (
                      <div className="aspect-[16/9] w-full overflow-hidden rounded-lg border border-white/10 bg-[#0C1110]">
                        <ResolvedMediaImage
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
                      <span className="text-[#5CD69C]">
                        {item.category === 'urgent'
                          ? 'Penting'
                          : item.category === 'schedule'
                          ? 'Jadwal & Debut'
                          : item.category === 'lore'
                          ? 'Lore & Sistem'
                          : 'Audisi'}
                        {item.isPinned ? ' · Disematkan' : ''}
                      </span>
                      {item.isPinned && (
                        <Pin className="h-3.5 w-3.5 text-[#5CD69C] shrink-0" aria-hidden="true" />
                      )}
                    </div>

                    <h3 className="font-serif text-xl font-medium text-[#F1F5F3] line-clamp-2">
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#C0CCC6] line-clamp-3">
                      {item.body}
                    </p>
                  </div>

                  <div className="border-t border-white/8 pt-3 flex items-center justify-between text-xs">
                    <span className="text-[#8A9991] tabular-nums">
                      {new Intl.DateTimeFormat('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      }).format(new Date(item.updatedAtMs))}
                    </span>
                    <Link
                      to="/pengumuman"
                      onClick={() => playNav()}
                      className="font-semibold text-[#5CD69C] hover:text-white"
                    >
                      Baca Detail →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* FEATURED DISCOVERIES */}
        <section className="rounded-2xl border border-white/10 bg-[#141C19] p-6 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/8">
            <div>
              <p className="text-xs font-semibold text-[#5CD69C]">Sorotan Dimensi</p>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-[#F1F5F3]">
                Featured Discoveries
              </h2>
            </div>
            <Link
              to="/lore?tab=dominions"
              className="inline-flex items-center gap-2 text-xs font-medium text-[#C0CCC6] hover:text-white whitespace-nowrap"
            >
              <Map className="h-3.5 w-3.5 text-[#5CD69C]" aria-hidden="true" />
              <span>Lihat 5 Wilayah DRAEVEN</span>
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {FEATURED_DISCOVERIES.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-white/8 bg-[#0F1613] p-5 transition-colors hover:border-white/20"
              >
                <div>
                  <p className="text-xs font-medium text-[#5CD69C]">
                    {item.romanIndex} · Arsip Inti
                  </p>
                  <h3 className="mt-1.5 font-serif text-2xl font-medium text-[#F1F5F3]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#8A9991]">{item.subtitle}</p>
                  <p className="mt-3 text-sm leading-relaxed text-[#C0CCC6]">{item.summary}</p>
                </div>

                <div className="mt-5 pt-3 border-t border-white/8 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setSelectedDiscovery(item);
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#F1F5F3] hover:text-[#5CD69C]"
                  >
                    <span>Baca Detail</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <Link
                    to={item.loreAnchor}
                    onClick={() => playNav()}
                    className="text-xs text-[#8A9991] hover:text-white"
                  >
                    Buka Bab
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* Discovery Detail Modal */}
      <AnimatePresence>
        {selectedDiscovery && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 sm:p-6 backdrop-blur-md"
            onClick={() => setSelectedDiscovery(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="discovery-modal-title"
              className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#141C19] p-6 sm:p-8"
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs font-semibold text-[#5CD69C]">
                    Arsip · {selectedDiscovery.romanIndex}
                  </p>
                  <h3
                    id="discovery-modal-title"
                    className="mt-1 font-serif text-3xl font-medium text-[#F1F5F3]"
                  >
                    {selectedDiscovery.title}
                  </h3>
                  <p className="mt-1 text-sm text-[#8A9991]">{selectedDiscovery.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDiscovery(null)}
                  aria-label="Tutup detail"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#0F1613] text-[#C0CCC6] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-3.5 text-sm sm:text-base leading-relaxed text-[#C0CCC6]">
                {selectedDiscovery.detailParagraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
                <Link
                  to={selectedDiscovery.loreAnchor}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1D6B48] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#248057] whitespace-nowrap"
                >
                  <span>Buka Catatan di Lore</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => setSelectedDiscovery(null)}
                  className="min-h-[42px] px-4 py-2 text-xs font-medium text-[#C0CCC6] hover:text-white"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
