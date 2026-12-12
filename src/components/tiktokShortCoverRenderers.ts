import { hexToRgba, shiftHex, type CustomColorScheme } from '../utils/colorUtils';

export type ShortCoverStyleId =
  | 'browser-cover'
  | 'window-cast'
  | 'candy-player'
  | 'side-spotlight';

export type ShortCoverSizeId = '9:16' | '3:4' | '1:1';

export interface ShortCoverSizeSpec {
  id: ShortCoverSizeId;
  label: string;
  sublabel: string;
  width: number;
  height: number;
  aspectClass: string;
}

export interface ShortCoverStyleMeta {
  id: ShortCoverStyleId;
  code: string;
  label: string;
  description: string;
}

export interface ShortCoverMemberSlot {
  id: string;
  name: string;
  faceClaim: string;
  role: string;
  avatarUrl: string | null;
}

export interface ShortCoverFormState {
  agencyName: string;
  songTitle: string;
  coverLabel: string;
  originalArtist: string;
  hashtags: string;
  browserUrl: string;
  browserTabs: string;
  activeBrowserTab: string;
  socialHandle: string;
  watermarkNotice: string;
  nowSingingTitle: string;
  playerSubtitle: string;
  transparentVideoWindow: boolean;
  hollowDisplayTitle: boolean;
  showWaveform: boolean;
}

export interface RenderShortCoverContext {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  sizeId: ShortCoverSizeId;
  styleId: ShortCoverStyleId;
  colors: CustomColorScheme;
  form: ShortCoverFormState;
  members: ShortCoverMemberSlot[];
  activeMemberIndex: number;
  titleFontFamily: string;
  logoImg: HTMLImageElement | null;
  backdropImg: HTMLImageElement | null;
  previewVideoImg: HTMLImageElement | null;
  memberImgs: Record<string, HTMLImageElement | null>;
}

export const SHORT_COVER_STYLES: ShortCoverStyleMeta[] = [
  {
    id: 'browser-cover',
    code: '01 · BROWSER FRAME',
    label: 'Dreamy Browser Cover',
    description:
      'Gaya bar peramban & tab kategori, avatar penyanyi di atas, judul hollow outlined & ikon sosmed.',
  },
  {
    id: 'window-cast',
    code: '02 · WINDOW CAST',
    label: 'Window & Member Row',
    description:
      'Bingkai kaca bertitik 3, pita "Name as Faceclaim", spektrum musik, dan barisan cast member bulat.',
  },
  {
    id: 'candy-player',
    code: '03 · BROADCAST CARD',
    label: 'Broadcast & Mini Cast',
    description:
      'Judul miring dinamis, kapsul "Singing Now!", layar frame putih dengan kode spektrum & kartu cast.',
  },
  {
    id: 'side-spotlight',
    code: '04 · SIDE SPOTLIGHT',
    label: 'Side Cast & Player',
    description:
      'Layar vertikal diapit kolom cast kiri-kanan, spotlight mikrofon aktif, waveform & pemutar musik.',
  },
];

export const SHORT_COVER_SIZES: ShortCoverSizeSpec[] = [
  {
    id: '9:16',
    label: '9 : 16',
    sublabel: 'TikTok / Reels',
    width: 1080,
    height: 1920,
    aspectClass: 'aspect-[9/16] w-full max-w-[330px] mx-auto',
  },
  {
    id: '3:4',
    label: '3 : 4',
    sublabel: 'Feeds Vertical',
    width: 1080,
    height: 1440,
    aspectClass: 'aspect-[3/4] w-full max-w-[390px] mx-auto',
  },
  {
    id: '1:1',
    label: '1 : 1',
    sublabel: 'Square Short',
    width: 1080,
    height: 1080,
    aspectClass: 'aspect-square w-full max-w-[440px] mx-auto',
  },
];

export const SHORT_COVER_THEME_PRESETS: CustomColorScheme[] = [
  {
    id: 'cobalt-sky',
    label: 'Cobalt Ice',
    bgColor: '#2E43B8',
    panelColor: '#19266E',
    accentColor: '#93C5FD',
    photoTintStrength: 45,
  },
  {
    id: 'mocha-latte',
    label: 'Mocha Latte',
    bgColor: '#6D432B',
    panelColor: '#3A2316',
    accentColor: '#F3D2B3',
    photoTintStrength: 40,
  },
  {
    id: 'bubblegum-pop',
    label: 'Candy Pink',
    bgColor: '#9D174D',
    panelColor: '#4C0519',
    accentColor: '#F472B6',
    photoTintStrength: 45,
  },
  {
    id: 'draeven-emerald',
    label: 'Draeven Jade',
    bgColor: '#1D563A',
    panelColor: '#0D261A',
    accentColor: '#6EE7B7',
    photoTintStrength: 50,
  },
  {
    id: 'velvet-rose',
    label: 'Rose Stage',
    bgColor: '#881337',
    panelColor: '#3E0B1D',
    accentColor: '#FDA4AF',
    photoTintStrength: 45,
  },
  {
    id: 'violet-dream',
    label: 'Violet Mist',
    bgColor: '#4C1D95',
    panelColor: '#230E48',
    accentColor: '#DDD6FE',
    photoTintStrength: 45,
  },
];

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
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

function clipAndFitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (!text) return '';
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (ctx.measureText(`${trimmed}...`).width > maxWidth && trimmed.length > 0) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}...`;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  biasY = 0.25
) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) * biasY;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function drawAvatarInCircle(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  fallbackText: string,
  cx: number,
  cy: number,
  r: number,
  colors: CustomColorScheme
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  if (img) {
    drawCoverImage(ctx, img, cx - r, cy - r, r * 2, r * 2, 0.22);
  } else {
    const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    grad.addColorStop(0, shiftHex(colors.panelColor, 0.2));
    grad.addColorStop(1, shiftHex(colors.bgColor, -0.4));
    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(r * 0.72)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fallbackText.slice(0, 2).toUpperCase() || 'DR', cx, cy + 2);
  }
  ctx.restore();
}

function drawAvatarInRoundedBox(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  fallbackText: string,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  colors: CustomColorScheme
) {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.clip();

  if (img) {
    drawCoverImage(ctx, img, x, y, w, h, 0.22);
  } else {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, shiftHex(colors.panelColor, 0.22));
    grad.addColorStop(1, shiftHex(colors.bgColor, -0.45));
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(Math.min(w, h) * 0.34)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fallbackText.slice(0, 2).toUpperCase() || 'DR', x + w / 2, y + h / 2);
  }
  ctx.restore();
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  alpha = 0.92
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a1 = (i * Math.PI) / 2;
    const a2 = a1 + Math.PI / 4;
    if (i === 0) ctx.moveTo(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r);
    else ctx.lineTo(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r);
    ctx.lineTo(cx + Math.cos(a2) * (r * 0.26), cy + Math.sin(a2) * (r * 0.26));
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawAmbientBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  colors: CustomColorScheme,
  backdropImg: HTMLImageElement | null
) {
  const darkBase = shiftHex(colors.panelColor, -0.58);
  const bg = ctx.createLinearGradient(0, 0, W * 0.35, H);
  bg.addColorStop(0, shiftHex(colors.bgColor, 0.14));
  bg.addColorStop(0.5, colors.panelColor);
  bg.addColorStop(1, darkBase);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  if (backdropImg) {
    ctx.save();
    ctx.globalAlpha = 0.32;
    drawCoverImage(ctx, backdropImg, 0, 0, W, H, 0.3);
    ctx.restore();
  }

  const tintRatio = Math.max(0.15, Math.min(0.88, colors.photoTintStrength / 100));
  const wash = ctx.createLinearGradient(0, 0, 0, H);
  wash.addColorStop(0, hexToRgba(colors.bgColor, tintRatio * 0.65));
  wash.addColorStop(0.5, hexToRgba(colors.panelColor, tintRatio * 0.48));
  wash.addColorStop(1, hexToRgba(darkBase, 0.78));
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);

  // Atmospheric glow orbs
  const orb = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.45, W * 0.85);
  orb.addColorStop(0, hexToRgba(colors.accentColor, 0.22));
  orb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb;
  ctx.fillRect(0, 0, W, H);
}

function punchTransparentOrFillStage(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  transparentWindow: boolean,
  previewVideoImg: HTMLImageElement | null,
  colors: CustomColorScheme
) {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.clip();

  if (previewVideoImg) {
    drawCoverImage(ctx, previewVideoImg, x, y, w, h, 0.22);
    // Subtle dark gradient for legibility of overlaid spectrum/text
    const ov = ctx.createLinearGradient(0, y, 0, y + h);
    ov.addColorStop(0, 'rgba(0,0,0,0.22)');
    ov.addColorStop(0.5, 'rgba(0,0,0,0.06)');
    ov.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = ov;
    ctx.fillRect(x, y, w, h);
  } else if (transparentWindow) {
    ctx.clearRect(x - 2, y - 2, w + 4, h + 4);
  } else {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, shiftHex(colors.panelColor, -0.35));
    grad.addColorStop(1, shiftHex(colors.bgColor, -0.5));
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

function drawEqualizerBars(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  totalW: number,
  maxH: number,
  barColor: string,
  glowColor: string,
  count = 29,
  centered = false
) {
  const heights = [
    0.16, 0.28, 0.19, 0.36, 0.58, 0.42, 0.26, 0.48, 0.72, 0.94, 0.65, 0.44, 0.84, 0.52,
    0.35, 0.62, 0.92, 0.78, 0.48, 0.68, 0.38, 0.54, 0.29, 0.42, 0.22, 0.34, 0.18, 0.25, 0.14,
  ];
  const step = totalW / count;
  const barW = Math.max(4, step * 0.54);
  const startX = cx - totalW / 2;

  ctx.save();
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 12;
  ctx.fillStyle = barColor;
  for (let i = 0; i < count; i++) {
    const ratio = heights[i % heights.length];
    const bh = Math.max(8, maxH * ratio);
    const bx = startX + i * step + (step - barW) / 2;
    const by = centered ? baseY - bh / 2 : baseY - bh;
    drawRoundedRectPath(ctx, bx, by, barW, bh, barW / 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMicIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.12);
  ctx.lineCap = 'round';

  const capW = size * 0.42;
  const capH = size * 0.58;
  drawRoundedRectPath(ctx, cx - capW / 2, cy - size * 0.44, capW, capH, capW / 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy - size * 0.04, size * 0.36, 0, Math.PI);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.32);
  ctx.lineTo(cx, cy + size * 0.5);
  ctx.moveTo(cx - size * 0.22, cy + size * 0.5);
  ctx.lineTo(cx + size * 0.22, cy + size * 0.5);
  ctx.stroke();
  ctx.restore();
}

function drawSocialIconsRow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  iconSize: number,
  gap: number,
  fgColor: string,
  ringColor: string
) {
  const totalW = iconSize * 3 + gap * 2;
  const startX = cx - totalW / 2;

  // 1. Instagram outline
  {
    const ix = startX;
    const iy = cy - iconSize / 2;
    ctx.save();
    ctx.fillStyle = ringColor;
    ctx.beginPath();
    ctx.arc(ix + iconSize / 2, cy, iconSize * 0.58, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = fgColor;
    ctx.lineWidth = 3;
    drawRoundedRectPath(ctx, ix + 8, iy + 8, iconSize - 16, iconSize - 16, 10);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(ix + iconSize / 2, cy, iconSize * 0.18, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = fgColor;
    ctx.beginPath();
    ctx.arc(ix + iconSize * 0.72, iy + iconSize * 0.28, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. Pinterest / Globe badge
  {
    const px = startX + iconSize + gap;
    ctx.save();
    ctx.fillStyle = ringColor;
    ctx.beginPath();
    ctx.arc(px + iconSize / 2, cy, iconSize * 0.58, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = fgColor;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(px + iconSize / 2, cy, iconSize * 0.34, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = fgColor;
    ctx.font = `900 ${Math.round(iconSize * 0.48)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P', px + iconSize / 2, cy + 2);
    ctx.restore();
  }

  // 3. TikTok music note
  {
    const tx = startX + (iconSize + gap) * 2;
    const tcx = tx + iconSize / 2;
    ctx.save();
    ctx.fillStyle = ringColor;
    ctx.beginPath();
    ctx.arc(tcx, cy, iconSize * 0.58, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = fgColor;
    ctx.fillStyle = fgColor;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(tcx - 5, cy + 8, 7.5, Math.PI * 0.35, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tcx + 2, cy + 8);
    ctx.lineTo(tcx + 2, cy - 14);
    ctx.quadraticCurveTo(tcx + 6, cy - 4, tx + iconSize - 13, cy - 5);
    ctx.stroke();
    ctx.restore();
  }
}

function drawDraevenWatermarkBadge(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
  x: number,
  y: number,
  size: number,
  colors: CustomColorScheme
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.fillStyle = '#080B09';
  ctx.fill();
  ctx.strokeStyle = colors.accentColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2 - 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(logoImg, x + 2, y + 2, size - 4, size - 4);
    ctx.restore();
  }
  ctx.restore();
}

// ============================================================================
// STYLE 01: DREAMY BROWSER COVER (Inspired by image_25f7b995.png)
// ============================================================================
function renderBrowserCover(rc: RenderShortCoverContext) {
  const { ctx, W, H, colors, form, members, activeMemberIndex, titleFontFamily, logoImg, backdropImg, previewVideoImg, memberImgs } = rc;
  const activeMember = members[activeMemberIndex] ?? members[0];
  const activeImg = activeMember ? memberImgs[activeMember.id] ?? null : null;

  drawAmbientBackdrop(ctx, W, H, colors, backdropImg);

  const scaleFactor = H / 1920;
  const topBarH = Math.round(92 * Math.max(0.75, scaleFactor));
  const subStripY = topBarH + 6;
  const navY = subStripY + Math.round(48 * Math.max(0.78, scaleFactor));
  const navH = Math.round(52 * Math.max(0.78, scaleFactor));

  // Cutout Video Window Stage (Middle section behind avatar, hollow title & carousel controls)
  const stagePadX = 34;
  const stageTop = navY + navH + 22;
  const bottomDockH = Math.round(215 * Math.max(0.78, scaleFactor));
  const stageH = H - bottomDockH - stageTop;

  punchTransparentOrFillStage(
    ctx,
    stagePadX,
    stageTop,
    W - stagePadX * 2,
    stageH,
    30,
    form.transparentVideoWindow,
    previewVideoImg,
    colors
  );

  // Subtle glass border on transparent cutout stage
  ctx.save();
  drawRoundedRectPath(ctx, stagePadX, stageTop, W - stagePadX * 2, stageH, 30);
  ctx.strokeStyle = hexToRgba('#FFFFFF', 0.48);
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();

  // Top White Browser Chrome Strip
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.fillRect(0, 0, W, topBarH);

  // Browser hamburger
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const ly = topBarH * 0.36 + i * 10;
    ctx.beginPath();
    ctx.moveTo(26, ly);
    ctx.lineTo(52, ly);
    ctx.stroke();
  }

  // Pill 1: Layout credit
  const p1X = 72;
  const p1W = Math.round(W * 0.27);
  const pillH = Math.round(topBarH * 0.52);
  const pillY = (topBarH - pillH) / 2;
  drawRoundedRectPath(ctx, p1X, pillY, p1W, pillH, pillH / 2);
  ctx.fillStyle = '#F1F5F9';
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(clipAndFitText(ctx, `DRAEVEN'S STUDIO`, p1W - 36), p1X + 16, topBarH / 2);

  // User silhouette icon
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(p1X + p1W + 24, topBarH * 0.43, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p1X + p1W + 24, topBarH * 0.67, 11, Math.PI, 0);
  ctx.stroke();

  // Pill 2: URL
  const p2X = p1X + p1W + 48;
  const p2W = Math.round(W * 0.31);
  drawRoundedRectPath(ctx, p2X, pillY, p2W, pillH, pillH / 2);
  ctx.fillStyle = '#CBD5E1';
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.font = '600 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    clipAndFitText(ctx, form.browserUrl || 'https://draeven.ent/rvn', p2W - 22),
    p2X + p2W / 2,
    topBarH / 2
  );

  // Top-right hashtag + status icons
  ctx.fillStyle = '#334155';
  ctx.font = '700 14px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('#RVNCOVER', W - 115, topBarH / 2);

  drawRoundedRectPath(ctx, W - 98, topBarH / 2 - 11, 34, 22, 5);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(W - 95, topBarH / 2 - 8, 22, 16);

  drawDraevenWatermarkBadge(ctx, logoImg, W - 52, topBarH / 2 - 18, 36, colors);

  // Ticker strip below browser
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '700 15px monospace';
  ctx.fillText(
    clipAndFitText(
      ctx,
      `♡  ${form.watermarkNotice || "DRAEVEN'S ENTERTAINMENT · DO NOT REPOST"}  ♡`,
      W - 60
    ),
    W / 2,
    subStripY + 18
  );

  // Frosted Tab Pill Bar
  const tabPadX = 110;
  const tabW = W - tabPadX * 2;
  drawRoundedRectPath(ctx, tabPadX, navY, tabW, navH, navH / 2);
  ctx.fillStyle = hexToRgba('#FFFFFF', 0.18);
  ctx.fill();
  ctx.strokeStyle = hexToRgba('#FFFFFF', 0.35);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const rawTabs = (form.browserTabs || 'NEWS, STORY, COVER, SOLOS, COLLAB')
    .split(',')
    .map((t) => t.trim().toUpperCase())
    .filter(Boolean)
    .slice(0, 5);
  const tabs = rawTabs.length > 0 ? rawTabs : ['NEWS', 'STORY', 'COVER', 'SOLOS', 'COLLAB'];
  const activeTabUpper = (form.activeBrowserTab || 'COVER').trim().toUpperCase();
  const tabStep = tabW / tabs.length;

  tabs.forEach((t, idx) => {
    const tcx = tabPadX + tabStep * (idx + 0.5);
    const isSel = t === activeTabUpper || (idx === 2 && !tabs.includes(activeTabUpper));
    if (isSel) {
      drawRoundedRectPath(ctx, tcx - tabStep * 0.42, navY + 6, tabStep * 0.84, navH - 12, (navH - 12) / 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.fillStyle = shiftHex(colors.panelColor, -0.35);
      ctx.font = '800 18px sans-serif';
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 17px sans-serif';
    }
    ctx.fillText(clipAndFitText(ctx, t, tabStep - 12), tcx, navY + navH / 2 + 1);
  });

  // Floating Active Singer Avatar & "ON MIC" Badge
  const avatarR = Math.round(78 * Math.max(0.75, scaleFactor));
  const avatarY = stageTop + avatarR + 48;
  const avatarX = W / 2;

  // Soft New Post bell left & Close cross right inside stage top
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '700 16px sans-serif';
  ctx.fillText('🔔 New Post', stagePadX + 95, stageTop + 66);
  ctx.font = '700 28px sans-serif';
  ctx.fillText('✕', W - stagePadX - 48, stageTop + 62);

  // Double ring halo
  ctx.save();
  ctx.shadowColor = colors.accentColor;
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarR + 9, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarR + 4, 0, Math.PI * 2);
  ctx.fillStyle = colors.panelColor;
  ctx.fill();
  ctx.restore();

  drawAvatarInCircle(
    ctx,
    activeImg,
    activeMember?.name ?? 'RVN',
    avatarX,
    avatarY,
    avatarR,
    colors
  );

  // Sparkle Stars + Singer Name + ON MIC
  const singerY = avatarY + avatarR + 36;
  const singerLabel = (activeMember?.name || 'MEMBER').toUpperCase();
  ctx.font = `900 ${Math.round(34 * Math.max(0.8, scaleFactor))}px sans-serif`;
  const singerW = ctx.measureText(singerLabel).width;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(clipAndFitText(ctx, singerLabel, W * 0.6), avatarX, singerY);
  ctx.restore();

  drawSparkle(ctx, avatarX - singerW / 2 - 26, singerY - 2, 13, '#FFFFFF');
  drawSparkle(ctx, avatarX + singerW / 2 + 26, singerY - 2, 13, '#FFFFFF');

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '700 19px monospace';
  ctx.fillText(form.nowSingingTitle || 'ON MIC', avatarX, singerY + 32);

  // Carousel < > Arrows inside stage flanks
  [stagePadX + 42, W - stagePadX - 42].forEach((ax, i) => {
    const ay = stageTop + stageH * 0.55;
    ctx.beginPath();
    ctx.arc(ax, ay, 24, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 24px sans-serif';
    ctx.fillText(i === 0 ? '<' : '>', ax, ay + 1);
  });

  // Center Outlined Hollow or Solid Display Song Title + "ARTIST — COVER"
  const titleCenterY = stageTop + stageH * 0.62;
  const bigTitleSize = Math.round((W >= 1080 ? 84 : 68) * Math.max(0.74, scaleFactor));
  const titleText = (form.songTitle || 'BLUE VALENTINE').toUpperCase();
  const subTitleText = `${(form.originalArtist || 'DRAEVEN').toUpperCase()} — ${(form.coverLabel || 'COVER').toUpperCase()}`;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.font = `900 ${bigTitleSize}px ${titleFontFamily}`;
  const fittedTitle = clipAndFitText(ctx, titleText, W - 180);

  if (form.hollowDisplayTitle) {
    ctx.fillStyle = hexToRgba(colors.panelColor, 0.35);
    ctx.fillText(fittedTitle, W / 2, titleCenterY - 46);
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText(fittedTitle, W / 2, titleCenterY - 46);

    ctx.font = `900 ${Math.round(bigTitleSize * 0.86)}px ${titleFontFamily}`;
    const fittedSub = clipAndFitText(ctx, subTitleText, W - 180);
    ctx.fillStyle = hexToRgba(colors.panelColor, 0.35);
    ctx.fillText(fittedSub, W / 2, titleCenterY + 46);
    ctx.lineWidth = 3.8;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText(fittedSub, W / 2, titleCenterY + 46);
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.68)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(fittedTitle, W / 2, titleCenterY - 46);
    ctx.font = `900 ${Math.round(bigTitleSize * 0.86)}px ${titleFontFamily}`;
    ctx.fillStyle = colors.accentColor;
    ctx.fillText(clipAndFitText(ctx, subTitleText, W - 180), W / 2, titleCenterY + 46);
  }
  ctx.restore();

  if (form.showWaveform) {
    drawEqualizerBars(
      ctx,
      W / 2,
      stageTop + stageH - 36,
      W * 0.44,
      54,
      '#FFFFFF',
      colors.accentColor,
      23,
      false
    );
  }

  // Bottom Social Dock + Permanent DRAEVEN'S Watermark
  const socialCenterY = H - bottomDockH + Math.round(bottomDockH * 0.36);
  drawSocialIconsRow(
    ctx,
    W / 2,
    socialCenterY,
    56,
    24,
    shiftHex(colors.panelColor, -0.4),
    'rgba(255,255,255,0.88)'
  );

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 20px sans-serif';
  ctx.fillText(
    clipAndFitText(ctx, `${form.socialHandle || '@DRAEVEN.RVN'} ON ALL PLATFORMS`, W - 120),
    W / 2,
    socialCenterY + 62
  );

  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.font = '700 13px monospace';
  ctx.fillText(
    "DRAEVEN'S ENTERTAINMENT  ·  THE WORLD BENEATH  ·  OFFICIAL SHORT COVER",
    W / 2,
    H - 42
  );

  // Bottom mobile home pill
  drawRoundedRectPath(ctx, W / 2 - 110, H - 24, 220, 12, 6);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.textAlign = 'left';
}

// ============================================================================
// STYLE 02: FROSTED WINDOW & MEMBER CAST ROW (Inspired by image_a30041ce.png)
// ============================================================================
function renderWindowCastCover(rc: RenderShortCoverContext) {
  const { ctx, W, H, colors, form, members, activeMemberIndex, titleFontFamily, logoImg, backdropImg, previewVideoImg, memberImgs } = rc;
  const activeMember = members[activeMemberIndex] ?? members[0];
  const scaleFactor = H / 1920;

  drawAmbientBackdrop(ctx, W, H, colors, backdropImg);

  // Top Scrolling Ticker Banner
  const tickerH = 44;
  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, W, tickerH);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 15px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    clipAndFitText(
      ctx,
      `@DESIGN BY DRAEVEN'S ENTERTAINMENT   •   @THE WORLD BENEATH   •   ${form.watermarkNotice}`,
      W - 36
    ),
    W / 2,
    tickerH / 2
  );

  // Agency Title & Hashtags
  const agencyY = tickerH + Math.round(52 * Math.max(0.75, scaleFactor));
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(56 * Math.max(0.74, scaleFactor))}px ${titleFontFamily}`;
  ctx.fillText(clipAndFitText(ctx, form.agencyName || "DRAEVEN'S ENTERTAINMENT", W - 72), W / 2, agencyY);
  ctx.restore();

  ctx.fillStyle = colors.accentColor;
  ctx.font = `800 ${Math.round(23 * Math.max(0.8, scaleFactor))}px sans-serif`;
  ctx.fillText(
    clipAndFitText(ctx, form.hashtags || '#COLLAB #RVN #AGENCY #COVER', W - 80),
    W / 2,
    agencyY + Math.round(44 * Math.max(0.75, scaleFactor))
  );

  // Main Frosted Window Container
  const winX = 48;
  const winY = agencyY + Math.round(78 * Math.max(0.76, scaleFactor));
  const winW = W - winX * 2;
  const winH = H - winY - 82;
  const memberShelfH = Math.round(235 * Math.max(0.75, scaleFactor));

  drawRoundedRectPath(ctx, winX, winY, winW, winH, 34);
  ctx.fillStyle = hexToRgba('#E5E7EB', 0.84);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // 3 Window dots top-right
  for (let d = 0; d < 3; d++) {
    ctx.beginPath();
    ctx.arc(winX + winW - 32 - d * 20, winY + 26, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = shiftHex(colors.panelColor, 0.05);
    ctx.fill();
  }

  // Inner Video Cutout Stage
  const stageX = winX + 34;
  const stageY = winY + 46;
  const stageW = winW - 68;
  const stageH = winH - memberShelfH - 54;

  punchTransparentOrFillStage(
    ctx,
    stageX,
    stageY,
    stageW,
    stageH,
    24,
    form.transparentVideoWindow,
    previewVideoImg,
    colors
  );

  ctx.save();
  drawRoundedRectPath(ctx, stageX, stageY, stageW, stageH, 24);
  ctx.strokeStyle = colors.bgColor;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // Overlapping Curved Pill Badge at top-center of stage ("NAME AS FACECLAIM")
  const badgeW = Math.min(stageW - 120, 560);
  const badgeH = 64;
  const badgeX = W / 2 - badgeW / 2;
  const badgeY = stageY - 4;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(badgeX, badgeY);
  ctx.lineTo(badgeX + badgeW, badgeY);
  ctx.quadraticCurveTo(badgeX + badgeW, badgeY + badgeH, badgeX + badgeW - 36, badgeY + badgeH);
  ctx.lineTo(badgeX + 36, badgeY + badgeH);
  ctx.quadraticCurveTo(badgeX, badgeY + badgeH, badgeX, badgeY);
  ctx.closePath();
  ctx.fillStyle = shiftHex(colors.panelColor, 0.05);
  ctx.fill();
  ctx.strokeStyle = colors.accentColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  const fcText = activeMember
    ? `${activeMember.name} AS ${activeMember.faceClaim || activeMember.role || 'RVN'}`.toUpperCase()
    : 'ACTIVE PERFORMER';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 26px sans-serif';
  ctx.fillText(clipAndFitText(ctx, fcText, badgeW - 44), W / 2, badgeY + badgeH * 0.52);
  ctx.restore();

  // Translucent "NOW SINGING" Metallic Header inside top of video window
  ctx.save();
  const nsY = stageY + 112;
  const nsGrad = ctx.createLinearGradient(0, nsY - 40, 0, nsY + 40);
  nsGrad.addColorStop(0, 'rgba(255,255,255,0.94)');
  nsGrad.addColorStop(0.55, hexToRgba(colors.accentColor, 0.72));
  nsGrad.addColorStop(1, 'rgba(255,255,255,0.22)');
  ctx.fillStyle = nsGrad;
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 12;
  ctx.font = `900 ${Math.round(74 * Math.max(0.75, scaleFactor))}px ${titleFontFamily}`;
  ctx.fillText(
    clipAndFitText(ctx, (form.nowSingingTitle || 'NOW SINGING').toUpperCase(), stageW - 40),
    W / 2,
    nsY
  );
  ctx.restore();

  // Spectrum Waveform along bottom of video window
  if (form.showWaveform) {
    drawEqualizerBars(
      ctx,
      W / 2,
      stageY + stageH - 22,
      stageW * 0.78,
      Math.round(145 * Math.max(0.72, scaleFactor)),
      '#FFFFFF',
      colors.accentColor,
      27,
      false
    );
  }

  // Bottom Shelf Inside Window: MEMBER: + Circular Cast Gallery
  const shelfTop = stageY + stageH + 18;
  ctx.textAlign = 'left';
  ctx.fillStyle = shiftHex(colors.panelColor, -0.2);
  ctx.font = '900 28px sans-serif';
  ctx.fillText('MEMBER:', stageX, shelfTop + 20);

  const visibleMembers = members.slice(0, 8);
  const count = Math.max(1, visibleMembers.length);
  const maxPerRow = count <= 5 ? count : Math.ceil(count / 2);
  const rows = count <= 5 ? 1 : 2;
  const avatarR =
    rows === 1
      ? Math.min(54, Math.floor((stageW - (maxPerRow - 1) * 26) / (maxPerRow * 2.15)))
      : Math.min(36, Math.floor((stageW - (maxPerRow - 1) * 22) / (maxPerRow * 2.2)));
  const rowGapY = rows === 2 ? avatarR * 2 + 34 : 0;

  visibleMembers.forEach((m, idx) => {
    const rowIdx = rows === 1 ? 0 : Math.floor(idx / maxPerRow);
    const colIdx = rows === 1 ? idx : idx % maxPerRow;
    const itemsInThisRow =
      rows === 1 ? count : rowIdx === 0 ? maxPerRow : count - maxPerRow;
    const itemSpacing = Math.min(185, stageW / Math.max(1, itemsInThisRow));
    const rowStartX = W / 2 - ((itemsInThisRow - 1) * itemSpacing) / 2;
    const cx = rowStartX + colIdx * itemSpacing;
    const cy = shelfTop + 56 + avatarR + rowIdx * rowGapY;
    const isActive = idx === activeMemberIndex;

    if (isActive) {
      ctx.save();
      ctx.shadowColor = colors.bgColor;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(cx, cy, avatarR + 6, 0, Math.PI * 2);
      ctx.fillStyle = colors.bgColor;
      ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, avatarR + 4, 0, Math.PI * 2);
      ctx.fillStyle = '#475569';
      ctx.fill();
    }

    drawAvatarInCircle(ctx, memberImgs[m.id] ?? null, m.name, cx, cy, avatarR, colors);

    // Live indicator dot for currently singing member
    if (isActive) {
      ctx.beginPath();
      ctx.arc(cx, cy + avatarR, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#EF4444';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = isActive ? shiftHex(colors.panelColor, -0.3) : '#334155';
    ctx.font = `900 ${rows === 1 ? 21 : 17}px sans-serif`;
    ctx.fillText(
      clipAndFitText(ctx, m.name.toUpperCase(), itemSpacing - 12),
      cx,
      cy + avatarR + (rows === 1 ? 26 : 20)
    );
  });

  // Footer Credit
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '700 18px monospace';
  ctx.fillText(
    clipAndFitText(ctx, `@LAYOUT BY DRAEVEN'S ENTERTAINMENT  ·  ${form.songTitle.toUpperCase()}`, W - 64),
    W / 2,
    H - 38
  );

  drawDraevenWatermarkBadge(ctx, logoImg, W - 76, H - 64, 44, colors);
  ctx.textAlign = 'left';
}

// ============================================================================
// STYLE 03: BROADCAST CARD & MINI CAST (Inspired by image_1b159ada.png)
// ============================================================================
function renderCandyPlayerCover(rc: RenderShortCoverContext) {
  const { ctx, W, H, colors, form, members, activeMemberIndex, titleFontFamily, logoImg, backdropImg, previewVideoImg, memberImgs } = rc;
  const activeMember = members[activeMemberIndex] ?? members[0];
  const activeImg = activeMember ? memberImgs[activeMember.id] ?? null : null;
  const scaleFactor = H / 1920;

  drawAmbientBackdrop(ctx, W, H, colors, backdropImg);

  // Top Kinetic Song Title + Original Artist
  const titleY = Math.round(135 * Math.max(0.75, scaleFactor));
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.translate(W / 2, titleY);
  ctx.transform(1, 0, -0.14, 1, 0, 0); // subtle kinetic slant
  ctx.shadowColor = shiftHex(colors.panelColor, -0.6);
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 6;
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(98 * Math.max(0.72, scaleFactor))}px ${titleFontFamily}`;
  ctx.fillText(clipAndFitText(ctx, (form.songTitle || 'HOT MESS').toUpperCase(), W - 120), 0, 0);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = `800 ${Math.round(28 * Math.max(0.8, scaleFactor))}px sans-serif`;
  ctx.fillText(
    clipAndFitText(
      ctx,
      `ORIGINAL SONG BY ${(form.originalArtist || 'DRAEVEN UNIT').toUpperCase()}`,
      W - 100
    ),
    W / 2,
    titleY + Math.round(74 * Math.max(0.75, scaleFactor))
  );

  // White Floating Pill: Active Singer ("NAME - ROLE / SINGING NOW!")
  const pillW = W - 130;
  const pillH = Math.round(138 * Math.max(0.76, scaleFactor));
  const pillX = (W - pillW) / 2;
  const pillY = titleY + Math.round(126 * Math.max(0.75, scaleFactor));

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 20;
  drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  const pAvatarR = pillH * 0.42;
  const pAvatarX = pillX + pAvatarR + 14;
  const pAvatarY = pillY + pillH / 2;
  drawAvatarInCircle(
    ctx,
    activeImg,
    activeMember?.name ?? 'RVN',
    pAvatarX,
    pAvatarY,
    pAvatarR,
    colors
  );

  ctx.beginPath();
  ctx.arc(pillX + pillW - 46, pAvatarY, 26, 0, Math.PI * 2);
  ctx.fillStyle = colors.accentColor;
  ctx.fill();

  const textStartX = pAvatarX + pAvatarR + 24;
  const textMaxW = pillX + pillW - 90 - textStartX;
  ctx.textAlign = 'left';
  ctx.fillStyle = shiftHex(colors.bgColor, 0.05);
  ctx.font = `900 ${Math.round(32 * Math.max(0.78, scaleFactor))}px sans-serif`;
  const singerHead = activeMember
    ? `${activeMember.name} - ${activeMember.role || activeMember.faceClaim || 'VOCAL'}`.toUpperCase()
    : 'MEMBER - MAIN VOCAL';
  ctx.fillText(clipAndFitText(ctx, singerHead, textMaxW), textStartX, pAvatarY - 14);

  ctx.fillStyle = hexToRgba(colors.accentColor, 0.9);
  ctx.font = `900 ${Math.round(28 * Math.max(0.78, scaleFactor))}px sans-serif`;
  ctx.fillText(
    clipAndFitText(ctx, (form.nowSingingTitle || 'SINGING NOW!').toUpperCase(), textMaxW),
    textStartX,
    pAvatarY + 24
  );

  // Hashtag Strip (First Hashtag Pill Highlighted)
  const hashY = pillY + pillH + Math.round(48 * Math.max(0.75, scaleFactor));
  const tags = (form.hashtags || '#COMEBACK #DEBUT #PROJECT #EVENT')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4);
  if (tags.length > 0) {
    ctx.font = `900 ${Math.round(28 * Math.max(0.78, scaleFactor))}px sans-serif`;
    const tagGap = 16;
    const widths = tags.map((t, i) => ctx.measureText(t.toUpperCase()).width + (i === 0 ? 32 : 8));
    const sumW = widths.reduce((a, b) => a + b, 0) + tagGap * (tags.length - 1);
    let curX = (W - sumW) / 2;
    tags.forEach((tag, i) => {
      const tw = widths[i];
      if (i === 0) {
        drawRoundedRectPath(ctx, curX, hashY - 22, tw, 44, 22);
        ctx.fillStyle = colors.accentColor;
        ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(tag.toUpperCase(), curX + tw / 2, hashY + 2);
      curX += tw + tagGap;
    });
  }

  // Central White-Framed Widescreen Transparent Video Cutout
  const frameX = 48;
  const frameY = hashY + Math.round(52 * Math.max(0.75, scaleFactor));
  const frameW = W - frameX * 2;
  const cardsBlockH = Math.round(365 * Math.max(0.7, scaleFactor));
  const frameH = Math.max(260, H - frameY - cardsBlockH - 125);

  punchTransparentOrFillStage(
    ctx,
    frameX,
    frameY,
    frameW,
    frameH,
    30,
    form.transparentVideoWindow,
    previewVideoImg,
    colors
  );

  ctx.save();
  drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, 30);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6.5;
  ctx.stroke();
  ctx.restore();

  // Spotify-style code waveform bar centered at bottom of video window
  if (form.showWaveform) {
    const codeY = frameY + frameH - 54;
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2 - 195, codeY, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    // 3 curved sound waves inside disc
    ctx.strokeStyle = colors.panelColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    [-7, 0, 7].forEach((off, idx) => {
      ctx.beginPath();
      ctx.arc(W / 2 - 195, codeY + off + 6, 11 - idx * 2, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    });

    drawEqualizerBars(
      ctx,
      W / 2 + 28,
      codeY,
      360,
      54,
      '#FFFFFF',
      colors.accentColor,
      21,
      true
    );
    ctx.restore();
  }

  // Row of 3-4 Mini Member Cards below Video Frame
  const rowTop = frameY + frameH + 24;
  // Dots ••• on left/right
  [frameX + 12, W - frameX - 54].forEach((dx) => {
    for (let d = 0; d < 3; d++) {
      ctx.beginPath();
      ctx.arc(dx + d * 20, rowTop + 6, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
    }
  });

  // Select up to 4 members to display neatly in mini-cast row
  let displayMembers = members;
  if (members.length > 4) {
    const start = Math.max(0, Math.min(members.length - 4, activeMemberIndex - 1));
    displayMembers = members.slice(start, start + 4);
  }
  const slotCount = Math.max(1, displayMembers.length);
  const gap = 18;
  const maxAreaW = W - 180;
  const cardW = Math.min(220, (maxAreaW - gap * (slotCount - 1)) / slotCount);
  const cardH = Math.round(cardW * 1.04);
  const startRowX = (W - (cardW * slotCount + gap * (slotCount - 1))) / 2;
  const cardsY = rowTop + 26;

  // Triangle Arrows < >
  ctx.fillStyle = '#FFFFFF';
  const arrowY = cardsY + cardH / 2;
  ctx.beginPath();
  ctx.moveTo(56, arrowY);
  ctx.lineTo(94, arrowY - 22);
  ctx.lineTo(94, arrowY + 22);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(W - 56, arrowY);
  ctx.lineTo(W - 94, arrowY - 22);
  ctx.lineTo(W - 94, arrowY + 22);
  ctx.closePath();
  ctx.fill();

  displayMembers.forEach((m, idx) => {
    const cx = startRowX + idx * (cardW + gap);
    const isSel = members[activeMemberIndex]?.id === m.id;

    drawAvatarInRoundedBox(
      ctx,
      memberImgs[m.id] ?? null,
      m.name,
      cx,
      cardsY,
      cardW,
      cardH,
      24,
      colors
    );

    ctx.save();
    drawRoundedRectPath(ctx, cx, cardsY, cardW, cardH, 24);
    ctx.strokeStyle = isSel ? colors.accentColor : '#FFFFFF';
    ctx.lineWidth = isSel ? 5.5 : 4;
    ctx.stroke();
    ctx.restore();

    // Name pill beneath card
    const pillNameY = cardsY + cardH + 14;
    drawRoundedRectPath(ctx, cx + 6, pillNameY, cardW - 12, 38, 19);
    ctx.fillStyle = isSel ? colors.accentColor : shiftHex(colors.accentColor, -0.12);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 22px sans-serif';
    ctx.fillText(
      clipAndFitText(ctx, m.name, cardW - 28),
      cx + cardW / 2,
      pillNameY + 20
    );
  });

  // Bottom Agency Watermark Bar
  drawDraevenWatermarkBadge(ctx, logoImg, 54, H - 102, 54, colors);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 22px Georgia, serif';
  ctx.fillText("DRAEVEN'S", 120, H - 82);
  ctx.fillStyle = colors.accentColor;
  ctx.font = '700 14px monospace';
  ctx.fillText('THE WORLD BENEATH · RVN', 120, H - 58);

  ctx.textAlign = 'right';
  ctx.fillStyle = hexToRgba('#FFFFFF', 0.56);
  ctx.font = '700 16px monospace';
  ctx.fillText(
    clipAndFitText(ctx, `${form.watermarkNotice || "DRAEVEN'S OFFICIAL TEMPLATE"}`, W * 0.52),
    W - 54,
    H - 72
  );
  ctx.textAlign = 'left';
}

// ============================================================================
// STYLE 04: SIDE CAST SPOTLIGHT & MUSIC PLAYER (Inspired by image_ceca50ab.png)
// ============================================================================
function renderSideSpotlightCover(rc: RenderShortCoverContext) {
  const { ctx, W, H, colors, form, members, activeMemberIndex, titleFontFamily, logoImg, backdropImg, previewVideoImg, memberImgs } = rc;
  const activeMember = members[activeMemberIndex] ?? members[0];
  const activeImg = activeMember ? memberImgs[activeMember.id] ?? null : null;
  const scaleFactor = H / 1920;

  drawAmbientBackdrop(ctx, W, H, colors, backdropImg);

  // Top Metallic / Glow Song Title + Hashtags
  const topTitleY = Math.round(92 * Math.max(0.75, scaleFactor));
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const titleGrad = ctx.createLinearGradient(0, topTitleY - 50, 0, topTitleY + 46);
  titleGrad.addColorStop(0, '#FFFFFF');
  titleGrad.addColorStop(0.55, '#FFFFFF');
  titleGrad.addColorStop(1, colors.accentColor);
  ctx.fillStyle = titleGrad;
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 14;
  ctx.font = `900 ${Math.round(108 * Math.max(0.7, scaleFactor))}px ${titleFontFamily}`;
  ctx.fillText(clipAndFitText(ctx, (form.songTitle || 'GIDDY').toUpperCase(), W - 100), W / 2, topTitleY);
  ctx.restore();

  // Hashtag row with center highlight pill
  const tagY = topTitleY + Math.round(82 * Math.max(0.75, scaleFactor));
  const tags = (form.hashtags || '#COVER #COLLAB #PROJECT #EVENT')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4);
  if (tags.length > 0) {
    ctx.font = `800 ${Math.round(28 * Math.max(0.78, scaleFactor))}px sans-serif`;
    const tagGap = 16;
    const widths = tags.map((t, i) => ctx.measureText(t.toUpperCase()).width + (i === 1 ? 30 : 8));
    const sumW = widths.reduce((a, b) => a + b, 0) + tagGap * (tags.length - 1);
    let curX = (W - sumW) / 2;
    tags.forEach((tag, i) => {
      const tw = widths[i];
      if (i === 1) {
        drawRoundedRectPath(ctx, curX, tagY - 22, tw, 44, 14);
        ctx.fillStyle = colors.accentColor;
        ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(tag.toUpperCase(), curX + tw / 2, tagY + 1);
      curX += tw + tagGap;
    });
  }

  // Tall Central Transparent Video Frame
  const frameX = 82;
  const frameY = tagY + Math.round(50 * Math.max(0.75, scaleFactor));
  const playerH = Math.round(156 * Math.max(0.78, scaleFactor));
  const frameW = W - frameX * 2;
  const frameH = H - frameY - playerH - 72;

  punchTransparentOrFillStage(
    ctx,
    frameX,
    frameY,
    frameW,
    frameH,
    30,
    form.transparentVideoWindow,
    previewVideoImg,
    colors
  );

  ctx.save();
  drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, 30);
  ctx.strokeStyle = colors.accentColor;
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();

  // Top Header Ribbon Inside Video Frame: "🎤 NAME 🎤" + Credit Line
  const ribbonY = frameY + 34;
  const ribbonH = 66;
  ctx.fillStyle = hexToRgba(colors.panelColor, 0.72);
  ctx.fillRect(frameX + 4, ribbonY, frameW - 8, ribbonH);

  const singerText = (activeMember?.name || 'CHAEHYUN').toUpperCase();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 40px sans-serif';
  const singerNameW = ctx.measureText(singerText).width;
  ctx.fillText(clipAndFitText(ctx, singerText, frameW - 180), W / 2, ribbonY + ribbonH / 2 + 2);

  drawMicIcon(ctx, W / 2 - singerNameW / 2 - 34, ribbonY + ribbonH / 2, 28, '#FFFFFF');
  drawMicIcon(ctx, W / 2 + singerNameW / 2 + 34, ribbonY + ribbonH / 2, 28, '#FFFFFF');

  ctx.fillStyle = hexToRgba('#FFFFFF', 0.84);
  ctx.font = 'italic 700 21px sans-serif';
  ctx.fillText(
    clipAndFitText(ctx, form.watermarkNotice || "LAYOUT COVER BY DRAEVEN'S", frameW - 60),
    W / 2,
    ribbonY + ribbonH + 34
  );

  // Left & Right Edge Member Cast Columns (up to 4 left + 4 right = 8 members)
  const sideMembers = members.slice(0, 8);
  const leftCast = sideMembers.slice(0, 4);
  const rightCast = sideMembers.slice(4, 8);
  const boxSz = Math.round(92 * Math.max(0.76, scaleFactor));
  const colTop = ribbonY + ribbonH + 92;
  const colAvailH = frameH - 280 - (colTop - frameY);
  const rowStep = Math.max(boxSz + 18, colAvailH / Math.max(leftCast.length, rightCast.length, 1));

  const drawSideSlot = (m: ShortCoverMemberSlot, sx: number, sy: number, isLeft: boolean) => {
    const isSel = activeMember?.id === m.id;
    drawAvatarInRoundedBox(ctx, memberImgs[m.id] ?? null, m.name, sx, sy, boxSz, boxSz, 16, colors);

    ctx.save();
    drawRoundedRectPath(ctx, sx, sy, boxSz, boxSz, 16);
    ctx.strokeStyle = isSel ? '#FFFFFF' : colors.accentColor;
    ctx.lineWidth = isSel ? 4.5 : 3;
    ctx.stroke();

    // Pointer triangle on edge
    ctx.fillStyle = isSel ? '#FFFFFF' : colors.accentColor;
    ctx.beginPath();
    if (isLeft) {
      ctx.moveTo(sx + boxSz + 14, sy + boxSz / 2);
      ctx.lineTo(sx + boxSz + 2, sy + boxSz / 2 - 8);
      ctx.lineTo(sx + boxSz + 2, sy + boxSz / 2 + 8);
    } else {
      ctx.moveTo(sx - 14, sy + boxSz / 2);
      ctx.lineTo(sx - 2, sy + boxSz / 2 - 8);
      ctx.lineTo(sx - 2, sy + boxSz / 2 + 8);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  leftCast.forEach((m, i) => {
    drawSideSlot(m, frameX + 26, colTop + i * rowStep, true);
  });
  rightCast.forEach((m, i) => {
    drawSideSlot(m, frameX + frameW - 26 - boxSz, colTop + i * rowStep, false);
  });

  // Lower-Center Active Spotlight Circle + Mic Badge + Bottom Waveform
  const waveY = frameY + frameH - 44;
  if (form.showWaveform) {
    drawEqualizerBars(
      ctx,
      W / 2,
      waveY,
      frameW - 44,
      86,
      hexToRgba('#FFFFFF', 0.9),
      colors.accentColor,
      39,
      true
    );
  }

  const spotR = Math.round(78 * Math.max(0.75, scaleFactor));
  const spotY = frameY + frameH - spotR - 66;
  ctx.save();
  ctx.shadowColor = colors.accentColor;
  ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.arc(W / 2, spotY, spotR + 5, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  drawAvatarInCircle(ctx, activeImg, activeMember?.name ?? 'RVN', W / 2, spotY, spotR, colors);

  // Small mic badge pill on bottom edge of spotlight avatar
  ctx.beginPath();
  ctx.arc(W / 2, spotY + spotR, 21, 0, Math.PI * 2);
  ctx.fillStyle = colors.accentColor;
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  drawMicIcon(ctx, W / 2, spotY + spotR, 18, '#FFFFFF');

  // Bottom White Floating Music Player Card
  const pCardX = frameX;
  const pCardY = frameY + frameH + 26;
  const pCardW = frameW;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18;
  drawRoundedRectPath(ctx, pCardX, pCardY, pCardW, playerH, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = colors.accentColor;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  const artSz = playerH - 30;
  const artX = pCardX + 18;
  const artY = pCardY + 15;
  drawAvatarInRoundedBox(
    ctx,
    backdropImg ?? logoImg,
    'RVN',
    artX,
    artY,
    artSz,
    artSz,
    18,
    colors
  );
  ctx.save();
  drawRoundedRectPath(ctx, artX, artY, artSz, artSz, 18);
  ctx.strokeStyle = colors.accentColor;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  const metaX = artX + artSz + 22;
  const metaW = pCardX + pCardW - 36 - metaX;
  ctx.textAlign = 'left';
  ctx.fillStyle = shiftHex(colors.panelColor, 0.05);
  ctx.font = `900 ${Math.round(30 * Math.max(0.8, scaleFactor))}px sans-serif`;
  ctx.fillText(
    clipAndFitText(
      ctx,
      `${(form.playerSubtitle || form.coverLabel || 'RVN ERA').toUpperCase()} - ${form.songTitle.toUpperCase()}`,
      metaW
    ),
    metaX,
    pCardY + playerH * 0.31
  );

  ctx.fillStyle = colors.bgColor;
  ctx.font = `800 ${Math.round(21 * Math.max(0.8, scaleFactor))}px sans-serif`;
  ctx.fillText(
    clipAndFitText(
      ctx,
      `SONG BY ${(form.originalArtist || 'DRAEVEN UNIT').toUpperCase()}`,
      metaW
    ),
    metaX,
    pCardY + playerH * 0.53
  );

  // Scrubber progress track + thumb + heart
  const barY = pCardY + playerH * 0.77;
  const barW = metaW - 44;
  ctx.fillStyle = hexToRgba(colors.accentColor, 0.35);
  drawRoundedRectPath(ctx, metaX, barY - 3, barW, 6, 3);
  ctx.fill();

  const fillW = barW * 0.28;
  ctx.fillStyle = colors.bgColor;
  drawRoundedRectPath(ctx, metaX, barY - 3, fillW, 6, 3);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(metaX + fillW, barY, 10, 0, Math.PI * 2);
  ctx.fill();

  // Heart icon right of progress bar
  const hx = pCardX + pCardW - 34;
  const hy = barY;
  ctx.fillStyle = colors.bgColor;
  ctx.beginPath();
  ctx.moveTo(hx, hy + 8);
  ctx.bezierCurveTo(hx - 14, hy - 2, hx - 12, hy - 14, hx, hy - 6);
  ctx.bezierCurveTo(hx + 12, hy - 14, hx + 14, hy - 2, hx, hy + 8);
  ctx.fill();
}

export function renderTikTokShortCoverTemplate(rc: RenderShortCoverContext) {
  rc.ctx.clearRect(0, 0, rc.W, rc.H);
  switch (rc.styleId) {
    case 'window-cast':
      renderWindowCastCover(rc);
      break;
    case 'candy-player':
      renderCandyPlayerCover(rc);
      break;
    case 'side-spotlight':
      renderSideSpotlightCover(rc);
      break;
    case 'browser-cover':
    default:
      renderBrowserCover(rc);
      break;
  }
}
