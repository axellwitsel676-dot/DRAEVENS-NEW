export interface DiscoveryItem {
  id: string;
  romanIndex: string;
  title: string;
  subtitle: string;
  summary: string;
  detailParagraphs: string[];
  loreAnchor: string;
}

export interface DominionItem {
  slug: string;
  romanIndex: string;
  name: string;
  epithet: string;
  description: string;
  quote: string;
  visualAtmosphere: string;
  imageUrl: string;
  characteristics: string[];
  knownSecrets: string;
  resonanceInteraction: string;
  architecturalNotes: string;
}

export interface LoreChapter {
  id: string;
  sectionCode: string;
  chapterTitle: string;
  heading: string;
  paragraphs: string[];
  marginalia: {
    indexLabel: string;
    note: string;
  };
  quote?: string;
}

export interface SystemPillar {
  code: string;
  title: string;
  loreMeaning: string;
  agencyFunction: string;
}

export interface ActivityStage {
  step: number;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  outcome: string;
}

export const DRAEVEN_LOGO_URL = '/assets/aistudio/199c78a9-f938-4b9c-ae12-5146a359ee21_9be6bc26.webp';
export const HERO_GATE_IMAGE = '/src/assets/images/hero_dimensional_gate_1796900960331.jpg';

export const FEATURED_DISCOVERIES: DiscoveryItem[] = [
  {
    id: 'first-fracture',
    romanIndex: 'I',
    title: 'THE FIRST FRACTURE',
    subtitle: 'Awal retaknya batas antara dua dunia',
    summary:
      'Peristiwa kuno yang meruntuhkan sekat antara realitas manusia dan dimensi DRAEVEN, membangunkan gerbang yang lama tertidur.',
    detailParagraphs: [
      'Sebelum THE FIRST FRACTURE terjadi, dimensi DRAEVEN berdiri dalam keteraturan sunyi di luar jangkauan persepsi manusia. Lima wilayah berkembang tanpa pernah bersinggungan dengan dunia permukaan.',
      'Ketika retakan pertama muncul, gerbang-gerbang kuno terbuka secara acak, menggeser struktur ruang di beberapa wilayah dan melepaskan gema energi yang memanggil individu tertentu melintasi batas realitas.',
    ],
    loreAnchor: '/lore#first-fracture',
  },
  {
    id: 'resonance',
    romanIndex: 'II',
    title: 'RESONANCE',
    subtitle: 'Energi identitas, suara, dan keberadaan',
    summary:
      'Getaran khas yang lahir dari keunikan suara dan jiwa seseorang, menjadi kunci untuk membaca artefak dan membuka jalur tersembunyi.',
    detailParagraphs: [
      'Di DRAEVEN, suara bukan sekadar bunyi yang menghilang di udara. Ia meninggalkan jejak frekuensi yang disebut RESONANCE—manifestasi langsung dari identitas, emosi, dan keteguhan keberadaan seseorang.',
      'Hanya individu dengan kepekaan tertentu yang mampu menyelaraskan RESONANCE mereka dengan gerbang kuno, menembus ilusi NYTHERA, atau membangkitkan catatan yang tersegel di dalam THE RELIC.',
    ],
    loreAnchor: '/lore#resonance',
  },
  {
    id: 'zero-gate',
    romanIndex: 'III',
    title: 'THE ZERO GATE',
    subtitle: 'Pusat dari seluruh rahasia DRAEVEN',
    summary:
      'Gerbang terdalam yang tidak pernah tercantum di peta mana pun—diyakini menyimpan kunci pemulihan atau awal kehancuran dimensi.',
    detailParagraphs: [
      'Jauh di bawah fondasi lima wilayah, berdiri sebuah gerbang yang bahkan tidak dicatat secara utuh di ruang arsip VARETH. Keberadaannya hanya diketahui melalui fragmen prasasti dan bisikan dari wilayah terdalam.',
      'Sebagian catatan kuno meyakini bahwa THE ZERO GATE hanya akan bereaksi ketika setiap suara yang terpanggil menjawab dengan keselarasan penuh.',
    ],
    loreAnchor: '/lore#zero-gate',
  },
];

export const DOMINIONS: DominionItem[] = [
  {
    slug: 'vareth',
    romanIndex: 'I',
    name: 'VARETH',
    epithet: 'THE SEAT OF POWER',
    description:
      'VARETH merupakan pusat kekuasaan dan koordinasi DRAEVEN. Wilayah ini dikenal dengan benteng kuno, bangunan monumental, serta ruang arsip yang menyimpan banyak catatan penting. VARETH menjadi pusat pengelolaan dan pengambilan keputusan.',
    quote: 'Every order begins here.',
    visualAtmosphere: 'Benteng batu hitam, aula kerajaan, simbol silver, dan cahaya hijau gelap.',
    imageUrl: '/src/assets/images/dominion_vareth_1796900961138.jpg',
    characteristics: [
      'Arsitektur benteng obsidian menjulang dengan aula sidang berlangit-langit tinggi.',
      'Menjadi lokasi utama penyimpanan dokumen ketetapan dan pengawasan gerbang aktif.',
      'Atmosfer disiplin, terstruktur, dan berwibawa dengan pencahayaan emerald yang tenang.',
    ],
    knownSecrets:
      'Di balik ruang arsip utama VARETH, terdapat jajaran pintu tersegel yang konon hanya dapat diakses oleh pemegang otoritas tertinggi ketika kondisi kelima dominion mengalami ketimpangan.',
    resonanceInteraction:
      'RESONANCE di wilayah ini diukur melalui keteraturan, ketegasan karakter, dan kemampuan memimpin jalannya misi.',
    architecturalNotes:
      'Pilar batu hitam beralur halus dengan ukiran garis silver tipis yang menghubungkan setiap ruang dewan.',
  },
  {
    slug: 'the-hollow',
    romanIndex: 'II',
    name: 'THE HOLLOW',
    epithet: 'THE ENDLESS DEPTHS',
    description:
      'THE HOLLOW merupakan labirin luas yang terdiri atas lorong-lorong dan tingkatan yang belum sepenuhnya dipetakan. Struktur wilayah ini dapat berubah, membuat perjalanan yang sama tidak selalu berakhir di tempat yang sama.',
    quote: 'The deeper you go, the less you know.',
    visualAtmosphere: 'Tangga turun tanpa ujung, lorong berkabut, dan gerbang di kejauhan.',
    imageUrl: '/src/assets/images/dominion_hollow_1796900961044.jpg',
    characteristics: [
      'Tangga batu melingkar yang menurun tanpa kepastian titik dasar.',
      'Orientasi ruang yang bergeser perlahan mengikuti perubahan gema suara di dalamnya.',
      'Kabut lembap menyelimuti persimpangan lorong dan gerbang-gerbang tak bertanda.',
    ],
    knownSecrets:
      'Para penjelajah melaporkan adanya gema suara dari masa lalu yang memantul di tingkat terbawah—seolah ruang tersebut merekam setiap langkah mereka yang pernah tersesat.',
    resonanceInteraction:
      'Hanya penguasaan nada dan ketenangan suara yang stabil yang dapat mencegah penjelajah terpecah fokusnya di dalam labirin.',
    architecturalNotes:
      'Lengkungan gotik bertingkat yang saling bersilangan tanpa arah gravitasi yang seragam.',
  },
  {
    slug: 'eldraeth',
    romanIndex: 'III',
    name: 'ELDRAETH',
    epithet: 'THE FORGOTTEN DOMAIN',
    description:
      'ELDRAETH adalah wilayah reruntuhan peradaban yang telah lama hilang. Banyak peninggalan kuno ditemukan di sini, tetapi sebagian besar sejarahnya masih belum dapat dipastikan. Beberapa peneliti menduga bahwa wilayah ini menyimpan petunjuk tentang asal mula RESONANCE.',
    quote: 'What is forgotten is not always gone.',
    visualAtmosphere: 'Kuil runtuh, batu berukir, akar pohon tua, dan artefak kuno.',
    imageUrl: '/src/assets/images/dominion_eldraeth_1796900963824.jpg',
    characteristics: [
      'Reruntuhan kuil batu kuno yang ditumbuhi akar pohon gelap berusia ribuan tahun.',
      'Prasasti dan pahatan simbol lingkaran sihir yang sebagian besar telah aus oleh waktu.',
      'Sumber temuan artefak dan THE RELIC paling banyak dibandingkan wilayah lainnya.',
    ],
    knownSecrets:
      'Sejumlah altar di ELDRAETH masih memancarkan getaran RESONANCE alami meskipun peradaban pembangunnya telah lenyap jauh sebelum THE FIRST FRACTURE.',
    resonanceInteraction:
      'Suara yang tulus dan memiliki kedalaman emosi sering kali memicu cahaya samar pada batu-batu berukir di sekitar reruntuhan.',
    architecturalNotes:
      'Monolit batu berlumut dengan inskripsi kuno yang tersusun melingkari halaman kuil terbuka.',
  },
  {
    slug: 'nythera',
    romanIndex: 'IV',
    name: 'NYTHERA',
    epithet: 'THE VEILED DOMAIN',
    description:
      'NYTHERA berada di antara batas kenyataan dan ilusi. Ruang, jarak, dan ingatan di wilayah ini tidak selalu berjalan sebagaimana mestinya. Apa yang terlihat belum tentu menggambarkan keadaan yang sebenarnya.',
    quote: 'Seeing is not knowing.',
    visualAtmosphere: 'Cermin pecah, kabut, bayangan ganda, dan arsitektur yang tampak melayang.',
    imageUrl: '/src/assets/images/dominion_nythera_1796900964095.jpg',
    characteristics: [
      'Struktur bangunan yang tampak terputus dan melayang di tengah kabut perak-hijau.',
      'Permukaan cermin retak yang memantulkan kemungkinan lain, bukan sekadar bayangan nyata.',
      'Distorsi waktu dan jarak yang menguji kejernihan persepsi setiap pendatang.',
    ],
    knownSecrets:
      'Konon, setiap bayangan ganda di NYTHERA mencerminkan versi diri yang tidak jadi dipilih oleh seorang performer sebelum memasuki THE GATE.',
    resonanceInteraction:
      'Identitas vokal yang kuat dan otentik menjadi satu-satunya penanda untuk membedakan suara asli dari gema ilusi.',
    architecturalNotes:
      'Lengkungan batu terfragmentasi yang tergantung dengan rantai logam tua dan bingkai cermin perak kusam.',
  },
  {
    slug: 'abyssara',
    romanIndex: 'V',
    name: 'ABYSSARA',
    epithet: 'THE UNWRITTEN DOMAIN',
    description:
      'ABYSSARA merupakan wilayah yang belum berhasil dipetakan secara menyeluruh. Tidak banyak catatan yang dapat dipercaya mengenai tempat ini. Sejumlah gerbang yang ditemukan di DRAEVEN diduga memiliki hubungan dengannya, tetapi belum ada bukti yang dapat memastikan kebenaran tersebut.',
    quote: 'The final truth has no witness.',
    visualAtmosphere: 'Ruang gelap tanpa batas, gerbang raksasa, bintang samar, dan cahaya emerald dari kejauhan.',
    imageUrl: '/src/assets/images/dominion_abyssara_1796900964330.jpg',
    characteristics: [
      'Hamparan kegelapan luas berpermukaan bagai cermin hitam di bawah bintang-bintang redup.',
      'Kehadiran gerbang-gerbang tunggal yang berdiri terisolasi tanpa jalur daratan penghubung.',
      'Minimnya catatan empiris karena hampir tidak ada ekspedisi yang kembali dengan peta utuh.',
    ],
    knownSecrets:
      'Banyak kronik menduga bahwa jalur menuju THE ZERO GATE tidak berada di bawah tanah VARETH, melainkan bersembunyi di balik horizon sunyi ABYSSARA.',
    resonanceInteraction:
      'Hanya perpaduan suara kolektif yang telah melalui THE AWAKENING yang diyakini mampu beresonansi dengan keheningan wilayah ini.',
    architecturalNotes:
      'Gerbang monolitik raksasa yang berdiri di ambang kehampaan dengan ukiran astronomis tak terbaca.',
  },
];

export const LORE_CHAPTERS: LoreChapter[] = [
  {
    id: 'the-beginning',
    sectionCode: 'BAGIAN A · THE BEGINNING',
    chapterTitle: 'BEFORE THE FRACTURE',
    heading: 'Sebelum Batas Dua Dunia Retak',
    paragraphs: [
      'Jauh sebelum manusia mengenal keberadaan DRAEVEN, dimensi ini telah memiliki kehidupan dan sejarahnya sendiri. Lima wilayah berkembang dengan karakter, kekuatan, dan rahasia masing-masing. Namun, tidak ada catatan yang mampu menjelaskan bagaimana seluruh wilayah tersebut pertama kali terbentuk.',
    ],
    marginalia: {
      indexLabel: 'FOL. 01 · PRA-RETAKAN',
      note: 'Lima dominion berdiri dalam keseimbangan tertutup tanpa persinggungan dengan realitas manusia.',
    },
  },
  {
    id: 'first-fracture',
    sectionCode: 'BAGIAN B · THE FIRST FRACTURE',
    chapterTitle: 'THE FIRST FRACTURE',
    heading: 'Ketika Sekat Dimensi Mulai Terbuka',
    paragraphs: [
      'Suatu peristiwa yang kemudian dikenal sebagai THE FIRST FRACTURE mengubah DRAEVEN untuk selamanya. Batas antara realitas manusia dan dimensi DRAEVEN mulai retak. Gerbang-gerbang yang sebelumnya tidak aktif terbuka tanpa kendali, wilayah-wilayah mengalami perubahan, dan kekuatan yang telah lama tertidur mulai bangkit.',
      'Sejak saat itu, tidak semua jalan di DRAEVEN dapat dipercaya. Beberapa gerbang membawa penjelajah ke tempat yang tidak pernah tercatat, sedangkan sebagian lainnya menghilang setelah digunakan.',
    ],
    marginalia: {
      indexLabel: 'FOL. 02 · RETAKAN PERTAMA',
      note: 'Peta lama kehilangan keakuratannya setelah jalur antarwilayah bergeser secara permanen.',
    },
  },
  {
    id: 'resonance',
    sectionCode: 'BAGIAN C · THE AWAKENING OF RESONANCE',
    chapterTitle: 'THE AWAKENING OF RESONANCE',
    heading: 'Energi Suara, Identitas, dan Keberadaan',
    paragraphs: [
      'Di tengah perubahan tersebut, ditemukan sebuah energi yang disebut RESONANCE. Energi ini berkaitan dengan identitas, suara, dan keberadaan seseorang. Setiap individu memiliki karakteristik RESONANCE yang berbeda, tetapi hanya sebagian yang mampu membangkitkan dan mengendalikannya.',
      'RESONANCE dapat berinteraksi dengan gerbang, artefak, dan berbagai peninggalan kuno. Dalam beberapa kasus, energi tersebut bahkan mampu mengungkap jalur yang tidak terlihat oleh orang lain.',
    ],
    marginalia: {
      indexLabel: 'FOL. 03 · FREKUENSI KUNO',
      note: 'Setiap suara meninggalkan jejak unik yang mampu mengaktifkan prasasti dan artefak tersegel.',
    },
  },
  {
    id: 'rise-of-draevens',
    sectionCode: 'BAGIAN D · THE RISE OF DRAEVEN’S',
    chapterTitle: 'THE RISE OF DRAEVEN’S',
    heading: 'Pembentukan Organisasi Penjelajah & Pengembang',
    paragraphs: [
      'DRAEVEN’S ENTERTAINMENT dibentuk untuk mengidentifikasi individu yang memiliki potensi RESONANCE, mengembangkan kemampuan mereka, serta melakukan penjelajahan terhadap wilayah-wilayah DRAEVEN.',
      'Setiap individu yang ditemukan akan melalui proses pengenalan, seleksi, dan pengembangan kemampuan. Seluruh catatan perjalanan, perkembangan, serta penemuan disimpan di dalam THE ARCHIVE.',
    ],
    marginalia: {
      indexLabel: 'FOL. 04 · MANDAT ARCHIVE',
      note: 'Pengawasan sistematis menggantikan penjelajahan acak agar tidak ada suara yang hilang di labirin dimensi.',
    },
  },
  {
    id: 'zero-gate',
    sectionCode: 'BAGIAN E · THE ZERO GATE',
    chapterTitle: 'THE ZERO GATE',
    heading: 'Gerbang yang Tak Tercantum di Peta Mana Pun',
    paragraphs: [
      'Di bawah seluruh wilayah DRAEVEN, terdapat sebuah gerbang yang tidak pernah tercantum pada peta mana pun. Gerbang itu dikenal sebagai THE ZERO GATE.',
      'Sebagian catatan menyebutkan bahwa gerbang tersebut dapat mengembalikan DRAEVEN ke keadaan sebelum THE FIRST FRACTURE. Namun, catatan lain memperingatkan bahwa gerbang itulah yang mungkin menyebabkan kehancuran awal.',
    ],
    marginalia: {
      indexLabel: 'FOL. 05 · KLASIFIKASI NOL',
      note: 'Status gerbang: Tidak terpetakan. Menunggu keselarasan penuh dari suara yang terpanggil.',
    },
    quote: '“WHEN EVERY VOICE ANSWERS THE CALL, THE GATE SHALL OPEN.”',
  },
];

export const SYSTEM_PILLARS: SystemPillar[] = [
  {
    code: 'A',
    title: 'THE GATE',
    loreMeaning: 'Jalur masuk antardimensi menuju wilayah atau bagian tertentu di DRAEVEN.',
    agencyFunction:
      'Dalam sistem agensi, istilah ini digunakan untuk gerbang pendaftaran calon anggota baru serta pengajuan awal mereka.',
  },
  {
    code: 'B',
    title: 'THE TRIAL',
    loreMeaning: 'Ujian ketahanan dan ketajaman RESONANCE sebelum penjelajah melangkah lebih jauh.',
    agencyFunction:
      'Tahapan seleksi, audisi suara, atau tantangan evaluasi yang wajib diselesaikan untuk melanjutkan ke fase berikutnya.',
  },
  {
    code: 'C',
    title: 'THE RELIC',
    loreMeaning: 'Artefak atau catatan kuno yang menyimpan memori sejarah dan temuan dari lima dominion.',
    agencyFunction:
      'Digunakan dalam aktivitas agensi sebagai misi khusus bertema, proyek pengungkapan lore, atau rilis konsep unik.',
  },
  {
    code: 'D',
    title: 'THE AWAKENING',
    loreMeaning: 'Momen ketika potensi RESONANCE seseorang mencapai keselarasan penuh dengan dimensi.',
    agencyFunction:
      'Proses ketika individu terpilih memasuki tahap performer dan berkesempatan bergabung dengan grup resmi setelah memenuhi ketentuan agensi.',
  },
  {
    code: 'E',
    title: 'THE CHRONICLE',
    loreMeaning: 'Catatan abadi yang merekam jejak keberadaan setiap penjelajah di dalam THE ARCHIVE.',
    agencyFunction:
      'Dokumentasi perjalanan, aktivitas berkala, pencapaian, serta sejarah proyek dan cerita yang berkembang di dalam agensi.',
  },
];

export const ACTIVITY_TIMELINE: ActivityStage[] = [
  {
    step: 1,
    code: 'TAHAP 01',
    title: 'THE CALLING & TRIAL',
    subtitle: 'Pendaftaran melalui THE GATE & Audisi RVN',
    description:
      'Calon anggota melangkah melewati THE GATE dengan mengisi formulir serta mengirimkan sampel suara RVN (Real Voice Note). Melalui THE TRIAL, pengelola menilai warna vokal, rap, atau bidang kreatif yang dipilih.',
    outcome: 'Kandidat yang lolos seleksi ditetapkan dalam arsip sebagai THE DISCOVERED.',
  },
  {
    step: 2,
    code: 'TAHAP 02',
    title: 'RESONANCE TRAINING',
    subtitle: 'Misi Trainee, THE RELIC & Evaluasi Berkala',
    description:
      'Anggota menjalani fase eksplorasi dan pengembangan kemampuan melalui misi kreatif bertema dominion, proyek khusus THE RELIC, serta evaluasi cover rutin bersama tim pembina.',
    outcome: 'Kematangan teknik vokal, keselarasan konsep, dan kesiapan bekerja dalam tim.',
  },
  {
    step: 3,
    code: 'TAHAP 03',
    title: 'THE AWAKENING & DEBUT',
    subtitle: 'Penetapan Grup Resmi, Debut & Kronik',
    description:
      'Trainee yang memenuhi ketentuan memasuki fase THE AWAKENING untuk membentuk unit resmi sebagai THE AWAKENED, meluncurkan proyek debut, comeback, hingga kolaborasi lintas dominion yang dicatat di THE CHRONICLE.',
    outcome: 'Debut resmi tercatat permanen pada Group Records di THE ARCHIVE.',
  },
];

export interface GlossaryTerm {
  term: string;
  category: 'Dimensi & Energi' | 'Sistem Agensi' | 'Struktur & Peran';
  meaning: string;
}

export const LORE_GLOSSARY: GlossaryTerm[] = [
  {
    term: 'RESONANCE',
    category: 'Dimensi & Energi',
    meaning:
      'Energi unik yang lahir dari identitas, warna suara, dan keberadaan seseorang—menjadi kunci untuk berinteraksi dengan gerbang serta artefak kuno DRAEVEN.',
  },
  {
    term: 'THE FIRST FRACTURE',
    category: 'Dimensi & Energi',
    meaning:
      'Peristiwa retaknya batas antara realitas manusia dan dimensi DRAEVEN yang memicu terbukanya gerbang-gerbang kuno dan perubahan pada lima wilayah.',
  },
  {
    term: 'THE ZERO GATE',
    category: 'Dimensi & Energi',
    meaning:
      'Gerbang misterius terdalam yang tidak tercatat di peta mana pun; dipercaya menjadi pusat seluruh rahasia DRAEVEN.',
  },
  {
    term: 'RVN (Real Voice Note)',
    category: 'Sistem Agensi',
    meaning:
      'Format utama agensi berbasis rekaman suara nyata untuk cover K-pop, audisi, evaluasi berkala, serta produksi karya unit.',
  },
  {
    term: 'THE GATE',
    category: 'Sistem Agensi',
    meaning:
      'Jalur antardimensi menuju DRAEVEN; di dalam sistem agensi, merujuk pada gerbang pendaftaran resmi bagi calon anggota baru.',
  },
  {
    term: 'THE TRIAL',
    category: 'Sistem Agensi',
    meaning:
      'Tahapan audisi dan seleksi awal untuk menilai potensi suara, kestabilan dasar, serta kesiapan kandidat.',
  },
  {
    term: 'THE RELIC',
    category: 'Sistem Agensi',
    meaning:
      'Artefak atau catatan kuno; digunakan dalam aktivitas agensi sebagai misi khusus, proyek tematik, atau pengungkapan lore terbaru.',
  },
  {
    term: 'THE AWAKENING',
    category: 'Sistem Agensi',
    meaning:
      'Momen ketika trainee terpilih siap melangkah ke tahap performer dan ditetapkan menjadi bagian dari grup resmi agensi.',
  },
  {
    term: 'THE CHRONICLE',
    category: 'Sistem Agensi',
    meaning:
      'Dokumentasi perjalanan, aktivitas, pencapaian, serta sejarah rilis grup yang tersimpan permanen di THE ARCHIVE.',
  },
  {
    term: 'THE SOVEREIGN',
    category: 'Struktur & Peran',
    meaning: 'Pendiri sekaligus pemegang otoritas dan keputusan tertinggi di DRAEVEN’S ENTERTAINMENT.',
  },
  {
    term: 'THE COVENANT',
    category: 'Struktur & Peran',
    meaning: 'Tim manajemen dan staf resmi yang mengelola operasional, evaluasi, dan rekrutmen agensi.',
  },
  {
    term: 'THE DISCOVERED',
    category: 'Struktur & Peran',
    meaning: 'Anggota/trainee yang telah lulus seleksi awal dan sedang menjalani pengembangan kemampuan serta misi.',
  },
  {
    term: 'THE AWAKENED',
    category: 'Struktur & Peran',
    meaning: 'Performer terpilih yang resmi bergabung dan debut dalam grup naungan DRAEVEN’S.',
  },
  {
    term: 'THE CHRONICLERS',
    category: 'Struktur & Peran',
    meaning: 'Tim arsip dan dokumentasi yang mencatat pengumuman, lore, serta kronik perjalanan agensi.',
  },
];


