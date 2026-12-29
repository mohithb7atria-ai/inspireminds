import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const TOKEN_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const MIN_PASSCODE_LENGTH = 8;
const MAX_PASSCODE_LENGTH = 128;

const ALLOWED_ACTIONS = new Set(['create', 'update', 'delete']);
const ALLOWED_RESOURCES = new Set(['activity', 'practice', 'mapping']);

// Signing secret stays in server memory only when ADMIN_SESSION_SECRET is not provided.
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16
    ? process.env.ADMIN_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface StoredHash {
  salt: Buffer;
  derivedKey: Buffer;
}

interface TokenPayload {
  sub: 'admin';
  jti: string;
  iat: number;
  exp: number;
  source: 'env' | 'setup';
}

let claimedAdminHash: StoredHash | null = null;
const revokedTokenIds = new Map<string, number>();

// Lightweight in-memory rate limiting for authentication attempts
const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS_PER_WINDOW = 10;
const authAttemptsByIp = new Map<string, { count: number; resetAt: number }>();

function getEnvPasscode(): string {
  const raw = process.env.ADMIN_PASSCODE;
  return typeof raw === 'string' ? raw.trim() : '';
}

function getConfigSource(): 'env' | 'setup' | 'none' {
  if (getEnvPasscode().length > 0) {
    return 'env';
  }
  if (claimedAdminHash !== null) {
    return 'setup';
  }
  return 'none';
}

function hashPasscodeWithSalt(passcode: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(passcode, salt, 64, (err, derivedKey) => {
      if (err) {
        reject(err);
      } else {
        resolve(derivedKey as Buffer);
      }
    });
  });
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

async function verifySubmittedPasscode(passcode: string): Promise<'env' | 'setup' | null> {
  const envPasscode = getEnvPasscode();
  if (envPasscode.length > 0) {
    return timingSafeTextEqual(passcode, envPasscode) ? 'env' : null;
  }
  if (!claimedAdminHash) {
    return null;
  }
  const candidate = await hashPasscodeWithSalt(passcode, claimedAdminHash.salt);
  if (candidate.length !== claimedAdminHash.derivedKey.length) {
    return null;
  }
  return crypto.timingSafeEqual(candidate, claimedAdminHash.derivedKey) ? 'setup' : null;
}

function pruneRevokedTokens(now: number): void {
  for (const [jti, exp] of revokedTokenIds.entries()) {
    if (exp <= now) {
      revokedTokenIds.delete(jti);
    }
  }
}

function signToken(payload: TokenPayload): string {
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifyBearerToken(authHeader: string | undefined): TokenPayload | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const rawToken = authHeader.slice('Bearer '.length).trim();
  if (!rawToken) {
    return null;
  }
  const parts = rawToken.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) {
    return null;
  }

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBufA = Buffer.from(providedSig, 'utf8');
  const sigBufB = Buffer.from(expectedSig, 'utf8');
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as TokenPayload;
    const now = Date.now();
    pruneRevokedTokens(now);

    if (
      !parsed ||
      parsed.sub !== 'admin' ||
      typeof parsed.jti !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= now ||
      revokedTokenIds.has(parsed.jti)
    ) {
      return null;
    }

    // If an env passcode is set, invalidate any earlier setup-mode token.
    const currentSource = getConfigSource();
    if (currentSource === 'none' || parsed.source !== currentSource) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const existing = authAttemptsByIp.get(ip);
  if (!existing || existing.resetAt <= now) {
    authAttemptsByIp.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (existing.count >= MAX_ATTEMPTS_PER_WINDOW) {
    return false;
  }
  existing.count += 1;
  return true;
}

function clearRateLimit(ip: string): void {
  authAttemptsByIp.delete(ip);
}

interface AdminRequest extends Request {
  adminPayload?: TokenPayload;
}

function requireAdminAuth(req: AdminRequest, res: Response, next: NextFunction): void {
  const payload = verifyBearerToken(req.headers.authorization);
  if (!payload) {
    res.status(401).json({
      error: 'Administrator sign-in is required to access or modify content.',
    });
    return;
  }
  req.adminPayload = payload;
  next();
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  app.use('/api', express.json({ limit: '16kb' }));

  app.get('/api/admin/status', (req: Request, res: Response) => {
    const source = getConfigSource();
    const payload = verifyBearerToken(req.headers.authorization);
    res.json({
      configured: source !== 'none',
      source,
      authenticated: payload !== null,
      role: payload ? 'admin' : null,
    });
  });

  app.post('/api/admin/setup', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Too many attempts. Please wait a few minutes before trying again.',
      });
      return;
    }

    if (getConfigSource() !== 'none') {
      res.status(409).json({
        error: 'Administrator access is already configured. Please sign in instead.',
      });
      return;
    }

    const passcode =
      typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const confirmPasscode =
      typeof req.body?.confirmPasscode === 'string'
        ? req.body.confirmPasscode.trim()
        : '';

    if (passcode.length < MIN_PASSCODE_LENGTH) {
      res.status(400).json({
        error: `Please choose a passcode of at least ${MIN_PASSCODE_LENGTH} characters.`,
      });
      return;
    }

    if (passcode.length > MAX_PASSCODE_LENGTH) {
      res.status(400).json({
        error: `Passcode must be ${MAX_PASSCODE_LENGTH} characters or fewer.`,
      });
      return;
    }

    if (passcode !== confirmPasscode) {
      res.status(400).json({
        error: 'Passcode confirmation does not match.',
      });
      return;
    }

    try {
      const salt = crypto.randomBytes(16);
      const derivedKey = await hashPasscodeWithSalt(passcode, salt);
      // Guard against concurrent setup races after async scrypt resolves
      if (getConfigSource() !== 'none') {
        res.status(409).json({
          error: 'Administrator access is already configured. Please sign in instead.',
        });
        return;
      }

      claimedAdminHash = { salt, derivedKey };
      clearRateLimit(clientIp);

      const now = Date.now();
      const payload: TokenPayload = {
        sub: 'admin',
        jti: crypto.randomUUID(),
        iat: now,
        exp: now + TOKEN_TTL_MS,
        source: 'setup',
      };
      res.status(201).json({
        token: signToken(payload),
        source: 'setup',
        expiresAt: payload.exp,
        role: 'admin',
      });
    } catch {
      res.status(500).json({
        error: 'Unable to save administrator passcode. Please try again.',
      });
    }
  });

  app.post('/api/admin/login', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Too many sign-in attempts. Please wait a few minutes before trying again.',
      });
      return;
    }

    if (getConfigSource() === 'none') {
      res.status(409).json({
        error: 'Administrator passcode has not been set up yet.',
      });
      return;
    }

    const passcode =
      typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode || passcode.length > MAX_PASSCODE_LENGTH) {
      res.status(401).json({
        error: 'Incorrect administrator passcode.',
      });
      return;
    }

    try {
      const matchedSource = await verifySubmittedPasscode(passcode);
      if (!matchedSource) {
        res.status(401).json({
          error: 'Incorrect administrator passcode.',
        });
        return;
      }

      clearRateLimit(clientIp);
      const now = Date.now();
      const payload: TokenPayload = {
        sub: 'admin',
        jti: crypto.randomUUID(),
        iat: now,
        exp: now + TOKEN_TTL_MS,
        source: matchedSource,
      };
      res.json({
        token: signToken(payload),
        source: matchedSource,
        expiresAt: payload.exp,
        role: 'admin',
      });
    } catch {
      res.status(500).json({
        error: 'Unable to verify sign-in right now. Please try again.',
      });
    }
  });

  app.get('/api/admin/verify', requireAdminAuth, (req: AdminRequest, res: Response) => {
    res.json({
      authenticated: true,
      role: 'admin',
      source: req.adminPayload?.source ?? getConfigSource(),
      expiresAt: req.adminPayload?.exp ?? null,
    });
  });

  app.post(
    '/api/admin/authorize',
    requireAdminAuth,
    (req: AdminRequest, res: Response) => {
      const action =
        typeof req.body?.action === 'string' ? req.body.action.trim().toLowerCase() : '';
      const resource =
        typeof req.body?.resource === 'string'
          ? req.body.resource.trim().toLowerCase()
          : '';

      if (!ALLOWED_ACTIONS.has(action) || !ALLOWED_RESOURCES.has(resource)) {
        res.status(400).json({
          error: 'Invalid admin action or resource.',
        });
        return;
      }

      res.json({
        authorized: true,
        role: 'admin',
        action,
        resource,
      });
    }
  );

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const payload = verifyBearerToken(req.headers.authorization);
    if (payload) {
      revokedTokenIds.set(payload.jti, payload.exp);
    }
    res.json({ ok: true });
  });

  // Unknown API routes return JSON 404 rather than SPA HTML
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found.' });
  });

  return app;
}

async function startServer(): Promise<void> {
  const app = createApp();
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    const indexPath = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(503).send('Application build not found.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`InspireMinds server listening on http://${HOST}:${PORT}`);
  });
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectExecution) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
