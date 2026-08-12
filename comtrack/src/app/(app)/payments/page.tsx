'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { useApp } from '@/context/AppContext';

interface Payment {
  id: string;
  payment_date: string;
  party_name: string;
  party_type: string;
  payment_category: string;
  amount: number;
  currency: string;
  payment_mode: string;
  cheque_number?: string;
  bank?: string;
  shipment_no?: string;
  status: string;
  remarks?: string;
  entry_by?: string;
  verified_by?: string;
  approved_by?: string;
}

const CATEGORIES = ['C&F Advance','C&F Bill Payment','Supplier Payment','Customs Duty','Shipping Line','Port Expense','Airport Expense','ICD Expense','Transport','Labour','Legal','Compliance','Bank Charge','Other'];
const MODES = ['Cheque','Cash','Bank Transfer','BEFTN','RTGS','TT','Pay Order','Other'];
const STATUSES = ['Draft','Submitted','Verified','Approved','Rejected','Cancelled'];

const fmt = (n: number) => new Intl.NumberFormat('en-BD', { maximumFractionDigits: 0 }).format(n || 0);

function PaymentsPageInner() {
  const { selectedCompany, user } = useApp();
  const searchParams = useSearchParams();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(searchParams.get('new') === '1');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [form, setForm] = useState({
    payment_date: new Date().toISOString().split('T')[0],
    party_name: '', party_type: 'C&F Agent', payment_category: 'C&F Advance',
    payment_purpose: '', amount: '', currency: 'BDT', payment_mode: 'Cheque',
    bank: '', cheque_number: '', cheque_date: '', voucher_number: '',
    remarks: '', cnf_agent_id: '', shipment_id: '',
  });
  const [agents, setAgents] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);
  const [parties, setParties] = useState<any[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    if (!selectedCompany) return;
    setLoading(true);
    const params = new URLSearchParams({ company_id: selectedCompany.id });
    if (filterStatus) params.set('status', filterStatus);
    if (filterCategory) params.set('category', filterCategory);
    const [pRes, aRes, sRes, ptRes] = await Promise.all([
      fetch(`/api/payments?${params}`).then(r => r.json()),
      fetch(`/api/cnf-agents?company_id=${selectedCompany.id}`).then(r => r.json()),
      fetch(`/api/shipments?company_id=${selectedCompany.id}`).then(r => r.json()),
      fetch(`/api/parties?company_id=${selectedCompany.id}`).then(r => r.json()),
    ]);
    setPayments(pRes);
    setAgents(aRes);
    setShipments(sRes);
    setParties(ptRes);
    setLoading(false);
  }, [selectedCompany, filterStatus, filterCategory]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setWarnings([]);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, amount: parseFloat(form.amount), company_id: selectedCompany?.id }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.warnings?.length) setWarnings(data.warnings);
        setShowForm(false);
        fetchData();
        setForm({ payment_date: new Date().toISOString().split('T')[0], party_name: '', party_type: 'C&F Agent', payment_category: 'C&F Advance', payment_purpose: '', amount: '', currency: 'BDT', payment_mode: 'Cheque', bank: '', cheque_number: '', cheque_date: '', voucher_number: '', remarks: '', cnf_agent_id: '', shipment_id: '' });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (id: string, action: string) => {
    await fetch('/api/payments', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action }),
    });
    fetchData();
  };

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-black text-gray-800">Payments</h1>
          <p className="text-gray-500 text-sm">{selectedCompany?.name}</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm active:scale-95 transition-transform"
        >
          + New Payment
        </button>
      </div>

      {warnings.length > 0 && (
        <div className="mb-4 bg-amber-50 border border-amber-200 rounded-xl p-3">
          {warnings.map((w, i) => <p key={i} className="text-amber-800 text-sm">⚠️ {w}</p>)}
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white min-w-[120px]">
          <option value="">All Status</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white min-w-[140px]">
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* New Payment Form */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between rounded-t-2xl">
              <h2 className="text-lg font-black">New Payment</h2>
              <button onClick={() => setShowForm(false)} className="text-gray-400 text-xl">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Date *</label>
                  <input type="date" value={form.payment_date} onChange={e => setForm({...form, payment_date: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Currency</label>
                  <select value={form.currency} onChange={e => setForm({...form, currency: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                    <option>BDT</option><option>USD</option><option>EUR</option><option>GBP</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Category *</label>
                <select value={form.payment_category} onChange={e => setForm({...form, payment_category: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Party Name *</label>
                <input list="party-list" value={form.party_name} onChange={e => setForm({...form, party_name: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="Type or select party" required />
                <datalist id="party-list">
                  {[...agents.map(a => a.agent_name), ...parties.map(p => p.party_name)].map(n => <option key={n} value={n} />)}
                </datalist>
              </div>

              {form.payment_category === 'C&F Advance' && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">C&F Agent</label>
                  <select value={form.cnf_agent_id} onChange={e => {
                    const agent = agents.find(a => a.id === e.target.value);
                    setForm({...form, cnf_agent_id: e.target.value, party_name: agent?.agent_name || form.party_name});
                  }} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                    <option value="">Select C&F Agent</option>
                    {agents.map(a => <option key={a.id} value={a.id}>{a.agent_name}</option>)}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Shipment</label>
                <select value={form.shipment_id} onChange={e => setForm({...form, shipment_id: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                  <option value="">No shipment</option>
                  {shipments.map(s => <option key={s.id} value={s.id}>{s.shipment_no} - {s.product_name}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Amount *</label>
                <input type="number" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="0.00" required min="0" step="0.01" />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Payment Mode *</label>
                <select value={form.payment_mode} onChange={e => setForm({...form, payment_mode: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                  {MODES.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>

              {(form.payment_mode === 'Cheque' || form.payment_mode === 'Pay Order') && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Cheque No.</label>
                    <input value={form.cheque_number} onChange={e => setForm({...form, cheque_number: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="Cheque number" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Cheque Date</label>
                    <input type="date" value={form.cheque_date} onChange={e => setForm({...form, cheque_date: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Bank</label>
                <input value={form.bank} onChange={e => setForm({...form, bank: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="Bank name" />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Purpose</label>
                <input value={form.payment_purpose} onChange={e => setForm({...form, payment_purpose: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="Payment purpose" />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Remarks</label>
                <textarea value={form.remarks} onChange={e => setForm({...form, remarks: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" rows={2} placeholder="Any notes..." />
              </div>

              <button type="submit" disabled={saving} className="w-full bg-blue-700 text-white font-bold py-3.5 rounded-xl disabled:opacity-50">
                {saving ? 'Saving...' : 'Save Payment (Draft)'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Payment List */}
      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : payments.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-5xl mb-3">💳</div>
          <p className="text-gray-400">No payments found. Create your first payment.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {payments.map((p) => (
            <div key={p.id} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-bold text-gray-800">{p.party_name}</p>
                  <p className="text-gray-400 text-xs">{p.payment_date} • {p.payment_category}</p>
                  {p.shipment_no && <p className="text-gray-400 text-xs">📦 {p.shipment_no}</p>}
                  {p.cheque_number && <p className="text-gray-400 text-xs">🔖 Chq: {p.cheque_number} {p.bank ? `• ${p.bank}` : ''}</p>}
                </div>
                <div className="text-right">
                  <p className="font-black text-gray-800 text-lg">৳ {fmt(p.amount)}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    p.status === 'Approved' ? 'bg-green-100 text-green-700' :
                    p.status === 'Draft' ? 'bg-gray-100 text-gray-600' :
                    p.status === 'Rejected' ? 'bg-red-100 text-red-700' :
                    p.status === 'Verified' ? 'bg-blue-100 text-blue-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>{p.status}</span>
                </div>
              </div>
              {p.remarks && <p className="text-gray-500 text-xs mb-2 italic">{p.remarks}</p>}
              {/* Approval workflow */}
              {user && ['admin','commercial_manager','accounts'].includes(user.role) && p.status === 'Draft' && (
                <div className="flex gap-2 mt-2">
                  <button onClick={() => handleApprove(p.id, 'verify')} className="flex-1 bg-blue-50 text-blue-700 font-semibold py-1.5 rounded-lg text-xs">Verify</button>
                  <button onClick={() => handleApprove(p.id, 'reject')} className="flex-1 bg-red-50 text-red-700 font-semibold py-1.5 rounded-lg text-xs">Reject</button>
                </div>
              )}
              {user && ['admin','commercial_manager'].includes(user.role) && p.status === 'Verified' && (
                <button onClick={() => handleApprove(p.id, 'approve')} className="w-full bg-green-50 text-green-700 font-semibold py-1.5 rounded-lg text-xs mt-2">✓ Approve</button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { Suspense } from 'react';
export default function PaymentsPage() { return <Suspense><PaymentsPageInner /></Suspense>; }
