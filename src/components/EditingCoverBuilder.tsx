import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Download,
  Film,
  ImagePlus,
  Layers,
  Maximize,
  Music,
  Palette,
  RotateCcw,
  Type,
  Upload,
} from 'lucide-react';
import { DRAEVEN_LOGO_URL } from '../data/draevenData';
import { loadTraineeIdentity } from '../data/magicalAppData';
import { useSound } from '../audio/SoundContext';
import {
  COLOR_PRESETS,
  type CustomColorScheme,
} from '../utils/colorUtils';
import {
  COVER_SIZES,
  COVER_STYLES,
  renderCoverTemplate,
  type CoverFormState,
  type CoverSizeId,
  type CoverStyleId,
} from './editingCoverRenderers';
import {
  exportCanvasAtQuality,
  type ExportFormatId,
  type ExportQualityId,
} from '../utils/exportCanvas';
import { ExportQualitySelector } from './ExportQualitySelector';

const COVER_COLOR_STORAGE_KEY = 'draeven_cover_color_v1';
const COVER_STYLE_STORAGE_KEY = 'draeven_cover_style_v1';

const TITLE_FONT_PRESETS = [
  { label: 'Condensed Poster (Impact)', family: 'Impact, "Arial Narrow", sans-serif' },
  { label: 'Luxury Editorial (Cormorant)', family: '"Cormorant Garamond", Georgia, serif' },
  { label: 'Bold Modern (Arial Black)', family: '"Arial Black", Gadget, sans-serif' },
  { label: 'Clean Geometric (Plus Jakarta)', family: '"Plus Jakarta Sans", sans-serif' },
];

const DEFAULT_COVER_COLORS: CustomColorScheme = {
  ...COLOR_PRESETS[0],
  photoTintStrength: 45,
};

export function EditingCoverBuilder() {
  const { playClick, playLock } = useSound();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [styleId, setStyleId] = useState<CoverStyleId>(() => {
    try {
      const saved = window.localStorage.getItem(COVER_STYLE_STORAGE_KEY);
      if (
        saved === 'console-hud' ||
        saved === 'thumbnail-stage' ||
        saved === 'arcane-cinema' ||
        saved === 'crystal-polaroid'
      ) {
        return saved;
      }
    } catch {
      // Ignore storage error
    }
    return 'console-hud';
  });

  const [sizeId, setSizeId] = useState<CoverSizeId>('16:9');
  const [colors, setColors] = useState<CustomColorScheme>(() => {
    try {
      const saved = window.localStorage.getItem(COVER_COLOR_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_COVER_COLORS, ...(JSON.parse(saved) as Partial<CustomColorScheme>) };
      }
    } catch {
      // Ignore storage error
    }
    return DEFAULT_COVER_COLORS;
  });

  const [titleFontFamily, setTitleFontFamily] = useState<string>(TITLE_FONT_PRESETS[0].family);
  const [customFontLabel, setCustomFontLabel] = useState<string | null>(null);
  const [faceClaimUrl, setFaceClaimUrl] = useState<string | null>(null);
  const [albumArtUrl, setAlbumArtUrl] = useState<string | null>(null);
  const [exportQuality, setExportQuality] = useState<ExportQualityId>('hd');
  const [exportFormat, setExportFormat] = useState<ExportFormatId>('png');
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  const loadedAssetsRef = useRef<{
    logoImg: HTMLImageElement | null;
    fcImg: HTMLImageElement | null;
    albumImg: HTMLImageElement | null;
  }>({ logoImg: null, fcImg: null, albumImg: null });

  const [form, setForm] = useState<CoverFormState>(() => {
    const identity = loadTraineeIdentity();
    return {
      coverTypeLabel: 'RVN COVER PROJECT',
      songTitle: 'PANDORA',
      originalArtist: 'DRAEVEN UNIT',
      performerName: identity?.callName ? identity.callName.toUpperCase() : 'XEVIAN',
      harmsText: 'Soft Falsetto & Backing',
      adlibsText: 'Bridge High Note',
      hashtags: '#DRAEVEN #RVN #COVER #PROJECT',
      memberListText: identity?.callName
        ? `${identity.callName.toUpperCase()}, XEVIAN`
        : 'XEVIAN, KAELITH, NYXARA',
    };
  });

  const activeSize = COVER_SIZES.find((s) => s.id === sizeId) ?? COVER_SIZES[0];

  useEffect(() => {
    try {
      window.localStorage.setItem(COVER_COLOR_STORAGE_KEY, JSON.stringify(colors));
    } catch {
      // Ignore storage error
    }
  }, [colors]);

  useEffect(() => {
    try {
      window.localStorage.setItem(COVER_STYLE_STORAGE_KEY, styleId);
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
      const [logoImg, fcImg, albumImg] = await Promise.all([
        loadImg(DRAEVEN_LOGO_URL),
        faceClaimUrl ? loadImg(faceClaimUrl) : Promise.resolve(null),
        albumArtUrl ? loadImg(albumArtUrl) : Promise.resolve(null),
      ]);
      if (cancelled) return;
      loadedAssetsRef.current = { logoImg, fcImg, albumImg };

      if (canvas.width !== activeSize.width) canvas.width = activeSize.width;
      if (canvas.height !== activeSize.height) canvas.height = activeSize.height;

      renderCoverTemplate({
        ctx,
        W: activeSize.width,
        H: activeSize.height,
        sizeId,
        styleId,
        colors,
        form,
        logoImg,
        fcImg,
        albumImg,
        titleFontFamily,
      });
    };

    void draw();

    return () => {
      cancelled = true;
    };
  }, [sizeId, styleId, activeSize, colors, faceClaimUrl, albumArtUrl, form, titleFontFamily]);

  const handleImageUpload =
    (setter: (val: string | null) => void) => (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          playLock();
          setter(reader.result);
        }
      };
      reader.readAsDataURL(file);
    };

  const handleCustomFontUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const fontName = `DraevenCoverCustom_${Date.now()}`;
      const face = new FontFace(fontName, buf);
      await face.load();
      document.fonts.add(face);
      playLock();
      setCustomFontLabel(file.name.replace(/\.[^/.]+$/, ''));
      setTitleFontFamily(`"${fontName}", Impact, sans-serif`);
    } catch {
      // Ignore invalid font file
    }
  };

  const handleDownloadTemplate = async () => {
    playLock();

    const safeSong = (form.songTitle || 'COVER')
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '-');
    const sizeSlug = activeSize.id.replace(':', 'x');

    const { width, height, ext } = await exportCanvasAtQuality({
      baseWidth: activeSize.width,
      baseHeight: activeSize.height,
      qualityId: exportQuality,
      formatId: exportFormat,
      filenameBase: `DRAEVEN-COVER-${styleId.toUpperCase()}-${safeSong}-${sizeSlug}`,
      preserveTransparency: true,
      render: (ctx) => {
        renderCoverTemplate({
          ctx,
          W: activeSize.width,
          H: activeSize.height,
          sizeId,
          styleId,
          colors,
          form,
          logoImg: loadedAssetsRef.current.logoImg,
          fcImg: loadedAssetsRef.current.fcImg,
          albumImg: loadedAssetsRef.current.albumImg,
          titleFontFamily,
        });
      },
    });

    setDownloadSuccess(
      `Template video cover (${width}×${height} ${ext.toUpperCase()}) berhasil diunduh!`
    );
    window.setTimeout(() => setDownloadSuccess(null), 3400);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Template Style, Size, Colors & Text Controls */}
      <div className="lg:col-span-5 rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-5 sm:p-6 space-y-5">
        <div className="border-b border-[#BFC8C1]/12 pb-3">
          <div className="flex items-center gap-2 text-xs font-mono tracking-[0.18em] text-[#2A7A53]">
            <Film className="h-4 w-4" aria-hidden="true" />
            <span>PENGATURAN TEMPLATE COVER</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#BFC8C1]/80">
            Pilih dari 4 gaya bingkai (termasuk gaya Thumbnail), atur warna & ukuran. Slot video
            tetap <strong className="text-[#E7ECE8]">transparan (PNG alpha)</strong> untuk APK.
          </p>
        </div>

        {/* 1. Style Picker */}
        <div>
          <span className="flex items-center gap-1.5 text-[11px] font-mono tracking-[0.14em] text-[#BFC8C1] mb-2">
            <Layers className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
            <span>PILIH GAYA TEMPLATE COVER</span>
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {COVER_STYLES.map((st) => {
              const active = st.id === styleId;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    playClick();
                    setStyleId(st.id);
                  }}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors ${
                    active
                      ? 'border-[#6EE7B7] bg-[#10251B] text-[#E7ECE8]'
                      : 'border-[#BFC8C1]/20 bg-[#080B09] text-[#BFC8C1] hover:border-[#2A7A53]'
                  }`}
                >
                  <span className="font-mono text-[10px] tracking-[0.14em] text-[#6EE7B7]">
                    {st.code}
                  </span>
                  <span className="mt-0.5 text-xs font-semibold text-[#E7ECE8]">{st.label}</span>
                  <span className="mt-0.5 text-[11px] leading-snug text-[#7E8982]">
                    {st.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Aspect Ratio Picker */}
        <div>
          <span className="flex items-center gap-1.5 text-[11px] font-mono tracking-[0.14em] text-[#BFC8C1] mb-2">
            <Maximize className="h-3.5 w-3.5 text-[#2A7A53]" aria-hidden="true" />
            <span>UKURAN TEMPLATE VIDEO</span>
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {COVER_SIZES.map((spec) => {
              const selected = spec.id === sizeId;
              return (
                <button
                  key={spec.id}
                  type="button"
                  onClick={() => {
                    playClick();
                    setSizeId(spec.id);
                  }}
                  className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-colors ${
                    selected
                      ? 'border-[#6EE7B7] bg-[#10251B] text-[#E7ECE8]'
                      : 'border-[#BFC8C1]/20 bg-[#080B09] text-[#BFC8C1] hover:border-[#2A7A53]'
                  }`}
                >
                  <span className="font-mono text-xs font-semibold text-[#6EE7B7]">
                    {spec.label}
                  </span>
                  <span className="text-[11px] text-[#E7ECE8]/90">{spec.sublabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Font Picker (Great for Thumbnail Stage & Cinema) */}
        <div className="rounded-xl border border-[#BFC8C1]/18 bg-[#080B09] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[11px] font-mono tracking-[0.14em] text-[#BFC8C1]">
              <Type className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
              <span>FONT JUDUL LAGU</span>
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#2A7A53]/60 bg-[#10251B] px-2.5 py-1 text-[10px] font-mono text-[#6EE7B7] hover:bg-[#1D563A]">
              <Upload className="h-3 w-3" aria-hidden="true" />
              <span>Impor Font (.ttf/.otf)</span>
              <input
                type="file"
                accept=".ttf,.otf,.woff,.woff2"
                onChange={handleCustomFontUpload}
                className="sr-only"
              />
            </label>
          </div>

          <select
            aria-label="Pilih Font Judul Lagu"
            value={customFontLabel ? '__custom__' : titleFontFamily}
            onChange={(e) => {
              playClick();
              setCustomFontLabel(null);
              setTitleFontFamily(e.target.value);
            }}
            className="w-full rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-3 py-2 text-xs text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
          >
            {customFontLabel && (
              <option value="__custom__">Font Impor: {customFontLabel}</option>
            )}
            {TITLE_FONT_PRESETS.map((f) => (
              <option key={f.label} value={f.family}>
                {f.label}
              </option>
            ))}
          </select>
        </div>

        {/* 4. Color Adjustment Section */}
        <div className="rounded-xl border border-[#BFC8C1]/18 bg-[#080B09] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[11px] font-mono tracking-[0.14em] text-[#BFC8C1]">
              <Palette className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
              <span>SESUAIKAN WARNA FRAME</span>
            </span>
            <button
              type="button"
              onClick={() => {
                playClick();
                setColors(DEFAULT_COVER_COLORS);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-mono text-[#7E8982] hover:text-[#6EE7B7]"
            >
              <RotateCcw className="h-3 w-3" /> Reset Hijau
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {COLOR_PRESETS.map((preset) => {
              const selected = colors.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    playClick();
                    setColors({ ...preset, photoTintStrength: 45 });
                  }}
                  className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-[11px] transition-colors ${
                    selected
                      ? 'border-[#6EE7B7] bg-[#10251B] text-[#E7ECE8]'
                      : 'border-[#BFC8C1]/15 bg-[#0D1310] text-[#BFC8C1] hover:border-[#2A7A53]'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/40 shrink-0"
                    style={{ backgroundColor: preset.bgColor }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{preset.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <label className="flex flex-col gap-1 text-[10px] font-mono text-[#BFC8C1]">
              <span>LATAR</span>
              <span className="flex items-center gap-1.5 rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-2 py-1 cursor-pointer">
                <input
                  type="color"
                  value={colors.bgColor}
                  onChange={(e) =>
                    setColors((p) => ({ ...p, id: 'custom', bgColor: e.target.value }))
                  }
                  className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="truncate text-[10px] text-[#E7ECE8]">
                  {colors.bgColor.toUpperCase()}
                </span>
              </span>
            </label>

            <label className="flex flex-col gap-1 text-[10px] font-mono text-[#BFC8C1]">
              <span>PANEL</span>
              <span className="flex items-center gap-1.5 rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-2 py-1 cursor-pointer">
                <input
                  type="color"
                  value={colors.panelColor}
                  onChange={(e) =>
                    setColors((p) => ({ ...p, id: 'custom', panelColor: e.target.value }))
                  }
                  className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="truncate text-[10px] text-[#E7ECE8]">
                  {colors.panelColor.toUpperCase()}
                </span>
              </span>
            </label>

            <label className="flex flex-col gap-1 text-[10px] font-mono text-[#BFC8C1]">
              <span>AKSEN</span>
              <span className="flex items-center gap-1.5 rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-2 py-1 cursor-pointer">
                <input
                  type="color"
                  value={colors.accentColor}
                  onChange={(e) =>
                    setColors((p) => ({ ...p, id: 'custom', accentColor: e.target.value }))
                  }
                  className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="truncate text-[10px] text-[#E7ECE8]">
                  {colors.accentColor.toUpperCase()}
                </span>
              </span>
            </label>
          </div>

          <label className="block pt-1">
            <span className="flex items-center justify-between text-[10px] font-mono text-[#BFC8C1] mb-1">
              <span>INTENSITAS TINT FOTO FC</span>
              <span className="text-[#6EE7B7]">{colors.photoTintStrength}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={colors.photoTintStrength}
              onChange={(e) =>
                setColors((p) => ({
                  ...p,
                  photoTintStrength: Number(e.target.value),
                }))
              }
              className="w-full accent-[#2A7A53] cursor-pointer"
            />
          </label>
        </div>

        {/* 5. Photo Uploads */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <span className="block text-[11px] font-mono tracking-[0.12em] text-[#BFC8C1] mb-1.5">
              FOTO FACE CLAIM
            </span>
            <label className="inline-flex w-full min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#2A7A53]/60 bg-[#080B09] px-3 py-2 text-xs text-[#E7ECE8] hover:border-[#6EE7B7]">
              <ImagePlus className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
              <span>{faceClaimUrl ? 'Ganti Foto FC' : 'Unggah Foto FC'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload(setFaceClaimUrl)}
                className="sr-only"
              />
            </label>
            {faceClaimUrl && (
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setFaceClaimUrl(null);
                }}
                className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#7E8982] hover:text-[#E7ECE8]"
              >
                <RotateCcw className="h-3 w-3" /> Reset FC
              </button>
            )}
          </div>

          <div>
            <span className="block text-[11px] font-mono tracking-[0.12em] text-[#BFC8C1] mb-1.5">
              ALBUM COVER (OPSIONAL)
            </span>
            <label className="inline-flex w-full min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3 py-2 text-xs text-[#E7ECE8] hover:border-[#2A7A53]">
              <Music className="h-3.5 w-3.5 text-[#2A7A53]" aria-hidden="true" />
              <span>{albumArtUrl ? 'Ganti Album' : 'Unggah Album'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload(setAlbumArtUrl)}
                className="sr-only"
              />
            </label>
            {albumArtUrl && (
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setAlbumArtUrl(null);
                }}
                className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#7E8982] hover:text-[#E7ECE8]"
              >
                <RotateCcw className="h-3 w-3" /> Reset Album
              </button>
            )}
          </div>
        </div>

        {/* 6. Text Inputs */}
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="cov-performer"
                className="block text-[11px] font-mono tracking-[0.12em] text-[#BFC8C1] mb-1"
              >
                NAMA PERFORMER / FC
              </label>
              <input
                id="cov-performer"
                type="text"
                maxLength={24}
                value={form.performerName}
                onChange={(e) => setForm((p) => ({ ...p, performerName: e.target.value }))}
                className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3 py-2 text-sm text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cov-type"
                className="block text-[11px] font-mono tracking-[0.12em] text-[#BFC8C1] mb-1"
              >
                LABEL COVER
              </label>
              <input
                id="cov-type"
                type="text"
                maxLength={26}
                value={form.coverTypeLabel}
                onChange={(e) => setForm((p) => ({ ...p, coverTypeLabel: e.target.value }))}
                placeholder="SHORT COVER / RVN"
                className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3 py-2 text-sm text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="cov-song"
                className="block text-[11px] font-mono tracking-[0.12em] text-[#BFC8C1] mb-1"
              >
                JUDUL LAGU COVER
              </label>
              <input
                id="cov-song"
                type="text"
                maxLength={32}
                value={form.songTitle}
                onChange={(e) => setForm((p) => ({ ...p, songTitle: e.target.value }))}
                className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3 py-2 text-sm text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cov-artist"
                className="block text-[11px] font-mono tracking-[0.12em] text-[#BFC8C1] mb-1"
              >
                ORIGINAL ARTIST
              </label>
              <input
                id="cov-artist"
                type="text"
                maxLength={32}
                value={form.originalArtist}
                onChange={(e) => setForm((p) => ({ ...p, originalArtist: e.target.value }))}
                className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3 py-2 text-sm text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="cov-harms"
                className="block text-[11px] font-mono tracking-[0.12em] text-[#BFC8C1] mb-1"
              >
                CATATAN HARMS
              </label>
              <input
                id="cov-harms"
                type="text"
                maxLength={32}
                value={form.harmsText}
                onChange={(e) => setForm((p) => ({ ...p, harmsText: e.target.value }))}
                className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3 py-2 text-sm text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cov-adlibs"
                className="block text-[11px] font-mono tracking-[0.12em] text-[#BFC8C1] mb-1"
              >
                CATATAN ADLIBS
              </label>
              <input
                id="cov-adlibs"
                type="text"
                maxLength={32}
                value={form.adlibsText}
                onChange={(e) => setForm((p) => ({ ...p, adlibsText: e.target.value }))}
                className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3 py-2 text-sm text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
              />
            </div>
          </div>

          {(sizeId === '16:9' || sizeId === '4:3') && styleId === 'console-hud' ? (
            <div>
              <label
                htmlFor="cov-members"
                className="block text-[11px] font-mono tracking-[0.12em] text-[#BFC8C1] mb-1"
              >
                DAFTAR MEMBER SAMPING (PISAH KOMA, KOSONGKAN UNTUK SOLO)
              </label>
              <input
                id="cov-members"
                type="text"
                maxLength={80}
                value={form.memberListText}
                onChange={(e) => setForm((p) => ({ ...p, memberListText: e.target.value }))}
                placeholder="Contoh: XEVIAN, KAELITH, NYXARA (kosongkan jika solo)"
                className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3 py-2 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
              />
            </div>
          ) : (
            <div>
              <label
                htmlFor="cov-hashtags"
                className="block text-[11px] font-mono tracking-[0.12em] text-[#BFC8C1] mb-1"
              >
                HASHTAGS / KETERANGAN
              </label>
              <input
                id="cov-hashtags"
                type="text"
                maxLength={48}
                value={form.hashtags}
                onChange={(e) => setForm((p) => ({ ...p, hashtags: e.target.value }))}
                className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3 py-2 text-sm text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* Right: Transparent Checkerboard Preview + Download PNG Template */}
      <div className="lg:col-span-7 space-y-4">
        <div className="rounded-2xl border border-[#BFC8C1]/20 bg-[#0B110E] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
              <Film className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                PRATINJAU {activeSize.label} ({activeSize.width} × {activeSize.height} PX)
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#7E8982]">
              KOTAK-KOTAK = TRANSPARAN (SLOT VIDEO MV)
            </span>
          </div>

          <div className="flex items-center justify-center rounded-xl border border-[#BFC8C1]/18 bg-[#050806] p-3 sm:p-4">
            <div
              className={`relative overflow-hidden rounded-lg shadow-[0_18px_45px_rgba(0,0,0,0.75)] ${activeSize.aspectClass}`}
              style={{
                backgroundImage:
                  'linear-gradient(45deg, #1b221e 25%, transparent 25%), linear-gradient(-45deg, #1b221e 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1b221e 75%), linear-gradient(-45deg, transparent 75%, #1b221e 75%)',
                backgroundSize: '20px 20px',
                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0',
                backgroundColor: '#101512',
              }}
            >
              <canvas
                ref={canvasRef}
                width={activeSize.width}
                height={activeSize.height}
                className="relative z-10 block h-full w-full"
                aria-label={`Pratinjau Template Cover Video ukuran ${activeSize.label}`}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#2A7A53]/35 bg-[#10251B]/50 p-3.5 text-xs leading-relaxed text-[#BFC8C1]/90">
            <strong className="text-[#6EE7B7]">
              Cara Pakai di APK Edit Video (CapCut / Alight Motion / VN):
            </strong>{' '}
            Letakkan video MV pada lapisan bawah, lalu tempel file PNG template ini di lapisan atas
            (Overlay). Video MV otomatis tampil presisi di area jendela transparan.
          </div>

          <ExportQualitySelector
            baseWidth={activeSize.width}
            baseHeight={activeSize.height}
            qualityId={exportQuality}
            formatId={exportFormat}
            onQualityChange={setExportQuality}
            onFormatChange={setExportFormat}
            requiresAlphaNotice
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-[#7E8982]">
              Pilih kualitas &amp; format unduhan di atas (gunakan PNG/WEBP untuk menjaga lubang
              alpha transparan asli).
            </p>

            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex min-h-[46px] items-center gap-2.5 rounded-xl border border-[#6EE7B7]/65 bg-[#1D563A] px-6 py-3 text-xs font-medium tracking-[0.15em] text-[#E7ECE8] shadow-[0_0_24px_rgba(42,122,83,0.4)] transition-colors hover:bg-[#2A7A53] whitespace-nowrap"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>
                UNDUH TEMPLATE ({activeSize.label} .{exportFormat.toUpperCase()})
              </span>
            </button>
          </div>

          {downloadSuccess && (
            <p
              role="status"
              className="rounded-xl border border-[#2A7A53]/55 bg-[#10251B]/80 px-4 py-2.5 text-xs text-[#6EE7B7]"
            >
              {downloadSuccess}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
