'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { useApp } from '@/context/AppContext';

const fmt = (n: number) => new Intl.NumberFormat('en-BD', { maximumFractionDigits: 0 }).format(n || 0);

function CnfBillsPageInner() {
  const { selectedCompany, user } = useApp();
  const searchParams = useSearchParams();
  const [bills, setBills] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);
  const [advances, setAdvances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(searchParams.get('new') === '1');
  const [showAdjForm, setShowAdjForm] = useState<string | null>(null);
  const [form, setForm] = useState({
    cnf_agent_id: '', bill_number: '', bill_date: new Date().toISOString().split('T')[0],
    bill_received_date: '', shipment_id: '', customs_station: '',
    gross_bill_amount: '', service_charge: '', commission: '', other_approved_charge: '',
    vat_deduction: '', tds_deduction: '', other_deduction: '', remarks: '',
  });
  const [adjForm, setAdjForm] = useState({ cnf_advance_id: '', adjustment_date: new Date().toISOString().split('T')[0], reference_type: '', reference_number: '', bank_name: '', person_name: '', remarks: '' });
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    if (!selectedCompany) return;
    setLoading(true);
    const [bRes, aRes, sRes, advRes] = await Promise.all([
      fetch(`/api/cnf-bills?company_id=${selectedCompany.id}`).then(r => r.json()),
      fetch(`/api/cnf-agents?company_id=${selectedCompany.id}`).then(r => r.json()),
      fetch(`/api/shipments?company_id=${selectedCompany.id}`).then(r => r.json()),
      fetch(`/api/cnf-advances?company_id=${selectedCompany.id}&status=Unadjusted`).then(r => r.json()),
    ]);
    setBills(bRes); setAgents(aRes); setShipments(sRes); setAdvances(advRes);
    setLoading(false);
  }, [selectedCompany]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const calcNet = () => {
    const g = parseFloat(form.gross_bill_amount) || 0;
    const sc = parseFloat(form.service_charge) || 0;
    const com = parseFloat(form.commission) || 0;
    const oa = parseFloat(form.other_approved_charge) || 0;
    const vat = parseFloat(form.vat_deduction) || 0;
    const tds = parseFloat(form.tds_deduction) || 0;
    const od = parseFloat(form.other_deduction) || 0;
    return g + sc + com + oa - vat - tds - od;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch('/api/cnf-bills', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, company_id: selectedCompany?.id, gross_bill_amount: parseFloat(form.gross_bill_amount) || 0, service_charge: parseFloat(form.service_charge) || 0, commission: parseFloat(form.commission) || 0, other_approved_charge: parseFloat(form.other_approved_charge) || 0, vat_deduction: parseFloat(form.vat_deduction) || 0, tds_deduction: parseFloat(form.tds_deduction) || 0, other_deduction: parseFloat(form.other_deduction) || 0 }),
    });
    if (res.ok) { setShowForm(false); fetchData(); }
    setSaving(false);
  };

  const handleApprove = async (id: string) => {
    await fetch('/api/cnf-bills', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, action: 'approve' }) });
    fetchData();
  };

  const handleAdjust = async (billId: string) => {
    setSaving(true);
    const res = await fetch('/api/adjustments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...adjForm, cnf_bill_id: billId }),
    });
    if (res.ok) { setShowAdjForm(null); fetchData(); }
    setSaving(false);
  };

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-black text-gray-800">C&F Bills</h1>
          <p className="text-gray-500 text-sm">{selectedCompany?.name}</p>
        </div>
        <button onClick={() => setShowForm(true)} className="bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm">+ New Bill</button>
      </div>

      {/* New Bill Form */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between rounded-t-2xl">
              <h2 className="text-lg font-black">New C&F Bill</h2>
              <button onClick={() => setShowForm(false)} className="text-gray-400 text-xl">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">C&F Agent *</label>
                <select value={form.cnf_agent_id} onChange={e => setForm({...form, cnf_agent_id: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required>
                  <option value="">Select agent</option>
                  {agents.map(a => <option key={a.id} value={a.id}>{a.agent_name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Bill Number</label>
                  <input value={form.bill_number} onChange={e => setForm({...form, bill_number: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="Bill#" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Bill Date</label>
                  <input type="date" value={form.bill_date} onChange={e => setForm({...form, bill_date: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Shipment</label>
                <select value={form.shipment_id} onChange={e => setForm({...form, shipment_id: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                  <option value="">No shipment</option>
                  {shipments.map(s => <option key={s.id} value={s.id}>{s.shipment_no} - {s.product_name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Customs Station</label>
                <select value={form.customs_station} onChange={e => setForm({...form, customs_station: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                  <option value="">Select</option>
                  <option>Chattogram Customs House</option>
                  <option>ICD Kamalapur</option>
                  <option>Dhaka Airport Customs</option>
                  <option>Benapole Customs</option>
                  <option>Mongla Customs</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Gross Amount *</label>
                  <input type="number" value={form.gross_bill_amount} onChange={e => setForm({...form, gross_bill_amount: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="0" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Service Charge</label>
                  <input type="number" value={form.service_charge} onChange={e => setForm({...form, service_charge: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="0" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Commission</label>
                  <input type="number" value={form.commission} onChange={e => setForm({...form, commission: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="0" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">VAT Deduction</label>
                  <input type="number" value={form.vat_deduction} onChange={e => setForm({...form, vat_deduction: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="0" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">TDS Deduction</label>
                  <input type="number" value={form.tds_deduction} onChange={e => setForm({...form, tds_deduction: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="0" />
                </div>
              </div>
              <div className="bg-blue-50 rounded-xl p-3">
                <div className="flex justify-between">
                  <span className="text-sm font-semibold text-blue-700">Net Approved Bill</span>
                  <span className="text-lg font-black text-blue-900">৳ {fmt(calcNet())}</span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Remarks</label>
                <textarea value={form.remarks} onChange={e => setForm({...form, remarks: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" rows={2} />
              </div>
              <button type="submit" disabled={saving} className="w-full bg-blue-700 text-white font-bold py-3.5 rounded-xl disabled:opacity-50">
                {saving ? 'Saving...' : 'Save Bill'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Bill Adjustment Modal */}
      {showAdjForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between">
              <h2 className="text-lg font-black">Bill Adjustment</h2>
              <button onClick={() => setShowAdjForm(null)} className="text-gray-400 text-xl">✕</button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Select Advance *</label>
                <select value={adjForm.cnf_advance_id} onChange={e => setAdjForm({...adjForm, cnf_advance_id: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required>
                  <option value="">Select available advance</option>
                  {advances.map(a => <option key={a.id} value={a.id}>{a.agent_name} — ৳ {fmt(a.remaining_balance)} remaining</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Adjustment Date</label>
                <input type="date" value={adjForm.adjustment_date} onChange={e => setAdjForm({...adjForm, adjustment_date: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Ref. Type</label>
                  <select value={adjForm.reference_type} onChange={e => setAdjForm({...adjForm, reference_type: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                    <option value="">Select</option>
                    <option>Cheque</option><option>Cash</option><option>Adjustment</option><option>Bank Transfer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Reference No.</label>
                  <input value={adjForm.reference_number} onChange={e => setAdjForm({...adjForm, reference_number: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="Chq/ref number" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Bank Name</label>
                <input value={adjForm.bank_name} onChange={e => setAdjForm({...adjForm, bank_name: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Person Name</label>
                <input value={adjForm.person_name} onChange={e => setAdjForm({...adjForm, person_name: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
              </div>
              <button onClick={() => handleAdjust(showAdjForm)} disabled={saving || !adjForm.cnf_advance_id} className="w-full bg-green-700 text-white font-bold py-3.5 rounded-xl disabled:opacity-50">
                {saving ? 'Processing...' : 'Process Adjustment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : bills.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-5xl mb-3">📋</div>
          <p className="text-gray-400">No C&F bills found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {bills.map((b) => (
            <div key={b.id} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-bold text-gray-800">{b.agent_name}</p>
                  <p className="text-gray-400 text-xs">{b.bill_date} {b.bill_number ? `• Bill# ${b.bill_number}` : ''}</p>
                  {b.shipment_no && <p className="text-gray-400 text-xs">📦 {b.shipment_no}</p>}
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                  b.status === 'Approved' ? 'bg-green-100 text-green-700' :
                  b.status === 'Adjusted' ? 'bg-purple-100 text-purple-700' :
                  b.status === 'Draft' ? 'bg-gray-100 text-gray-600' :
                  'bg-blue-100 text-blue-700'
                }`}>{b.status}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-center mb-2">
                <div>
                  <p className="text-xs text-gray-400">Gross Bill</p>
                  <p className="font-bold text-gray-800">৳ {fmt(b.gross_bill_amount)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Net Approved</p>
                  <p className="font-black text-blue-800">৳ {fmt(b.net_approved_bill)}</p>
                </div>
              </div>
              {/* Action buttons */}
              {user && ['admin','commercial_manager'].includes(user.role) && b.status === 'Draft' && (
                <button onClick={() => handleApprove(b.id)} className="w-full bg-green-50 text-green-700 font-semibold py-1.5 rounded-lg text-xs mb-1">✓ Approve Bill</button>
              )}
              {b.status === 'Approved' && (
                <button onClick={() => setShowAdjForm(b.id)} className="w-full bg-blue-50 text-blue-700 font-semibold py-1.5 rounded-lg text-xs">⟺ Adjust Against Advance</button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { Suspense } from 'react';
export default function CnfBillsPage() { return <Suspense><CnfBillsPageInner /></Suspense>; }
