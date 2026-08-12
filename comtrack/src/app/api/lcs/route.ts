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
  let sql = `SELECT l.*,sup.supplier_name,s.shipment_no FROM lcs l LEFT JOIN suppliers sup ON sup.id=l.supplier_id LEFT JOIN shipments s ON s.id=l.shipment_id WHERE 1=1`;
  const params: any[] = [];
  if (company_id) { sql += ' AND l.company_id=?'; params.push(company_id); }
  sql += ' ORDER BY l.lc_opening_date DESC';
  return NextResponse.json(db.prepare(sql).all(...params));
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const db = getDb();
  const id = uuidv4();
  db.prepare(`INSERT INTO lcs (id,lc_number,lc_opening_date,supplier_id,shipment_id,company_id,lc_value,currency,bank_name,branch,lc_type,tenor,expiry_date,last_shipment_date,margin,commission,lc_status)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    id, body.lc_number, body.lc_opening_date, body.supplier_id, body.shipment_id, body.company_id,
    body.lc_value, body.currency || 'USD', body.bank_name, body.branch, body.lc_type,
    body.tenor, body.expiry_date, body.last_shipment_date, body.margin, body.commission,
    body.lc_status || 'Active'
  );
  logAction({ userId: session.userId, username: session.username, module: 'lcs', recordId: id, action: 'Created' });
  return NextResponse.json({ id }, { status: 201 });
}
