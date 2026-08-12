'use client';

import { useEffect, useState, useCallback } from 'react';
import { useApp } from '@/context/AppContext';

const COMPLIANCE_DOCS = ['Trade License','Certificate of Incorporation','TIN','BIN','IRC','ERC','Chamber Membership','Labour License','Factory License','Environment Clearance','Fire License','Boiler Certificate','Customs Bond License','BSTI','EPB','BTMA','Other'];

export default function CompliancePage() {
  const { selectedCompany } = useApp();
  const [docs, setDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [form, setForm] = useState({ document_name: '', document_number: '', authority: '', issue_date: '', expiry_date: '', renewal_due_date: '', responsible_person: '', renewal_fee: '', status: 'Active', remarks: '' });
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    if (!selectedCompany) return;
    setLoading(true);
    const params = new URLSearchParams({ company_id: selectedCompany.id });
    if (filterStatus) params.set('status', filterStatus);
    const data = await fetch(`/api/compliance?${params}`).then(r => r.json());
    setDocs(data);
    setLoading(false);
  }, [selectedCompany, filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    const res = await fetch('/api/compliance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, company_id: selectedCompany?.id, renewal_fee: parseFloat(form.renewal_fee) || 0 }) });
    if (res.ok) { setShowForm(false); fetchData(); }
    setSaving(false);
  };

  const getDaysToExpiry = (dateStr: string) => {
    if (!dateStr) return null;
    return Math.ceil((new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  };

  const getExpiryColor = (days: number | null) => {
    if (days === null) return '';
    if (days < 0) return 'bg-red-50 border-red-200';
    if (days <= 7) return 'bg-red-50 border-red-200';
    if (days <= 15) return 'bg-orange-50 border-orange-200';
    if (days <= 30) return 'bg-amber-50 border-amber-200';
    return 'bg-white border-gray-100';
  };

  const getExpiryBadge = (days: number | null) => {
    if (days === null) return null;
    if (days < 0) return <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">🔴 Expired</span>;
    if (days <= 7) return <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">🔴 {days}d left</span>;
    if (days <= 15) return <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">🟠 {days}d left</span>;
    if (days <= 30) return <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">🟡 {days}d left</span>;
    return <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">🟢 {days}d</span>;
  };

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-black text-gray-800">Compliance</h1>
        <button onClick={() => setShowForm(true)} className="bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm">+ New</button>
      </div>
      <div className="flex gap-2 mb-4">
        {['','Active','Expired','Renewed'].map(s => (
          <button key={s} onClick={() => setFilterStatus(s)} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${filterStatus === s ? 'bg-blue-700 text-white' : 'bg-gray-100 text-gray-600'}`}>{s || 'All'}</button>
        ))}
      </div>
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-5 py-4 flex items-center justify-between"><h2 className="text-lg font-black">New Document</h2><button onClick={() => setShowForm(false)} className="text-gray-400 text-xl">✕</button></div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3">
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Document Name *</label>
                <select value={form.document_name} onChange={e => setForm({...form, document_name: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required>
                  <option value="">Select type</option>
                  {COMPLIANCE_DOCS.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Document Number</label><input value={form.document_number} onChange={e => setForm({...form, document_number: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Authority</label><input value={form.authority} onChange={e => setForm({...form, authority: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Issue Date</label><input type="date" value={form.issue_date} onChange={e => setForm({...form, issue_date: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Expiry Date</label><input type="date" value={form.expiry_date} onChange={e => setForm({...form, expiry_date: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              </div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Renewal Due Date</label><input type="date" value={form.renewal_due_date} onChange={e => setForm({...form, renewal_due_date: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Responsible Person</label><input value={form.responsible_person} onChange={e => setForm({...form, responsible_person: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Renewal Fee (৳)</label><input type="number" value={form.renewal_fee} onChange={e => setForm({...form, renewal_fee: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="0" /></div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Remarks</label><textarea value={form.remarks} onChange={e => setForm({...form, remarks: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" rows={2} /></div>
              <button type="submit" disabled={saving} className="w-full bg-blue-700 text-white font-bold py-3.5 rounded-xl disabled:opacity-50">{saving ? 'Saving...' : 'Save Document'}</button>
            </form>
          </div>
        </div>
      )}
      {loading ? <div className="text-center py-12 text-gray-400">Loading...</div> : docs.length === 0 ? (
        <div className="text-center py-12"><div className="text-5xl mb-3">📜</div><p className="text-gray-400">No compliance documents found.</p></div>
      ) : (
        <div className="space-y-2">
          {docs.map(d => {
            const days = getDaysToExpiry(d.expiry_date);
            return (
              <div key={d.id} className={`border rounded-xl p-4 shadow-sm ${getExpiryColor(days)}`}>
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-bold text-gray-800">{d.document_name}</p>
                    <p className="text-gray-400 text-xs">{d.authority} {d.document_number ? `• ${d.document_number}` : ''}</p>
                    {d.expiry_date && <p className="text-gray-500 text-xs">Expires: {d.expiry_date}</p>}
                    {d.responsible_person && <p className="text-gray-400 text-xs">👤 {d.responsible_person}</p>}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {getExpiryBadge(days)}
                    <span className={`text-xs px-2 py-0.5 rounded-full ${d.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{d.status}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
