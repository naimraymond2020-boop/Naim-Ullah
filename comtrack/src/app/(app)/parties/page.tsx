'use client';

import { useEffect, useState, useCallback } from 'react';
import { useApp } from '@/context/AppContext';

const PARTY_TYPES = ['C&F Agent','Supplier','Shipping Line','Transporter','Port Service Provider','Labour Contractor','Legal Advocate','Compliance Consultant','Customs-related Vendor','Bank','Other Vendor'];

export default function PartiesPage() {
  const { selectedCompany } = useApp();
  const [parties, setParties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filterType, setFilterType] = useState('');
  const [searchQ, setSearchQ] = useState('');
  const [form, setForm] = useState({ party_name: '', party_type: 'C&F Agent', contact_person: '', mobile: '', email: '', address: '', country: 'Bangladesh', bank_name: '', bank_account: '', remarks: '' });
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    if (!selectedCompany) return;
    setLoading(true);
    const params = new URLSearchParams({ company_id: selectedCompany.id });
    if (filterType) params.set('party_type', filterType);
    if (searchQ) params.set('q', searchQ);
    const data = await fetch(`/api/parties?${params}`).then(r => r.json());
    setParties(data);
    setLoading(false);
  }, [selectedCompany, filterType, searchQ]);

  useEffect(() => { const t = setTimeout(fetchData, 300); return () => clearTimeout(t); }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    const res = await fetch('/api/parties', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, company_id: selectedCompany?.id }) });
    if (res.ok) { setShowForm(false); fetchData(); setForm({ party_name: '', party_type: 'C&F Agent', contact_person: '', mobile: '', email: '', address: '', country: 'Bangladesh', bank_name: '', bank_account: '', remarks: '' }); }
    setSaving(false);
  };

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-black text-gray-800">Party Master</h1>
        <button onClick={() => setShowForm(true)} className="bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm">+ New</button>
      </div>
      <div className="flex gap-2 mb-4">
        <input value={searchQ} onChange={e => setSearchQ(e.target.value)} className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="Search parties..." />
        <select value={filterType} onChange={e => setFilterType(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">All Types</option>
          {PARTY_TYPES.map(t => <option key={t}>{t}</option>)}
        </select>
      </div>
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-5 py-4 flex items-center justify-between"><h2 className="text-lg font-black">New Party</h2><button onClick={() => setShowForm(false)} className="text-gray-400 text-xl">✕</button></div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3">
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Party Name *</label><input value={form.party_name} onChange={e => setForm({...form, party_name: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required /></div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Party Type *</label><select value={form.party_type} onChange={e => setForm({...form, party_type: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">{PARTY_TYPES.map(t => <option key={t}>{t}</option>)}</select></div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Contact Person</label><input value={form.contact_person} onChange={e => setForm({...form, contact_person: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Mobile</label><input value={form.mobile} onChange={e => setForm({...form, mobile: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Email</label><input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              </div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Address</label><textarea value={form.address} onChange={e => setForm({...form, address: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" rows={2} /></div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Bank Name</label><input value={form.bank_name} onChange={e => setForm({...form, bank_name: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Bank Account</label><input value={form.bank_account} onChange={e => setForm({...form, bank_account: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Remarks</label><textarea value={form.remarks} onChange={e => setForm({...form, remarks: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" rows={2} /></div>
              <button type="submit" disabled={saving} className="w-full bg-blue-700 text-white font-bold py-3.5 rounded-xl disabled:opacity-50">{saving ? 'Saving...' : 'Save Party'}</button>
            </form>
          </div>
        </div>
      )}
      {loading ? <div className="text-center py-12 text-gray-400">Loading...</div> : parties.length === 0 ? (
        <div className="text-center py-12"><div className="text-5xl mb-3">👥</div><p className="text-gray-400">No parties found.</p></div>
      ) : (
        <div className="space-y-2">
          {parties.map(p => (
            <div key={p.id} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold text-gray-800">{p.party_name}</p>
                  <p className="text-gray-400 text-xs">{p.party_type}</p>
                  {p.contact_person && <p className="text-gray-500 text-xs">{p.contact_person} {p.mobile ? `• ${p.mobile}` : ''}</p>}
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${p.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{p.is_active ? 'Active' : 'Inactive'}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
