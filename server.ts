import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

function resolveFirebaseConfigPath(): string {
  const candidates = [
    path.resolve(__dirname, 'firebase-applet-config.json'),
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(__dirname, '../firebase-applet-config.json'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error(
    'Unable to locate firebase-applet-config.json on the server.'
  );
}

import { cert } from 'firebase-admin/app';

const configPath = resolveFirebaseConfigPath();
const firebaseConfig = JSON.parse(
  fs.readFileSync(configPath, 'utf8')
) as FirebaseAppletConfig;

if (
  !firebaseConfig.projectId ||
  firebaseConfig.projectId === 'remixed-project-id'
) {
  throw new Error(
    'firebase-applet-config.json is missing a valid Firebase projectId.'
  );
}

function getAdminAppOptions() {
  const rawServiceAccount = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (rawServiceAccount) {
    try {
      const parsedAccount = JSON.parse(rawServiceAccount);
      return {
        credential: cert(parsedAccount),
        projectId: firebaseConfig.projectId,
      };
    } catch (err) {
      console.warn(
        'Failed to parse FIREBASE_SERVICE_ACCOUNT_JSON, falling back to default credentials:',
        err
      );
    }
  }
  return { projectId: firebaseConfig.projectId };
}

const adminApp = getApps().length
  ? getApp()
  : initializeApp(getAdminAppOptions());
const adminAuth = getAuth(adminApp);

const PRIMARY_ADMIN_EMAIL = 'tumwekwasejoshua1@gmail.com';
const SUPPORTED_FOLDERS = new Set([
  'projects/cover',
  'projects/gallery',
  'teamLeaders',
  'teamMembers',
  'siteVisuals',
]);
const SUPPORTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const SAFE_ENTITY_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const SAFE_CLOUDINARY_PUBLIC_ID_PATTERN =
  /^innovation-forge\/(projects|teamLeaders|teamMembers|siteVisuals)\/[a-zA-Z0-9_/-]+$/;

interface VerifiedAdminContext {
  uid: string;
  email: string;
}

interface AuthenticatedAdminRequest extends Request {
  verifiedAdmin?: VerifiedAdminContext;
}

function stripEnvQuotes(val: string | undefined): string {
  const trimmed = (val || '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function parseCloudinaryUrl(rawUrl: string): {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
} | null {
  const cleaned = stripEnvQuotes(rawUrl);
  if (!cleaned) return null;
  const match = cleaned.match(/^cloudinary:\/\/([^:\s]+):([^@\s]+)@([^\s/?#]+)$/i);
  if (!match) return null;
  return {
    apiKey: decodeURIComponent(match[1]).trim(),
    apiSecret: decodeURIComponent(match[2]).trim(),
    cloudName: decodeURIComponent(match[3]).trim(),
  };
}

export function getCloudinaryConfig(): {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  missing: string[];
} {
  const parsedFromUrl = parseCloudinaryUrl(process.env.CLOUDINARY_URL || '');

  const cloudName =
    stripEnvQuotes(
      process.env.CLOUDINARY_CLOUD_NAME ||
        process.env.CLOUDINARY_NAME ||
        process.env.VITE_CLOUDINARY_CLOUD_NAME
    ) ||
    parsedFromUrl?.cloudName ||
    '';

  const apiKey =
    stripEnvQuotes(
      process.env.CLOUDINARY_API_KEY || process.env.CLOUDINARY_KEY
    ) ||
    parsedFromUrl?.apiKey ||
    '';

  const apiSecret =
    stripEnvQuotes(
      process.env.CLOUDINARY_API_SECRET || process.env.CLOUDINARY_SECRET
    ) ||
    parsedFromUrl?.apiSecret ||
    '';

  const missing: string[] = [];
  if (!cloudName) missing.push('CLOUDINARY_CLOUD_NAME');
  if (!apiKey) missing.push('CLOUDINARY_API_KEY');
  if (!apiSecret) missing.push('CLOUDINARY_API_SECRET');
  return { cloudName, apiKey, apiSecret, missing };
}

function getAllowedCorsOrigins(): Set<string> {
  const allowed = new Set<string>([
    `https://${firebaseConfig.projectId}.web.app`,
    `https://${firebaseConfig.projectId}.firebaseapp.com`,
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]);

  if (process.env.APP_URL) {
    try {
      allowed.add(new URL(process.env.APP_URL).origin);
    } catch {
      // Ignore malformed APP_URL
    }
  }

  if (process.env.CORS_ALLOWED_ORIGINS) {
    for (const raw of process.env.CORS_ALLOWED_ORIGINS.split(',')) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      try {
        allowed.add(new URL(trimmed).origin);
      } catch {
        // Ignore malformed custom origin
      }
    }
  }

  return allowed;
}

function isAllowedCorsOrigin(
  origin: string | undefined,
  req: Request,
  allowedOrigins: Set<string>
): boolean {
  if (!origin) return false;
  if (allowedOrigins.has(origin)) return true;
  const host = req.get('host');
  if (host) {
    const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'https';
    if (origin === `${proto}://${host}` || origin === `https://${host}` || origin === `http://${host}`) {
      return true;
    }
  }
  return false;
}

function isExtraConfiguredAdminEmail(email: string): boolean {
  const lower = email.trim().toLowerCase();
  if (lower === PRIMARY_ADMIN_EMAIL) return true;
  const extra = process.env.ADMIN_EMAILS || '';
  if (!extra.trim()) return false;
  return extra
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(lower);
}

async function hasFirestoreAdminRecord(
  uid: string,
  idToken: string
): Promise<boolean> {
  const databaseId = firebaseConfig.firestoreDatabaseId || '(default)';
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents/admins/${encodeURIComponent(
    uid
  )}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const resp = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
      signal: controller.signal,
    });
    if (!resp.ok) {
      return false;
    }
    const docJson = (await resp.json()) as {
      fields?: {
        role?: {
          stringValue?: string;
        };
      };
    };
    const role = docJson?.fields?.role?.stringValue;
    if (!role) return true;
    const normalized = role.trim().toLowerCase();
    return normalized === 'admin' || normalized === 'super_admin';
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

export function signCloudinaryParams(
  params: Record<string, string | number>,
  apiSecret: string
): string {
  const serialized = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && String(params[k]) !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');

  return crypto
    .createHash('sha1')
    .update(`${serialized}${apiSecret}`)
    .digest('hex');
}

function buildCloudinaryFolder(folder: string, entityId: string): string {
  if (folder === 'projects/cover') {
    return `innovation-forge/projects/${entityId}/cover`;
  }
  if (folder === 'projects/gallery') {
    return `innovation-forge/projects/${entityId}/gallery`;
  }
  return `innovation-forge/${folder}/${entityId}`;
}

function sanitizePublicIdBase(fileName: string): string {
  const base = fileName
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base.length > 0 ? base : 'image';
}

async function requireVerifiedAdmin(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Authentication required. Sign in with an administrator account.',
    });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Invalid Authorization Bearer token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    if (!decoded.uid || !decoded.email) {
      res.status(403).json({
        error: 'Verified account email is required for image management.',
      });
      return;
    }

    if (decoded.email_verified !== true) {
      res.status(403).json({
        error: 'Email verification is required before managing organization images.',
      });
      return;
    }

    const claimRole =
      typeof decoded.role === 'string' ? decoded.role.trim().toLowerCase() : '';
    const hasAdminClaim =
      decoded.admin === true ||
      claimRole === 'admin' ||
      claimRole === 'super_admin';

    const authorized =
      isExtraConfiguredAdminEmail(decoded.email) ||
      hasAdminClaim ||
      (await hasFirestoreAdminRecord(decoded.uid, idToken));

    if (!authorized) {
      res.status(403).json({
        error: 'Forbidden: Only verified administrators can upload or delete images.',
      });
      return;
    }

    req.verifiedAdmin = {
      uid: decoded.uid,
      email: decoded.email,
    };
    next();
  } catch {
    res.status(401).json({
      error: 'Firebase authentication token is invalid or expired.',
    });
  }
}

export function createApiApp(): express.Express {
  const app = express();
  const allowedOrigins = getAllowedCorsOrigins();

  app.set('trust proxy', true);
  app.use(express.json({ limit: '64kb' }));

  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (isAllowedCorsOrigin(origin, req, allowedOrigins)) {
      res.setHeader('Access-Control-Allow-Origin', origin as string);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Max-Age', '86400');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', async (_req, res) => {
    const cloudinaryCfg = getCloudinaryConfig();
    let firestoreConnected = false;
    let firestoreError: string | null = null;

    try {
      const databaseId = firebaseConfig.firestoreDatabaseId || '(default)';
      const probeUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        firebaseConfig.projectId
      )}/databases/${encodeURIComponent(databaseId)}/documents/siteContent/public`;

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      const probeResp = await fetch(probeUrl, {
        method: 'GET',
        signal: controller.signal,
      });
      clearTimeout(timeout);
      // Even if 404/403, if Google's Firestore REST API replied, connection is working
      firestoreConnected = probeResp.status < 500;
      if (!firestoreConnected) {
        firestoreError = `Firestore REST returned HTTP ${probeResp.status}`;
      }
    } catch (err) {
      firestoreConnected = false;
      firestoreError = err instanceof Error ? err.message : String(err);
    }

    res.json({
      ok: true,
      server: 'running',
      firestore: {
        connected: firestoreConnected,
        projectId: firebaseConfig.projectId,
        databaseId: firebaseConfig.firestoreDatabaseId || '(default)',
        error: firestoreError,
      },
      cloudinary: {
        configured: cloudinaryCfg.missing.length === 0,
        missing: cloudinaryCfg.missing,
        cloudName: cloudinaryCfg.cloudName || null,
      },
    });
  });

  app.get('/api/cloudinary/status', requireVerifiedAdmin, (_req, res) => {
    const cfg = getCloudinaryConfig();
    res.json({
      configured: cfg.missing.length === 0,
      missing: cfg.missing,
      cloudName: cfg.cloudName || null,
    });
  });

  app.post(
    '/api/cloudinary/sign',
    requireVerifiedAdmin,
    (req: AuthenticatedAdminRequest, res: Response) => {
      const cfg = getCloudinaryConfig();
      if (cfg.missing.length > 0) {
        res.status(503).json({
          error: `Cloudinary upload signing is not configured on the server. Missing environment variables: ${cfg.missing.join(', ')}.`,
          missing: cfg.missing,
        });
        return;
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const folder = typeof body.folder === 'string' ? body.folder.trim() : '';
      const entityId =
        typeof body.entityId === 'string' ? body.entityId.trim() : '';
      const fileName =
        typeof body.fileName === 'string' ? body.fileName.trim() : '';
      const mimeType =
        typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
      const sizeBytes = Number(body.sizeBytes || 0);

      if (!SUPPORTED_FOLDERS.has(folder)) {
        res.status(400).json({ error: 'Invalid upload folder specified.' });
        return;
      }
      if (!SAFE_ENTITY_ID_PATTERN.test(entityId)) {
        res.status(400).json({ error: 'Invalid target entity identifier.' });
        return;
      }
      if (!SUPPORTED_MIME_TYPES.has(mimeType)) {
        res.status(400).json({
          error: 'Unsupported file type. Allowed formats: JPG, JPEG, PNG, and WebP.',
        });
        return;
      }
      if (fileName.length < 1 || fileName.length > 160) {
        res.status(400).json({ error: 'Invalid image file name.' });
        return;
      }

      const maxBytes =
        folder === 'teamLeaders' || folder === 'teamMembers'
          ? 3 * 1024 * 1024
          : 5 * 1024 * 1024;
      if (!Number.isInteger(sizeBytes) || sizeBytes <= 0 || sizeBytes > maxBytes) {
        res.status(400).json({
          error: `Image size must be between 1 byte and ${(maxBytes / (1024 * 1024)).toFixed(0)} MB.`,
        });
        return;
      }

      const cloudFolder = buildCloudinaryFolder(folder, entityId);
      const stamp = Date.now().toString(36);
      const rand = crypto.randomBytes(4).toString('hex');
      const publicIdPart = `${stamp}_${rand}_${sanitizePublicIdBase(fileName)}`.slice(
        0,
        120
      );
      const timestamp = Math.floor(Date.now() / 1000);
      const allowedFormats = 'jpg,jpeg,png,webp';

      const paramsToSign = {
        allowed_formats: allowedFormats,
        folder: cloudFolder,
        public_id: publicIdPart,
        timestamp,
      };
      const signature = signCloudinaryParams(paramsToSign, cfg.apiSecret);

      res.json({
        signature,
        timestamp,
        apiKey: cfg.apiKey,
        cloudName: cfg.cloudName,
        folder: cloudFolder,
        publicId: publicIdPart,
        fullPublicId: `${cloudFolder}/${publicIdPart}`,
        allowedFormats,
        uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(
          cfg.cloudName
        )}/image/upload`,
      });
    }
  );

  app.post(
    '/api/cloudinary/delete',
    requireVerifiedAdmin,
    async (req: AuthenticatedAdminRequest, res: Response) => {
      const cfg = getCloudinaryConfig();
      if (cfg.missing.length > 0) {
        res.status(503).json({
          error: `Cloudinary deletion is not configured on the server. Missing environment variables: ${cfg.missing.join(', ')}.`,
          missing: cfg.missing,
        });
        return;
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const publicId =
        typeof body.publicId === 'string' ? body.publicId.trim() : '';

      if (
        !publicId ||
        publicId.length > 300 ||
        publicId.includes('..') ||
        !SAFE_CLOUDINARY_PUBLIC_ID_PATTERN.test(publicId)
      ) {
        res.status(400).json({
          error: 'Invalid Cloudinary public ID for managed image deletion.',
        });
        return;
      }

      const timestamp = Math.floor(Date.now() / 1000);
      const signature = signCloudinaryParams(
        {
          invalidate: 'true',
          public_id: publicId,
          timestamp,
        },
        cfg.apiSecret
      );

      const form = new URLSearchParams();
      form.set('public_id', publicId);
      form.set('timestamp', String(timestamp));
      form.set('api_key', cfg.apiKey);
      form.set('signature', signature);
      form.set('invalidate', 'true');

      try {
        const destroyResp = await fetch(
          `https://api.cloudinary.com/v1_1/${encodeURIComponent(
            cfg.cloudName
          )}/image/destroy`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: form.toString(),
          }
        );
        const destroyData = (await destroyResp.json()) as {
          result?: string;
          error?: { message?: string };
        };

        if (!destroyResp.ok) {
          res.status(502).json({
            error:
              destroyData?.error?.message ||
              'Cloudinary asset deletion request failed.',
          });
          return;
        }

        if (
          destroyData.result !== 'ok' &&
          destroyData.result !== 'not found'
        ) {
          res.status(502).json({
            error: `Unexpected Cloudinary deletion status: ${destroyData.result || 'unknown'}`,
          });
          return;
        }

        res.json({ ok: true, result: destroyData.result });
      } catch (err) {
        res.status(502).json({
          error:
            err instanceof Error
              ? err.message
              : 'Unable to reach Cloudinary destroy API.',
        });
      }
    }
  );

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return app;
}

async function startServer(): Promise<void> {
  const app = createApiApp();
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    if (fs.existsSync(indexHtmlPath)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(indexHtmlPath);
      });
    } else {
      app.get('/', (_req, res) => {
        const cfg = getCloudinaryConfig();
        res.json({
          ok: true,
          service: 'innovation-forge-cloudinary-api',
          cloudinaryConfigured: cfg.missing.length === 0,
        });
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`INNOVATION FORGE server listening on http://0.0.0.0:${port}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath === __filename) {
  void startServer();
}
