import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import { logAction } from '@/lib/audit';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const db = getDb();

  const { cnf_advance_id, cnf_bill_id } = body;

  // Get advance and bill before transaction for validation
  const advance = db.prepare('SELECT * FROM cnf_advances WHERE id=?').get(cnf_advance_id) as any;
  if (!advance) return NextResponse.json({ error: 'Advance not found' }, { status: 404 });

  const bill = db.prepare('SELECT * FROM cnf_bills WHERE id=?').get(cnf_bill_id) as any;
  if (!bill) return NextResponse.json({ error: 'Bill not found' }, { status: 404 });

  const availableAdvance = advance.remaining_balance || advance.advance_amount;
  const billAmount = bill.net_approved_bill || 0;
  const adjustedAmount = Math.min(availableAdvance, billAmount);
  const remainingAdvance = availableAdvance - adjustedAmount;
  const additionalPayable = Math.max(0, billAmount - adjustedAmount);
  const adjId = uuidv4();
  const adjustmentDate = body.adjustment_date || new Date().toISOString().split('T')[0];

  // Wrap all database operations in a single transaction for atomicity
  const processAdjustment = db.transaction(() => {
    const newAdjusted = (advance.adjusted_amount || 0) + adjustedAmount;
    const advStatus = remainingAdvance === 0 ? 'Fully Adjusted' : newAdjusted > 0 ? 'Partially Adjusted' : 'Unadjusted';

    db.prepare(`UPDATE cnf_advances SET adjusted_amount=?,remaining_balance=?,status=?,updated_at=datetime('now') WHERE id=?`).run(
      newAdjusted, remainingAdvance, advStatus, cnf_advance_id
    );

    db.prepare(`UPDATE cnf_bills SET status='Adjusted',updated_at=datetime('now') WHERE id=?`).run(cnf_bill_id);

    db.prepare(`INSERT INTO bill_adjustments (id,company_id,cnf_advance_id,cnf_bill_id,adjustment_date,advance_amount,bill_amount,adjusted_amount,remaining_advance,additional_payable,reference_type,reference_number,bank_name,person_name,remarks)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      adjId, advance.company_id, cnf_advance_id, cnf_bill_id, adjustmentDate,
      availableAdvance, billAmount, adjustedAmount, remainingAdvance, additionalPayable,
      body.reference_type, body.reference_number, body.bank_name, body.person_name, body.remarks
    );

    const lastLedger = db.prepare('SELECT running_balance FROM cnf_ledger WHERE cnf_agent_id=? ORDER BY created_at DESC LIMIT 1').get(advance.cnf_agent_id) as any;
    const prevBalance = lastLedger?.running_balance || 0;
    db.prepare(`INSERT INTO cnf_ledger (id,company_id,cnf_agent_id,entry_date,reference,shipment_id,lc_id,particulars,bill_adjustment,additional_payment,running_balance)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(
      uuidv4(), advance.company_id, advance.cnf_agent_id, adjustmentDate,
      adjId, advance.shipment_id, advance.lc_id,
      `Bill Adjustment - Bill#${bill.bill_number || ''}`,
      adjustedAmount, additionalPayable, prevBalance - adjustedAmount
    );
  });

  processAdjustment();

  logAction({ userId: session.userId, username: session.username, module: 'adjustments', recordId: adjId, action: 'Created' });

  return NextResponse.json({
    id: adjId,
    advance_amount: availableAdvance,
    bill_amount: billAmount,
    adjusted_amount: adjustedAmount,
    remaining_advance: remainingAdvance,
    additional_payable: additionalPayable,
  }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const company_id = searchParams.get('company_id');
  let sql = 'SELECT * FROM bill_adjustments WHERE 1=1';
  const params: any[] = [];
  if (company_id) { sql += ' AND company_id=?'; params.push(company_id); }
  sql += ' ORDER BY created_at DESC';
  return NextResponse.json(db.prepare(sql).all(...params));
}
