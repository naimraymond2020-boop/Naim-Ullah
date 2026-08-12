import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const db = getDb();
  const users = db.prepare('SELECT id,username,email,full_name,role,is_active,created_at FROM users ORDER BY full_name').all();
  return NextResponse.json(users);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const body = await req.json();
  const db = getDb();
  const id = uuidv4();
  const hash = bcrypt.hashSync(body.password, 10);
  db.prepare('INSERT INTO users (id,username,email,password_hash,full_name,role) VALUES (?,?,?,?,?,?)').run(
    id, body.username, body.email, hash, body.full_name, body.role
  );
  // Grant company access
  if (body.company_ids && Array.isArray(body.company_ids)) {
    const insertUC = db.prepare('INSERT OR IGNORE INTO user_companies (user_id,company_id) VALUES (?,?)');
    for (const cid of body.company_ids) insertUC.run(id, cid);
  }
  return NextResponse.json({ id }, { status: 201 });
}
