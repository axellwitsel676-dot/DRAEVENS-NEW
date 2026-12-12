import type { DominionSlug } from '../data/magicalAppData';

export interface CraftedFantasyName {
  callName: string;
  givenName: string;
  houseName: string;
  nameKey: string;
  nameMeaning: string;
}

interface RootStem {
  stem: string;
  gloss: string;
}

interface SuffixMorpheme {
  suffix: string;
  gloss: string;
}

interface HouseLineage {
  house: string;
  gloss: string;
}

interface DominionOnomasticBank {
  curatedGiven: RootStem[];
  stems: RootStem[];
  suffixes: SuffixMorpheme[];
  houses: HouseLineage[];
  lineagePhrase: string;
}

const ONOMASTIC_BANKS: Record<DominionSlug, DominionOnomasticBank> = {
  vareth: {
    lineagePhrase: 'Takhta Obsidian Vareth',
    curatedGiven: [
      { stem: 'Valenora', gloss: 'Bintang Kekuasaan yang Teguh' },
      { stem: 'Kaelithor', gloss: 'Penjaga Sumpah Baja Perak' },
      { stem: 'Aurelion', gloss: 'Fajar Keagungan Pertama' },
      { stem: 'Corvian', gloss: 'Saksi Gagak di Puncak Menara' },
      { stem: 'Caelestis', gloss: 'Mandat Langit Berdaulat' },
      { stem: 'Tharion', gloss: 'Gema Langkah Panglima' },
      { stem: 'Dravenor', gloss: 'Darah Pembangun Benteng' },
      { stem: 'Sorenth', gloss: 'Keheningan di Balik Mahkota' },
      { stem: 'Lucianor', gloss: 'Pelita Ruang Arsip Perak' },
      { stem: 'Cassian', gloss: 'Penimbang Hukum Dimensi' },
      { stem: 'Valerius', gloss: 'Kemauan yang Tak Tergoyahkan' },
      { stem: 'Seraphis', gloss: 'Cahaya Pengawal Gerbang' },
    ],
    stems: [
      { stem: 'Val', gloss: 'Kedaulatan' },
      { stem: 'Kael', gloss: 'Keteguhan' },
      { stem: 'Aur', gloss: 'Kemuliaan' },
      { stem: 'Corv', gloss: 'Kebijaksanaan' },
      { stem: 'Thar', gloss: 'Otoritas' },
      { stem: 'Sol', gloss: 'Keseimbangan' },
      { stem: 'Drav', gloss: 'Tekad' },
      { stem: 'Cael', gloss: 'Cakrawala' },
      { stem: 'Sor', gloss: 'Ketajaman' },
      { stem: 'Luc', gloss: 'Pencerahan' },
      { stem: 'Reg', gloss: 'Takhta' },
      { stem: 'Mar', gloss: 'Perisai' },
      { stem: 'Vyr', gloss: 'Kehormatan' },
      { stem: 'Alar', gloss: 'Pilar' },
      { stem: 'Octav', gloss: 'Sumpah' },
      { stem: 'Tiber', gloss: 'Benteng' },
    ],
    suffixes: [
      { suffix: 'enor', gloss: 'yang Agung' },
      { suffix: 'iora', gloss: 'yang Bercahaya' },
      { suffix: 'ian', gloss: 'Pewaris Segel' },
      { suffix: 'arith', gloss: 'Penjaga Hukum' },
      { suffix: 'elis', gloss: 'yang Mulia' },
      { suffix: 'oran', gloss: 'Pembawa Panji' },
      { suffix: 'iel', gloss: 'yang Terpilih' },
      { suffix: 'aris', gloss: 'Bintang Utara' },
      { suffix: 'evia', gloss: 'Mahkota Abadi' },
      { suffix: 'oth', gloss: 'Pilar Besi' },
      { suffix: 'is', gloss: 'Gema Suci' },
      { suffix: 'eon', gloss: 'Sinar Perak' },
    ],
    houses: [
      { house: 'Veyr', gloss: 'Klan Pengawas Gerbang Pertama' },
      { house: 'Valmont', gloss: 'Wangsa Puncak Obsidian' },
      { house: 'Solcrest', gloss: 'Dinasti Segel Matahari Perak' },
      { house: 'Drakonis', gloss: 'Garis Keturunan Penjaga Naga' },
      { house: 'Aureveil', gloss: 'Penjaga Tirai Keagungan' },
      { house: 'Thronehart', gloss: 'Pelindung Takhta Agung' },
      { house: 'Valthorn', gloss: 'Klan Tombak Emerald' },
      { house: 'Morgrave', gloss: 'Arsiparis Abadi Vareth' },
      { house: 'Caelborne', gloss: 'Kelahiran dari Cakrawala' },
      { house: 'Ashcrest', gloss: 'Lambang Abu dan Baja' },
      { house: 'Vesperon', gloss: 'Garis Bintang Senja' },
      { house: 'Sovereign', gloss: 'Darah Penjaga Titah' },
      { house: 'Kaelcrest', gloss: 'Panji Kemenangan Sunyi' },
      { house: 'Orloveyr', gloss: 'Penjaga Menara Kembar' },
    ],
  },
  eldraeth: {
    lineagePhrase: 'Hutan Relik Eldraeth',
    curatedGiven: [
      { stem: 'Elowen', gloss: 'Bisikan Pohon Elm Purba' },
      { stem: 'Thalyris', gloss: 'Nyanyian Daun yang Abadi' },
      { stem: 'Sylvarien', gloss: 'Roh Rimba yang Terjaga' },
      { stem: 'Aravelle', gloss: 'Doa dari Altar Berlumut' },
      { stem: 'Caladriel', gloss: 'Cahaya yang Menembus Kabut' },
      { stem: 'Orynna', gloss: 'Embun Batu Monolit' },
      { stem: 'Lorianth', gloss: 'Bunga Kenangan Pertama' },
      { stem: 'Veridian', gloss: 'Nafas Hutan Emerald' },
      { stem: 'Faerith', gloss: 'Sumpah Peri Penjaga Akar' },
      { stem: 'Aeloria', gloss: 'Gema Kuil yang Hilang' },
      { stem: 'Mirelle', gloss: 'Cermin Mata Air Kuno' },
      { stem: 'Galeneth', gloss: 'Penutur Prasasti Sunyi' },
    ],
    stems: [
      { stem: 'Syl', gloss: 'Rimba' },
      { stem: 'Elow', gloss: 'Akar Tua' },
      { stem: 'Thal', gloss: 'Kenangan' },
      { stem: 'Arav', gloss: 'Altar' },
      { stem: 'Lyr', gloss: 'Melodi' },
      { stem: 'Oryn', gloss: 'Monolit' },
      { stem: 'Ver', gloss: 'Zamrud' },
      { stem: 'Faer', gloss: 'Bisikan' },
      { stem: 'Ael', gloss: 'Fajar Kuno' },
      { stem: 'Mir', gloss: 'Mata Air' },
      { stem: 'Briar', gloss: 'Duri Suci' },
      { stem: 'Cel', gloss: 'Reruntuhan' },
      { stem: 'Row', gloss: 'Pohon Suci' },
      { stem: 'Val', gloss: 'Lembah' },
      { stem: 'Alv', gloss: 'Lumut' },
      { stem: 'Elv', gloss: 'Harmoni' },
    ],
    suffixes: [
      { suffix: 'aria', gloss: 'yang Bernyanyi' },
      { suffix: 'ien', gloss: 'Penjaga Rimba' },
      { suffix: 'wen', gloss: 'yang Berakar' },
      { suffix: 'oris', gloss: 'Pembaca Prasasti' },
      { suffix: 'elle', gloss: 'Sinar Embun' },
      { suffix: 'anth', gloss: 'Bunga Purba' },
      { suffix: 'yris', gloss: 'Gema Kuno' },
      { suffix: 'eth', gloss: 'yang Terjaga' },
      { suffix: 'iel', gloss: 'Jiwa Alam' },
      { suffix: 'orn', gloss: 'Akar Batu' },
      { suffix: 'avera', gloss: 'Harapan Lama' },
      { suffix: 'indor', gloss: 'Penuntun Jalan' },
    ],
    houses: [
      { house: 'Thornveil', gloss: 'Wangsa Selubung Duri Hutan' },
      { house: 'Eldergrove', gloss: 'Penjaga Rumpun Pohon Pertama' },
      { house: 'Mosshollow', gloss: 'Klan Batu Berlumut' },
      { house: 'Moonbough', gloss: 'Pewaris Dahan Rembulan' },
      { house: 'Sylvanis', gloss: 'Garis Keturunan Penjaga Rimba' },
      { house: 'Relicborne', gloss: 'Lahir dari Prasasti Purba' },
      { house: 'Verdant', gloss: 'Penjaga Kehijauan Abadi' },
      { house: 'Stonepetal', gloss: 'Bunga yang Tumbuh di Monolit' },
      { house: 'Oakhaven', gloss: 'Pelindung Pohon Kehidupan' },
      { house: 'Briarcrest', gloss: 'Mahkota Akar Eldraeth' },
      { house: 'Fernwhisper', gloss: 'Pembisik Angin Lembah' },
      { house: 'Runewood', gloss: 'Pengukir Rune Kayu Kuno' },
      { house: 'Lorehart', gloss: 'Penjaga Memori yang Terlupa' },
      { house: 'Willowmist', gloss: 'Penghuni Kabut Pohon Tua' },
    ],
  },
  nythera: {
    lineagePhrase: 'Kabut Cermin Nythera',
    curatedGiven: [
      { stem: 'Nyxara', gloss: 'Malam yang Menenun Ilusi' },
      { stem: 'Vesperia', gloss: 'Bintang Senja di Balik Cermin' },
      { stem: 'Ilythia', gloss: 'Pantulan Sutra Cahaya Bulan' },
      { stem: 'Zephyria', gloss: 'Angin Halus Penembus Tabir' },
      { stem: 'Seraphine', gloss: 'Harmoni Kaca dan Embun' },
      { stem: 'Velorien', gloss: 'Pengembara Jembatan Rantai' },
      { stem: 'Caelira', gloss: 'Bias Pelangi dalam Kabut' },
      { stem: 'Selenia', gloss: 'Penjaga Kubah Perak' },
      { stem: 'Xylaria', gloss: 'Resonansi Kristal Malam' },
      { stem: 'Miravel', gloss: 'Keajaiban di Balik Bayangan' },
      { stem: 'Nocturne', gloss: 'Kidung Sunyi Tengah Malam' },
      { stem: 'Lunareth', gloss: 'Sinar Bulan yang Retak' },
    ],
    stems: [
      { stem: 'Nyx', gloss: 'Malam' },
      { stem: 'Vesp', gloss: 'Senja' },
      { stem: 'Ily', gloss: 'Selubung' },
      { stem: 'Zeph', gloss: 'Angin Kabut' },
      { stem: 'Vel', gloss: 'Tabir' },
      { stem: 'Sel', gloss: 'Bulan Perak' },
      { stem: 'Mir', gloss: 'Cermin' },
      { stem: 'Noct', gloss: 'Keheningan' },
      { stem: 'Xyl', gloss: 'Kristal' },
      { stem: 'Lun', gloss: 'Sinar' },
      { stem: 'Ser', gloss: 'Gema Halus' },
      { stem: 'Cael', gloss: 'Ilusi' },
      { stem: 'Lys', gloss: 'Pantulan' },
      { stem: 'Elys', gloss: 'Mimpi' },
      { stem: 'Thal', gloss: 'Bayangan' },
      { stem: 'Vael', gloss: 'Rantai Perak' },
    ],
    suffixes: [
      { suffix: 'ara', gloss: 'Penenun Mimpi' },
      { suffix: 'eria', gloss: 'Bintang Kabut' },
      { suffix: 'phine', gloss: 'Nada Lembut' },
      { suffix: 'thia', gloss: 'Cahaya Halus' },
      { suffix: 'orien', gloss: 'Penembus Tabir' },
      { suffix: 'iselle', gloss: 'Kaca Perak' },
      { suffix: 'ira', gloss: 'yang Memantul' },
      { suffix: 'eth', gloss: 'Saksi Malam' },
      { suffix: 'yra', gloss: 'Harmoni Ganda' },
      { suffix: 'elle', gloss: 'Tetes Embun' },
      { suffix: 'aris', gloss: 'Pelindung Ilusi' },
      { suffix: 'ine', gloss: 'Bisikan Halus' },
    ],
    houses: [
      { house: 'Vesperis', gloss: 'Klan Bintang Senja' },
      { house: 'Noctis', gloss: 'Garis Malam Tanpa Batas' },
      { house: 'Mirageon', gloss: 'Arsitek Fatamorgana' },
      { house: 'Silvershard', gloss: 'Pecahan Cermin Perak' },
      { house: 'Veilbourne', gloss: 'Lahir di Balik Selubung' },
      { house: 'Prismhart', gloss: 'Pemegang Hati Prisma' },
      { house: 'Moonshadow', gloss: 'Bayangan yang Menari di Bulan' },
      { house: 'Gossamer', gloss: 'Benang Kabut Perak' },
      { house: 'Glassveil', gloss: 'Penjaga Tabir Kristal' },
      { house: 'Frostmirror', gloss: 'Cermin Beku di Ketinggian' },
      { house: 'Mistweaver', gloss: 'Penenun Kabut Abadi' },
      { house: 'Nightbloom', gloss: 'Mekar Saat Cahaya Meredup' },
      { house: 'Illusionis', gloss: 'Penguasa Ruang Refleksi' },
      { house: 'Starveil', gloss: 'Kerudung Bintang Perak' },
    ],
  },
  'the-hollow': {
    lineagePhrase: 'Labirin Dalam The Hollow',
    curatedGiven: [
      { stem: 'Kyrion', gloss: 'Penjelajah Tangga Tanpa Dasar' },
      { stem: 'Vexander', gloss: 'Pemecah Teka-Teki Lorong' },
      { stem: 'Bramwell', gloss: 'Penjaga Api di Dasar Batu' },
      { stem: 'Torvald', gloss: 'Palu Gema Bawah Tanah' },
      { stem: 'Zevran', gloss: 'Langkah Sunyi di Persimpangan' },
      { stem: 'Gaelith', gloss: 'Pembawa Kompas Obsidian' },
      { stem: 'Khorath', gloss: 'Getaran Bass Batu Dalam' },
      { stem: 'Duskian', gloss: 'Bayangan Senja Abadi' },
      { stem: 'Caspian', gloss: 'Penakluk Arus Gelap' },
      { stem: 'Fenris', gloss: 'Insting Serigala Labirin' },
      { stem: 'Mordecai', gloss: 'Penjaga Gerbang Bawah' },
      { stem: 'Torenth', gloss: 'Ketahanan Karang Gelap' },
    ],
    stems: [
      { stem: 'Kyr', gloss: 'Kedalaman' },
      { stem: 'Vex', gloss: 'Teka-teki' },
      { stem: 'Bram', gloss: 'Nyala Api' },
      { stem: 'Tor', gloss: 'Batu Keras' },
      { stem: 'Zev', gloss: 'Kecepatan' },
      { stem: 'Gael', gloss: 'Penjelajah' },
      { stem: 'Khor', gloss: 'Gema Dalam' },
      { stem: 'Dusk', gloss: 'Senja' },
      { stem: 'Fen', gloss: 'Naluri' },
      { stem: 'Casp', gloss: 'Arus' },
      { stem: 'Rav', gloss: 'Jurang' },
      { stem: 'Drak', gloss: 'Bara' },
      { stem: 'Vorn', gloss: 'Besi' },
      { stem: 'Mal', gloss: 'Lorong' },
      { stem: 'Grim', gloss: 'Tekad' },
      { stem: 'Thorn', gloss: 'Ketahanan' },
    ],
    suffixes: [
      { suffix: 'ion', gloss: 'Penakluk Jalan' },
      { suffix: 'ander', gloss: 'Pelindung Lorong' },
      { suffix: 'ath', gloss: 'Penjaga Bawah' },
      { suffix: 'an', gloss: 'yang Tabah' },
      { suffix: 'ith', gloss: 'Pengendali Gema' },
      { suffix: 'orn', gloss: 'Batu Hitam' },
      { suffix: 'ris', gloss: 'Taring Bayangan' },
      { suffix: 'well', gloss: 'Sumur Abadi' },
      { suffix: 'ent', gloss: 'yang Berdiri' },
      { suffix: 'ar', gloss: 'Kompas' },
      { suffix: 'ik', gloss: 'Ritme' },
      { suffix: 'os', gloss: 'Labirin' },
    ],
    houses: [
      { house: 'Deepshard', gloss: 'Klan Pecahan Batu Terdalam' },
      { house: 'Hollowbane', gloss: 'Penakluk Kegelapan Labirin' },
      { house: 'Echoforge', gloss: 'Penempa Gema Abadi' },
      { house: 'Blackstone', gloss: 'Wangsa Monolit Hitam' },
      { house: 'Grimwell', gloss: 'Penjaga Sumur Tanpa Dasar' },
      { house: 'Cavernhart', gloss: 'Jantung Ruang Bawah Tanah' },
      { house: 'Ironveil', gloss: 'Perisai Besi Bawah Kabut' },
      { house: 'Stonegaze', gloss: 'Tatapan yang Tak Gentar' },
      { house: 'Subterra', gloss: 'Penguasa Jalur Tersembunyi' },
      { house: 'Shadowvault', gloss: 'Kubah Rahasia Bawah' },
      { house: 'Labyrinthis', gloss: 'Arsitek Tangga Berputar' },
      { house: 'Obsidian', gloss: 'Batu Vulkanik Murni' },
      { house: 'Riftwalker', gloss: 'Pelintas Celah Dimensi' },
      { house: 'Nighthollow', gloss: 'Penghuni Gua Malam' },
    ],
  },
  abyssara: {
    lineagePhrase: 'Horizon Sunyi Abyssara',
    curatedGiven: [
      { stem: 'Astraea', gloss: 'Keadilan Bintang Redup' },
      { stem: 'Erebos', gloss: 'Kehampaan yang Melahirkan Cahaya' },
      { stem: 'Umbralis', gloss: 'Bayangan di Tepi Horizon' },
      { stem: 'Orpheus', gloss: 'Penyair yang Menembus Sunyi' },
      { stem: 'Aetheris', gloss: 'Nafas Ruang Antarbintang' },
      { stem: 'Luthien', gloss: 'Melodi Cermin Hitam' },
      { stem: 'Vyrion', gloss: 'Percikan Emerald Bintang Mati' },
      { stem: 'Nehara', gloss: 'Fajar di Ambang Gerbang Nol' },
      { stem: 'Sableon', gloss: 'Kejernihan di Tengah Gelap' },
      { stem: 'Caelum', gloss: 'Langit Tak Bertepi' },
      { stem: 'Vesperion', gloss: 'Bintang Terakhir yang Bertahan' },
      { stem: 'Solstice', gloss: 'Titik Balik Cahaya Sunyi' },
    ],
    stems: [
      { stem: 'Astr', gloss: 'Bintang' },
      { stem: 'Ereb', gloss: 'Sunyi' },
      { stem: 'Umbr', gloss: 'Bayangan' },
      { stem: 'Orph', gloss: 'Kidung' },
      { stem: 'Aeth', gloss: 'Eter' },
      { stem: 'Luth', gloss: 'Harmoni' },
      { stem: 'Vyr', gloss: 'Bara Emerald' },
      { stem: 'Neh', gloss: 'Horizon' },
      { stem: 'Sabl', gloss: 'Malam Murni' },
      { stem: 'Cael', gloss: 'Angkasa' },
      { stem: 'Nyct', gloss: 'Kegelapan Suci' },
      { stem: 'Zeph', gloss: 'Hembusan Nol' },
      { stem: 'Vesper', gloss: 'Bintang Akhir' },
      { stem: 'Obs', gloss: 'Cermin Hitam' },
      { stem: 'Siren', gloss: 'Panggilan' },
      { stem: 'Elior', gloss: 'Cahaya Pertama' },
    ],
    suffixes: [
      { suffix: 'aea', gloss: 'Dewi Bintang' },
      { suffix: 'alis', gloss: 'di Tepi Gelap' },
      { suffix: 'eris', gloss: 'Pengembara Void' },
      { suffix: 'ien', gloss: 'Penjaga Sunyi' },
      { suffix: 'ion', gloss: 'Sinar Emerald' },
      { suffix: 'ara', gloss: 'Fajar Abadi' },
      { suffix: 'eon', gloss: 'Cakrawala' },
      { suffix: 'ius', gloss: 'Penyair Malam' },
      { suffix: 'ora', gloss: 'Pintu Bintang' },
      { suffix: 'iel', gloss: 'Malaikat Sunyi' },
      { suffix: 'yx', gloss: 'Kejernihan' },
      { suffix: 'is', gloss: 'Gema Kosmos' },
    ],
    houses: [
      { house: 'Voidstar', gloss: 'Bintang yang Lahir dari Kehampaan' },
      { house: 'Horizonis', gloss: 'Penjaga Garis Batas Dunia' },
      { house: 'Abyssborne', gloss: 'Jiwa yang Terbentuk di Abyssara' },
      { house: 'Zerohart', gloss: 'Pemegang Kunci Gerbang Nol' },
      { house: 'Starfall', gloss: 'Saksi Jatuhnya Bintang Pertama' },
      { house: 'Nightveil', gloss: 'Selubung Angkasa Sunyi' },
      { house: 'Eternis', gloss: 'Keabadian Tanpa Akhir' },
      { house: 'Eclipseon', gloss: 'Wangsa Gerhana Emerald' },
      { house: 'Silentcrest', gloss: 'Panji Keheningan Mutlak' },
      { house: 'Stillwater', gloss: 'Permukaan Cermin Hitam yang Tenang' },
      { house: 'Celestir', gloss: 'Pewaris Gugusan Redup' },
      { house: 'Darkflame', gloss: 'Lentera Api Kaca Hitam' },
      { house: 'Astralis', gloss: 'Peta Bintang yang Belum Ditulis' },
      { house: 'Nihilcrest', gloss: 'Penjaga Awal dari Ketidakadaan' },
    ],
  },
};

export function toFantasyNameKey(callName: string): string {
  return callName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
}

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u', 'y']);

function hasCleanPhonetics(word: string): boolean {
  const lower = word.toLowerCase();
  if (lower.length < 4 || lower.length > 14) return false;
  // Disallow double identical letters except graceful 'll', 'ss', 'nn'
  if (/([a-z])\1/.test(lower) && !/(ll|ss|nn|rr)/.test(lower)) return false;
  // Disallow 3 consecutive consonants or 3 consecutive vowels
  if (/[bcdfghjklmnpqrstvwxz]{4,}/.test(lower)) return false;
  if (/[aeiouy]{4,}/.test(lower)) return false;
  // Disallow repeating adjacent bigrams like "arar", "eliel", "oror"
  if (/([a-z]{2})\1/.test(lower)) return false;
  return true;
}

function joinMorphs(stem: string, suffix: string): string | null {
  const stemEnd = stem.slice(-1).toLowerCase();
  const sufStart = suffix.slice(0, 1).toLowerCase();

  let combined = `${stem}${suffix}`;
  // Smooth elision if both boundary characters are identical or clumsy vowel-vowel collision
  if (stemEnd === sufStart) {
    combined = `${stem}${suffix.slice(1)}`;
  } else if (VOWELS.has(stemEnd) && VOWELS.has(sufStart)) {
    // Allow graceful ia / ae / eo blends, skip clunky ones
    const pair = `${stemEnd}${sufStart}`;
    if (!['ia', 'ie', 'io', 'ae', 'eo', 'ea'].includes(pair)) {
      combined = `${stem.slice(0, -1)}${suffix}`;
    }
  }

  const normalized = combined.charAt(0).toUpperCase() + combined.slice(1).toLowerCase();
  return hasCleanPhonetics(normalized) ? normalized : null;
}

function pickRandom<T>(arr: T[]): T {
  // Use Web Crypto when available for high-entropy unbiased rolls
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return arr[buf[0] % arr.length];
  }
  return arr[Math.floor(Math.random() * arr.length)];
}

export function craftCandidateFantasyName(dominionSlug: DominionSlug): CraftedFantasyName {
  const bank = ONOMASTIC_BANKS[dominionSlug];

  // Try building an intentional given name (mix of curated root or phonological synthesis)
  let givenName = '';
  let givenGloss = '';

  for (let attempt = 0; attempt < 16; attempt++) {
    const useCurated = attempt > 10 || Math.random() < 0.25;
    if (useCurated) {
      const picked = pickRandom(bank.curatedGiven);
      givenName = picked.stem;
      givenGloss = picked.gloss;
      break;
    }

    const stem = pickRandom(bank.stems);
    const suffix = pickRandom(bank.suffixes);
    const joined = joinMorphs(stem.stem, suffix.suffix);
    if (joined) {
      givenName = joined;
      givenGloss = `${stem.gloss} ${suffix.gloss}`;
      break;
    }
  }

  if (!givenName) {
    const fallback = pickRandom(bank.curatedGiven);
    givenName = fallback.stem;
    givenGloss = fallback.gloss;
  }

  // Pick a House surname with distinct initial letter / sound so it never echoes clumsily
  const distinctHouses = bank.houses.filter(
    (h) =>
      h.house.slice(0, 2).toLowerCase() !== givenName.slice(0, 2).toLowerCase() &&
      h.house.toLowerCase() !== givenName.toLowerCase()
  );
  const pickedHouse = pickRandom(distinctHouses.length > 0 ? distinctHouses : bank.houses);

  const callName = `${givenName} ${pickedHouse.house}`;
  const nameKey = toFantasyNameKey(callName);
  const nameMeaning = `${givenGloss} · ${pickedHouse.gloss} (${bank.lineagePhrase}).`;

  return {
    callName,
    givenName,
    houseName: pickedHouse.house,
    nameKey,
    nameMeaning: nameMeaning.slice(0, 178),
  };
}
