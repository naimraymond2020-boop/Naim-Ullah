import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const report = searchParams.get('report');
  const company_id = searchParams.get('company_id');
  const date_from = searchParams.get('date_from');
  const date_to = searchParams.get('date_to');

  if (!company_id) return NextResponse.json({ error: 'company_id required' }, { status: 400 });

  let data: any[] = [];

  switch (report) {
    case 'daily_payment':
      data = db.prepare(`SELECT p.*,s.shipment_no FROM payments p LEFT JOIN shipments s ON s.id=p.shipment_id WHERE p.company_id=? AND p.payment_date BETWEEN ? AND ? ORDER BY p.payment_date,p.created_at`).all(company_id, date_from || '', date_to || '');
      break;
    case 'cnf_advance_register':
      data = db.prepare(`SELECT ca.*,cag.agent_name,s.shipment_no, CAST((julianday('now')-julianday(ca.advance_date)) AS INTEGER) as aging_days FROM cnf_advances ca LEFT JOIN cnf_agents cag ON cag.id=ca.cnf_agent_id LEFT JOIN shipments s ON s.id=ca.shipment_id WHERE ca.company_id=? ORDER BY ca.advance_date`).all(company_id);
      break;
    case 'cnf_bill_register':
      data = db.prepare(`SELECT cb.*,cag.agent_name,s.shipment_no FROM cnf_bills cb LEFT JOIN cnf_agents cag ON cag.id=cb.cnf_agent_id LEFT JOIN shipments s ON s.id=cb.shipment_id WHERE cb.company_id=? ORDER BY cb.bill_date`).all(company_id);
      break;
    case 'cnf_outstanding':
      data = db.prepare(`SELECT ca.*,cag.agent_name,s.shipment_no FROM cnf_advances ca LEFT JOIN cnf_agents cag ON cag.id=ca.cnf_agent_id LEFT JOIN shipments s ON s.id=ca.shipment_id WHERE ca.company_id=? AND ca.status!='Fully Adjusted' ORDER BY ca.advance_date`).all(company_id);
      break;
    case 'shipment_expense':
      data = db.prepare(`SELECT s.shipment_no,s.product_name,COALESCE(SUM(p.amount),0) as total_payment,COUNT(p.id) as payment_count FROM shipments s LEFT JOIN payments p ON p.shipment_id=s.id WHERE s.company_id=? GROUP BY s.id ORDER BY s.created_at DESC`).all(company_id);
      break;
    case 'compliance_expiring':
      data = db.prepare(`SELECT * FROM compliance_documents WHERE company_id=? AND expiry_date IS NOT NULL AND date(expiry_date)<=date('now','+30 days') ORDER BY expiry_date`).all(company_id);
      break;
    case 'legal_active':
      data = db.prepare(`SELECT * FROM legal_cases WHERE company_id=? AND status!='Closed' ORDER BY hearing_date`).all(company_id);
      break;
    case 'audit_log':
      data = db.prepare(`SELECT al.* FROM audit_log al WHERE al.record_id IN (
        SELECT id FROM payments WHERE company_id=?
        UNION SELECT id FROM cnf_advances WHERE company_id=?
        UNION SELECT id FROM cnf_bills WHERE company_id=?
        UNION SELECT id FROM shipments WHERE company_id=?
        UNION SELECT id FROM parties WHERE company_id=?
        UNION SELECT id FROM suppliers WHERE company_id=?
      ) ORDER BY al.action_date DESC LIMIT 200`).all(company_id, company_id, company_id, company_id, company_id, company_id);
      break;
    default:
      return NextResponse.json({ error: 'Unknown report' }, { status: 400 });
  }

  return NextResponse.json(data);
}
