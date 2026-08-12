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
  let sql = 'SELECT * FROM compliance_documents WHERE 1=1';
  const params: any[] = [];
  if (company_id) { sql += ' AND company_id=?'; params.push(company_id); }
  if (status) { sql += ' AND status=?'; params.push(status); }
  sql += ' ORDER BY renewal_due_date ASC';
  return NextResponse.json(db.prepare(sql).all(...params));
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const db = getDb();
  const id = uuidv4();
  db.prepare(`INSERT INTO compliance_documents (id,company_id,document_name,document_number,authority,issue_date,expiry_date,renewal_due_date,responsible_person,renewal_fee,paid_date,status,attachment,remarks)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    id, body.company_id, body.document_name, body.document_number, body.authority,
    body.issue_date, body.expiry_date, body.renewal_due_date, body.responsible_person,
    body.renewal_fee, body.paid_date, body.status || 'Active', body.attachment, body.remarks
  );
  logAction({ userId: session.userId, username: session.username, module: 'compliance', recordId: id, action: 'Created' });
  return NextResponse.json({ id }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id, ...fields } = await req.json();
  const db = getDb();
  db.prepare(`UPDATE compliance_documents SET document_name=?,document_number=?,authority=?,issue_date=?,expiry_date=?,renewal_due_date=?,responsible_person=?,renewal_fee=?,paid_date=?,status=?,remarks=?,updated_at=datetime('now') WHERE id=?`).run(
    fields.document_name, fields.document_number, fields.authority, fields.issue_date,
    fields.expiry_date, fields.renewal_due_date, fields.responsible_person, fields.renewal_fee,
    fields.paid_date, fields.status, fields.remarks, id
  );
  return NextResponse.json({ success: true });
}
