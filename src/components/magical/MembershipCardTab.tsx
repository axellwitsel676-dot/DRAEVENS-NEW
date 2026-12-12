import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Download,
  IdCard,
  ImagePlus,
  Layers,
  Maximize,
  Palette,
  RotateCcw,
  Shield,
  Sparkles,
} from 'lucide-react';
import { DRAEVEN_LOGO_URL } from '../../data/draevenData';
import type { TraineeIdentity } from '../../data/magicalAppData';
import {
  MYTH_SPIRITS,
  POWER_PROFILES,
  type SpiritId,
} from '../../data/magicalGamesData';
import { useSound } from '../../audio/SoundContext';
import { useFirebaseSession } from '../../firebase/FirebaseContext';
import { COLOR_PRESETS, type CustomColorScheme } from '../../utils/colorUtils';
import {
  exportCanvasAtQuality,
  type ExportFormatId,
  type ExportQualityId,
} from '../../utils/exportCanvas';
import { ExportQualitySelector } from '../ExportQualitySelector';
import {
  CARD_SIZES,
  CARD_STYLES,
  renderIdentityCardTemplate,
  type CardRenderData,
  type CardSizeId,
  type CardStyleId,
} from './identityCardRenderers';

interface MembershipCardTabProps {
  identity: TraineeIdentity | null;
  onGoToQuiz: () => void;
}

interface TraineeBiodata {
  realName: string;
  faceClaim: string;
  division: string;
  customDivision: string;
  traineeGen: string;
  traineeLine: string;
  spiritOverride: 'auto' | SpiritId;
  powerOverride: string; // 'auto' or power key
  vocalColor: string;
  motto: string;
  unitLabel: string;
}

const BIODATA_STORAGE_KEY = 'draeven_trainee_biodata_v1';
const CARD_COLOR_STORAGE_KEY = 'draeven_card_color_v1';
const CARD_STYLE_STORAGE_KEY = 'draeven_card_style_v1';
const CUSTOM_DIVISION_VALUE = '__custom__';

const DIVISION_OPTIONS = [
  'Trainee (THE DISCOVERED)',
  'Idol (THE AWAKENED)',
  'Staff (THE COVENANT)',
  'Petinggi (THE SOVEREIGN)',
];

const DEFAULT_BIODATA: TraineeBiodata = {
  realName: '',
  faceClaim: '',
  division: 'Trainee (THE DISCOVERED)',
  customDivision: '',
  traineeGen: '1',
  traineeLine: '',
  spiritOverride: 'auto',
  powerOverride: 'auto',
  vocalColor: '',
  motto: '',
  unitLabel: '',
};

const DEFAULT_CARD_COLORS: CustomColorScheme = { ...COLOR_PRESETS[0] };

export function MembershipCardTab({ identity, onGoToQuiz }: MembershipCardTabProps) {
  const { playClick, playLock } = useSound();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [cardStyleId, setCardStyleId] = useState<CardStyleId>(() => {
    try {
      const saved = window.localStorage.getItem(CARD_STYLE_STORAGE_KEY);
      if (
        saved === 'decocard-classic' ||
        saved === 'obsidian-vip' ||
        saved === 'sovereign-dossier' ||
        saved === 'arcane-ticket'
      ) {
        return saved;
      }
    } catch {
      // Ignore storage failure
    }
    return 'decocard-classic';
  });

  const [cardSizeId, setCardSizeId] = useState<CardSizeId>('1:1');
  const [colors, setColors] = useState<CustomColorScheme>(() => {
    try {
      const saved = window.localStorage.getItem(CARD_COLOR_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_CARD_COLORS, ...(JSON.parse(saved) as Partial<CustomColorScheme>) };
      }
    } catch {
      // Ignore storage failure
    }
    return DEFAULT_CARD_COLORS;
  });

  const [biodata, setBiodata] = useState<TraineeBiodata>(() => {
    try {
      const saved = window.localStorage.getItem(BIODATA_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_BIODATA, ...(JSON.parse(saved) as Partial<TraineeBiodata>) };
      }
    } catch {
      // Ignore storage failure
    }
    return DEFAULT_BIODATA;
  });

  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(null);
  const [exportQuality, setExportQuality] = useState<ExportQualityId>('hd');
  const [exportFormat, setExportFormat] = useState<ExportFormatId>('png');
  const [downloadMessage, setDownloadMessage] = useState<string | null>(null);

  const {
    spiritBond: savedSpiritBond,
    powerProfile: savedPowerProfile,
    vocalSummary,
  } = useFirebaseSession();

  const resolvedSpirit =
    biodata.spiritOverride !== 'auto'
      ? MYTH_SPIRITS[biodata.spiritOverride]
      : savedSpiritBond
      ? MYTH_SPIRITS[savedSpiritBond.spiritId]
      : null;

  const resolvedPower =
    biodata.powerOverride !== 'auto'
      ? POWER_PROFILES[biodata.powerOverride] ?? null
      : savedPowerProfile;

  const effectiveDivision =
    biodata.division === CUSTOM_DIVISION_VALUE
      ? biodata.customDivision.trim() || '—'
      : biodata.division || 'Trainee (THE DISCOVERED)';

  const isTraineeDivision = effectiveDivision.toLowerCase().includes('trainee');

  const activeSpec = CARD_SIZES.find((s) => s.id === cardSizeId) ?? CARD_SIZES[0];

  useEffect(() => {
    try {
      window.localStorage.setItem(BIODATA_STORAGE_KEY, JSON.stringify(biodata));
    } catch {
      // Ignore storage failure
    }
  }, [biodata]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CARD_COLOR_STORAGE_KEY, JSON.stringify(colors));
    } catch {
      // Ignore storage failure
    }
  }, [colors]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CARD_STYLE_STORAGE_KEY, cardStyleId);
    } catch {
      // Ignore storage failure
    }
  }, [cardStyleId]);

  const buildRenderData = (): CardRenderData => {
    const callName = (identity?.callName ?? 'BELUM ADA NAMA').toUpperCase();
    const dominionText = identity
      ? `${identity.dominionName} · ${identity.sectorCode}`
      : 'WILAYAH BELUM DITETAPKAN';
    const coordText = identity
      ? `${identity.latString} · ${identity.lonString}`
      : 'KUIS IDENTITAS BELUM SELESAI';
    const sealCode = identity?.citizenCode ?? 'DRV-0000';
    const rawRealName = biodata.realName.trim();
    const realName = rawRealName ? rawRealName.toUpperCase() : '—';
    const primaryName = (rawRealName || identity?.callName || 'BELUM ADA NAMA').toUpperCase();
    const faceClaimLabel = (
      biodata.faceClaim.trim() ||
      identity?.callName ||
      'DRAEVEN MEMBER'
    ).toUpperCase();

    const rawGen = biodata.traineeGen.trim();
    const cleanGen = rawGen.replace(/[^a-zA-Z0-9\s-]/g, '').trim().toUpperCase();
    const genText = cleanGen
      ? /^GEN\b/.test(cleanGen)
        ? cleanGen
        : `GEN ${cleanGen}`
      : 'GEN —';
    const cleanLine = biodata.traineeLine.trim();
    const lineText = cleanLine ? `${cleanLine} LINE` : 'LINE —';

    const cleanVocalColor =
      biodata.vocalColor.trim() ||
      vocalSummary?.vocalArchetype ||
      (isTraineeDivision ? 'Harmonic Resonance' : 'Agency Covenant');
    const cleanMotto =
      biodata.motto.trim() || 'Beyond Reality, Beneath Existence.';
    const cleanUnit =
      biodata.unitLabel.trim() ||
      (vocalSummary?.recommendedRole
        ? vocalSummary.recommendedRole
        : identity?.dominionName
        ? `SECTOR ${identity.dominionName.toUpperCase()}`
        : "DRAEVEN'S ROSTER");

    return {
      primaryName,
      realName,
      callName,
      dominionText,
      coordText,
      sealCode,
      faceClaimLabel,
      division: effectiveDivision,
      isTrainee: isTraineeDivision,
      genText,
      lineText,
      vocalColor: cleanVocalColor,
      motto: cleanMotto,
      unitLabel: cleanUnit.toUpperCase(),
      spiritId: resolvedSpirit?.id ?? null,
      spiritName: resolvedSpirit ? resolvedSpirit.name : 'BELUM TERIKAT',
      spiritElement: resolvedSpirit ? resolvedSpirit.element : 'Ambil Kuis Roh',
      spiritAccent: resolvedSpirit?.accentColor ?? colors.accentColor,
      powerName: resolvedPower ? resolvedPower.name : 'BELUM TERUNGKAP',
      powerElement: resolvedPower ? resolvedPower.element : 'Ikuti Uji Kekuatan',
      powerAccent: resolvedPower?.accentColor ?? colors.accentColor,
    };
  };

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
      const [logoImg, customAvatarImg] = await Promise.all([
        loadImg(DRAEVEN_LOGO_URL),
        avatarDataUrl ? loadImg(avatarDataUrl) : Promise.resolve(null),
      ]);
      if (cancelled) return;

      if (canvas.width !== activeSpec.width) canvas.width = activeSpec.width;
      if (canvas.height !== activeSpec.height) canvas.height = activeSpec.height;

      renderIdentityCardTemplate({
        ctx,
        W: activeSpec.width,
        H: activeSpec.height,
        sizeId: cardSizeId,
        styleId: cardStyleId,
        colors,
        data: buildRenderData(),
        logoImg,
        portraitImg: customAvatarImg ?? logoImg,
      });
    };

    void draw();

    return () => {
      cancelled = true;
    };
  }, [
    identity,
    biodata,
    avatarDataUrl,
    cardSizeId,
    cardStyleId,
    activeSpec,
    colors,
    resolvedSpirit,
    resolvedPower,
    effectiveDivision,
    isTraineeDivision,
    vocalSummary,
  ]);

  const handleAvatarUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        playLock();
        setAvatarDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadCard = async () => {
    playLock();

    const loadImg = (src: string): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    const [logoImg, customAvatarImg] = await Promise.all([
      loadImg(DRAEVEN_LOGO_URL),
      avatarDataUrl ? loadImg(avatarDataUrl) : Promise.resolve(null),
    ]);

    const safeName = (biodata.realName || identity?.callName || 'ANGGOTA')
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '-');
    const sizeSlug = activeSpec.id.replace(':', 'x');

    const res = await exportCanvasAtQuality({
      baseWidth: activeSpec.width,
      baseHeight: activeSpec.height,
      qualityId: exportQuality,
      formatId: exportFormat,
      filenameBase: `DRAEVEN-CARD-${cardStyleId.toUpperCase()}-${safeName}-${sizeSlug}`,
      render: (octx) => {
        renderIdentityCardTemplate({
          ctx: octx,
          W: activeSpec.width,
          H: activeSpec.height,
          sizeId: cardSizeId,
          styleId: cardStyleId,
          colors,
          data: buildRenderData(),
          logoImg,
          portraitImg: customAvatarImg ?? logoImg,
        });
      },
    });

    setDownloadMessage(
      `Kartu ${activeSpec.label} (${res.width}×${res.height}px .${res.ext.toUpperCase()}) berhasil diunduh!`
    );
    window.setTimeout(() => setDownloadMessage(null), 3500);
  };

  return (
    <div className="space-y-6">
      {!identity && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#BFC8C1]/20 bg-[#0D1310] p-5">
          <div>
            <p className="text-xs font-mono tracking-[0.18em] text-[#2A7A53]">
              DATA IDENTITAS BELUM TERISI
            </p>
            <p className="mt-1 text-sm text-[#BFC8C1]/85">
              Lengkapi kuis identitas terlebih dahulu agar nama panggilan fantasi, wilayah tinggal,
              dan koordinat otomatis terisi ke kartumu.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              playClick();
              onGoToQuiz();
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-4 py-2 text-xs font-medium tracking-[0.14em] text-[#E7ECE8] hover:bg-[#2A7A53] whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>BUKA KUIS IDENTITAS</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Style, Size, Colors & Biodata Form */}
        <div className="lg:col-span-5 rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-5 sm:p-6 space-y-5">
          <div className="border-b border-[#BFC8C1]/12 pb-3">
            <div className="flex items-center gap-2 text-xs font-mono tracking-[0.18em] text-[#2A7A53]">
              <IdCard className="h-4 w-4" aria-hidden="true" />
              <span>GAYA, BIODATA &amp; WARNA KARTU</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#BFC8C1]/80">
              Pilih gaya desain kartu identitas, atur kolom Trainee (Gen &amp; Line), Roh Pelindung,
              Kekuatan, dan palet warna untuk dicetak hingga kualitas Ultra HD.
            </p>
          </div>

          {/* Read-only Prefilled Summary */}
          <div className="rounded-xl border border-[#2A7A53]/40 bg-[#080B09] p-3.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[#7E8982]">NAMA FANTASI</span>
              <span className="font-serif text-base font-medium text-[#E7ECE8]">
                {identity?.callName ?? 'Belum ada'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[#7E8982]">WILAYAH &amp; SEKTOR</span>
              <span className="font-mono text-[#6EE7B7]">
                {identity ? `${identity.dominionName} · ${identity.sectorCode}` : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[#7E8982]">ROH PELINDUNG</span>
              <span className="font-mono text-[#E7ECE8]">
                {resolvedSpirit ? resolvedSpirit.name : 'Belum terikat'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[#7E8982]">KEKUATAN</span>
              <span className="font-mono text-[#6EE7B7]">
                {resolvedPower ? resolvedPower.name : 'Belum terungkap'}
              </span>
            </div>
            {vocalSummary && (
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[#7E8982]">POSISI RVN</span>
                <span className="font-mono text-[#E7ECE8]">{vocalSummary.recommendedRole}</span>
              </div>
            )}
          </div>

          <div className="space-y-4">
            {/* 1. Card Style Picker */}
            <div>
              <span className="flex items-center gap-1.5 text-[11px] font-mono tracking-[0.14em] text-[#BFC8C1] mb-2">
                <Layers className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
                <span>PILIH GAYA KARTU IDENTITAS</span>
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CARD_STYLES.map((st) => {
                  const selected = st.id === cardStyleId;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        playClick();
                        setCardStyleId(st.id);
                      }}
                      className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors ${
                        selected
                          ? 'border-[#6EE7B7] bg-[#10251B] text-[#E7ECE8]'
                          : 'border-[#BFC8C1]/20 bg-[#080B09] text-[#BFC8C1] hover:border-[#2A7A53]'
                      }`}
                    >
                      <span className="font-mono text-[10px] tracking-[0.14em] text-[#6EE7B7]">
                        {st.code}
                      </span>
                      <span className="mt-0.5 text-xs font-semibold text-[#E7ECE8]">
                        {st.label}
                      </span>
                      <span className="mt-0.5 text-[11px] leading-snug text-[#7E8982]">
                        {st.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Card Ratio / Size Picker */}
            <div>
              <span className="flex items-center gap-1.5 text-[11px] font-mono tracking-[0.14em] text-[#BFC8C1] mb-2">
                <Maximize className="h-3.5 w-3.5 text-[#2A7A53]" aria-hidden="true" />
                <span>UKURAN / RASIO KARTU</span>
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2">
                {CARD_SIZES.map((spec) => {
                  const selected = spec.id === cardSizeId;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      onClick={() => {
                        playClick();
                        setCardSizeId(spec.id);
                      }}
                      className={`flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        selected
                          ? 'border-[#6EE7B7] bg-[#10251B] text-[#E7ECE8]'
                          : 'border-[#BFC8C1]/20 bg-[#080B09] text-[#BFC8C1] hover:border-[#2A7A53]'
                      }`}
                    >
                      <span className="font-mono text-xs font-semibold tracking-wider text-[#6EE7B7]">
                        {spec.label}
                      </span>
                      <span className="text-[11px] text-[#E7ECE8]/90">{spec.sublabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Color Adjustment Section */}
            <div className="rounded-xl border border-[#BFC8C1]/18 bg-[#080B09] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-mono tracking-[0.14em] text-[#BFC8C1]">
                  <Palette className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
                  <span>SESUAIKAN WARNA KARTU</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setColors(DEFAULT_CARD_COLORS);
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
                        setColors({ ...preset });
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
                  <span>INTENSITAS GRADASI FOTO</span>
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

            {/* 4. Biodata Fields */}
            <div>
              <label
                htmlFor="biodata-name"
                className="block text-[11px] font-mono tracking-[0.14em] text-[#BFC8C1] mb-1.5"
              >
                1. NAMA / NICKNAME
              </label>
              <input
                id="biodata-name"
                type="text"
                maxLength={32}
                value={biodata.realName}
                onChange={(e) => setBiodata((p) => ({ ...p, realName: e.target.value }))}
                placeholder="Contoh: Raka / @raka.rvn"
                className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="biodata-fc"
                className="block text-[11px] font-mono tracking-[0.14em] text-[#BFC8C1] mb-1.5"
              >
                2. FACE CLAIM (NAMA DI KARTU)
              </label>
              <input
                id="biodata-fc"
                type="text"
                maxLength={36}
                value={biodata.faceClaim}
                onChange={(e) => setBiodata((p) => ({ ...p, faceClaim: e.target.value }))}
                placeholder="Contoh: MAKI (&TEAM) atau WONYOUNG"
                className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="biodata-division"
                className="block text-[11px] font-mono tracking-[0.14em] text-[#BFC8C1] mb-1.5"
              >
                3. POSISI / DIVISI
              </label>
              <select
                id="biodata-division"
                value={
                  DIVISION_OPTIONS.includes(biodata.division) ||
                  biodata.division === CUSTOM_DIVISION_VALUE
                    ? biodata.division
                    : CUSTOM_DIVISION_VALUE
                }
                onChange={(e) => {
                  playClick();
                  setBiodata((p) => ({ ...p, division: e.target.value }));
                }}
                className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-sm text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
              >
                {DIVISION_OPTIONS.map((div) => (
                  <option key={div} value={div}>
                    {div}
                  </option>
                ))}
                <option value={CUSTOM_DIVISION_VALUE}>Isi Sendiri (Custom)</option>
              </select>

              {(biodata.division === CUSTOM_DIVISION_VALUE ||
                !DIVISION_OPTIONS.includes(biodata.division)) && (
                <input
                  id="biodata-division-custom"
                  type="text"
                  maxLength={36}
                  value={biodata.customDivision}
                  onChange={(e) =>
                    setBiodata((p) => ({
                      ...p,
                      division: CUSTOM_DIVISION_VALUE,
                      customDivision: e.target.value,
                    }))
                  }
                  placeholder="Tulis posisi / divisi kamu sendiri..."
                  aria-label="Isi posisi atau divisi sendiri"
                  className="mt-2.5 w-full rounded-xl border border-[#2A7A53]/55 bg-[#080B09] px-3.5 py-2.5 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#6EE7B7] focus:outline-none"
                />
              )}

              {/* Always-available IDC columns: GEN (Generasi) & LINE (Tahun Lahir) */}
              <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-[#2A7A53]/45 bg-[#10251B]/45 p-3">
                <div>
                  <label
                    htmlFor="biodata-trainee-gen"
                    className="block text-[10px] font-mono tracking-[0.12em] text-[#6EE7B7] mb-1"
                  >
                    GEN (GENERASI)
                  </label>
                  <input
                    id="biodata-trainee-gen"
                    type="text"
                    maxLength={10}
                    value={biodata.traineeGen}
                    onChange={(e) =>
                      setBiodata((p) => ({
                        ...p,
                        traineeGen: e.target.value.replace(/[^a-zA-Z0-9\s-]/g, ''),
                      }))
                    }
                    placeholder="Contoh: 1 / 02 / ALPHA"
                    className="w-full rounded-lg border border-[#BFC8C1]/25 bg-[#080B09] px-3 py-2 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#6EE7B7] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="biodata-trainee-line"
                    className="block text-[10px] font-mono tracking-[0.12em] text-[#6EE7B7] mb-1"
                  >
                    LINE (TAHUN LAHIR)
                  </label>
                  <input
                    id="biodata-trainee-line"
                    type="text"
                    maxLength={8}
                    value={biodata.traineeLine}
                    onChange={(e) =>
                      setBiodata((p) => ({ ...p, traineeLine: e.target.value }))
                    }
                    placeholder="Contoh: 2008 / 08"
                    className="w-full rounded-lg border border-[#BFC8C1]/25 bg-[#080B09] px-3 py-2 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#6EE7B7] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* 4b. Guardian Spirit & Power Selection (Auto-synced from Game or Custom) */}
            <div className="rounded-xl border border-[#BFC8C1]/18 bg-[#080B09] p-3.5 space-y-2.5">
              <span className="flex items-center gap-1.5 text-[11px] font-mono tracking-[0.14em] text-[#6EE7B7]">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ROH PELINDUNG &amp; KEKUATAN DI KARTU</span>
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="block text-[10px] font-mono text-[#BFC8C1] mb-1">
                    ROH PELINDUNG
                  </span>
                  <select
                    value={biodata.spiritOverride}
                    onChange={(e) => {
                      playClick();
                      setBiodata((p) => ({
                        ...p,
                        spiritOverride: e.target.value as 'auto' | SpiritId,
                      }));
                    }}
                    className="w-full rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-2.5 py-2 text-xs text-[#E7ECE8]"
                  >
                    <option value="auto">
                      Sesuai Game ({savedSpiritBond ? MYTH_SPIRITS[savedSpiritBond.spiritId].name : 'Belum Ada'})
                    </option>
                    {Object.values(MYTH_SPIRITS).map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="block text-[10px] font-mono text-[#BFC8C1] mb-1">
                    JENIS KEKUATAN
                  </span>
                  <select
                    value={biodata.powerOverride}
                    onChange={(e) => {
                      playClick();
                      setBiodata((p) => ({ ...p, powerOverride: e.target.value }));
                    }}
                    className="w-full rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-2.5 py-2 text-xs text-[#E7ECE8]"
                  >
                    <option value="auto">
                      Sesuai Game ({savedPowerProfile ? savedPowerProfile.name : 'Belum Ada'})
                    </option>
                    {Object.values(POWER_PROFILES).map((pw) => (
                      <option key={pw.id} value={pw.id}>
                        {pw.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {/* 4c. Vocal Color, Unit & Motto Kartu */}
            <div className="rounded-xl border border-[#BFC8C1]/18 bg-[#080B09] p-3.5 space-y-3">
              <span className="flex items-center gap-1.5 text-[11px] font-mono tracking-[0.14em] text-[#6EE7B7]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>DETAIL KARAKTER &amp; MOTTO KARTU</span>
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="biodata-vocal-color"
                    className="block text-[10px] font-mono text-[#BFC8C1] mb-1"
                  >
                    WARNA SUARA / SPESIALISASI
                  </label>
                  <input
                    id="biodata-vocal-color"
                    type="text"
                    maxLength={40}
                    value={biodata.vocalColor}
                    onChange={(e) => setBiodata((p) => ({ ...p, vocalColor: e.target.value }))}
                    placeholder={vocalSummary?.vocalArchetype || 'Misal: Velvet Tenor / Rap'}
                    className="w-full rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-2.5 py-2 text-xs text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="biodata-unit-label"
                    className="block text-[10px] font-mono text-[#BFC8C1] mb-1"
                  >
                    UNIT / AFILIASI (OPSIONAL)
                  </label>
                  <input
                    id="biodata-unit-label"
                    type="text"
                    maxLength={36}
                    value={biodata.unitLabel}
                    onChange={(e) => setBiodata((p) => ({ ...p, unitLabel: e.target.value }))}
                    placeholder={vocalSummary?.recommendedRole || 'Misal: Main Vocal / Unit'}
                    className="w-full rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-2.5 py-2 text-xs text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="biodata-motto"
                  className="block text-[10px] font-mono text-[#BFC8C1] mb-1"
                >
                  MOTTO / QUOTE KARTU
                </label>
                <input
                  id="biodata-motto"
                  type="text"
                  maxLength={72}
                  value={biodata.motto}
                  onChange={(e) => setBiodata((p) => ({ ...p, motto: e.target.value }))}
                  placeholder="Beyond Reality, Beneath Existence."
                  className="w-full rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-2.5 py-2 text-xs text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <span className="block text-[11px] font-mono tracking-[0.14em] text-[#BFC8C1] mb-1.5">
                5. FOTO FACE CLAIM / AVATAR KARTU
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2 text-xs text-[#E7ECE8] hover:border-[#2A7A53]">
                  <ImagePlus className="h-3.5 w-3.5 text-[#2A7A53]" aria-hidden="true" />
                  <span>{avatarDataUrl ? 'Ganti Foto Face Claim' : 'Unggah Foto Face Claim'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="sr-only"
                  />
                </label>
                {avatarDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setAvatarDataUrl(null);
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-transparent px-3 py-2 text-xs text-[#7E8982] hover:text-[#E7ECE8]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pakai Logo DRAEVEN</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live High-Res Canvas Card Preview + Export Quality & Download Button */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-[#BFC8C1]/20 bg-[#0B110E] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
                <Maximize className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  PRATINJAU {activeSpec.label} ({activeSpec.width} × {activeSpec.height} PX)
                </span>
              </div>
              <span className="text-[11px] font-mono text-[#7E8982]">
                {activeSpec.sublabel.toUpperCase()} · {exportFormat.toUpperCase()}
              </span>
            </div>

            <div className="flex items-center justify-center rounded-xl border border-[#BFC8C1]/15 bg-[#050806] p-3 sm:p-4">
              <canvas
                ref={canvasRef}
                width={activeSpec.width}
                height={activeSpec.height}
                className={`block h-auto rounded-lg shadow-[0_18px_45px_rgba(0,0,0,0.7)] ${activeSpec.aspectClass}`}
                aria-label={`Pratinjau Kartu Keanggotaan DRAEVEN ukuran ${activeSpec.label}`}
              />
            </div>

            <ExportQualitySelector
              baseWidth={activeSpec.width}
              baseHeight={activeSpec.height}
              qualityId={exportQuality}
              formatId={exportFormat}
              onQualityChange={setExportQuality}
              onFormatChange={setExportFormat}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-[#7E8982]">
                Pilih kualitas Standar (1×), HD+ (1.5×), atau Ultra (2×) sebelum mengunduh kartu.
              </p>

              <button
                type="button"
                onClick={handleDownloadCard}
                className="inline-flex min-h-[46px] items-center gap-2.5 rounded-xl border border-[#6EE7B7]/65 bg-[#1D563A] px-6 py-3 text-xs font-medium tracking-[0.15em] text-[#E7ECE8] shadow-[0_0_24px_rgba(42,122,83,0.4)] transition-colors hover:bg-[#2A7A53] whitespace-nowrap"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>
                  UNDUH KARTU ({activeSpec.label} .{exportFormat.toUpperCase()})
                </span>
              </button>
            </div>

            {downloadMessage && (
              <p
                role="status"
                className="rounded-xl border border-[#2A7A53]/55 bg-[#10251B]/80 px-4 py-2.5 text-xs text-[#6EE7B7]"
              >
                {downloadMessage}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
