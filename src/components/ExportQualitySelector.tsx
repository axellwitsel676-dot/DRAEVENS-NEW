import { Sparkles } from 'lucide-react';
import {
  EXPORT_FORMAT_OPTIONS,
  EXPORT_QUALITY_OPTIONS,
  type ExportFormatId,
  type ExportQualityId,
} from '../utils/exportCanvas';
import { useSound } from '../audio/SoundContext';

interface ExportQualitySelectorProps {
  baseWidth: number;
  baseHeight: number;
  qualityId: ExportQualityId;
  formatId: ExportFormatId;
  onQualityChange: (q: ExportQualityId) => void;
  onFormatChange: (f: ExportFormatId) => void;
  requiresAlphaNotice?: boolean;
}

export function ExportQualitySelector({
  baseWidth,
  baseHeight,
  qualityId,
  formatId,
  onQualityChange,
  onFormatChange,
  requiresAlphaNotice = false,
}: ExportQualitySelectorProps) {
  const { playClick } = useSound();
  const activeQuality =
    EXPORT_QUALITY_OPTIONS.find((q) => q.id === qualityId) ?? EXPORT_QUALITY_OPTIONS[0];
  const outW = Math.round(baseWidth * activeQuality.scale);
  const outH = Math.round(baseHeight * activeQuality.scale);

  return (
    <div className="rounded-xl border border-[#BFC8C1]/18 bg-[#080B09] p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono tracking-[0.14em] text-[#6EE7B7]">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          <span>KUALITAS &amp; FORMAT UNDUHAN</span>
        </span>
        <span className="font-mono text-[10px] text-[#BFC8C1] tabular-nums">
          OUTPUT: {outW} × {outH} PX
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="flex flex-wrap gap-1.5">
          {EXPORT_QUALITY_OPTIONS.map((opt) => {
            const active = opt.id === qualityId;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  playClick();
                  onQualityChange(opt.id);
                }}
                className={`flex-1 min-w-[82px] rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                  active
                    ? 'border-[#6EE7B7] bg-[#10251B] text-[#E7ECE8]'
                    : 'border-[#BFC8C1]/18 bg-[#0D1310] text-[#BFC8C1] hover:border-[#2A7A53]'
                }`}
              >
                <span className="block text-[11px] font-semibold leading-tight">{opt.label}</span>
                <span className="block font-mono text-[9.5px] text-[#6EE7B7]">{opt.badge}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {EXPORT_FORMAT_OPTIONS.map((fmt) => {
            const active = fmt.id === formatId;
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => {
                  playClick();
                  onFormatChange(fmt.id);
                }}
                className={`flex-1 min-w-[74px] rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                  active
                    ? 'border-[#6EE7B7] bg-[#10251B] text-[#E7ECE8]'
                    : 'border-[#BFC8C1]/18 bg-[#0D1310] text-[#BFC8C1] hover:border-[#2A7A53]'
                }`}
              >
                <span className="block text-[11px] font-semibold leading-tight">
                  {fmt.ext.toUpperCase()}
                </span>
                <span className="block font-mono text-[9.5px] text-[#7E8982]">
                  {fmt.supportsAlpha ? 'Transparan' : 'Solid'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {requiresAlphaNotice && formatId === 'jpg' && (
        <p className="text-[10px] text-amber-300/90">
          Catatan: Format JPG tidak mendukung lubang transparan. Gunakan PNG atau WEBP untuk overlay
          video MV di CapCut / Alight Motion.
        </p>
      )}
    </div>
  );
}
