import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Layout } from '../components/Layout';
import { DimensionalImage } from '../components/DimensionalImage';
import { GateSigilDivider } from '../components/ArcaneGeometry';
import { DOMINIONS } from '../data/draevenData';
import { usePageMeta } from '../hooks/usePageMeta';
import { useSound } from '../audio/SoundContext';

export function DominionDetailPage() {
  const { playNav } = useSound();
  const { slug } = useParams<{ slug: string }>();
  const index = DOMINIONS.findIndex((d) => d.slug === slug);
  const dominion = index >= 0 ? DOMINIONS[index] : null;

  usePageMeta(
    dominion
      ? `${dominion.name} — ${dominion.epithet} | DRAEVEN'S ENTERTAINMENT`
      : "DOMAIN NOT FOUND | DRAEVEN'S ENTERTAINMENT",
    dominion
      ? dominion.description
      : 'Wilayah yang Anda cari tidak ditemukan dalam catatan arsip DRAEVEN.'
  );

  if (!dominion) {
    return (
      <Layout>
        <section className="py-28 px-6 text-center">
          <p className="text-xs font-mono tracking-[0.22em] text-[#8A9991]">ARCHIVE ERROR</p>
          <h1 className="mt-3 font-serif text-4xl text-[#F1F5F3]">WILAYAH TIDAK TERCATAT</h1>
          <p className="mt-4 text-sm text-[#C0CCC6]">
            Catatan untuk dominion yang diminta belum ditemukan di dalam THE ARCHIVE.
          </p>
          <div className="mt-8">
            <Link
              to="/lore?tab=dominions"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#248057] bg-[#1D6B48] px-6 py-2.5 text-xs font-medium tracking-[0.16em] text-[#F1F5F3] hover:bg-[#248057]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>KEMBALI KE LORE</span>
            </Link>
          </div>
        </section>
      </Layout>
    );
  }

  const prevDominion = DOMINIONS[(index - 1 + DOMINIONS.length) % DOMINIONS.length];
  const nextDominion = DOMINIONS[(index + 1) % DOMINIONS.length];

  return (
    <Layout>
      <section className="border-b border-white/10 bg-[#0C1110] pt-8 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <Link
            to="/lore?tab=dominions"
            onClick={() => playNav()}
            className="inline-flex min-h-[40px] items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#C0CCC6] hover:text-[#F1F5F3]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>KEMBALI KE FIVE DOMINIONS (LORE)</span>
          </Link>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6">
              <DimensionalImage
                src={dominion.imageUrl}
                alt={`${dominion.name} — ${dominion.epithet}`}
                title={dominion.name}
                subtitle={dominion.epithet}
                className="aspect-[4/3] lg:h-full w-full rounded-2xl border border-white/12"
              />
            </div>

            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-mono tracking-[0.22em] text-[#5CD69C]">
                DOMINION {dominion.romanIndex} · {dominion.epithet}
              </p>
              <h1 className="mt-3 font-serif text-4xl sm:text-5xl font-medium tracking-wide text-[#F1F5F3]">
                {dominion.name}
              </h1>

              <blockquote className="mt-5 border-y border-white/10 py-4">
                <p className="font-serif italic text-2xl text-[#C0CCC6]">“{dominion.quote}”</p>
              </blockquote>

              <p className="mt-6 text-base leading-relaxed text-[#F1F5F3]/90">
                {dominion.description}
              </p>

              <p className="mt-4 text-xs font-mono tracking-wider text-[#8A9991]">
                VISUAL FIELD · {dominion.visualAtmosphere}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#0C1110] py-12 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            <article className="rounded-2xl border border-white/10 bg-[#141C19] p-7">
              <p className="text-xs font-mono tracking-[0.18em] text-[#5CD69C]">KARAKTERISTIK</p>
              <h2 className="mt-2 font-serif text-2xl text-[#F1F5F3]">Struktur Wilayah</h2>
              <ul className="mt-5 space-y-3 text-sm leading-relaxed text-[#C0CCC6]">
                {dominion.characteristics.map((c, i) => (
                  <li key={i} className="border-t border-white/10 pt-3 first:border-t-0 first:pt-0">
                    {c}
                  </li>
                ))}
              </ul>
            </article>

            <article className="rounded-2xl border border-white/10 bg-[#141C19] p-7">
              <p className="text-xs font-mono tracking-[0.18em] text-[#5CD69C]">RAHASIA TERCATAT</p>
              <h2 className="mt-2 font-serif text-2xl text-[#F1F5F3]">Catatan Eksplorasi</h2>
              <p className="mt-5 text-sm leading-relaxed text-[#F1F5F3]/85">
                {dominion.knownSecrets}
              </p>
              <p className="mt-4 border-t border-white/10 pt-4 text-xs leading-relaxed text-[#8A9991]">
                Arsitektur: {dominion.architecturalNotes}
              </p>
            </article>

            <article className="rounded-2xl border border-white/10 bg-[#141C19] p-7">
              <p className="text-xs font-mono tracking-[0.18em] text-[#5CD69C]">RESONANCE</p>
              <h2 className="mt-2 font-serif text-2xl text-[#F1F5F3]">Interaksi Energi</h2>
              <p className="mt-5 text-sm leading-relaxed text-[#F1F5F3]/85">
                {dominion.resonanceInteraction}
              </p>
              <div className="mt-6 pt-4 border-t border-white/10">
                <Link
                  to="/pendaftaran"
                  className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.15em] text-[#F1F5F3] hover:text-[#5CD69C]"
                >
                  <span>MENUJU PENDAFTARAN</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          </div>

          <div className="my-10">
            <GateSigilDivider />
          </div>

          {/* Prev / Next Dominion Navigation */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <Link
              to={`/dominions/${prevDominion.slug}`}
              className="flex min-h-[48px] items-center gap-3 rounded-xl border border-white/12 bg-[#141C19] px-5 py-3 text-xs tracking-[0.15em] text-[#C0CCC6] hover:border-white/30 hover:text-[#F1F5F3]"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                SEBELUMNYA: {prevDominion.romanIndex}. {prevDominion.name}
              </span>
            </Link>

            <Link
              to={`/dominions/${nextDominion.slug}`}
              className="flex min-h-[48px] items-center justify-end gap-3 rounded-xl border border-white/12 bg-[#141C19] px-5 py-3 text-xs tracking-[0.15em] text-[#C0CCC6] hover:border-white/30 hover:text-[#F1F5F3]"
            >
              <span>
                BERIKUTNYA: {nextDominion.romanIndex}. {nextDominion.name}
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </Layout>
  );
}
