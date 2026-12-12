import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  AuditionApplicationRecord,
  AuditionStatus,
  JudgeEvaluationRecord,
  JudgeRecommendation,
  MemberRole,
  OfficialMemberEntryRecord,
  OfficialRoleGroup,
} from '../firebase/chronicleService';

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
  reviewing: 'TAHAP TRIAL',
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

function createLandscapeDoc(reportTitle: string, summaryLine: string): jsPDF {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  // Page 1 header banner (297mm wide x 210mm tall)
  doc.setFillColor(13, 27, 20); // #0D1B14 obsidian emerald
  doc.rect(0, 0, 297, 24, 'F');

  doc.setFillColor(42, 122, 83); // #2A7A53 emerald accent rule
  doc.rect(0, 24, 297, 1.2, 'F');

  doc.setTextColor(110, 231, 183); // #6EE7B7
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text("DRAEVEN'S ENTERTAINMENT  ·  THE WORLD BENEATH", 12, 8.5);

  doc.setTextColor(242, 246, 243);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(reportTitle, 12, 16.5);

  const printedAt = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());

  doc.setTextColor(191, 200, 193);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`Dicetak: ${printedAt}`, 285, 16.5, { align: 'right' });

  // Compact summary strip
  doc.setFillColor(242, 246, 244);
  doc.rect(12, 28, 273, 8.5, 'F');
  doc.setDrawColor(203, 213, 207);
  doc.rect(12, 28, 273, 8.5, 'S');

  doc.setTextColor(22, 46, 34);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.text(summaryLine, 15, 33.5);

  return doc;
}

function finalizePages(doc: jsPDF, runningHeaderTitle: string): void {
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);

    if (i > 1) {
      doc.setFillColor(13, 27, 20);
      doc.rect(0, 0, 297, 12, 'F');
      doc.setFillColor(42, 122, 83);
      doc.rect(0, 12, 297, 0.8, 'F');
      doc.setTextColor(242, 246, 243);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text(`DRAEVEN'S ENTERTAINMENT  —  ${runningHeaderTitle}`, 12, 8);
    }

    doc.setDrawColor(210, 218, 213);
    doc.line(12, 198, 285, 198);
    doc.setTextColor(105, 118, 110);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(
      "Dokumen Resmi Manajemen DRAEVEN'S ENTERTAINMENT · Bersifat Rahasia Internal",
      12,
      203
    );
    doc.text(`Halaman ${i} dari ${pageCount}`, 285, 203, { align: 'right' });
  }
}

export function exportRegistrationRecapPdf(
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

  const total = ordered.length;
  const accepted = ordered.filter((a) => a.status === 'accepted').length;
  const reviewing = ordered.filter((a) => a.status === 'reviewing').length;
  const pending = ordered.filter((a) => a.status === 'pending').length;
  const rejected = ordered.filter((a) => a.status === 'rejected').length;

  const summary = `Total Pendaftar: ${total}   |   Lolos: ${accepted}   |   Tahap Trial: ${reviewing}   |   Menunggu: ${pending}   |   Tidak Lolos: ${rejected}`;
  const doc = createLandscapeDoc('Rekapan Lengkap Pendaftaran Audisi', summary);

  const body = ordered.map((app, idx) => {
    const isTrainee = app.applicantTrack === 'trainee';
    const evals = isTrainee ? evalsByOwner[app.ownerId] || [] : [];

    let judgeBlock = isTrainee ? 'Belum dinilai juri' : 'Non-Trainee (Wawancara / Karya)';
    if (isTrainee && evals.length > 0) {
      const avg =
        evals.reduce((sum, item) => sum + Number(item.averageScore || 0), 0) / evals.length;
      const lines = evals.map(
        (ev) =>
          `- ${ev.judgeName}: ${ev.averageScore} (${REC_TEXT[ev.recommendation] || ev.recommendation})`
      );
      judgeBlock = [`Rata-rata: ${avg.toFixed(1)} / 100`, ...lines].join('\n');
    }

    const identityLines = [
      app.realName,
      app.attachedCallName ? `Chronicle: ${app.attachedCallName}` : 'Chronicle: -',
      `Line: ${app.birthLine || '-'}${app.faceClaim ? ` | FC: ${app.faceClaim}` : ''}`,
    ].join('\n');

    const trackLines = [
      app.applicantTrack.toUpperCase(),
      app.divisionChoice || '-',
      formatDateShort(app.createdAtMs),
    ].join('\n');

    const contactLines = [
      `Kontak: ${app.contactHandle || '-'}`,
      `Email: ${app.applicantEmail || '-'}`,
      app.followerAccounts ? `Follow: ${app.followerAccounts}` : 'Follow: -',
    ].join('\n');

    const sampleStatus =
      app.applicantTrack === 'staff'
        ? 'Wawancara (Tanpa Sample)'
        : app.hasSubmittedSample
        ? 'Sudah Mengirim Sample'
        : 'Belum Mengirim Sample';

    const sampleLines = [
      sampleStatus,
      app.vocalSampleNote ? `Judul: ${app.vocalSampleNote}` : '',
      app.bandlabRoomUrl ? `BandLab: ${app.bandlabRoomUrl}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const statusLines = [
      PASS_STATUS_TEXT[app.status] || app.status.toUpperCase(),
      `Peran: ${ROLE_TEXT[app.assignedRole] || app.assignedRole}`,
    ].join('\n');

    return [
      String(idx + 1),
      identityLines,
      trackLines,
      contactLines,
      sampleLines || '-',
      judgeBlock,
      statusLines,
      app.adminNote || '-',
    ];
  });

  autoTable(doc, {
    startY: 40,
    margin: { top: 16, right: 12, bottom: 16, left: 12 },
    tableWidth: 273,
    head: [
      [
        'No',
        'Kandidat & Identitas',
        'Jalur & Divisi',
        'Kontak & Akun',
        'Sample & BandLab',
        'Penilaian Coach / Juri',
        'Status & Peran',
        'Catatan Admin',
      ],
    ],
    body: body.length
      ? body
      : [['-', 'Belum ada data pendaftaran audisi.', '', '', '', '', '', '']],
    styles: {
      font: 'helvetica',
      fontSize: 7.4,
      cellPadding: { top: 2.5, right: 2.2, bottom: 2.5, left: 2.2 },
      textColor: [24, 34, 29],
      lineColor: [208, 217, 212],
      lineWidth: 0.2,
      overflow: 'linebreak',
      valign: 'top',
    },
    headStyles: {
      fillColor: [16, 37, 27],
      textColor: [242, 246, 243],
      fontStyle: 'bold',
      fontSize: 7.5,
      halign: 'left',
      valign: 'middle',
    },
    alternateRowStyles: {
      fillColor: [244, 248, 246],
    },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 42 },
      2: { cellWidth: 28 },
      3: { cellWidth: 44 },
      4: { cellWidth: 38 },
      5: { cellWidth: 42 },
      6: { cellWidth: 26, fontStyle: 'bold' },
      7: { cellWidth: 44 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 6) {
        const text = String(data.cell.raw || '');
        if (text.includes('LOLOS (DITERIMA)')) {
          data.cell.styles.textColor = [20, 108, 67];
        } else if (text.includes('TAHAP TRIAL')) {
          data.cell.styles.textColor = [161, 98, 7];
        } else if (text.includes('TIDAK LOLOS')) {
          data.cell.styles.textColor = [185, 28, 28];
        }
      }
    },
  });

  finalizePages(doc, 'Rekapan Lengkap Pendaftaran Audisi');
  const dateTag = new Date().toISOString().slice(0, 10);
  doc.save(`draeven-rekapan-pendaftaran-${dateTag}.pdf`);
}

export function exportCandidateBookPdf(
  applications: AuditionApplicationRecord[],
  judgeEvals: JudgeEvaluationRecord[] = []
): void {
  const candidates = applications.filter(
    (app) => app.status === 'pending' || app.status === 'reviewing'
  );
  const evalsByOwner: Record<string, JudgeEvaluationRecord[]> = {};
  for (const ev of judgeEvals) {
    if (!evalsByOwner[ev.applicantOwnerId]) evalsByOwner[ev.applicantOwnerId] = [];
    evalsByOwner[ev.applicantOwnerId].push(ev);
  }

  const ordered = [...candidates].sort((a, b) => {
    const trackOrder = { trainee: 0, staff: 1, editor: 2 };
    const diff = trackOrder[a.applicantTrack] - trackOrder[b.applicantTrack];
    if (diff !== 0) return diff;
    return a.createdAtMs - b.createdAtMs;
  });

  const traineeCount = ordered.filter((a) => a.applicantTrack === 'trainee').length;
  const staffCount = ordered.filter((a) => a.applicantTrack === 'staff').length;
  const editorCount = ordered.filter((a) => a.applicantTrack === 'editor').length;

  const summary = `Total Calon Aktif: ${ordered.length}   |   Calon Trainee: ${traineeCount}   |   Calon Staff: ${staffCount}   |   Calon Editor: ${editorCount}`;
  const doc = createLandscapeDoc('Buku Data Calon Audisi (Menunggu & Trial)', summary);

  const body = ordered.map((app, idx) => {
    const isTrainee = app.applicantTrack === 'trainee';
    const evals = isTrainee ? evalsByOwner[app.ownerId] || [] : [];
    const evalText =
      isTrainee && evals.length > 0
        ? evals
            .map(
              (ev) =>
                `${ev.judgeName}: ${ev.averageScore} (${REC_TEXT[ev.recommendation] || ev.recommendation})`
            )
            .join('\n')
        : isTrainee
        ? 'Belum ada nilai juri'
        : '-';

    return [
      String(idx + 1),
      [
        app.realName,
        app.attachedCallName ? `Chronicle: ${app.attachedCallName}` : '',
        `Line: ${app.birthLine || '-'}${app.faceClaim ? ` | FC: ${app.faceClaim}` : ''}`,
      ]
        .filter(Boolean)
        .join('\n'),
      [
        app.applicantTrack === 'trainee'
          ? 'Calon Trainee'
          : `Calon ${app.applicantTrack.toUpperCase()}`,
        app.divisionChoice || '-',
        formatDateShort(app.createdAtMs),
      ].join('\n'),
      [`Kontak: ${app.contactHandle || '-'}`, `Email: ${app.applicantEmail || '-'}`].join('\n'),
      [
        app.applicantTrack === 'staff'
          ? 'Wawancara (Tanpa Sample)'
          : app.hasSubmittedSample
          ? 'Sudah Mengirim Sample'
          : 'Belum Mengirim Sample',
        app.bandlabRoomUrl ? `BandLab: ${app.bandlabRoomUrl}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
      evalText,
      app.status === 'reviewing' ? 'TAHAP TRIAL / EVALUASI' : 'MENUNGGU TINJAUAN',
    ];
  });

  autoTable(doc, {
    startY: 40,
    margin: { top: 16, right: 12, bottom: 16, left: 12 },
    tableWidth: 273,
    head: [
      [
        'No',
        'Identitas Calon',
        'Kategori & Divisi',
        'Kontak & Email',
        'Status Sample & BandLab',
        'Penilaian Juri',
        'Status Tahap',
      ],
    ],
    body: body.length
      ? body
      : [['-', 'Tidak ada calon audisi yang sedang menunggu atau dalam tahap trial.', '', '', '', '', '']],
    styles: {
      font: 'helvetica',
      fontSize: 7.6,
      cellPadding: { top: 2.6, right: 2.4, bottom: 2.6, left: 2.4 },
      textColor: [24, 34, 29],
      lineColor: [208, 217, 212],
      lineWidth: 0.2,
      overflow: 'linebreak',
      valign: 'top',
    },
    headStyles: {
      fillColor: [16, 37, 27],
      textColor: [242, 246, 243],
      fontStyle: 'bold',
      fontSize: 7.6,
    },
    alternateRowStyles: {
      fillColor: [244, 248, 246],
    },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 48 },
      2: { cellWidth: 34 },
      3: { cellWidth: 48 },
      4: { cellWidth: 54 },
      5: { cellWidth: 48 },
      6: { cellWidth: 32, fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 6) {
        const text = String(data.cell.raw || '');
        if (text.includes('TRIAL')) {
          data.cell.styles.textColor = [161, 98, 7];
        }
      }
    },
  });

  finalizePages(doc, 'Buku Data Calon Audisi');
  const dateTag = new Date().toISOString().slice(0, 10);
  doc.save(`draeven-buku-data-calon-${dateTag}.pdf`);
}

export function exportOfficialDataBookPdf(
  entries: OfficialMemberEntryRecord[],
  filenameSuffix = 'semua',
  filterDisplayLabel = 'Semua Kategori'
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

  const idolCount = ordered.filter((m) => m.roleGroup === 'idol').length;
  const petinggiCount = ordered.filter((m) => m.roleGroup === 'petinggi').length;
  const staffCount = ordered.filter((m) => m.roleGroup === 'staff').length;
  const traineeCount = ordered.filter((m) => m.roleGroup === 'trainee').length;

  const summary = `Filter: ${filterDisplayLabel} (${ordered.length} Anggota)   |   Idol: ${idolCount}   |   Petinggi: ${petinggiCount}   |   Staff Tetap: ${staffCount}   |   Trainee: ${traineeCount}`;
  const doc = createLandscapeDoc('Buku Data Anggota Tetap DRAEVEN\'S', summary);

  const body = ordered.map((item, idx) => [
    String(idx + 1),
    OFFICIAL_GROUP_TEXT[item.roleGroup] || item.roleGroup,
    [
      item.realName,
      item.callName ? `Chronicle: ${item.callName}` : '',
      `Line: ${item.birthLine || '-'}${item.faceClaim ? ` | FC: ${item.faceClaim}` : ''}`,
    ]
      .filter(Boolean)
      .join('\n'),
    item.divisionOrPosition || '-',
    [
      item.unitName ? `Unit: ${item.unitName}` : 'Unit: -',
      item.genText ? `Gen: ${item.genText}` : 'Gen: -',
    ].join('\n'),
    [`Kontak: ${item.contactHandle || '-'}`, `Email: ${item.applicantEmail || '-'}`].join('\n'),
    item.joinedAtLabel || '-',
    item.notes || '-',
  ]);

  autoTable(doc, {
    startY: 40,
    margin: { top: 16, right: 12, bottom: 16, left: 12 },
    tableWidth: 273,
    head: [
      [
        'No',
        'Kategori Anggota',
        'Nama & Identitas',
        'Divisi / Posisi',
        'Unit & Gen',
        'Kontak & Email',
        'Tgl Gabung',
        'Catatan Manajemen',
      ],
    ],
    body: body.length
      ? body
      : [['-', 'Belum ada data anggota tetap pada kategori ini.', '', '', '', '', '', '']],
    styles: {
      font: 'helvetica',
      fontSize: 7.5,
      cellPadding: { top: 2.6, right: 2.3, bottom: 2.6, left: 2.3 },
      textColor: [24, 34, 29],
      lineColor: [208, 217, 212],
      lineWidth: 0.2,
      overflow: 'linebreak',
      valign: 'top',
    },
    headStyles: {
      fillColor: [16, 37, 27],
      textColor: [242, 246, 243],
      fontStyle: 'bold',
      fontSize: 7.6,
    },
    alternateRowStyles: {
      fillColor: [244, 248, 246],
    },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 30, fontStyle: 'bold' },
      2: { cellWidth: 46 },
      3: { cellWidth: 38 },
      4: { cellWidth: 34 },
      5: { cellWidth: 46 },
      6: { cellWidth: 24 },
      7: { cellWidth: 46 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 1) {
        const text = String(data.cell.raw || '');
        if (text.includes('Idol')) {
          data.cell.styles.textColor = [20, 108, 67];
        } else if (text.includes('Petinggi')) {
          data.cell.styles.textColor = [161, 98, 7];
        }
      }
    },
  });

  finalizePages(doc, 'Buku Data Anggota Tetap');
  const dateTag = new Date().toISOString().slice(0, 10);
  doc.save(`draeven-buku-data-tetap-${filenameSuffix}-${dateTag}.pdf`);
}
