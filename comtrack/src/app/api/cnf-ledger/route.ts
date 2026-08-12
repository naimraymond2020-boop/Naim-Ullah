import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const company_id = searchParams.get('company_id');
  const cnf_agent_id = searchParams.get('cnf_agent_id');

  let sql = `SELECT cl.*,cag.agent_name,s.shipment_no FROM cnf_ledger cl
    LEFT JOIN cnf_agents cag ON cag.id=cl.cnf_agent_id
    LEFT JOIN shipments s ON s.id=cl.shipment_id WHERE 1=1`;
  const params: any[] = [];
  if (company_id) { sql += ' AND cl.company_id=?'; params.push(company_id); }
  if (cnf_agent_id) { sql += ' AND cl.cnf_agent_id=?'; params.push(cnf_agent_id); }
  sql += ' ORDER BY cl.entry_date ASC, cl.created_at ASC';

  return NextResponse.json(db.prepare(sql).all(...params));
}
