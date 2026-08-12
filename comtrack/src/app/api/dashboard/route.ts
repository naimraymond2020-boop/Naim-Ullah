import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const company_id = searchParams.get('company_id');

  if (!company_id) return NextResponse.json({ error: 'company_id required' }, { status: 400 });

  const today = new Date().toISOString().split('T')[0];
  const monthStart = today.substring(0, 7) + '-01';

  const paymentsToday = db.prepare(`SELECT COALESCE(SUM(amount),0) as total FROM payments WHERE company_id=? AND payment_date=? AND status NOT IN ('Rejected','Cancelled')`).get(company_id, today) as any;
  const paymentsMonth = db.prepare(`SELECT COALESCE(SUM(amount),0) as total FROM payments WHERE company_id=? AND payment_date>=? AND status NOT IN ('Rejected','Cancelled')`).get(company_id, monthStart) as any;
  const cnfAdvanceOutstanding = db.prepare(`SELECT COALESCE(SUM(remaining_balance),0) as total FROM cnf_advances WHERE company_id=? AND status!='Fully Adjusted'`).get(company_id) as any;
  const pendingCnfBills = db.prepare(`SELECT COUNT(*) as count FROM cnf_bills WHERE company_id=? AND status IN ('Draft','Submitted')`).get(company_id) as any;
  const activeShipments = db.prepare(`SELECT COUNT(*) as count FROM shipments WHERE company_id=? AND shipment_status NOT IN ('Closed','Delivered')`).get(company_id) as any;
  const pendingCustoms = db.prepare(`SELECT COUNT(*) as count FROM shipments WHERE company_id=? AND shipment_status IN ('Arrived','Under Customs Clearance')`).get(company_id) as any;
  const pendingPayments = db.prepare(`SELECT COUNT(*) as count FROM payments WHERE company_id=? AND status IN ('Draft','Submitted')`).get(company_id) as any;

  // Compliance expiring within 30 days
  const complianceExpiring = db.prepare(`SELECT COUNT(*) as count FROM compliance_documents WHERE company_id=? AND expiry_date IS NOT NULL AND date(expiry_date)<=date('now','+30 days') AND status='Active'`).get(company_id) as any;
  
  // Legal cases
  const pendingLegal = db.prepare(`SELECT COUNT(*) as count FROM legal_cases WHERE company_id=? AND status NOT IN ('Closed')`).get(company_id) as any;

  // Upcoming hearings (next 7 days)
  const upcomingHearings = db.prepare(`SELECT * FROM legal_cases WHERE company_id=? AND hearing_date IS NOT NULL AND date(hearing_date)>=date('now') AND date(hearing_date)<=date('now','+7 days') ORDER BY hearing_date LIMIT 5`).all(company_id) as any[];

  // Stale advances (>7 days)
  const staleAdvances = db.prepare(`SELECT ca.*,cag.agent_name FROM cnf_advances ca LEFT JOIN cnf_agents cag ON cag.id=ca.cnf_agent_id WHERE ca.company_id=? AND ca.status!='Fully Adjusted' AND CAST((julianday('now')-julianday(ca.advance_date)) AS INTEGER)>7 ORDER BY ca.advance_date LIMIT 5`).all(company_id) as any[];

  // Recent payments
  const recentPayments = db.prepare(`SELECT p.*,s.shipment_no FROM payments p LEFT JOIN shipments s ON s.id=p.shipment_id WHERE p.company_id=? ORDER BY p.created_at DESC LIMIT 5`).all(company_id) as any[];

  return NextResponse.json({
    payments_today: paymentsToday.total,
    payments_month: paymentsMonth.total,
    cnf_advance_outstanding: cnfAdvanceOutstanding.total,
    pending_cnf_bills: pendingCnfBills.count,
    active_shipments: activeShipments.count,
    pending_customs: pendingCustoms.count,
    pending_payments: pendingPayments.count,
    compliance_expiring: complianceExpiring.count,
    pending_legal: pendingLegal.count,
    upcoming_hearings: upcomingHearings,
    stale_advances: staleAdvances,
    recent_payments: recentPayments,
  });
}
