import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const company_id = searchParams.get('company_id');
  let rows;
  if (company_id) {
    rows = db.prepare('SELECT * FROM companies WHERE id=? AND is_active=1').all(company_id);
  } else {
    rows = db.prepare('SELECT * FROM companies WHERE is_active=1 ORDER BY name').all();
  }
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const body = await req.json();
  const db = getDb();
  const id = uuidv4();
  db.prepare('INSERT INTO companies (id,name,short_name,address,phone,email,tin,bin) VALUES (?,?,?,?,?,?,?,?)').run(
    id, body.name, body.short_name, body.address, body.phone, body.email, body.tin, body.bin
  );
  return NextResponse.json({ id }, { status: 201 });
}
