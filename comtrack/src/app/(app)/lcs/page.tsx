'use client';

import { useEffect, useState, useCallback } from 'react';
import { useApp } from '@/context/AppContext';

const LC_TYPES = ['Sight','Deferred','UPAS','Usance','Back-to-Back','Other'];

export default function LcsPage() {
  const { selectedCompany } = useApp();
  const [lcs, setLcs] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ lc_number: '', lc_opening_date: '', supplier_id: '', shipment_id: '', lc_value: '', currency: 'USD', bank_name: '', branch: '', lc_type: 'Sight', tenor: '', expiry_date: '', last_shipment_date: '', margin: '', commission: '', lc_status: 'Active' });
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    if (!selectedCompany) return;
    setLoading(true);
    const [lRes, sRes, shRes] = await Promise.all([
      fetch(`/api/lcs?company_id=${selectedCompany.id}`).then(r => r.json()),
      fetch(`/api/suppliers?company_id=${selectedCompany.id}`).then(r => r.json()),
      fetch(`/api/shipments?company_id=${selectedCompany.id}`).then(r => r.json()),
    ]);
    setLcs(lRes); setSuppliers(sRes); setShipments(shRes);
    setLoading(false);
  }, [selectedCompany]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    const res = await fetch('/api/lcs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, company_id: selectedCompany?.id, lc_value: parseFloat(form.lc_value) || 0, margin: parseFloat(form.margin) || 0, commission: parseFloat(form.commission) || 0 }) });
    if (res.ok) { setShowForm(false); fetchData(); }
    setSaving(false);
  };

  const isExpiringSoon = (dateStr: string) => {
    if (!dateStr) return false;
    return (new Date(dateStr).getTime() - Date.now()) < 30 * 24 * 60 * 60 * 1000;
  };

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-black text-gray-800">LC / TT</h1>
        <button onClick={() => setShowForm(true)} className="bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm">+ New LC</button>
      </div>
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-5 py-4 flex items-center justify-between"><h2 className="text-lg font-black">New LC</h2><button onClick={() => setShowForm(false)} className="text-gray-400 text-xl">✕</button></div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3">
              <div><label className="block text-xs font-medium text-gray-600 mb-1">LC Number *</label><input value={form.lc_number} onChange={e => setForm({...form, lc_number: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Opening Date</label><input type="date" value={form.lc_opening_date} onChange={e => setForm({...form, lc_opening_date: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">LC Type</label><select value={form.lc_type} onChange={e => setForm({...form, lc_type: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">{LC_TYPES.map(t => <option key={t}>{t}</option>)}</select></div>
              </div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Supplier</label><select value={form.supplier_id} onChange={e => setForm({...form, supplier_id: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"><option value="">Select supplier</option>{suppliers.map(s => <option key={s.id} value={s.id}>{s.supplier_name}</option>)}</select></div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Shipment</label><select value={form.shipment_id} onChange={e => setForm({...form, shipment_id: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"><option value="">Select shipment</option>{shipments.map(s => <option key={s.id} value={s.id}>{s.shipment_no} - {s.product_name}</option>)}</select></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-600 mb-1">LC Value *</label><input type="number" value={form.lc_value} onChange={e => setForm({...form, lc_value: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Currency</label><select value={form.currency} onChange={e => setForm({...form, currency: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"><option>USD</option><option>EUR</option><option>GBP</option></select></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Bank Name</label><input value={form.bank_name} onChange={e => setForm({...form, bank_name: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Expiry Date</label><input type="date" value={form.expiry_date} onChange={e => setForm({...form, expiry_date: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Margin (%)</label><input type="number" value={form.margin} onChange={e => setForm({...form, margin: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Commission (%)</label><input type="number" value={form.commission} onChange={e => setForm({...form, commission: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              </div>
              <button type="submit" disabled={saving} className="w-full bg-blue-700 text-white font-bold py-3.5 rounded-xl disabled:opacity-50">{saving ? 'Saving...' : 'Save LC'}</button>
            </form>
          </div>
        </div>
      )}
      {loading ? <div className="text-center py-12 text-gray-400">Loading...</div> : lcs.length === 0 ? (
        <div className="text-center py-12"><div className="text-5xl mb-3">🏦</div><p className="text-gray-400">No LCs found.</p></div>
      ) : (
        <div className="space-y-2">
          {lcs.map(lc => (
            <div key={lc.id} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-mono text-blue-600 text-sm font-bold">{lc.lc_number}</p>
                  <p className="text-gray-400 text-xs">{lc.supplier_name} • {lc.lc_type} • {lc.currency}</p>
                  {lc.bank_name && <p className="text-gray-400 text-xs">🏦 {lc.bank_name}</p>}
                  {lc.expiry_date && <p className="text-gray-400 text-xs">Expires: {lc.expiry_date}</p>}
                  {lc.shipment_no && <p className="text-gray-400 text-xs">📦 {lc.shipment_no}</p>}
                </div>
                <div className="text-right">
                  <p className="font-black text-gray-800">{lc.currency} {new Intl.NumberFormat().format(lc.lc_value)}</p>
                  <div className="flex flex-col gap-1 mt-1">
                    {isExpiringSoon(lc.expiry_date) && <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">⚠️ Expiring</span>}
                    <span className={`text-xs px-2 py-0.5 rounded-full ${lc.lc_status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{lc.lc_status}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
