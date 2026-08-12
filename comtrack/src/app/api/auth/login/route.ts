import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getDb } from '@/lib/db';
import { createToken } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();
    if (!username || !password) {
      return NextResponse.json({ error: 'Username and password required' }, { status: 400 });
    }

    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE (username=? OR email=?) AND is_active=1').get(username, username) as any;

    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const companies = db.prepare(`
      SELECT c.* FROM companies c
      JOIN user_companies uc ON uc.company_id=c.id
      WHERE uc.user_id=? AND c.is_active=1
    `).all(user.id) as any[];

    const token = await createToken({
      userId: user.id,
      username: user.username,
      role: user.role,
      full_name: user.full_name,
    });

    const res = NextResponse.json({
      user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role, email: user.email },
      companies,
    });

    res.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 28800,
      path: '/',
    });

    return res;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
