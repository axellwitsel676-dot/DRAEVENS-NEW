import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  BookOpen,
  Flame,
  Gamepad2,
  Heart,
  IdCard,
  Layers,
  Loader2,
  Lock,
  LogIn,
  Map,
  Shield,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { MemberAccessGate } from '../components/MemberAccessGate';
import { IdentityQuizTab } from '../components/magical/IdentityQuizTab';
import { DraevenWorldMapTab } from '../components/magical/DraevenWorldMapTab';
import { MembershipCardTab } from '../components/magical/MembershipCardTab';
import { RvnVocalStudioTab } from '../components/magical/RvnVocalStudioTab';
import { ChronicleRegistryTab } from '../components/magical/ChronicleRegistryTab';
import { DragonCareGame } from '../components/magical/games/DragonCareGame';
import { SpiritCompanionQuiz } from '../components/magical/games/SpiritCompanionQuiz';
import { SpiritInteractionGame } from '../components/magical/games/SpiritInteractionGame';
import { PowerDiscoveryGame } from '../components/magical/games/PowerDiscoveryGame';
import { RelicMemoryGame } from '../components/magical/games/RelicMemoryGame';
import { MYTH_SPIRITS } from '../data/magicalGamesData';
import { usePageMeta } from '../hooks/usePageMeta';
import { useSound } from '../audio/SoundContext';
import { useFirebaseSession } from '../firebase/FirebaseContext';

export type MagicalTab =
  | 'hub'
  | 'quiz'
  | 'map'
  | 'card'
  | 'vocal-studio'
  | 'chronicle'
  | 'dragon-care'
  | 'spirit-quiz'
  | 'spirit-bond'
  | 'power-trial'
  | 'relic-match';

interface MagicalMenuCard {
  id: Exclude<MagicalTab, 'hub'>;
  group: 'utility' | 'game';
  code: string;
  label: string;
  title: string;
  description: string;
  icon: typeof Sparkles;
}

const MAGICAL_MENUS: MagicalMenuCard[] = [
  // Group A: Utilities
  {
    id: 'quiz',
    group: 'utility',
    code: '01 · IDENTITAS',
    label: 'Temukan Identitas',
    title: 'Kuis Identitas Fantasi Unik',
    description:
      'Dapatkan nama panggilan fantasi 1-of-1 (dijamin tidak sama antar orang), makna wangsa, frekuensi Resonance, serta wilayah tinggal di DRAEVEN.',
    icon: Sparkles,
  },
  {
    id: 'map',
    group: 'utility',
    code: '02 · PETA DIMENSI',
    label: 'Peta & Koordinat',
    title: 'Peta Dunia DRAEVEN',
    description:
      'Lacak titik koordinat akurat tempat tinggalmu di peta interaktif kelima dominion beserta jarak landmark.',
    icon: Map,
  },
  {
    id: 'card',
    group: 'utility',
    code: '03 · KARTU RESMI',
    label: 'Kartu Anggota',
    title: 'Generator Kartu Anggota',
    description:
      'Cetak kartu identitas kolektor DRAEVEN dengan 4 pilihan gaya desain (Deco, VIP Pass, Editorial, Portal Ticket), kustom ukuran, warna, foto, dan barcode.',
    icon: IdCard,
  },
  {
    id: 'vocal-studio',
    group: 'utility',
    code: '04 · STUDIO VOKAL RVN',
    label: 'Uji Vokal RVN',
    title: 'Studio Resonansi Vokal RVN',
    description:
      'Rekam atau unggah klip suara RVN K-Pop, analisis pitch & stabilitas secara real-time, temukan posisi vokal/rap K-Pop idealmu, dan unduh siap audisi.',
    icon: AudioLines,
  },
  {
    id: 'chronicle',
    group: 'utility',
    code: '05 · THE CHRONICLE',
    label: 'Buku Chronicle',
    title: 'Buku Induk Nama Abadi',
    description:
      'Arsip global warga DRAEVEN yang menyegel nama fantasi unik 1-of-1, lengkap dengan pencari & pemeriksa ketersediaan nama.',
    icon: BookOpen,
  },
  // Group B: Games & Spirit Trials
  {
    id: 'dragon-care',
    group: 'game',
    code: 'GAME 01 · PENJAGA NAGA',
    label: 'Memelihara Naga',
    title: 'Rawat & Latih Naga Penjaga',
    description:
      'Beri makan kristal emerald, usap sisiknya, tidurkan di sarang, dan latih semburan api untuk menaikkan level nagamu.',
    icon: Flame,
  },
  {
    id: 'spirit-quiz',
    group: 'game',
    code: 'GAME 02 · HEWAN MITOLOGI',
    label: 'Kuis Roh Pendamping',
    title: 'Temukan Roh Mitologimu',
    description:
      'Jawab 6 pertanyaan ritual guna mengetahui hewan mitologi pendamping jiwamu: Fenrir, Phoenix, Qilin, Kitsune, Griffin, atau Leviathan.',
    icon: Shield,
  },
  {
    id: 'spirit-bond',
    group: 'game',
    code: 'GAME 03 · IKATAN ROH',
    label: 'Interaksi Roh Pendamping',
    title: 'Ruang Interaksi Roh Mitologi',
    description:
      'Ajak bicara roh mitologimu, minta ramalan harian & tips vokal RVN, beri sesajen cahaya, dan naikkan level ikatan.',
    icon: Heart,
  },
  {
    id: 'power-trial',
    group: 'game',
    code: 'GAME 04 · ELEMEN JIWA',
    label: 'Uji Jenis Kekuatan',
    title: 'Game Uji Jenis Kekuatan',
    description:
      'Hadapi permainan 3 babak (tangkap rune elemen, presisi frekuensi, dan sumpah akhir) untuk membangkitkan tipe kekuatanmu.',
    icon: Zap,
  },
  {
    id: 'relic-match',
    group: 'game',
    code: 'GAME 05 · ARSIP RELIK',
    label: 'Game Memori Relik',
    title: 'Uji Memori Segel Relik Kuno',
    description:
      'Cocokkan 8 pasang segel relik kuno DRAEVEN dengan langkah sesedikit mungkin dan cetak rekor kombo tertinggi.',
    icon: Layers,
  },
];

const VALID_TABS = new Set<string>(MAGICAL_MENUS.map((m) => m.id));

export function MagicalAppPage() {
  usePageMeta(
    "MAGICAL APP — DRAEVEN'S ENTERTAINMENT",
    'Menu terpisah utilitas identitas, peta koordinat, kartu anggota, serta 5 permainan fantasi: pelihara naga, kuis & interaksi roh mitologi, uji kekuatan, dan memori relik.'
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const { playNav, playClick } = useSound();

  const resolveTab = (): MagicalTab => {
    const param = searchParams.get('tab');
    if (param && VALID_TABS.has(param)) return param as MagicalTab;
    return 'hub';
  };

  const [activeTab, setActiveTab] = useState<MagicalTab>(resolveTab);
  const [guestBannerDismissed, setGuestBannerDismissed] = useState(false);

  const {
    user,
    authReady,
    authBusy,
    signInWithGoogle,
    hasMemberAccess,
    identity,
    spiritBond,
    powerProfile,
    dragonState,
    vocalSummary,
    syncStatus,
    updateIdentity,
    resetLocalIdentity,
    updateSpiritBond,
  } = useFirebaseSession();

  useEffect(() => {
    const param = searchParams.get('tab');
    if (param && VALID_TABS.has(param)) {
      setActiveTab(param as MagicalTab);
    } else {
      setActiveTab('hub');
    }
  }, [searchParams]);

  const switchTab = (tab: MagicalTab) => {
    playNav();
    setActiveTab(tab);
    if (tab === 'hub') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab }, { replace: true });
    }
  };

  const utilityMenus = MAGICAL_MENUS.filter((m) => m.group === 'utility');
  const gameMenus = MAGICAL_MENUS.filter((m) => m.group === 'game');
  const activeMenu = MAGICAL_MENUS.find((m) => m.id === activeTab);

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6">
        {/* TOP HEADER */}
        <section className="rounded-2xl border border-[#C0CCC6]/18 bg-[#101714] p-6 sm:p-8 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2">
              <p className="text-xs font-mono tracking-[0.22em] text-[#248057]">
                MAGICAL APP · {activeMenu ? activeMenu.code : 'PUSAT MENU TERPISAH'}
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#F1F5F3]">
                {activeMenu ? activeMenu.title : 'MAGICAL APP & GAME FANTASI'}
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-[#C0CCC6]/85">
                {activeMenu
                  ? activeMenu.description
                  : 'Seluruh fitur dipisahkan menjadi menu Utilitas Warga (Identitas, Peta, Kartu, Vokal RVN, Chronicle) dan 5 Game Fantasi yang terhubung ke satu Paspor Akun DRAEVEN.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {user ? (
                <Link
                  to="/akun"
                  onClick={() => playClick()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#248057]/70 bg-[#14251E]/70 px-4 py-2 text-xs font-mono text-[#5CD69C] hover:border-[#5CD69C] hover:text-[#F1F5F3]"
                >
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                  <span>
                    PASPOR SAYA · {syncStatus === 'syncing' ? 'SINKRON...' : 'TERHUBUNG'}
                  </span>
                </Link>
              ) : authReady ? (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void signInWithGoogle()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#5CD69C]/65 bg-[#1D6B48] px-4 py-2 text-xs font-medium tracking-[0.12em] text-[#F1F5F3] hover:bg-[#248057] disabled:opacity-50"
                >
                  {authBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>MASUK GOOGLE</span>
                </button>
              ) : null}

              {activeTab !== 'hub' && (
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    switchTab('hub');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#C0CCC6]/30 bg-[#0F1613] px-4 py-2 text-xs font-medium tracking-[0.12em] text-[#F1F5F3] hover:border-[#248057]"
                >
                  <ArrowLeft className="h-4 w-4 text-[#248057]" aria-hidden="true" />
                  <span>SEMUA MENU</span>
                </button>
              )}
            </div>
          </div>

          {/* Unified 5-Pillar Citizen Dossier Strip */}
          {activeTab === 'hub' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 border-t border-[#C0CCC6]/12 pt-4">
              <button
                type="button"
                onClick={() => switchTab('quiz')}
                className="rounded-xl border border-[#C0CCC6]/14 bg-[#0F1613] p-3 text-left transition-colors hover:border-[#248057]"
              >
                <span className="block font-mono text-[10px] tracking-[0.14em] text-[#8A9991]">
                  01 · IDENTITAS
                </span>
                <span className="mt-1 block truncate font-serif text-base text-[#F1F5F3]">
                  {identity ? identity.callName : 'Belum diungkap'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => switchTab(spiritBond ? 'spirit-bond' : 'spirit-quiz')}
                className="rounded-xl border border-[#C0CCC6]/14 bg-[#0F1613] p-3 text-left transition-colors hover:border-[#248057]"
              >
                <span className="block font-mono text-[10px] tracking-[0.14em] text-[#8A9991]">
                  02 · ROH {spiritBond ? `LV ${spiritBond.bondLevel}` : ''}
                </span>
                <span className="mt-1 block truncate font-serif text-base text-[#F1F5F3]">
                  {spiritBond ? MYTH_SPIRITS[spiritBond.spiritId].name : 'Belum dipanggil'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => switchTab('power-trial')}
                className="rounded-xl border border-[#C0CCC6]/14 bg-[#0F1613] p-3 text-left transition-colors hover:border-[#248057]"
              >
                <span className="block font-mono text-[10px] tracking-[0.14em] text-[#8A9991]">
                  03 · KEKUATAN
                </span>
                <span className="mt-1 block truncate font-serif text-base text-[#F1F5F3]">
                  {powerProfile ? powerProfile.name : 'Belum bangkit'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => switchTab('dragon-care')}
                className="rounded-xl border border-[#C0CCC6]/14 bg-[#0F1613] p-3 text-left transition-colors hover:border-[#248057]"
              >
                <span className="block font-mono text-[10px] tracking-[0.14em] text-[#8A9991]">
                  04 · NAGA LV {dragonState.level}
                </span>
                <span className="mt-1 block truncate font-serif text-base text-[#F1F5F3]">
                  {dragonState.name}
                </span>
              </button>

              <button
                type="button"
                onClick={() => switchTab('vocal-studio')}
                className="col-span-2 sm:col-span-1 rounded-xl border border-[#C0CCC6]/14 bg-[#0F1613] p-3 text-left transition-colors hover:border-[#248057]"
              >
                <span className="block font-mono text-[10px] tracking-[0.14em] text-[#8A9991]">
                  05 · VOKAL RVN
                </span>
                <span className="mt-1 block truncate font-serif text-base text-[#5CD69C]">
                  {vocalSummary ? vocalSummary.recommendedRole : 'Belum diuji'}
                </span>
              </button>
            </div>
          )}

          {/* Optional Cloud Login Prompt Banner when browsing as Guest */}
          {activeTab === 'hub' && authReady && !user && !guestBannerDismissed && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#248057]/45 bg-[#14251E]/55 px-4 py-3 text-xs">
              <p className="text-[#F1F5F3]/90 leading-relaxed">
                <span className="font-mono text-[#5CD69C]">MODE TAMU AKTIF:</span> Masuk dengan
                Google agar nama fantasi 1-of-1, Spirit, Power, Naga, dan log vokal RVN tersimpan
                permanen di akunmu.
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void signInWithGoogle()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#5CD69C]/60 bg-[#1D6B48] px-3 py-1.5 font-mono text-[11px] text-[#F1F5F3] hover:bg-[#248057]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>MASUK SEKARANG</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGuestBannerDismissed(true)}
                  className="px-2.5 py-1.5 font-mono text-[11px] text-[#8A9991] hover:text-[#F1F5F3]"
                >
                  Nanti
                </button>
              </div>
            </div>
          )}

          {/* Quick Sub-Menu Switcher When Inside Any Feature */}
          {activeTab !== 'hub' && (
            <div className="space-y-2 border-t border-[#C0CCC6]/12 pt-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-2 text-[10px] font-mono tracking-[0.16em] text-[#8A9991]">
                  UTILITAS:
                </span>
                {utilityMenus.map((m) => {
                  const Icon = m.icon;
                  const active = activeTab === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => switchTab(m.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#248057] bg-[#14251E] text-[#F1F5F3]'
                          : 'border-[#C0CCC6]/15 bg-[#0F1613] text-[#C0CCC6]/80 hover:text-[#F1F5F3]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 text-[#5CD69C]" aria-hidden="true" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-2 text-[10px] font-mono tracking-[0.16em] text-[#8A9991]">
                  GAME:
                </span>
                {gameMenus.map((m) => {
                  const Icon = m.icon;
                  const active = activeTab === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => switchTab(m.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#248057] bg-[#14251E] text-[#F1F5F3]'
                          : 'border-[#C0CCC6]/15 bg-[#0F1613] text-[#C0CCC6]/80 hover:text-[#F1F5F3]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 text-[#5CD69C]" aria-hidden="true" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* HUB VIEW: CLEARLY SEPARATED UTILITIES VS GAMES */}
        {activeTab === 'hub' && (
          <div className="space-y-8">
            {/* Group 1: Magical Games */}
            <section aria-label="Menu Game & Ritual Fantasi" className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#C0CCC6]/12 pb-3">
                <div className="flex items-center gap-2.5">
                  <Gamepad2 className="h-5 w-5 text-[#5CD69C]" aria-hidden="true" />
                  <h2 className="font-serif text-2xl sm:text-3xl text-[#F1F5F3]">
                    Menu Game &amp; Roh Pendamping
                  </h2>
                </div>
                <span className="text-xs font-mono text-[#8A9991]">5 GAME INTERAKTIF</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                {gameMenus.map((item) => {
                  const Icon = item.icon;
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#248057]/40 bg-[#141C19] p-6 transition-colors hover:border-[#5CD69C]/75"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono tracking-[0.16em] text-[#5CD69C]">
                            {item.code}
                          </span>
                          <Icon className="h-5 w-5 text-[#248057]" aria-hidden="true" />
                        </div>
                        <h3 className="mt-3 font-serif text-2xl text-[#F1F5F3]">{item.label}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-[#C0CCC6]/85">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-6 pt-3 border-t border-[#C0CCC6]/10">
                        <button
                          type="button"
                          onClick={() => switchTab(item.id)}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#248057] bg-[#1D6B48] px-4 py-2.5 text-xs font-medium tracking-[0.14em] text-[#F1F5F3] hover:bg-[#248057]"
                        >
                          <span>BUKA {item.label.toUpperCase()}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Group 2: Citizen Utilities */}
            <section aria-label="Menu Utilitas Warga DRAEVEN" className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#C0CCC6]/12 pb-3">
                <div className="flex items-center gap-2.5">
                  <IdCard className="h-5 w-5 text-[#248057]" aria-hidden="true" />
                  <h2 className="font-serif text-2xl sm:text-3xl text-[#F1F5F3]">
                    Menu Utilitas Warga, Vokal RVN &amp; Chronicle
                  </h2>
                </div>
                <span className="text-xs font-mono text-[#8A9991]">
                  {utilityMenus.length} UTILITAS RESMI
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                {utilityMenus.map((item) => {
                  const Icon = item.icon;
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#C0CCC6]/18 bg-[#141C19] p-6 transition-colors hover:border-[#248057]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono tracking-[0.16em] text-[#248057]">
                            {item.code}
                            {item.id === 'card' && !hasMemberAccess ? ' · KHUSUS MEMBER' : ''}
                          </span>
                          {item.id === 'card' && !hasMemberAccess ? (
                            <Lock className="h-4 w-4 text-[#5CD69C]" aria-hidden="true" />
                          ) : (
                            <Icon className="h-5 w-5 text-[#C0CCC6]/80" aria-hidden="true" />
                          )}
                        </div>
                        <h3 className="mt-3 font-serif text-2xl text-[#F1F5F3]">{item.label}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-[#C0CCC6]/85">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-6 pt-3 border-t border-[#C0CCC6]/10">
                        <button
                          type="button"
                          onClick={() => switchTab(item.id)}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2.5 text-xs font-medium tracking-[0.14em] text-[#F1F5F3] hover:border-[#248057] hover:bg-[#14251E]"
                        >
                          <span>BUKA {item.label.toUpperCase()}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ISOLATED FEATURE VIEWS */}
        {activeTab !== 'hub' && (
          <section aria-live="polite">
            {activeTab === 'quiz' && (
              <IdentityQuizTab
                identity={identity}
                onIdentityGenerated={(next) => {
                  void updateIdentity(next, false);
                }}
                onResetIdentity={() => {
                  resetLocalIdentity();
                }}
                onGoToMap={() => switchTab('map')}
                onGoToCard={() => switchTab('card')}
                onGoToChronicle={() => switchTab('chronicle')}
              />
            )}

            {activeTab === 'map' && (
              <DraevenWorldMapTab
                identity={identity}
                onGoToQuiz={() => switchTab('quiz')}
              />
            )}

            {activeTab === 'card' && (
              <MemberAccessGate
                featureName="Kartu Anggota Resmi (IDC)"
                featureSubtitle="Generator Kartu Identitas & Kartu Anggota resmi DRAEVEN’S hanya dapat diakses oleh Member resmi yang memiliki Kode Akses dari Admin."
              >
                <MembershipCardTab
                  identity={identity}
                  onGoToQuiz={() => switchTab('quiz')}
                />
              </MemberAccessGate>
            )}

            {activeTab === 'vocal-studio' && <RvnVocalStudioTab />}

            {activeTab === 'chronicle' && (
              <ChronicleRegistryTab
                identity={identity}
                onIdentityUpdated={(next) => {
                  void updateIdentity(next, false);
                }}
                onGoToQuiz={() => switchTab('quiz')}
              />
            )}

            {activeTab === 'dragon-care' && <DragonCareGame />}

            {activeTab === 'spirit-quiz' && (
              <SpiritCompanionQuiz
                currentBond={spiritBond}
                onSpiritBonded={(bond) => updateSpiritBond(bond)}
                onGoToInteraction={() => switchTab('spirit-bond')}
              />
            )}

            {activeTab === 'spirit-bond' && (
              <SpiritInteractionGame
                bond={spiritBond}
                onBondChange={(next) => updateSpiritBond(next)}
                onGoToQuiz={() => switchTab('spirit-quiz')}
              />
            )}

            {activeTab === 'power-trial' && <PowerDiscoveryGame />}

            {activeTab === 'relic-match' && <RelicMemoryGame />}
          </section>
        )}
      </div>
    </Layout>
  );
}
