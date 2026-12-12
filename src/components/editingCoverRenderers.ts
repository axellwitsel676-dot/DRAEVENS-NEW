import { hexToRgba, shiftHex, type CustomColorScheme } from '../utils/colorUtils';

export type CoverSizeId = '16:9' | '4:3' | '1:1' | '3:4' | '9:16';
export type CoverStyleId =
  | 'console-hud'
  | 'thumbnail-stage'
  | 'arcane-cinema'
  | 'crystal-polaroid';

export interface CoverSizeSpec {
  id: CoverSizeId;
  label: string;
  sublabel: string;
  width: number;
  height: number;
  aspectClass: string;
}

export interface CoverStyleMeta {
  id: CoverStyleId;
  code: string;
  label: string;
  description: string;
}

export interface CoverFormState {
  coverTypeLabel: string;
  songTitle: string;
  originalArtist: string;
  performerName: string;
  harmsText: string;
  adlibsText: string;
  hashtags: string;
  memberListText: string;
}

export interface RenderCoverContext {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  sizeId: CoverSizeId;
  styleId: CoverStyleId;
  colors: CustomColorScheme;
  form: CoverFormState;
  logoImg: HTMLImageElement | null;
  fcImg: HTMLImageElement | null;
  albumImg: HTMLImageElement | null;
  titleFontFamily: string;
}

export const COVER_STYLES: CoverStyleMeta[] = [
  {
    id: 'console-hud',
    code: '01 · PLAYER HUD',
    label: 'Studio Player HUD',
    description: 'Bingkai pemutar musik & area lirik kosong klasik dengan bilah member.',
  },
  {
    id: 'thumbnail-stage',
    code: '02 · THUMBNAIL',
    label: 'Thumbnail Broadcast',
    description: 'Tipografi judul metalik raksasa bergaya thumbnail dengan layar MV transparan.',
  },
  {
    id: 'arcane-cinema',
    code: '03 · CINEMA',
    label: 'Arcane Cinema Reel',
    description: 'Poster teater mandala gelap, filmstrip 35mm, dan proyektor video transparan.',
  },
  {
    id: 'crystal-polaroid',
    code: '04 · POLAROID',
    label: 'Crystal Polaroid Split',
    description: 'Kolase kartu polaroid miring dengan washi tape & jendela video kaca bening.',
  },
];

export const COVER_SIZES: CoverSizeSpec[] = [
  {
    id: '16:9',
    label: '16 : 9',
    sublabel: 'YouTube / Full MV',
    width: 1920,
    height: 1080,
    aspectClass: 'aspect-video w-full',
  },
  {
    id: '4:3',
    label: '4 : 3',
    sublabel: 'Classic Frame',
    width: 1440,
    height: 1080,
    aspectClass: 'aspect-[4/3] w-full max-w-[540px] mx-auto',
  },
  {
    id: '1:1',
    label: '1 : 1',
    sublabel: 'Square Feed',
    width: 1080,
    height: 1080,
    aspectClass: 'aspect-square w-full max-w-[460px] mx-auto',
  },
  {
    id: '3:4',
    label: '3 : 4',
    sublabel: 'Potret TikTok / Feed',
    width: 1080,
    height: 1440,
    aspectClass: 'aspect-[3/4] w-full max-w-[380px] mx-auto',
  },
  {
    id: '9:16',
    label: '9 : 16',
    sublabel: 'TikTok / Reels / Shorts',
    width: 1080,
    height: 1920,
    aspectClass: 'aspect-[9/16] w-full max-w-[300px] mx-auto',
  },
];

export function drawRoundedRectPath(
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

export function clipText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (ctx.measureText(`${clipped}...`).width > maxWidth && clipped.length > 0) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped}...`;
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  const inner = r * 0.22;
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(inner, -inner, r, 0);
  ctx.quadraticCurveTo(inner, inner, 0, r);
  ctx.quadraticCurveTo(-inner, inner, -r, 0);
  ctx.quadraticCurveTo(-inner, -inner, 0, -r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  strokeOnly = false
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.72, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.72, 0);
  ctx.closePath();
  if (strokeOnly) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

function drawPlusCross(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - size, cy);
  ctx.lineTo(cx + size, cy);
  ctx.moveTo(cx, cy - size);
  ctx.lineTo(cx, cy + size);
  ctx.stroke();
  ctx.restore();
}

function drawMiniHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(-size * 0.9, -size * 0.3, -size * 0.45, -size * 1.05, 0, -size * 0.35);
  ctx.bezierCurveTo(size * 0.45, -size * 1.05, size * 0.9, -size * 0.3, 0, size * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawStarburstBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  label: string,
  accent: string,
  panelDark: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.16);
  const points = 14;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.78;
    const ang = (Math.PI * i) / points;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.strokeStyle = '#F0F5F1';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = panelDark;
  ctx.font = `900 ${Math.max(8, Math.round(r * 0.28))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, r * 0.1);
  ctx.restore();
}

function drawWaveformArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  accent: string,
  panelBg: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = panelBg;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#E7ECE8';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r - 5, 0, Math.PI * 2);
  ctx.strokeStyle = hexToRgba(accent, 0.65);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const bars = [0.28, 0.56, 0.88, 0.48, 0.96, 0.65, 0.36];
  const barW = Math.max(2.2, (r * 1.15) / (bars.length * 1.8));
  const startX = cx - ((bars.length - 1) * barW * 1.75) / 2;
  ctx.fillStyle = '#F0F5F1';
  bars.forEach((hFrac, idx) => {
    const bh = r * 0.95 * hFrac;
    const bx = startX + idx * barW * 1.75 - barW / 2;
    drawRoundedRectPath(ctx, bx, cy - bh / 2, barW, bh, barW / 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawDraevenLogoBadge(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string,
  panelBg: string
) {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = panelBg;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = hexToRgba(accent, 0.85);
  ctx.stroke();

  const cr = h * 0.36;
  const cx = x + h * 0.52;
  const cy = y + h / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, cr, 0, Math.PI * 2);
  ctx.fillStyle = '#070B09';
  ctx.fill();
  ctx.clip();
  if (logoImg) {
    ctx.drawImage(logoImg, cx - cr, cy - cr, cr * 2, cr * 2);
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, cr, 0, Math.PI * 2);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = '#F0F5F1';
  ctx.font = `800 ${Math.max(10, Math.round(h * 0.34))}px Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.fillText("DRAEVEN'S", cx + cr + 8, y + h * 0.48);

  ctx.fillStyle = accent;
  ctx.font = `700 ${Math.max(8, Math.round(h * 0.21))}px monospace`;
  ctx.fillText('OFFICIAL RVN', cx + cr + 8, y + h * 0.78);
  ctx.restore();
}

function drawMiniBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  const pattern = [2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 2, 2, 1, 3, 1, 2, 1, 1, 3, 2];
  const totalUnits = pattern.reduce((a, b) => a + b + 1, 0);
  const unitW = w / totalUnits;
  let curX = x;
  pattern.forEach((u) => {
    ctx.fillRect(curX, y, Math.max(1, u * unitW), h);
    curX += (u + 1.15) * unitW;
  });
  ctx.restore();
}

function drawSharedBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  colors: CustomColorScheme,
  variant: 'grid' | 'mandala' | 'editorial' | 'minimal'
) {
  const bgDark = shiftHex(colors.bgColor, -0.68);
  const bgMid = colors.bgColor;
  const bgLight = shiftHex(colors.bgColor, 0.22);
  const accent = colors.accentColor;

  ctx.clearRect(0, 0, W, H);

  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, bgDark);
  bgGrad.addColorStop(0.5, bgMid);
  bgGrad.addColorStop(1, bgLight);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  const glowA = ctx.createRadialGradient(W * 0.18, H * 0.24, 20, W * 0.18, H * 0.24, W * 0.6);
  glowA.addColorStop(0, hexToRgba(accent, 0.26));
  glowA.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, W, H);

  const glowB = ctx.createRadialGradient(W * 0.85, H * 0.82, 20, W * 0.85, H * 0.82, W * 0.5);
  glowB.addColorStop(0, hexToRgba(accent, 0.18));
  glowB.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, W, H);

  // Subtle dot grid
  ctx.save();
  ctx.fillStyle = 'rgba(231, 236, 232, 0.08)';
  const step = variant === 'editorial' ? 32 : 40;
  for (let gx = 32; gx < W; gx += step) {
    for (let gy = 32; gy < H; gy += step) {
      ctx.fillRect(gx, gy, 2, 2);
    }
  }
  ctx.restore();

  if (variant === 'grid' || variant === 'mandala') {
    ctx.save();
    ctx.strokeStyle = hexToRgba(accent, variant === 'mandala' ? 0.24 : 0.18);
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      const sx = W * (0.04 + i * 0.19);
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx - 55, H * 0.28);
      ctx.lineTo(sx + 24, H * 0.54);
      ctx.lineTo(sx - 85, H);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (variant === 'editorial') {
    ctx.save();
    ctx.strokeStyle = hexToRgba(accent, 0.16);
    ctx.lineWidth = 1.5;
    for (let x = 0; x < W; x += 140) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (variant === 'mandala') {
    ctx.save();
    ctx.strokeStyle = hexToRgba(accent, 0.28);
    ctx.lineWidth = 2;
    const cx = W * 0.26;
    const cy = H * 0.5;
    const baseR = Math.min(W, H) * 0.34;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([4, 10]);
    ctx.beginPath();
    ctx.arc(cx, cy, baseR * 1.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = hexToRgba('#E7ECE8', 0.14);
    ctx.strokeRect(-baseR * 0.65, -baseR * 0.65, baseR * 1.3, baseR * 1.3);
    ctx.restore();
  }

  // Anti-Theft Repeated Diagonal DRAEVEN'S Watermark Layer across backdrop
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-Math.PI / 7);
  ctx.fillStyle = 'rgba(231, 236, 232, 0.065)';
  ctx.font = `800 ${Math.round(Math.min(W, H) * 0.028)}px Georgia, serif`;
  ctx.textAlign = 'center';
  const stepX = Math.round(Math.min(W, H) * 0.44);
  const stepY = Math.round(Math.min(W, H) * 0.2);
  for (let wx = -W; wx <= W; wx += stepX) {
    for (let wy = -H; wy <= H; wy += stepY) {
      ctx.fillText("DRAEVEN'S ENTERTAINMENT · WM", wx, wy);
    }
  }
  ctx.restore();

  // Giant faint watermark typography
  ctx.save();
  ctx.fillStyle = 'rgba(231, 236, 232, 0.075)';
  ctx.font = `900 ${Math.round(Math.min(W, H) * 0.125)}px Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.fillText("DRAEVEN'S", 28, H - 24);
  ctx.restore();

  // Outer fine frame & sparkles
  ctx.save();
  ctx.strokeStyle = 'rgba(231, 236, 232, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(20, 16, W - 40, H - 32);
  drawSparkle(ctx, 34, 30, 10, accent);
  drawSparkle(ctx, W - 34, 30, 10, accent);
  drawSparkle(ctx, 34, H - 30, 10, '#E7ECE8');
  drawSparkle(ctx, W - 34, H - 30, 10, '#E7ECE8');
  drawPlusCross(ctx, 60, 30, 6, 'rgba(231, 236, 232, 0.52)');
  drawPlusCross(ctx, W - 60, 30, 6, 'rgba(231, 236, 232, 0.52)');
  drawMiniHeart(ctx, 34, H * 0.5, 7, hexToRgba(accent, 0.7));
  drawMiniHeart(ctx, W - 34, H * 0.5, 7, hexToRgba(accent, 0.7));
  ctx.restore();
}

function carveTransparentVideoWindow(
  ctx: CanvasRenderingContext2D,
  vx: number,
  vy: number,
  vw: number,
  vh: number,
  accent: string,
  radius = 16
) {
  ctx.save();
  drawRoundedRectPath(ctx, vx, vy, vw, vh, radius);
  ctx.clip();
  ctx.clearRect(vx, vy, vw, vh); // TRUE alpha = 0 transparency!
  ctx.restore();

  ctx.save();
  drawRoundedRectPath(ctx, vx, vy, vw, vh, radius);
  ctx.strokeStyle = '#E7ECE8';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  drawRoundedRectPath(ctx, vx + 3, vy + 3, vw - 6, vh - 6, Math.max(6, radius - 3));
  ctx.strokeStyle = hexToRgba(accent, 0.72);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const brk = 20;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(vx + 14, vy + 14 + brk);
  ctx.lineTo(vx + 14, vy + 14);
  ctx.lineTo(vx + 14 + brk, vy + 14);

  ctx.moveTo(vx + vw - 14 - brk, vy + 14);
  ctx.lineTo(vx + vw - 14, vy + 14);
  ctx.lineTo(vx + vw - 14, vy + 14 + brk);

  ctx.moveTo(vx + 14, vy + vh - 14 - brk);
  ctx.lineTo(vx + 14, vy + vh - 14);
  ctx.lineTo(vx + 14 + brk, vy + vh - 14);

  ctx.moveTo(vx + vw - 14 - brk, vy + vh - 14);
  ctx.lineTo(vx + vw - 14, vy + vh - 14);
  ctx.lineTo(vx + vw - 14, vy + vh - 14 - brk);
  ctx.stroke();

  drawSparkle(ctx, vx - 6, vy + 18, 9, accent);
  drawSparkle(ctx, vx + vw + 6, vy + vh - 22, 10, '#E7ECE8');
  drawDiamond(ctx, vx + vw + 8, vy + 24, 6, accent, false);
  ctx.restore();
}

function drawFramedPortrait(
  ctx: CanvasRenderingContext2D,
  fcImg: HTMLImageElement | null,
  logoImg: HTMLImageElement | null,
  fx: number,
  fy: number,
  fw: number,
  fh: number,
  radius: number,
  colors: CustomColorScheme,
  form: CoverFormState,
  includeInternalStamp = true
) {
  const bgDark = shiftHex(colors.bgColor, -0.68);
  const bgMid = colors.bgColor;
  const panelBg = colors.panelColor;
  const accent = colors.accentColor;
  const tintFactor = Math.max(0, Math.min(1, colors.photoTintStrength / 100));

  ctx.save();
  drawRoundedRectPath(ctx, fx - 4, fy - 4, fw + 8, fh + 8, radius + 4);
  ctx.strokeStyle = hexToRgba(accent, 0.58);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  drawRoundedRectPath(ctx, fx, fy, fw, fh, radius);
  ctx.fillStyle = '#E7ECE8';
  ctx.fill();

  const pad = 7;
  ctx.save();
  drawRoundedRectPath(ctx, fx + pad, fy + pad, fw - pad * 2, fh - pad * 2, Math.max(6, radius - 5));
  ctx.clip();

  const portrait = fcImg ?? logoImg;
  if (portrait) {
    const scale = Math.max((fw - pad * 2) / portrait.width, (fh - pad * 2) / portrait.height);
    const dw = portrait.width * scale;
    const dh = portrait.height * scale;
    ctx.drawImage(
      portrait,
      fx + pad + (fw - pad * 2 - dw) / 2,
      fy + pad + (fh - pad * 2 - dh) / 2,
      dw,
      dh
    );
  } else {
    ctx.fillStyle = panelBg;
    ctx.fillRect(fx + pad, fy + pad, fw - pad * 2, fh - pad * 2);
  }

  const pGrad = ctx.createLinearGradient(fx, fy, fx, fy + fh);
  pGrad.addColorStop(0, hexToRgba(bgDark, 0.65 * tintFactor + 0.14));
  pGrad.addColorStop(0.28, 'rgba(0,0,0,0)');
  pGrad.addColorStop(0.68, hexToRgba(bgMid, 0.44 * tintFactor));
  pGrad.addColorStop(1, hexToRgba(bgDark, 0.88 * tintFactor + 0.2));
  ctx.fillStyle = pGrad;
  ctx.fillRect(fx + pad, fy + pad, fw - pad * 2, fh - pad * 2);

  if (includeInternalStamp) {
    ctx.fillStyle = '#F0F5F1';
    ctx.font = `700 ${Math.max(10, Math.round(fw * 0.042))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(
      clipText(ctx, form.coverTypeLabel.toUpperCase() || 'RVN COVER', fw - 40),
      fx + fw / 2,
      fy + 28
    );

    ctx.fillStyle = 'rgba(231, 236, 232, 0.34)';
    ctx.font = `700 ${Math.max(9, Math.round(fw * 0.034))}px monospace`;
    ctx.fillText("© DRAEVEN'S ENTERTAINMENT", fx + fw / 2, fy + fh - 52);

    if (logoImg) {
      const badgeR = Math.max(13, Math.round(fw * 0.06));
      const bx = fx + pad + 14 + badgeR;
      const by = fy + fh - pad - 14 - badgeR;
      ctx.save();
      ctx.beginPath();
      ctx.arc(bx, by, badgeR + 2, 0, Math.PI * 2);
      ctx.fillStyle = bgDark;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(logoImg, bx - badgeR, by - badgeR, badgeR * 2, badgeR * 2);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(bx, by, badgeR + 2, 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    drawMiniBarcode(
      ctx,
      fx + fw - Math.min(86, fw * 0.27) - 18,
      fy + fh - 34,
      Math.min(82, fw * 0.25),
      17,
      'rgba(231, 236, 232, 0.8)'
    );
  }
  ctx.restore();
}

function drawHarmsAdlibsRow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  form: CoverFormState,
  colors: CustomColorScheme
) {
  const halfW = (w - 10) / 2;
  const accent = colors.accentColor;
  const panelBg = colors.panelColor;

  [
    { label: 'HARMS:', val: form.harmsText || '—', sx: x },
    { label: 'ADLIBS:', val: form.adlibsText || '—', sx: x + halfW + 10 },
  ].forEach((slot) => {
    drawRoundedRectPath(ctx, slot.sx, y, halfW, h, 14);
    ctx.fillStyle = panelBg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(231, 236, 232, 0.8)';
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(slot.sx + halfW - 14, y + 14, 3, 0, Math.PI * 2);
    ctx.fill();
    [4, 8, 5].forEach((bh, bIdx) => {
      ctx.fillRect(slot.sx + halfW - 34 + bIdx * 4.5, y + 14 - bh / 2, 2.5, bh);
    });

    ctx.fillStyle = accent;
    ctx.font = `800 ${Math.max(10, Math.round(h * 0.23))}px sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(slot.label, slot.sx + 14, y + h * 0.39);

    ctx.fillStyle = '#E7ECE8';
    ctx.font = `500 ${Math.max(10, Math.round(h * 0.21))}px sans-serif`;
    ctx.fillText(clipText(ctx, slot.val, halfW - 24), slot.sx + 14, y + h * 0.74);
  });
}

function drawMusicPlayerDock(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  pw: number,
  ph: number,
  form: CoverFormState,
  colors: CustomColorScheme,
  logoImg: HTMLImageElement | null,
  albumImg: HTMLImageElement | null
) {
  const bgDark = shiftHex(colors.bgColor, -0.68);
  const bgLight = shiftHex(colors.bgColor, 0.22);
  const panelBg = colors.panelColor;
  const panelDark = shiftHex(colors.panelColor, -0.5);
  const accent = colors.accentColor;

  drawRoundedRectPath(ctx, px, py, pw, ph, 16);
  ctx.fillStyle = panelBg;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = 'rgba(231, 236, 232, 0.62)';
  ctx.stroke();

  drawSparkle(ctx, px + 14, py + 14, 6, accent);
  drawSparkle(ctx, px + pw - 14, py + ph - 14, 6, '#E7ECE8');

  const coverSize = Math.min(ph - 26, ph * 0.8);
  const cx = px + 14;
  const cy = py + (ph - coverSize) / 2;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx + coverSize * 0.96, cy + coverSize / 2, coverSize * 0.44, 0, Math.PI * 2);
  ctx.fillStyle = '#070A08';
  ctx.fill();
  ctx.strokeStyle = 'rgba(231, 236, 232, 0.42)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + coverSize * 0.96, cy + coverSize / 2, coverSize * 0.14, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.restore();

  drawRoundedRectPath(ctx, cx, cy, coverSize, coverSize, 8);
  ctx.save();
  ctx.clip();
  const art = albumImg ?? logoImg;
  if (art) {
    const s = Math.max(coverSize / art.width, coverSize / art.height);
    ctx.drawImage(
      art,
      cx + (coverSize - art.width * s) / 2,
      cy + (coverSize - art.height * s) / 2,
      art.width * s,
      art.height * s
    );
  } else {
    ctx.fillStyle = bgLight;
    ctx.fillRect(cx, cy, coverSize, coverSize);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(231, 236, 232, 0.65)';
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(ctx, cx, cy, coverSize, coverSize, 8);
  ctx.stroke();

  const infoX = cx + coverSize * 1.48;
  const lyricsSplitX = pw > 560 ? px + pw * 0.54 : px + pw - 16;
  const infoMaxW = Math.max(120, lyricsSplitX - infoX - 18);

  ctx.fillStyle = '#F0F5F1';
  ctx.font = `800 ${Math.min(34, Math.round(ph * 0.23))}px sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText(clipText(ctx, form.songTitle.toUpperCase() || 'SONG TITLE', infoMaxW), infoX, py + ph * 0.31);

  ctx.fillStyle = 'rgba(231, 236, 232, 0.78)';
  ctx.font = `500 ${Math.min(18, Math.round(ph * 0.125))}px sans-serif`;
  ctx.fillText(clipText(ctx, `♥  Artista — ${form.originalArtist || 'Artist'}`, infoMaxW), infoX, py + ph * 0.49);

  const barY = py + ph * 0.65;
  ctx.strokeStyle = 'rgba(231, 236, 232, 0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(infoX, barY);
  ctx.lineTo(infoX + infoMaxW, barY);
  ctx.stroke();

  ctx.strokeStyle = accent;
  ctx.beginPath();
  ctx.moveTo(infoX, barY);
  ctx.lineTo(infoX + infoMaxW * 0.45, barY);
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(infoX + infoMaxW * 0.45, barY, 4.5, 0, Math.PI * 2);
  ctx.fill();

  const btnX = infoX + infoMaxW * 0.5;
  const btnY = py + ph * 0.83;
  ctx.fillStyle = '#F0F5F1';
  ctx.beginPath();
  ctx.arc(btnX, btnY, Math.min(15, ph * 0.095), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = bgDark;
  ctx.fillRect(btnX - 4, btnY - 5, 2.8, 10);
  ctx.fillRect(btnX + 1.5, btnY - 5, 2.8, 10);

  // BLANK Lyrics box (ZERO text inside so users freely add lyrics!)
  if (pw > 560) {
    const lyBoxX = lyricsSplitX + 10;
    const lyBoxY = py + 12;
    const lyBoxW = px + pw - lyBoxX - 12;
    const lyBoxH = ph - 24;
    drawRoundedRectPath(ctx, lyBoxX, lyBoxY, lyBoxW, lyBoxH, 10);
    ctx.fillStyle = hexToRgba(panelDark, 0.65);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(accent, 0.35);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawSparkle(ctx, lyBoxX + lyBoxW - 14, lyBoxY + 14, 6, hexToRgba(accent, 0.72));
    drawSparkle(ctx, lyBoxX + 14, lyBoxY + lyBoxH - 14, 5, 'rgba(231, 236, 232, 0.42)');
  }

  drawWaveformArc(ctx, px + pw * 0.5, py + ph - 2, Math.min(28, ph * 0.17), accent, panelBg);
}

// ============================================================================
// STYLE 01: STUDIO PLAYER HUD (Classic Console + Side Members)
// ============================================================================
function renderConsoleHudStyle({
  ctx,
  W,
  H,
  sizeId,
  colors,
  form,
  logoImg,
  fcImg,
  albumImg,
}: RenderCoverContext) {
  drawSharedBackdrop(ctx, W, H, colors, 'grid');

  const bgDark = shiftHex(colors.bgColor, -0.68);
  const bgLight = shiftHex(colors.bgColor, 0.22);
  const panelBg = colors.panelColor;
  const panelDark = shiftHex(colors.panelColor, -0.5);
  const accent = colors.accentColor;

  // Film perforations along left & right edges
  ctx.save();
  ctx.fillStyle = 'rgba(231, 236, 232, 0.24)';
  for (let py = 36; py < H - 36; py += 36) {
    drawRoundedRectPath(ctx, 10, py, 9, 18, 3);
    ctx.fill();
    drawRoundedRectPath(ctx, W - 19, py, 9, 18, 3);
    ctx.fill();
  }
  ctx.restore();

  const members = form.memberListText
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean)
    .slice(0, 4);

  const isLandscapeWide = sizeId === '16:9' || sizeId === '4:3';
  const isSquare = sizeId === '1:1';

  const drawFaceClaimWithHarms = (fx: number, fy: number, fw: number, fh: number, harmsH: number) => {
    const photoH = fh - harmsH - 14;
    const reelR = Math.min(20, fw * 0.065);
    const reelX = fx + reelR + 4;
    const reelY = fy - 24;
    ctx.save();
    ctx.beginPath();
    ctx.arc(reelX, reelY, reelR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(231, 236, 232, 0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
    [0, 1, 2, 3].forEach((dotIdx) => {
      const ang = (Math.PI / 2) * dotIdx + Math.PI / 4;
      ctx.beginPath();
      ctx.arc(reelX + Math.cos(ang) * reelR * 0.48, reelY + Math.sin(ang) * reelR * 0.48, reelR * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
    });
    ctx.restore();

    ctx.fillStyle = 'rgba(231, 236, 232, 0.94)';
    ctx.font = `800 ${Math.round(fw * 0.088)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(
      clipText(ctx, form.performerName.toUpperCase() || 'RESONATOR', fw - reelR * 3.5),
      fx + fw / 2 + reelR * 0.5,
      fy - 16
    );
    ctx.textAlign = 'left';

    drawFramedPortrait(ctx, fcImg, logoImg, fx, fy, fw, photoH, Math.min(36, fw * 0.1), colors, form, true);

    drawStarburstBadge(ctx, fx + 24, fy + 48, 22, 'HD', accent, panelDark);
    drawHarmsAdlibsRow(ctx, fx, fy + photoH + 14, fw, harmsH, form, colors);
  };

  if (isLandscapeWide || isSquare) {
    const padX = isLandscapeWide ? 44 : 30;
    const topY = isLandscapeWide ? 74 : 78;
    const fcW = isLandscapeWide ? Math.round(W * 0.27) : Math.round(W * 0.34);
    const fcH = H - topY - 46;
    const harmsH = isLandscapeWide ? 112 : 90;

    drawFaceClaimWithHarms(padX, topY, fcW, fcH, harmsH);

    const rightX = padX + fcW + (isLandscapeWide ? 28 : 18);
    const memberColW = isLandscapeWide && members.length > 0 ? 204 : 0;
    const mainRightW = W - rightX - padX - (memberColW ? memberColW + 18 : 0);

    // Search Bar Top
    const bx = rightX;
    const by = topY - 48;
    const bw = W - rightX - padX;
    const bh = isLandscapeWide ? 46 : 38;
    const searchW = Math.min(bw * 0.48, 430);
    drawRoundedRectPath(ctx, bx, by, searchW, bh, bh / 2);
    ctx.fillStyle = '#F0F5F1';
    ctx.fill();
    ctx.fillStyle = panelDark;
    ctx.font = `italic 700 ${Math.round(bh * 0.38)}px sans-serif`;
    ctx.fillText(
      clipText(ctx, `DRAEVEN'S | ${form.songTitle.toUpperCase() || 'COVER'}`, searchW - 44),
      bx + 20,
      by + bh * 0.63
    );
    if (bw - searchW > 120) {
      drawRoundedRectPath(ctx, bx + searchW + 10, by + 5, 92, bh - 10, (bh - 10) / 2);
      ctx.fillStyle = panelBg;
      ctx.fill();
      ctx.strokeStyle = hexToRgba(accent, 0.72);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(bx + searchW + 26, by + bh / 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E7ECE8';
      ctx.font = `700 ${Math.round(bh * 0.28)}px monospace`;
      ctx.fillText('RVN REC', bx + searchW + 36, by + bh * 0.6);
    }

    const playerH = isLandscapeWide ? 210 : 196;
    const videoY = topY + 12;
    const videoH = H - videoY - playerH - 58;

    carveTransparentVideoWindow(ctx, rightX, videoY, mainRightW, videoH, accent, 16);
    drawMusicPlayerDock(ctx, rightX, videoY + videoH + 18, mainRightW, playerH, form, colors, logoImg, albumImg);

    if (memberColW > 0) {
      const mx = rightX + mainRightW + 18;
      const slotGap = 14;
      const slotH = Math.min(155, (videoH + playerH + 18 - slotGap * 3) / 4);
      members.forEach((memberName, idx) => {
        const my = videoY + idx * (slotH + slotGap);
        drawRoundedRectPath(ctx, mx, my, memberColW, slotH, 16);
        ctx.fillStyle = panelBg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(231, 236, 232, 0.6)';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        const avR = Math.min(34, slotH * 0.28);
        const avX = mx + 14 + avR;
        const avY = my + slotH / 2;
        ctx.save();
        ctx.beginPath();
        ctx.arc(avX, avY, avR, 0, Math.PI * 2);
        ctx.fillStyle = bgLight;
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#F0F5F1';
        ctx.font = `800 ${Math.round(avR * 0.85)}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText(memberName.charAt(0).toUpperCase(), avX, avY + avR * 0.3);
        ctx.restore();

        ctx.fillStyle = '#F0F5F1';
        ctx.font = '800 17px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(clipText(ctx, memberName.toUpperCase(), memberColW - avR * 2 - 32), avX + avR + 12, my + slotH * 0.48);
        ctx.fillStyle = accent;
        ctx.font = '600 11px monospace';
        ctx.fillText(`DRV-0${idx + 1}`, avX + avR + 12, my + slotH * 0.68);
      });
    }

    drawDraevenLogoBadge(ctx, logoImg, W - padX - 210, H - 56, 210, 42, accent, panelBg);
    ctx.fillStyle = 'rgba(231, 236, 232, 0.78)';
    ctx.font = '700 12px monospace';
    ctx.fillText("WM: © DRAEVEN'S ENTERTAINMENT · OFFICIAL RVN COVER TEMPLATE", padX, H - 22);
  } else {
    const isStory = sizeId === '9:16';
    const padX = 44;
    const contentW = W - padX * 2;

    const tagBarH = 54;
    const tagBarY = 34;
    drawRoundedRectPath(ctx, padX, tagBarY, contentW, tagBarH, tagBarH / 2);
    ctx.fillStyle = '#F0F5F1';
    ctx.fill();
    ctx.fillStyle = bgDark;
    ctx.font = '800 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(clipText(ctx, form.hashtags.toUpperCase() || '#DRAEVEN #RVN #COVER', contentW - 40), W / 2, tagBarY + 35);

    const titleY = tagBarY + tagBarH + (isStory ? 68 : 50);
    ctx.fillStyle = '#F0F5F1';
    ctx.font = `italic 900 ${isStory ? 60 : 50}px sans-serif`;
    ctx.fillText(clipText(ctx, form.coverTypeLabel.toUpperCase() || 'SHORT COVER', contentW - 60), W / 2, titleY);
    ctx.fillStyle = accent;
    ctx.font = `italic 700 ${isStory ? 24 : 20}px sans-serif`;
    ctx.fillText(clipText(ctx, `ORIGINAL SONG BY ${form.originalArtist.toUpperCase() || 'ARTIST'}`, contentW), W / 2, titleY + 36);
    ctx.textAlign = 'left';

    const splitY = titleY + (isStory ? 96 : 74);
    const playerH = isStory ? 235 : 200;
    const footerBrandH = 98;
    const splitH = H - splitY - playerH - footerBrandH - 42;
    const leftW = Math.round(contentW * 0.44);
    const rightX = padX + leftW + 20;
    const rightW = contentW - leftW - 20;

    drawFaceClaimWithHarms(padX, splitY, leftW, splitH, isStory ? 112 : 96);
    carveTransparentVideoWindow(ctx, rightX, splitY, rightW, splitH, accent, 24);

    const playerY = splitY + splitH + 24;
    drawMusicPlayerDock(ctx, padX, playerY, contentW, playerH, form, colors, logoImg, albumImg);

    const footY = H - 64;
    drawDraevenLogoBadge(ctx, logoImg, padX, footY - 8, 224, 48, accent, panelBg);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#E7ECE8';
    ctx.font = '700 13px monospace';
    ctx.fillText("© DRAEVEN'S ENTERTAINMENT · OFFICIAL TEMPLATE", W - padX, footY + 12);
    ctx.fillStyle = accent;
    ctx.font = '600 12px monospace';
    ctx.fillText('WM PROTECTED · DO NOT REPOST', W - padX, footY + 32);
    ctx.textAlign = 'left';
  }
}

// ============================================================================
// STYLE 02: THUMBNAIL BROADCAST STAGE (Giant Chrome Title + Stage Cutout)
// ============================================================================
function renderThumbnailStageStyle({
  ctx,
  W,
  H,
  colors,
  form,
  logoImg,
  fcImg,
  albumImg,
  titleFontFamily,
}: RenderCoverContext) {
  drawSharedBackdrop(ctx, W, H, colors, 'editorial');

  const isPortrait = H > W;
  const accent = colors.accentColor;
  const panelBg = colors.panelColor;
  const panelDark = shiftHex(colors.panelColor, -0.52);

  const pad = Math.round(Math.min(W, H) * 0.042);

  // Top Editorial Header Band
  const headerH = Math.round(H * (isPortrait ? 0.18 : 0.22));
  ctx.save();
  ctx.fillStyle = hexToRgba(panelDark, 0.72);
  ctx.fillRect(pad, pad, W - pad * 2, headerH);
  ctx.strokeStyle = hexToRgba(accent, 0.55);
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, W - pad * 2, headerH);

  // Kicker pill + LIVE ON STAGE
  const kickerY = pad + 26;
  ctx.fillStyle = accent;
  ctx.font = `700 ${Math.round(headerH * 0.13)}px monospace`;
  ctx.textAlign = 'left';
  ctx.fillText(
    clipText(ctx, `${form.coverTypeLabel.toUpperCase() || 'RVN COVER'}  ·  ${form.performerName.toUpperCase() || 'RESONATOR'}`, W * 0.62),
    pad + 22,
    kickerY
  );

  // Giant Chrome Gradient Display Song Title
  const titleText = (form.songTitle || 'PANDORA').toUpperCase();
  const maxTitleW = W - pad * 2 - (isPortrait ? 40 : 280);
  let titleSize = Math.round(headerH * (isPortrait ? 0.44 : 0.54));
  ctx.font = `900 ${titleSize}px ${titleFontFamily}`;
  while (ctx.measureText(titleText).width > maxTitleW && titleSize > 26) {
    titleSize -= 4;
    ctx.font = `900 ${titleSize}px ${titleFontFamily}`;
  }

  const titleY = pad + headerH * 0.7;
  const metalGrad = ctx.createLinearGradient(0, titleY - titleSize * 0.85, 0, titleY + 12);
  metalGrad.addColorStop(0, '#FFFFFF');
  metalGrad.addColorStop(0.55, '#E7ECE8');
  metalGrad.addColorStop(1, shiftHex(accent, 0.15));

  ctx.shadowColor = hexToRgba('#000000', 0.75);
  ctx.shadowBlur = 18;
  ctx.fillStyle = metalGrad;
  ctx.fillText(titleText, pad + 22, titleY);
  ctx.shadowBlur = 0;

  // Subtitle Artist line inside header bottom
  ctx.fillStyle = 'rgba(231, 236, 232, 0.82)';
  ctx.font = `600 ${Math.round(headerH * 0.125)}px sans-serif`;
  ctx.fillText(
    clipText(ctx, `ORIGINAL BY ${form.originalArtist.toUpperCase() || 'ARTIST'}  ·  RVN COVER PROJECT`, maxTitleW),
    pad + 22,
    pad + headerH - 16
  );

  // Album Thumb Box inside right of Header (Wide)
  if (!isPortrait) {
    const albS = headerH - 28;
    const albX = W - pad - albS - 18;
    const albY = pad + 14;
    drawRoundedRectPath(ctx, albX, albY, albS, albS, 12);
    ctx.save();
    ctx.clip();
    const art = albumImg ?? logoImg;
    if (art) {
      const s = Math.max(albS / art.width, albS / art.height);
      ctx.drawImage(art, albX + (albS - art.width * s) / 2, albY + (albS - art.height * s) / 2, art.width * s, art.height * s);
    } else {
      ctx.fillStyle = panelBg;
      ctx.fillRect(albX, albY, albS, albS);
    }
    ctx.restore();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, albX, albY, albS, albS, 12);
    ctx.stroke();
  }
  ctx.restore();

  // Middle Split Area: FC Editorial Arch + Large Transparent Broadcast Video Frame
  const midY = pad + headerH + 22;
  const footerH = isPortrait ? 185 : 138;
  const midH = H - midY - footerH - pad - 18;

  if (!isPortrait) {
    const fcW = Math.round((W - pad * 2) * 0.34);
    const vidX = pad + fcW + 24;
    const vidW = W - pad - vidX;

    drawFramedPortrait(ctx, fcImg, logoImg, pad, midY, fcW, midH, 28, colors, form, true);
    drawStarburstBadge(ctx, pad + fcW - 18, midY + 42, 28, 'COVER', accent, panelDark);

    // Transparent Video Cutout with Broadcast HUD Overlay border
    carveTransparentVideoWindow(ctx, vidX, midY, vidW, midH, accent, 20);

    // Subtle floating pill tag on top edge of video frame
    drawRoundedRectPath(ctx, vidX + 20, midY - 14, 210, 28, 14);
    ctx.fillStyle = panelDark;
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#F0F5F1';
    ctx.font = '700 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('STAGE MV CUTOUT · PNG', vidX + 125, midY + 4);
    ctx.textAlign = 'left';

    // Bottom Row: HARMS + ADLIBS + Blank Lyrics strip + DRAEVEN Badge
    const botY = midY + midH + 18;
    const harmsW = Math.round((W - pad * 2) * 0.44);
    drawHarmsAdlibsRow(ctx, pad, botY, harmsW, 92, form, colors);

    // Blank Lyrics ribbon in center-right (ZERO text inside!)
    const lyX = pad + harmsW + 18;
    const badgeW = 220;
    const lyW = W - pad - lyX - badgeW - 16;
    if (lyW > 120) {
      drawRoundedRectPath(ctx, lyX, botY, lyW, 92, 14);
      ctx.fillStyle = hexToRgba(panelDark, 0.78);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(accent, 0.45);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      drawSparkle(ctx, lyX + 16, botY + 16, 6, accent);
      drawSparkle(ctx, lyX + lyW - 16, botY + 76, 6, '#E7ECE8');
    }

    drawDraevenLogoBadge(ctx, logoImg, W - pad - badgeW, botY + 8, badgeW, 46, accent, panelBg);
    ctx.fillStyle = 'rgba(231, 236, 232, 0.76)';
    ctx.font = '700 11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText("© DRAEVEN'S ENTERTAINMENT", W - pad, botY + 80);
    ctx.textAlign = 'left';
  } else {
    // Portrait Thumbnail Stage (3:4 & 9:16 TikTok): Top Split (FC + Transparent Video) & Bottom Harms/Lyrics
    const splitLeftW = Math.round((W - pad * 2) * 0.43);
    const splitRightX = pad + splitLeftW + 18;
    const splitRightW = W - pad - splitRightX;

    drawFramedPortrait(ctx, fcImg, logoImg, pad, midY, splitLeftW, midH, 24, colors, form, true);
    drawStarburstBadge(ctx, pad + splitLeftW - 18, midY + 40, 26, 'COVER', accent, panelDark);
    carveTransparentVideoWindow(ctx, splitRightX, midY, splitRightW, midH, accent, 20);

    const botY = midY + midH + 18;
    drawHarmsAdlibsRow(ctx, pad, botY, W - pad * 2, 92, form, colors);

    const brandY = botY + 108;
    drawDraevenLogoBadge(ctx, logoImg, pad, brandY, 224, 48, accent, panelBg);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#E7ECE8';
    ctx.font = '700 12px monospace';
    ctx.fillText(clipText(ctx, form.hashtags.toUpperCase() || '#DRAEVEN #RVN', W - pad - 245), W - pad, brandY + 20);
    ctx.fillStyle = accent;
    ctx.fillText("© DRAEVEN'S ENTERTAINMENT · WM", W - pad, brandY + 40);
    ctx.textAlign = 'left';
  }
}

// ============================================================================
// STYLE 03: ARCANE CINEMA REEL (Mandala Crest + 35mm Projector Window)
// ============================================================================
function renderArcaneCinemaStyle({
  ctx,
  W,
  H,
  colors,
  form,
  logoImg,
  fcImg,
  albumImg,
  titleFontFamily,
}: RenderCoverContext) {
  drawSharedBackdrop(ctx, W, H, colors, 'mandala');

  const isPortrait = H > W;
  const accent = colors.accentColor;
  const panelBg = colors.panelColor;
  const panelDark = shiftHex(colors.panelColor, -0.55);

  // Top & Bottom 35mm Cinema Sprocket Strips
  const stripH = 34;
  ctx.save();
  ctx.fillStyle = panelDark;
  ctx.fillRect(0, 0, W, stripH);
  ctx.fillRect(0, H - stripH, W, stripH);
  ctx.fillStyle = 'rgba(231, 236, 232, 0.25)';
  for (let sx = 24; sx < W - 24; sx += 44) {
    drawRoundedRectPath(ctx, sx, 8, 22, 18, 4);
    ctx.fill();
    drawRoundedRectPath(ctx, sx, H - stripH + 8, 22, 18, 4);
    ctx.fill();
  }
  ctx.restore();

  const padX = Math.round(W * 0.04);
  const topY = stripH + 26;
  const botLimit = H - stripH - 26;

  if (!isPortrait) {
    // Left column: Circular Mandala + Framed Face Claim Portrait + Performer Banner
    const leftW = Math.round(W * 0.31);
    const fcH = botLimit - topY - 122;
    drawFramedPortrait(ctx, fcImg, logoImg, padX, topY, leftW, fcH, 999, colors, form, true);

    drawHarmsAdlibsRow(ctx, padX, topY + fcH + 16, leftW, 96, form, colors);

    // Right column: Cinema Screen Transparent Window + Bottom Theatrical Plaque
    const rightX = padX + leftW + 30;
    const rightW = W - rightX - padX;

    // Top Cinema Title Bar
    ctx.fillStyle = accent;
    ctx.font = '700 13px monospace';
    ctx.fillText(
      clipText(ctx, `THEATRICAL RVN · ${form.performerName.toUpperCase()}`, rightW * 0.65),
      rightX,
      topY + 14
    );

    ctx.fillStyle = '#F0F5F1';
    ctx.font = `900 ${Math.round(Math.min(54, H * 0.056))}px ${titleFontFamily}`;
    ctx.fillText(clipText(ctx, form.songTitle.toUpperCase() || 'PANDORA', rightW - 220), rightX, topY + 64);

    drawDraevenLogoBadge(ctx, logoImg, W - padX - 208, topY + 12, 208, 44, accent, panelBg);

    const screenY = topY + 84;
    const dockH = 186;
    const screenH = botLimit - screenY - dockH - 18;
    carveTransparentVideoWindow(ctx, rightX, screenY, rightW, screenH, accent, 14);

    // Bottom Cinema Music & Blank Lyrics Console
    drawMusicPlayerDock(ctx, rightX, screenY + screenH + 18, rightW, dockH, form, colors, logoImg, albumImg);
  } else {
    const contentW = W - padX * 2;
    // Portrait Top Title
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = '700 15px monospace';
    ctx.fillText(`✦  ${form.coverTypeLabel.toUpperCase() || 'ARCANE CINEMA COVER'}  ✦`, W / 2, topY + 18);

    ctx.fillStyle = '#F0F5F1';
    ctx.font = `900 ${W > 1000 ? 58 : 48}px ${titleFontFamily}`;
    ctx.fillText(clipText(ctx, form.songTitle.toUpperCase() || 'PANDORA', contentW), W / 2, topY + 72);
    ctx.textAlign = 'left';

    const screenY = topY + 98;
    const screenH = Math.round((botLimit - screenY) * 0.44);
    carveTransparentVideoWindow(ctx, padX, screenY, contentW, screenH, accent, 18);

    const lowerY = screenY + screenH + 22;
    const fcW = Math.round(contentW * 0.42);
    const lowerH = botLimit - lowerY - 70;
    drawFramedPortrait(ctx, fcImg, logoImg, padX, lowerY, fcW, lowerH, 999, colors, form, true);

    const infoX = padX + fcW + 20;
    const infoW = contentW - fcW - 20;
    drawHarmsAdlibsRow(ctx, infoX, lowerY, infoW, 102, form, colors);
    drawMusicPlayerDock(
      ctx,
      infoX,
      lowerY + 116,
      infoW,
      Math.max(130, lowerH - 116),
      form,
      colors,
      logoImg,
      albumImg
    );

    drawDraevenLogoBadge(ctx, logoImg, padX, botLimit - 48, 220, 46, accent, panelBg);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(231, 236, 232, 0.78)';
    ctx.font = '700 12px monospace';
    ctx.fillText("© DRAEVEN'S ENTERTAINMENT · CINEMA STAGE", W - padX, botLimit - 18);
    ctx.textAlign = 'left';
  }
}

// ============================================================================
// STYLE 04: CRYSTAL POLAROID SPLIT (Tilted Polaroid + Frosted Glass Cutout)
// ============================================================================
function renderCrystalPolaroidStyle({
  ctx,
  W,
  H,
  colors,
  form,
  logoImg,
  fcImg,
  albumImg,
  titleFontFamily,
}: RenderCoverContext) {
  drawSharedBackdrop(ctx, W, H, colors, 'minimal');

  const isPortrait = H > W;
  const accent = colors.accentColor;
  const panelBg = colors.panelColor;
  const panelDark = shiftHex(colors.panelColor, -0.52);
  const pad = Math.round(Math.min(W, H) * 0.045);

  const drawPolaroidCard = (px: number, py: number, pw: number, ph: number) => {
    ctx.save();
    ctx.translate(px + pw / 2, py + ph / 2);
    ctx.rotate(-0.032);
    ctx.translate(-(px + pw / 2), -(py + ph / 2));

    drawRoundedRectPath(ctx, px, py, pw, ph, 14);
    ctx.fillStyle = '#F2F6F3';
    ctx.fill();
    ctx.strokeStyle = hexToRgba(accent, 0.65);
    ctx.lineWidth = 2;
    ctx.stroke();

    const innerPad = 16;
    const footerSpace = Math.round(ph * 0.2);
    drawFramedPortrait(
      ctx,
      fcImg,
      logoImg,
      px + innerPad,
      py + innerPad,
      pw - innerPad * 2,
      ph - innerPad - footerSpace,
      8,
      colors,
      form,
      false
    );

    // Washi tape across top corners
    ctx.save();
    ctx.translate(px + pw * 0.5, py + 2);
    ctx.rotate(-0.04);
    ctx.fillStyle = hexToRgba(accent, 0.75);
    ctx.fillRect(-52, -10, 104, 20);
    ctx.restore();

    // Handwritten performer caption at bottom of white polaroid
    ctx.fillStyle = panelDark;
    ctx.font = `italic 800 ${Math.round(pw * 0.082)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(
      clipText(ctx, form.performerName || 'Resonator', pw - 36),
      px + pw / 2,
      py + ph - footerSpace * 0.52
    );
    ctx.fillStyle = shiftHex(panelDark, 0.2);
    ctx.font = '700 12px monospace';
    ctx.fillText(
      clipText(ctx, form.coverTypeLabel.toUpperCase() || 'RVN COVER', pw - 36),
      px + pw / 2,
      py + ph - footerSpace * 0.22
    );
    ctx.textAlign = 'left';
    ctx.restore();
  };

  if (!isPortrait) {
    const polW = Math.round(W * 0.3);
    const polH = H - pad * 2 - 125;
    drawPolaroidCard(pad + 12, pad + 14, polW, polH);
    drawHarmsAdlibsRow(ctx, pad, pad + polH + 34, polW + 24, 96, form, colors);

    const rightX = pad + polW + 52;
    const rightW = W - rightX - pad;

    // Top Minimal Header + Song Title
    ctx.fillStyle = '#F0F5F1';
    ctx.font = `900 ${Math.round(Math.min(52, H * 0.055))}px ${titleFontFamily}`;
    ctx.fillText(clipText(ctx, form.songTitle.toUpperCase() || 'PANDORA', rightW - 230), rightX, pad + 44);
    ctx.fillStyle = accent;
    ctx.font = '600 16px sans-serif';
    ctx.fillText(
      clipText(ctx, `Cover by ${form.performerName || 'Member'}  ·  Original: ${form.originalArtist}`, rightW - 230),
      rightX,
      pad + 72
    );

    drawDraevenLogoBadge(ctx, logoImg, W - pad - 210, pad + 8, 210, 44, accent, panelBg);

    const winY = pad + 92;
    const dockH = 185;
    const winH = H - winY - dockH - pad - 26;
    carveTransparentVideoWindow(ctx, rightX, winY, rightW, winH, accent, 26);

    drawMusicPlayerDock(ctx, rightX, winY + winH + 18, rightW, dockH, form, colors, logoImg, albumImg);
    ctx.fillStyle = 'rgba(231, 236, 232, 0.72)';
    ctx.font = '700 11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText("© DRAEVEN'S ENTERTAINMENT · WM PROTECTED", W - pad, H - 18);
    ctx.textAlign = 'left';
  } else {
    const contentW = W - pad * 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F0F5F1';
    ctx.font = `900 ${W > 1000 ? 54 : 44}px ${titleFontFamily}`;
    ctx.fillText(clipText(ctx, form.songTitle.toUpperCase() || 'PANDORA', contentW), W / 2, pad + 44);
    ctx.fillStyle = accent;
    ctx.font = '700 15px monospace';
    ctx.fillText(
      clipText(ctx, `${form.performerName.toUpperCase()}  ·  ${form.hashtags.toUpperCase()}`, contentW),
      W / 2,
      pad + 74
    );
    ctx.textAlign = 'left';

    const splitY = pad + 104;
    const splitH = Math.round(H * 0.44);
    const polW = Math.round(contentW * 0.44);
    drawPolaroidCard(pad + 6, splitY + 8, polW - 12, splitH - 16);

    const winX = pad + polW + 18;
    const winW = contentW - polW - 18;
    carveTransparentVideoWindow(ctx, winX, splitY, winW, splitH, accent, 24);

    const harmsY = splitY + splitH + 22;
    drawHarmsAdlibsRow(ctx, pad, harmsY, contentW, 96, form, colors);

    const dockY = harmsY + 114;
    const dockH = H - dockY - pad - 70;
    drawMusicPlayerDock(ctx, pad, dockY, contentW, Math.max(150, dockH), form, colors, logoImg, albumImg);

    drawDraevenLogoBadge(ctx, logoImg, pad, H - pad - 48, 224, 46, accent, panelBg);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(231, 236, 232, 0.78)';
    ctx.font = '700 12px monospace';
    ctx.fillText("© DRAEVEN'S ENTERTAINMENT", W - pad, H - pad - 20);
    ctx.textAlign = 'left';
  }
}

export function renderCoverTemplate(rc: RenderCoverContext) {
  switch (rc.styleId) {
    case 'thumbnail-stage':
      renderThumbnailStageStyle(rc);
      break;
    case 'arcane-cinema':
      renderArcaneCinemaStyle(rc);
      break;
    case 'crystal-polaroid':
      renderCrystalPolaroidStyle(rc);
      break;
    case 'console-hud':
    default:
      renderConsoleHudStyle(rc);
      break;
  }
}
