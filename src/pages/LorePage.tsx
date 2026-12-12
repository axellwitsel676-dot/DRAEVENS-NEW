import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen, ChevronDown, ExternalLink, Layers, Lock, Map, Search, Shield, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Layout } from '../components/Layout';
import { DimensionalImage } from '../components/DimensionalImage';
import { ResolvedMediaImage } from '../components/ResolvedMediaImage';
import {
  ACTIVITY_TIMELINE,
  DOMINIONS,
  HERO_GATE_IMAGE,
  LORE_CHAPTERS,
  LORE_GLOSSARY,
} from '../data/draevenData';
import { draevenConfig, type AnnouncementCategory } from '../data/draevenConfig';
import { fetchUnitProfiles, type UnitProfileRecord } from '../firebase/chronicleService';
import { usePageMeta } from '../hooks/usePageMeta';
import { useSound } from '../audio/SoundContext';

type LoreTab = 'story' | 'dominions' | 'terms' | 'archive';

const TABS: Array<{ id: LoreTab; label: string; icon: typeof BookOpen }> = [
  { id: 'story', label: 'Cerita & Sejarah', icon: BookOpen },
  { id: 'dominions', label: 'Five Dominions', icon: Map },
  { id: 'terms', label: 'Istilah & Sistem', icon: Layers },
  { id: 'archive', label: 'Arsip & Organisasi', icon: Shield },
];

const ANNOUNCEMENT_CATEGORIES: Array<'All' | AnnouncementCategory> = [
  'All',
  'Recruitment',
  'Audition',
  'Trainee mission',
  'Group debut',
];

export function LorePage() {
  usePageMeta(
    "LORE — CERITA, ISTILAH, WILAYAH & ARSIP | DRAEVEN'S ENTERTAINMENT",
    'Pusat pengetahuan dunia DRAEVEN: cerita sejarah, lima dominion, daftar istilah resmi, sistem 3 tahap, dan arsip organisasi.'
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const initialTab = (searchParams.get('tab') as LoreTab) || (location.hash === '#dominions' ? 'dominions' : 'story');
  const [activeTab, setActiveTab] = useState<LoreTab>(
    ['story', 'dominions', 'terms', 'archive'].includes(initialTab) ? initialTab : 'story'
  );

  // Terms & System state
  const [termQuery, setTermQuery] = useState('');
  const [termFilter, setTermFilter] = useState<'Semua' | 'Dimensi & Energi' | 'Sistem Agensi' | 'Struktur & Peran'>('Semua');
  const [activeStageIdx, setActiveStageIdx] = useState(0);

  // Archive state
  const [openOrgId, setOpenOrgId] = useState<string>(draevenConfig.organization[0]?.id ?? '');
  const [annCategory, setAnnCategory] = useState<'All' | AnnouncementCategory>('All');
  const [unitProfiles, setUnitProfiles] = useState<UnitProfileRecord[]>([]);
  const [loadingUnits, setLoadingUnits] = useState(true);
  const { playNav, playClick } = useSound();

  useEffect(() => {
    void fetchUnitProfiles(40)
      .then(setUnitProfiles)
      .catch(() => setUnitProfiles([]))
      .finally(() => setLoadingUnits(false));
  }, []);

  useEffect(() => {
    const paramTab = searchParams.get('tab') as LoreTab | null;
    if (paramTab && ['story', 'dominions', 'terms', 'archive'].includes(paramTab)) {
      setActiveTab(paramTab);
    } else if (location.hash === '#dominions') {
      setActiveTab('dominions');
    } else if (location.hash && LORE_CHAPTERS.some((c) => `#${c.id}` === location.hash)) {
      setActiveTab('story');
      window.setTimeout(() => {
        document.getElementById(location.hash.replace('#', ''))?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    }
  }, [searchParams, location.hash]);

  const handleSelectTab = (tab: LoreTab) => {
    playNav();
    setActiveTab(tab);
    setSearchParams(tab === 'story' ? {} : { tab });
  };

  const filteredGlossary = LORE_GLOSSARY.filter((item) => {
    const matchesCat = termFilter === 'Semua' || item.category === termFilter;
    const q = termQuery.trim().toLowerCase();
    const matchesQuery =
      !q || item.term.toLowerCase().includes(q) || item.meaning.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const filteredAnnouncements =
    annCategory === 'All'
      ? draevenConfig.announcements
      : draevenConfig.announcements.filter((a) => a.category === annCategory);

  const activeStage = ACTIVITY_TIMELINE[activeStageIdx];

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6">
        {/* App Page Header + Segmented Workspace Switcher */}
        <section className="rounded-2xl border border-[#C0CCC6]/15 bg-[#141C19] p-6 sm:p-8">
          <p className="text-xs font-mono tracking-[0.2em] text-[#248057]">
            WORLD CODEX · LORE &amp; TERMINOLOGI
          </p>
          <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-medium text-[#F1F5F3]">
            THE LORE OF DRAEVEN
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#C0CCC6]/85">
            Seluruh cerita dunia, lima wilayah, kamus istilah agensi, sistem tiga tahap, dan catatan
            arsip tersusun di dalam satu ruang baca.
          </p>

          <div
            role="tablist"
            aria-label="Kategori Lore DRAEVEN"
            className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-2 rounded-xl border border-[#C0CCC6]/15 bg-[#0F1613] p-1.5"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium tracking-wider transition-colors whitespace-nowrap ${
                    selected
                      ? 'border border-[#248057]/80 bg-[#14251E] text-[#F1F5F3]'
                      : 'border border-transparent text-[#C0CCC6]/75 hover:text-[#F1F5F3]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 text-[#248057] shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* TAB 1: CERITA & SEJARAH */}
        {activeTab === 'story' && (
          <section className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {LORE_CHAPTERS.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() =>
                    document.getElementById(ch.id)?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="min-h-[38px] rounded-lg border border-[#C0CCC6]/15 bg-[#141C19] px-3.5 py-1.5 text-xs font-mono text-[#C0CCC6] hover:border-[#248057] hover:text-[#F1F5F3]"
                >
                  0{idx + 1}. {ch.chapterTitle}
                </button>
              ))}
            </div>

            <div className="space-y-6">
              {LORE_CHAPTERS.map((chapter, index) => (
                <article
                  key={chapter.id}
                  id={chapter.id}
                  className="scroll-mt-20 grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-2xl border border-[#C0CCC6]/15 bg-[#141C19] p-6 sm:p-8"
                >
                  <div className="lg:col-span-8 max-w-prose">
                    <p className="text-xs font-mono tracking-[0.2em] text-[#248057]">
                      {chapter.sectionCode}
                    </p>
                    <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-medium text-[#F1F5F3]">
                      {chapter.chapterTitle}
                    </h2>
                    <p className="mt-1 text-xs text-[#8A9991]">{chapter.heading}</p>

                    <div className="mt-5 space-y-4 text-sm sm:text-base leading-[1.8] text-[#F1F5F3]/88">
                      {chapter.paragraphs.map((para, pIdx) => (
                        <p
                          key={pIdx}
                          className={index === 0 && pIdx === 0 ? 'editorial-dropcap' : ''}
                        >
                          {para}
                        </p>
                      ))}
                    </div>

                    {chapter.quote && (
                      <blockquote className="mt-6 rounded-xl border border-[#C0CCC6]/20 bg-[#0F1613] px-6 py-5 text-center">
                        <p className="font-serif italic text-xl sm:text-2xl text-[#F1F5F3]">
                          {chapter.quote}
                        </p>
                      </blockquote>
                    )}
                  </div>

                  <aside className="lg:col-span-4">
                    <div className="rounded-xl border border-[#C0CCC6]/15 bg-[#0F1613] p-5 space-y-3">
                      <p className="text-[11px] font-mono tracking-[0.18em] text-[#C0CCC6]/70">
                        {chapter.marginalia.indexLabel}
                      </p>
                      <p className="text-xs sm:text-sm leading-relaxed text-[#C0CCC6]/85">
                        {chapter.marginalia.note}
                      </p>
                      {chapter.id === 'zero-gate' && (
                        <DimensionalImage
                          src={HERO_GATE_IMAGE}
                          alt="Ilustrasi THE ZERO GATE"
                          title="THE ZERO GATE"
                          className="aspect-video w-full rounded-lg mt-2"
                        />
                      )}
                    </div>
                  </aside>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* TAB 2: FIVE DOMINIONS */}
        {activeTab === 'dominions' && (
          <section id="dominions" className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
            {DOMINIONS.map((dom, idx) => (
              <article
                key={dom.slug}
                className={`group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#C0CCC6]/15 bg-[#141C19] transition-colors hover:border-[#248057]/65 ${
                  idx === 0 ? 'md:col-span-2 lg:grid lg:grid-cols-12' : ''
                }`}
              >
                <Link
                  to={`/dominions/${dom.slug}`}
                  className={`block relative ${
                    idx === 0 ? 'lg:col-span-6 min-h-[260px]' : 'aspect-[16/10]'
                  }`}
                >
                  <DimensionalImage
                    src={dom.imageUrl}
                    alt={`${dom.name} — ${dom.epithet}`}
                    title={dom.name}
                    subtitle={dom.epithet}
                    className="h-full w-full"
                    imgClassName="transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </Link>

                <div
                  className={`flex flex-col justify-between p-6 sm:p-7 ${
                    idx === 0 ? 'lg:col-span-6' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 text-xs font-mono text-[#8A9991]">
                      <span className="text-[#248057]">DOMINION {dom.romanIndex}</span>
                      <span>{dom.epithet}</span>
                    </div>
                    <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-medium text-[#F1F5F3]">
                      {dom.romanIndex}. {dom.name}
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-[#F1F5F3]/85">
                      {dom.description}
                    </p>
                    <p className="mt-4 font-serif italic text-base text-[#C0CCC6]">
                      “{dom.quote}”
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#C0CCC6]/10">
                    <Link
                      to={`/dominions/${dom.slug}`}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#248057]/80 bg-[#1D6B48]/85 px-4 py-2 text-xs font-medium tracking-[0.14em] text-[#F1F5F3] hover:bg-[#248057]"
                    >
                      <span>EXPLORE DOMAIN</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}

        {/* TAB 3: ISTILAH & SISTEM (3 TAHAP) */}
        {activeTab === 'terms' && (
          <section className="space-y-6">
            {/* 3-Stage Agency System */}
            <div className="rounded-2xl border border-[#C0CCC6]/15 bg-[#141C19] p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-[#C0CCC6]/12">
                <div>
                  <p className="text-xs font-mono tracking-[0.2em] text-[#248057]">
                    SISTEM AGENSI RVN · 3 TAHAP INTI
                  </p>
                  <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-[#F1F5F3]">
                    Alur Kerja DRAEVEN’S ENTERTAINMENT
                  </h2>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#8A9991]">
                  TAHAP 0{activeStage.step} / 03
                </span>
              </div>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-3">
                {ACTIVITY_TIMELINE.map((st, idx) => {
                  const selected = idx === activeStageIdx;
                  return (
                    <button
                      key={st.code}
                      type="button"
                      onClick={() => {
                        playClick();
                        setActiveStageIdx(idx);
                      }}
                      className={`rounded-xl border p-4 text-left transition-all ${
                        selected
                          ? 'border-[#248057] bg-[#14251E] text-[#F1F5F3]'
                          : 'border-[#C0CCC6]/15 bg-[#0F1613] text-[#C0CCC6] hover:border-[#C0CCC6]/40'
                      }`}
                    >
                      <p className="text-[11px] font-mono text-[#248057]">
                        0{st.step} · {st.code}
                      </p>
                      <p className="mt-1.5 font-serif text-xl font-medium text-[#F1F5F3]">
                        {st.title}
                      </p>
                      <p className="mt-1 text-xs text-[#8A9991]">{st.subtitle}</p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 rounded-xl border border-[#C0CCC6]/15 bg-[#0F1613] p-5 sm:p-6">
                <p className="text-sm sm:text-base leading-relaxed text-[#F1F5F3]/90">
                  {activeStage.description}
                </p>
                <p className="mt-3 text-xs font-mono text-[#248057]">
                  CAPAIAN: <span className="text-[#C0CCC6]">{activeStage.outcome}</span>
                </p>
              </div>
            </div>

            {/* Glossary / Istilah-Istilah */}
            <div className="rounded-2xl border border-[#C0CCC6]/15 bg-[#141C19] p-6 sm:p-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#C0CCC6]/12">
                <div>
                  <p className="text-xs font-mono tracking-[0.2em] text-[#248057]">
                    KAMUS ISTILAH
                  </p>
                  <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-[#F1F5F3]">
                    Daftar Istilah Resmi DRAEVEN
                  </h2>
                </div>

                <div className="relative w-full md:w-72">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A9991]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={termQuery}
                    onChange={(e) => setTermQuery(e.target.value)}
                    placeholder="Cari istilah..."
                    aria-label="Cari istilah DRAEVEN"
                    className="w-full rounded-xl border border-[#C0CCC6]/20 bg-[#0F1613] py-2.5 pl-10 pr-4 text-sm text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {(['Semua', 'Dimensi & Energi', 'Sistem Agensi', 'Struktur & Peran'] as const).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setTermFilter(cat)}
                      className={`min-h-[38px] rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                        termFilter === cat
                          ? 'border-[#248057] bg-[#14251E] text-[#F1F5F3]'
                          : 'border-[#C0CCC6]/15 bg-[#0F1613] text-[#C0CCC6] hover:border-[#C0CCC6]/40'
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredGlossary.map((item) => (
                  <article
                    key={item.term}
                    className="rounded-xl border border-[#C0CCC6]/12 bg-[#0F1613] p-5"
                  >
                    <p className="text-[11px] font-mono tracking-wider text-[#248057]">
                      {item.category}
                    </p>
                    <h3 className="mt-1 font-serif text-2xl font-medium text-[#F1F5F3]">
                      {item.term}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#C0CCC6]/85">
                      {item.meaning}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* TAB 4: ARSIP & ORGANISASI */}
        {activeTab === 'archive' && (
          <section className="space-y-6">
            {/* Organization */}
            <div className="rounded-2xl border border-[#C0CCC6]/15 bg-[#141C19] p-6 sm:p-8">
              <p className="text-xs font-mono tracking-[0.2em] text-[#248057]">
                THE ORGANIZATION
              </p>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-[#F1F5F3]">
                Struktur Pengelola &amp; Anggota
              </h2>

              <div className="mt-6 space-y-3">
                {draevenConfig.organization.map((div) => {
                  const isOpen = openOrgId === div.id;
                  return (
                    <div
                      key={div.id}
                      className="overflow-hidden rounded-xl border border-[#C0CCC6]/15 bg-[#0F1613]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          playClick();
                          setOpenOrgId(isOpen ? '' : div.id);
                        }}
                        className="flex w-full items-center justify-between gap-4 p-5 text-left hover:bg-[#14251E]/30"
                      >
                        <div>
                          <p className="text-[11px] font-mono tracking-[0.18em] text-[#248057]">
                            {div.classification}
                          </p>
                          <h3 className="mt-0.5 font-serif text-xl sm:text-2xl text-[#F1F5F3]">
                            {div.title}
                          </h3>
                        </div>
                        <ChevronDown
                          className={`h-5 w-5 text-[#C0CCC6] transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="border-t border-[#C0CCC6]/12 p-5 space-y-4"
                          >
                            <p className="text-sm leading-relaxed text-[#C0CCC6]/88">
                              {div.roleDescription}
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {div.slots.map((slot, sIdx) => (
                                <div
                                  key={sIdx}
                                  className="rounded-lg border border-[#C0CCC6]/12 bg-[#141C19] p-3.5"
                                >
                                  <p className="text-[11px] font-mono text-[#8A9991]">
                                    {slot.assignment}
                                  </p>
                                  <p className="mt-1 text-sm font-medium text-[#F1F5F3]">
                                    {slot.alias}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Group Records */}
            <div className="rounded-2xl border border-[#C0CCC6]/15 bg-[#141C19] p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between gap-4 border-b border-[#C0CCC6]/12 pb-4">
                <div>
                  <p className="text-xs font-mono tracking-[0.2em] text-[#5CD69C]">
                    GROUP RECORDS · UNIT DRAEVEN’S
                  </p>
                  <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-[#F1F5F3]">
                    Arsip Grup &amp; Unit Resmi
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <span className="text-xs font-mono text-[#8A9991] tabular-nums">
                    TOTAL UNIT: {unitProfiles.length}
                  </span>
                  <Link
                    to="/unit"
                    onClick={() => playNav()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#248057]/65 bg-[#14251E] px-3 py-1.5 text-xs font-medium text-[#5CD69C] hover:bg-[#1D6B48] hover:text-white whitespace-nowrap"
                  >
                    <span>Buka Menu Grup / Unit</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {loadingUnits ? (
                <p className="text-xs font-mono text-[#8A9991] py-4">Memuat arsip unit DRAEVEN...</p>
              ) : unitProfiles.length === 0 ? (
                <div className="rounded-xl border border-[#C0CCC6]/12 bg-[#0F1613] p-10 text-center">
                  <Lock className="mx-auto h-5 w-5 text-[#C0CCC6]/70" aria-hidden="true" />
                  <h3 className="mt-3 font-serif text-2xl text-[#F1F5F3]">
                    NO RECORDS HAVE BEEN UNSEALED.
                  </h3>
                  <p className="mt-1 text-sm text-[#C0CCC6]/75">
                    Arsip grup akan ditampilkan setelah informasi resmi diterbitkan oleh manajemen.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {unitProfiles.map((unit) => {
                    const domMeta = DOMINIONS.find((d) => d.slug === unit.dominionSlug);
                    const memberLines = unit.membersText
                      .split(/\n|,/)
                      .map((item) => item.trim())
                      .filter(Boolean);
                    const historyLines = unit.historyText
                      .split(/\n/)
                      .map((item) => item.trim())
                      .filter(Boolean);

                    return (
                      <article
                        key={unit.id}
                        className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#248057]/40 bg-[#0F1613]"
                      >
                        {unit.imageUrl && (
                          <div className="aspect-[16/9] w-full overflow-hidden border-b border-[#C0CCC6]/12 bg-[#141C19]">
                            <ResolvedMediaImage
                              src={unit.imageUrl}
                              alt={`Cover unit ${unit.name}`}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}

                        <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                          <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                              <span className="rounded border border-[#5CD69C]/50 bg-[#14251E] px-2.5 py-0.5 text-[#5CD69C]">
                                {unit.activityStatus.toUpperCase()}
                              </span>
                              {domMeta && (
                                <Link
                                  to={`/dominions/${domMeta.slug}`}
                                  className="text-[#C0CCC6] hover:text-[#5CD69C]"
                                >
                                  {domMeta.romanIndex}. {domMeta.name} →
                                </Link>
                              )}
                            </div>

                            <div>
                              <h3 className="font-serif text-3xl text-[#F1F5F3]">{unit.name}</h3>
                              <p className="mt-1 text-sm leading-relaxed text-[#C0CCC6]/90">
                                {unit.musicConcept}
                              </p>
                            </div>

                            {memberLines.length > 0 && (
                              <div className="border-t border-[#C0CCC6]/10 pt-3 space-y-2">
                                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] text-[#5CD69C]">
                                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>LINE-UP ANGGOTA UNIT ({memberLines.length})</span>
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {memberLines.map((m, idx) => (
                                    <span
                                      key={idx}
                                      className="rounded-lg border border-[#C0CCC6]/15 bg-[#141C19] px-2.5 py-1 text-xs text-[#F1F5F3]"
                                    >
                                      {m}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {historyLines.length > 0 && (
                              <div className="border-t border-[#C0CCC6]/10 pt-3 space-y-1.5">
                                <p className="font-mono text-[10px] tracking-[0.14em] text-[#8A9991]">
                                  SEJARAH &amp; PENCAPAIAN
                                </p>
                                <div className="space-y-1 text-xs leading-relaxed text-[#C0CCC6]/85">
                                  {historyLines.map((line, lIdx) => (
                                    <p key={lIdx}>{line}</p>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          {(unit.socialUrl || unit.secondarySocialUrl) && (
                            <div className="border-t border-[#C0CCC6]/10 pt-3 flex flex-wrap items-center gap-3 text-xs font-mono">
                              {unit.socialUrl && (
                                <a
                                  href={unit.socialUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#5CD69C] hover:text-white"
                                >
                                  <span>Kanal Utama</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                              {unit.secondarySocialUrl && (
                                <a
                                  href={unit.secondarySocialUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#C0CCC6] hover:text-[#5CD69C]"
                                >
                                  <span>Media Sosial Unit</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Announcements */}
            <div className="rounded-2xl border border-[#C0CCC6]/15 bg-[#141C19] p-6 sm:p-8">
              <p className="text-xs font-mono tracking-[0.2em] text-[#248057]">ANNOUNCEMENTS</p>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-[#F1F5F3]">
                Papan Pengumuman
              </h2>

              <div className="mt-5 flex flex-wrap gap-2">
                {ANNOUNCEMENT_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setAnnCategory(cat)}
                    className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium ${
                      annCategory === cat
                        ? 'border-[#248057] bg-[#14251E] text-[#F1F5F3]'
                        : 'border-[#C0CCC6]/15 bg-[#0F1613] text-[#C0CCC6]'
                    }`}
                  >
                    {cat === 'All' ? 'Semua' : cat}
                  </button>
                ))}
              </div>

              <div className="mt-5 space-y-3">
                {filteredAnnouncements.map((ann) => (
                  <article
                    key={ann.id}
                    className="rounded-xl border border-[#C0CCC6]/12 bg-[#0F1613] p-5"
                  >
                    <p className="text-xs font-mono text-[#8A9991]">
                      <span className="text-[#248057]">{ann.category}</span> · {ann.dateLabel}
                    </p>
                    <h3 className="mt-1.5 font-serif text-xl text-[#F1F5F3]">{ann.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#C0CCC6]/85">{ann.summary}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </Layout>
  );
}
