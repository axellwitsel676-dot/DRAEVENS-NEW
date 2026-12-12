import type { SampleCategory } from '../firebase/chronicleService';

export interface StaffDivisionSpec {
  id: 'div-01' | 'div-02' | 'div-03' | 'div-04' | 'div-05' | 'div-06';
  code: string;
  title: string;
  shortTitle: string;
  description: string;
  positions: string[];
  requiresSample: boolean;
  sampleHint?: string;
}

export const STAFF_DIVISIONS: StaffDivisionSpec[] = [
  {
    id: 'div-01',
    code: 'DIVISION 01',
    title: 'EXECUTIVE & OPERATIONS',
    shortTitle: 'Executive & Operations',
    description: 'Mengatur keseluruhan operasional agensi dan mengawasi seluruh divisi.',
    positions: ['Strategic Planning', 'Overall Supervision', 'Operational Management'],
    requiresSample: false,
  },
  {
    id: 'div-02',
    code: 'DIVISION 02',
    title: 'MUSIC & PRODUCTION',
    shortTitle: 'Music & Production',
    description: 'Bertanggung jawab atas produksi musik dan pelatihan vokal.',
    positions: ['Producer', 'Songwriter', 'Arranger', 'Vocal & Rap Coach'],
    requiresSample: true,
    sampleHint:
      'Divisi ini memerlukan sample karya audio/produksi musik, lirik, atau rekaman panduan vokal/rap.',
  },
  {
    id: 'div-03',
    code: 'DIVISION 03',
    title: 'DIGITAL & CREATIVE MEDIA',
    shortTitle: 'Digital & Creative Media',
    description: 'Mengelola kebutuhan visual dan konten digital agensi.',
    positions: ['Video Editor', 'Poster Designer', 'Graphic Designer'],
    requiresSample: true,
    sampleHint:
      'Divisi ini memerlukan sample karya editing video, desain poster, atau grafis visual.',
  },
  {
    id: 'div-04',
    code: 'DIVISION 04',
    title: 'MANAGEMENT & ADMINISTRATION',
    shortTitle: 'Management & Administration',
    description: 'Mengurus administrasi dan manajemen anggota.',
    positions: ['Manager', 'Staff Administration', 'Data Staff'],
    requiresSample: false,
  },
  {
    id: 'div-05',
    code: 'DIVISION 05',
    title: 'MARKETING & PUBLIC RELATIONS',
    shortTitle: 'Marketing & Public Relations',
    description: 'Mengelola pemasaran, publikasi, dan hubungan publik.',
    positions: ['Promotion Staff', 'Public Relations', 'Partnership', 'Admin Sosmed'],
    requiresSample: false,
  },
  {
    id: 'div-06',
    code: 'DIVISION 06',
    title: 'CREATIVE & EVENT',
    shortTitle: 'Creative & Event',
    description: 'Mengembangkan ide kreatif dan menyusun berbagai event.',
    positions: ['Creative Planner', 'Event Coordinator', 'Concept Developer'],
    requiresSample: false,
  },
];

export function formatStaffDivisionChoice(
  division: StaffDivisionSpec,
  position: string
): string {
  const num = division.code.replace('DIVISION ', 'DIV ');
  return `${num} · ${position.trim()}`.slice(0, 80);
}

export function parseStaffDivisionChoice(rawChoice: string): {
  division: StaffDivisionSpec | null;
  position: string;
} {
  const clean = rawChoice.trim();
  if (!clean) return { division: null, position: '' };

  const divMatch = clean.match(/DIV(?:ISION)?\s*0?([1-6])/i);
  const parts = clean.split('·').map((p) => p.trim());
  const posPart = parts.length > 1 ? parts.slice(1).join(' · ') : '';

  if (divMatch) {
    const id = `div-0${divMatch[1]}` as StaffDivisionSpec['id'];
    const found = STAFF_DIVISIONS.find((d) => d.id === id) || null;
    if (found) {
      return {
        division: found,
        position: posPart || found.positions[0],
      };
    }
  }

  // Fallback match by position name
  const lower = clean.toLowerCase();
  for (const div of STAFF_DIVISIONS) {
    const pos = div.positions.find((p) => p.toLowerCase() === lower);
    if (pos) return { division: div, position: pos };
  }

  return { division: null, position: clean };
}

export function staffDivisionRequiresSample(divisionChoice: string): boolean {
  const parsed = parseStaffDivisionChoice(divisionChoice);
  if (parsed.division) return parsed.division.requiresSample;
  const lower = divisionChoice.toLowerCase();
  return (
    lower.includes('div 02') ||
    lower.includes('div 03') ||
    lower.includes('music') ||
    lower.includes('digital') ||
    lower.includes('producer') ||
    lower.includes('songwriter') ||
    lower.includes('arranger') ||
    lower.includes('coach') ||
    lower.includes('video editor') ||
    lower.includes('poster designer') ||
    lower.includes('graphic designer')
  );
}

export function getDefaultSampleCategoryForStaff(
  divisionId: StaffDivisionSpec['id'],
  position: string
): SampleCategory {
  if (divisionId === 'div-02') {
    return 'staff-other';
  }
  if (divisionId === 'div-03') {
    const lower = position.toLowerCase();
    if (lower.includes('video')) return 'staff-editor-video';
    if (lower.includes('poster')) return 'staff-editor-poster';
    if (lower.includes('graphic')) return 'staff-editor-cover';
    return 'staff-editor-all';
  }
  return 'staff-other';
}
