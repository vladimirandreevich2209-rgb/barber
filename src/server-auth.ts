import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface MmcStoreApi {
  getDefaultData: () => Record<string, unknown>;
  normalizeData: (raw: unknown) => Record<string, unknown>;
}

export interface AuthStatusResult {
  configured: boolean;
  source: 'env' | 'local' | 'unclaimed';
}

export interface SessionVerification {
  valid: boolean;
  jti?: string;
}

export interface SessionManager {
  issueToken: () => { token: string; expiresAt: number };
  verifyBearerHeader: (authHeader: string | undefined) => SessionVerification;
  revokeToken: (authHeader: string | undefined) => void;
  revokeAllExcept: (keepJti?: string) => void;
}

export interface RateLimiter {
  isBlocked: (key: string) => boolean;
  recordFailure: (key: string) => number;
  reset: (key: string) => void;
}

const SCRYPT_KEYLEN = 64;
const MIN_USERNAME_LENGTH = 3;
const MAX_USERNAME_LENGTH = 40;
const MIN_PASSWORD_LENGTH = 4;
const MAX_PASSWORD_LENGTH = 128;

export function assertValidUsername(username: unknown): string {
  if (typeof username !== 'string') {
    throw new Error('Логин должен быть строкой.');
  }
  const trimmed = username.trim().toLowerCase();
  if (trimmed.length < MIN_USERNAME_LENGTH || trimmed.length > MAX_USERNAME_LENGTH) {
    throw new Error(`Логин должен содержать от ${MIN_USERNAME_LENGTH} до ${MAX_USERNAME_LENGTH} символов.`);
  }
  if (!/^[a-z0-9._-]+$/.test(trimmed)) {
    throw new Error('Логин может содержать только латинские буквы, цифры, точку, дефис или _. ');
  }
  return trimmed;
}

export function assertValidPassword(password: unknown): string {
  if (typeof password !== 'string') {
    throw new Error('Пароль должен быть строкой.');
  }
  const trimmed = password.trim();
  if (trimmed.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Пароль должен содержать минимум ${MIN_PASSWORD_LENGTH} символа.`);
  }
  if (trimmed.length > MAX_PASSWORD_LENGTH) {
    throw new Error(`Пароль не должен превышать ${MAX_PASSWORD_LENGTH} символов.`);
  }
  return password;
}

export function hashPassword(password: string): string {
  const valid = assertValidPassword(password);
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(valid, salt, SCRYPT_KEYLEN).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (typeof password !== 'string' || typeof storedHash !== 'string') {
    return false;
  }
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) {
    return false;
  }
  try {
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const actualBuf = crypto.scryptSync(password, salt, expectedBuf.length);
    if (actualBuf.length !== expectedBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(actualBuf, expectedBuf);
  } catch {
    return false;
  }
}

export function timingSafeEqualString(candidate: string, expected: string): boolean {
  if (!candidate || !expected) {
    return false;
  }
  const a = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  const b = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

export function verifyEnvPasscode(candidate: string, envPasscode: string): boolean {
  return timingSafeEqualString(candidate, envPasscode);
}

function toBase64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function fromBase64Url(input: string): Buffer {
  const padLen = (4 - (input.length % 4)) % 4;
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  return Buffer.from(padded, 'base64');
}

export function createSessionManager(secretKey: string, ttlMs = 12 * 60 * 60 * 1000): SessionManager {
  const secret = secretKey && secretKey.length >= 16 ? secretKey : crypto.randomBytes(32).toString('hex');
  const activeTokens = new Map<string, number>();

  function signPayload(payloadB64: string): string {
    return toBase64Url(crypto.createHmac('sha256', secret).update(payloadB64).digest());
  }

  function extractToken(authHeader: string | undefined): string | null {
    if (!authHeader || typeof authHeader !== 'string') return null;
    const match = authHeader.match(/^Bearer\s+([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/);
    return match ? match[1] : null;
  }

  function purgeExpired(now: number): void {
    for (const [jti, exp] of activeTokens.entries()) {
      if (exp <= now) activeTokens.delete(jti);
    }
  }

  return {
    issueToken() {
      const now = Date.now();
      purgeExpired(now);
      const jti = crypto.randomBytes(18).toString('hex');
      const expiresAt = now + ttlMs;
      const payloadB64 = toBase64Url(JSON.stringify({ jti, role: 'admin', exp: expiresAt }));
      const sigB64 = signPayload(payloadB64);
      activeTokens.set(jti, expiresAt);
      return { token: `${payloadB64}.${sigB64}`, expiresAt };
    },

    verifyBearerHeader(authHeader) {
      const token = extractToken(authHeader);
      if (!token) return { valid: false };
      const dotIdx = token.indexOf('.');
      const payloadB64 = token.slice(0, dotIdx);
      const sigB64 = token.slice(dotIdx + 1);
      const expectedSigB64 = signPayload(payloadB64);
      const a = Buffer.from(sigB64, 'utf8');
      const b = Buffer.from(expectedSigB64, 'utf8');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return { valid: false };
      }
      try {
        const parsed = JSON.parse(fromBase64Url(payloadB64).toString('utf8')) as {
          jti?: string;
          role?: string;
          exp?: number;
        };
        if (!parsed || parsed.role !== 'admin' || typeof parsed.jti !== 'string' || typeof parsed.exp !== 'number') {
          return { valid: false };
        }
        const now = Date.now();
        if (parsed.exp <= now) {
          activeTokens.delete(parsed.jti);
          return { valid: false };
        }
        const registeredExp = activeTokens.get(parsed.jti);
        if (!registeredExp || registeredExp <= now) {
          return { valid: false };
        }
        return { valid: true, jti: parsed.jti };
      } catch {
        return { valid: false };
      }
    },

    revokeToken(authHeader) {
      const verified = this.verifyBearerHeader(authHeader);
      if (verified.valid && verified.jti) {
        activeTokens.delete(verified.jti);
      }
    },

    revokeAllExcept(keepJti) {
      for (const jti of activeTokens.keys()) {
        if (jti !== keepJti) {
          activeTokens.delete(jti);
        }
      }
    }
  };
}

export function createRateLimiter(maxAttempts = 10, windowMs = 10 * 60 * 1000): RateLimiter {
  const buckets = new Map<string, { count: number; resetAt: number }>();

  function getActiveBucket(key: string): { count: number; resetAt: number } | null {
    const now = Date.now();
    const bucket = buckets.get(key);
    if (!bucket) return null;
    if (bucket.resetAt <= now) {
      buckets.delete(key);
      return null;
    }
    return bucket;
  }

  return {
    isBlocked(key) {
      const bucket = getActiveBucket(key);
      return Boolean(bucket && bucket.count >= maxAttempts);
    },
    recordFailure(key) {
      const now = Date.now();
      const existing = getActiveBucket(key);
      if (!existing) {
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        return 1;
      }
      existing.count += 1;
      return existing.count;
    },
    reset(key) {
      buckets.delete(key);
    }
  };
}

function assertConfinedPath(baseDir: string, targetFile: string): string {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetFile);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error('Resolved path escapes base data directory.');
  }
  return resolvedTarget;
}

interface StoredCredentialRecord {
  username: string;
  hash: string;
}

export function createFileAuthStore(dataDir: string) {
  const authPath = assertConfinedPath(dataDir, path.join(dataDir, 'admin-auth.json'));

  function readStoredRecord(): StoredCredentialRecord | null {
    if (!fs.existsSync(authPath)) return null;
    try {
      const parsed = JSON.parse(fs.readFileSync(authPath, 'utf8')) as { username?: string; hash?: string };
      if (typeof parsed.hash === 'string' && parsed.hash.startsWith('scrypt$')) {
        const username = typeof parsed.username === 'string' && parsed.username.trim()
          ? parsed.username.trim().toLowerCase()
          : 'admin';
        return { username, hash: parsed.hash };
      }
      return null;
    } catch {
      return null;
    }
  }

  function writeStoredRecord(username: string, hash: string, exclusive: boolean): void {
    fs.mkdirSync(path.dirname(authPath), { recursive: true });
    const payload = JSON.stringify({ username, hash, updatedAt: new Date().toISOString() }, null, 2);
    if (exclusive) {
      fs.writeFileSync(authPath, payload, { encoding: 'utf8', mode: 0o600, flag: 'wx' });
    } else {
      fs.writeFileSync(authPath, payload, { encoding: 'utf8', mode: 0o600 });
    }
  }

  return {
    getStatus(envPasscode?: string): AuthStatusResult {
      if (envPasscode && envPasscode.trim().length > 0) {
        return { configured: true, source: 'env' };
      }
      if (readStoredRecord()) {
        return { configured: true, source: 'local' };
      }
      return { configured: false, source: 'unclaimed' };
    },

    claimInitialCredentials(username: string, password: string, envPasscode?: string): void {
      if (envPasscode && envPasscode.trim().length > 0) {
        const err = new Error('Доступ уже задан через переменную окружения.');
        (err as Error & { statusCode?: number }).statusCode = 409;
        throw err;
      }
      if (readStoredRecord()) {
        const err = new Error('Учётная запись администратора уже настроена.');
        (err as Error & { statusCode?: number }).statusCode = 409;
        throw err;
      }
      const validUsername = assertValidUsername(username);
      const hash = hashPassword(password);
      try {
        writeStoredRecord(validUsername, hash, true);
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code === 'EEXIST') {
          const conflict = new Error('Учётная запись администратора уже настроена.');
          (conflict as Error & { statusCode?: number }).statusCode = 409;
          throw conflict;
        }
        throw err;
      }
    },

    verifyLogin(
      username: string,
      password: string,
      envUsername?: string,
      envPasscode?: string
    ): { ok: boolean; source: 'env' | 'local' | 'unclaimed'; username?: string } {
      const candidateUser = typeof username === 'string' ? username.trim().toLowerCase() : '';
      if (envPasscode && envPasscode.trim().length > 0) {
        const expectedUser = ((envUsername && envUsername.trim()) || 'admin').toLowerCase();
        const userOk = timingSafeEqualString(candidateUser, expectedUser);
        const passOk = verifyEnvPasscode(password, envPasscode.trim());
        return { ok: userOk && passOk, source: 'env', username: expectedUser };
      }
      const record = readStoredRecord();
      if (!record) {
        return { ok: false, source: 'unclaimed' };
      }
      const userOk = timingSafeEqualString(candidateUser, record.username);
      const passOk = verifyPassword(password, record.hash);
      return { ok: userOk && passOk, source: 'local', username: record.username };
    },

    changePassword(currentPassword: string, newPassword: string, envPasscode?: string): void {
      if (envPasscode && envPasscode.trim().length > 0) {
        const err = new Error('Пароль задан в настройках сервера (ADMIN_PASSCODE) и меняется там.');
        (err as Error & { statusCode?: number }).statusCode = 409;
        throw err;
      }
      const record = readStoredRecord();
      if (!record) {
        const err = new Error('Сначала задайте логин и пароль администратора.');
        (err as Error & { statusCode?: number }).statusCode = 409;
        throw err;
      }
      if (!verifyPassword(currentPassword, record.hash)) {
        const err = new Error('Текущий пароль указан неверно.');
        (err as Error & { statusCode?: number }).statusCode = 401;
        throw err;
      }
      const nextHash = hashPassword(newPassword);
      writeStoredRecord(record.username, nextHash, false);
    }
  };
}

export function createSiteContentStore(dataDir: string, mmcStore: MmcStoreApi) {
  const dbPath = assertConfinedPath(dataDir, path.join(dataDir, 'site-db.json'));

  return {
    load(): Record<string, unknown> {
      if (!fs.existsSync(dbPath)) {
        return mmcStore.getDefaultData();
      }
      try {
        const parsed = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
        return mmcStore.normalizeData(parsed);
      } catch {
        return mmcStore.getDefaultData();
      }
    },

    save(rawData: unknown): Record<string, unknown> {
      const normalized = mmcStore.normalizeData(rawData);
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
      fs.writeFileSync(dbPath, JSON.stringify(normalized, null, 2), 'utf8');
      return normalized;
    },

    reset(): Record<string, unknown> {
      if (fs.existsSync(dbPath)) {
        fs.unlinkSync(dbPath);
      }
      return mmcStore.getDefaultData();
    }
  };
}
