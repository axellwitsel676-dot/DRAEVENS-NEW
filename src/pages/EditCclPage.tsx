import { Layout } from '../components/Layout';
import { CclEditorStudio } from '../components/CclEditorStudio';
import { usePageMeta } from '../hooks/usePageMeta';

export function EditCclPage() {
  usePageMeta(
    "EDIT CCL — DRAEVEN'S ENTERTAINMENT",
    'Studio pembuat Thumbnail CCL dan Frame Kosongan Lirik (1-24 member, edit warna & HD foto, gradasi dominan, impor font, dan watermark permanen DRAEVEN).'
  );

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6">
        <section className="rounded-2xl border border-white/10 bg-[#141C19] p-6 sm:p-8">
          <p className="text-xs font-mono tracking-[0.22em] text-[#5CD69C]">
            COLOR CODED LYRICS STUDIO
          </p>
          <h1 className="mt-2 font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#F1F5F3]">
            EDIT CCL GENERATOR
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#C0CCC6]">
            Buat dua jenis aset Color Coded Lyrics sekaligus: <strong>Gambar 1 (Thumbnail CCL)</strong>{' '}
            dengan judul kustom dan impor font sendiri, serta <strong>Gambar 2 (Frame Kosongan Lirik)</strong>{' '}
            dengan gradasi dominan, kapasitas 1–24 member, dan sorotan B&amp;W/warna siap edit di APK video.
          </p>
        </section>

        <CclEditorStudio />
      </div>
    </Layout>
  );
}
