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
  let sql = 'SELECT * FROM cnf_agents WHERE 1=1';
  const params: any[] = [];
  if (company_id) { sql += ' AND company_id=?'; params.push(company_id); }
  if (q) { sql += ' AND agent_name LIKE ?'; params.push(`%${q}%`); }
  sql += ' ORDER BY agent_name';
  return NextResponse.json(db.prepare(sql).all(...params));
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const db = getDb();
  const id = uuidv4();
  db.prepare(`INSERT INTO cnf_agents (id,company_id,agent_name,license_number,license_expiry,customs_station,responsible_person,mobile,bank_details,opening_advance,remarks)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(
    id, body.company_id, body.agent_name, body.license_number, body.license_expiry,
    body.customs_station, body.responsible_person, body.mobile, body.bank_details,
    body.opening_advance || 0, body.remarks
  );
  logAction({ userId: session.userId, username: session.username, module: 'cnf_agents', recordId: id, action: 'Created' });
  return NextResponse.json({ id }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id, ...fields } = await req.json();
  const db = getDb();
  db.prepare(`UPDATE cnf_agents SET agent_name=?,license_number=?,license_expiry=?,customs_station=?,responsible_person=?,mobile=?,bank_details=?,opening_advance=?,remarks=?,updated_at=datetime('now') WHERE id=?`).run(
    fields.agent_name, fields.license_number, fields.license_expiry, fields.customs_station,
    fields.responsible_person, fields.mobile, fields.bank_details, fields.opening_advance,
    fields.remarks, id
  );
  return NextResponse.json({ success: true });
}
