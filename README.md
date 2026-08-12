# ComTrack

**Commercial, C&F, Supplier & Compliance Manager**

> *Pay. Verify. Adjust. Track.*

ComTrack is a production-ready, mobile-first web application for complete commercial transaction management — covering Import, C&F, Supplier, Banking, Customs, Legal, and Compliance workflows.

---

## Features (Phase 1)

### Core Modules
- **Multi-Company Support** — Divine Carpet & Flooring Ltd., Mithu Carpets, Reliance Trade International (and more)
- **User Access Control** — Admin, Commercial Manager, Commercial Executive, Accounts, Management roles
- **Party Master** — C&F Agents, Suppliers, Shipping Lines, Banks, and other party types
- **Supplier Master** — Full supplier database with bank details, payment terms, and currencies
- **C&F Agent Master** — License tracking with expiry alerts
- **Shipment Master** — Auto-generated Shipment IDs (e.g., DCFL-IMP-2026-0001)
- **LC/TT Module** — Letter of Credit tracking with expiry alerts
- **Payment Entry** — Full payment workflow: Draft → Verified → Approved → Posted
- **C&F Advance Register** — Track advances with aging analysis
- **C&F Bill Entry** — With expense line breakdowns and net bill calculation
- **Automatic Bill Adjustment** — Smart advance-bill matching engine
- **C&F Ledger** — Full running balance ledger view
- **Compliance Tracker** — Document expiry alerts (30/15/7 days)
- **Legal Case Management** — Full case lifecycle tracking
- **Dashboard** — Real-time KPIs, alerts, and quick actions
- **Reports** — Payment register, C&F outstanding, shipment expenses, compliance, audit log
- **CSV Export** — All reports exportable
- **Document Upload** — PDF, JPG, PNG support
- **Audit Log** — Full action tracking
- **Duplicate Detection** — Cheque number, bill number, invoice duplicate alerts

### Mobile-First PWA
- Installable on iPhone via Safari → Add to Home Screen
- Standalone app experience
- Service Worker for offline support
- Large touch-friendly buttons

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16 + React + TypeScript |
| Styling | Tailwind CSS |
| Backend | Next.js API Routes |
| Database | SQLite (better-sqlite3) — upgradeable to PostgreSQL |
| Auth | JWT (jose) + bcryptjs |
| PWA | Web App Manifest + Service Worker |

---

## Getting Started

```bash
cd comtrack
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

**Default Login:** `admin` / `admin123`

---

## Project Structure

```
comtrack/
├── src/
│   ├── app/
│   │   ├── (app)/          # Authenticated app pages
│   │   │   ├── dashboard/
│   │   │   ├── payments/
│   │   │   ├── cnf-advances/
│   │   │   ├── cnf-bills/
│   │   │   ├── cnf-ledger/
│   │   │   ├── shipments/
│   │   │   ├── lcs/
│   │   │   ├── suppliers/
│   │   │   ├── parties/
│   │   │   ├── cnf-agents/
│   │   │   ├── compliance/
│   │   │   ├── legal/
│   │   │   ├── reports/
│   │   │   └── settings/
│   │   ├── api/            # REST API routes
│   │   └── login/
│   ├── lib/
│   │   ├── db.ts           # SQLite schema + seed
│   │   ├── auth.ts         # JWT authentication
│   │   └── audit.ts        # Audit log + duplicate detection
│   ├── context/
│   │   └── AppContext.tsx  # Global state (user, company)
│   └── components/
│       └── Navigation.tsx  # Sidebar + mobile nav
├── public/
│   ├── manifest.json       # PWA manifest
│   ├── sw.js              # Service worker
│   └── icons/             # App icons
└── data/                  # SQLite database (auto-created)
```

---

## Workflow

```
Supplier → PI → LC/TT → Shipment → Commercial Invoice → Bill of Entry
→ Duty & Tax → Shipping Agent Bill → Port Bill → C&F Agent Misc.
→ Total Bill → Advance Payment → C&F Bill → Bill Adjustment
→ Outstanding Balance → Final Ledger → Report
```

---

## Phase 2 (Planned)

- Real OCR for cheque/bill scanning
- Camera capture on iPhone
- Bangla voice entry (Whisper API)
- AI assistant for natural language queries
- Supplier invoice OCR
- Bank Guarantee module
- Landed Cost calculator
- AI fraud detection
- Push notifications
- PostgreSQL migration

---

## Companies Supported

- Divine Carpet & Flooring Ltd. (DCFL)
- Mithu Carpets (MC)
- Reliance Trade International (RTI)
- + Add more via Admin panel

---

## Security

- Passwords hashed with bcrypt
- JWT session tokens (8 hour expiry, HttpOnly cookies)
- Role-based access control
- File upload validation (type + size limits)
- Audit trail for all actions
- Financial records cannot be deleted

