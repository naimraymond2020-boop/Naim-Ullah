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
  const party_type = searchParams.get('party_type');
  const q = searchParams.get('q');

  let sql = 'SELECT * FROM parties WHERE 1=1';
  const params: any[] = [];
  if (company_id) { sql += ' AND company_id=?'; params.push(company_id); }
  if (party_type) { sql += ' AND party_type=?'; params.push(party_type); }
  if (q) { sql += ' AND party_name LIKE ?'; params.push(`%${q}%`); }
  sql += ' ORDER BY party_name';

  const rows = db.prepare(sql).all(...params);
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const db = getDb();
  const id = uuidv4();
  db.prepare(`INSERT INTO parties (id,company_id,party_name,party_type,contact_person,mobile,email,address,country,customs_station,tin,bin,bank_name,bank_account,branch,opening_balance,remarks,is_active)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    id, body.company_id, body.party_name, body.party_type, body.contact_person,
    body.mobile, body.email, body.address, body.country, body.customs_station,
    body.tin, body.bin, body.bank_name, body.bank_account, body.branch,
    body.opening_balance || 0, body.remarks, body.is_active ?? 1
  );
  logAction({ userId: session.userId, username: session.username, module: 'parties', recordId: id, action: 'Created', newValue: body });
  return NextResponse.json({ id }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const { id, ...fields } = body;
  const db = getDb();
  db.prepare(`UPDATE parties SET party_name=?,party_type=?,contact_person=?,mobile=?,email=?,address=?,country=?,customs_station=?,tin=?,bin=?,bank_name=?,bank_account=?,branch=?,opening_balance=?,remarks=?,is_active=?,updated_at=datetime('now') WHERE id=?`).run(
    fields.party_name, fields.party_type, fields.contact_person, fields.mobile, fields.email,
    fields.address, fields.country, fields.customs_station, fields.tin, fields.bin,
    fields.bank_name, fields.bank_account, fields.branch, fields.opening_balance,
    fields.remarks, fields.is_active ?? 1, id
  );
  logAction({ userId: session.userId, username: session.username, module: 'parties', recordId: id, action: 'Updated' });
  return NextResponse.json({ success: true });
}
