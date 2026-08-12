import { getDb } from './db';
import { v4 as uuidv4 } from 'uuid';

export function logAction(params: {
  userId?: string;
  username?: string;
  module: string;
  recordId?: string;
  action: string;
  oldValue?: unknown;
  newValue?: unknown;
}) {
  try {
    const db = getDb();
    db.prepare(`INSERT INTO audit_log (id,user_id,username,module,record_id,action,old_value,new_value) VALUES (?,?,?,?,?,?,?,?)`).run(
      uuidv4(),
      params.userId || null,
      params.username || null,
      params.module,
      params.recordId || null,
      params.action,
      params.oldValue ? JSON.stringify(params.oldValue) : null,
      params.newValue ? JSON.stringify(params.newValue) : null
    );
  } catch (e) {
    console.error('Audit log error:', e);
  }
}

export function checkDuplicates(params: {
  chequeNumber?: string;
  billNumber?: string;
  invoiceNumber?: string;
  boeNumber?: string;
  companyId: string;
}): string[] {
  const db = getDb();
  const warnings: string[] = [];

  if (params.chequeNumber) {
    const dup = db.prepare('SELECT id FROM payments WHERE cheque_number=? AND company_id=?').get(params.chequeNumber, params.companyId);
    if (dup) warnings.push(`Duplicate Cheque Number detected: ${params.chequeNumber}`);
  }
  if (params.billNumber) {
    const dup = db.prepare('SELECT id FROM cnf_bills WHERE bill_number=? AND company_id=?').get(params.billNumber, params.companyId);
    if (dup) warnings.push(`Duplicate Bill Number detected: ${params.billNumber}`);
  }
  if (params.invoiceNumber) {
    const dup = db.prepare('SELECT id FROM commercial_invoices WHERE invoice_number=? AND company_id=?').get(params.invoiceNumber, params.companyId);
    if (dup) warnings.push(`Duplicate Invoice Number detected: ${params.invoiceNumber}`);
  }
  if (params.boeNumber) {
    const dup = db.prepare('SELECT id FROM bill_of_entries WHERE boe_number=? AND company_id=?').get(params.boeNumber, params.companyId);
    if (dup) warnings.push(`Duplicate BOE Number detected: ${params.boeNumber}`);
  }

  return warnings;
}
