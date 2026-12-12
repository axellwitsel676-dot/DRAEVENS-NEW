import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Film, Image as ImageIcon, Layers, Smartphone, Type, Upload } from 'lucide-react';
import { Layout } from '../components/Layout';
import { MemberAccessGate } from '../components/MemberAccessGate';
import { EditingCoverBuilder } from '../components/EditingCoverBuilder';
import { TikTokShortCoverStudio } from '../components/TikTokShortCoverStudio';
import { CclEditorStudio } from '../components/CclEditorStudio';
import { MvlThumbnailStudio } from '../components/MvlThumbnailStudio';
import { usePageMeta } from '../hooks/usePageMeta';
import { useSound } from '../audio/SoundContext';

export type EditingTab = 'hub' | 'cover' | 'short-cover' | 'ccl' | 'mvl';

interface EditingModuleCard {
  id: Exclude<EditingTab, 'hub'>;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  features: string[];
  icon: typeof Film;
}

const EDITING_MODULES: EditingModuleCard[] = [
  {
    id: 'cover',
    code: '01 · OVERLAY COVER',
    title: 'Editing Cover Video RVN',
    subtitle: 'Bingkai Face Claim + Area MV Transparan',
    description:
      'Template overlay beresolusi tinggi dengan kotak kanan transparan murni agar video MV bisa langsung ditempel saat mengedit di APK.',
    features: ['4 gaya desain (HUD, Thumbnail, Cinema, Polaroid)', '5 rasio (16:9 s.d 9:16) & font judul', 'Area MV transparan + lirik kosong + WM'],
    icon: Film,
  },
  {
    id: 'short-cover',
    code: '02 · TIKTOK SHORT COVER',
    title: 'TikTok Short Cover Template',
    subtitle: '4 Gaya Frame 9:16 + Cast Member & Alpha Cutout',
    description:
      'Template cover vertikal 9:16 untuk TikTok & Reels dengan lubang tengah transparan untuk MV, baris foto cast hingga 8 member, waveform musik, dan ekspor Ultra HD.',
    features: [
      '4 gaya (Browser Frame, Window Cast, Broadcast, Side Spotlight)',
      'Cast 1–8 member + indikator penyanyi aktif',
      'Lubang video transparan + warna & font kustom',
    ],
    icon: Smartphone,
  },
  {
    id: 'ccl',
    code: '03 · COLOR CODED LYRICS',
    title: 'Edit CCL (Thumbnail & Kosongan)',
    subtitle: 'Line Distribution 1–24 Member',
    description:
      'Buat Gambar 1 (Thumbnail judul & font impor) serta Gambar 2 (Frame kosongan lirik dengan sorotan warna/B&W dan gradasi dominan).',
    features: ['Full-bleed 1–24 foto member', 'Edit warna foto & Ketajaman HD', 'Impor font (.ttf/.otf) + WM permanen'],
    icon: Type,
  },
  {
    id: 'mvl',
    code: '04 · POSTER & THUMBNAIL MVL',
    title: 'Edit Thumbnail MVL',
    subtitle: 'Kolase Gelap, Filmstrip 35mm & Lipatan Pojok',
    description:
      'Studio desain poster & thumbnail MVL bergaya editorial dengan foto face claim menyatu halus, judul bertingkat, kapsul banner, dan efek lipatan sudut.',
    features: ['Lipatan pojok 3D kanan atas', 'Filmstrip analog & teks tulisan tangan', 'Impor font sendiri + ekspor PNG 1920×1080'],
    icon: ImageIcon,
  },
];

export function EditingAppPage({ defaultTab }: { defaultTab?: Exclude<EditingTab, 'hub'> }) {
  usePageMeta(
    "EDITING APP — DRAEVEN'S ENTERTAINMENT",
    'Suite terpisah untuk Editing Cover RVN, TikTok Short Cover Template, Edit CCL (1–24 Member), dan Edit Thumbnail MVL resmi DRAEVEN’S ENTERTAINMENT.'
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const { playNav, playClick } = useSound();

  const resolveTab = (): EditingTab => {
    const param = searchParams.get('tab');
    if (param === 'cover' || param === 'short-cover' || param === 'ccl' || param === 'mvl') {
      return param;
    }
    if (defaultTab) return defaultTab;
    return 'hub';
  };

  const [activeTab, setActiveTab] = useState<EditingTab>(resolveTab);

  useEffect(() => {
    const param = searchParams.get('tab');
    if (param === 'cover' || param === 'short-cover' || param === 'ccl' || param === 'mvl') {
      setActiveTab(param);
    } else if (defaultTab) {
      setActiveTab(defaultTab);
    } else {
      setActiveTab('hub');
    }
  }, [searchParams, defaultTab]);

  const openModule = (tab: EditingTab) => {
    playNav();
    setActiveTab(tab);
    if (tab === 'hub') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab }, { replace: true });
    }
  };

  const activeMeta = EDITING_MODULES.find((m) => m.id === activeTab);

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6">
        {/* TOP WORKSPACE HEADER */}
        <section className="rounded-2xl border border-[#C0CCC6]/18 bg-[#101714] p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono tracking-[0.22em] text-[#248057]">
                EDITING APP · CREATIVE SUITE TERPISAH
              </p>
              <h1 className="mt-2 font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#F1F5F3]">
                {activeMeta ? activeMeta.title : 'STUDIO EDITING DRAEVEN’S'}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#C0CCC6]/85">
                {activeMeta
                  ? activeMeta.description
                  : 'Setiap alat editing dipisahkan dalam ruang kerjanya masing-masing agar lebih rapi dan tidak tercampur. Pilih satu studio di bawah ini untuk mulai mengedit.'}
              </p>
            </div>

            {activeTab !== 'hub' && (
              <button
                type="button"
                onClick={() => {
                  playClick();
                  openModule('hub');
                }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 text-xs font-medium tracking-[0.12em] text-[#F1F5F3] hover:border-[#248057] whitespace-nowrap self-start"
              >
                <ArrowLeft className="h-4 w-4 text-[#248057]" aria-hidden="true" />
                <span>MENU EDITING APP</span>
              </button>
            )}
          </div>
        </section>

        <MemberAccessGate
          featureName="Editing App Studio"
          featureSubtitle="Alat Editing Cover RVN, TikTok Short Cover, Edit CCL, dan Thumbnail MVL khusus untuk Member resmi DRAEVEN’S yang memiliki Kode Akses dari Admin."
        >
          {/* Separated Quick Switcher Tabs */}
          <div
            role="tablist"
            aria-label="Pilih Menu Studio Editing"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 rounded-xl border border-[#C0CCC6]/15 bg-[#0F1613] p-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'hub'}
              onClick={() => openModule('hub')}
              className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium tracking-[0.1em] transition-colors whitespace-nowrap ${
                activeTab === 'hub'
                  ? 'border border-[#248057]/80 bg-[#14251E] text-[#F1F5F3]'
                  : 'border border-transparent text-[#C0CCC6]/75 hover:text-[#F1F5F3]'
              }`}
            >
              <Layers className="h-3.5 w-3.5 text-[#248057]" aria-hidden="true" />
              <span>SEMUA MENU</span>
            </button>

            {EDITING_MODULES.map((mod) => {
              const Icon = mod.icon;
              const isSelected = activeTab === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => openModule(mod.id)}
                  className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium tracking-[0.08em] transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'border border-[#248057]/80 bg-[#14251E] text-[#F1F5F3]'
                      : 'border border-transparent text-[#C0CCC6]/75 hover:text-[#F1F5F3]'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isSelected ? 'text-[#5CD69C]' : 'text-[#248057]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {mod.id === 'cover'
                      ? 'EDITING COVER'
                      : mod.id === 'short-cover'
                      ? 'TIKTOK SHORT'
                      : mod.id === 'ccl'
                      ? 'EDIT CCL'
                      : 'THUMBNAIL MVL'}
                  </span>
                </button>
              );
            })}
          </div>

        {/* SEPARATED WORKSPACE BODY */}
        {activeTab === 'hub' && (
          <section
            aria-label="Daftar Menu Editing Terpisah"
            className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch"
          >
            {EDITING_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <article
                  key={mod.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#C0CCC6]/18 bg-[#141C19] p-6 sm:p-7 transition-colors hover:border-[#248057]/75"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono tracking-[0.18em] text-[#5CD69C]">
                        {mod.code}
                      </span>
                      <Icon className="h-5 w-5 text-[#248057]" aria-hidden="true" />
                    </div>

                    <h2 className="mt-3 font-serif text-2xl sm:text-3xl font-medium text-[#F1F5F3]">
                      {mod.title}
                    </h2>
                    <p className="mt-1 text-xs font-mono text-[#8A9991]">{mod.subtitle}</p>
                    <p className="mt-3 text-sm leading-relaxed text-[#C0CCC6]/85">
                      {mod.description}
                    </p>

                    <ul className="mt-5 space-y-2 border-t border-[#C0CCC6]/10 pt-4 text-xs text-[#C0CCC6]/80">
                      {mod.features.map((feat, i) => (
                        <li key={i}>• {feat}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7 pt-2">
                    <button
                      type="button"
                      onClick={() => openModule(mod.id)}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#248057] bg-[#1D6B48] px-5 py-3 text-xs font-medium tracking-[0.14em] text-[#F1F5F3] hover:bg-[#248057]"
                    >
                      <span>BUKA STUDIO INI</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* Staff Editor Portfolio Sample Upload Strip */}
        <section
          aria-label="Unggah Sample Staff Editor"
          className="rounded-2xl border border-[#248057]/45 bg-[#101714] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <p className="text-xs font-mono tracking-[0.16em] text-[#5CD69C]">
              PORTOFOLIO STAFF EDITOR DRAEVEN’S
            </p>
            <h2 className="font-serif text-2xl text-[#F1F5F3]">
              Sudah Selesai Mengedit Cover, Short, CCL, atau Poster MVL?
            </h2>
            <p className="text-xs leading-relaxed text-[#C0CCC6]/85 max-w-2xl">
              Lampirkan hasil karyamu (PNG/JPG/MP4 atau tautan CapCut/TikTok/Drive) langsung di
              formulir Pendaftaran Staff Editor DRAEVEN’S agar ditinjau Admin seleksi.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/pendaftaran?pathway=editor"
              onClick={() => playClick()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#5CD69C]/65 bg-[#1D6B48] px-5 py-2 text-xs font-semibold tracking-[0.12em] text-[#F1F5F3] hover:bg-[#248057] whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5 text-[#5CD69C]" aria-hidden="true" />
              <span>Daftar &amp; Lampirkan Sample Editor</span>
            </Link>
          </div>
        </section>

        {activeTab === 'cover' && (
          <section aria-label="Studio Editing Cover">
            <EditingCoverBuilder />
          </section>
        )}

        {activeTab === 'short-cover' && (
          <section aria-label="Studio TikTok Short Cover Template">
            <TikTokShortCoverStudio />
          </section>
        )}

        {activeTab === 'ccl' && (
          <section aria-label="Studio Edit CCL">
            <CclEditorStudio />
          </section>
        )}

        {activeTab === 'mvl' && (
          <section aria-label="Studio Edit Thumbnail MVL">
            <MvlThumbnailStudio />
          </section>
        )}
        </MemberAccessGate>
      </div>
    </Layout>
  );
}
