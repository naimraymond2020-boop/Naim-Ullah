'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';

interface DashboardData {
  payments_today: number;
  payments_month: number;
  cnf_advance_outstanding: number;
  pending_cnf_bills: number;
  active_shipments: number;
  pending_customs: number;
  pending_payments: number;
  compliance_expiring: number;
  pending_legal: number;
  upcoming_hearings: any[];
  stale_advances: any[];
  recent_payments: any[];
}

const fmt = (n: number) =>
  new Intl.NumberFormat('en-BD', { maximumFractionDigits: 0 }).format(n || 0);

function StatCard({ label, value, color, href }: { label: string; value: string | number; color: string; href?: string }) {
  const card = (
    <div className={`${color} rounded-2xl p-4 flex flex-col gap-1 shadow-sm`}>
      <div className="text-xs font-medium opacity-80">{label}</div>
      <div className="text-2xl font-black">{value}</div>
    </div>
  );
  return href ? <Link href={href}>{card}</Link> : card;
}

const quickActions = [
  { label: 'New Payment', icon: '💳', href: '/payments?new=1', color: 'bg-blue-600' },
  { label: 'C&F Bill', icon: '📋', href: '/cnf-bills?new=1', color: 'bg-indigo-600' },
  { label: 'C&F Ledger', icon: '📒', href: '/cnf-ledger', color: 'bg-purple-600' },
  { label: 'Shipment', icon: '🚢', href: '/shipments?new=1', color: 'bg-teal-600' },
  { label: 'Supplier', icon: '🏭', href: '/suppliers', color: 'bg-green-600' },
  { label: 'Customs', icon: '🏛️', href: '/shipments?status=Under+Customs+Clearance', color: 'bg-orange-600' },
  { label: 'Legal', icon: '⚖️', href: '/legal', color: 'bg-red-600' },
  { label: 'Compliance', icon: '📜', href: '/compliance', color: 'bg-yellow-600' },
  { label: 'Reports', icon: '📊', href: '/reports', color: 'bg-gray-600' },
];

export default function DashboardPage() {
  const { selectedCompany, user } = useApp();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!selectedCompany) return;
    fetch(`/api/dashboard?company_id=${selectedCompany.id}`)
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, [selectedCompany]);

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Please sign in to continue</p>
          <Link href="/login" className="bg-blue-700 text-white px-6 py-3 rounded-xl font-bold">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-5">
        <h1 className="text-2xl font-black text-gray-800">
          Good {getGreeting()}, {user.full_name.split(' ')[0]} 👋
        </h1>
        <p className="text-gray-500 text-sm">{selectedCompany?.name || 'Select a company'}</p>
      </div>

      {loading && (
        <div className="text-center py-12">
          <div className="text-4xl animate-pulse">⏳</div>
          <p className="text-gray-400 mt-2">Loading dashboard...</p>
        </div>
      )}

      {!loading && data && (
        <>
          {/* Key Metrics */}
          <section className="mb-5">
            <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">Today&apos;s Summary</h2>
            <div className="grid grid-cols-2 gap-3">
              <StatCard label="Payments Today" value={`৳ ${fmt(data.payments_today)}`} color="bg-blue-50 text-blue-900" href="/payments" />
              <StatCard label="This Month" value={`৳ ${fmt(data.payments_month)}`} color="bg-green-50 text-green-900" href="/payments" />
              <StatCard label="C&F Outstanding" value={`৳ ${fmt(data.cnf_advance_outstanding)}`} color={data.cnf_advance_outstanding > 0 ? 'bg-amber-50 text-amber-900' : 'bg-gray-50 text-gray-700'} href="/cnf-advances" />
              <StatCard label="Pending C&F Bills" value={data.pending_cnf_bills} color={data.pending_cnf_bills > 0 ? 'bg-red-50 text-red-900' : 'bg-gray-50 text-gray-700'} href="/cnf-bills" />
              <StatCard label="Active Shipments" value={data.active_shipments} color="bg-purple-50 text-purple-900" href="/shipments" />
              <StatCard label="Pending Customs" value={data.pending_customs} color={data.pending_customs > 0 ? 'bg-orange-50 text-orange-900' : 'bg-gray-50 text-gray-700'} href="/shipments" />
              <StatCard label="Pending Approvals" value={data.pending_payments} color={data.pending_payments > 0 ? 'bg-yellow-50 text-yellow-900' : 'bg-gray-50 text-gray-700'} href="/payments" />
              <StatCard label="Compliance Due" value={data.compliance_expiring} color={data.compliance_expiring > 0 ? 'bg-red-50 text-red-900' : 'bg-gray-50 text-gray-700'} href="/compliance" />
            </div>
          </section>

          {/* Alerts */}
          {data.stale_advances.length > 0 && (
            <section className="mb-5">
              <h2 className="text-sm font-bold text-amber-600 uppercase tracking-wider mb-3">⚠️ Alerts</h2>
              <div className="space-y-2">
                {data.stale_advances.map((adv) => (
                  <Link key={adv.id} href="/cnf-advances">
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex justify-between items-center">
                      <div>
                        <p className="font-semibold text-amber-800 text-sm">{adv.agent_name}</p>
                        <p className="text-amber-600 text-xs">Advance pending {adv.aging_days} days</p>
                      </div>
                      <div className="text-right">
                        <p className="font-black text-amber-900">৳ {fmt(adv.remaining_balance)}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${adv.aging_days > 30 ? 'bg-red-100 text-red-700' : adv.aging_days > 15 ? 'bg-orange-100 text-orange-700' : 'bg-amber-100 text-amber-700'}`}>
                          {adv.aging_days > 30 ? '🔴 Critical' : adv.aging_days > 15 ? '🟠 Attention' : '🟡 Review'}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Upcoming Hearings */}
          {data.upcoming_hearings.length > 0 && (
            <section className="mb-5">
              <h2 className="text-sm font-bold text-red-600 uppercase tracking-wider mb-3">⚖️ Upcoming Hearings</h2>
              <div className="space-y-2">
                {data.upcoming_hearings.map((c) => (
                  <Link key={c.id} href="/legal">
                    <div className="bg-red-50 border border-red-200 rounded-xl p-3">
                      <p className="font-semibold text-red-800 text-sm">{c.case_type} — {c.case_number}</p>
                      <p className="text-red-600 text-xs">{c.hearing_date} • {c.authority}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Quick Actions */}
          <section className="mb-5">
            <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">Quick Actions</h2>
            <div className="grid grid-cols-3 gap-2">
              {quickActions.map((action) => (
                <Link key={action.href} href={action.href}>
                  <div className={`${action.color} text-white rounded-xl p-3 flex flex-col items-center gap-1.5 active:scale-95 transition-transform`}>
                    <span className="text-2xl">{action.icon}</span>
                    <span className="text-xs font-semibold text-center leading-tight">{action.label}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Recent Payments */}
          {data.recent_payments.length > 0 && (
            <section className="mb-5">
              <div className="flex justify-between items-center mb-3">
                <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider">Recent Payments</h2>
                <Link href="/payments" className="text-blue-600 text-xs font-medium">View All →</Link>
              </div>
              <div className="space-y-2">
                {data.recent_payments.map((p) => (
                  <div key={p.id} className="bg-white border border-gray-100 rounded-xl p-3 flex justify-between items-center shadow-sm">
                    <div>
                      <p className="font-semibold text-gray-800 text-sm">{p.party_name || 'Unknown'}</p>
                      <p className="text-gray-400 text-xs">{p.payment_date} • {p.payment_category}</p>
                      {p.cheque_number && <p className="text-gray-400 text-xs">Chq: {p.cheque_number}</p>}
                    </div>
                    <div className="text-right">
                      <p className="font-black text-gray-800">৳ {fmt(p.amount)}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        p.status === 'Approved' ? 'bg-green-100 text-green-700' :
                        p.status === 'Draft' ? 'bg-gray-100 text-gray-600' :
                        p.status === 'Rejected' ? 'bg-red-100 text-red-700' :
                        'bg-blue-100 text-blue-700'
                      }`}>{p.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Morning';
  if (h < 17) return 'Afternoon';
  return 'Evening';
}
