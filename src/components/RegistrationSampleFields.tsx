import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AudioLines,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  Mic,
  Square,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { useSound } from '../audio/SoundContext';
import type {
  AuditionPathway,
  SampleCategory,
  SampleVisibility,
} from '../firebase/chronicleService';
import type { StaffDivisionSpec } from '../data/staffDivisions';

export const SAMPLE_CATEGORY_OPTIONS: Array<{
  id: SampleCategory;
  pathway: AuditionPathway;
  group?: 'music-prod' | 'digital-media';
  label: string;
  hint: string;
}> = [
  {
    id: 'trainee-vocal',
    pathway: 'trainee',
    label: 'Trainee · Vocal',
    hint: 'Rekaman suara nyanyian RVN, vokal utama, high note, atau harmoni',
  },
  {
    id: 'trainee-rap',
    pathway: 'trainee',
    label: 'Trainee · Rap',
    hint: 'Demo rap verse, flow cepat, ritme, atau ad-libs RVN',
  },
  {
    id: 'staff-other',
    pathway: 'staff',
    group: 'music-prod',
    label: 'Produksi Lagu / Arranger / Coach',
    hint: 'Demo instrumen/beat, hasil mixing lagu, aransemen, atau contoh panduan vokal & rap',
  },
  {
    id: 'staff-editor-video',
    pathway: 'staff',
    group: 'digital-media',
    label: 'Video Editor',
    hint: 'Video edit TikTok/Reels, transisi, teaser, MVL, atau cover video RVN',
  },
  {
    id: 'staff-editor-poster',
    pathway: 'staff',
    group: 'digital-media',
    label: 'Poster Designer',
    hint: 'Desain poster debut, flyer event, atau visual promosi agensi',
  },
  {
    id: 'staff-editor-cover',
    pathway: 'staff',
    group: 'digital-media',
    label: 'Graphic Designer',
    hint: 'Desain grafis, cover artwork, feed branding, atau identitas visual',
  },
  {
    id: 'staff-editor-event',
    pathway: 'staff',
    group: 'digital-media',
    label: 'Editor Event',
    hint: 'Desain kebutuhan event agensi, pengumuman, dan konten acara',
  },
  {
    id: 'staff-editor-ccl',
    pathway: 'staff',
    group: 'digital-media',
    label: 'Editor CCL',
    hint: 'Color Coded Lyrics, line distribution, atau typography lyric',
  },
  {
    id: 'staff-editor-mvl',
    pathway: 'staff',
    group: 'digital-media',
    label: 'Editor MVL',
    hint: 'Music Video Lyric & thumbnail/visual MVL agensi',
  },
  {
    id: 'staff-editor-all',
    pathway: 'staff',
    group: 'digital-media',
    label: 'All Rounder Editor',
    hint: 'Menguasai lebih dari satu bidang (Poster, Video, Grafis, CCL, MVL)',
  },
];

const EDITOR_TOOL_PRESETS = [
  'Editing App DRAEVEN',
  'CapCut',
  'Alight Motion',
  'Photoshop',
  'Canva',
  'Premiere Pro / AE',
];

const MUSIC_PROD_TOOL_PRESETS = [
  'FL Studio',
  'BandLab',
  'GarageBand / Logic',
  'Audacity / Reaper',
  'Studio Vokal RVN',
];

const TRAINEE_TOOL_PRESETS = [
  'Studio Vokal RVN',
  'BandLab',
  'FL Studio / Audacity',
  'Rekam Langsung HP',
];

export interface RegistrationSampleFieldsProps {
  pathway: AuditionPathway;
  staffDivisionId?: StaffDivisionSpec['id'] | null;
  category: SampleCategory;
  onCategoryChange: (next: SampleCategory) => void;
  title: string;
  onTitleChange: (next: string) => void;
  toolsUsed: string;
  onToolsUsedChange: (next: string) => void;
  description: string;
  onDescriptionChange: (next: string) => void;
  externalUrl: string;
  onExternalUrlChange: (next: string) => void;
  visibility: SampleVisibility;
  onVisibilityChange: (next: SampleVisibility) => void;
  selectedFile: File | Blob | null;
  selectedFileName: string;
  localPreviewUrl: string | null;
  localPreviewKind: 'audio' | 'image' | 'video' | null;
  onFileSelected: (
    file: File | Blob,
    fileName: string,
    mime: string,
    kind: 'audio' | 'image' | 'video'
  ) => void;
  onClearMedia: () => void;
  existingSamplesCount?: number;
  required?: boolean;
}

export function RegistrationSampleFields({
  pathway,
  staffDivisionId = null,
  category,
  onCategoryChange,
  title,
  onTitleChange,
  toolsUsed,
  onToolsUsedChange,
  description,
  onDescriptionChange,
  externalUrl,
  onExternalUrlChange,
  visibility,
  onVisibilityChange,
  selectedFile,
  selectedFileName,
  localPreviewUrl,
  localPreviewKind,
  onFileSelected,
  onClearMedia,
  existingSamplesCount = 0,
  required = true,
}: RegistrationSampleFieldsProps) {
  const { playClick, playLock, playGateOpen } = useSound();

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (recordIntervalRef.current) window.clearInterval(recordIntervalRef.current);
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const isMusicProd = staffDivisionId === 'div-02' || category === 'staff-other';
  const allowVoiceRecording = pathway === 'trainee' || isMusicProd;

  const filteredCategories = useMemo(() => {
    if (pathway === 'trainee') {
      return SAMPLE_CATEGORY_OPTIONS.filter((opt) => opt.pathway === 'trainee');
    }
    if (staffDivisionId === 'div-02') {
      return SAMPLE_CATEGORY_OPTIONS.filter((opt) => opt.group === 'music-prod');
    }
    if (staffDivisionId === 'div-03') {
      return SAMPLE_CATEGORY_OPTIONS.filter((opt) => opt.group === 'digital-media');
    }
    return SAMPLE_CATEGORY_OPTIONS.filter((opt) => opt.pathway === 'staff');
  }, [pathway, staffDivisionId]);

  const toolPresets =
    pathway === 'trainee'
      ? TRAINEE_TOOL_PRESETS
      : isMusicProd
      ? MUSIC_PROD_TOOL_PRESETS
      : EDITOR_TOOL_PRESETS;

  const handleFilePicked = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMediaError(null);

    if (file.size > 20 * 1024 * 1024) {
      setMediaError(
        'Ukuran file maksimal 20 MB. Kompres media atau tempel tautan Google Drive / TikTok.'
      );
      return;
    }

    const rawMime = (file.type || '').split(';')[0].trim().toLowerCase();
    const ext = file.name.includes('.') ? file.name.split('.').pop()?.toLowerCase() || '' : '';

    let mime = rawMime && rawMime !== 'application/octet-stream' ? rawMime : '';
    let kind: 'audio' | 'image' | 'video' | null = null;

    if (mime.startsWith('audio/')) kind = 'audio';
    else if (mime.startsWith('image/')) kind = 'image';
    else if (mime.startsWith('video/')) kind = 'video';

    if (!kind) {
      const extLookup: Record<string, { mime: string; kind: 'audio' | 'image' | 'video' }> = {
        mp3: { mime: 'audio/mpeg', kind: 'audio' },
        wav: { mime: 'audio/wav', kind: 'audio' },
        m4a: { mime: 'audio/mp4', kind: 'audio' },
        aac: { mime: 'audio/aac', kind: 'audio' },
        ogg: { mime: 'audio/ogg', kind: 'audio' },
        opus: { mime: 'audio/ogg', kind: 'audio' },
        flac: { mime: 'audio/flac', kind: 'audio' },
        weba: { mime: 'audio/webm', kind: 'audio' },
        amr: { mime: 'audio/amr', kind: 'audio' },
        png: { mime: 'image/png', kind: 'image' },
        jpg: { mime: 'image/jpeg', kind: 'image' },
        jpeg: { mime: 'image/jpeg', kind: 'image' },
        webp: { mime: 'image/webp', kind: 'image' },
        gif: { mime: 'image/gif', kind: 'image' },
        heic: { mime: 'image/heic', kind: 'image' },
        heif: { mime: 'image/heif', kind: 'image' },
        mp4: { mime: 'video/mp4', kind: 'video' },
        webm: { mime: 'video/webm', kind: 'video' },
        mov: { mime: 'video/quicktime', kind: 'video' },
        mkv: { mime: 'video/x-matroska', kind: 'video' },
        '3gp': { mime: 'video/3gpp', kind: 'video' },
      };
      const matched = extLookup[ext];
      if (matched) {
        mime = matched.mime;
        kind = matched.kind;
      }
    }

    if (!kind || !mime) {
      setMediaError(
        'Format file tidak didukung. Pilih Audio (MP3/WAV/M4A/OGG), Gambar (PNG/JPG/WEBP), atau Video (MP4/MOV/WEBM).'
      );
      return;
    }

    onFileSelected(file, file.name, mime, kind);
    if (!title.trim()) {
      const base = file.name.replace(/\.[^.]+$/, '').trim().slice(0, 60);
      onTitleChange(base.length >= 3 ? base : 'Sample Karya DRAEVEN');
    }
    e.target.value = '';
    playLock();
  };

  const startDirectRecording = async () => {
    setMediaError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMediaError(
        'Browser ini tidak mendukung rekaman mic langsung. Gunakan Unggah File atau Tautan Drive.'
      );
      return;
    }
    try {
      playLock();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recordChunksRef.current = [];
      setRecordSeconds(0);

      if (recordIntervalRef.current) window.clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordChunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        if (recordIntervalRef.current) {
          window.clearInterval(recordIntervalRef.current);
          recordIntervalRef.current = null;
        }
        const mime = (recorder.mimeType || 'audio/webm').split(';')[0].trim().toLowerCase();
        const blob = new Blob(recordChunksRef.current, { type: mime });
        const safeMime = mime.startsWith('audio/') ? mime : 'audio/webm';
        onFileSelected(blob, `Rekaman-Sample-${Date.now()}.webm`, safeMime, 'audio');
        if (!title.trim()) {
          onTitleChange(isMusicProd ? 'Demo Produksi / Coaching Audio' : 'Rekaman Audisi Vokal RVN');
        }
        playGateOpen();
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      setMediaError('Akses mikrofon ditolak. Kamu tetap bisa unggah file audio atau tempel link Drive.');
    }
  };

  const stopDirectRecording = () => {
    playClick();
    setIsRecording(false);
    mediaRecorderRef.current?.stop();
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
  };

  const hasValidLink = /^https:\/\/.+$/.test(externalUrl.trim());
  const sampleReady = Boolean(selectedFile || hasValidLink || existingSamplesCount > 0);

  return (
    <div className="rounded-2xl border border-[#5CD69C]/35 bg-[#101714] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3.5">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#5CD69C]">
            {isMusicProd
              ? 'Upload Sample Divisi 02 · Music & Production'
              : pathway === 'staff'
              ? 'Upload Sample Divisi Editing / Visual'
              : 'Upload Sample Suara Trainee'}
          </p>
          <h3 className="font-serif text-2xl text-[#F1F5F3]">
            {isMusicProd
              ? 'Lampirkan Sample Produksi Musik atau Vokal Coach'
              : pathway === 'staff'
              ? 'Lampirkan Sample Karya Editing / Desain'
              : 'Lampirkan Sample Rekaman Vocal atau Rap'}
          </h3>
          <p className="text-xs text-[#C0CCC6]">
            {isMusicProd
              ? 'Unggah demo lagu/instrumen/beat (MP3/WAV/MP4), rekam langsung, atau tempel link Google Drive / BandLab / SoundCloud.'
              : pathway === 'staff'
              ? 'Unggah hasil video edit, poster, atau desain grafis (gambar/video) atau tempel tautan portofolio Drive/TikTok/YouTube.'
              : 'Rekam suaramu langsung, unggah file audio/video, atau tempel tautan Drive/TikTok/YouTube.'}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
            sampleReady ? 'text-[#5CD69C]' : 'text-amber-300'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>
            {selectedFile || hasValidLink
              ? 'Sample siap diunggah'
              : existingSamplesCount > 0
              ? `${existingSamplesCount} sample tersimpan`
              : required
              ? 'Belum ada sample'
              : 'Bisa menyusul'}
          </span>
        </span>
      </div>

      {/* Category Selection */}
      {filteredCategories.length > 1 && (
        <div className="space-y-2">
          <span className="block text-xs font-medium text-[#C0CCC6]">Jenis Sample Karya</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {filteredCategories.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  playClick();
                  onCategoryChange(opt.id);
                }}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  category === opt.id
                    ? 'border-[#5CD69C]/70 bg-[#182922] text-[#F1F5F3]'
                    : 'border-white/10 bg-[#141C19] text-[#C0CCC6] hover:border-white/25'
                }`}
              >
                <p className="text-xs font-semibold text-[#F1F5F3]">{opt.label}</p>
                <p className="mt-0.5 text-[11px] text-[#8A9991]">{opt.hint}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sample Title & Tools */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block space-y-1.5">
          <span className="block text-xs font-medium text-[#C0CCC6]">
            Judul Sample Karya {selectedFile || hasValidLink || required ? '*' : '(Opsional)'}
          </span>
          <input
            type="text"
            maxLength={100}
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder={
              isMusicProd
                ? 'Mis. Demo Beat / Arrangement / Vocal Guide'
                : pathway === 'staff'
                ? 'Mis. Edit Video Teaser / Poster Debut'
                : 'Mis. Cover RVN - Supernova (Reff)'
            }
            className="w-full rounded-xl border border-white/12 bg-[#141C19] px-3.5 py-2.5 text-sm text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#5CD69C]/60 focus:outline-none"
          />
        </label>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-[#C0CCC6]">
            {isMusicProd
              ? 'DAW / Perangkat Produksi'
              : pathway === 'staff'
              ? 'Aplikasi Edit yang Dipakai'
              : 'Media / Perangkat Rekam'}
          </span>
          <input
            type="text"
            maxLength={120}
            value={toolsUsed}
            onChange={(e) => onToolsUsedChange(e.target.value)}
            placeholder={
              isMusicProd
                ? 'FL Studio, BandLab, Audacity...'
                : pathway === 'staff'
                ? 'CapCut, Alight Motion, Photoshop...'
                : 'Studio Vokal RVN, BandLab, Mic HP...'
            }
            className="w-full rounded-xl border border-white/12 bg-[#141C19] px-3.5 py-2.5 text-sm text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#5CD69C]/60 focus:outline-none"
          />
          <div className="flex flex-wrap gap-1.5 pt-1">
            {toolPresets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  playClick();
                  onToolsUsedChange(
                    toolsUsed.includes(preset)
                      ? toolsUsed
                      : toolsUsed.trim()
                      ? `${toolsUsed.trim()}, ${preset}`
                      : preset
                  );
                }}
                className="rounded-lg border border-white/10 bg-[#141C19] px-2.5 py-1 text-[11px] text-[#C0CCC6] hover:border-[#5CD69C]/45 hover:text-[#5CD69C]"
              >
                + {preset}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* File Upload + Recorder OR External Link */}
      <div className="space-y-3 rounded-xl border border-white/10 bg-[#141C19] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#5CD69C]">
            Pilih File Media atau Tempel Link Sample
          </span>
          {selectedFile && (
            <button
              type="button"
              onClick={() => {
                playClick();
                onClearMedia();
              }}
              className="inline-flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200"
            >
              <X className="h-3.5 w-3.5" />
              <span>Hapus File</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#1D6B48] px-4 py-2 text-xs font-semibold text-white hover:bg-[#248057]">
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>
              {isMusicProd
                ? 'Upload Sample Musik / Audio / Video'
                : pathway === 'staff'
                ? 'Upload Sample Gambar / Video'
                : 'Upload File Audio / Video'}
            </span>
            <input
              type="file"
              accept="audio/*,image/*,video/*,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac,.weba,.png,.jpg,.jpeg,.webp,.gif,.mp4,.webm,.mov,.mkv"
              onChange={handleFilePicked}
              className="sr-only"
            />
          </label>

          {allowVoiceRecording && (
            <button
              type="button"
              onClick={() => (isRecording ? stopDirectRecording() : void startDirectRecording())}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-medium transition-colors ${
                isRecording
                  ? 'border-rose-400/75 bg-rose-950/60 text-rose-200 hover:bg-rose-900/60'
                  : 'border-white/15 bg-[#0F1613] text-[#F1F5F3] hover:border-[#5CD69C]/45'
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>Stop Rekam ({recordSeconds} dtk)</span>
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5 text-[#5CD69C]" />
                  <span>Rekam Audio Langsung</span>
                </>
              )}
            </button>
          )}
        </div>

        {mediaError && <p className="text-xs text-rose-300">{mediaError}</p>}

        {localPreviewUrl && (
          <div className="rounded-xl border border-[#5CD69C]/35 bg-[#0F1613] p-3 space-y-2">
            <div className="flex items-center justify-between text-xs text-[#5CD69C]">
              <span className="inline-flex items-center gap-1.5 truncate">
                {localPreviewKind === 'audio' ? (
                  <AudioLines className="h-3.5 w-3.5 shrink-0" />
                ) : localPreviewKind === 'image' ? (
                  <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Video className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="truncate">{selectedFileName}</span>
              </span>
              <span className="shrink-0 text-[#8A9991]">Pratinjau</span>
            </div>

            {localPreviewKind === 'audio' && (
              <audio controls src={localPreviewUrl} className="w-full h-9" />
            )}
            {localPreviewKind === 'image' && (
              <img
                src={localPreviewUrl}
                alt="Pratinjau sample"
                referrerPolicy="no-referrer"
                className="max-h-52 w-full rounded-lg object-contain bg-black/50"
              />
            )}
            {localPreviewKind === 'video' && (
              <video controls src={localPreviewUrl} className="max-h-56 w-full rounded-lg bg-black" />
            )}
          </div>
        )}

        <label className="block space-y-1.5 pt-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C0CCC6]">
            <Film className="h-3.5 w-3.5 text-[#5CD69C]" aria-hidden="true" />
            <span>Atau Tempel Link Sample (Google Drive / TikTok / YouTube / SoundCloud)</span>
          </span>
          <input
            type="url"
            maxLength={320}
            value={externalUrl}
            onChange={(e) => onExternalUrlChange(e.target.value)}
            placeholder="https://drive.google.com/... atau https://www.tiktok.com/..."
            className="w-full rounded-xl border border-white/12 bg-[#0F1613] px-3.5 py-2.5 text-sm text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#5CD69C]/60 focus:outline-none"
          />
        </label>
      </div>

      {/* Description & Privacy Choice */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
        <label className="block space-y-1.5">
          <span className="block text-xs font-medium text-[#C0CCC6]">
            Catatan Sample untuk Admin (Opsional)
          </span>
          <input
            type="text"
            maxLength={400}
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder="Mis. Bagian chorus, teknik mixing, atau gaya edit..."
            className="w-full rounded-xl border border-white/12 bg-[#141C19] px-3.5 py-2.5 text-sm text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#5CD69C]/60 focus:outline-none"
          />
        </label>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-[#C0CCC6]">Privasi Sample</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                playClick();
                onVisibilityChange('admin-only');
              }}
              className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                visibility === 'admin-only'
                  ? 'border-[#5CD69C]/70 bg-[#182922] text-[#F1F5F3]'
                  : 'border-white/10 bg-[#141C19] text-[#C0CCC6]'
              }`}
            >
              <span className="block font-semibold">Privat Admin</span>
              <span className="block text-[10px] text-[#8A9991]">Hanya dilihat Admin</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playClick();
                onVisibilityChange('public-showcase');
              }}
              className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                visibility === 'public-showcase'
                  ? 'border-[#5CD69C]/70 bg-[#182922] text-[#F1F5F3]'
                  : 'border-white/10 bg-[#141C19] text-[#C0CCC6]'
              }`}
            >
              <span className="block font-semibold">Showcase Agensi</span>
              <span className="block text-[10px] text-[#8A9991]">Boleh dipajang Admin</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
