export type RecruitmentStatus = 'UNCONFIRMED' | 'OPEN' | 'CLOSED';

export interface KeeperContact {
  department: string;
  name: string;
  faceClaim?: string;
  role: string;
  whatsappDisplay: string;
  whatsappNumber: string | null;
  instagramHandle: string;
  instagramUrl: string | null;
}

export interface OrganizationMemberSlot {
  alias: string;
  assignment: string;
  isPlaceholder: boolean;
}

export interface OrganizationDivision {
  id: string;
  title: string;
  roleDescription: string;
  classification: string;
  slots: OrganizationMemberSlot[];
}

export interface GroupRecord {
  id: string;
  name: string;
  imageUrl?: string;
  musicConcept: string;
  members: string[];
  activityStatus: string;
  history: string[];
  socialLinks: Array<{ label: string; url: string }>;
}

export type AnnouncementCategory =
  | 'Recruitment'
  | 'Audition'
  | 'Trainee mission'
  | 'Group debut'
  | 'Comeback'
  | 'Special event'
  | 'Collaboration';

export interface AnnouncementItem {
  id: string;
  category: AnnouncementCategory;
  title: string;
  dateLabel: string;
  summary: string;
  isPlaceholderExample: boolean;
}

export interface ChronicleEntry {
  id: string;
  periodLabel: string;
  title: string;
  description: string;
  isPlaceholderExample: boolean;
}

export interface SocialChannel {
  id: 'tiktok' | 'youtube' | 'whatsapp-channel';
  platform: string;
  handle: string;
  description: string;
  url: string;
}

export interface DraevenAdminConfig {
  recruitment: {
    status: RecruitmentStatus;
    deadline: string | null;
    traineeFormUrl: string;
    staffFormUrl: string;
    requirements: string[];
    selectionStages: string[];
    rulesUrl: string | null;
  };
  contacts: {
    primary: KeeperContact;
    general: KeeperContact;
  };
  socials: SocialChannel[];
  organization: OrganizationDivision[];
  groups: GroupRecord[];
  announcements: AnnouncementItem[];
  chronicles: ChronicleEntry[];
}

export const draevenConfig: DraevenAdminConfig = {
  recruitment: {
    status: 'OPEN',
    deadline: null,
    traineeFormUrl: 'https://forms.gle/FmesmXuyvgyXxWRM7',
    staffFormUrl: 'https://forms.gle/VaeajE5vsQq19CxG6',
    requirements: [
      'Wajib mengikuti (follow) seluruh akun media sosial resmi DRAEVEN’S sebelum mengirim formulir pendaftaran.',
      'Jalur Trainee hanya tersedia untuk 2 divisi: Vocal atau Rap, serta wajib melampirkan sample suara dan tautan BandLab Room.',
      'Jalur Staff tersedia untuk Divisi 01–06. Khusus Divisi 02 (Produksi Musik) & Divisi 03 (Media Kreatif/Editing) menampilkan unggah sample karya, sedangkan divisi lain langsung menuju wawancara.',
      'Setelah mendaftar jalur Staff, kamu otomatis menerima Kartu Identitas Sementara (1:1) sebagai tanda pengenal wawancara sebelum masuk Grup Base.',
      'Jalur Editor tersedia untuk Poster, Video, Event, CCL, MVL, dan All Rounder serta wajib menyertakan minimal 1 sample karya editan.',
    ],
    selectionStages: [
      '01. THE CALLING & VERIFICATION — Pengisian formulir resmi (Trainee / Staff Divisi 01–06 / Editor), Kartu Identitas Sementara 1:1 untuk Staff, dan akses masuk Grup Base DRAEVEN’S.',
      '02. TRIAL & INTERVIEW — Peninjauan sample & BandLab Room (Trainee/Editor/Staff Divisi 02–03), serta wawancara langsung di grup menggunakan Kartu Identitas Sementara untuk calon Staff.',
      '03. THE AWAKENING & DEBUT — Penetapan resmi sebagai anggota Trainee, Staff / THE COVENANT, atau unit aktif DRAEVEN’S.',
    ],
    rulesUrl: null,
  },

  contacts: {
    primary: {
      department: 'CONTACT PERSON · RECRUITMENT & INFO',
      name: 'Xevian',
      faceClaim: 'Maki (&TEAM)',
      role: 'Contact Person resmi pendaftaran Trainee, Staff / THE COVENANT, dan informasi DRAEVEN’S.',
      whatsappDisplay: '0881036802811',
      whatsappNumber: '62881036802811',
      instagramHandle: '[Username Instagram resmi]',
      instagramUrl: null,
    },
    general: {
      department: 'THE COVENANT · MANAJEMEN',
      name: '[Nama Staf Tambahan — Opsional]',
      role: 'Saluran koordinasi kerja sama dan administrasi arsip.',
      whatsappDisplay: 'Hubungi melalui Xevian (0881036802811)',
      whatsappNumber: '62881036802811',
      instagramHandle: '[Username Instagram resmi]',
      instagramUrl: null,
    },
  },

  socials: [
    {
      id: 'tiktok',
      platform: 'TikTok',
      handle: '@draevens_entertainment',
      description: 'Teaser video, showcase cover RVN, dan update harian unit.',
      url: 'https://www.tiktok.com/@draevens_entertainment',
    },
    {
      id: 'youtube',
      platform: 'YouTube',
      handle: '@DRAEVENS_ENT',
      description: 'Rilis penuh video MVL, Color Coded Lyrics (CCL), dan debut proyek.',
      url: 'https://www.youtube.com/@DRAEVENS_ENT',
    },
    {
      id: 'whatsapp-channel',
      platform: 'Channel WhatsApp',
      handle: "DRAEVEN'S Official Channel",
      description: 'Saluran pengumuman resmi audisi, jadwal misi, dan info agensi.',
      url: 'https://whatsapp.com/channel/0029Vb9VnBr7IUYRmXsjGy3D',
    },
  ],

  organization: [
    {
      id: 'sovereign',
      title: 'THE SOVEREIGN',
      roleDescription:
        'Pendiri dan pemegang keputusan utama yang menjaga arah visi, struktur dunia, serta keputusan strategis tertinggi di DRAEVEN’S.',
      classification: 'APEX AUTHORITY',
      slots: [
        {
          alias: '[Nama / Alias Pendiri — Diisi Administrator]',
          assignment: 'Founder & Creative Director',
          isPlaceholder: true,
        },
      ],
    },
    {
      id: 'covenant',
      title: 'THE COVENANT',
      roleDescription:
        'Tim manajemen dan staf yang menjalankan kegiatan operasional agensi, koordinasi jadwal, evaluasi trainee, serta manajemen proyek.',
      classification: 'INTERNAL COUNCIL',
      slots: [
        {
          alias: 'Xevian (FC: Maki &TEAM)',
          assignment: 'Contact Person & Recruitment Coordinator',
          isPlaceholder: false,
        },
        {
          alias: '[Slot Staf Baru — Terbuka via Google Form Staff]',
          assignment: 'Management / Evaluator / Creative',
          isPlaceholder: true,
        },
      ],
    },
    {
      id: 'discovered',
      title: 'THE DISCOVERED',
      roleDescription:
        'Anggota yang telah diterima melalui proses pendaftaran dan seleksi untuk menjalani pelatihan serta misi di DRAEVEN.',
      classification: 'INITIATE ARCHIVE',
      slots: [
        {
          alias: '[Daftar Trainee — Terbuka via Google Form Trainee]',
          assignment: 'Batch Pembukaan · Menunggu Seleksi',
          isPlaceholder: true,
        },
      ],
    },
    {
      id: 'awakened',
      title: 'THE AWAKENED',
      roleDescription:
        'Performer terpilih yang telah menyelesaikan tahapan evaluasi dan resmi tergabung dalam unit atau grup debut DRAEVEN’S.',
      classification: 'ACTIVE ROSTER',
      slots: [
        {
          alias: '[Daftar Performer Resmi — Belum Diumumkan]',
          assignment: 'Menunggu Fase THE AWAKENING',
          isPlaceholder: true,
        },
      ],
    },
    {
      id: 'chroniclers',
      title: 'THE CHRONICLERS',
      roleDescription:
        'Tim dokumentasi, pengumuman, arsip, serta pengelola timeline yang mencatat setiap perkembangan cerita dan pencapaian agensi.',
      classification: 'ARCHIVE KEEPERS',
      slots: [
        {
          alias: '[Nama / Alias Chronicler — Diisi Administrator]',
          assignment: 'Lore & Archival Documentation',
          isPlaceholder: true,
        },
      ],
    },
  ],

  groups: [],

  announcements: [
    {
      id: 'ann-recruitment',
      category: 'Recruitment',
      title: 'Pendaftaran Resmi Trainee & Staff / THE COVENANT Dibuka',
      dateLabel: 'Status: OPEN',
      summary:
        'Formulir Google Form resmi untuk calon Trainee dan calon Staff / THE COVENANT telah tersedia pada halaman Pendaftaran. Hubungi Xevian (0881036802811) bila ada pertanyaan.',
      isPlaceholderExample: false,
    },
    {
      id: 'ann-audition',
      category: 'Audition',
      title: '[Contoh Placeholder] Panduan Teknis Pengumpulan Rekaman RVN',
      dateLabel: 'Tanggal Belum Ditetapkan · Placeholder',
      summary:
        'Format contoh untuk ketentuan teknis audisi vokal, rap, maupun performa. Detail durasi dan lagu wajib akan diumumkan saat audisi berlangsung.',
      isPlaceholderExample: true,
    },
    {
      id: 'ann-mission',
      category: 'Trainee mission',
      title: '[Contoh Placeholder] Penugasan Eksplorasi Perdana — THE HOLLOW Trial',
      dateLabel: 'Tanggal Belum Ditetapkan · Placeholder',
      summary:
        'Format contoh untuk pengumuman misi trainee yang menguji ketepatan harmoni, penguasaan konsep, dan kerja sama antaranggota.',
      isPlaceholderExample: true,
    },
    {
      id: 'ann-debut',
      category: 'Group debut',
      title: '[Contoh Placeholder] Pengumuman Segel Terbuka — Unit Debut Pertama',
      dateLabel: 'Tanggal Belum Ditetapkan · Placeholder',
      summary:
        'Format contoh untuk informasi pengenalan nama grup, susunan anggota THE AWAKENED, serta jadwal rilis proyek debut perdana.',
      isPlaceholderExample: true,
    },
  ],

  chronicles: [
    {
      id: 'chr-01',
      periodLabel: 'Fase Pembukaan',
      title: 'Pembukaan Portal & Pendaftaran Angkatan Pertama',
      description:
        'DRAEVEN’S ENTERTAINMENT membuka jalur pendaftaran Trainee dan Staff / THE COVENANT melalui Google Form resmi.',
      isPlaceholderExample: false,
    },
    {
      id: 'chr-02',
      periodLabel: 'Fase Mendatang · Placeholder',
      title: 'Penetapan THE DISCOVERED & THE AWAKENED',
      description:
        'Slot kronik untuk mendokumentasikan hasil seleksi perdana, misi trainee, serta debut unit resmi agensi.',
      isPlaceholderExample: true,
    },
  ],
};
