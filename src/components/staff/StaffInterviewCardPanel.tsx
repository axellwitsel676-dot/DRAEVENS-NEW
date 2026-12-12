import { useEffect, useState, type ChangeEvent } from 'react';
import { Check, ClipboardCopy, Download, IdCard, ImagePlus, Loader2, Sparkles, X } from 'lucide-react';
import { useSound } from '../../audio/SoundContext';
import type { AuditionApplicationRecord } from '../../firebase/chronicleService';
import { parseStaffDivisionChoice } from '../../data/staffDivisions';
import { renderStaffInterviewCard1to1 } from './staffInterviewCardRenderer';

interface StaffInterviewCardPanelProps {
  application: AuditionApplicationRecord;
}

export function StaffInterviewCardPanel({ application }: StaffInterviewCardPanelProps) {
  const { playClick, playLock } = useSound();
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [cardDataUrl, setCardDataUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(true);
  const [copiedIntro, setCopiedIntro] = useState(false);

  const parsed = parseStaffDivisionChoice(application.divisionChoice || '');
  const divisionDisplay = parsed.division
    ? `${parsed.division.code} — ${parsed.division.shortTitle}`
    : application.divisionChoice || 'Staff DRAEVEN’S';
  const positionDisplay = parsed.position || application.divisionChoice || 'Staff Kandidat';

  useEffect(() => {
    let active = true;
    setRendering(true);
    void renderStaffInterviewCard1to1({
      ownerId: application.ownerId,
      realName: application.realName,
      birthLine: application.birthLine,
      faceClaim: application.faceClaim,
      divisionChoice: application.divisionChoice,
      hasSubmittedSample: application.hasSubmittedSample,
      attachedCallName: application.attachedCallName,
      createdAtMs: application.createdAtMs,
      photoDataUrl,
    })
      .then((url) => {
        if (active) setCardDataUrl(url);
      })
      .catch(() => {
        if (active) setCardDataUrl(null);
      })
      .finally(() => {
        if (active) setRendering(false);
      });

    return () => {
      active = false;
    };
  }, [
    application.ownerId,
    application.realName,
    application.birthLine,
    application.faceClaim,
    application.divisionChoice,
    application.hasSubmittedSample,
    application.attachedCallName,
    application.createdAtMs,
    photoDataUrl,
  ]);

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        playLock();
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDownloadCard = () => {
    if (!cardDataUrl) return;
    playLock();
    const safeName = (application.realName || 'staff')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const link = document.createElement('a');
    link.href = cardDataUrl;
    link.download = `kartu-wawancara-staff-${safeName || 'draeven'}-1x1.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyIntro = async () => {
    playClick();
    const lines = [
      'Halo Kak/Admin DRAEVEN’S, izin memperkenalkan diri untuk wawancara calon Staff:',
      `Nama : ${application.realName}`,
      `Line : ${application.birthLine}`,
      `Divisi : ${divisionDisplay}`,
      `Posisi : ${positionDisplay}`,
      application.faceClaim ? `Face Claim : ${application.faceClaim}` : null,
      'Berikut saya lampirkan Kartu Identitas Sementara (1:1). Terima kasih!',
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedIntro(true);
      window.setTimeout(() => setCopiedIntro(false), 2600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section
      aria-label="Kartu Identitas Sementara Wawancara Staff"
      className="rounded-2xl border border-[#5CD69C]/35 bg-[#111916] p-5 sm:p-7 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#5CD69C]">
            <IdCard className="h-4 w-4" aria-hidden="true" />
            <span>Kartu Identitas Sementara · Ukuran 1:1</span>
          </p>
          <h3 className="font-serif text-2xl sm:text-3xl font-medium text-[#F1F5F3]">
            Kartu Wawancara Calon Staff (Pre-GC)
          </h3>
          <p className="text-xs sm:text-sm text-[#C0CCC6]">
            Unduh kartu persegi (1:1) ini terlebih dahulu sebelum masuk ke Grup Base untuk sesi
            wawancara Staff.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 self-start rounded-lg bg-[#1D6B48]/30 border border-[#5CD69C]/35 px-3 py-1.5 text-xs font-mono text-[#5CD69C] whitespace-nowrap shrink-0">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>1080 × 1080 PX</span>
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Live 1:1 Preview */}
        <div className="lg:col-span-6 flex justify-center">
          <div className="relative aspect-square w-full max-w-[380px] overflow-hidden rounded-2xl border border-white/15 bg-[#0C1110] shadow-xl">
            {rendering || !cardDataUrl ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-xs text-[#8A9991]">
                <Loader2 className="h-6 w-6 animate-spin text-[#5CD69C]" />
                <span>Menyiapkan kartu 1:1...</span>
              </div>
            ) : (
              <img
                src={cardDataUrl}
                alt={`Kartu Identitas Sementara Staff ${application.realName}`}
                className="h-full w-full object-contain"
              />
            )}
          </div>
        </div>

        {/* Controls & Interview Checklist */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-xl border border-white/10 bg-[#141C19] p-4 space-y-2 text-xs sm:text-sm">
            <p className="font-semibold text-[#F1F5F3]">Panduan Sebelum Masuk GC:</p>
            <ol className="space-y-1.5 text-[#C0CCC6] list-decimal list-inside">
              <li>
                Tambahkan foto / Face Claim (opsional) jika ingin tampil di sisi kiri kartu.
              </li>
              <li>
                Tekan <strong className="text-white">Unduh Kartu (1:1 .PNG)</strong> di bawah ini.
              </li>
              <li>
                Masuk ke <strong className="text-[#5CD69C]">Grup Base DRAEVEN’S</strong> lalu kirim
                kartu ini beserta salam perkenalan untuk wawancara Staff.
              </li>
            </ol>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-[#141C19] px-4 py-2 text-xs font-medium text-[#F1F5F3] hover:border-[#5CD69C]/50">
              <ImagePlus className="h-4 w-4 text-[#5CD69C]" aria-hidden="true" />
              <span>{photoDataUrl ? 'Ganti Foto Kartu' : 'Pasang Foto (Opsional)'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="sr-only"
              />
            </label>

            {photoDataUrl && (
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setPhotoDataUrl(null);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/10 bg-[#0F1613] px-3 py-2 text-xs text-[#C0CCC6] hover:text-rose-300"
              >
                <X className="h-3.5 w-3.5" />
                <span>Pakai Logo Default</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              disabled={!cardDataUrl || rendering}
              onClick={handleDownloadCard}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#1D6B48] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#248057] disabled:opacity-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Unduh Kartu (1:1 .PNG)</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyIntro()}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#141C19] px-5 py-3 text-xs font-medium text-[#F1F5F3] transition-colors hover:border-[#5CD69C]/50"
            >
              {copiedIntro ? (
                <Check className="h-4 w-4 text-[#5CD69C]" aria-hidden="true" />
              ) : (
                <ClipboardCopy className="h-4 w-4 text-[#5CD69C]" aria-hidden="true" />
              )}
              <span>{copiedIntro ? 'Teks Perkenalan Disalin' : 'Salin Teks Perkenalan GC'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
