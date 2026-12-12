import type { DominionSlug } from './magicalAppData';

export type SpiritId = 'fenrir' | 'phoenix' | 'qilin' | 'kitsune' | 'griffin' | 'leviathan';

export interface MythSpirit {
  id: SpiritId;
  name: string;
  species: string;
  title: string;
  element: string;
  dominionAffinity: DominionSlug;
  accentColor: string;
  lore: string;
  vocalTrait: string;
  greetings: string[];
  prophecies: string[];
  pastStories: string[];
  vocalTips: string[];
}

export interface SpiritQuizQuestion {
  id: string;
  prompt: string;
  options: Array<{
    id: string;
    label: string;
    sublabel: string;
    scores: Partial<Record<SpiritId, number>>;
  }>;
}

export interface PowerProfile {
  id: string;
  name: string;
  rankTitle: string;
  element: string;
  accentColor: string;
  description: string;
  signatureSkill: string;
  stagePersona: string;
  metrics: {
    power: number;
    control: number;
    harmony: number;
  };
}

export interface DragonState {
  name: string;
  variant: 'emerald' | 'silver' | 'crimson';
  hunger: number; // 0..100
  affection: number; // 0..100
  resonance: number; // 0..100
  energy: number; // 0..100
  xp: number;
  level: number;
  cycles: number;
  logs: string[];
}

export interface SpiritBondState {
  spiritId: SpiritId;
  bondXp: number;
  bondLevel: number;
  mood: string;
  offeringsCount: number;
  discoveredAt: string;
}

export const MYTH_SPIRITS: Record<SpiritId, MythSpirit> = {
  fenrir: {
    id: 'fenrir',
    name: 'FENRIR BAYANGAN',
    species: 'Serigala Agung Mitologi Nordik',
    title: 'Pemburu Sunyi Gerbang Barat',
    element: 'Bayangan & Gema Malam',
    dominionAffinity: 'the-hollow',
    accentColor: '#34D399',
    lore: 'Serigala purba bermata perak yang hanya menampakkan diri kepada pemilik keberanian sunyi. Ia setia menjaga langkah penjelajah di lorong gelap THE HOLLOW.',
    vocalTrait: 'Ketajaman ritme, rap presisi, dan aura panggung yang mengintimidasi secara elegan.',
    greetings: [
      'Auman sunyiku menyambut langkahmu. Siap melampaui batas malam ini?',
      'Bayangan di belakangmu bukan ancaman—itu aku yang menjaga punggungmu.',
      'Suaramu bergetar mantap. Mari kita asah lagi hingga menembus kabut.',
    ],
    prophecies: [
      'Tantangan terberat minggu ini justru akan membuka pengakuan terbesar untukmu.',
      'Jangan ragu mengambil bagian tersulit; nalurimu sudah jauh lebih siap dari yang kau kira.',
      'Sebuah kolaborasi tak terduga akan memantulkan warna suaramu paling terang.',
    ],
    pastStories: [
      'Saat THE FIRST FRACTURE pecah, aku berlari menembus gerbang yang hampir runtuh demi menyelamatkan serpihan mantra kuno.',
      'Dahulu aku tertidur di bawah tangga terbawah THE HOLLOW hingga getaran suara manusia pertama membangunkanku.',
    ],
    vocalTips: [
      'Latih pernapasan diafragma selama 4 hitungan sebelum masuk ke bait cepat agar aksenmu tetap dingin dan bersih.',
      'Tekankan dinamika rendah di awal kalimat lalu lepaskan energi penuh pada akhir frasa.',
    ],
  },
  phoenix: {
    id: 'phoenix',
    name: 'EMERALD PHOENIX',
    species: 'Burung Api Hijau Abadi',
    title: 'Nyala Kebangkitan Vareth',
    element: 'Api Emerald & Cahaya',
    dominionAffinity: 'vareth',
    accentColor: '#10B981',
    lore: 'Berbeda dari phoenix merah biasa, Phoenix Emerald lahir dari bara api suci di puncak menara VARETH. Abunya mampu menyembuhkan suara yang nyaris padam.',
    vocalTrait: 'High note membara, daya tarik klimaks, dan semangat pemimpin yang membangkitkan tim.',
    greetings: [
      'Bulu emerald-ku bersinar lebih terang setiap kali kau melangkah masuk!',
      'Kegagalan kemarin hanyalah abu. Hari ini kita terlahir kembali lebih kuat.',
      'Nyala suaramu terasa hangat. Terus jaga apinya agar tak pernah padam.',
    ],
    prophecies: [
      'Panggung berikutnya membutuhkan keberanianmu untuk bersinar di momen klimaks.',
      'Energi positifmu akan menular dan menyelamatkan suasana latihan unitmu.',
      'Pintu peluang baru segera terbuka bagi mereka yang berani menyanyi paling jujur.',
    ],
    pastStories: [
      'Aku pernah membakar habis kabut ilusi di perbatasan VARETH agar penjelajah yang tersesat bisa menemukan jalan pulang.',
      'Setiap seratus siklus, aku menjatuhkan satu bulu cahaya yang kini menjadi kompas para keeper.',
    ],
    vocalTips: [
      'Buka ruang resonansi atas dengan lembut sebelum menjangkau nada tinggi agar tenggorokan tetap rileks.',
      'Gunakan artikulasi konsonan yang tegas di bagian reff untuk efek megah.',
    ],
  },
  qilin: {
    id: 'qilin',
    name: 'QILIN PERAK',
    species: 'Makhluk Suci Bertanduk Kristal',
    title: 'Penjaga Keseimbangan Kuno',
    element: 'Kristal & Angin Suci',
    dominionAffinity: 'eldraeth',
    accentColor: '#A7F3D0',
    lore: 'Makhluk anggun bersisik naga perak dan berlangkah ringan di atas kabut tanpa menginjak rumput. Ia melambangkan ketulusan hati dan keharmonisan sempurna.',
    vocalTrait: 'Harmoni vokal jernih, kontrol pitch stabil, dan ketenangan yang menyatukan grup.',
    greetings: [
      'Langkahku tak meninggalkan jejak, namun ikatan kita selalu nyata.',
      'Kejernihan pikiranmu hari ini membuat tanduk kristalku beresonansi lembut.',
      'Tenanglah sejenak—dengarkan detak nadamu sendiri sebelum memulai.',
    ],
    prophecies: [
      'Ketekunan kecil yang kau jaga diam-diam akan membuahkan lompatan besar tak lama lagi.',
      'Peranmu sebagai penyeimbang harmoni akan menjadi kunci kekuatan tim.',
      'Seseorang akan mengingat warna suaramu karena ketulusan rasa di dalamnya.',
    ],
    pastStories: [
      'Di reruntuhan ELDRAETH, aku sering duduk di samping altar batu berukir sambil mendengarkan nyanyian peradaban yang telah hilang.',
      'Setiap tetes embun di tandukku menyimpan gema nada murni dari masa sebelum retakan dimensi.',
    ],
    vocalTips: [
      'Fokus pada transisi mulus antar-register agar peralihan chest ke head voice terdengar seperti sutra.',
      'Rekam bagian harmoni pelan terlebih dulu untuk melatih kepekaan telinga.',
    ],
  },
  kitsune: {
    id: 'kitsune',
    name: 'KITSUNE KABUT',
    species: 'Rubah Sembilan Ekor Mitologi Timur',
    title: 'Penenun Pesona Nythera',
    element: 'Ilusi Perak & Api Rubah',
    dominionAffinity: 'nythera',
    accentColor: '#6EE7B7',
    lore: 'Rubah mistis penjaga cermin-cermin retak di NYTHERA. Kecerdasan dan daya pikatnya mampu mengubah nyanyian biasa menjadi teka-teki memukau.',
    vocalTrait: 'Karakter suara bunglon, ekspresi teatrikal, dan ad-libs penuh kejutan.',
    greetings: [
      'Aha, akhirnya kau menemuiku di balik kabut! Apa yang hendak kita ciptakan hari ini?',
      'Sembilan ekorku menari mengikuti tempo detak jantungmu~',
      'Jangan terlalu kaku, biarkan sedikit misteri bermain di balik suaramu.',
    ],
    prophecies: [
      'Ide paling unik dan tak terduga darimu justru akan paling disukai banyak orang.',
      'Waspadai keraguan diri—itu hanyalah cermin ilusi yang mudah kau pecahkan.',
      'Minggu ini sangat bagus untuk bereksperimen dengan konsep gelap yang ekspresif.',
    ],
    pastStories: [
      'Pernah kusembunyikan seluruh peta VARETH di balik satu pantulan cermin hanya untuk menguji siapa yang benar-benar peka.',
      'Cada satu dari sembilan ekorku menyimpan melodi rahasia dari era berbeda.',
    ],
    vocalTips: [
      'Mainkan senyum tipis atau ekspresi wajah sesuai emosi lirik saat merekam RVN—pendengar bisa merasakannya.',
      'Tambahkan bisikan tipis atau napas dramatis sebelum masuk ke verse utama.',
    ],
  },
  griffin: {
    id: 'griffin',
    name: 'OBSIDIAN GRIFFIN',
    species: 'Singa Bersayap Elang Agung',
    title: 'Pengawal Benteng Tertinggi',
    element: 'Angin Kencang & Batu Obsidian',
    dominionAffinity: 'vareth',
    accentColor: '#2DD4BF',
    lore: 'Perpaduan keagungan elang dan kegagahan singa berbulu gelap. Dipercaya sebagai penjaga arsip dan relik paling berharga sepanjang sejarah DRAEVEN.',
    vocalTrait: 'Proyeksi suara lantang, kestabilan stamina, dan wibawa tak tergoyahkan.',
    greetings: [
      'Sayapku terbentang penuh untuk melindungimu dari setiap keraguan.',
      'Tatap jauh ke depan—cakrawala menanti kiprahmu berikutnya.',
      'Disiplin dan harga diri seorang performer terpancar dari sorot matamu.',
    ],
    prophecies: [
      'Tanggung jawab besar akan dipercayakan kepadamu karena konsistensi yang kau tunjukkan.',
      'Persiapan matang sebelum hari evaluasi akan memberimu ketenangan luar biasa.',
      'Waktu terbaik untuk mengambil inisiatif dalam proyek tim adalah sekarang.',
    ],
    pastStories: [
      'Aku menjaga gerbang tertinggi VARETH selama seribu musim dingin tanpa sekalipun menutup mata.',
      'Bulu sayapku ditempa dari badai yang bertiup melintasi celah antar-dominion.',
    ],
    vocalTips: [
      'Jaga postur tubuh tegak saat merekam meski menggunakan ponsel agar aliran udara tetap optimal.',
      'Latih ketahanan vokal dengan menyanyikan satu lagu penuh tanpa henti tiga kali sehari.',
    ],
  },
  leviathan: {
    id: 'leviathan',
    name: 'LEVIATHAN ABYSSAL',
    species: 'Naga Laut Purba Kedalaman',
    title: 'Penguasa Samudra Bintang Sunyi',
    element: 'Arus Gelap & Kristal Abyss',
    dominionAffinity: 'abyssara',
    accentColor: '#38BDF8',
    lore: 'Makhluk kolosal yang berenang di samudra cermin hitam ABYSSARA. Di balik permukaannya yang tenang, tersimpan kekuatan gelombang yang mampu menggetarkan seluruh dimensi.',
    vocalTrait: 'Nada rendah sinematik, atmosfer dramatis dalam, dan daya tarik misterius.',
    greetings: [
      'Dari palung sunyi ABYSSARA, hanya suaramu yang sanggup memanggilku naik ke permukaan.',
      'Ketenangan terdalam menyimpan kekuatan terbesar. Kau pun memilikinya.',
      'Gelombang malam tunduk pada frekuensi kita bersama.',
    ],
    prophecies: [
      'Kekuatan tersembunyimu akan muncul saat suasana tampak paling tenang sekalipun.',
      'Proyek bernuansa megah dan emosional akan menjadi panggung kejayaanmu.',
      'Jangan bandingkan arusmu dengan orang lain—samudra punya kedalamannya sendiri.',
    ],
    pastStories: [
      'Hanya THE ZERO GATE dan bintang redup ABYSSARA yang pernah menyaksikan wujud asliku melintas.',
      'Sisikku memantulkan cahaya emerald dari dasar dunia yang tak pernah terjamah peta.',
    ],
    vocalTips: [
      'Manfaatkan warna low-tone alami dengan penempatan suara hangat di dada tanpa memaksa keras.',
      'Beri jeda sepersekian detik yang dramatis pada lirik ballad agar emosi terasa mengambang.',
    ],
  },
};

export const SPIRIT_QUIZ_QUESTIONS: SpiritQuizQuestion[] = [
  {
    id: 'sq1',
    prompt: 'Saat berdiri di tepi tebing dimensi saat malam turun, insting pertamamu adalah...',
    options: [
      {
        id: 'sq1-a',
        label: 'Menjaga posisi terdepan dan memastikan rekan-rekanmu terlindungi.',
        sublabel: 'Pelindung · Gagah',
        scores: { griffin: 2, phoenix: 1 },
      },
      {
        id: 'sq1-b',
        label: 'Mengamati bayangan di pepohonan sambil bergerak tanpa suara.',
        sublabel: 'Pengintai · Tajam',
        scores: { fenrir: 2, kitsune: 1 },
      },
      {
        id: 'sq1-c',
        label: 'Menatap pantulan bintang di air gelap dan merasakan alirannya.',
        sublabel: 'Hening · Dalam',
        scores: { leviathan: 2, qilin: 1 },
      },
      {
        id: 'sq1-d',
        label: 'Menyalakan cahaya terang agar kabut di depan segera tersingkap.',
        sublabel: 'Penerang · Berani',
        scores: { phoenix: 2, qilin: 1 },
      },
    ],
  },
  {
    id: 'sq2',
    prompt: 'Pilih satu simbol benda kuno yang terasa paling memanggil namamu:',
    options: [
      {
        id: 'sq2-a',
        label: 'Bulu Api Berkilau Hijau yang hangat di telapak tangan.',
        sublabel: 'Kebangkitan',
        scores: { phoenix: 2, griffin: 1 },
      },
      {
        id: 'sq2-b',
        label: 'Topeng Cermin Rubah dengan ukiran huruf perak.',
        sublabel: 'Pesona & Trik',
        scores: { kitsune: 2, fenrir: 1 },
      },
      {
        id: 'sq2-c',
        label: 'Tanduk Kristal Putih yang bergetar saat mendengar nyanyian.',
        sublabel: 'Harmoni Murni',
        scores: { qilin: 2, leviathan: 1 },
      },
      {
        id: 'sq2-d',
        label: 'Cakar Obsidian yang berdenyut kuat di tengah malam.',
        sublabel: 'Naluri Pemburu',
        scores: { fenrir: 2, griffin: 1 },
      },
    ],
  },
  {
    id: 'sq3',
    prompt: 'Dalam sebuah proyek grup RVN, peran alami apa yang paling sering melekat padamu?',
    options: [
      {
        id: 'sq3-a',
        label: 'Pengendali vokal harmoni dan penyejuk suasana tim.',
        sublabel: 'Penyeimbang',
        scores: { qilin: 2, leviathan: 1 },
      },
      {
        id: 'sq3-b',
        label: 'Pembawa bagian unik, ad-libs, atau transisi tak terduga.',
        sublabel: 'Wildcard Kreatif',
        scores: { kitsune: 2, phoenix: 1 },
      },
      {
        id: 'sq3-c',
        label: 'Pembuka jalan, penggerak semangat, atau penakluk nada puncak.',
        sublabel: 'Pusat Energi',
        scores: { phoenix: 2, griffin: 1 },
      },
      {
        id: 'sq3-d',
        label: 'Pengisi nada rendah berkarisma atau bagian rap yang menggigit.',
        sublabel: 'Fondasi Kuat',
        scores: { leviathan: 2, fenrir: 1 },
      },
    ],
  },
  {
    id: 'sq4',
    prompt: 'Jika menghadapi kebuntuan sebelum hari tampil, bagaimana caramu mengatasinya?',
    options: [
      {
        id: 'sq4-a',
        label: 'Latihan berulang dengan disiplin keras hingga tak ada celah.',
        sublabel: 'Keteguhan',
        scores: { griffin: 2, fenrir: 1 },
      },
      {
        id: 'sq4-b',
        label: 'Menyendiri sejenak di tempat tenang untuk menjernihkan pikiran.',
        sublabel: 'Refleksi',
        scores: { leviathan: 2, qilin: 1 },
      },
      {
        id: 'sq4-c',
        label: 'Mengubah pendekatan secara cerdas dan mencoba gaya baru.',
        sublabel: 'Adaptif',
        scores: { kitsune: 2, phoenix: 1 },
      },
    ],
  },
  {
    id: 'sq5',
    prompt: 'Lingkungan manakah yang terasa paling nyaman bagi jiwamu?',
    options: [
      {
        id: 'sq5-a',
        label: 'Puncak benteng tinggi yang disapu angin bebas.',
        sublabel: 'Langit Terbuka',
        scores: { griffin: 2, phoenix: 1 },
      },
      {
        id: 'sq5-b',
        label: 'Hutan berkabut perak diterangi lentera-lentera samar.',
        sublabel: 'Kabut Misteri',
        scores: { kitsune: 2, qilin: 1 },
      },
      {
        id: 'sq5-c',
        label: 'Tepi danau hitam di bawah jutaan bintang yang sunyi.',
        sublabel: 'Samudra Sunyi',
        scores: { leviathan: 2, fenrir: 1 },
      },
    ],
  },
  {
    id: 'sq6',
    prompt: 'Apa sifat paling setia yang ingin kau miliki dari seorang roh pendamping?',
    options: [
      {
        id: 'sq6-a',
        label: 'Kesetiaan mutlak yang tak pernah meninggalkan di saat gelap.',
        sublabel: 'Saudara Seperjuangan',
        scores: { fenrir: 2, griffin: 1 },
      },
      {
        id: 'sq6-b',
        label: 'Kebijaksanaan menenangkan dan kejernihan hati.',
        sublabel: 'Penuntun Damai',
        scores: { qilin: 2, leviathan: 1 },
      },
      {
        id: 'sq6-c',
        label: 'Api semangat yang selalu membangunkan lagi saat jatuh.',
        sublabel: 'Nyala Abadi',
        scores: { phoenix: 2, kitsune: 1 },
      },
    ],
  },
];

export const POWER_PROFILES: Record<string, PowerProfile> = {
  fire: {
    id: 'fire',
    name: 'EMERALD PYROMANCY',
    rankTitle: 'Pengendali Bara Hijau Abadi',
    element: 'Api Emerald & Panas Jiwa',
    accentColor: '#34D399',
    description:
      'Kekuatanmu meledak cepat dengan kharisma tinggi. Seperti api emerald DRAEVEN, energimu mampu membakar habis keraguan dan menyalakan semangat seluruh tim di panggung.',
    signatureSkill: 'Verdant Nova — Ledakan energi vokal pada reff dan klimaks.',
    stagePersona: 'Karisma tinggi, center presence kuat, ekspresif.',
    metrics: { power: 94, control: 76, harmony: 82 },
  },
  shadow: {
    id: 'shadow',
    name: 'UMBRAL VEIL',
    rankTitle: 'Penenun Bayangan & Ilusi',
    element: 'Kabut Gelap & Tabir Perak',
    accentColor: '#A78BFA',
    description:
      'Kamu menguasai sisi misterius dan tak terduga. Orang sering kali terpikat karena warna unikmu yang sulit ditiru—membuat setiap bagian lagumu terasa berkelas dan dalam.',
    signatureSkill: 'Phantom Echo — Transisi halus yang menghipnotis pendengar.',
    stagePersona: 'Misterius, memikat, penuh dinamika tak tertebak.',
    metrics: { power: 82, control: 92, harmony: 85 },
  },
  frost: {
    id: 'frost',
    name: 'ASTRAL FROST',
    rankTitle: 'Pengukir Kristal & Keheningan',
    element: 'Es Bintang & Cermin Kaca',
    accentColor: '#38BDF8',
    description:
      'Ketajaman fokus dan ketenangan dingin adalah senjatamu. Di bawah tekanan sesulit apa pun, eksekusimu tetap sejernih kristal dan presisi tanpa cela.',
    signatureSkill: 'Glacial Pitch — Stabilitas nada dan diksi tanpa goyah.',
    stagePersona: 'Elegan, dingin, berwibawa, akurat secara teknis.',
    metrics: { power: 79, control: 96, harmony: 89 },
  },
  storm: {
    id: 'storm',
    name: 'RESONANCE TEMPEST',
    rankTitle: 'Penguasa Badai Gelombang Suara',
    element: 'Petir Akustik & Angin Dimensi',
    accentColor: '#F59E0B',
    description:
      'Refleksmu secepat kilat dan suaramu membawa hentakan ritme yang menggetarkan ruang. Sangat cocok menaklukkan bagian rap cepat, beat drop, dan aransemen vokal berenergi tinggi.',
    signatureSkill: 'Thunder Cadence — Serangan tempo cepat dengan hentakan tajam.',
    stagePersona: 'Lincah, energik, tajam, penuh kejutan.',
    metrics: { power: 91, control: 84, harmony: 78 },
  },
  chrono: {
    id: 'chrono',
    name: 'CHRONO-ECHO',
    rankTitle: 'Penyelaras Waktu & Gema Dimensi',
    element: 'Frekuensi Waktu & Cahaya Kuno',
    accentColor: '#6EE7B7',
    description:
      'Kekuatan langka yang menyatukan ketepatan timing dan kepekaan emosional. Kamu mampu membaca alur lagu maupun perasaan tim sebelum momen itu tiba.',
    signatureSkill: 'Timeless Harmony — Penyatuan seluruh suara menjadi satu gema agung.',
    stagePersona: 'Peka, visioner, penghubung jiwa unit.',
    metrics: { power: 85, control: 94, harmony: 97 },
  },
  obsidian: {
    id: 'obsidian',
    name: 'OBSIDIAN BASTION',
    rankTitle: 'Penjaga Gravitasi & Perisai Batu',
    element: 'Gravitasi & Logam Obsidian',
    accentColor: '#BFC8C1',
    description:
      'Kekuatanmu adalah fondasi yang tak tergoyahkan. Suara dan pembawaanmu memberi rasa aman bagi seluruh anggota, menjadikanmu jangkar utama di setiap proyek.',
    signatureSkill: 'Sovereign Anchor — Nada dasar kokoh yang menopang seluruh harmoni.',
    stagePersona: 'Tegas, solid, dapat diandalkan, berkharisma pemimpin.',
    metrics: { power: 90, control: 88, harmony: 91 },
  },
};

const DRAGON_STORAGE_KEY = 'draeven_dragon_pet_v1';
const SPIRIT_STORAGE_KEY = 'draeven_spirit_bond_v1';
const POWER_STORAGE_KEY = 'draeven_power_profile_v1';

export const DEFAULT_DRAGON_STATE: DragonState = {
  name: 'Veyrakh',
  variant: 'emerald',
  hunger: 68,
  affection: 55,
  resonance: 45,
  energy: 82,
  xp: 20,
  level: 1,
  cycles: 1,
  logs: ['Telur naga penjagamu baru saja menetas di sarang emerald DRAEVEN.'],
};

export function loadDragonState(): DragonState {
  try {
    const raw = window.localStorage.getItem(DRAGON_STORAGE_KEY);
    if (!raw) return DEFAULT_DRAGON_STATE;
    const parsed = JSON.parse(raw) as DragonState;
    return { ...DEFAULT_DRAGON_STATE, ...parsed };
  } catch {
    return DEFAULT_DRAGON_STATE;
  }
}

export function saveDragonState(state: DragonState): void {
  try {
    window.localStorage.setItem(DRAGON_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function loadSpiritBond(): SpiritBondState | null {
  try {
    const raw = window.localStorage.getItem(SPIRIT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SpiritBondState;
    if (!parsed.spiritId || !MYTH_SPIRITS[parsed.spiritId]) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveSpiritBond(bond: SpiritBondState): void {
  try {
    window.localStorage.setItem(SPIRIT_STORAGE_KEY, JSON.stringify(bond));
  } catch {
    // ignore
  }
}

export function loadPowerProfile(): PowerProfile | null {
  try {
    const raw = window.localStorage.getItem(POWER_STORAGE_KEY);
    if (!raw) return null;
    const id = JSON.parse(raw) as string;
    return POWER_PROFILES[id] ?? null;
  } catch {
    return null;
  }
}

export function savePowerProfile(powerId: string): void {
  try {
    window.localStorage.setItem(POWER_STORAGE_KEY, JSON.stringify(powerId));
  } catch {
    // ignore
  }
}
