import type {
  AuditionApplicationRecord,
  AuditionStatus,
  JudgeEvaluationRecord,
  JudgeRecommendation,
  MemberRole,
  OfficialMemberEntryRecord,
  OfficialRoleGroup,
} from '../firebase/chronicleService';

type CsvCell = string | number | boolean | null | undefined;

function escapeCsvCell(value: CsvCell): string {
  if (value === null || value === undefined) return '""';
  const raw = String(value).replace(/\r?\n/g, ' ');
  return `"${raw.replace(/"/g, '""')}"`;
}

export function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: CsvCell[][]
): void {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  const csvContent = `\uFEFF${[headerLine, ...bodyLines].join('\r\n')}`;

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatDateShort(ms: number): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '-';
  }
}

const PASS_STATUS_TEXT: Record<AuditionStatus, string> = {
  accepted: 'LOLOS (DITERIMA)',
  reviewing: 'TAHAP TRIAL / EVALUASI',
  pending: 'MENUNGGU TINJAUAN',
  rejected: 'TIDAK LOLOS',
  inactive: 'NONAKTIF',
};

const ROLE_TEXT: Record<MemberRole, string> = {
  audition: 'Calon Audisi',
  trainee: 'Trainee',
  idol: 'Idol',
  staff: 'Staff',
  petinggi: 'Petinggi',
};

const REC_TEXT: Record<JudgeRecommendation, string> = {
  lolos: 'Layak Lolos',
  pertimbangkan: 'Perlu Trial',
  belum: 'Belum Layak',
};

const OFFICIAL_GROUP_TEXT: Record<OfficialRoleGroup, string> = {
  idol: 'Idol (THE AWAKENED)',
  petinggi: 'Petinggi (THE SOVEREIGN)',
  staff: 'Staff Tetap (THE COVENANT)',
  trainee: 'Trainee Resmi (THE DISCOVERED)',
};

export function exportRegistrationRecapCsv(
  applications: AuditionApplicationRecord[],
  judgeEvals: JudgeEvaluationRecord[]
): void {
  const evalsByOwner: Record<string, JudgeEvaluationRecord[]> = {};
  for (const ev of judgeEvals) {
    if (!evalsByOwner[ev.applicantOwnerId]) evalsByOwner[ev.applicantOwnerId] = [];
    evalsByOwner[ev.applicantOwnerId].push(ev);
  }

  const ordered = [...applications].sort((a, b) => {
    const trackOrder = { trainee: 0, staff: 1, editor: 2 };
    const diff = trackOrder[a.applicantTrack] - trackOrder[b.applicantTrack];
    if (diff !== 0) return diff;
    return a.createdAtMs - b.createdAtMs;
  });

  const headers = [
    'No',
    'Tanggal Daftar',
    'Jalur',
    'Divisi / Posisi',
    'Nama Panggilan / Panggung',
    'Nama Fantasi Chronicle',
    'Dominion',
    'Birth Line',
    'Email',
    'Kontak HP / WA / IG',
    'Face Claim',
    'Akun Follow Medsos',
    'Link BandLab Room',
    'Status Pengiriman Sample',
    'Judul / Catatan Sample',
    'Rincian Nilai Coach / Juri (Trainee)',
    'Rata-Rata Nilai Trainee',
    'Rekomendasi Juri',
    'Status Seleksi',
    'Status Kelulusan',
    'Peran Resmi',
    'Catatan Admin',
  ];

  const rows: CsvCell[][] = ordered.map((app, index) => {
    const isTrainee = app.applicantTrack === 'trainee';
    const evals = isTrainee ? evalsByOwner[app.ownerId] || [] : [];

    let scoreBreakdown = isTrainee ? 'Belum dinilai juri' : '-';
    let averageScoreText = '-';
    let recSummary = '-';

    if (isTrainee && evals.length > 0) {
      const avg =
        evals.reduce((sum, item) => sum + Number(item.averageScore || 0), 0) / evals.length;
      averageScoreText = `${avg.toFixed(1)} / 100`;
      scoreBreakdown = evals
        .map(
          (ev) =>
            `${ev.judgeName}: ${ev.averageScore} (Teknik ${ev.techniqueScore}, Pitch ${ev.rhythmPitchScore}, Ekspresi ${ev.expressionScore})`
        )
        .join(' | ');
      recSummary = evals
        .map((ev) => `${ev.judgeName}: ${REC_TEXT[ev.recommendation] || ev.recommendation}`)
        .join(' | ');
    }

    const sampleStatus =
      app.applicantTrack === 'staff'
        ? 'Tidak Wajib Sample (Wawancara)'
        : app.hasSubmittedSample
        ? 'Sudah Mengirim Sample'
        : 'Belum Mengirim Sample';

    return [
      index + 1,
      formatDateShort(app.createdAtMs),
      app.applicantTrack.toUpperCase(),
      app.divisionChoice || '-',
      app.realName,
      app.attachedCallName || '-',
      app.attachedDominion || '-',
      app.birthLine,
      app.applicantEmail,
      app.contactHandle,
      app.faceClaim || '-',
      app.followerAccounts || '-',
      app.bandlabRoomUrl || '-',
      sampleStatus,
      app.vocalSampleNote || '-',
      scoreBreakdown,
      averageScoreText,
      recSummary,
      app.status.toUpperCase(),
      PASS_STATUS_TEXT[app.status] || app.status,
      ROLE_TEXT[app.assignedRole] || app.assignedRole,
      app.adminNote || '-',
    ];
  });

  const dateTag = new Date().toISOString().slice(0, 10);
  downloadCsvFile(`draeven-rekapan-pendaftaran-${dateTag}.csv`, headers, rows);
}

export function exportCandidateBookCsv(applications: AuditionApplicationRecord[]): void {
  const candidates = applications.filter(
    (app) => app.status === 'pending' || app.status === 'reviewing'
  );
  const ordered = [...candidates].sort((a, b) => {
    const trackOrder = { trainee: 0, staff: 1, editor: 2 };
    const diff = trackOrder[a.applicantTrack] - trackOrder[b.applicantTrack];
    if (diff !== 0) return diff;
    return a.createdAtMs - b.createdAtMs;
  });

  const headers = [
    'No',
    'Kategori Calon',
    'Divisi / Posisi',
    'Nama Panggilan / Panggung',
    'Nama Fantasi Chronicle',
    'Birth Line',
    'Face Claim',
    'Email',
    'Kontak HP / WA',
    'Status Sample',
    'Link BandLab',
    'Status Tahap',
    'Tanggal Daftar',
  ];

  const rows: CsvCell[][] = ordered.map((app, index) => [
    index + 1,
    app.applicantTrack === 'trainee' ? 'Calon Trainee' : `Calon ${app.applicantTrack.toUpperCase()}`,
    app.divisionChoice || '-',
    app.realName,
    app.attachedCallName || '-',
    app.birthLine,
    app.faceClaim || '-',
    app.applicantEmail,
    app.contactHandle,
    app.applicantTrack === 'staff'
      ? 'Wawancara (Tanpa Sample)'
      : app.hasSubmittedSample
      ? 'Sudah Mengirim Sample'
      : 'Belum Mengirim Sample',
    app.bandlabRoomUrl || '-',
    app.status === 'reviewing' ? 'Tahap Trial / Evaluasi' : 'Menunggu Tinjauan',
    formatDateShort(app.createdAtMs),
  ]);

  const dateTag = new Date().toISOString().slice(0, 10);
  downloadCsvFile(`draeven-buku-data-calon-${dateTag}.csv`, headers, rows);
}

export function exportOfficialDataBookCsv(
  entries: OfficialMemberEntryRecord[],
  filenameSuffix = 'semua'
): void {
  const ordered = [...entries].sort((a, b) => {
    const roleOrder: Record<OfficialRoleGroup, number> = {
      petinggi: 0,
      idol: 1,
      staff: 2,
      trainee: 3,
    };
    const diff = roleOrder[a.roleGroup] - roleOrder[b.roleGroup];
    if (diff !== 0) return diff;
    return a.realName.localeCompare(b.realName, 'id');
  });

  const headers = [
    'No',
    'Kategori Anggota',
    'Nama Panggilan / Panggung',
    'Nama Fantasi Chronicle',
    'Divisi / Posisi',
    'Unit / Grup',
    'Gen',
    'Birth Line',
    'Face Claim',
    'Kontak HP / WA',
    'Email',
    'Tanggal Bergabung',
    'Catatan Manajemen',
  ];

  const rows: CsvCell[][] = ordered.map((item, index) => [
    index + 1,
    OFFICIAL_GROUP_TEXT[item.roleGroup] || item.roleGroup,
    item.realName,
    item.callName || '-',
    item.divisionOrPosition || '-',
    item.unitName || '-',
    item.genText || '-',
    item.birthLine || '-',
    item.faceClaim || '-',
    item.contactHandle || '-',
    item.applicantEmail || '-',
    item.joinedAtLabel || '-',
    item.notes || '-',
  ]);

  const dateTag = new Date().toISOString().slice(0, 10);
  downloadCsvFile(`draeven-buku-data-tetap-${filenameSuffix}-${dateTag}.csv`, headers, rows);
}
