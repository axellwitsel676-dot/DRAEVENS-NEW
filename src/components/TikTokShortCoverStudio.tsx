import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Download,
  Eye,
  ImagePlus,
  Layers,
  Maximize,
  Mic,
  Music,
  Palette,
  Plus,
  RotateCcw,
  Trash2,
  Type,
  Upload,
  Users,
} from 'lucide-react';
import { DRAEVEN_LOGO_URL } from '../data/draevenData';
import { loadTraineeIdentity } from '../data/magicalAppData';
import { useSound } from '../audio/SoundContext';
import { type CustomColorScheme } from '../utils/colorUtils';
import {
  exportCanvasAtQuality,
  type ExportFormatId,
  type ExportQualityId,
} from '../utils/exportCanvas';
import { ExportQualitySelector } from './ExportQualitySelector';
import {
  renderTikTokShortCoverTemplate,
  SHORT_COVER_SIZES,
  SHORT_COVER_STYLES,
  SHORT_COVER_THEME_PRESETS,
  type ShortCoverFormState,
  type ShortCoverMemberSlot,
  type ShortCoverSizeId,
  type ShortCoverStyleId,
} from './tiktokShortCoverRenderers';

const SHORT_COVER_COLOR_KEY = 'draeven_short_cover_color_v1';
const SHORT_COVER_STYLE_KEY = 'draeven_short_cover_style_v1';

const SHORT_COVER_FONTS = [
  { label: 'Bold Modern (Arial Black)', family: '"Arial Black", Impact, sans-serif' },
  { label: 'Condensed Poster (Impact)', family: 'Impact, "Arial Narrow", sans-serif' },
  { label: 'Editorial Serif (Cormorant)', family: '"Cormorant Garamond", Georgia, serif' },
  { label: 'Clean Geometric (Plus Jakarta)', family: '"Plus Jakarta Sans", sans-serif' },
];

const DEFAULT_COLORS: CustomColorScheme = {
  ...SHORT_COVER_THEME_PRESETS[0],
  photoTintStrength: 45,
};

function createStarterMembers(): ShortCoverMemberSlot[] {
  const identity = loadTraineeIdentity();
  const leadName = identity?.callName ? identity.callName.toUpperCase() : 'XEVIAN';
  return [
    { id: 'm1', name: leadName, faceClaim: 'GISELLE', role: 'MAIN VOCAL', avatarUrl: null },
    { id: 'm2', name: 'KAELITH', faceClaim: 'KARINA', role: 'LEADER', avatarUrl: null },
    { id: 'm3', name: 'NYXARA', faceClaim: 'WINTER', role: 'LEAD VOCAL', avatarUrl: null },
    { id: 'm4', name: 'SERAPH', faceClaim: 'NINGNING', role: 'MAIN RAPPER', avatarUrl: null },
  ];
}

export function TikTokShortCoverStudio() {
  const { playClick, playLock } = useSound();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [styleId, setStyleId] = useState<ShortCoverStyleId>(() => {
    try {
      const saved = window.localStorage.getItem(SHORT_COVER_STYLE_KEY);
      if (
        saved === 'browser-cover' ||
        saved === 'window-cast' ||
        saved === 'candy-player' ||
        saved === 'side-spotlight'
      ) {
        return saved;
      }
    } catch {
      // Ignore storage error
    }
    return 'browser-cover';
  });

  const [sizeId, setSizeId] = useState<ShortCoverSizeId>('9:16');
  const [colors, setColors] = useState<CustomColorScheme>(() => {
    try {
      const saved = window.localStorage.getItem(SHORT_COVER_COLOR_KEY);
      if (saved) {
        return { ...DEFAULT_COLORS, ...(JSON.parse(saved) as Partial<CustomColorScheme>) };
      }
    } catch {
      // Ignore storage error
    }
    return DEFAULT_COLORS;
  });

  const [titleFontFamily, setTitleFontFamily] = useState<string>(SHORT_COVER_FONTS[0].family);
  const [customFontLabel, setCustomFontLabel] = useState<string | null>(null);
  const [backdropUrl, setBackdropUrl] = useState<string | null>(null);
  const [previewVideoUrl, setPreviewVideoUrl] = useState<string | null>(null);
  const [members, setMembers] = useState<ShortCoverMemberSlot[]>(createStarterMembers);
  const [activeMemberIndex, setActiveMemberIndex] = useState<number>(0);

  const [exportQuality, setExportQuality] = useState<ExportQualityId>('hd');
  const [exportFormat, setExportFormat] = useState<ExportFormatId>('png');
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  const [form, setForm] = useState<ShortCoverFormState>({
    agencyName: "DRAEVEN'S ENTERTAINMENT",
    songTitle: 'BLUE VALENTINE',
    coverLabel: 'COVER',
    originalArtist: 'DRAEVEN UNIT',
    hashtags: '#COVER #COLLAB #RVN #PROJECT',
    browserUrl: 'https://draeven.ent/rvn',
    browserTabs: 'NEWS, STORY, COVER, SOLOS, COLLAB',
    activeBrowserTab: 'COVER',
    socialHandle: '@DRAEVEN.RVN',
    watermarkNotice: "DO NOT REPOST · DRAEVEN'S OFFICIAL",
    nowSingingTitle: 'NOW SINGING',
    playerSubtitle: 'THE WORLD BENEATH',
    transparentVideoWindow: true,
    hollowDisplayTitle: true,
    showWaveform: true,
  });

  const loadedAssetsRef = useRef<{
    logoImg: HTMLImageElement | null;
    backdropImg: HTMLImageElement | null;
    previewVideoImg: HTMLImageElement | null;
    memberImgs: Record<string, HTMLImageElement | null>;
  }>({
    logoImg: null,
    backdropImg: null,
    previewVideoImg: null,
    memberImgs: {},
  });

  const activeSize =
    SHORT_COVER_SIZES.find((s) => s.id === sizeId) ?? SHORT_COVER_SIZES[0];

  useEffect(() => {
    try {
      window.localStorage.setItem(SHORT_COVER_COLOR_KEY, JSON.stringify(colors));
    } catch {
      // Ignore storage error
    }
  }, [colors]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SHORT_COVER_STYLE_KEY, styleId);
    } catch {
      // Ignore storage error
    }
  }, [styleId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;

    const loadImg = (src: string): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    const draw = async () => {
      const [logoImg, backdropImg, previewVideoImg, loadedMembers] = await Promise.all([
        loadImg(DRAEVEN_LOGO_URL),
        backdropUrl ? loadImg(backdropUrl) : Promise.resolve(null),
        previewVideoUrl ? loadImg(previewVideoUrl) : Promise.resolve(null),
        Promise.all(
          members.map(async (m) => ({
            id: m.id,
            img: m.avatarUrl ? await loadImg(m.avatarUrl) : null,
          }))
        ),
      ]);
      if (cancelled) return;

      const memberImgs: Record<string, HTMLImageElement | null> = {};
      loadedMembers.forEach((item) => {
        memberImgs[item.id] = item.img;
      });

      loadedAssetsRef.current = { logoImg, backdropImg, previewVideoImg, memberImgs };

      if (canvas.width !== activeSize.width) canvas.width = activeSize.width;
      if (canvas.height !== activeSize.height) canvas.height = activeSize.height;

      renderTikTokShortCoverTemplate({
        ctx,
        W: activeSize.width,
        H: activeSize.height,
        sizeId,
        styleId,
        colors,
        form,
        members,
        activeMemberIndex: Math.min(activeMemberIndex, Math.max(0, members.length - 1)),
        titleFontFamily,
        logoImg,
        backdropImg,
        previewVideoImg,
        memberImgs,
      });
    };

    void draw();

    return () => {
      cancelled = true;
    };
  }, [
    sizeId,
    styleId,
    activeSize,
    colors,
    form,
    members,
    activeMemberIndex,
    titleFontFamily,
    backdropUrl,
    previewVideoUrl,
  ]);

  const handleFileToDataUrl = (file: File, onLoaded: (url: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        playLock();
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleMemberAvatarUpload = (memberId: string) => (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    handleFileToDataUrl(file, (url) => {
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? { ...m, avatarUrl: url } : m))
      );
    });
  };

  const handleAddMember = () => {
    if (members.length >= 8) return;
    playClick();
    const num = members.length + 1;
    setMembers((prev) => [
      ...prev,
      {
        id: `m_${Date.now()}_${num}`,
        name: `MEMBER ${num}`,
        faceClaim: `IDOL ${num}`,
        role: 'VOCAL',
        avatarUrl: null,
      },
    ]);
  };

  const handleRemoveMember = (id: string) => {
    if (members.length <= 1) return;
    playClick();
    setMembers((prev) => {
      const next = prev.filter((m) => m.id !== id);
      setActiveMemberIndex((cur) => Math.min(cur, Math.max(0, next.length - 1)));
      return next;
    });
  };

  const handleCustomFontUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const fontName = `DraevenShortCover_${Date.now()}`;
      const face = new FontFace(fontName, buf);
      await face.load();
      document.fonts.add(face);
      playLock();
      setCustomFontLabel(file.name.replace(/\.[^/.]+$/, ''));
      setTitleFontFamily(`"${fontName}", "Arial Black", sans-serif`);
    } catch {
      // Ignore invalid font file
    }
  };

  const handleDownloadShortCover = async () => {
    playLock();

    const safeSong = (form.songTitle || 'SHORT-COVER')
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '-');
    const sizeSlug = activeSize.id.replace(':', 'x');

    // Keep transparent alpha cutout pure on export when transparentVideoWindow is active
    const exportPreviewImg = form.transparentVideoWindow
      ? null
      : loadedAssetsRef.current.previewVideoImg;

    const { width, height, ext } = await exportCanvasAtQuality({
      baseWidth: activeSize.width,
      baseHeight: activeSize.height,
      qualityId: exportQuality,
      formatId: exportFormat,
      filenameBase: `DRAEVEN-TIKTOK-${styleId.toUpperCase()}-${safeSong}-${sizeSlug}`,
      preserveTransparency: form.transparentVideoWindow || exportFormat !== 'jpg',
      render: (ctx) => {
        renderTikTokShortCoverTemplate({
          ctx,
          W: activeSize.width,
          H: activeSize.height,
          sizeId,
          styleId,
          colors,
          form,
          members,
          activeMemberIndex: Math.min(activeMemberIndex, Math.max(0, members.length - 1)),
          titleFontFamily,
          logoImg: loadedAssetsRef.current.logoImg,
          backdropImg: loadedAssetsRef.current.backdropImg,
          previewVideoImg: exportPreviewImg,
          memberImgs: loadedAssetsRef.current.memberImgs,
        });
      },
    });

    setDownloadSuccess(
      `TikTok Short Cover (${width}×${height}px .${ext.toUpperCase()}) berhasil diunduh!`
    );
    window.setTimeout(() => setDownloadSuccess(null), 3500);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: Controls */}
      <div className="lg:col-span-5 rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-5 sm:p-6 space-y-5">
        <div className="border-b border-[#BFC8C1]/12 pb-3">
          <div className="flex items-center gap-2 text-xs font-mono tracking-[0.18em] text-[#6EE7B7]">
            <Music className="h-4 w-4" aria-hidden="true" />
            <span>TIKTOK SHORT COVER STUDIO</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#BFC8C1]/80">
            Template cover TikTok / Reels 9:16 siap overlay video MV dengan lubang tengah transparan,
            cast member hingga 8 orang, warna kustom, dan unduhan Ultra HD.
          </p>
        </div>

        {/* 1. Style Selector */}
        <div>
          <span className="flex items-center gap-1.5 text-[11px] font-mono tracking-[0.14em] text-[#BFC8C1] mb-2">
            <Layers className="h-3.5 w-3.5 text-[#2A7A53]" aria-hidden="true" />
            <span>1. PILIH GAYA TEMPLATE TIKTOK (4 GAYA)</span>
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SHORT_COVER_STYLES.map((st) => {
              const active = st.id === styleId;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    playClick();
                    setStyleId(st.id);
                    if (st.id === 'window-cast' && form.nowSingingTitle === 'ON MIC') {
                      setForm((p) => ({ ...p, nowSingingTitle: 'NOW SINGING' }));
                    } else if (st.id === 'browser-cover' && form.nowSingingTitle === 'NOW SINGING') {
                      setForm((p) => ({ ...p, nowSingingTitle: 'ON MIC' }));
                    }
                  }}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    active
                      ? 'border-[#6EE7B7] bg-[#10251B]'
                      : 'border-[#BFC8C1]/15 bg-[#080B09] hover:border-[#2A7A53]/70'
                  }`}
                >
                  <p className="font-mono text-[10px] tracking-[0.14em] text-[#6EE7B7]">{st.code}</p>
                  <p className="mt-0.5 text-xs font-semibold text-[#E7ECE8]">{st.label}</p>
                  <p className="mt-1 text-[11px] leading-snug text-[#BFC8C1]/75">{st.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Size Selector */}
        <div>
          <span className="block text-[11px] font-mono tracking-[0.14em] text-[#BFC8C1] mb-2">
            2. UKURAN &amp; RASIO KANVAS
          </span>
          <div className="grid grid-cols-3 gap-2">
            {SHORT_COVER_SIZES.map((sz) => {
              const active = sz.id === sizeId;
              return (
                <button
                  key={sz.id}
                  type="button"
                  onClick={() => {
                    playClick();
                    setSizeId(sz.id);
                  }}
                  className={`rounded-xl border px-2 py-2.5 text-center transition-colors ${
                    active
                      ? 'border-[#6EE7B7] bg-[#10251B] text-[#E7ECE8]'
                      : 'border-[#BFC8C1]/15 bg-[#080B09] text-[#BFC8C1] hover:border-[#2A7A53]'
                  }`}
                >
                  <span className="block text-xs font-semibold">{sz.label}</span>
                  <span className="mt-0.5 block font-mono text-[10px] text-[#7E8982]">
                    {sz.sublabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Theme Colors */}
        <div className="rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono tracking-[0.14em] text-[#BFC8C1]">
              <Palette className="h-3.5 w-3.5 text-[#2A7A53]" aria-hidden="true" />
              <span>3. TEMA WARNA TEMPLATE</span>
            </span>
            <span className="font-mono text-[10px] text-[#6EE7B7]">{colors.label}</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {SHORT_COVER_THEME_PRESETS.map((preset) => {
              const active = colors.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    playClick();
                    setColors(preset);
                  }}
                  className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-[11px] transition-colors ${
                    active
                      ? 'border-[#6EE7B7] bg-[#10251B] text-[#E7ECE8]'
                      : 'border-[#BFC8C1]/15 bg-[#0D1310] text-[#BFC8C1] hover:border-[#2A7A53]'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full shrink-0 border border-white/30"
                    style={{ backgroundColor: preset.bgColor }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{preset.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="block">
              <span className="block text-[10px] font-mono text-[#7E8982] mb-1">LATAR</span>
              <input
                type="color"
                value={colors.bgColor}
                onChange={(e) =>
                  setColors((p) => ({ ...p, id: 'custom', label: 'Custom', bgColor: e.target.value }))
                }
                aria-label="Warna latar short cover"
                className="h-8 w-full cursor-pointer rounded border border-[#BFC8C1]/20 bg-transparent p-0.5"
              />
            </label>
            <label className="block">
              <span className="block text-[10px] font-mono text-[#7E8982] mb-1">BINGKAI</span>
              <input
                type="color"
                value={colors.panelColor}
                onChange={(e) =>
                  setColors((p) => ({
                    ...p,
                    id: 'custom',
                    label: 'Custom',
                    panelColor: e.target.value,
                  }))
                }
                aria-label="Warna bingkai short cover"
                className="h-8 w-full cursor-pointer rounded border border-[#BFC8C1]/20 bg-transparent p-0.5"
              />
            </label>
            <label className="block">
              <span className="block text-[10px] font-mono text-[#7E8982] mb-1">AKSEN</span>
              <input
                type="color"
                value={colors.accentColor}
                onChange={(e) =>
                  setColors((p) => ({
                    ...p,
                    id: 'custom',
                    label: 'Custom',
                    accentColor: e.target.value,
                  }))
                }
                aria-label="Warna aksen short cover"
                className="h-8 w-full cursor-pointer rounded border border-[#BFC8C1]/20 bg-transparent p-0.5"
              />
            </label>
          </div>
        </div>

        {/* 4. Font & Video Cutout Settings */}
        <div className="rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-3.5 space-y-3">
          <span className="flex items-center gap-1.5 text-[11px] font-mono tracking-[0.14em] text-[#BFC8C1]">
            <Type className="h-3.5 w-3.5 text-[#2A7A53]" aria-hidden="true" />
            <span>4. FONT JUDUL &amp; OPSI OVERLAY</span>
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={titleFontFamily}
              onChange={(e) => {
                playClick();
                setCustomFontLabel(null);
                setTitleFontFamily(e.target.value);
              }}
              aria-label="Pilih jenis font judul"
              className="flex-1 min-w-[160px] rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-2.5 py-2 text-xs text-[#E7ECE8]"
            >
              {SHORT_COVER_FONTS.map((f) => (
                <option key={f.label} value={f.family}>
                  {f.label}
                </option>
              ))}
              {customFontLabel && (
                <option value={titleFontFamily}>Custom: {customFontLabel}</option>
              )}
            </select>

            <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-3 py-1.5 text-xs text-[#E7ECE8] hover:border-[#2A7A53]">
              <Upload className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
              <span>Impor .TTF/.OTF</span>
              <input
                type="file"
                accept=".ttf,.otf,.woff,.woff2"
                onChange={handleCustomFontUpload}
                className="sr-only"
              />
            </label>
          </div>

          <div className="space-y-2 pt-1 text-xs text-[#BFC8C1]">
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span>Lubang Video Tengah Transparan (PNG Overlay)</span>
              <input
                type="checkbox"
                checked={form.transparentVideoWindow}
                onChange={(e) =>
                  setForm((p) => ({ ...p, transparentVideoWindow: e.target.checked }))
                }
                className="h-4 w-4 accent-[#2A7A53]"
              />
            </label>

            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span>Tampilkan Spektrum / Waveform Audio</span>
              <input
                type="checkbox"
                checked={form.showWaveform}
                onChange={(e) => setForm((p) => ({ ...p, showWaveform: e.target.checked }))}
                className="h-4 w-4 accent-[#2A7A53]"
              />
            </label>

            {styleId === 'browser-cover' && (
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span>Judul Tengah Garis Luar (Hollow Outlined)</span>
                <input
                  type="checkbox"
                  checked={form.hollowDisplayTitle}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, hollowDisplayTitle: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#2A7A53]"
                />
              </label>
            )}
          </div>
        </div>

        {/* 5. Copy Inputs */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-[10px] font-mono text-[#BFC8C1] mb-1">JUDUL LAGU</span>
              <input
                type="text"
                maxLength={32}
                value={form.songTitle}
                onChange={(e) => setForm((p) => ({ ...p, songTitle: e.target.value }))}
                className="w-full rounded-xl border border-[#BFC8C1]/20 bg-[#080B09] px-3 py-2 text-xs text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="block text-[10px] font-mono text-[#BFC8C1] mb-1">
                ORIGINAL ARTIST / UNIT
              </span>
              <input
                type="text"
                maxLength={32}
                value={form.originalArtist}
                onChange={(e) => setForm((p) => ({ ...p, originalArtist: e.target.value }))}
                className="w-full rounded-xl border border-[#BFC8C1]/20 bg-[#080B09] px-3 py-2 text-xs text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-[10px] font-mono text-[#BFC8C1] mb-1">
                NAMA AGENSI / HEADER
              </span>
              <input
                type="text"
                maxLength={34}
                value={form.agencyName}
                onChange={(e) => setForm((p) => ({ ...p, agencyName: e.target.value }))}
                className="w-full rounded-xl border border-[#BFC8C1]/20 bg-[#080B09] px-3 py-2 text-xs text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="block text-[10px] font-mono text-[#BFC8C1] mb-1">
                LABEL STATUS BERNYANYI
              </span>
              <input
                type="text"
                maxLength={24}
                value={form.nowSingingTitle}
                onChange={(e) => setForm((p) => ({ ...p, nowSingingTitle: e.target.value }))}
                placeholder="NOW SINGING / ON MIC"
                className="w-full rounded-xl border border-[#BFC8C1]/20 bg-[#080B09] px-3 py-2 text-xs text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
              />
            </label>
          </div>

          <label className="block">
            <span className="block text-[10px] font-mono text-[#BFC8C1] mb-1">HASHTAGS</span>
            <input
              type="text"
              maxLength={60}
              value={form.hashtags}
              onChange={(e) => setForm((p) => ({ ...p, hashtags: e.target.value }))}
              className="w-full rounded-xl border border-[#BFC8C1]/20 bg-[#080B09] px-3 py-2 text-xs text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
            />
          </label>

          {styleId === 'browser-cover' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-[10px] font-mono text-[#BFC8C1] mb-1">
                  TAB AKTIF BROWSER
                </span>
                <input
                  type="text"
                  maxLength={14}
                  value={form.activeBrowserTab}
                  onChange={(e) => setForm((p) => ({ ...p, activeBrowserTab: e.target.value }))}
                  className="w-full rounded-xl border border-[#BFC8C1]/20 bg-[#080B09] px-3 py-2 text-xs text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="block text-[10px] font-mono text-[#BFC8C1] mb-1">
                  HANDLE SOSMED
                </span>
                <input
                  type="text"
                  maxLength={28}
                  value={form.socialHandle}
                  onChange={(e) => setForm((p) => ({ ...p, socialHandle: e.target.value }))}
                  className="w-full rounded-xl border border-[#BFC8C1]/20 bg-[#080B09] px-3 py-2 text-xs text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
                />
              </label>
            </div>
          )}

          {styleId === 'side-spotlight' && (
            <label className="block">
              <span className="block text-[10px] font-mono text-[#BFC8C1] mb-1">
                ALBUM / ERA DI MUSIC PLAYER
              </span>
              <input
                type="text"
                maxLength={28}
                value={form.playerSubtitle}
                onChange={(e) => setForm((p) => ({ ...p, playerSubtitle: e.target.value }))}
                className="w-full rounded-xl border border-[#BFC8C1]/20 bg-[#080B09] px-3 py-2 text-xs text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
              />
            </label>
          )}
        </div>

        {/* 6. Member Cast Slots (1..8) */}
        <div className="rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono tracking-[0.14em] text-[#6EE7B7]">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>5. CAST MEMBER ({members.length}/8)</span>
            </span>

            {members.length < 8 && (
              <button
                type="button"
                onClick={handleAddMember}
                className="inline-flex items-center gap-1 rounded-lg border border-[#2A7A53]/70 bg-[#10251B] px-2.5 py-1 text-[11px] font-medium text-[#E7ECE8] hover:bg-[#1D563A]"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>Tambah</span>
              </button>
            )}
          </div>

          <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {members.map((m, idx) => {
              const isSinging = idx === activeMemberIndex;
              return (
                <div
                  key={m.id}
                  className={`rounded-xl border p-2.5 space-y-2 transition-colors ${
                    isSinging
                      ? 'border-[#6EE7B7] bg-[#10251B]/65'
                      : 'border-[#BFC8C1]/15 bg-[#0D1310]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        setActiveMemberIndex(idx);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[10px] font-mono tracking-[0.1em] transition-colors ${
                        isSinging
                          ? 'bg-[#6EE7B7] text-[#080B09] font-bold'
                          : 'border border-[#BFC8C1]/20 bg-[#080B09] text-[#BFC8C1] hover:border-[#6EE7B7]'
                      }`}
                    >
                      <Mic className="h-3 w-3" aria-hidden="true" />
                      <span>{isSinging ? 'SEDANG NYANYI' : `PILIH #${idx + 1}`}</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#BFC8C1]/20 bg-[#080B09] px-2 py-1 text-[10px] text-[#E7ECE8] hover:border-[#2A7A53]">
                        <ImagePlus className="h-3 w-3 text-[#6EE7B7]" aria-hidden="true" />
                        <span>{m.avatarUrl ? 'Ganti Foto' : 'Foto'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleMemberAvatarUpload(m.id)}
                          className="sr-only"
                        />
                      </label>

                      {members.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(m.id)}
                          aria-label={`Hapus ${m.name}`}
                          className="rounded-lg border border-transparent p-1 text-[#7E8982] hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      type="text"
                      maxLength={18}
                      value={m.name}
                      onChange={(e) =>
                        setMembers((prev) =>
                          prev.map((item) =>
                            item.id === m.id ? { ...item, name: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Nama"
                      aria-label={`Nama member ${idx + 1}`}
                      className="rounded-lg border border-[#BFC8C1]/18 bg-[#080B09] px-2 py-1.5 text-[11px] text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
                    />
                    <input
                      type="text"
                      maxLength={18}
                      value={m.faceClaim}
                      onChange={(e) =>
                        setMembers((prev) =>
                          prev.map((item) =>
                            item.id === m.id ? { ...item, faceClaim: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Face Claim"
                      aria-label={`Face claim member ${idx + 1}`}
                      className="rounded-lg border border-[#BFC8C1]/18 bg-[#080B09] px-2 py-1.5 text-[11px] text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
                    />
                    <input
                      type="text"
                      maxLength={18}
                      value={m.role}
                      onChange={(e) =>
                        setMembers((prev) =>
                          prev.map((item) =>
                            item.id === m.id ? { ...item, role: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Posisi"
                      aria-label={`Posisi member ${idx + 1}`}
                      className="rounded-lg border border-[#BFC8C1]/18 bg-[#080B09] px-2 py-1.5 text-[11px] text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 7. Background & Preview MV Sample Photo */}
        <div className="rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-3.5 space-y-2.5">
          <span className="block text-[11px] font-mono tracking-[0.14em] text-[#BFC8C1]">
            6. FOTO LATAR / ALBUM &amp; PRATINJAU VIDEO
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#BFC8C1]/20 bg-[#0D1310] px-3 py-1.5 text-xs text-[#E7ECE8] hover:border-[#2A7A53]">
              <ImagePlus className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
              <span>{backdropUrl ? 'Ganti Foto Latar/Album' : 'Foto Latar / Album Art'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileToDataUrl(file, setBackdropUrl);
                }}
                className="sr-only"
              />
            </label>

            {backdropUrl && (
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setBackdropUrl(null);
                }}
                className="inline-flex items-center gap-1 text-[11px] text-[#7E8982] hover:text-[#E7ECE8]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Hapus</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#BFC8C1]/20 bg-[#0D1310] px-3 py-1.5 text-xs text-[#E7ECE8] hover:border-[#2A7A53]">
              <Eye className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
              <span>
                {previewVideoUrl
                  ? 'Ganti Foto Video / Sample MV'
                  : 'Tes Foto di Kotak Video (Pratinjau)'}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileToDataUrl(file, setPreviewVideoUrl);
                }}
                className="sr-only"
              />
            </label>

            {previewVideoUrl && (
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setPreviewVideoUrl(null);
                }}
                className="inline-flex items-center gap-1 text-[11px] text-[#7E8982] hover:text-[#E7ECE8]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Kosongkan</span>
              </button>
            )}
          </div>

          {form.transparentVideoWindow && previewVideoUrl && (
            <p className="text-[10.5px] leading-relaxed text-[#6EE7B7]/90">
              Pratinjau aktif: saat diunduh dengan opsi Transparan aktif, foto tes di tengah akan
              otomatis dilepas agar lubang video tetap transparan murni.
            </p>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Live Preview + Export Quality & Download */}
      <div className="lg:col-span-7 space-y-4">
        <div className="rounded-2xl border border-[#BFC8C1]/20 bg-[#0B110E] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
              <Maximize className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                PRATINJAU {activeSize.label} ({activeSize.width} × {activeSize.height} PX)
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#7E8982]">
              {form.transparentVideoWindow ? 'ALPHA CUTOUT · ' : 'SOLID · '}
              {exportFormat.toUpperCase()}
            </span>
          </div>

          {/* Checkerboard Preview Container so transparent alpha-0 window is clearly visible */}
          <div
            className="flex items-center justify-center rounded-xl border border-[#BFC8C1]/15 p-3 sm:p-5"
            style={{
              backgroundColor: '#0A0E0C',
              backgroundImage:
                'linear-gradient(45deg, #121A16 25%, transparent 25%), linear-gradient(-45deg, #121A16 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #121A16 75%), linear-gradient(-45deg, transparent 75%, #121A16 75%)',
              backgroundSize: '20px 20px',
              backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
            }}
          >
            <canvas
              ref={canvasRef}
              width={activeSize.width}
              height={activeSize.height}
              className={`block h-auto rounded-lg shadow-[0_18px_45px_rgba(0,0,0,0.75)] ${activeSize.aspectClass}`}
              aria-label={`Pratinjau TikTok Short Cover ukuran ${activeSize.label}`}
            />
          </div>

          <ExportQualitySelector
            baseWidth={activeSize.width}
            baseHeight={activeSize.height}
            qualityId={exportQuality}
            formatId={exportFormat}
            onQualityChange={setExportQuality}
            onFormatChange={setExportFormat}
            requiresAlphaNotice={form.transparentVideoWindow}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-[#7E8982]">
              Gunakan format PNG atau WEBP agar area video transparan siap ditumpuk di CapCut / VN /
              Alight Motion.
            </p>

            <button
              type="button"
              onClick={handleDownloadShortCover}
              className="inline-flex min-h-[46px] items-center gap-2.5 rounded-xl border border-[#6EE7B7]/65 bg-[#1D563A] px-6 py-3 text-xs font-medium tracking-[0.15em] text-[#E7ECE8] shadow-[0_0_24px_rgba(42,122,83,0.4)] transition-colors hover:bg-[#2A7A53] whitespace-nowrap"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>
                UNDUH SHORT COVER ({activeSize.label} .{exportFormat.toUpperCase()})
              </span>
            </button>
          </div>

          {downloadSuccess && (
            <p
              role="status"
              className="rounded-xl border border-[#2A7A53]/55 bg-[#10251B]/85 px-4 py-2.5 text-xs text-[#6EE7B7]"
            >
              {downloadSuccess}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
