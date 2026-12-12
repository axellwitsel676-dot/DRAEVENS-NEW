export interface CustomColorScheme {
  id: string;
  label: string;
  bgColor: string;
  panelColor: string;
  accentColor: string;
  photoTintStrength: number; // 0..100
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return [29, 86, 58];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = parseHex(hex);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

/**
 * Positive amount lightens toward white; negative amount darkens toward black.
 * Range: -1 .. 1
 */
export function shiftHex(hex: string, amount: number): string {
  const [r, g, b] = parseHex(hex);
  const shiftChannel = (c: number) =>
    amount >= 0 ? clampByte(c + (255 - c) * amount) : clampByte(c * (1 + amount));
  const rr = shiftChannel(r).toString(16).padStart(2, '0');
  const gg = shiftChannel(g).toString(16).padStart(2, '0');
  const bb = shiftChannel(b).toString(16).padStart(2, '0');
  return `#${rr}${gg}${bb}`;
}

export const COLOR_PRESETS: CustomColorScheme[] = [
  {
    id: 'emerald',
    label: 'Emerald',
    bgColor: '#1D563A',
    panelColor: '#11412A',
    accentColor: '#6EE7B7',
    photoTintStrength: 65,
  },
  {
    id: 'crimson',
    label: 'Crimson',
    bgColor: '#6E1423',
    panelColor: '#3B0811',
    accentColor: '#FDA4AF',
    photoTintStrength: 60,
  },
  {
    id: 'violet',
    label: 'Violet',
    bgColor: '#432371',
    panelColor: '#241142',
    accentColor: '#D8B4FE',
    photoTintStrength: 60,
  },
  {
    id: 'sapphire',
    label: 'Sapphire',
    bgColor: '#12406A',
    panelColor: '#0A223B',
    accentColor: '#7DD3FC',
    photoTintStrength: 60,
  },
  {
    id: 'gold',
    label: 'Noir Gold',
    bgColor: '#3E2F14',
    panelColor: '#1F1709',
    accentColor: '#FDE68A',
    photoTintStrength: 55,
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    bgColor: '#1C2420',
    panelColor: '#0C110E',
    accentColor: '#E7ECE8',
    photoTintStrength: 45,
  },
];
