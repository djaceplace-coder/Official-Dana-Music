import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral HMAC key unless provided via server environment
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 32
    ? process.env.ADMIN_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const PASSCODE_REGEX = /^\d{8}$/;

// Precomputed salted scrypt digest of the initial 8-digit passcode (never exposed to client)
const DEFAULT_PASSCODE_RECORD = {
  salt: 'd8f3a1c7b904e25f6a1c8e3b7d4209fa',
  hash: '561da9b5701f660b37b94586d72b3431306721e9d4fc37084244e100b8485e2fbe31779f1e9407ae377810a96cc74b5b57d3f1c26910655f3bb627252713dffb',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

const HASH_STORE_PATH = path.join(os.tmpdir(), 'dana-official-admin-passcode-hash.json');

interface PasscodeRecord {
  salt: string;
  hash: string;
  updatedAt: string;
}

function hashPasscode(code: string, salt: string): string {
  return crypto.scryptSync(code, salt, 64).toString('hex');
}

function loadPasscodeRecord(): PasscodeRecord {
  try {
    if (fs.existsSync(HASH_STORE_PATH)) {
      const raw = fs.readFileSync(HASH_STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PasscodeRecord>;
      if (
        typeof parsed.salt === 'string' &&
        parsed.salt.length >= 16 &&
        typeof parsed.hash === 'string' &&
        parsed.hash.length === 128
      ) {
        return {
          salt: parsed.salt,
          hash: parsed.hash,
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
        };
      }
    }
  } catch {
    // Fall back to default digest or env passcode
  }

  const envCode = (process.env.ADMIN_PASSCODE || '').trim();
  if (PASSCODE_REGEX.test(envCode)) {
    const salt = crypto.randomBytes(16).toString('hex');
    return {
      salt,
      hash: hashPasscode(envCode, salt),
      updatedAt: new Date().toISOString(),
    };
  }

  return { ...DEFAULT_PASSCODE_RECORD };
}

function savePasscodeRecord(record: PasscodeRecord): void {
  try {
    fs.writeFileSync(HASH_STORE_PATH, JSON.stringify(record), { mode: 0o600 });
  } catch {
    // Keep updated digest in memory even if tmpfs write is restricted
  }
}

let activePasscodeRecord: PasscodeRecord = loadPasscodeRecord();
let passcodeVersion = 1;
const revokedTokenIds = new Set<string>();

function verifyPasscodeAgainstActive(candidate: string): boolean {
  if (!PASSCODE_REGEX.test(candidate)) return false;
  const candidateHex = hashPasscode(candidate, activePasscodeRecord.salt);
  const candidateBuf = Buffer.from(candidateHex, 'hex');
  const storedBuf = Buffer.from(activePasscodeRecord.hash, 'hex');
  if (candidateBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(candidateBuf, storedBuf);
}

interface AdminTokenPayload {
  sub: 'dana_admin';
  role: 'super_admin';
  ver: number;
  jti: string;
  iat: number;
  exp: number;
}

function signAdminToken(): { token: string; expiresAt: string } {
  const now = Date.now();
  const payload: AdminTokenPayload = {
    sub: 'dana_admin',
    role: 'super_admin',
    ver: passcodeVersion,
    jti: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp: now + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return {
    token: `${encoded}.${sig}`,
    expiresAt: new Date(payload.exp).toISOString(),
  };
}

function verifyAdminToken(token: string | undefined): AdminTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AdminTokenPayload;
    if (payload.sub !== 'dana_admin') return null;
    if (payload.ver !== passcodeVersion) return null;
    if (typeof payload.exp !== 'number' || Date.now() > payload.exp) return null;
    if (revokedTokenIds.has(payload.jti)) return null;
    return payload;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

// Per-IP sliding-window brute-force rate limiter for passcode verification
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_ATTEMPTS = 8;
const failedAttemptsByIp = new Map<string, number[]>();

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (failedAttemptsByIp.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  failedAttemptsByIp.set(ip, timestamps);
  return timestamps.length >= RATE_LIMIT_MAX_ATTEMPTS;
}

function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const timestamps = (failedAttemptsByIp.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  timestamps.push(now);
  failedAttemptsByIp.set(ip, timestamps);
}

function clearFailedAttempts(ip: string): void {
  failedAttemptsByIp.delete(ip);
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const payload = verifyAdminToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Admin session invalid or expired.' });
    return;
  }
  res.locals.adminSession = payload;
  next();
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Admin Passcode Verification Endpoint
  app.post('/api/admin/verify-passcode', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (isRateLimited(ip)) {
      res.status(429).json({
        error: 'Too many incorrect passcode attempts. Please wait 10 minutes before trying again.',
      });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!PASSCODE_REGEX.test(passcode)) {
      res.status(400).json({ error: 'Passcode must be exactly 8 numeric digits.' });
      return;
    }

    if (!verifyPasscodeAgainstActive(passcode)) {
      recordFailedAttempt(ip);
      res.status(401).json({ error: 'Incorrect 8-digit admin passcode.' });
      return;
    }

    clearFailedAttempts(ip);
    const { token, expiresAt } = signAdminToken();
    res.json({
      authenticated: true,
      token,
      expiresAt,
      passcodeUpdatedAt: activePasscodeRecord.updatedAt,
    });
  });

  // Verify Current Admin Session
  app.get('/api/admin/session', requireAdminAuth, (_req: Request, res: Response) => {
    const payload = res.locals.adminSession as AdminTokenPayload;
    res.json({
      authenticated: true,
      role: payload.role,
      expiresAt: new Date(payload.exp).toISOString(),
      passcodeUpdatedAt: activePasscodeRecord.updatedAt,
    });
  });

  // Change 8-Digit Admin Passcode (Requires Active Admin Session + Current Passcode)
  app.post('/api/admin/change-passcode', requireAdminAuth, (req: Request, res: Response) => {
    const currentPasscode =
      typeof req.body?.currentPasscode === 'string' ? req.body.currentPasscode.trim() : '';
    const newPasscode =
      typeof req.body?.newPasscode === 'string' ? req.body.newPasscode.trim() : '';
    const confirmPasscode =
      typeof req.body?.confirmPasscode === 'string' ? req.body.confirmPasscode.trim() : '';

    if (!PASSCODE_REGEX.test(currentPasscode)) {
      res.status(400).json({ error: 'Current passcode must be exactly 8 numeric digits.' });
      return;
    }
    if (!verifyPasscodeAgainstActive(currentPasscode)) {
      res.status(401).json({ error: 'Current 8-digit passcode is incorrect.' });
      return;
    }
    if (!PASSCODE_REGEX.test(newPasscode)) {
      res.status(400).json({ error: 'New passcode must be exactly 8 numeric digits (0–9).' });
      return;
    }
    if (newPasscode !== confirmPasscode) {
      res.status(400).json({ error: 'New passcode and confirmation do not match.' });
      return;
    }
    if (newPasscode === currentPasscode) {
      res.status(400).json({ error: 'New passcode must be different from your current passcode.' });
      return;
    }

    const newSalt = crypto.randomBytes(16).toString('hex');
    const updatedRecord: PasscodeRecord = {
      salt: newSalt,
      hash: hashPasscode(newPasscode, newSalt),
      updatedAt: new Date().toISOString(),
    };
    activePasscodeRecord = updatedRecord;
    savePasscodeRecord(updatedRecord);

    // Rotate version so any older admin tokens are immediately invalidated
    passcodeVersion += 1;
    const { token, expiresAt } = signAdminToken();

    res.json({
      updated: true,
      token,
      expiresAt,
      passcodeUpdatedAt: updatedRecord.updatedAt,
    });
  });

  // Revoke Current Admin Session
  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const payload = verifyAdminToken(token);
    if (payload) {
      revokedTokenIds.add(payload.jti);
    }
    res.json({ loggedOut: true });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DANA Official server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
