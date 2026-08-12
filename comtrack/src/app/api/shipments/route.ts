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
  const q = searchParams.get('q');

  let sql = `SELECT s.*,sup.supplier_name,ca.agent_name as cnf_agent_name FROM shipments s
    LEFT JOIN suppliers sup ON sup.id=s.supplier_id
    LEFT JOIN cnf_agents ca ON ca.id=s.cnf_agent_id WHERE 1=1`;
  const params: any[] = [];
  if (company_id) { sql += ' AND s.company_id=?'; params.push(company_id); }
  if (status) { sql += ' AND s.shipment_status=?'; params.push(status); }
  if (q) { sql += ' AND (s.shipment_no LIKE ? OR s.product_name LIKE ?)'; params.push(`%${q}%`, `%${q}%`); }
  sql += ' ORDER BY s.created_at DESC';

  return NextResponse.json(db.prepare(sql).all(...params));
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const db = getDb();

  const id = uuidv4();
  const year = new Date().getFullYear();

  // Use transaction to atomically generate unique shipment number
  const insertShipment = db.transaction(() => {
    const company = db.prepare('SELECT short_name FROM companies WHERE id=?').get(body.company_id) as any;
    const shortName = company?.short_name || 'SHP';
    const count = (db.prepare('SELECT COUNT(*) as c FROM shipments WHERE company_id=?').get(body.company_id) as any).c + 1;
    const shipmentNo = `${shortName}-IMP-${year}-${String(count).padStart(4, '0')}`;

    db.prepare(`INSERT INTO shipments (id,shipment_no,company_id,supplier_id,product_name,product_category,country_of_origin,shipment_mode,port_of_loading,port_of_discharge,customs_station,cnf_agent_id,shipping_line,vessel_flight,container_number,container_size,quantity,quantity_unit,gross_weight,net_weight,etd,eta,shipment_status,remarks)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      id, shipmentNo, body.company_id, body.supplier_id, body.product_name, body.product_category,
      body.country_of_origin, body.shipment_mode, body.port_of_loading, body.port_of_discharge,
      body.customs_station, body.cnf_agent_id, body.shipping_line, body.vessel_flight,
      body.container_number, body.container_size, body.quantity, body.quantity_unit,
      body.gross_weight, body.net_weight, body.etd, body.eta,
      body.shipment_status || 'PI Stage', body.remarks
    );
    return shipmentNo;
  });

  const shipmentNo = insertShipment();
  logAction({ userId: session.userId, username: session.username, module: 'shipments', recordId: id, action: 'Created' });
  return NextResponse.json({ id, shipment_no: shipmentNo }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id, ...fields } = await req.json();
  const db = getDb();
  db.prepare(`UPDATE shipments SET supplier_id=?,product_name=?,product_category=?,country_of_origin=?,shipment_mode=?,port_of_loading=?,port_of_discharge=?,customs_station=?,cnf_agent_id=?,shipping_line=?,vessel_flight=?,container_number=?,container_size=?,quantity=?,quantity_unit=?,gross_weight=?,net_weight=?,etd=?,eta=?,actual_arrival_date=?,delivery_date=?,shipment_status=?,remarks=?,updated_at=datetime('now') WHERE id=?`).run(
    fields.supplier_id, fields.product_name, fields.product_category, fields.country_of_origin,
    fields.shipment_mode, fields.port_of_loading, fields.port_of_discharge, fields.customs_station,
    fields.cnf_agent_id, fields.shipping_line, fields.vessel_flight, fields.container_number,
    fields.container_size, fields.quantity, fields.quantity_unit, fields.gross_weight, fields.net_weight,
    fields.etd, fields.eta, fields.actual_arrival_date, fields.delivery_date, fields.shipment_status,
    fields.remarks, id
  );
  return NextResponse.json({ success: true });
}
