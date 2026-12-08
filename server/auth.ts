import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db.ts';

export type UserRole = 'user' | 'lmo' | 'gatc' | 'admin';

export interface AuthUser {
  id: number;
  role: UserRole;
  name: string;
  username: string;
  email: string;
  phone: string;
  organization: string;
  license_or_badge_id: string;
  jurisdiction: string;
  address: string;
  status: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: {
        user: AuthUser;
        tokenHash: string;
      };
    }
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function createSession(userId: number, role: UserRole): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expires = new Date(now.getTime() + 12 * 60 * 60 * 1000);
  db.prepare(
    `INSERT INTO sessions (token_hash, user_id, role, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(tokenHash, userId, role, expires.toISOString(), now.toISOString());
  return rawToken;
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

export function resolveSession(req: Request): { user: AuthUser; tokenHash: string } | null {
  const rawToken = extractBearerToken(req);
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);
  const row = db
    .prepare(
      `SELECT s.token_hash, s.role AS session_role, s.expires_at,
              u.id, u.role, u.name, u.username, u.email, u.phone,
              u.organization, u.license_or_badge_id, u.jurisdiction, u.address, u.status
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as (AuthUser & { token_hash: string; session_role: string; expires_at: string }) | undefined;

  if (!row) return null;
  if (new Date(row.expires_at) <= new Date()) {
    db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(tokenHash);
    return null;
  }
  if (row.status !== 'active' || row.role !== row.session_role) {
    return null;
  }

  return {
    tokenHash: row.token_hash,
    user: {
      id: row.id,
      role: row.role,
      name: row.name,
      username: row.username,
      email: row.email,
      phone: row.phone,
      organization: row.organization,
      license_or_badge_id: row.license_or_badge_id,
      jurisdiction: row.jurisdiction,
      address: row.address,
      status: row.status,
    },
  };
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const resolved = resolveSession(req);
  if (!resolved) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.auth = resolved;
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.auth.user.role)) {
      res.status(403).json({
        error: `Access denied. Your active role (${req.auth.user.role.toUpperCase()}) is restricted from accessing ${allowedRoles.map((r) => r.toUpperCase()).join('/')} resources.`,
      });
      return;
    }
    next();
  };
}
