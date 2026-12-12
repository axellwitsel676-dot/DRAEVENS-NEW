export type ExportQualityId = 'standard' | 'hd' | 'ultra';
export type ExportFormatId = 'png' | 'webp' | 'jpg';

export interface ExportQualityOption {
  id: ExportQualityId;
  label: string;
  badge: string;
  scale: number;
}

export interface ExportFormatOption {
  id: ExportFormatId;
  label: string;
  mime: 'image/png' | 'image/webp' | 'image/jpeg';
  ext: 'png' | 'webp' | 'jpg';
  quality: number;
  supportsAlpha: boolean;
}

export const EXPORT_QUALITY_OPTIONS: ExportQualityOption[] = [
  { id: 'standard', label: 'Standar', badge: '1×', scale: 1 },
  { id: 'hd', label: 'HD+', badge: '1.5×', scale: 1.5 },
  { id: 'ultra', label: 'Ultra Tajam', badge: '2×', scale: 2 },
];

export const EXPORT_FORMAT_OPTIONS: ExportFormatOption[] = [
  {
    id: 'png',
    label: 'PNG (Lossless)',
    mime: 'image/png',
    ext: 'png',
    quality: 1,
    supportsAlpha: true,
  },
  {
    id: 'webp',
    label: 'WEBP (HD Hemat)',
    mime: 'image/webp',
    ext: 'webp',
    quality: 0.95,
    supportsAlpha: true,
  },
  {
    id: 'jpg',
    label: 'JPG (Ringan)',
    mime: 'image/jpeg',
    ext: 'jpg',
    quality: 0.94,
    supportsAlpha: false,
  },
];

export interface ExportCanvasParams {
  baseWidth: number;
  baseHeight: number;
  qualityId: ExportQualityId;
  formatId: ExportFormatId;
  filenameBase: string;
  preserveTransparency?: boolean;
  render: (ctx: CanvasRenderingContext2D, scale: number) => void | Promise<void>;
}

export async function exportCanvasAtQuality({
  baseWidth,
  baseHeight,
  qualityId,
  formatId,
  filenameBase,
  preserveTransparency = false,
  render,
}: ExportCanvasParams): Promise<{ width: number; height: number; ext: string }> {
  const qSpec =
    EXPORT_QUALITY_OPTIONS.find((q) => q.id === qualityId) ?? EXPORT_QUALITY_OPTIONS[0];
  const fSpec =
    EXPORT_FORMAT_OPTIONS.find((f) => f.id === formatId) ?? EXPORT_FORMAT_OPTIONS[0];

  const scale = qSpec.scale;
  const outW = Math.round(baseWidth * scale);
  const outH = Math.round(baseHeight * scale);

  const off = document.createElement('canvas');
  off.width = outW;
  off.height = outH;
  const ctx = off.getContext('2d');
  if (!ctx) {
    return { width: baseWidth, height: baseHeight, ext: fSpec.ext };
  }

  if (!fSpec.supportsAlpha) {
    ctx.fillStyle = preserveTransparency ? '#080B09' : '#080B09';
    ctx.fillRect(0, 0, outW, outH);
  }

  ctx.save();
  ctx.scale(scale, scale);
  await render(ctx, scale);
  ctx.restore();

  const dataUrl = off.toDataURL(fSpec.mime, fSpec.quality);
  const link = document.createElement('a');
  link.download = `${filenameBase}-${outW}x${outH}.${fSpec.ext}`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  return { width: outW, height: outH, ext: fSpec.ext };
}
