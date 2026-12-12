import {
  craftCandidateFantasyName,
  toFantasyNameKey,
} from './fantasyOnomastics';

export type DominionSlug = 'vareth' | 'eldraeth' | 'nythera' | 'the-hollow' | 'abyssara';

export interface MapLandmark {
  name: string;
  x: number;
  y: number;
}

export interface DominionMapRegion {
  slug: DominionSlug;
  code: string;
  name: string;
  epithet: string;
  accentColor: string;
  glowColor: string;
  center: { x: number; y: number };
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
  /** Polygon silhouette on the 1000x640 world canvas */
  svgPath: string;
  landmarks: MapLandmark[];
  climateNote: string;
}

export interface QuizOption {
  id: string;
  label: string;
  sublabel: string;
  affinity: DominionSlug;
}

export interface QuizQuestion {
  id: string;
  stepLabel: string;
  prompt: string;
  options: QuizOption[];
}

export interface TraineeIdentity {
  id: string;
  citizenCode: string;
  nameKey: string;
  callName: string;
  givenName: string;
  houseName: string;
  nameMeaning: string;
  identityTitle: string;
  resonanceElement: string;
  dominionSlug: DominionSlug;
  dominionName: string;
  dominionEpithet: string;
  coordX: number;
  coordY: number;
  latString: string;
  lonString: string;
  sectorCode: string;
  nearestLandmark: string;
  landmarkDistance: string;
  createdAt: string;
}

export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 640;

export const DOMINION_MAP_REGIONS: Record<DominionSlug, DominionMapRegion> = {
  vareth: {
    slug: 'vareth',
    code: 'VR',
    name: 'VARETH',
    epithet: 'THE SEAT OF POWER',
    accentColor: '#6EE7B7',
    glowColor: 'rgba(110, 231, 183, 0.35)',
    center: { x: 500, y: 145 },
    bounds: { minX: 405, maxX: 595, minY: 90, maxY: 198 },
    svgPath:
      'M375,110 L445,62 L555,58 L628,108 L612,195 L535,222 L460,224 L384,192 Z',
    landmarks: [
      { name: 'Benteng Obsidian Utama', x: 500, y: 120 },
      { name: 'Balai Arsip Perak', x: 432, y: 162 },
      { name: 'Menara Pengawas Gerbang', x: 568, y: 158 },
    ],
    climateNote: 'Dataran tinggi obsidian berselimut kabut perak dan cahaya obor emerald.',
  },
  eldraeth: {
    slug: 'eldraeth',
    code: 'EL',
    name: 'ELDRAETH',
    epithet: 'THE FORGOTTEN DOMAIN',
    accentColor: '#34D399',
    glowColor: 'rgba(52, 211, 153, 0.35)',
    center: { x: 195, y: 265 },
    bounds: { minX: 105, maxX: 280, minY: 190, maxY: 345 },
    svgPath:
      'M78,215 L155,158 L272,174 L308,255 L284,352 L175,375 L88,332 Z',
    landmarks: [
      { name: 'Kuil Akar Purba', x: 145, y: 228 },
      { name: 'Lingkaran Monolit', x: 242, y: 245 },
      { name: 'Altar Batu Berukir', x: 190, y: 318 },
    ],
    climateNote: 'Hutan tua berlumut dengan reruntuhan kuil yang masih memancarkan gema kuno.',
  },
  nythera: {
    slug: 'nythera',
    code: 'NY',
    name: 'NYTHERA',
    epithet: 'THE VEILED DOMAIN',
    accentColor: '#A7F3D0',
    glowColor: 'rgba(167, 243, 208, 0.35)',
    center: { x: 805, y: 265 },
    bounds: { minX: 720, maxX: 892, minY: 190, maxY: 345 },
    svgPath:
      'M698,186 L788,154 L905,196 L924,302 L855,368 L742,360 L688,286 Z',
    landmarks: [
      { name: 'Cermin Kabut Perak', x: 842, y: 222 },
      { name: 'Jembatan Rantai Melayang', x: 752, y: 268 },
      { name: 'Kubah Bayangan Ganda', x: 825, y: 325 },
    ],
    climateNote: 'Tebing cermin retak dan arsitektur melayang yang membias di balik selubung kabut.',
  },
  'the-hollow': {
    slug: 'the-hollow',
    code: 'HL',
    name: 'THE HOLLOW',
    epithet: 'THE ENDLESS DEPTHS',
    accentColor: '#2A7A53',
    glowColor: 'rgba(42, 122, 83, 0.4)',
    center: { x: 345, y: 465 },
    bounds: { minX: 250, maxX: 445, minY: 398, maxY: 530 },
    svgPath:
      'M215,418 L315,366 L448,382 L478,468 L422,554 L286,558 L208,492 Z',
    landmarks: [
      { name: 'Tangga Melingkar Tanpa Dasar', x: 330, y: 432 },
      { name: 'Persimpangan Gema', x: 278, y: 495 },
      { name: 'Gerbang Bawah Kabut', x: 412, y: 492 },
    ],
    climateNote: 'Labirin bertingkat dengan akustik gema abadi dan koridor batu yang bergeser.',
  },
  abyssara: {
    slug: 'abyssara',
    code: 'AB',
    name: 'ABYSSARA',
    epithet: 'THE UNWRITTEN DOMAIN',
    accentColor: '#BFC8C1',
    glowColor: 'rgba(191, 200, 193, 0.35)',
    center: { x: 675, y: 485 },
    bounds: { minX: 575, maxX: 785, minY: 422, maxY: 552 },
    svgPath:
      'M542,428 L645,392 L788,412 L826,498 L754,578 L602,576 L532,512 Z',
    landmarks: [
      { name: 'Horizon Cermin Hitam', x: 640, y: 448 },
      { name: 'Gerbang Tunggal Selatan', x: 745, y: 465 },
      { name: 'Ambang Bintang Sunyi', x: 682, y: 532 },
    ],
    climateNote: 'Hamparan sunyi berpermukaan cermin gelap di bawah gugusan bintang redup.',
  },
};

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    stepLabel: 'PERTANYAAN 01 / 05',
    prompt: 'Saat pertama kali melangkah melewati THE GATE, suara apa yang paling kuat memanggilmu?',
    options: [
      {
        id: 'q1-a',
        label: 'Gemuruh lonceng logam dan langkah teratur di aula batu tinggi.',
        sublabel: 'Ketegasan · Otoritas · Struktur',
        affinity: 'vareth',
      },
      {
        id: 'q1-b',
        label: 'Bisikan akar pohon tua dan gema melodi kuno dari reruntuhan.',
        sublabel: 'Sejarah · Akar · Artefak',
        affinity: 'eldraeth',
      },
      {
        id: 'q1-c',
        label: 'Dentingan kaca cermin dan harmoni tipis yang memantul dari kabut.',
        sublabel: 'Ilusi · Refleksi · Intuisi',
        affinity: 'nythera',
      },
      {
        id: 'q1-d',
        label: 'Resonansi bass dalam yang bergema dari kedalaman tangga labirin.',
        sublabel: 'Kedalaman · Eksplorasi · Ritme',
        affinity: 'the-hollow',
      },
      {
        id: 'q1-e',
        label: 'Keheningan luas seperti langit malam yang menunggu satu nada pembuka.',
        sublabel: 'Misteri · Horizon · Tak Terbatas',
        affinity: 'abyssara',
      },
    ],
  },
  {
    id: 'q2',
    stepLabel: 'PERTANYAAN 02 / 05',
    prompt: 'Dalam proyek RVN (Real Voice Note), karakter kekuatan apa yang ingin kamu tunjukkan?',
    options: [
      {
        id: 'q2-a',
        label: 'Kendali penuh, vokal berkarisma, dan arahan tim yang solid.',
        sublabel: 'Dominasi Panggung',
        affinity: 'vareth',
      },
      {
        id: 'q2-b',
        label: 'Penghayatan emosi mendalam yang menyentuh memori pendengar.',
        sublabel: 'Kedalaman Rasa',
        affinity: 'eldraeth',
      },
      {
        id: 'q2-c',
        label: 'Warna suara unik yang berubah-ubah, misterius, dan sulit ditebak.',
        sublabel: 'Bunglon Vokal',
        affinity: 'nythera',
      },
      {
        id: 'q2-d',
        label: 'Rap tajam, ad-libs berani, atau kestabilan nada di bagian tersulit.',
        sublabel: 'Ketahanan Teknis',
        affinity: 'the-hollow',
      },
      {
        id: 'q2-e',
        label: 'Atmosfer sinematik yang memberi nyawa pada klimaks lagu.',
        sublabel: 'Resonansi Puncak',
        affinity: 'abyssara',
      },
    ],
  },
  {
    id: 'q3',
    stepLabel: 'PERTANYAAN 03 / 05',
    prompt: 'Artefak mana yang paling ingin kamu sentuh di dalam ruang THE RELIC?',
    options: [
      {
        id: 'q3-a',
        label: 'Cincin Segel Perak bertuliskan hukum dimensi pertama.',
        sublabel: 'Relik Kedaulatan',
        affinity: 'vareth',
      },
      {
        id: 'q3-b',
        label: 'Prasasti batu berlumut dengan ukiran frekuensi RESONANCE perdana.',
        sublabel: 'Relik Asal-Usul',
        affinity: 'eldraeth',
      },
      {
        id: 'q3-c',
        label: 'Cermin saku retak yang memperlihatkan bayangan masa depan.',
        sublabel: 'Relik Selubung',
        affinity: 'nythera',
      },
      {
        id: 'q3-d',
        label: 'Kompas obsidian yang jarumnya selalu menunjuk ke bawah tanah.',
        sublabel: 'Relik Labirin',
        affinity: 'the-hollow',
      },
      {
        id: 'q3-e',
        label: 'Lentera kaca hitam berisi bara api emerald dari bintang mati.',
        sublabel: 'Relik Kehampaan',
        affinity: 'abyssara',
      },
    ],
  },
  {
    id: 'q4',
    stepLabel: 'PERTANYAAN 04 / 05',
    prompt: 'Jika tersesat di balik kabut DRAEVEN, bagaimana cara kamu bertahan?',
    options: [
      {
        id: 'q4-a',
        label: 'Memetakan ulang rute secara logis dan mengambil alih komando.',
        sublabel: 'Strategi & Fokus',
        affinity: 'vareth',
      },
      {
        id: 'q4-b',
        label: 'Membaca jejak ukiran kuno dan mendengarkan alam sekitar.',
        sublabel: 'Kepekaan Arsip',
        affinity: 'eldraeth',
      },
      {
        id: 'q4-c',
        label: 'Membedakan suara asli dari gema palsu menggunakan insting.',
        sublabel: 'Kejernihan Persepsi',
        affinity: 'nythera',
      },
      {
        id: 'q4-d',
        label: 'Terus melangkah menuruni lorong hingga menemukan pintu keluar baru.',
        sublabel: 'Nyali Penjelajah',
        affinity: 'the-hollow',
      },
      {
        id: 'q4-e',
        label: 'Menyatu dengan sunyi sampai gerbang rahasia merespons suaraku.',
        sublabel: 'Ketenangan Mutlak',
        affinity: 'abyssara',
      },
    ],
  },
  {
    id: 'q5',
    stepLabel: 'PERTANYAAN 05 / 05',
    prompt: 'Pesan apa yang ingin kamu tinggalkan di THE CHRONICLE kelak?',
    options: [
      {
        id: 'q5-a',
        label: '“Namaku menjadi pilar yang menjaga keseimbangan tim.”',
        sublabel: 'Penjaga Takhta',
        affinity: 'vareth',
      },
      {
        id: 'q5-b',
        label: '“Suaraku membangkitkan kembali kisah yang sempat dilupakan.”',
        sublabel: 'Pewaris Memori',
        affinity: 'eldraeth',
      },
      {
        id: 'q5-c',
        label: '“Di balik ilusi, karyaku selalu jujur dan tak tergantikan.”',
        sublabel: 'Penembus Tabir',
        affinity: 'nythera',
      },
      {
        id: 'q5-d',
        label: '“Tak ada kedalaman ujian yang mampu memadamkan suaraku.”',
        sublabel: 'Penakluk Labirin',
        affinity: 'the-hollow',
      },
      {
        id: 'q5-e',
        label: '“Aku datang dari sunyi dan membuka gerbang yang belum terpetakan.”',
        sublabel: 'Perintis Horizon',
        affinity: 'abyssara',
      },
    ],
  },
];

const IDENTITY_PROFILES: Record<
  DominionSlug,
  { titles: string[]; elements: string[] }
> = {
  vareth: {
    titles: [
      'Penjaga Takhta Obsidian',
      'Komandan Segel Perak',
      'Ksatria Arsip Utama',
      'Arsitek Harmoni Vareth',
      'Pengawal Mandat Pertama',
    ],
    elements: ['Silver Sovereign Resonance', 'Obsidian Command Frequency', 'Emerald Crown Wave'],
  },
  eldraeth: {
    titles: [
      'Pembaca Prasasti Purba',
      'Penjaga Akar Monolit',
      'Pewaris Gema Pertama',
      'Peramal Altar Kuno',
      'Penjaga Hutan Zamrud',
    ],
    elements: ['Ancient Root Resonance', 'Relic Whisper Frequency', 'Verdant Memory Echo'],
  },
  nythera: {
    titles: [
      'Penenun Cermin Kabut',
      'Penembus Bayangan Ganda',
      'Penyanyi Tabir Perak',
      'Pengembara Ilusi Nythera',
      'Penjaga Prisma Senja',
    ],
    elements: ['Veiled Prism Resonance', 'Mirage Harmonic Wave', 'Phantom Silver Tone'],
  },
  'the-hollow': {
    titles: [
      'Penjelajah Tangga Abadi',
      'Pengendali Gema Labirin',
      'Penakluk Lorong Bawah',
      'Pelopor Resonansi Dalam',
      'Pemegang Kompas Obsidian',
    ],
    elements: ['Abyssal Pulse Resonance', 'Labyrinth Echo Frequency', 'Deep Stone Vibration'],
  },
  abyssara: {
    titles: [
      'Perintis Horizon Sunyi',
      'Penjaga Gerbang Nol',
      'Pengembara Bintang Redup',
      'Saksi Cahaya Emerald',
      'Penenun Kidung Cermin Hitam',
    ],
    elements: ['Zero Horizon Resonance', 'Starless Void Frequency', 'Silent Emerald Flare'],
  },
};

const STORAGE_KEY = 'draeven_trainee_identity_v1';
const CLAIMED_NAMES_STORAGE_KEY = 'draeven_claimed_fantasy_names_v1';

export function loadLocalClaimedNameKeys(): string[] {
  try {
    const raw = window.localStorage.getItem(CLAIMED_NAMES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function rememberClaimedNameKey(nameKey: string): void {
  if (!nameKey) return;
  try {
    const existing = loadLocalClaimedNameKeys();
    if (!existing.includes(nameKey)) {
      const next = [...existing.slice(-249), nameKey];
      window.localStorage.setItem(CLAIMED_NAMES_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage failure
  }
}

/**
 * Bijectively projects (x, y) on the 1000x640 DRAEVEN world canvas
 * into precise dimensional Latitude & Longitude degrees/minutes/seconds.
 * Center (500, 320) corresponds to 0°00'00"N · 050°00'00"E.
 */
export function projectToGeoCoords(x: number, y: number): {
  latString: string;
  lonString: string;
  sectorCode: string;
} {
  const clampedX = Math.max(0, Math.min(MAP_WIDTH, x));
  const clampedY = Math.max(0, Math.min(MAP_HEIGHT, y));

  const latDegFloat = ((MAP_HEIGHT / 2 - clampedY) / (MAP_HEIGHT / 2)) * 40;
  const latHem = latDegFloat >= 0 ? 'N' : 'S';
  const absLat = Math.abs(latDegFloat);
  const latD = Math.floor(absLat);
  const latMFloat = (absLat - latD) * 60;
  const latM = Math.floor(latMFloat);
  const latS = Math.floor((latMFloat - latM) * 60);

  const lonDegFloat = (clampedX / MAP_WIDTH) * 100;
  const lonD = Math.floor(lonDegFloat);
  const lonMFloat = (lonDegFloat - lonD) * 60;
  const lonM = Math.floor(lonMFloat);
  const lonS = Math.floor((lonMFloat - lonM) * 60);

  const pad2 = (n: number) => String(n).padStart(2, '0');
  const pad3 = (n: number) => String(n).padStart(3, '0');

  const latString = `${pad2(latD)}°${pad2(latM)}'${pad2(latS)}"${latHem}`;
  const lonString = `${pad3(lonD)}°${pad2(lonM)}'${pad2(lonS)}"E`;
  const sectorCode = `DR-${String(Math.round(clampedX)).padStart(3, '0')}.${String(Math.round(clampedY)).padStart(3, '0')}`;

  return { latString, lonString, sectorCode };
}

export function findNearestLandmark(
  slug: DominionSlug,
  x: number,
  y: number
): { name: string; distance: string } {
  const region = DOMINION_MAP_REGIONS[slug];
  let best = region.landmarks[0];
  let bestDist = Infinity;

  for (const lm of region.landmarks) {
    const d = Math.hypot(x - lm.x, y - lm.y);
    if (d < bestDist) {
      bestDist = d;
      best = lm;
    }
  }
  const leagues = Math.max(0.2, bestDist / 14).toFixed(1);
  return { name: best.name, distance: `${leagues} Liga` };
}

export function findDominionNearPoint(x: number, y: number): DominionMapRegion | null {
  for (const region of Object.values(DOMINION_MAP_REGIONS)) {
    const { minX, maxX, minY, maxY } = region.bounds;
    if (x >= minX - 24 && x <= maxX + 24 && y >= minY - 24 && y <= maxY + 24) {
      return region;
    }
  }
  return null;
}

export function resolveDominionFromAnswers(answers: Record<string, DominionSlug>): DominionSlug {
  const scores: Record<DominionSlug, number> = {
    vareth: 0,
    eldraeth: 0,
    nythera: 0,
    'the-hollow': 0,
    abyssara: 0,
  };

  Object.values(answers).forEach((slug) => {
    if (scores[slug] !== undefined) scores[slug] += 1;
  });

  const sorted = (Object.entries(scores) as Array<[DominionSlug, number]>).sort(
    (a, b) => b[1] - a[1]
  );
  const topScore = sorted[0][1];
  const tiedTop = sorted.filter(([, score]) => score === topScore).map(([slug]) => slug);
  return tiedTop[Math.floor(Math.random() * tiedTop.length)];
}

export function generateTraineeIdentity(
  answers: Record<string, DominionSlug>,
  takenNameKeys: Set<string> = new Set(),
  preferredDominion?: DominionSlug
): TraineeIdentity {
  const dominionSlug = preferredDominion ?? resolveDominionFromAnswers(answers);
  const region = DOMINION_MAP_REGIONS[dominionSlug];

  // Combine caller-supplied global taken keys with local browser claimed cache
  const blocked = new Set<string>([...takenNameKeys, ...loadLocalClaimedNameKeys()]);

  let crafted = craftCandidateFantasyName(dominionSlug);
  for (let i = 0; i < 40; i++) {
    if (!blocked.has(crafted.nameKey)) break;
    crafted = craftCandidateFantasyName(dominionSlug);
  }

  rememberClaimedNameKey(crafted.nameKey);

  const profile = IDENTITY_PROFILES[dominionSlug];
  const identityTitle = profile.titles[Math.floor(Math.random() * profile.titles.length)];
  const resonanceElement = profile.elements[Math.floor(Math.random() * profile.elements.length)];

  const { minX, maxX, minY, maxY } = region.bounds;
  const coordX = Math.round(minX + Math.random() * (maxX - minX));
  const coordY = Math.round(minY + Math.random() * (maxY - minY));

  const { latString, lonString, sectorCode } = projectToGeoCoords(coordX, coordY);
  const nearest = findNearestLandmark(dominionSlug, coordX, coordY);

  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  const citizenCode = `DRV-${region.code}-${randomDigits}`;

  const identity: TraineeIdentity = {
    id: `${Date.now()}-${randomDigits}`,
    citizenCode,
    nameKey: crafted.nameKey,
    callName: crafted.callName,
    givenName: crafted.givenName,
    houseName: crafted.houseName,
    nameMeaning: crafted.nameMeaning,
    identityTitle,
    resonanceElement,
    dominionSlug,
    dominionName: region.name,
    dominionEpithet: region.epithet,
    coordX,
    coordY,
    latString,
    lonString,
    sectorCode,
    nearestLandmark: nearest.name,
    landmarkDistance: nearest.distance,
    createdAt: new Date().toISOString(),
  };

  saveTraineeIdentity(identity);
  return identity;
}

export function saveTraineeIdentity(identity: TraineeIdentity): void {
  try {
    rememberClaimedNameKey(identity.nameKey);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(identity));
  } catch {
    // Ignore storage restriction
  }
}

export function loadTraineeIdentity(): TraineeIdentity | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TraineeIdentity>;
    if (
      !parsed ||
      !parsed.callName ||
      !parsed.dominionSlug ||
      !DOMINION_MAP_REGIONS[parsed.dominionSlug]
    ) {
      return null;
    }

    // Backfill newly added fields cleanly for pre-existing local records
    const parts = parsed.callName.trim().split(/\s+/);
    const givenName = parsed.givenName || parts[0] || parsed.callName;
    const houseName = parsed.houseName || parts.slice(1).join(' ') || 'Draeven';
    const nameKey = parsed.nameKey || toFantasyNameKey(parsed.callName);
    const nameMeaning =
      parsed.nameMeaning ||
      `Pewaris garis ${houseName} di wilayah ${parsed.dominionName ?? parsed.dominionSlug.toUpperCase()}.`;

    return {
      ...(parsed as TraineeIdentity),
      givenName,
      houseName,
      nameKey,
      nameMeaning,
    };
  } catch {
    return null;
  }
}

export function clearTraineeIdentity(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
