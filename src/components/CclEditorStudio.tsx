import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Download,
  ImagePlus,
  Layers,
  Lock,
  Minus,
  Palette,
  Plus,
  RotateCcw,
  Sliders,
  Sparkles,
  Type,
  Upload,
  Users,
} from 'lucide-react';
import { DRAEVEN_LOGO_URL } from '../data/draevenData';
import { useSound } from '../audio/SoundContext';
import { hexToRgba, shiftHex } from '../utils/colorUtils';
import {
  exportCanvasAtQuality,
  type ExportFormatId,
  type ExportQualityId,
} from '../utils/exportCanvas';
import { ExportQualitySelector } from './ExportQualitySelector';

type CclMode = 'thumbnail' | 'blank';
type MemberVisualState = 'color' | 'bw' | 'spotlight';

interface CclMemberSlot {
  id: number;
  name: string;
  color: string;
  photoUrl: string | null;
  visualState: MemberVisualState;
  zoom: number; // 100..220 (%)
  offsetX: number; // -100..100 (%)
  offsetY: number; // -100..100 (%)
}

interface PhotoGradeSettings {
  brightness: number; // 70..145 (%)
  contrast: number; // 75..155 (%)
  saturation: number; // 50..180 (%)
  warmth: number; // -35..35
  hdSharpen: number; // 0..100 (%)
}

interface DominantGradientSettings {
  colorStart: string;
  colorEnd: string;
  bottomBgColor: string;
  bleedHeight: number; // 8..70 (%)
  bleedOpacity: number; // 15..100 (%)
  photoStripPct: number; // 38..72 (%)
}

interface ThumbnailTitleSettings {
  mainTitle: string;
  scriptSubtitle: string;
  artistLine: string;
  creditLine: string;
  mainFontFamily: string;
  scriptFontFamily: string;
  memberFontStyle: string;
  importedMainFontName: string | null;
  importedScriptFontName: string | null;
  mainFontSize: number; // 70..230
  scriptFontSize: number; // 50..170
  mainOffsetY: number; // -60..60
  scriptOffsetY: number; // -60..60
  titleColor1: string;
  titleColor2: string;
  mainShadowOpacity: number; // 0..100
  mainLetterSpacing: number; // -8..45
}

const MAX_MEMBERS = 24;

const DEFAULT_MEMBER_PALETTE = [
  '#F59E0B',
  '#A855F7',
  '#EC4899',
  '#38BDF8',
  '#F97316',
  '#EAB308',
  '#34D399',
  '#F43F5E',
  '#60A5FA',
  '#C084FC',
  '#2DD4BF',
  '#FB7185',
];

const MEMBER_FONT_STYLES = [
  {
    id: 'jakarta-clean',
    label: 'Minimalis Elegan (Plus Jakarta)',
    fontPrefix: '600',
    family: '"Plus Jakarta Sans", sans-serif',
  },
  {
    id: 'cormorant-serif',
    label: 'Serif Klasik (Cormorant)',
    fontPrefix: '600',
    family: '"Cormorant Garamond", Georgia, serif',
  },
  {
    id: 'cormorant-italic',
    label: 'Serif Miring Halus (Cormorant Italic)',
    fontPrefix: 'italic 600',
    family: '"Cormorant Garamond", Georgia, serif',
  },
  {
    id: 'georgia-classic',
    label: 'Editorial Sederhana (Georgia)',
    fontPrefix: '500',
    family: 'Georgia, "Times New Roman", serif',
  },
];

const BUILTIN_TITLE_FONTS = [
  { label: 'Condensed Impact', family: 'Impact, "Arial Narrow", sans-serif' },
  { label: 'Cormorant Luxury Serif', family: '"Cormorant Garamond", Georgia, serif' },
  { label: 'Plus Jakarta Bold', family: '"Plus Jakarta Sans", sans-serif' },
  { label: 'Heavy Display', family: '"Arial Black", Gadget, sans-serif' },
  { label: 'Tech Mono', family: '"JetBrains Mono", monospace' },
];

const BUILTIN_SCRIPT_FONTS = [
  { label: 'Cormorant Italic Elegan', family: '"Cormorant Garamond", Georgia, serif' },
  { label: 'Signature Script', family: '"Brush Script MT", "Segoe Script", cursive' },
  { label: 'Jakarta Clean', family: '"Plus Jakarta Sans", sans-serif' },
];

const DEFAULT_MEMBERS: CclMemberSlot[] = Array.from({ length: MAX_MEMBERS }, (_, i) => ({
  id: i + 1,
  name: `Member ${i + 1}`,
  color: DEFAULT_MEMBER_PALETTE[i % DEFAULT_MEMBER_PALETTE.length],
  photoUrl: null,
  visualState: 'color',
  zoom: 100,
  offsetX: 0,
  offsetY: 0,
}));

const DEFAULT_PHOTO_GRADE: PhotoGradeSettings = {
  brightness: 104,
  contrast: 112,
  saturation: 116,
  warmth: 0,
  hdSharpen: 35,
};

const DEFAULT_DOMINANT_GRADIENT: DominantGradientSettings = {
  colorStart: '#1D563A',
  colorEnd: '#2563EB',
  bottomBgColor: '#F5F7F6',
  bleedHeight: 28,
  bleedOpacity: 75,
  photoStripPct: 52,
};

const DEFAULT_THUMB_TITLE: ThumbnailTitleSettings = {
  mainTitle: 'CHOOM',
  scriptSubtitle: 'Cover',
  artistLine: 'DRAEVEN UNIT ( 드래븐 )',
  creditLine: '( COLOR CODED LYRICS BY DRAEVEN )',
  mainFontFamily: BUILTIN_TITLE_FONTS[0].family,
  scriptFontFamily: BUILTIN_SCRIPT_FONTS[0].family,
  memberFontStyle: MEMBER_FONT_STYLES[0].id,
  importedMainFontName: null,
  importedScriptFontName: null,
  mainFontSize: 175,
  scriptFontSize: 118,
  mainOffsetY: 0,
  scriptOffsetY: 14,
  titleColor1: '#2563EB',
  titleColor2: '#10B981',
  mainShadowOpacity: 52,
  mainLetterSpacing: 2,
};

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Applies fast 3x3 unsharp convolution kernel to an ImageData buffer for genuine HD crispness.
 */
function applyHdSharpen(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  strengthPct: number
) {
  if (strengthPct <= 0 || width < 4 || height < 4) return;
  try {
    const k = (strengthPct / 100) * 0.65;
    const srcData = ctx.getImageData(0, 0, width, height);
    const src = srcData.data;
    const outData = ctx.createImageData(width, height);
    const dst = outData.data;

    dst.set(src);

    const centerWeight = 1 + 4 * k;
    for (let y = 1; y < height - 1; y++) {
      const row = y * width;
      for (let x = 1; x < width - 1; x++) {
        const idx = (row + x) * 4;
        const top = idx - width * 4;
        const bottom = idx + width * 4;
        const left = idx - 4;
        const right = idx + 4;

        for (let c = 0; c < 3; c++) {
          const val =
            src[idx + c] * centerWeight -
            k * (src[top + c] + src[bottom + c] + src[left + c] + src[right + c]);
          dst[idx + c] = val < 0 ? 0 : val > 255 ? 255 : val;
        }
        dst[idx + 3] = src[idx + 3];
      }
    }
    ctx.putImageData(outData, 0, 0);
  } catch {
    // Skip sharpen if canvas is tainted
  }
}

/**
 * Full-bleed edge-to-edge member portrait crop with color grading + optional B&W + HD sharpening.
 * Guarantees ZERO empty side/top/bottom gaps regardless of photo aspect ratio or pan offsets.
 */
function drawSpacedGradientTitle(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  maxWidth: number,
  letterSpacing: number,
  color1: string,
  color2: string,
  shadowOpacityPct: number
) {
  const chars = Array.from(text);
  if (chars.length === 0) return;

  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const rawTotalW =
    widths.reduce((acc, w) => acc + w, 0) + Math.max(0, chars.length - 1) * letterSpacing;
  const effectiveW = Math.max(40, rawTotalW);
  const fitScale = effectiveW > maxWidth ? maxWidth / effectiveW : 1;

  ctx.save();
  ctx.translate(cx, cy);
  if (fitScale < 1) {
    ctx.scale(fitScale, fitScale);
  }

  const gradHalf = Math.max(210, effectiveW / 2);
  const titleGrad = ctx.createLinearGradient(-gradHalf, 0, gradHalf, 0);
  titleGrad.addColorStop(0, color1);
  titleGrad.addColorStop(1, color2);

  const shadowAlpha = Math.max(0, Math.min(1, shadowOpacityPct / 100));
  if (shadowAlpha > 0) {
    ctx.shadowColor = `rgba(0, 0, 0, ${shadowAlpha.toFixed(3)})`;
    ctx.shadowBlur = 22;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 9;
  } else {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  }

  ctx.fillStyle = titleGrad;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let cursor = -rawTotalW / 2;
  for (let i = 0; i < chars.length; i++) {
    const cw = widths[i];
    ctx.fillText(chars[i], cursor + cw / 2, 0);
    cursor += cw + letterSpacing;
  }

  ctx.restore();
}

function createGradedMemberCanvas(
  img: HTMLImageElement,
  slotW: number,
  slotH: number,
  zoomPct: number,
  offsetXPct: number,
  offsetYPct: number,
  grade: PhotoGradeSettings,
  isBw: boolean,
  exportScale = 1
): HTMLCanvasElement {
  const scaleFactor = Math.min(exportScale, (680 * exportScale) / Math.max(1, slotW));
  const bw = Math.max(24, Math.round(slotW * scaleFactor));
  const bh = Math.max(24, Math.round(slotH * scaleFactor));

  const off = document.createElement('canvas');
  off.width = bw;
  off.height = bh;
  const octx = off.getContext('2d');
  if (!octx) return off;

  const zoom = Math.max(1, zoomPct / 100);
  const coverScale = Math.max(bw / img.width, bh / img.height) * zoom;
  const dw = img.width * coverScale;
  const dh = img.height * coverScale;

  // Pan strictly inside the excess overflow so the photo ALWAYS stays 100% full-bleed edge-to-edge!
  const maxPanX = Math.max(0, (dw - bw) / 2);
  const maxPanY = Math.max(0, (dh - bh) / 2);
  const dx = (bw - dw) / 2 + (offsetXPct / 100) * maxPanX;
  const dy = (bh - dh) / 2 + (offsetYPct / 100) * maxPanY;

  const grayFilter = isBw ? 'grayscale(100%) ' : '';
  octx.filter = `${grayFilter}brightness(${grade.brightness}%) contrast(${grade.contrast}%) saturate(${
    isBw ? 100 : grade.saturation
  }%)`;
  octx.drawImage(img, dx, dy, dw, dh);
  octx.filter = 'none';

  if (!isBw && Math.abs(grade.warmth) > 0) {
    octx.save();
    octx.fillStyle =
      grade.warmth > 0
        ? `rgba(255, 168, 76, ${Math.min(0.26, (grade.warmth / 100) * 0.6)})`
        : `rgba(86, 188, 255, ${Math.min(0.26, (Math.abs(grade.warmth) / 100) * 0.6)})`;
    octx.fillRect(0, 0, bw, bh);
    octx.restore();
  }

  if (grade.hdSharpen > 0) {
    applyHdSharpen(octx, bw, bh, grade.hdSharpen);
  }

  return off;
}

function renderCclCanvasScene(
  ctx: CanvasRenderingContext2D,
  params: {
    mode: CclMode;
    activeMembers: CclMemberSlot[];
    photoGrade: PhotoGradeSettings;
    gradient: DominantGradientSettings;
    thumbTitle: ThumbnailTitleSettings;
    logoImg: HTMLImageElement | null;
    loadedMemberImgs: (HTMLImageElement | null)[];
    exportScale?: number;
  }
) {
  const {
    mode,
    activeMembers,
    photoGrade,
    gradient,
    thumbTitle,
    logoImg,
    loadedMemberImgs,
    exportScale = 1,
  } = params;

  const W = 1920;
  const H = 1080;

  ctx.clearRect(0, 0, W, H);

  // 1. Bottom Area Background
  ctx.fillStyle = gradient.bottomBgColor;
  ctx.fillRect(0, 0, W, H);

  const stripH = Math.round((gradient.photoStripPct / 100) * H);
  const dividerH = 38;
  const colW = W / activeMembers.length;

  const memberFontSpec =
    MEMBER_FONT_STYLES.find((f) => f.id === thumbTitle.memberFontStyle) ??
    MEMBER_FONT_STYLES[0];

  // 2. Top Full-Bleed Member Photo Strip (1..24 vertical slots dynamically narrowed)
  activeMembers.forEach((member, idx) => {
    const sx = Math.round(idx * colW);
    const sw = idx === activeMembers.length - 1 ? W - sx : Math.round(colW);
    const memberImg = loadedMemberImgs[idx];
    const isBw = mode === 'blank' && member.visualState === 'bw';
    const isSpotlight = mode === 'blank' && member.visualState === 'spotlight';

    ctx.save();
    ctx.beginPath();
    ctx.rect(sx, 0, sw, stripH);
    ctx.clip();

    if (memberImg) {
      const gradedCanvas = createGradedMemberCanvas(
        memberImg,
        sw,
        stripH,
        member.zoom,
        member.offsetX,
        member.offsetY,
        photoGrade,
        isBw,
        exportScale
      );
      ctx.drawImage(gradedCanvas, sx, 0, sw, stripH);
    } else {
      const phGrad = ctx.createLinearGradient(sx, 0, sx, stripH);
      phGrad.addColorStop(0, isBw ? '#181A19' : shiftHex(member.color, -0.78));
      phGrad.addColorStop(0.55, isBw ? '#272928' : shiftHex(member.color, -0.58));
      phGrad.addColorStop(1, isBw ? '#0C0D0D' : shiftHex(member.color, -0.38));
      ctx.fillStyle = phGrad;
      ctx.fillRect(sx, 0, sw, stripH);

      if (logoImg) {
        ctx.save();
        ctx.globalAlpha = 0.14;
        const scale = Math.max(sw / logoImg.width, stripH / logoImg.height);
        const dw = logoImg.width * scale;
        const dh = logoImg.height * scale;
        ctx.drawImage(logoImg, sx + (sw - dw) / 2, (stripH - dh) / 2, dw, dh);
        ctx.restore();
      }

      ctx.fillStyle = 'rgba(240, 245, 241, 0.42)';
      ctx.font = `600 ${Math.max(11, Math.min(18, Math.round(colW * 0.12)))}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(`SLOT ${idx + 1}`, sx + sw / 2, stripH * 0.48, sw - 12);
    }

    // Smooth dark bottom vignette under member name for effortless legibility
    const nameShade = ctx.createLinearGradient(sx, stripH * 0.72, sx, stripH);
    nameShade.addColorStop(0, 'rgba(0,0,0,0)');
    nameShade.addColorStop(1, 'rgba(0,0,0,0.68)');
    ctx.fillStyle = nameShade;
    ctx.fillRect(sx, stripH * 0.72, sw, stripH * 0.28);

    // Active spotlight highlight in Frame Kosongan Mode
    if (isSpotlight) {
      ctx.strokeStyle = member.color;
      ctx.lineWidth = Math.max(4, Math.min(10, Math.round(colW * 0.04)));
      ctx.strokeRect(sx + 3, 3, sw - 6, stripH - 6);
      ctx.fillStyle = hexToRgba(member.color, 0.12);
      ctx.fillRect(sx, 0, sw, stripH);
    }

    // Crisp slender divider seam between vertical slots
    if (idx > 0) {
      const seamW = activeMembers.length > 10 ? 1.5 : 2.5;
      ctx.fillStyle = isSpotlight ? member.color : 'rgba(245, 247, 246, 0.78)';
      ctx.fillRect(sx - seamW / 2, 0, seamW, stripH);
    }

    // Simple & Elegant Member Name Typography (Clean fill + soft drop shadow)
    const nameFontSize = Math.max(15, Math.min(40, Math.round(colW * 0.2)));
    ctx.font = `${memberFontSpec.fontPrefix} ${nameFontSize}px ${memberFontSpec.family}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    const displayName = member.name.trim() || `Member ${idx + 1}`;
    const textY = stripH - (activeMembers.length > 12 ? 15 : 18);
    const maxNameW = Math.max(24, sw - 14);

    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;

    ctx.fillStyle = isBw ? '#F3F4F6' : member.color;
    ctx.fillText(displayName, sx + sw / 2, textY, maxNameW);
    ctx.restore();
  });

  // 3. Dominant Gradient Middle Divider Bar (PERMANENT NON-REMOVABLE DRAEVEN'S WATERMARK!)
  const divY = stripH;
  const divGrad = ctx.createLinearGradient(0, divY, W, divY);
  divGrad.addColorStop(0, gradient.colorStart);
  divGrad.addColorStop(1, gradient.colorEnd);
  ctx.fillStyle = divGrad;
  ctx.fillRect(0, divY, W, dividerH);

  // Soft Dominant Gradient Bleed fading smoothly down into the bottom zone
  const bleedH = Math.round(((H - divY - dividerH) * gradient.bleedHeight) / 100);
  if (bleedH > 0) {
    const bleedAlpha = Math.max(0, Math.min(1, gradient.bleedOpacity / 100));
    const bleedHoriz = ctx.createLinearGradient(0, 0, W, 0);
    bleedHoriz.addColorStop(0, hexToRgba(gradient.colorStart, bleedAlpha));
    bleedHoriz.addColorStop(1, hexToRgba(gradient.colorEnd, bleedAlpha));

    ctx.save();
    ctx.fillStyle = bleedHoriz;
    ctx.fillRect(0, divY + dividerH, W, bleedH);

    const fadeOut = ctx.createLinearGradient(0, divY + dividerH, 0, divY + dividerH + bleedH);
    fadeOut.addColorStop(0, hexToRgba(gradient.bottomBgColor, 0));
    fadeOut.addColorStop(0.6, hexToRgba(gradient.bottomBgColor, 0.72));
    fadeOut.addColorStop(1, hexToRgba(gradient.bottomBgColor, 1));
    ctx.fillStyle = fadeOut;
    ctx.fillRect(0, divY + dividerH, W, bleedH);
    ctx.restore();
  }

  // Locked DRAEVEN'S ENTERTAINMENT Bar Text + Crest Logo (CANNOT BE REMOVED!)
  ctx.save();
  const centerTitle = "D R A E V E N ' S   E N T E R T A I N M E N T";
  ctx.fillStyle = '#F8FAF9';
  ctx.font = '700 18px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 4;
  ctx.fillText(centerTitle, W / 2 + 16, divY + 25);

  if (logoImg) {
    const crestR = 13;
    const crestX = W / 2 - ctx.measureText(centerTitle).width / 2 - 14;
    const crestY = divY + dividerH / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(crestX, crestY, crestR, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(logoImg, crestX - crestR, crestY - crestR, crestR * 2, crestR * 2);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(crestX, crestY, crestR, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();

  // 4. MODE SPECIFIC LOWER AREA
  const lowerTop = divY + dividerH;
  const lowerH = H - lowerTop;

  if (mode === 'thumbnail') {
    const centerY = lowerTop + lowerH * 0.5 + thumbTitle.mainOffsetY;

    // Main Big Gradient Title with Font-Shaped Shadow & Adjustable Letter Spacing (NO Round Ellipse!)
    ctx.save();
    const mainText = (thumbTitle.mainTitle || 'CHOOM').toUpperCase();
    ctx.font = `900 ${thumbTitle.mainFontSize}px ${thumbTitle.mainFontFamily}`;
    drawSpacedGradientTitle(
      ctx,
      mainText,
      W / 2,
      centerY - 28,
      W - 120,
      thumbTitle.mainLetterSpacing,
      thumbTitle.titleColor1,
      thumbTitle.titleColor2,
      thumbTitle.mainShadowOpacity
    );
    ctx.restore();

    // Overlapping Elegant Script Subtitle
    if (thumbTitle.scriptSubtitle.trim()) {
      ctx.save();
      const subY = centerY + thumbTitle.scriptOffsetY;
      ctx.font = `italic 600 ${thumbTitle.scriptFontSize}px ${thumbTitle.scriptFontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 10;
      ctx.strokeStyle = gradient.bottomBgColor;
      ctx.strokeText(thumbTitle.scriptSubtitle, W / 2, subY, W - 180);

      ctx.shadowColor = `rgba(0,0,0,${Math.min(0.75, (thumbTitle.mainShadowOpacity / 100) * 0.65).toFixed(2)})`;
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(thumbTitle.scriptSubtitle, W / 2, subY, W - 180);

      ctx.lineWidth = 2.5;
      ctx.strokeStyle = thumbTitle.titleColor1;
      ctx.strokeText(thumbTitle.scriptSubtitle, W / 2, subY, W - 180);
      ctx.restore();
    }

    const bottomTextY = Math.min(H - 68, centerY + thumbTitle.mainFontSize * 0.5 + 46);
    const isDarkBottom =
      parseInt(gradient.bottomBgColor.replace('#', '').slice(0, 2), 16) < 90;
    const subTextColor = isDarkBottom ? '#F0F5F1' : thumbTitle.titleColor1;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = subTextColor;
    ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      thumbTitle.artistLine.toUpperCase() || 'DRAEVEN UNIT',
      W / 2,
      bottomTextY,
      W - 140
    );

    ctx.fillStyle = isDarkBottom ? 'rgba(231, 236, 232, 0.8)' : '#1E293B';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      thumbTitle.creditLine.toUpperCase() || '( COLOR CODED LYRICS BY DRAEVEN )',
      W / 2,
      bottomTextY + 34,
      W - 140
    );
    ctx.restore();
  }

  // 5. PERMANENT NON-REMOVABLE DRAEVEN'S WATERMARK SEAL (Locked in BOTH Modes!)
  const isDarkLower =
    parseInt(gradient.bottomBgColor.replace('#', '').slice(0, 2), 16) < 90;
  ctx.save();
  const wmText = "WM: © DRAEVEN'S ENTERTAINMENT · OFFICIAL CCL";
  ctx.font = '700 14px monospace';
  const wmW = ctx.measureText(wmText).width + 44;
  const wmX = W - wmW - 22;
  const wmY = H - 40;

  drawRoundedRectPath(ctx, wmX, wmY, wmW, 26, 13);
  ctx.fillStyle = isDarkLower ? 'rgba(255,255,255,0.14)' : 'rgba(11, 24, 17, 0.82)';
  ctx.fill();

  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(wmX + 15, wmY + 13, 9, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(logoImg, wmX + 6, wmY + 4, 18, 18);
    ctx.restore();
  }

  ctx.fillStyle = '#F8FAF9';
  ctx.textAlign = 'left';
  ctx.fillText(wmText, wmX + 30, wmY + 18);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.font = '700 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText("© DRAEVEN'S", 14, 22);
  ctx.restore();
}

export function CclEditorStudio() {
  const { playClick, playLock } = useSound();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [mode, setMode] = useState<CclMode>('thumbnail');
  const [memberCount, setMemberCount] = useState<number>(6);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(0);
  const [members, setMembers] = useState<CclMemberSlot[]>(DEFAULT_MEMBERS);
  const [photoGrade, setPhotoGrade] = useState<PhotoGradeSettings>(DEFAULT_PHOTO_GRADE);
  const [gradient, setGradient] = useState<DominantGradientSettings>(DEFAULT_DOMINANT_GRADIENT);
  const [thumbTitle, setThumbTitle] = useState<ThumbnailTitleSettings>(DEFAULT_THUMB_TITLE);
  const [showSampleLyricsGuide, setShowSampleLyricsGuide] = useState<boolean>(false);
  const [fontError, setFontError] = useState<string | null>(null);
  const [exportQuality, setExportQuality] = useState<ExportQualityId>('hd');
  const [exportFormat, setExportFormat] = useState<ExportFormatId>('png');
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  const loadedAssetsRef = useRef<{
    logoImg: HTMLImageElement | null;
    memberImgs: (HTMLImageElement | null)[];
  }>({ logoImg: null, memberImgs: [] });

  const activeMembers = members.slice(0, memberCount);
  const currentSlot = activeMembers[selectedSlotIdx] ?? activeMembers[0];

  useEffect(() => {
    if (selectedSlotIdx >= memberCount) {
      setSelectedSlotIdx(Math.max(0, memberCount - 1));
    }
  }, [memberCount, selectedSlotIdx]);

  // Render full 1920x1080 CCL Canvas (Thumbnail or Blank Lyrics Frame)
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

    const renderCcl = async () => {
      const [logoImg, ...loadedMemberImgs] = await Promise.all([
        loadImg(DRAEVEN_LOGO_URL),
        ...activeMembers.map((m) => (m.photoUrl ? loadImg(m.photoUrl) : Promise.resolve(null))),
      ]);
      if (cancelled) return;
      loadedAssetsRef.current = { logoImg, memberImgs: loadedMemberImgs };

      if (canvas.width !== 1920) canvas.width = 1920;
      if (canvas.height !== 1080) canvas.height = 1080;

      renderCclCanvasScene(ctx, {
        mode,
        activeMembers,
        photoGrade,
        gradient,
        thumbTitle,
        logoImg,
        loadedMemberImgs,
        exportScale: 1,
      });
    };

    void renderCcl();

    return () => {
      cancelled = true;
    };
  }, [mode, activeMembers, photoGrade, gradient, thumbTitle]);

  const updateMember = (idx: number, patch: Partial<CclMemberSlot>) => {
    setMembers((prev) => prev.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  };

  const handleMemberPhotoUpload = (idx: number) => (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        playLock();
        updateMember(idx, { photoUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleImportFont =
    (target: 'main' | 'script') => async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setFontError(null);
      try {
        const buffer = await file.arrayBuffer();
        const familyId = `DraevenCustomFont_${target}_${Date.now()}`;
        const face = new FontFace(familyId, buffer);
        const loaded = await face.load();
        document.fonts.add(loaded);
        playLock();

        if (target === 'main') {
          setThumbTitle((p) => ({
            ...p,
            mainFontFamily: `"${familyId}", sans-serif`,
            importedMainFontName: file.name,
          }));
        } else {
          setThumbTitle((p) => ({
            ...p,
            scriptFontFamily: `"${familyId}", cursive`,
            importedScriptFontName: file.name,
          }));
        }
      } catch {
        setFontError(
          'Gagal memuat file font. Pastikan formatnya .ttf, .otf, .woff, atau .woff2 yang valid.'
        );
      }
    };

  const handleDownloadCclPng = async () => {
    playLock();

    const safeTitle = (thumbTitle.mainTitle || 'CCL')
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '-');
    const suffix = mode === 'thumbnail' ? 'THUMBNAIL' : 'FRAME-LIRIK-KOSONG';

    const { width, height, ext } = await exportCanvasAtQuality({
      baseWidth: 1920,
      baseHeight: 1080,
      qualityId: exportQuality,
      formatId: exportFormat,
      filenameBase: `DRAEVEN-CCL-${safeTitle}-${suffix}`,
      render: (ctx, scale) => {
        renderCclCanvasScene(ctx, {
          mode,
          activeMembers,
          photoGrade,
          gradient,
          thumbTitle,
          logoImg: loadedAssetsRef.current.logoImg,
          loadedMemberImgs: loadedAssetsRef.current.memberImgs,
          exportScale: scale,
        });
      },
    });

    setDownloadSuccess(
      `${mode === 'thumbnail' ? 'Thumbnail CCL' : 'Frame kosongan lirik'} (${width}×${height} ${ext.toUpperCase()}) berhasil diunduh!`
    );
    window.setTimeout(() => setDownloadSuccess(null), 3400);
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              playClick();
              setMode('thumbnail');
            }}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-medium tracking-[0.12em] transition-colors ${
              mode === 'thumbnail'
                ? 'border-[#6EE7B7] bg-[#1D563A] text-[#E7ECE8]'
                : 'border-[#BFC8C1]/20 bg-[#080B09] text-[#BFC8C1] hover:border-[#2A7A53]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>GAMBAR 1 · THUMBNAIL CCL</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playClick();
              setMode('blank');
            }}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-medium tracking-[0.12em] transition-colors ${
              mode === 'blank'
                ? 'border-[#6EE7B7] bg-[#1D563A] text-[#E7ECE8]'
                : 'border-[#BFC8C1]/20 bg-[#080B09] text-[#BFC8C1] hover:border-[#2A7A53]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>GAMBAR 2 · FRAME KOSONGAN LIRIK</span>
          </button>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A7A53]/45 bg-[#080B09] px-3 py-1.5 text-[11px] font-mono text-[#6EE7B7]">
          <Lock className="h-3 w-3" aria-hidden="true" />
          <span>WATERMARK DRAEVEN&apos;S TERKUNCI PERMANEN</span>
        </div>
      </div>

      {/* FULL-WIDTH 16:9 HD LIVE PREVIEW (Shows photos large, clear & 100% full-bleed!) */}
      <div className="rounded-2xl border border-[#BFC8C1]/20 bg-[#0B110E] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
            {mode === 'thumbnail'
              ? 'PRATINJAU PENUH GAMBAR 1 · THUMBNAIL CCL (1920 × 1080)'
              : 'PRATINJAU PENUH GAMBAR 2 · FRAME LIRIK KOSONGAN (1920 × 1080)'}
          </span>

          {mode === 'blank' && (
            <label className="inline-flex items-center gap-2 text-[11px] text-[#BFC8C1] cursor-pointer">
              <input
                type="checkbox"
                checked={showSampleLyricsGuide}
                onChange={(e) => setShowSampleLyricsGuide(e.target.checked)}
                className="accent-[#2A7A53]"
              />
              <span>Simulasi Posisi Lirik (Tidak Ikut Terunduh)</span>
            </label>
          )}
        </div>

        <div className="relative overflow-hidden rounded-xl border border-[#BFC8C1]/20 bg-[#050806]">
          <canvas
            ref={canvasRef}
            width={1920}
            height={1080}
            className="block aspect-video w-full h-auto"
            aria-label="Pratinjau Studio CCL DRAEVEN'S ENTERTAINMENT"
          />

          {mode === 'blank' && showSampleLyricsGuide && (() => {
            const isDarkBottom =
              parseInt(gradient.bottomBgColor.replace('#', '').slice(0, 2), 16) < 90;
            return (
              <div
                aria-hidden="true"
                style={{ top: `${gradient.photoStripPct + 5}%` }}
                className="pointer-events-none absolute inset-x-6 bottom-6 flex flex-col items-center justify-center text-center gap-1.5"
              >
                <p
                  className={`text-xs sm:text-sm font-semibold ${
                    isDarkBottom ? 'text-white/60' : 'text-black/45'
                  }`}
                >
                  어둠 속 빛나는 Emerald · Dark Mystery
                </p>
                <p
                  className={`text-xs sm:text-sm font-medium ${
                    isDarkBottom ? 'text-white/50' : 'text-black/40'
                  }`}
                >
                  eodum sok bitnaneun Emerald · Dark Mystery
                </p>
                <p
                  className={`text-sm sm:text-base font-bold ${
                    isDarkBottom ? 'text-white/75' : 'text-black/55'
                  }`}
                >
                  Shining Emerald in the darkness · Contoh Posisi Lirik di APK
                </p>
              </div>
            );
          })()}
        </div>

        <ExportQualitySelector
          baseWidth={1920}
          baseHeight={1080}
          qualityId={exportQuality}
          formatId={exportFormat}
          onQualityChange={setExportQuality}
          onFormatChange={setExportFormat}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#BFC8C1]/80 max-w-2xl">
            {mode === 'thumbnail'
              ? 'Foto member otomatis memenuhi penuh lebar & tinggi kotak tanpa ruang kosong. Jika jumlah member ditambah, kolom foto otomatis menyempit rapi.'
              : 'Area bawah dibiarkan kosongan bersih untuk menambahkan lirik di CapCut / Alight Motion / VN. Atur status tiap member (Berwarna, B&W, atau Sorot Nyanyi) lalu unduh sesuai kualitas.'}
          </p>

          <button
            type="button"
            onClick={handleDownloadCclPng}
            className="inline-flex min-h-[46px] items-center gap-2.5 rounded-xl border border-[#6EE7B7]/65 bg-[#1D563A] px-6 py-3 text-xs font-medium tracking-[0.15em] text-[#E7ECE8] shadow-[0_0_24px_rgba(42,122,83,0.4)] transition-colors hover:bg-[#2A7A53] whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>
              {mode === 'thumbnail'
                ? `UNDUH THUMBNAIL CCL (.${exportFormat.toUpperCase()})`
                : `UNDUH FRAME KOSONGAN (.${exportFormat.toUpperCase()})`}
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

      {/* CONTROLS GRID UNDERNEATH FULL PREVIEW */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Column 1: Member Count (1..24) & Per-Member Slot Editor + Font Gaya Member */}
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#BFC8C1]/12 pb-3">
              <div className="flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>JUMLAH &amp; FOTO MEMBER ({memberCount})</span>
              </div>

              {/* Stepper - / + */}
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setMemberCount((c) => Math.max(1, c - 1));
                  }}
                  aria-label="Kurangi jumlah member"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#BFC8C1]/25 bg-[#080B09] text-[#E7ECE8] hover:border-[#2A7A53]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-10 text-center font-mono text-sm font-semibold text-[#6EE7B7]">
                  {memberCount}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setMemberCount((c) => Math.min(MAX_MEMBERS, c + 1));
                  }}
                  aria-label="Tambah jumlah member"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#BFC8C1]/25 bg-[#080B09] text-[#E7ECE8] hover:border-[#2A7A53]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Slider 1..24 + Quick Presets */}
            <div className="space-y-2">
              <label className="block text-[10px] font-mono text-[#BFC8C1]">
                <span className="flex justify-between mb-1">
                  <span>ATUR JUMLAH FOTO (OTOMATIS MENYEMPIT BILA BANYAK)</span>
                  <span className="text-[#6EE7B7]">
                    {memberCount} / {MAX_MEMBERS}
                  </span>
                </span>
                <input
                  type="range"
                  min={1}
                  max={MAX_MEMBERS}
                  value={memberCount}
                  onChange={(e) => setMemberCount(Number(e.target.value))}
                  className="w-full accent-[#2A7A53] cursor-pointer"
                />
              </label>

              <div className="flex flex-wrap gap-1.5">
                {[2, 4, 5, 6, 7, 9, 12, 13, 18, 24].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      playClick();
                      setMemberCount(n);
                    }}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                      memberCount === n
                        ? 'border-[#6EE7B7] bg-[#1D563A] text-[#E7ECE8]'
                        : 'border-[#BFC8C1]/20 bg-[#080B09] text-[#BFC8C1] hover:border-[#2A7A53]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {/* Member Font Elegance Picker */}
            <div>
              <label
                htmlFor="ccl-member-font"
                className="block text-[10px] font-mono text-[#BFC8C1] mb-1"
              >
                GAYA FONT NAMA MEMBER
              </label>
              <select
                id="ccl-member-font"
                value={thumbTitle.memberFontStyle}
                onChange={(e) => {
                  playClick();
                  setThumbTitle((p) => ({ ...p, memberFontStyle: e.target.value }));
                }}
                className="w-full rounded-lg border border-[#BFC8C1]/25 bg-[#080B09] px-3 py-2 text-xs text-[#E7ECE8]"
              >
                {MEMBER_FONT_STYLES.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Member Slot Selector Pills */}
            <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
              {activeMembers.map((m, idx) => {
                const selected = idx === selectedSlotIdx;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      playClick();
                      setSelectedSlotIdx(idx);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                      selected
                        ? 'border-[#6EE7B7] bg-[#10251B] text-[#E7ECE8]'
                        : 'border-[#BFC8C1]/20 bg-[#080B09] text-[#BFC8C1] hover:border-[#2A7A53]'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: m.color }}
                      aria-hidden="true"
                    />
                    <span>{m.name || `Member ${idx + 1}`}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Slot Controls */}
            {currentSlot && (
              <div className="rounded-xl border border-[#BFC8C1]/18 bg-[#080B09] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-[#6EE7B7]">
                    EDIT SLOT #{selectedSlotIdx + 1}
                  </span>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#2A7A53]/70 bg-[#10251B] px-3 py-1.5 text-[11px] text-[#E7ECE8] hover:border-[#6EE7B7]">
                      <ImagePlus className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
                      <span>{currentSlot.photoUrl ? 'Ganti Foto' : 'Unggah Foto'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleMemberPhotoUpload(selectedSlotIdx)}
                        className="sr-only"
                      />
                    </label>
                    {currentSlot.photoUrl && (
                      <button
                        type="button"
                        onClick={() => updateMember(selectedSlotIdx, { photoUrl: null })}
                        className="text-[11px] text-[#7E8982] hover:text-[#E7ECE8]"
                        title="Hapus foto slot ini"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-2.5">
                  <div className="col-span-8">
                    <label className="block text-[10px] font-mono text-[#BFC8C1] mb-1">
                      NAMA MEMBER
                    </label>
                    <input
                      type="text"
                      maxLength={22}
                      value={currentSlot.name}
                      onChange={(e) =>
                        updateMember(selectedSlotIdx, { name: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#BFC8C1]/25 bg-[#0D1310] px-2.5 py-1.5 text-sm text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
                    />
                  </div>
                  <div className="col-span-4">
                    <label className="block text-[10px] font-mono text-[#BFC8C1] mb-1">
                      WARNA PART
                    </label>
                    <label className="flex items-center gap-1.5 rounded-lg border border-[#BFC8C1]/25 bg-[#0D1310] px-2 py-1 cursor-pointer h-[34px]">
                      <input
                        type="color"
                        value={currentSlot.color}
                        onChange={(e) =>
                          updateMember(selectedSlotIdx, { color: e.target.value })
                        }
                        className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <span className="truncate text-[10px] font-mono text-[#E7ECE8]">
                        {currentSlot.color.toUpperCase()}
                      </span>
                    </label>
                  </div>
                </div>

                {/* Quick Member Color Swatches */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-mono text-[#7E8982] mr-1">PILIH CEPAT:</span>
                  {DEFAULT_MEMBER_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        playClick();
                        updateMember(selectedSlotIdx, { color: hex });
                      }}
                      aria-label={`Pilih warna ${hex}`}
                      className={`h-5 w-5 rounded-full border transition-transform hover:scale-110 ${
                        currentSlot.color.toUpperCase() === hex.toUpperCase()
                          ? 'border-white ring-2 ring-[#6EE7B7]/60'
                          : 'border-white/30'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>

                {/* Zoom & Pan X / Y inside Full-Bleed Slot */}
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  <label className="block text-[10px] font-mono text-[#BFC8C1]">
                    <span className="flex justify-between mb-1">
                      <span>ZOOM</span>
                      <span className="text-[#6EE7B7]">{currentSlot.zoom}%</span>
                    </span>
                    <input
                      type="range"
                      min={100}
                      max={220}
                      value={currentSlot.zoom}
                      onChange={(e) =>
                        updateMember(selectedSlotIdx, { zoom: Number(e.target.value) })
                      }
                      className="w-full accent-[#2A7A53] cursor-pointer"
                    />
                  </label>
                  <label className="block text-[10px] font-mono text-[#BFC8C1]">
                    <span className="flex justify-between mb-1">
                      <span>GESER KIRI/KANAN</span>
                      <span className="text-[#6EE7B7]">{currentSlot.offsetX}%</span>
                    </span>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      value={currentSlot.offsetX}
                      onChange={(e) =>
                        updateMember(selectedSlotIdx, { offsetX: Number(e.target.value) })
                      }
                      className="w-full accent-[#2A7A53] cursor-pointer"
                    />
                  </label>
                  <label className="block text-[10px] font-mono text-[#BFC8C1]">
                    <span className="flex justify-between mb-1">
                      <span>GESER ATAS/BAWAH</span>
                      <span className="text-[#6EE7B7]">{currentSlot.offsetY}%</span>
                    </span>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      value={currentSlot.offsetY}
                      onChange={(e) =>
                        updateMember(selectedSlotIdx, { offsetY: Number(e.target.value) })
                      }
                      className="w-full accent-[#2A7A53] cursor-pointer"
                    />
                  </label>
                </div>

                {/* Mode 2 Only: Per-Member B&W vs Color vs Spotlight State */}
                {mode === 'blank' && (
                  <div className="pt-2 border-t border-[#BFC8C1]/12 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono text-[#BFC8C1]">
                        STATUS FOTO DI FRAME LIRIK
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playClick();
                          setMembers((prev) => prev.map((m) => ({ ...m, visualState: 'bw' })));
                        }}
                        className="text-[10px] font-mono text-[#6EE7B7] hover:underline"
                      >
                        Jadikan Semua B&amp;W
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'color', label: 'Berwarna' },
                          { id: 'bw', label: 'B&W (Diam)' },
                          { id: 'spotlight', label: 'Sorot Nyanyi' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            playClick();
                            updateMember(selectedSlotIdx, { visualState: opt.id });
                          }}
                          className={`rounded-lg border px-2 py-1.5 text-[11px] transition-colors ${
                            currentSlot.visualState === opt.id
                              ? 'border-[#6EE7B7] bg-[#1D563A] text-[#E7ECE8]'
                              : 'border-[#BFC8C1]/20 bg-[#0D1310] text-[#BFC8C1] hover:border-[#2A7A53]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Column 2: Photo Grading / HD Sharpen + Dominant Gradient + Thumbnail Title / Font Importer */}
        <div className="space-y-5">
          {/* Photo Color Grading & HD Sharpen */}
          <div className="rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-5 space-y-3.5">
            <div className="flex items-center justify-between border-b border-[#BFC8C1]/12 pb-2.5">
              <div className="flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
                <Sliders className="h-4 w-4" aria-hidden="true" />
                <span>EDIT WARNA FOTO &amp; HD SHARPEN</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setPhotoGrade(DEFAULT_PHOTO_GRADE);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-mono text-[#7E8982] hover:text-[#6EE7B7]"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[10px] font-mono text-[#BFC8C1]">
              <label>
                <span className="flex justify-between mb-1">
                  <span>KETAJAMAN HD</span>
                  <span className="text-[#6EE7B7]">{photoGrade.hdSharpen}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={photoGrade.hdSharpen}
                  onChange={(e) =>
                    setPhotoGrade((p) => ({ ...p, hdSharpen: Number(e.target.value) }))
                  }
                  className="w-full accent-[#2A7A53] cursor-pointer"
                />
              </label>

              <label>
                <span className="flex justify-between mb-1">
                  <span>KONTRAS</span>
                  <span className="text-[#6EE7B7]">{photoGrade.contrast}%</span>
                </span>
                <input
                  type="range"
                  min={75}
                  max={155}
                  value={photoGrade.contrast}
                  onChange={(e) =>
                    setPhotoGrade((p) => ({ ...p, contrast: Number(e.target.value) }))
                  }
                  className="w-full accent-[#2A7A53] cursor-pointer"
                />
              </label>

              <label>
                <span className="flex justify-between mb-1">
                  <span>KECERAHAN</span>
                  <span className="text-[#6EE7B7]">{photoGrade.brightness}%</span>
                </span>
                <input
                  type="range"
                  min={70}
                  max={145}
                  value={photoGrade.brightness}
                  onChange={(e) =>
                    setPhotoGrade((p) => ({ ...p, brightness: Number(e.target.value) }))
                  }
                  className="w-full accent-[#2A7A53] cursor-pointer"
                />
              </label>

              <label>
                <span className="flex justify-between mb-1">
                  <span>SATURASI WARNA</span>
                  <span className="text-[#6EE7B7]">{photoGrade.saturation}%</span>
                </span>
                <input
                  type="range"
                  min={50}
                  max={180}
                  value={photoGrade.saturation}
                  onChange={(e) =>
                    setPhotoGrade((p) => ({ ...p, saturation: Number(e.target.value) }))
                  }
                  className="w-full accent-[#2A7A53] cursor-pointer"
                />
              </label>
            </div>

            <label className="block text-[10px] font-mono text-[#BFC8C1]">
              <span className="flex justify-between mb-1">
                <span>SUHU WARNA (COOL ↔ WARM)</span>
                <span className="text-[#6EE7B7]">
                  {photoGrade.warmth > 0 ? `+${photoGrade.warmth}` : photoGrade.warmth}
                </span>
              </span>
              <input
                type="range"
                min={-35}
                max={35}
                value={photoGrade.warmth}
                onChange={(e) =>
                  setPhotoGrade((p) => ({ ...p, warmth: Number(e.target.value) }))
                }
                className="w-full accent-[#2A7A53] cursor-pointer"
              />
            </label>
          </div>

          {/* Dominant Gradient Adjuster */}
          <div className="rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-5 space-y-3.5">
            <div className="flex items-center justify-between border-b border-[#BFC8C1]/12 pb-2.5">
              <div className="flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
                <Palette className="h-4 w-4" aria-hidden="true" />
                <span>ADJUST GRADASI DOMINAN</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setGradient(DEFAULT_DOMINANT_GRADIENT);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-mono text-[#7E8982] hover:text-[#6EE7B7]"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1 text-[10px] font-mono text-[#BFC8C1]">
                <span>GRADASI KIRI</span>
                <span className="flex items-center gap-1.5 rounded-lg border border-[#BFC8C1]/20 bg-[#080B09] px-2 py-1 cursor-pointer">
                  <input
                    type="color"
                    value={gradient.colorStart}
                    onChange={(e) =>
                      setGradient((p) => ({ ...p, colorStart: e.target.value }))
                    }
                    className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                  <span className="truncate text-[10px] text-[#E7ECE8]">
                    {gradient.colorStart.toUpperCase()}
                  </span>
                </span>
              </label>

              <label className="flex flex-col gap-1 text-[10px] font-mono text-[#BFC8C1]">
                <span>GRADASI KANAN</span>
                <span className="flex items-center gap-1.5 rounded-lg border border-[#BFC8C1]/20 bg-[#080B09] px-2 py-1 cursor-pointer">
                  <input
                    type="color"
                    value={gradient.colorEnd}
                    onChange={(e) =>
                      setGradient((p) => ({ ...p, colorEnd: e.target.value }))
                    }
                    className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                  <span className="truncate text-[10px] text-[#E7ECE8]">
                    {gradient.colorEnd.toUpperCase()}
                  </span>
                </span>
              </label>

              <label className="flex flex-col gap-1 text-[10px] font-mono text-[#BFC8C1]">
                <span>LATAR BAWAH</span>
                <span className="flex items-center gap-1.5 rounded-lg border border-[#BFC8C1]/20 bg-[#080B09] px-2 py-1 cursor-pointer">
                  <input
                    type="color"
                    value={gradient.bottomBgColor}
                    onChange={(e) =>
                      setGradient((p) => ({ ...p, bottomBgColor: e.target.value }))
                    }
                    className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                  <span className="truncate text-[10px] text-[#E7ECE8]">
                    {gradient.bottomBgColor.toUpperCase()}
                  </span>
                </span>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-3 text-[10px] font-mono text-[#BFC8C1] pt-1">
              <label>
                <span className="flex justify-between mb-1">
                  <span>TINGGI FOTO</span>
                  <span className="text-[#6EE7B7]">{gradient.photoStripPct}%</span>
                </span>
                <input
                  type="range"
                  min={38}
                  max={72}
                  value={gradient.photoStripPct}
                  onChange={(e) =>
                    setGradient((p) => ({ ...p, photoStripPct: Number(e.target.value) }))
                  }
                  className="w-full accent-[#2A7A53] cursor-pointer"
                />
              </label>

              <label>
                <span className="flex justify-between mb-1">
                  <span>SEBARAN</span>
                  <span className="text-[#6EE7B7]">{gradient.bleedHeight}%</span>
                </span>
                <input
                  type="range"
                  min={6}
                  max={70}
                  value={gradient.bleedHeight}
                  onChange={(e) =>
                    setGradient((p) => ({ ...p, bleedHeight: Number(e.target.value) }))
                  }
                  className="w-full accent-[#2A7A53] cursor-pointer"
                />
              </label>

              <label>
                <span className="flex justify-between mb-1">
                  <span>PEKAT</span>
                  <span className="text-[#6EE7B7]">{gradient.bleedOpacity}%</span>
                </span>
                <input
                  type="range"
                  min={15}
                  max={100}
                  value={gradient.bleedOpacity}
                  onChange={(e) =>
                    setGradient((p) => ({ ...p, bleedOpacity: Number(e.target.value) }))
                  }
                  className="w-full accent-[#2A7A53] cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Mode 1 Only: Thumbnail Title + Custom Font Import */}
          {mode === 'thumbnail' && (
            <div className="rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-5 space-y-3.5">
              <div className="flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#6EE7B7] border-b border-[#BFC8C1]/12 pb-2.5">
                <Type className="h-4 w-4" aria-hidden="true" />
                <span>JUDUL THUMBNAIL &amp; IMPOR FONT</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="ccl-main-title"
                    className="block text-[10px] font-mono text-[#BFC8C1] mb-1"
                  >
                    JUDUL UTAMA THUMBNAIL
                  </label>
                  <input
                    id="ccl-main-title"
                    type="text"
                    maxLength={24}
                    value={thumbTitle.mainTitle}
                    onChange={(e) =>
                      setThumbTitle((p) => ({ ...p, mainTitle: e.target.value }))
                    }
                    className="w-full rounded-lg border border-[#BFC8C1]/25 bg-[#080B09] px-3 py-2 text-sm text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ccl-script-sub"
                    className="block text-[10px] font-mono text-[#BFC8C1] mb-1"
                  >
                    SUBJUDUL SCRIPT (TUMPANG)
                  </label>
                  <input
                    id="ccl-script-sub"
                    type="text"
                    maxLength={24}
                    value={thumbTitle.scriptSubtitle}
                    onChange={(e) =>
                      setThumbTitle((p) => ({ ...p, scriptSubtitle: e.target.value }))
                    }
                    className="w-full rounded-lg border border-[#BFC8C1]/25 bg-[#080B09] px-3 py-2 text-sm text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="ccl-artist"
                    className="block text-[10px] font-mono text-[#BFC8C1] mb-1"
                  >
                    NAMA GRUP / ARTIS
                  </label>
                  <input
                    id="ccl-artist"
                    type="text"
                    maxLength={40}
                    value={thumbTitle.artistLine}
                    onChange={(e) =>
                      setThumbTitle((p) => ({ ...p, artistLine: e.target.value }))
                    }
                    className="w-full rounded-lg border border-[#BFC8C1]/25 bg-[#080B09] px-3 py-2 text-sm text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ccl-credit"
                    className="block text-[10px] font-mono text-[#BFC8C1] mb-1"
                  >
                    TEKS KREDIT BAWAH
                  </label>
                  <input
                    id="ccl-credit"
                    type="text"
                    maxLength={48}
                    value={thumbTitle.creditLine}
                    onChange={(e) =>
                      setThumbTitle((p) => ({ ...p, creditLine: e.target.value }))
                    }
                    className="w-full rounded-lg border border-[#BFC8C1]/25 bg-[#080B09] px-3 py-2 text-sm text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#2A7A53]/40 bg-[#080B09] p-3.5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="block text-[10px] font-mono text-[#BFC8C1] mb-1">
                      FONT JUDUL UTAMA
                    </span>
                    <select
                      value={thumbTitle.mainFontFamily}
                      onChange={(e) =>
                        setThumbTitle((p) => ({
                          ...p,
                          mainFontFamily: e.target.value,
                          importedMainFontName: null,
                        }))
                      }
                      className="w-full rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-2.5 py-1.5 text-xs text-[#E7ECE8]"
                    >
                      {BUILTIN_TITLE_FONTS.map((f) => (
                        <option key={f.label} value={f.family}>
                          {f.label}
                        </option>
                      ))}
                      {thumbTitle.importedMainFontName && (
                        <option value={thumbTitle.mainFontFamily}>
                          Impor: {thumbTitle.importedMainFontName}
                        </option>
                      )}
                    </select>

                    <label className="mt-1.5 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#6EE7B7]/45 bg-[#10251B] px-2.5 py-1.5 text-[11px] text-[#E7ECE8] hover:border-[#6EE7B7]">
                      <Upload className="h-3 w-3 text-[#6EE7B7]" aria-hidden="true" />
                      <span className="truncate">
                        {thumbTitle.importedMainFontName
                          ? `Font: ${thumbTitle.importedMainFontName}`
                          : 'Impor Font (.ttf / .otf)'}
                      </span>
                      <input
                        type="file"
                        accept=".ttf,.otf,.woff,.woff2"
                        onChange={handleImportFont('main')}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div>
                    <span className="block text-[10px] font-mono text-[#BFC8C1] mb-1">
                      FONT SUBJUDUL SCRIPT
                    </span>
                    <select
                      value={thumbTitle.scriptFontFamily}
                      onChange={(e) =>
                        setThumbTitle((p) => ({
                          ...p,
                          scriptFontFamily: e.target.value,
                          importedScriptFontName: null,
                        }))
                      }
                      className="w-full rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-2.5 py-1.5 text-xs text-[#E7ECE8]"
                    >
                      {BUILTIN_SCRIPT_FONTS.map((f) => (
                        <option key={f.label} value={f.family}>
                          {f.label}
                        </option>
                      ))}
                      {thumbTitle.importedScriptFontName && (
                        <option value={thumbTitle.scriptFontFamily}>
                          Impor: {thumbTitle.importedScriptFontName}
                        </option>
                      )}
                    </select>

                    <label className="mt-1.5 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#BFC8C1]/25 bg-[#0D1310] px-2.5 py-1.5 text-[11px] text-[#E7ECE8] hover:border-[#2A7A53]">
                      <Upload className="h-3 w-3 text-[#2A7A53]" aria-hidden="true" />
                      <span className="truncate">
                        {thumbTitle.importedScriptFontName
                          ? `Script: ${thumbTitle.importedScriptFontName}`
                          : 'Impor Font Script'}
                      </span>
                      <input
                        type="file"
                        accept=".ttf,.otf,.woff,.woff2"
                        onChange={handleImportFont('script')}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                {fontError && <p className="text-[11px] text-amber-300">{fontError}</p>}

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <label className="flex items-center justify-between rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-2.5 py-1.5 text-[10px] font-mono text-[#BFC8C1] cursor-pointer">
                    <span>JUDUL WARNA 1</span>
                    <input
                      type="color"
                      value={thumbTitle.titleColor1}
                      onChange={(e) =>
                        setThumbTitle((p) => ({ ...p, titleColor1: e.target.value }))
                      }
                      className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                  </label>
                  <label className="flex items-center justify-between rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-2.5 py-1.5 text-[10px] font-mono text-[#BFC8C1] cursor-pointer">
                    <span>JUDUL WARNA 2</span>
                    <input
                      type="color"
                      value={thumbTitle.titleColor2}
                      onChange={(e) =>
                        setThumbTitle((p) => ({ ...p, titleColor2: e.target.value }))
                      }
                      className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3 text-[10px] font-mono text-[#BFC8C1]">
                  <label>
                    <span className="flex justify-between mb-1">
                      <span>UKURAN JUDUL</span>
                      <span className="text-[#6EE7B7]">{thumbTitle.mainFontSize}px</span>
                    </span>
                    <input
                      type="range"
                      min={70}
                      max={230}
                      value={thumbTitle.mainFontSize}
                      onChange={(e) =>
                        setThumbTitle((p) => ({ ...p, mainFontSize: Number(e.target.value) }))
                      }
                      className="w-full accent-[#2A7A53] cursor-pointer"
                    />
                  </label>
                  <label>
                    <span className="flex justify-between mb-1">
                      <span>UKURAN SCRIPT</span>
                      <span className="text-[#6EE7B7]">{thumbTitle.scriptFontSize}px</span>
                    </span>
                    <input
                      type="range"
                      min={50}
                      max={170}
                      value={thumbTitle.scriptFontSize}
                      onChange={(e) =>
                        setThumbTitle((p) => ({ ...p, scriptFontSize: Number(e.target.value) }))
                      }
                      className="w-full accent-[#2A7A53] cursor-pointer"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3 text-[10px] font-mono text-[#BFC8C1]">
                  <label>
                    <span className="flex justify-between mb-1">
                      <span>POSISI Y JUDUL</span>
                      <span className="text-[#6EE7B7]">{thumbTitle.mainOffsetY}</span>
                    </span>
                    <input
                      type="range"
                      min={-60}
                      max={60}
                      value={thumbTitle.mainOffsetY}
                      onChange={(e) =>
                        setThumbTitle((p) => ({ ...p, mainOffsetY: Number(e.target.value) }))
                      }
                      className="w-full accent-[#2A7A53] cursor-pointer"
                    />
                  </label>
                  <label>
                    <span className="flex justify-between mb-1">
                      <span>POSISI Y SCRIPT</span>
                      <span className="text-[#6EE7B7]">{thumbTitle.scriptOffsetY}</span>
                    </span>
                    <input
                      type="range"
                      min={-60}
                      max={60}
                      value={thumbTitle.scriptOffsetY}
                      onChange={(e) =>
                        setThumbTitle((p) => ({ ...p, scriptOffsetY: Number(e.target.value) }))
                      }
                      className="w-full accent-[#2A7A53] cursor-pointer"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3 text-[10px] font-mono text-[#BFC8C1]">
                  <label>
                    <span className="flex justify-between mb-1">
                      <span>JARAK SPASI JUDUL</span>
                      <span className="text-[#6EE7B7]">{thumbTitle.mainLetterSpacing}px</span>
                    </span>
                    <input
                      type="range"
                      min={-8}
                      max={45}
                      value={thumbTitle.mainLetterSpacing}
                      onChange={(e) =>
                        setThumbTitle((p) => ({
                          ...p,
                          mainLetterSpacing: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#2A7A53] cursor-pointer"
                    />
                  </label>

                  <label>
                    <span className="flex justify-between mb-1">
                      <span>OPASITAS SHADOW</span>
                      <span className="text-[#6EE7B7]">{thumbTitle.mainShadowOpacity}%</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={thumbTitle.mainShadowOpacity}
                      onChange={(e) =>
                        setThumbTitle((p) => ({
                          ...p,
                          mainShadowOpacity: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#2A7A53] cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
