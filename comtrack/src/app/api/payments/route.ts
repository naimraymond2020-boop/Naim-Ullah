import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import { logAction } from '@/lib/audit';
import { checkDuplicates } from '@/lib/audit';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const company_id = searchParams.get('company_id');
  const status = searchParams.get('status');
  const category = searchParams.get('category');
  const date_from = searchParams.get('date_from');
  const date_to = searchParams.get('date_to');

  let sql = `SELECT p.*,s.shipment_no FROM payments p LEFT JOIN shipments s ON s.id=p.shipment_id WHERE 1=1`;
  const params: any[] = [];
  if (company_id) { sql += ' AND p.company_id=?'; params.push(company_id); }
  if (status) { sql += ' AND p.status=?'; params.push(status); }
  if (category) { sql += ' AND p.payment_category=?'; params.push(category); }
  if (date_from) { sql += ' AND p.payment_date>=?'; params.push(date_from); }
  if (date_to) { sql += ' AND p.payment_date<=?'; params.push(date_to); }
  sql += ' ORDER BY p.payment_date DESC, p.created_at DESC';

  return NextResponse.json(db.prepare(sql).all(...params));
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const db = getDb();

  // Duplicate check
  const warnings = checkDuplicates({
    chequeNumber: body.cheque_number,
    companyId: body.company_id,
  });

  const id = uuidv4();
  db.prepare(`INSERT INTO payments (id,payment_date,company_id,party_id,party_name,party_type,payment_category,payment_purpose,amount,currency,payment_mode,bank,account_number,cheque_number,cheque_date,voucher_number,shipment_id,lc_id,pi_id,boe_id,remarks,entry_by,status)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    id, body.payment_date, body.company_id, body.party_id, body.party_name, body.party_type,
    body.payment_category, body.payment_purpose, body.amount, body.currency || 'BDT',
    body.payment_mode, body.bank, body.account_number, body.cheque_number, body.cheque_date,
    body.voucher_number, body.shipment_id, body.lc_id, body.pi_id, body.boe_id,
    body.remarks, session.username, body.status || 'Draft'
  );

  // If it's a C&F Advance, create advance record
  if (body.payment_category === 'C&F Advance' && body.cnf_agent_id) {
    const advId = uuidv4();
    db.prepare(`INSERT INTO cnf_advances (id,company_id,cnf_agent_id,payment_id,shipment_id,lc_id,advance_date,advance_amount,adjusted_amount,remaining_balance,status)
      VALUES (?,?,?,?,?,?,?,?,0,?,?)`).run(
      advId, body.company_id, body.cnf_agent_id, id, body.shipment_id, body.lc_id,
      body.payment_date, body.amount, body.amount, 'Unadjusted'
    );
    // Post to ledger
    db.prepare(`INSERT INTO cnf_ledger (id,company_id,cnf_agent_id,entry_date,reference,shipment_id,lc_id,particulars,advance_amount,running_balance)
      VALUES (?,?,?,?,?,?,?,?,?,?)`).run(
      uuidv4(), body.company_id, body.cnf_agent_id, body.payment_date, id,
      body.shipment_id, body.lc_id, `C&F Advance - ${body.party_name || ''}`,
      body.amount, body.amount
    );
  }

  logAction({ userId: session.userId, username: session.username, module: 'payments', recordId: id, action: 'Created', newValue: body });
  return NextResponse.json({ id, warnings }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id, action, ...fields } = await req.json();
  const db = getDb();

  if (action === 'approve') {
    if (!['admin', 'commercial_manager'].includes(session.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    db.prepare(`UPDATE payments SET status='Approved',approved_by=?,updated_at=datetime('now') WHERE id=?`).run(session.username, id);
    logAction({ userId: session.userId, username: session.username, module: 'payments', recordId: id, action: 'Approved' });
  } else if (action === 'verify') {
    db.prepare(`UPDATE payments SET status='Verified',verified_by=?,updated_at=datetime('now') WHERE id=?`).run(session.username, id);
    logAction({ userId: session.userId, username: session.username, module: 'payments', recordId: id, action: 'Verified' });
  } else if (action === 'reject') {
    db.prepare(`UPDATE payments SET status='Rejected',updated_at=datetime('now') WHERE id=?`).run(id);
    logAction({ userId: session.userId, username: session.username, module: 'payments', recordId: id, action: 'Rejected' });
  } else {
    db.prepare(`UPDATE payments SET payment_date=?,party_id=?,party_name=?,party_type=?,payment_category=?,payment_purpose=?,amount=?,currency=?,payment_mode=?,bank=?,account_number=?,cheque_number=?,cheque_date=?,voucher_number=?,shipment_id=?,remarks=?,status=?,updated_at=datetime('now') WHERE id=?`).run(
      fields.payment_date, fields.party_id, fields.party_name, fields.party_type,
      fields.payment_category, fields.payment_purpose, fields.amount, fields.currency,
      fields.payment_mode, fields.bank, fields.account_number, fields.cheque_number,
      fields.cheque_date, fields.voucher_number, fields.shipment_id, fields.remarks, fields.status, id
    );
  }
  return NextResponse.json({ success: true });
}
