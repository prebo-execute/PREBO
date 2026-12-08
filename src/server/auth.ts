import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { db, User } from './db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'prebo-super-secret-jwt-key-minimum-32-chars-long';
const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';

export interface TokenPayload {
  userId: string;
  email: string;
  role: 'admin' | 'user';
  tokenType: 'access' | 'refresh';
}

// In-memory revoked token set
const revokedTokens = new Set<string>();

export async function hashPassword(plainText: string): Promise<string> {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(plainText, salt);
}

export async function verifyPassword(plainText: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plainText, hash);
}

export function generateTokens(user: User): { accessToken: string; refreshToken: string } {
  const accessPayload: TokenPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    tokenType: 'access'
  };

  const refreshPayload: TokenPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    tokenType: 'refresh'
  };

  const accessToken = jwt.sign(accessPayload, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
  const refreshToken = jwt.sign(refreshPayload, JWT_SECRET, { expiresIn: REFRESH_TOKEN_EXPIRY });

  // Store hashed refresh token on user record
  user.refresh_token_hash = bcrypt.hashSync(refreshToken, 10);
  user.updated_at = new Date().toISOString();
  db.users.set(user.id, user);
  db.saveToDisk();

  return { accessToken, refreshToken };
}

export function verifyToken(token: string, expectedType: 'access' | 'refresh' = 'access'): TokenPayload | null {
  if (revokedTokens.has(token)) return null;

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload;
    if (decoded.tokenType !== expectedType) return null;
    return decoded;
  } catch (err) {
    return null;
  }
}

export function revokeToken(token: string) {
  revokedTokens.add(token);
}

// User-friendly safe user projection (no password hash or token leaks)
export function sanitizeUser(user: User) {
  return {
    id: user.id,
    email: user.email,
    display_name: user.display_name,
    role: user.role,
    phone: user.phone || null,
    phone_verified: user.phone_verified || false,
    created_at: user.created_at
  };
}
