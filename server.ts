import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

interface FirebaseAppletConfig {
  projectId?: string;
}

function loadFirebaseProjectId(): string {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as FirebaseAppletConfig;
    if (parsed.projectId && parsed.projectId !== 'remixed-project-id') {
      return parsed.projectId;
    }
  } catch {
    // Fallback if config is missing
  }
  return process.env.GOOGLE_CLOUD_PROJECT || '';
}

const projectId = loadFirebaseProjectId();
const adminApp =
  getApps().length > 0
    ? getApp()
    : initializeApp(projectId ? { projectId } : undefined);
const adminAuth = getAuth(adminApp);

const PRIMARY_ADMIN_EMAIL = 'ekagantengarya@gmail.com';
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB
const UPLOAD_DIR = path.resolve(process.cwd(), '.draeven-uploads', 'samples');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

interface AllowedMediaSpec {
  ext: string;
  canonicalMime: string;
  mediaKind: 'audio' | 'image' | 'video';
}

const MIME_MAP: Record<string, AllowedMediaSpec> = {
  'audio/mpeg': { ext: 'mp3', canonicalMime: 'audio/mpeg', mediaKind: 'audio' },
  'audio/mp3': { ext: 'mp3', canonicalMime: 'audio/mpeg', mediaKind: 'audio' },
  'audio/wav': { ext: 'wav', canonicalMime: 'audio/wav', mediaKind: 'audio' },
  'audio/x-wav': { ext: 'wav', canonicalMime: 'audio/wav', mediaKind: 'audio' },
  'audio/wave': { ext: 'wav', canonicalMime: 'audio/wav', mediaKind: 'audio' },
  'audio/vnd.wave': { ext: 'wav', canonicalMime: 'audio/wav', mediaKind: 'audio' },
  'audio/mp4': { ext: 'm4a', canonicalMime: 'audio/mp4', mediaKind: 'audio' },
  'audio/x-m4a': { ext: 'm4a', canonicalMime: 'audio/mp4', mediaKind: 'audio' },
  'audio/m4a': { ext: 'm4a', canonicalMime: 'audio/mp4', mediaKind: 'audio' },
  'audio/aac': { ext: 'aac', canonicalMime: 'audio/aac', mediaKind: 'audio' },
  'audio/x-aac': { ext: 'aac', canonicalMime: 'audio/aac', mediaKind: 'audio' },
  'audio/ogg': { ext: 'ogg', canonicalMime: 'audio/ogg', mediaKind: 'audio' },
  'audio/opus': { ext: 'ogg', canonicalMime: 'audio/ogg', mediaKind: 'audio' },
  'audio/flac': { ext: 'flac', canonicalMime: 'audio/flac', mediaKind: 'audio' },
  'audio/x-flac': { ext: 'flac', canonicalMime: 'audio/flac', mediaKind: 'audio' },
  'audio/3gpp': { ext: '3gp', canonicalMime: 'audio/3gpp', mediaKind: 'audio' },
  'audio/amr': { ext: 'amr', canonicalMime: 'audio/amr', mediaKind: 'audio' },
  'audio/webm': { ext: 'weba', canonicalMime: 'audio/webm', mediaKind: 'audio' },
  'image/png': { ext: 'png', canonicalMime: 'image/png', mediaKind: 'image' },
  'image/jpeg': { ext: 'jpg', canonicalMime: 'image/jpeg', mediaKind: 'image' },
  'image/jpg': { ext: 'jpg', canonicalMime: 'image/jpeg', mediaKind: 'image' },
  'image/webp': { ext: 'webp', canonicalMime: 'image/webp', mediaKind: 'image' },
  'image/gif': { ext: 'gif', canonicalMime: 'image/gif', mediaKind: 'image' },
  'image/heic': { ext: 'heic', canonicalMime: 'image/heic', mediaKind: 'image' },
  'image/heif': { ext: 'heif', canonicalMime: 'image/heif', mediaKind: 'image' },
  'video/mp4': { ext: 'mp4', canonicalMime: 'video/mp4', mediaKind: 'video' },
  'video/webm': { ext: 'webm', canonicalMime: 'video/webm', mediaKind: 'video' },
  'video/quicktime': { ext: 'mov', canonicalMime: 'video/quicktime', mediaKind: 'video' },
  'video/x-matroska': { ext: 'mkv', canonicalMime: 'video/x-matroska', mediaKind: 'video' },
  'video/3gpp': { ext: '3gp', canonicalMime: 'video/3gpp', mediaKind: 'video' },
};

const EXT_TO_MIME: Record<string, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  flac: 'audio/flac',
  amr: 'audio/amr',
  '3gp': 'audio/3gpp',
  weba: 'audio/webm',
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  heic: 'image/heic',
  heif: 'image/heif',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  mkv: 'video/x-matroska',
};

const SAFE_MEDIA_FILENAME_RE = /^[a-zA-Z0-9_\-]+\.(mp3|wav|m4a|aac|ogg|flac|amr|3gp|weba|png|jpg|webp|gif|heic|heif|mp4|webm|mov|mkv)$/;

async function verifyBearerUser(req: Request) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.uid || decoded.email_verified !== true) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function normalizeMime(rawMime: string | undefined): string {
  if (!rawMime) return '';
  return rawMime.split(';')[0].trim().toLowerCase();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Upload trainee or staff/editor sample file (max 20 MB, authenticated verified Firebase user)
  app.post(
    '/api/samples/upload',
    express.raw({ type: () => true, limit: '22mb' }),
    async (req: Request, res: Response) => {
      const decoded = await verifyBearerUser(req);
      if (!decoded) {
        res.status(401).json({
          error: 'Autentikasi Google terverifikasi diperlukan untuk mengunggah sample.',
        });
        return;
      }

      const rawMime =
        normalizeMime(
          typeof req.headers['x-sample-mime'] === 'string'
            ? req.headers['x-sample-mime']
            : req.headers['content-type']
        );
      const spec = MIME_MAP[rawMime];
      if (!spec) {
        res.status(400).json({
          error:
            'Format file tidak didukung. Gunakan audio (MP3/WAV/M4A/OGG/WEBM), gambar (PNG/JPG/WEBP), atau video (MP4/WEBM/MOV).',
        });
        return;
      }

      const bodyBuffer = req.body;
      if (!Buffer.isBuffer(bodyBuffer) || bodyBuffer.length === 0) {
        res.status(400).json({ error: 'Berkas kosong atau tidak terbaca.' });
        return;
      }

      if (bodyBuffer.length > MAX_UPLOAD_BYTES) {
        res.status(413).json({
          error:
            'Ukuran file melebihi batas 20 MB. Kompres file terlebih dahulu atau tempelkan tautan Google Drive / TikTok.',
        });
        return;
      }

      const randomId = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
      const filename = `smp_${Date.now()}_${randomId}.${spec.ext}`;
      const targetPath = path.resolve(UPLOAD_DIR, filename);
      const metaPath = path.resolve(UPLOAD_DIR, `${filename}.meta.json`);

      if (
        !targetPath.startsWith(UPLOAD_DIR + path.sep) ||
        !metaPath.startsWith(UPLOAD_DIR + path.sep)
      ) {
        res.status(400).json({ error: 'Jalur penyimpanan tidak valid.' });
        return;
      }

      await fs.promises.writeFile(targetPath, bodyBuffer);
      await fs.promises.writeFile(
        metaPath,
        JSON.stringify({
          ownerId: decoded.uid,
          mimeType: spec.canonicalMime,
          bytes: bodyBuffer.length,
          createdAt: Date.now(),
        }),
        'utf8'
      );

      res.status(201).json({
        mediaUrl: `/api/samples/media/${filename}`,
        mimeType: spec.canonicalMime,
        mediaKind: spec.mediaKind,
        bytes: bodyBuffer.length,
      });
    }
  );

  // Stream uploaded sample media safely with HTTP Range support & nosniff header
  app.get('/api/samples/media/:filename', async (req: Request, res: Response) => {
    const filename = String(req.params.filename || '');
    if (!SAFE_MEDIA_FILENAME_RE.test(filename)) {
      res.status(400).json({ error: 'Nama file tidak valid.' });
      return;
    }

    const resolvedPath = path.resolve(UPLOAD_DIR, filename);
    if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(403).json({ error: 'Akses ditolak.' });
      return;
    }

    try {
      await fs.promises.access(resolvedPath, fs.constants.R_OK);
    } catch {
      res.status(404).json({ error: 'Media tidak ditemukan.' });
      return;
    }

    const ext = filename.split('.').pop()?.toLowerCase() || '';
    const mimeType = EXT_TO_MIME[ext] || 'application/octet-stream';
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(resolvedPath);
  });

  // Delete uploaded media file owned by caller (or primary admin)
  app.delete('/api/samples/media/:filename', async (req: Request, res: Response) => {
    const decoded = await verifyBearerUser(req);
    if (!decoded) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const filename = String(req.params.filename || '');
    if (!SAFE_MEDIA_FILENAME_RE.test(filename)) {
      res.status(400).json({ error: 'Nama file tidak valid.' });
      return;
    }

    const resolvedPath = path.resolve(UPLOAD_DIR, filename);
    const metaPath = path.resolve(UPLOAD_DIR, `${filename}.meta.json`);
    if (
      !resolvedPath.startsWith(UPLOAD_DIR + path.sep) ||
      !metaPath.startsWith(UPLOAD_DIR + path.sep)
    ) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    try {
      const metaRaw = await fs.promises.readFile(metaPath, 'utf8');
      const meta = JSON.parse(metaRaw) as { ownerId?: string };
      const isPrimaryAdmin =
        typeof decoded.email === 'string' &&
        decoded.email.toLowerCase() === PRIMARY_ADMIN_EMAIL;
      if (meta.ownerId !== decoded.uid && !isPrimaryAdmin) {
        res.status(403).json({ error: 'Tidak memiliki izin menghapus berkas ini.' });
        return;
      }
    } catch {
      // If meta file missing, allow delete only for primary admin
      const isPrimaryAdmin =
        typeof decoded.email === 'string' &&
        decoded.email.toLowerCase() === PRIMARY_ADMIN_EMAIL;
      if (!isPrimaryAdmin) {
        res.status(404).json({ error: 'Metadata berkas tidak ditemukan.' });
        return;
      }
    }

    await Promise.allSettled([
      fs.promises.unlink(resolvedPath),
      fs.promises.unlink(metaPath),
    ]);
    res.json({ deleted: true });
  });

  // Reject unknown API routes as JSON instead of HTML
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (isProd && fs.existsSync(path.join(distDir, 'index.html'))) {
    app.use(express.static(distDir, { index: false }));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`DRAEVEN server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
