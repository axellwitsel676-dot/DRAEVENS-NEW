import { DRAEVEN_LOGO_URL } from '../../data/draevenData';
import { parseStaffDivisionChoice, staffDivisionRequiresSample } from '../../data/staffDivisions';

export interface StaffInterviewCardInput {
  ownerId: string;
  realName: string;
  birthLine: string;
  faceClaim?: string;
  divisionChoice: string;
  hasSubmittedSample: boolean;
  attachedCallName?: string;
  createdAtMs?: number;
  photoDataUrl?: string | null;
}

function loadImgSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['—'];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.slice(0, maxLines);
}

export async function renderStaffInterviewCard1to1(
  input: StaffInterviewCardInput
): Promise<string> {
  const SIZE = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia.');

  const parsed = parseStaffDivisionChoice(input.divisionChoice || '');
  const divisionHeader = parsed.division
    ? `${parsed.division.code} — ${parsed.division.shortTitle}`
    : 'DIVISI STAFF DRAEVEN’S';
  const positionTitle = parsed.position || input.divisionChoice || 'Staff Kandidat';
  const needsSample = staffDivisionRequiresSample(input.divisionChoice || '');
  const tempCode = `STF-${(input.ownerId || 'DRAEVEN').slice(0, 6).toUpperCase()}`;

  const regDate = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(input.createdAtMs || Date.now()));

  // Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, SIZE, SIZE);
  bgGrad.addColorStop(0, '#0B1110');
  bgGrad.addColorStop(0.55, '#111A17');
  bgGrad.addColorStop(1, '#0A100E');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Subtle ambient emerald glow top-right
  const glow = ctx.createRadialGradient(880, 180, 20, 880, 180, 520);
  glow.addColorStop(0, 'rgba(92, 214, 156, 0.14)');
  glow.addColorStop(1, 'rgba(12, 17, 16, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Outer card frame
  drawRoundedRect(ctx, 40, 40, SIZE - 80, SIZE - 80, 32);
  ctx.fillStyle = 'rgba(20, 28, 25, 0.92)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(92, 214, 156, 0.35)';
  ctx.stroke();

  // Inner subtle hairline
  drawRoundedRect(ctx, 54, 54, SIZE - 108, SIZE - 108, 24);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.stroke();

  // Top Header Strip
  const logoImg = await loadImgSafe(DRAEVEN_LOGO_URL);
  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(124, 122, 34, 0, Math.PI * 2);
    ctx.clip();
    drawCoverImage(ctx, logoImg, 90, 88, 68, 68);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(124, 122, 34, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(92, 214, 156, 0.55)';
    ctx.stroke();
  }

  ctx.fillStyle = '#5CD69C';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('DRAEVEN’S ENTERTAINMENT', 176, 114);

  ctx.fillStyle = '#9AA8A1';
  ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Kartu Identitas Sementara · Calon Staff (Pre-GC Interview)', 176, 142);

  // Right Top Badge
  drawRoundedRect(ctx, 738, 92, 254, 56, 14);
  ctx.fillStyle = 'rgba(29, 107, 72, 0.35)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(92, 214, 156, 0.55)';
  ctx.stroke();

  ctx.fillStyle = '#5CD69C';
  ctx.font = '700 17px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('INTERVIEW PASS · 1:1', 865, 126);
  ctx.textAlign = 'left';

  // Header divider
  ctx.beginPath();
  ctx.moveTo(86, 184);
  ctx.lineTo(994, 184);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.stroke();

  // Left Portrait Column
  const photoX = 88;
  const photoY = 224;
  const photoW = 336;
  const photoH = 420;

  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 22);
  ctx.fillStyle = '#0C1210';
  ctx.fill();

  const userPhotoImg = input.photoDataUrl ? await loadImgSafe(input.photoDataUrl) : null;
  if (userPhotoImg) {
    ctx.save();
    drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 22);
    ctx.clip();
    drawCoverImage(ctx, userPhotoImg, photoX, photoY, photoW, photoH);
    ctx.restore();
  } else if (logoImg) {
    // Clean centered crest fallback
    ctx.save();
    drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 22);
    ctx.clip();
    const crestGrad = ctx.createRadialGradient(
      photoX + photoW / 2,
      photoY + photoH / 2,
      20,
      photoX + photoW / 2,
      photoY + photoH / 2,
      220
    );
    crestGrad.addColorStop(0, 'rgba(29, 107, 72, 0.32)');
    crestGrad.addColorStop(1, 'rgba(11, 17, 16, 1)');
    ctx.fillStyle = crestGrad;
    ctx.fillRect(photoX, photoY, photoW, photoH);

    ctx.beginPath();
    ctx.arc(photoX + photoW / 2, photoY + photoH / 2 - 18, 92, 0, Math.PI * 2);
    ctx.clip();
    drawCoverImage(
      ctx,
      logoImg,
      photoX + photoW / 2 - 92,
      photoY + photoH / 2 - 110,
      184,
      184
    );
    ctx.restore();

    ctx.fillStyle = '#8A9991';
    ctx.font = '500 15px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CALON STAFF PORTRAIT', photoX + photoW / 2, photoY + photoH - 36);
    ctx.textAlign = 'left';
  }

  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 22);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(92, 214, 156, 0.38)';
  ctx.stroke();

  // Temp Code Card below photo
  drawRoundedRect(ctx, photoX, 668, photoW, 134, 18);
  ctx.fillStyle = '#0E1512';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.stroke();

  ctx.fillStyle = '#8A9991';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText('KODE KANDIDAT SEMENTARA', photoX + 22, 704);

  ctx.fillStyle = '#F1F5F3';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText(tempCode, photoX + 22, 742);

  ctx.fillStyle = '#5CD69C';
  ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`Terdaftar: ${regDate}`, photoX + 22, 778);

  // Right Info Column
  const rx = 462;
  const rw = 530;

  ctx.fillStyle = '#5CD69C';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText('IDENTITAS PELAMAR STAFF', rx, 248);

  // Applicant Name
  ctx.fillStyle = '#F1F5F3';
  ctx.font = '600 54px "Cormorant Garamond", Georgia, serif';
  const nameLines = wrapLines(ctx, input.realName || 'Kandidat Staff', rw, 2);
  let curY = 308;
  for (const line of nameLines) {
    ctx.fillText(line, rx, curY);
    curY += 56;
  }

  if (input.attachedCallName) {
    ctx.fillStyle = '#B7C4BD';
    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Persona Chronicle: ${input.attachedCallName}`, rx, curY - 10);
    curY += 26;
  }

  // Division Box
  const divBoxY = Math.max(390, curY + 6);
  drawRoundedRect(ctx, rx, divBoxY, rw, 114, 18);
  ctx.fillStyle = '#10211B';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(92, 214, 156, 0.42)';
  ctx.stroke();

  ctx.fillStyle = '#5CD69C';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText('DIVISI YANG DILAMAR', rx + 22, divBoxY + 34);

  ctx.fillStyle = '#F1F5F3';
  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(divisionHeader.slice(0, 38), rx + 22, divBoxY + 72);

  // Position Box
  const posBoxY = divBoxY + 132;
  drawRoundedRect(ctx, rx, posBoxY, rw, 108, 18);
  ctx.fillStyle = '#0E1512';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.stroke();

  ctx.fillStyle = '#8A9991';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText('POSISI / JABATAN PILIHAN', rx + 22, posBoxY + 34);

  ctx.fillStyle = '#F1F5F3';
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(positionTitle.slice(0, 34), rx + 22, posBoxY + 74);

  // Line & Face Claim row
  const rowY = posBoxY + 126;
  const halfW = (rw - 16) / 2;

  drawRoundedRect(ctx, rx, rowY, halfW, 96, 16);
  ctx.fillStyle = '#0E1512';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.stroke();

  ctx.fillStyle = '#8A9991';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText('LINE / KELAHIRAN', rx + 18, rowY + 32);
  ctx.fillStyle = '#F1F5F3';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText((input.birthLine || '—').slice(0, 16), rx + 18, rowY + 68);

  drawRoundedRect(ctx, rx + halfW + 16, rowY, halfW, 96, 16);
  ctx.fillStyle = '#0E1512';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.stroke();

  ctx.fillStyle = '#8A9991';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText('FACE CLAIM', rx + halfW + 34, rowY + 32);
  ctx.fillStyle = '#F1F5F3';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText((input.faceClaim || 'Bebas / OC').slice(0, 18), rx + halfW + 34, rowY + 68);

  // Bottom Interview Notice Footer
  drawRoundedRect(ctx, 88, 846, 904, 146, 22);
  ctx.fillStyle = '#0E1714';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(92, 214, 156, 0.3)';
  ctx.stroke();

  const statusTag = needsSample
    ? input.hasSubmittedSample
      ? 'DIVISI DENGAN SAMPLE · SAMPLE TERLAMPIR'
      : 'DIVISI DENGAN SAMPLE · SIAPKAN SAMPLE DI GC'
    : 'JALUR WAWANCARA LANGSUNG · TANPA SAMPLE';

  ctx.fillStyle = '#5CD69C';
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillText(`STATUS SELEKSI: ${statusTag}`, 118, 892);

  ctx.fillStyle = '#DDE5E1';
  ctx.font = '500 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    'Kartu ini bersifat sementara dan wajib ditunjukkan saat sesi wawancara',
    118,
    932
  );
  ctx.fillText('calon Staff di Grup Base (GC) DRAEVEN’S ENTERTAINMENT.', 118, 962);

  return canvas.toDataURL('image/png', 1.0);
}
