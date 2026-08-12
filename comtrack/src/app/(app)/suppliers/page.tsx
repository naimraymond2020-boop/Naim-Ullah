'use client';

import { useEffect, useState, useCallback } from 'react';
import { useApp } from '@/context/AppContext';

const SUPPLIER_TYPES = ['Raw Material','Finished Goods','Spare Parts','Machinery','Service','Other'];

export default function SuppliersPage() {
  const { selectedCompany } = useApp();
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [form, setForm] = useState({ supplier_name: '', country: '', contact_person: '', email: '', mobile: '', payment_terms: '', currency: 'USD', swift_code: '', supplier_type: 'Raw Material', bank_details: '', status: 'active' });
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    if (!selectedCompany) return;
    setLoading(true);
    const params = new URLSearchParams({ company_id: selectedCompany.id });
    if (searchQ) params.set('q', searchQ);
    const data = await fetch(`/api/suppliers?${params}`).then(r => r.json());
    setSuppliers(data);
    setLoading(false);
  }, [selectedCompany, searchQ]);

  useEffect(() => { const t = setTimeout(fetchData, 300); return () => clearTimeout(t); }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    const res = await fetch('/api/suppliers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, company_id: selectedCompany?.id }) });
    if (res.ok) { setShowForm(false); fetchData(); }
    setSaving(false);
  };

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-black text-gray-800">Suppliers</h1>
        <button onClick={() => setShowForm(true)} className="bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm">+ New</button>
      </div>
      <input value={searchQ} onChange={e => setSearchQ(e.target.value)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mb-4" placeholder="Search suppliers..." />
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-5 py-4 flex items-center justify-between"><h2 className="text-lg font-black">New Supplier</h2><button onClick={() => setShowForm(false)} className="text-gray-400 text-xl">✕</button></div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3">
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Supplier Name *</label><input value={form.supplier_name} onChange={e => setForm({...form, supplier_name: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Country</label><input value={form.country} onChange={e => setForm({...form, country: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Type</label><select value={form.supplier_type} onChange={e => setForm({...form, supplier_type: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">{SUPPLIER_TYPES.map(t => <option key={t}>{t}</option>)}</select></div>
              </div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Contact Person</label><input value={form.contact_person} onChange={e => setForm({...form, contact_person: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Email</label><input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Mobile</label><input value={form.mobile} onChange={e => setForm({...form, mobile: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Currency</label><select value={form.currency} onChange={e => setForm({...form, currency: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"><option>USD</option><option>EUR</option><option>GBP</option><option>CNY</option></select></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">SWIFT Code</label><input value={form.swift_code} onChange={e => setForm({...form, swift_code: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              </div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Payment Terms</label><input value={form.payment_terms} onChange={e => setForm({...form, payment_terms: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="e.g. 30 days LC at sight" /></div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Bank Details</label><textarea value={form.bank_details} onChange={e => setForm({...form, bank_details: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" rows={2} /></div>
              <button type="submit" disabled={saving} className="w-full bg-blue-700 text-white font-bold py-3.5 rounded-xl disabled:opacity-50">{saving ? 'Saving...' : 'Save Supplier'}</button>
            </form>
          </div>
        </div>
      )}
      {loading ? <div className="text-center py-12 text-gray-400">Loading...</div> : suppliers.length === 0 ? (
        <div className="text-center py-12"><div className="text-5xl mb-3">🏭</div><p className="text-gray-400">No suppliers found.</p></div>
      ) : (
        <div className="space-y-2">
          {suppliers.map(s => (
            <div key={s.id} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold text-gray-800">{s.supplier_name}</p>
                  <p className="text-gray-400 text-xs">{s.country} • {s.supplier_type} • {s.currency}</p>
                  {s.contact_person && <p className="text-gray-500 text-xs">{s.contact_person} {s.email ? `• ${s.email}` : ''}</p>}
                  {s.payment_terms && <p className="text-gray-400 text-xs italic">{s.payment_terms}</p>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
