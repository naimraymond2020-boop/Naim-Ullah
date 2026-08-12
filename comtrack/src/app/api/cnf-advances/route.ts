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
  const cnf_agent_id = searchParams.get('cnf_agent_id');
  const status = searchParams.get('status');

  let sql = `SELECT ca.*,cag.agent_name,s.shipment_no,
    CAST((julianday('now') - julianday(ca.advance_date)) AS INTEGER) as aging_days
    FROM cnf_advances ca
    LEFT JOIN cnf_agents cag ON cag.id=ca.cnf_agent_id
    LEFT JOIN shipments s ON s.id=ca.shipment_id
    WHERE 1=1`;
  const params: any[] = [];
  if (company_id) { sql += ' AND ca.company_id=?'; params.push(company_id); }
  if (cnf_agent_id) { sql += ' AND ca.cnf_agent_id=?'; params.push(cnf_agent_id); }
  if (status) { sql += ' AND ca.status=?'; params.push(status); }
  sql += ' ORDER BY ca.advance_date DESC';

  return NextResponse.json(db.prepare(sql).all(...params));
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const db = getDb();
  const id = uuidv4();
  db.prepare(`INSERT INTO cnf_advances (id,company_id,cnf_agent_id,payment_id,shipment_id,lc_id,advance_date,advance_amount,adjusted_amount,remaining_balance,status)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(
    id, body.company_id, body.cnf_agent_id, body.payment_id, body.shipment_id, body.lc_id,
    body.advance_date, body.advance_amount, 0, body.advance_amount, 'Unadjusted'
  );
  logAction({ userId: session.userId, username: session.username, module: 'cnf_advances', recordId: id, action: 'Created' });
  return NextResponse.json({ id }, { status: 201 });
}
