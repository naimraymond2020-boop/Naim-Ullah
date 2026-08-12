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
  const status = searchParams.get('status');
  let sql = 'SELECT * FROM legal_cases WHERE 1=1';
  const params: any[] = [];
  if (company_id) { sql += ' AND company_id=?'; params.push(company_id); }
  if (status) { sql += ' AND status=?'; params.push(status); }
  sql += ' ORDER BY hearing_date ASC';
  return NextResponse.json(db.prepare(sql).all(...params));
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const db = getDb();
  const id = uuidv4();
  db.prepare(`INSERT INTO legal_cases (id,company_id,customs_house,boe_id,case_type,case_number,case_date,authority,issue,disputed_amount,demand,penalty,total_exposure,advocate,advocate_fee,paid,outstanding,hearing_date,next_action_date,status,attachment,remarks)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    id, body.company_id, body.customs_house, body.boe_id, body.case_type, body.case_number,
    body.case_date, body.authority, body.issue, body.disputed_amount, body.demand, body.penalty,
    body.total_exposure, body.advocate, body.advocate_fee, body.paid || 0,
    body.outstanding, body.hearing_date, body.next_action_date, body.status || 'Fresh',
    body.attachment, body.remarks
  );
  logAction({ userId: session.userId, username: session.username, module: 'legal', recordId: id, action: 'Created' });
  return NextResponse.json({ id }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id, ...fields } = await req.json();
  const db = getDb();
  db.prepare(`UPDATE legal_cases SET case_type=?,case_number=?,authority=?,issue=?,disputed_amount=?,advocate=?,advocate_fee=?,paid=?,outstanding=?,hearing_date=?,next_action_date=?,status=?,remarks=?,updated_at=datetime('now') WHERE id=?`).run(
    fields.case_type, fields.case_number, fields.authority, fields.issue, fields.disputed_amount,
    fields.advocate, fields.advocate_fee, fields.paid, fields.outstanding, fields.hearing_date,
    fields.next_action_date, fields.status, fields.remarks, id
  );
  return NextResponse.json({ success: true });
}
