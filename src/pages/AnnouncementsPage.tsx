import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  LogIn,
  Megaphone,
  Pin,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { ResolvedMediaImage } from '../components/ResolvedMediaImage';
import { usePageMeta } from '../hooks/usePageMeta';
import { useSound } from '../audio/SoundContext';
import { useFirebaseSession } from '../firebase/FirebaseContext';
import {
  createAnnouncement,
  deleteAnnouncement,
  fetchAllAnnouncementsForAdmin,
  fetchPublicAnnouncements,
  updateAnnouncement,
  uploadPublicImageFile,
  type AnnouncementCategory,
  type AnnouncementRecord,
} from '../firebase/chronicleService';

const CATEGORY_META: Record<
  AnnouncementCategory,
  { label: string; colorClass: string; borderClass: string }
> = {
  audition: {
    label: 'Audisi & Seleksi',
    colorClass: 'text-[#5CD69C]',
    borderClass: 'border-[#248057]/45',
  },
  schedule: {
    label: 'Debut & Jadwal',
    colorClass: 'text-[#F1F5F3]',
    borderClass: 'border-[#C0CCC6]/25',
  },
  lore: {
    label: 'Lore & Sistem',
    colorClass: 'text-[#C0CCC6]',
    borderClass: 'border-[#C0CCC6]/20',
  },
  urgent: {
    label: 'Penting / Mendesak',
    colorClass: 'text-amber-300',
    borderClass: 'border-amber-400/50',
  },
};

function formatDateId(ms: number): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return 'Baru saja';
  }
}

export function AnnouncementsPage() {
  usePageMeta(
    "PENGUMUMAN RESMI — DRAEVEN'S ENTERTAINMENT",
    'Buletin resmi pengumuman audisi, jadwal debut, pembaruan lore, dan informasi agensi DRAEVEN’S ENTERTAINMENT.'
  );

  const { playClick, playLock } = useSound();
  const { user, isAdmin } = useFirebaseSession();

  const [items, setItems] = useState<AnnouncementRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<'all' | AnnouncementCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Admin Composer States
  const [showComposer, setShowComposer] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('audition');
  const [authorLabel, setAuthorLabel] = useState("Manajemen DRAEVEN'S");
  const [body, setBody] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [actionLabel, setActionLabel] = useState('');
  const [actionUrl, setActionUrl] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    try {
      const list = isAdmin
        ? await fetchAllAnnouncementsForAdmin(50)
        : await fetchPublicAnnouncements(25);
      setItems(list);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadAnnouncements();
  }, [loadAnnouncements]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('audition');
    setAuthorLabel("Manajemen DRAEVEN'S");
    setBody('');
    setImageUrl('');
    setActionLabel('');
    setActionUrl('');
    setIsPinned(false);
    setIsPublished(true);
  };

  const handleOpenEdit = (item: AnnouncementRecord) => {
    playClick();
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setAuthorLabel(item.authorLabel || "Manajemen DRAEVEN'S");
    setBody(item.body);
    setImageUrl(item.imageUrl || '');
    setActionLabel(item.actionLabel);
    setActionUrl(item.actionUrl);
    setIsPinned(item.isPinned);
    setIsPublished(item.isPublished);
    setShowComposer(true);
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUploadImage = async (file: File | undefined) => {
    if (!file || !user || !isAdmin || uploadingImage) return;
    setUploadingImage(true);
    setFeedback(null);
    try {
      const uri = await uploadPublicImageFile(user, file);
      setImageUrl(uri);
      setFeedback({ type: 'ok', text: 'Gambar pengumuman berhasil diunggah.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengunggah gambar pengumuman.',
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin || submitting || uploadingImage) return;

    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    const cleanAuthor = authorLabel.trim() || "Manajemen DRAEVEN'S";
    const cleanUrl = actionUrl.trim();
    const cleanImageUrl = imageUrl.trim();

    if (cleanTitle.length < 3) {
      setFeedback({ type: 'err', text: 'Judul pengumuman minimal 3 karakter.' });
      return;
    }
    if (cleanBody.length < 8) {
      setFeedback({ type: 'err', text: 'Isi pengumuman minimal 8 karakter.' });
      return;
    }
    if (
      cleanImageUrl &&
      !cleanImageUrl.startsWith('https://') &&
      !cleanImageUrl.startsWith('publicblob://')
    ) {
      setFeedback({
        type: 'err',
        text: 'Tautan gambar harus diawali "https://" atau diunggah langsung.',
      });
      return;
    }
    if (cleanUrl && !/^(\/[a-zA-Z0-9\-_/?=&]+|https:\/\/.+)$/.test(cleanUrl)) {
      setFeedback({
        type: 'err',
        text: 'Tautan tombol harus diawali "/" (rute internal seperti /pendaftaran) atau "https://".',
      });
      return;
    }

    playLock();
    setSubmitting(true);
    setFeedback(null);

    try {
      const payload = {
        title: cleanTitle,
        body: cleanBody,
        category,
        authorLabel: cleanAuthor,
        imageUrl: cleanImageUrl,
        actionLabel: actionLabel.trim(),
        actionUrl: cleanUrl,
        isPinned,
        isPublished,
      };

      if (editingId) {
        await updateAnnouncement(editingId, payload);
        setFeedback({ type: 'ok', text: `Pengumuman "${cleanTitle}" berhasil diperbarui.` });
      } else {
        await createAnnouncement(user, payload);
        setFeedback({
          type: 'ok',
          text: isPublished
            ? `Pengumuman "${cleanTitle}" resmi diterbitkan ke semua pengunjung.`
            : `Draf pengumuman "${cleanTitle}" disimpan (belum dipublikasikan).`,
        });
      }

      resetForm();
      setShowComposer(false);
      await loadAnnouncements();
    } catch {
      setFeedback({
        type: 'err',
        text: 'Gagal menyimpan pengumuman. Pastikan kamu masuk dengan akun Google admin.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickToggle = async (
    item: AnnouncementRecord,
    patch: Partial<Pick<AnnouncementRecord, 'isPinned' | 'isPublished'>>
  ) => {
    if (!isAdmin || busyId) return;
    playClick();
    setBusyId(item.id);
    setFeedback(null);
    try {
      await updateAnnouncement(item.id, {
        title: item.title,
        body: item.body,
        category: item.category,
        authorLabel: item.authorLabel,
        imageUrl: item.imageUrl,
        actionLabel: item.actionLabel,
        actionUrl: item.actionUrl,
        isPinned: patch.isPinned ?? item.isPinned,
        isPublished: patch.isPublished ?? item.isPublished,
      });
      await loadAnnouncements();
    } catch {
      setFeedback({ type: 'err', text: `Gagal memperbarui status "${item.title}".` });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: AnnouncementRecord) => {
    if (!isAdmin || busyId) return;
    playClick();
    setBusyId(item.id);
    setFeedback(null);
    try {
      await deleteAnnouncement(item.id);
      setConfirmDeleteId(null);
      setFeedback({ type: 'ok', text: `Pengumuman "${item.title}" dihapus.` });
      await loadAnnouncements();
    } catch {
      setFeedback({ type: 'err', text: `Gagal menghapus pengumuman "${item.title}".` });
    } finally {
      setBusyId(null);
    }
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        item.authorLabel.toLowerCase().includes(q)
      );
    });
  }, [items, categoryFilter, searchQuery]);

  return (
    <Layout hideFooterKeepers>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
        {/* Header Section */}
        <section className="rounded-2xl border border-[#C0CCC6]/20 bg-gradient-to-b from-[#14251E]/60 via-[#141C19] to-[#0F1613] p-6 sm:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.2em] text-[#5CD69C]">
              <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>BULETIN RESMI · DRAEVEN’S ENTERTAINMENT</span>
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#F1F5F3] text-balance">
              Papan Pengumuman Resmi
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-[#C0CCC6]/90">
              Informasi resmi hasil seleksi audisi, jadwal debut unit, pembaruan fitur dimensi, dan
              pengumuman penting dari pengelola agensi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isAdmin ? (
              <button
                type="button"
                onClick={() => {
                  playClick();
                  if (showComposer) {
                    resetForm();
                    setShowComposer(false);
                  } else {
                    resetForm();
                    setShowComposer(true);
                  }
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#5CD69C]/70 bg-[#1D6B48] px-5 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#F1F5F3] hover:bg-[#248057] whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{showComposer ? 'Tutup Editor Pengumuman' : 'Buat Pengumuman Baru'}</span>
              </button>
            ) : !user ? (
              <Link
                to="/akun"
                onClick={() => playClick()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 text-xs font-mono text-[#C0CCC6] hover:border-[#248057] hover:text-[#F1F5F3] whitespace-nowrap shrink-0"
              >
                <LogIn className="h-3.5 w-3.5 text-[#5CD69C]" aria-hidden="true" />
                <span>Masuk Admin</span>
              </Link>
            ) : null}

            <button
              type="button"
              disabled={loading}
              onClick={() => {
                playClick();
                void loadAnnouncements();
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 text-xs font-mono text-[#F1F5F3] hover:border-[#248057] whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#5CD69C]' : ''}`} />
              <span>Muat Ulang</span>
            </button>
          </div>
        </section>

        {/* Admin Mode Indicator */}
        {isAdmin && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#5CD69C]/35 bg-[#101714] px-5 py-3.5 text-xs">
            <div className="flex items-center gap-2 text-[#5CD69C]">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Mode Admin Aktif: Kamu dapat menerbitkan, menyematkan (pin), menyembunyikan draf,
                dan menghapus pengumuman secara langsung.
              </span>
            </div>
            <Link
              to="/pendaftaran?tab=admin"
              onClick={() => playClick()}
              className="font-mono text-[#F1F5F3] hover:text-[#5CD69C] whitespace-nowrap shrink-0"
            >
              Buka Konsol Seleksi Audisi →
            </Link>
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs ${
              feedback.type === 'ok'
                ? 'border-[#5CD69C]/45 bg-[#14251E]/60 text-[#5CD69C]'
                : 'border-rose-400/45 bg-rose-950/30 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Admin Announcement Composer */}
        {isAdmin && showComposer && (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="rounded-2xl border border-[#5CD69C]/50 bg-[#141C19] p-6 sm:p-8 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C0CCC6]/12 pb-4">
              <div>
                <p className="text-xs font-mono tracking-[0.16em] text-[#5CD69C]">
                  EDITOR PENGUMUMAN ADMIN
                </p>
                <h2 className="mt-1 font-serif text-3xl text-[#F1F5F3]">
                  {editingId ? 'Edit Pengumuman Resmi' : 'Terbitkan Pengumuman Baru'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowComposer(false);
                }}
                className="rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 text-xs text-[#C0CCC6] hover:text-[#F1F5F3]"
              >
                Batal
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="md:col-span-2 block space-y-1.5">
                <span className="block text-xs font-mono text-[#C0CCC6]">
                  JUDUL PENGUMUMAN *
                </span>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Pengumuman Lolos Audisi Gelombang 1 & Jadwal Debut"
                  className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2.5 text-sm text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-xs font-mono text-[#C0CCC6]">KATEGORI *</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
                  className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2.5 text-sm text-[#F1F5F3] focus:border-[#248057] focus:outline-none"
                >
                  <option value="audition">Audisi &amp; Seleksi</option>
                  <option value="schedule">Debut &amp; Jadwal</option>
                  <option value="lore">Lore &amp; Sistem</option>
                  <option value="urgent">Penting / Mendesak</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="block text-xs font-mono text-[#C0CCC6]">ISI PENGUMUMAN *</span>
              <textarea
                required
                rows={5}
                maxLength={1200}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Tulis informasi lengkap, daftar nama trainee yang lolos, jadwal briefing, atau panduan terbaru..."
                className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2.5 text-sm text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
              />
            </label>

            {/* Image Upload or External Link */}
            <div className="rounded-xl border border-[#C0CCC6]/15 bg-[#0F1613] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#5CD69C]">
                  <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>GAMBAR / POSTER PENGUMUMAN (OPSIONAL)</span>
                </span>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setImageUrl('');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-mono text-rose-300 hover:text-rose-200"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Hapus Gambar</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                <input
                  type="text"
                  maxLength={400}
                  value={imageUrl.startsWith('publicblob://') ? '' : imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder={
                    imageUrl.startsWith('publicblob://')
                      ? 'Gambar terunggah langsung dari perangkat (siap diterbitkan)'
                      : 'Tempel link gambar https://... atau unggah file di kanan'
                  }
                  className="md:col-span-8 w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3.5 py-2.5 text-xs text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
                />

                <label className="md:col-span-4 inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#248057]/70 bg-[#14251E] px-4 py-2 text-xs font-medium text-[#5CD69C] hover:bg-[#1D6B48] hover:text-white transition-colors">
                  {uploadingImage ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>{uploadingImage ? 'Mengunggah...' : 'Unggah Gambar'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingImage}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      void handleUploadImage(file);
                    }}
                    className="sr-only"
                  />
                </label>
              </div>

              {imageUrl && (
                <div className="overflow-hidden rounded-xl border border-[#C0CCC6]/15 bg-[#141C19]">
                  <ResolvedMediaImage
                    src={imageUrl}
                    alt="Pratinjau gambar pengumuman"
                    className="max-h-64 w-full object-cover"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="block space-y-1.5">
                <span className="block text-xs font-mono text-[#C0CCC6]">PENGIRIM / PENANDA</span>
                <input
                  type="text"
                  maxLength={48}
                  value={authorLabel}
                  onChange={(e) => setAuthorLabel(e.target.value)}
                  placeholder="Manajemen DRAEVEN'S"
                  className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2.5 text-xs text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-xs font-mono text-[#C0CCC6]">
                  TEKS TOMBOL TAUTAN (OPSIONAL)
                </span>
                <input
                  type="text"
                  maxLength={40}
                  value={actionLabel}
                  onChange={(e) => setActionLabel(e.target.value)}
                  placeholder="Mis. Cek Status Pendaftaran"
                  className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2.5 text-xs text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-xs font-mono text-[#C0CCC6]">
                  TUJUAN TAUTAN (OPSIONAL)
                </span>
                <input
                  type="text"
                  maxLength={200}
                  value={actionUrl}
                  onChange={(e) => setActionUrl(e.target.value)}
                  placeholder="/pendaftaran atau https://..."
                  className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2.5 text-xs text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#C0CCC6]/12 pt-4">
              <div className="flex flex-wrap items-center gap-6 text-xs text-[#F1F5F3]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="h-4 w-4 accent-[#248057]"
                  />
                  <span>Sematkan di paling atas (Pin)</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="h-4 w-4 accent-[#248057]"
                  />
                  <span>Publikasikan sekarang</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#5CD69C]/70 bg-[#1D6B48] px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#F1F5F3] hover:bg-[#248057] disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-[#5CD69C]" />
                )}
                <span>
                  {submitting
                    ? 'MENYIMPAN...'
                    : editingId
                    ? 'SIMPAN PERUBAHAN'
                    : 'TERBITKAN PENGUMUMAN'}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* Filter & Search Bar */}
        <section className="rounded-2xl border border-[#C0CCC6]/18 bg-[#141C19] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#C0CCC6]/12 pb-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'audition', label: 'Audisi & Seleksi' },
                  { id: 'schedule', label: 'Debut & Jadwal' },
                  { id: 'lore', label: 'Lore & Sistem' },
                  { id: 'urgent', label: 'Penting' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playClick();
                    setCategoryFilter(tab.id);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === tab.id
                      ? 'border-[#248057] bg-[#14251E] text-[#F1F5F3]'
                      : 'border-[#C0CCC6]/15 bg-[#0F1613] text-[#C0CCC6]/80 hover:text-[#F1F5F3]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari pengumuman..."
              aria-label="Cari pengumuman"
              className="w-full lg:w-64 rounded-xl border border-[#C0CCC6]/20 bg-[#0F1613] px-3.5 py-2 text-xs text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
            />
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 gap-2.5 text-xs font-mono text-[#8A9991]">
              <Loader2 className="h-4 w-4 animate-spin text-[#5CD69C]" />
              <span>MEMUAT PENGUMUMAN RESMI...</span>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <Bell className="mx-auto h-7 w-7 text-[#8A9991]" aria-hidden="true" />
              <p className="font-serif text-2xl text-[#F1F5F3]">Belum Ada Pengumuman Terbaru</p>
              <p className="text-xs text-[#8A9991]">
                Pengumuman resmi dari pengelola DRAEVEN’S akan tampil di sini segera setelah
                diterbitkan.
              </p>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowComposer(true);
                  }}
                  className="mt-2 inline-flex items-center gap-2 rounded-xl border border-[#248057] bg-[#1D6B48] px-5 py-2.5 text-xs font-medium text-[#F1F5F3] hover:bg-[#248057]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Buat Pengumuman Pertama</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredItems.map((item) => {
                const cat = CATEGORY_META[item.category];
                const busyRow = busyId === item.id;
                const isInternalUrl = item.actionUrl.startsWith('/');

                return (
                  <article
                    key={item.id}
                    className={`rounded-xl border bg-[#0F1613] p-5 sm:p-6 space-y-3.5 ${
                      item.isPinned ? 'border-[#5CD69C]/45' : cat.borderClass
                    }`}
                  >
                    {/* Metadata strip (no pill clutter) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C0CCC6]/10 pb-3 text-[11px] font-mono">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={cat.colorClass}>{cat.label}</span>
                        {item.isPinned && (
                          <>
                            <span className="text-[#8A9991]" aria-hidden="true">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1 text-[#5CD69C]">
                              <Pin className="h-3 w-3" aria-hidden="true" />
                              DISEMATKAN
                            </span>
                          </>
                        )}
                        {!item.isPublished && (
                          <>
                            <span className="text-[#8A9991]" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-amber-300">DRAF TERSEMBUNYI</span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[#8A9991] tabular-nums">
                        <span>{item.authorLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateId(item.updatedAtMs)}</span>
                      </div>
                    </div>

                    <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#F1F5F3]">
                      {item.title}
                    </h2>

                    {item.imageUrl && (
                      <div className="overflow-hidden rounded-xl border border-[#C0CCC6]/15 bg-[#141C19]">
                        <ResolvedMediaImage
                          src={item.imageUrl}
                          alt={`Lampiran visual ${item.title}`}
                          className="w-full max-h-[380px] object-cover"
                        />
                      </div>
                    )}

                    <p className="text-sm sm:text-base leading-relaxed text-[#F1F5F3]/88 whitespace-pre-line">
                      {item.body}
                    </p>

                    {item.actionUrl && item.actionLabel && (
                      <div className="pt-1">
                        {isInternalUrl ? (
                          <Link
                            to={item.actionUrl}
                            onClick={() => playClick()}
                            className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wider text-[#5CD69C] hover:text-white"
                          >
                            <span>{item.actionLabel}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        ) : (
                          <a
                            href={item.actionUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => playClick()}
                            className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wider text-[#5CD69C] hover:text-white"
                          >
                            <span>{item.actionLabel}</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    )}

                    {/* Admin Controls */}
                    {isAdmin && (
                      <div className="border-t border-[#C0CCC6]/10 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={busyRow}
                            onClick={() => handleOpenEdit(item)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C0CCC6]/20 bg-[#141C19] px-3 py-1.5 text-[#F1F5F3] hover:border-[#248057]"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            disabled={busyRow}
                            onClick={() =>
                              void handleQuickToggle(item, { isPinned: !item.isPinned })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C0CCC6]/20 bg-[#141C19] px-3 py-1.5 text-[#C0CCC6] hover:text-[#5CD69C]"
                          >
                            <Pin className="h-3 w-3" />
                            <span>{item.isPinned ? 'Lepas Pin' : 'Sematkan'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={busyRow}
                            onClick={() =>
                              void handleQuickToggle(item, { isPublished: !item.isPublished })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C0CCC6]/20 bg-[#141C19] px-3 py-1.5 text-[#C0CCC6] hover:text-[#F1F5F3]"
                          >
                            {item.isPublished ? (
                              <>
                                <EyeOff className="h-3 w-3" />
                                <span>Sembunyikan</span>
                              </>
                            ) : (
                              <>
                                <Eye className="h-3 w-3 text-[#5CD69C]" />
                                <span>Publikasikan</span>
                              </>
                            )}
                          </button>
                        </div>

                        {confirmDeleteId === item.id ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyRow}
                              onClick={() => void handleDelete(item)}
                              className="rounded-lg border border-rose-400/50 bg-rose-950/40 px-3 py-1.5 text-rose-200 hover:bg-rose-900/50"
                            >
                              Konfirmasi Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1.5 text-[#8A9991] hover:text-[#F1F5F3]"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[#8A9991] hover:text-rose-300"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
