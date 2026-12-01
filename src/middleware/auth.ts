import type { NextFunction, Request, Response } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser } from '../db/users.ts';

export interface AuthenticatedDbUser {
  id: number;
  uid: string;
  email: string;
  name: string | null;
  role: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: {
        uid: string;
        email: string;
        name?: string;
      };
      dbUser?: AuthenticatedDbUser;
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Token autentikasi tidak ditemukan.' });
      return;
    }

    const idToken = authHeader.slice('Bearer '.length).trim();
    if (!idToken) {
      res.status(401).json({ error: 'Token autentikasi tidak valid.' });
      return;
    }

    const decoded = await adminAuth.verifyIdToken(idToken);
    const email = decoded.email || `${decoded.uid}@no-email.local`;
    const name = typeof decoded.name === 'string' ? decoded.name : undefined;

    const dbUser = await getOrCreateUser(decoded.uid, email, name);

    req.user = {
      uid: decoded.uid,
      email,
      name,
    };
    req.dbUser = dbUser;

    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(401).json({ error: 'Sesi login tidak valid atau telah kedaluwarsa.' });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.dbUser || req.dbUser.role !== 'admin') {
    res.status(403).json({
      error: 'Akses ditolak. Akun Anda tidak memiliki izin administrator AGS.',
    });
    return;
  }
  next();
}
