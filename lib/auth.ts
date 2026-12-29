import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const SESSION_COOKIE = 'blog_session';
const MAX_AGE = 60 * 60 * 24 * 30;

function password(): string {
  return process.env.BLOG_PASSWORD || 'admin123';
}

function secret(): string {
  return process.env.BLOG_SESSION_SECRET || crypto.createHash('sha256').update(`selfblog::${password()}`).digest('hex');
}

export function createToken(): string {
  const payload = `v1.${Date.now() + MAX_AGE * 1000}`;
  const sig = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyToken(token?: string | null): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [version, expires, sig] = parts;
  if (version !== 'v1') return false;
  const expected = crypto.createHmac('sha256', secret()).update(`${version}.${expires}`).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  return Number(expires) > Date.now();
}

export function checkPassword(input: string): boolean {
  const a = Buffer.from(input || '');
  const b = Buffer.from(password());
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAuthed(): Promise<boolean> {
  const store = await cookies();
  return verifyToken(store.get(SESSION_COOKIE)?.value);
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: MAX_AGE,
  secure: process.env.COOKIE_SECURE === 'true',
};
