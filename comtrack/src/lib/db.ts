import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_DIR = process.env.DB_DIR || path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'comtrack.db');

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (db) return db;
  
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  
  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  
  initializeSchema(db);
  seedData(db);
  
  return db;
}

function initializeSchema(db: Database.Database) {
  db.exec(`
    -- Users
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin','commercial_manager','commercial_executive','accounts','management')),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Companies
    CREATE TABLE IF NOT EXISTS companies (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      short_name TEXT,
      address TEXT,
      phone TEXT,
      email TEXT,
      tin TEXT,
      bin TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- User company access
    CREATE TABLE IF NOT EXISTS user_companies (
      user_id TEXT NOT NULL REFERENCES users(id),
      company_id TEXT NOT NULL REFERENCES companies(id),
      PRIMARY KEY (user_id, company_id)
    );

    -- Party Master
    CREATE TABLE IF NOT EXISTS parties (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id),
      party_name TEXT NOT NULL,
      party_type TEXT NOT NULL,
      contact_person TEXT,
      mobile TEXT,
      email TEXT,
      address TEXT,
      country TEXT,
      customs_station TEXT,
      tin TEXT,
      bin TEXT,
      bank_name TEXT,
      bank_account TEXT,
      branch TEXT,
      opening_balance REAL DEFAULT 0,
      remarks TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- C&F Agent Master
    CREATE TABLE IF NOT EXISTS cnf_agents (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id),
      agent_name TEXT NOT NULL,
      license_number TEXT,
      license_expiry TEXT,
      customs_station TEXT,
      responsible_person TEXT,
      mobile TEXT,
      bank_details TEXT,
      opening_advance REAL DEFAULT 0,
      remarks TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Supplier Master
    CREATE TABLE IF NOT EXISTS suppliers (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id),
      supplier_name TEXT NOT NULL,
      country TEXT,
      contact_person TEXT,
      email TEXT,
      mobile TEXT,
      payment_terms TEXT,
      currency TEXT DEFAULT 'USD',
      bank_details TEXT,
      swift_code TEXT,
      supplier_type TEXT,
      status TEXT DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Shipment Master
    CREATE TABLE IF NOT EXISTS shipments (
      id TEXT PRIMARY KEY,
      shipment_no TEXT UNIQUE NOT NULL,
      company_id TEXT NOT NULL REFERENCES companies(id),
      supplier_id TEXT REFERENCES suppliers(id),
      product_name TEXT,
      product_category TEXT,
      country_of_origin TEXT,
      shipment_mode TEXT,
      port_of_loading TEXT,
      port_of_discharge TEXT,
      customs_station TEXT,
      cnf_agent_id TEXT REFERENCES cnf_agents(id),
      shipping_line TEXT,
      vessel_flight TEXT,
      container_number TEXT,
      container_size TEXT,
      quantity REAL,
      quantity_unit TEXT,
      gross_weight REAL,
      net_weight REAL,
      etd TEXT,
      eta TEXT,
      actual_arrival_date TEXT,
      delivery_date TEXT,
      shipment_status TEXT DEFAULT 'PI Stage',
      remarks TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- PI Module
    CREATE TABLE IF NOT EXISTS proforma_invoices (
      id TEXT PRIMARY KEY,
      pi_number TEXT NOT NULL,
      pi_date TEXT,
      supplier_id TEXT REFERENCES suppliers(id),
      shipment_id TEXT REFERENCES shipments(id),
      company_id TEXT NOT NULL REFERENCES companies(id),
      product TEXT,
      currency TEXT DEFAULT 'USD',
      pi_value REAL,
      quantity REAL,
      payment_terms TEXT,
      validity_date TEXT,
      attachment TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- LC Module
    CREATE TABLE IF NOT EXISTS lcs (
      id TEXT PRIMARY KEY,
      lc_number TEXT NOT NULL,
      lc_opening_date TEXT,
      supplier_id TEXT REFERENCES suppliers(id),
      shipment_id TEXT REFERENCES shipments(id),
      company_id TEXT NOT NULL REFERENCES companies(id),
      lc_value REAL,
      currency TEXT DEFAULT 'USD',
      bank_name TEXT,
      branch TEXT,
      lc_type TEXT,
      tenor TEXT,
      expiry_date TEXT,
      last_shipment_date TEXT,
      margin REAL,
      commission REAL,
      amendment_number TEXT,
      amendment_date TEXT,
      lc_status TEXT DEFAULT 'Active',
      attachment TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Commercial Invoice
    CREATE TABLE IF NOT EXISTS commercial_invoices (
      id TEXT PRIMARY KEY,
      invoice_number TEXT NOT NULL,
      invoice_date TEXT,
      supplier_id TEXT REFERENCES suppliers(id),
      shipment_id TEXT REFERENCES shipments(id),
      company_id TEXT NOT NULL REFERENCES companies(id),
      invoice_value REAL,
      currency TEXT DEFAULT 'USD',
      quantity REAL,
      gross_weight REAL,
      net_weight REAL,
      attachment TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Bill of Entry
    CREATE TABLE IF NOT EXISTS bill_of_entries (
      id TEXT PRIMARY KEY,
      boe_number TEXT NOT NULL,
      boe_date TEXT,
      shipment_id TEXT REFERENCES shipments(id),
      company_id TEXT NOT NULL REFERENCES companies(id),
      customs_house TEXT,
      cnf_agent_id TEXT REFERENCES cnf_agents(id),
      assessment_date TEXT,
      hs_code TEXT,
      assessable_value REAL,
      exchange_rate REAL DEFAULT 1,
      customs_duty REAL DEFAULT 0,
      regulatory_duty REAL DEFAULT 0,
      supplementary_duty REAL DEFAULT 0,
      vat REAL DEFAULT 0,
      at_amount REAL DEFAULT 0,
      ait REAL DEFAULT 0,
      other_duty REAL DEFAULT 0,
      fine REAL DEFAULT 0,
      penalty REAL DEFAULT 0,
      total_duty REAL GENERATED ALWAYS AS (
        COALESCE(customs_duty,0)+COALESCE(regulatory_duty,0)+COALESCE(supplementary_duty,0)+
        COALESCE(vat,0)+COALESCE(at_amount,0)+COALESCE(ait,0)+COALESCE(other_duty,0)+
        COALESCE(fine,0)+COALESCE(penalty,0)
      ) STORED,
      duty_payment_date TEXT,
      attachment TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Payments
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      payment_date TEXT NOT NULL,
      company_id TEXT NOT NULL REFERENCES companies(id),
      party_id TEXT REFERENCES parties(id),
      party_name TEXT,
      party_type TEXT,
      payment_category TEXT,
      payment_purpose TEXT,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'BDT',
      payment_mode TEXT,
      bank TEXT,
      account_number TEXT,
      cheque_number TEXT,
      cheque_date TEXT,
      voucher_number TEXT,
      shipment_id TEXT REFERENCES shipments(id),
      lc_id TEXT REFERENCES lcs(id),
      pi_id TEXT REFERENCES proforma_invoices(id),
      boe_id TEXT REFERENCES bill_of_entries(id),
      remarks TEXT,
      supporting_document TEXT,
      entry_by TEXT,
      verified_by TEXT,
      approved_by TEXT,
      status TEXT DEFAULT 'Draft',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- C&F Advance Register
    CREATE TABLE IF NOT EXISTS cnf_advances (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id),
      cnf_agent_id TEXT REFERENCES cnf_agents(id),
      payment_id TEXT REFERENCES payments(id),
      shipment_id TEXT REFERENCES shipments(id),
      lc_id TEXT REFERENCES lcs(id),
      boe_id TEXT REFERENCES bill_of_entries(id),
      advance_date TEXT NOT NULL,
      advance_amount REAL NOT NULL,
      adjusted_amount REAL DEFAULT 0,
      remaining_balance REAL,
      aging_days INTEGER,
      status TEXT DEFAULT 'Unadjusted',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- C&F Bills
    CREATE TABLE IF NOT EXISTS cnf_bills (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id),
      cnf_agent_id TEXT REFERENCES cnf_agents(id),
      bill_number TEXT,
      bill_date TEXT,
      bill_received_date TEXT,
      shipment_id TEXT REFERENCES shipments(id),
      lc_id TEXT REFERENCES lcs(id),
      pi_id TEXT REFERENCES proforma_invoices(id),
      commercial_invoice_id TEXT REFERENCES commercial_invoices(id),
      boe_id TEXT REFERENCES bill_of_entries(id),
      customs_station TEXT,
      gross_bill_amount REAL DEFAULT 0,
      service_charge REAL DEFAULT 0,
      commission REAL DEFAULT 0,
      other_approved_charge REAL DEFAULT 0,
      vat_deduction REAL DEFAULT 0,
      tds_deduction REAL DEFAULT 0,
      other_deduction REAL DEFAULT 0,
      net_approved_bill REAL,
      supporting_documents TEXT,
      remarks TEXT,
      status TEXT DEFAULT 'Draft',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- C&F Bill Expense Lines
    CREATE TABLE IF NOT EXISTS cnf_bill_expenses (
      id TEXT PRIMARY KEY,
      cnf_bill_id TEXT NOT NULL REFERENCES cnf_bills(id),
      expense_head TEXT,
      description TEXT,
      supporting_bill_number TEXT,
      supporting_bill_date TEXT,
      amount REAL DEFAULT 0,
      vat REAL DEFAULT 0,
      tds REAL DEFAULT 0,
      approved_amount REAL DEFAULT 0,
      attachment TEXT,
      remarks TEXT
    );

    -- Bill Adjustments
    CREATE TABLE IF NOT EXISTS bill_adjustments (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id),
      cnf_advance_id TEXT REFERENCES cnf_advances(id),
      cnf_bill_id TEXT REFERENCES cnf_bills(id),
      adjustment_date TEXT NOT NULL,
      advance_amount REAL,
      bill_amount REAL,
      adjusted_amount REAL,
      remaining_advance REAL,
      additional_payable REAL,
      reference_type TEXT,
      reference_number TEXT,
      bank_name TEXT,
      person_name TEXT,
      remarks TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- C&F Ledger
    CREATE TABLE IF NOT EXISTS cnf_ledger (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id),
      cnf_agent_id TEXT REFERENCES cnf_agents(id),
      entry_date TEXT NOT NULL,
      reference TEXT,
      shipment_id TEXT REFERENCES shipments(id),
      lc_id TEXT REFERENCES lcs(id),
      boe_id TEXT REFERENCES bill_of_entries(id),
      particulars TEXT,
      advance_amount REAL DEFAULT 0,
      bill_adjustment REAL DEFAULT 0,
      additional_payment REAL DEFAULT 0,
      running_balance REAL DEFAULT 0,
      document_link TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Supplier Invoices
    CREATE TABLE IF NOT EXISTS supplier_invoices (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id),
      supplier_id TEXT REFERENCES suppliers(id),
      invoice_number TEXT NOT NULL,
      invoice_date TEXT,
      shipment_id TEXT REFERENCES shipments(id),
      lc_id TEXT REFERENCES lcs(id),
      currency TEXT DEFAULT 'USD',
      invoice_amount REAL,
      exchange_rate REAL DEFAULT 1,
      bdt_equivalent REAL,
      credit_note REAL DEFAULT 0,
      debit_note REAL DEFAULT 0,
      attachment TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Compliance Documents
    CREATE TABLE IF NOT EXISTS compliance_documents (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id),
      document_name TEXT NOT NULL,
      document_number TEXT,
      authority TEXT,
      issue_date TEXT,
      expiry_date TEXT,
      renewal_due_date TEXT,
      responsible_person TEXT,
      renewal_fee REAL,
      paid_date TEXT,
      status TEXT DEFAULT 'Active',
      attachment TEXT,
      remarks TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Legal Cases
    CREATE TABLE IF NOT EXISTS legal_cases (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id),
      customs_house TEXT,
      boe_id TEXT REFERENCES bill_of_entries(id),
      case_type TEXT,
      case_number TEXT,
      case_date TEXT,
      authority TEXT,
      issue TEXT,
      disputed_amount REAL,
      demand REAL,
      penalty REAL,
      total_exposure REAL,
      advocate TEXT,
      advocate_fee REAL,
      paid REAL DEFAULT 0,
      outstanding REAL,
      hearing_date TEXT,
      next_action_date TEXT,
      status TEXT DEFAULT 'Fresh',
      attachment TEXT,
      remarks TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Documents Vault
    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id),
      document_type TEXT NOT NULL,
      document_name TEXT NOT NULL,
      file_path TEXT,
      file_url TEXT,
      related_module TEXT,
      related_id TEXT,
      uploaded_by TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Audit Log
    CREATE TABLE IF NOT EXISTS audit_log (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      username TEXT,
      action_date TEXT NOT NULL DEFAULT (datetime('now')),
      module TEXT NOT NULL,
      record_id TEXT,
      action TEXT NOT NULL,
      old_value TEXT,
      new_value TEXT,
      ip_address TEXT,
      device TEXT
    );

    -- Sessions
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

function seedData(db: Database.Database) {
  const companyCount = (db.prepare('SELECT COUNT(*) as c FROM companies').get() as { c: number }).c;
  if (companyCount > 0) return;

  const { v4: uuidv4 } = require('uuid');
  const bcrypt = require('bcryptjs');

  // Seed companies
  const companies = [
    { id: uuidv4(), name: 'Divine Carpet & Flooring Ltd.', short_name: 'DCFL' },
    { id: uuidv4(), name: 'Mithu Carpets', short_name: 'MC' },
    { id: uuidv4(), name: 'Reliance Trade International', short_name: 'RTI' },
  ];

  const insertCompany = db.prepare('INSERT INTO companies (id,name,short_name) VALUES (?,?,?)');
  for (const c of companies) {
    insertCompany.run(c.id, c.name, c.short_name);
  }

  // Seed admin user
  const adminId = uuidv4();
  const passwordHash = bcrypt.hashSync('admin123', 10);
  db.prepare(`INSERT INTO users (id,username,email,password_hash,full_name,role) VALUES (?,?,?,?,?,?)`).run(
    adminId, 'admin', 'admin@comtrack.io', passwordHash, 'System Admin', 'admin'
  );

  // Give admin access to all companies
  const insertUC = db.prepare('INSERT INTO user_companies (user_id,company_id) VALUES (?,?)');
  for (const c of companies) {
    insertUC.run(adminId, c.id);
  }
}
