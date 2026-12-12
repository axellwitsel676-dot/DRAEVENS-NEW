import { Layout } from '../components/Layout';
import { EditingCoverBuilder } from '../components/EditingCoverBuilder';
import { usePageMeta } from '../hooks/usePageMeta';

export function EditingCoverPage() {
  usePageMeta(
    "EDITING COVER — DRAEVEN'S ENTERTAINMENT",
    'Buat dan unduh template overlay thumbnail video RVN cover (PNG transparan untuk ditempel video MV di aplikasi editing).'
  );

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6">
        <section className="rounded-2xl border border-white/10 bg-[#141C19] p-6 sm:p-8">
          <p className="text-xs font-mono tracking-[0.22em] text-[#5CD69C]">
            RVN VIDEO OVERLAY STUDIO
          </p>
          <h1 className="mt-2 font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#F1F5F3]">
            EDITING COVER TEMPLATE
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#C0CCC6]">
            Rancang bingkai overlay untuk thumbnail dan video RVN cover dalam berbagai ukuran
            (16:9, 4:3, 1:1, 3:4, 9:16). Foto sebelah kiri menampilkan Face Claim milikmu,
            sedangkan kotak kanan sengaja dibiarkan transparan agar video MV dapat langsung
            ditempel di APK editing video.
          </p>
        </section>

        <EditingCoverBuilder />
      </div>
    </Layout>
  );
}
