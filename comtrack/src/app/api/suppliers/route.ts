import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import { logAction } from '@/lib/audit';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const company_id = searchParams.get('company_id');
  const q = searchParams.get('q');

  let sql = 'SELECT * FROM suppliers WHERE 1=1';
  const params: any[] = [];
  if (company_id) { sql += ' AND company_id=?'; params.push(company_id); }
  if (q) { sql += ' AND supplier_name LIKE ?'; params.push(`%${q}%`); }
  sql += ' ORDER BY supplier_name';

  return NextResponse.json(db.prepare(sql).all(...params));
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const db = getDb();
  const id = uuidv4();
  db.prepare(`INSERT INTO suppliers (id,company_id,supplier_name,country,contact_person,email,mobile,payment_terms,currency,bank_details,swift_code,supplier_type,status)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    id, body.company_id, body.supplier_name, body.country, body.contact_person,
    body.email, body.mobile, body.payment_terms, body.currency || 'USD',
    body.bank_details, body.swift_code, body.supplier_type, body.status || 'active'
  );
  logAction({ userId: session.userId, username: session.username, module: 'suppliers', recordId: id, action: 'Created' });
  return NextResponse.json({ id }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id, ...fields } = await req.json();
  const db = getDb();
  db.prepare(`UPDATE suppliers SET supplier_name=?,country=?,contact_person=?,email=?,mobile=?,payment_terms=?,currency=?,bank_details=?,swift_code=?,supplier_type=?,status=?,updated_at=datetime('now') WHERE id=?`).run(
    fields.supplier_name, fields.country, fields.contact_person, fields.email, fields.mobile,
    fields.payment_terms, fields.currency, fields.bank_details, fields.swift_code,
    fields.supplier_type, fields.status, id
  );
  return NextResponse.json({ success: true });
}
