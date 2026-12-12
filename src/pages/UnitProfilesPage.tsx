import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Disc3,
  ExternalLink,
  Layers,
  Lock,
  Music2,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { ResolvedMediaImage } from '../components/ResolvedMediaImage';
import { DOMINIONS } from '../data/draevenData';
import { fetchUnitProfiles, type UnitProfileRecord } from '../firebase/chronicleService';
import { useFirebaseSession } from '../firebase/FirebaseContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { useSound } from '../audio/SoundContext';

export function UnitProfilesPage() {
  usePageMeta(
    "PROFIL GRUP & UNIT — DRAEVEN'S ENTERTAINMENT",
    'Direktori resmi grup, sub-unit, proyek musik RVN, daftar anggota, konsep, dan sejarah perjalanan unit di bawah naungan DRAEVEN’S ENTERTAINMENT.'
  );

  const { isAdmin } = useFirebaseSession();
  const { playClick, playNav } = useSound();

  const [units, setUnits] = useState<UnitProfileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Semua');
  const [dominionFilter, setDominionFilter] = useState<string>('Semua');
  const [expandedUnitId, setExpandedUnitId] = useState<string | null>(null);

  useEffect(() => {
    void fetchUnitProfiles(60)
      .then((rows) => setUnits(rows))
      .catch(() => setUnits([]))
      .finally(() => setLoading(false));
  }, []);

  const availableStatuses = useMemo(() => {
    const unique = new Set<string>();
    for (const u of units) {
      const s = u.activityStatus.trim();
      if (s) unique.add(s);
    }
    return ['Semua', ...Array.from(unique)];
  }, [units]);

  const filteredUnits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return units.filter((u) => {
      if (statusFilter !== 'Semua' && u.activityStatus.trim() !== statusFilter) {
        return false;
      }
      if (dominionFilter !== 'Semua' && u.dominionSlug !== dominionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.musicConcept.toLowerCase().includes(q) ||
        u.membersText.toLowerCase().includes(q) ||
        u.historyText.toLowerCase().includes(q)
      );
    });
  }, [units, searchQuery, statusFilter, dominionFilter]);

  const totalMembersMentioned = useMemo(() => {
    return units.reduce((acc, u) => {
      const members = u.membersText
        .split(/\n|,/)
        .map((m) => m.trim())
        .filter(Boolean);
      return acc + members.length;
    }, 0);
  }, [units]);

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6">
        {/* Hero Header */}
        <section className="rounded-2xl border border-[#C0CCC6]/18 bg-[#141C19] p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-mono tracking-[0.2em] text-[#5CD69C]">
                OFFICIAL ROSTER · GRUP &amp; SUB-UNIT DRAEVEN’S
              </p>
              <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#F1F5F3] [text-wrap:balance]">
                Profil Grup &amp; Unit Resmi
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-[#C0CCC6]/85">
                Etalase resmi seluruh grup debut, sub-unit, dan proyek kolaborasi di bawah naungan
                DRAEVEN’S ENTERTAINMENT — lengkap dengan konsep musik, line-up anggota, dominion
                asal, serta rekam jejak karya.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {isAdmin && (
                <Link
                  to="/pendaftaran?tab=admin"
                  onClick={() => playNav()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#5CD69C]/65 bg-[#1D6B48] px-4 py-2.5 text-xs font-semibold tracking-[0.1em] text-[#F1F5F3] hover:bg-[#248057] whitespace-nowrap"
                >
                  <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Kelola Grup / Unit</span>
                </Link>
              )}
              <Link
                to="/pendaftaran"
                onClick={() => playNav()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2.5 text-xs font-medium tracking-[0.1em] text-[#F1F5F3] hover:border-[#248057] whitespace-nowrap"
              >
                <span>Gabung Audisi</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#5CD69C]" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Summary Strip */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-[#C0CCC6]/12 pt-5">
            <div className="rounded-xl border border-[#C0CCC6]/12 bg-[#0F1613] px-4 py-3">
              <p className="text-[11px] font-mono text-[#8A9991]">TOTAL GRUP / UNIT TERDAFTAR</p>
              <p className="mt-1 font-serif text-2xl text-[#F1F5F3] tabular-nums">{units.length}</p>
            </div>
            <div className="rounded-xl border border-[#C0CCC6]/12 bg-[#0F1613] px-4 py-3">
              <p className="text-[11px] font-mono text-[#8A9991]">SLOT ANGGOTA TERCATAT</p>
              <p className="mt-1 font-serif text-2xl text-[#5CD69C] tabular-nums">
                {totalMembersMentioned}
              </p>
            </div>
            <div className="rounded-xl border border-[#C0CCC6]/12 bg-[#0F1613] px-4 py-3">
              <p className="text-[11px] font-mono text-[#8A9991]">DOMINION AKTIF</p>
              <p className="mt-1 font-serif text-2xl text-[#F1F5F3] tabular-nums">
                {DOMINIONS.length} Wilayah
              </p>
            </div>
          </div>
        </section>

        {/* Search & Filter Toolbar */}
        <section className="rounded-2xl border border-[#C0CCC6]/15 bg-[#141C19] p-5 sm:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative w-full md:max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A9991]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama unit, konsep, atau anggota..."
                aria-label="Cari grup atau unit DRAEVEN"
                className="w-full rounded-xl border border-[#C0CCC6]/20 bg-[#0F1613] py-2.5 pl-10 pr-4 text-sm text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="unit-dominion-filter" className="text-xs font-mono text-[#8A9991]">
                Dominion:
              </label>
              <select
                id="unit-dominion-filter"
                value={dominionFilter}
                onChange={(e) => {
                  playClick();
                  setDominionFilter(e.target.value);
                }}
                className="min-h-[40px] rounded-xl border border-[#C0CCC6]/20 bg-[#0F1613] px-3 py-1.5 text-xs text-[#F1F5F3] focus:border-[#248057] focus:outline-none"
              >
                <option value="Semua">Semua Dominion</option>
                {DOMINIONS.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.romanIndex}. {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {availableStatuses.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-[#C0CCC6]/10 pt-3">
              <span className="text-xs font-mono text-[#8A9991] mr-1">Status:</span>
              {availableStatuses.map((st) => {
                const active = statusFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      playClick();
                      setStatusFilter(st);
                    }}
                    className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#248057] bg-[#14251E] text-[#F1F5F3]'
                        : 'border-[#C0CCC6]/15 bg-[#0F1613] text-[#C0CCC6] hover:border-[#C0CCC6]/40'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Unit Roster List / Grid */}
        {loading ? (
          <div className="rounded-2xl border border-[#C0CCC6]/15 bg-[#141C19] p-12 text-center">
            <Disc3 className="mx-auto h-6 w-6 animate-spin text-[#5CD69C]" aria-hidden="true" />
            <p className="mt-3 text-xs font-mono text-[#C0CCC6]/80">
              Memuat profil grup dan unit DRAEVEN’S...
            </p>
          </div>
        ) : units.length === 0 ? (
          <section className="rounded-2xl border border-[#C0CCC6]/15 bg-[#141C19] p-10 sm:p-14 text-center space-y-4">
            <Lock className="mx-auto h-7 w-7 text-[#5CD69C]/75" aria-hidden="true" />
            <div className="space-y-2 max-w-lg mx-auto">
              <h2 className="font-serif text-2xl sm:text-3xl text-[#F1F5F3]">
                Belum Ada Profil Grup / Unit yang Diterbitkan
              </h2>
              <p className="text-sm leading-relaxed text-[#C0CCC6]/80">
                Manajemen belum mempublikasikan profil grup debut atau sub-unit. Unit resmi yang
                ditambahkan oleh Admin akan langsung muncul pada menu ini.
              </p>
            </div>
            {isAdmin && (
              <div className="pt-2">
                <Link
                  to="/pendaftaran?tab=admin"
                  onClick={() => playNav()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#5CD69C]/65 bg-[#1D6B48] px-5 py-2.5 text-xs font-semibold text-[#F1F5F3] hover:bg-[#248057]"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Tambahkan Grup / Unit Pertama di Konsol Admin</span>
                </Link>
              </div>
            )}
          </section>
        ) : filteredUnits.length === 0 ? (
          <section className="rounded-2xl border border-[#C0CCC6]/15 bg-[#141C19] p-10 text-center space-y-3">
            <p className="font-serif text-2xl text-[#F1F5F3]">Unit Tidak Ditemukan</p>
            <p className="text-sm text-[#C0CCC6]/75">
              Tidak ada profil grup atau unit yang cocok dengan pencarian dan filter saat ini.
            </p>
            <button
              type="button"
              onClick={() => {
                playClick();
                setSearchQuery('');
                setStatusFilter('Semua');
                setDominionFilter('Semua');
              }}
              className="inline-flex min-h-[40px] items-center rounded-xl border border-[#248057] bg-[#14251E] px-4 py-2 text-xs font-medium text-[#5CD69C] hover:bg-[#1D6B48]"
            >
              Reset Filter
            </button>
          </section>
        ) : (
          <section aria-label="Daftar Profil Grup dan Unit" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredUnits.map((unit, index) => {
              const domMeta = DOMINIONS.find((d) => d.slug === unit.dominionSlug);
              const memberLines = unit.membersText
                .split(/\n|,/)
                .map((m) => m.trim())
                .filter(Boolean);
              const historyLines = unit.historyText
                .split(/\n/)
                .map((h) => h.trim())
                .filter(Boolean);
              const isExpanded = expandedUnitId === unit.id;
              const hasLongHistory = historyLines.length > 3;
              const visibleHistory = isExpanded ? historyLines : historyLines.slice(0, 3);

              return (
                <article
                  key={unit.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#248057]/40 bg-[#141C19] transition-colors hover:border-[#5CD69C]/55"
                >
                  {/* Visual Banner or Typographic Crest Fallback */}
                  {unit.imageUrl ? (
                    <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[#C0CCC6]/12 bg-[#0F1613]">
                      <ResolvedMediaImage
                        src={unit.imageUrl}
                        alt={`Foto resmi unit ${unit.name}`}
                        className="h-full w-full object-cover"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141C19] via-transparent to-transparent opacity-80" />
                    </div>
                  ) : (
                    <div className="relative flex aspect-[16/7] w-full items-center justify-between overflow-hidden border-b border-[#C0CCC6]/12 bg-gradient-to-br from-[#0B1611] via-[#0F1613] to-[#14251E] px-6 py-5">
                      <div>
                        <p className="text-[11px] font-mono tracking-[0.2em] text-[#5CD69C]">
                          UNIT {String(index + 1).padStart(2, '0')} · DRAEVEN’S
                        </p>
                        <p className="mt-1 font-serif text-3xl text-[#F1F5F3]">{unit.name}</p>
                      </div>
                      <Sparkles className="h-10 w-10 text-[#248057]/60 shrink-0" aria-hidden="true" />
                    </div>
                  )}

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col justify-between p-6 space-y-5">
                    <div className="space-y-4">
                      {/* Clean Metadata Line (Zero-Pill Rule) */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                        <div className="flex flex-wrap items-center gap-2 text-[#5CD69C]">
                          <span>{String(index + 1).padStart(2, '0')}</span>
                          <span aria-hidden="true" className="text-[#8A9991]">
                            ·
                          </span>
                          <span>{unit.activityStatus}</span>
                        </div>
                        {domMeta && (
                          <Link
                            to={`/dominions/${domMeta.slug}`}
                            onClick={() => playNav()}
                            className="text-[#C0CCC6] hover:text-[#5CD69C] transition-colors"
                          >
                            {domMeta.romanIndex}. {domMeta.name} →
                          </Link>
                        )}
                      </div>

                      <div>
                        <h2 className="font-serif text-3xl font-medium text-[#F1F5F3]">
                          {unit.name}
                        </h2>
                        <div className="mt-2 flex items-start gap-2 text-sm leading-relaxed text-[#C0CCC6]/90">
                          <Music2
                            className="mt-1 h-4 w-4 text-[#248057] shrink-0"
                            aria-hidden="true"
                          />
                          <p>{unit.musicConcept}</p>
                        </div>
                      </div>

                      {/* Member Line-up */}
                      <div className="border-t border-[#C0CCC6]/12 pt-4 space-y-2.5">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="inline-flex items-center gap-1.5 text-[#5CD69C]">
                            <Users className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Anggota &amp; Formasi</span>
                          </span>
                          <span className="text-[#8A9991] tabular-nums">
                            {memberLines.length} Posisi
                          </span>
                        </div>

                        {memberLines.length === 0 ? (
                          <p className="text-xs text-[#8A9991]">
                            Daftar anggota unit akan diumumkan segera.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {memberLines.map((member, mIdx) => (
                              <div
                                key={mIdx}
                                className="rounded-lg border border-[#C0CCC6]/12 bg-[#0F1613] px-3 py-2 text-xs text-[#F1F5F3]"
                              >
                                {member}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* History & Releases */}
                      {historyLines.length > 0 && (
                        <div className="border-t border-[#C0CCC6]/12 pt-4 space-y-2">
                          <p className="inline-flex items-center gap-1.5 text-xs font-mono text-[#8A9991]">
                            <Layers className="h-3.5 w-3.5 text-[#248057]" aria-hidden="true" />
                            <span>Sejarah, Debut &amp; Pencapaian</span>
                          </p>
                          <div className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-[#C0CCC6]/85">
                            {visibleHistory.map((line, lIdx) => (
                              <p key={lIdx}>{line}</p>
                            ))}
                          </div>
                          {hasLongHistory && (
                            <button
                              type="button"
                              onClick={() => {
                                playClick();
                                setExpandedUnitId(isExpanded ? null : unit.id);
                              }}
                              className="text-xs font-medium text-[#5CD69C] hover:text-white"
                            >
                              {isExpanded ? 'Ringkas Catatan ↑' : 'Baca Selengkapnya ↓'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Links Footer */}
                    {(unit.socialUrl || unit.secondarySocialUrl) && (
                      <div className="border-t border-[#C0CCC6]/12 pt-4 flex flex-wrap items-center gap-4 text-xs font-mono">
                        {unit.socialUrl && (
                          <a
                            href={unit.socialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#248057]/60 bg-[#14251E] px-3 py-1.5 text-[#5CD69C] hover:bg-[#1D6B48] hover:text-white transition-colors"
                          >
                            <span>Kanal Utama Unit</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                        {unit.secondarySocialUrl && (
                          <a
                            href={unit.secondarySocialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#C0CCC6]/20 bg-[#0F1613] px-3 py-1.5 text-[#C0CCC6] hover:border-[#248057] hover:text-[#F1F5F3] transition-colors"
                          >
                            <span>Media Sosial</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </Layout>
  );
}
