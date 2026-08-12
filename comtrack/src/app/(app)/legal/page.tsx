'use client';

import { useEffect, useState, useCallback } from 'react';
import { useApp } from '@/context/AppContext';

const CASE_TYPES = ['Commissioner Appeal','Customs Appeal','Tribunal','High Court','Writ Petition','Review Petition','Rate Petition','Valuation Petition','Classification Dispute','HS Code Dispute','Duty Dispute','Customs Demand','Show Cause Notice','Adjudication','Bond Case','NBR Matter'];
const STATUSES = ['Fresh','Under Preparation','Filed','Hearing Pending','Order Awaited','Order Received','Appeal Required','Closed'];

const fmt = (n: number) => new Intl.NumberFormat('en-BD', { maximumFractionDigits: 0 }).format(n || 0);

export default function LegalPage() {
  const { selectedCompany } = useApp();
  const [cases, setCases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [form, setForm] = useState({ case_type: 'Show Cause Notice', case_number: '', case_date: '', customs_house: '', authority: '', issue: '', disputed_amount: '', demand: '', penalty: '', advocate: '', advocate_fee: '', hearing_date: '', next_action_date: '', status: 'Fresh', remarks: '' });
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    if (!selectedCompany) return;
    setLoading(true);
    const params = new URLSearchParams({ company_id: selectedCompany.id });
    if (filterStatus) params.set('status', filterStatus);
    const data = await fetch(`/api/legal?${params}`).then(r => r.json());
    setCases(data);
    setLoading(false);
  }, [selectedCompany, filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    const res = await fetch('/api/legal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, company_id: selectedCompany?.id, disputed_amount: parseFloat(form.disputed_amount) || 0, demand: parseFloat(form.demand) || 0, penalty: parseFloat(form.penalty) || 0, advocate_fee: parseFloat(form.advocate_fee) || 0, total_exposure: (parseFloat(form.disputed_amount) || 0) + (parseFloat(form.demand) || 0) + (parseFloat(form.penalty) || 0), outstanding: parseFloat(form.advocate_fee) || 0 }) });
    if (res.ok) { setShowForm(false); fetchData(); }
    setSaving(false);
  };

  const isUrgent = (dateStr: string) => {
    if (!dateStr) return false;
    return (new Date(dateStr).getTime() - Date.now()) < 7 * 24 * 60 * 60 * 1000;
  };

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-black text-gray-800">Legal Cases</h1>
        <button onClick={() => setShowForm(true)} className="bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm">+ New Case</button>
      </div>
      <div className="mb-4 overflow-x-auto">
        <div className="flex gap-2 pb-1">
          <button onClick={() => setFilterStatus('')} className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${!filterStatus ? 'bg-blue-700 text-white' : 'bg-gray-100 text-gray-600'}`}>All</button>
          {['Hearing Pending','Filed','Order Awaited'].map(s => (
            <button key={s} onClick={() => setFilterStatus(s)} className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${filterStatus === s ? 'bg-blue-700 text-white' : 'bg-gray-100 text-gray-600'}`}>{s}</button>
          ))}
        </div>
      </div>
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-5 py-4 flex items-center justify-between"><h2 className="text-lg font-black">New Legal Case</h2><button onClick={() => setShowForm(false)} className="text-gray-400 text-xl">✕</button></div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3">
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Case Type *</label><select value={form.case_type} onChange={e => setForm({...form, case_type: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required>{CASE_TYPES.map(t => <option key={t}>{t}</option>)}</select></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Case Number</label><input value={form.case_number} onChange={e => setForm({...form, case_number: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Case Date</label><input type="date" value={form.case_date} onChange={e => setForm({...form, case_date: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              </div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Customs House</label><input value={form.customs_house} onChange={e => setForm({...form, customs_house: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Issue</label><textarea value={form.issue} onChange={e => setForm({...form, issue: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" rows={2} /></div>
              <div className="grid grid-cols-3 gap-3">
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Disputed (৳)</label><input type="number" value={form.disputed_amount} onChange={e => setForm({...form, disputed_amount: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="0" /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Demand (৳)</label><input type="number" value={form.demand} onChange={e => setForm({...form, demand: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="0" /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Penalty (৳)</label><input type="number" value={form.penalty} onChange={e => setForm({...form, penalty: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="0" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Advocate</label><input value={form.advocate} onChange={e => setForm({...form, advocate: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Advocate Fee (৳)</label><input type="number" value={form.advocate_fee} onChange={e => setForm({...form, advocate_fee: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="0" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Hearing Date</label><input type="date" value={form.hearing_date} onChange={e => setForm({...form, hearing_date: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Next Action Date</label><input type="date" value={form.next_action_date} onChange={e => setForm({...form, next_action_date: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              </div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Status</label><select value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">{STATUSES.map(s => <option key={s}>{s}</option>)}</select></div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Remarks</label><textarea value={form.remarks} onChange={e => setForm({...form, remarks: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" rows={2} /></div>
              <button type="submit" disabled={saving} className="w-full bg-blue-700 text-white font-bold py-3.5 rounded-xl disabled:opacity-50">{saving ? 'Saving...' : 'Save Case'}</button>
            </form>
          </div>
        </div>
      )}
      {loading ? <div className="text-center py-12 text-gray-400">Loading...</div> : cases.length === 0 ? (
        <div className="text-center py-12"><div className="text-5xl mb-3">⚖️</div><p className="text-gray-400">No legal cases found.</p></div>
      ) : (
        <div className="space-y-2">
          {cases.map(c => (
            <div key={c.id} className={`border rounded-xl p-4 shadow-sm ${isUrgent(c.hearing_date) ? 'bg-red-50 border-red-200' : 'bg-white border-gray-100'}`}>
              <div className="flex justify-between items-start mb-1">
                <div>
                  <p className="font-bold text-gray-800">{c.case_type}</p>
                  <p className="text-gray-400 text-xs">{c.case_number} {c.customs_house ? `• ${c.customs_house}` : ''}</p>
                  {c.advocate && <p className="text-gray-400 text-xs">👨‍⚖️ {c.advocate}</p>}
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${c.status === 'Closed' ? 'bg-green-100 text-green-700' : c.status === 'Hearing Pending' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>{c.status}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs mt-2">
                <div><span className="text-gray-400">Total Exposure:</span> <span className="font-bold text-red-700">৳ {fmt(c.total_exposure)}</span></div>
                {c.hearing_date && <div><span className="text-gray-400">Hearing:</span> <span className={`font-bold ${isUrgent(c.hearing_date) ? 'text-red-700' : 'text-gray-700'}`}>{c.hearing_date}</span></div>}
              </div>
              {c.issue && <p className="text-gray-500 text-xs mt-1 italic line-clamp-2">{c.issue}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
