import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import { logAction, checkDuplicates } from '@/lib/audit';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const company_id = searchParams.get('company_id');
  const cnf_agent_id = searchParams.get('cnf_agent_id');
  const status = searchParams.get('status');

  let sql = `SELECT cb.*,cag.agent_name,s.shipment_no FROM cnf_bills cb
    LEFT JOIN cnf_agents cag ON cag.id=cb.cnf_agent_id
    LEFT JOIN shipments s ON s.id=cb.shipment_id WHERE 1=1`;
  const params: any[] = [];
  if (company_id) { sql += ' AND cb.company_id=?'; params.push(company_id); }
  if (cnf_agent_id) { sql += ' AND cb.cnf_agent_id=?'; params.push(cnf_agent_id); }
  if (status) { sql += ' AND cb.status=?'; params.push(status); }
  sql += ' ORDER BY cb.created_at DESC';

  return NextResponse.json(db.prepare(sql).all(...params));
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const db = getDb();

  const warnings = checkDuplicates({ billNumber: body.bill_number, companyId: body.company_id });

  // Calculate net approved bill
  const netApprovedBill = (body.gross_bill_amount || 0) + (body.service_charge || 0) + (body.commission || 0) + (body.other_approved_charge || 0)
    - (body.vat_deduction || 0) - (body.tds_deduction || 0) - (body.other_deduction || 0);

  const id = uuidv4();
  db.prepare(`INSERT INTO cnf_bills (id,company_id,cnf_agent_id,bill_number,bill_date,bill_received_date,shipment_id,lc_id,pi_id,boe_id,customs_station,gross_bill_amount,service_charge,commission,other_approved_charge,vat_deduction,tds_deduction,other_deduction,net_approved_bill,remarks,status)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    id, body.company_id, body.cnf_agent_id, body.bill_number, body.bill_date, body.bill_received_date,
    body.shipment_id, body.lc_id, body.pi_id, body.boe_id, body.customs_station,
    body.gross_bill_amount || 0, body.service_charge || 0, body.commission || 0,
    body.other_approved_charge || 0, body.vat_deduction || 0, body.tds_deduction || 0,
    body.other_deduction || 0, netApprovedBill, body.remarks, body.status || 'Draft'
  );

  // Insert expense lines if provided
  if (body.expenses && Array.isArray(body.expenses)) {
    for (const exp of body.expenses) {
      db.prepare(`INSERT INTO cnf_bill_expenses (id,cnf_bill_id,expense_head,description,supporting_bill_number,supporting_bill_date,amount,vat,tds,approved_amount,remarks)
        VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(
        uuidv4(), id, exp.expense_head, exp.description, exp.supporting_bill_number,
        exp.supporting_bill_date, exp.amount || 0, exp.vat || 0, exp.tds || 0,
        exp.approved_amount || 0, exp.remarks
      );
    }
  }

  logAction({ userId: session.userId, username: session.username, module: 'cnf_bills', recordId: id, action: 'Created' });
  return NextResponse.json({ id, net_approved_bill: netApprovedBill, warnings }, { status: 201 });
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
    db.prepare(`UPDATE cnf_bills SET status='Approved',updated_at=datetime('now') WHERE id=?`).run(id);
    logAction({ userId: session.userId, username: session.username, module: 'cnf_bills', recordId: id, action: 'Approved' });
  } else {
    const netApprovedBill = (fields.gross_bill_amount || 0) + (fields.service_charge || 0) + (fields.commission || 0) + (fields.other_approved_charge || 0)
      - (fields.vat_deduction || 0) - (fields.tds_deduction || 0) - (fields.other_deduction || 0);
    db.prepare(`UPDATE cnf_bills SET bill_number=?,bill_date=?,gross_bill_amount=?,service_charge=?,commission=?,other_approved_charge=?,vat_deduction=?,tds_deduction=?,other_deduction=?,net_approved_bill=?,remarks=?,status=?,updated_at=datetime('now') WHERE id=?`).run(
      fields.bill_number, fields.bill_date, fields.gross_bill_amount || 0, fields.service_charge || 0,
      fields.commission || 0, fields.other_approved_charge || 0, fields.vat_deduction || 0,
      fields.tds_deduction || 0, fields.other_deduction || 0, netApprovedBill, fields.remarks, fields.status, id
    );
  }
  return NextResponse.json({ success: true });
}
