import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { getDb } from './db';
import { v4 as uuidv4 } from 'uuid';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'comtrack-secret-key-change-in-production'
);

export type UserRole = 'admin' | 'commercial_manager' | 'commercial_executive' | 'accounts' | 'management';

export interface User {
  id: string;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: number;
}

export interface Session {
  userId: string;
  username: string;
  role: UserRole;
  full_name: string;
}

export async function createToken(session: Session): Promise<string> {
  return await new SignJWT({ ...session })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('8h')
    .sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<Session | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as Session;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) throw new Error('Unauthorized');
  return session;
}

export function canApprove(role: UserRole): boolean {
  return ['admin', 'commercial_manager'].includes(role);
}

export function canVerify(role: UserRole): boolean {
  return ['admin', 'commercial_manager', 'accounts'].includes(role);
}

export function canEdit(role: UserRole): boolean {
  return ['admin', 'commercial_manager', 'commercial_executive', 'accounts'].includes(role);
}
