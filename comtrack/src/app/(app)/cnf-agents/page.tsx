'use client';

import { useEffect, useState, useCallback } from 'react';
import { useApp } from '@/context/AppContext';

const STATIONS = ['Chattogram Customs House','ICD Kamalapur','Dhaka Airport Customs','Benapole Customs','Mongla Customs','Other'];

export default function CnfAgentsPage() {
  const { selectedCompany } = useApp();
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ agent_name: '', license_number: '', license_expiry: '', customs_station: 'Chattogram Customs House', responsible_person: '', mobile: '', bank_details: '', opening_advance: '', remarks: '' });
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    if (!selectedCompany) return;
    setLoading(true);
    const data = await fetch(`/api/cnf-agents?company_id=${selectedCompany.id}`).then(r => r.json());
    setAgents(data);
    setLoading(false);
  }, [selectedCompany]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    const res = await fetch('/api/cnf-agents', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, company_id: selectedCompany?.id, opening_advance: parseFloat(form.opening_advance) || 0 }) });
    if (res.ok) { setShowForm(false); fetchData(); }
    setSaving(false);
  };

  const isExpiringSoon = (dateStr: string) => {
    if (!dateStr) return false;
    const days = (new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    return days < 30;
  };

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-black text-gray-800">C&F Agents</h1>
        <button onClick={() => setShowForm(true)} className="bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm">+ New</button>
      </div>
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-5 py-4 flex items-center justify-between"><h2 className="text-lg font-black">New C&F Agent</h2><button onClick={() => setShowForm(false)} className="text-gray-400 text-xl">✕</button></div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3">
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Agent Name *</label><input value={form.agent_name} onChange={e => setForm({...form, agent_name: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" required /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-600 mb-1">License Number</label><input value={form.license_number} onChange={e => setForm({...form, license_number: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">License Expiry</label><input type="date" value={form.license_expiry} onChange={e => setForm({...form, license_expiry: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              </div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Customs Station</label><select value={form.customs_station} onChange={e => setForm({...form, customs_station: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">{STATIONS.map(s => <option key={s}>{s}</option>)}</select></div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Responsible Person</label><input value={form.responsible_person} onChange={e => setForm({...form, responsible_person: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Mobile</label><input value={form.mobile} onChange={e => setForm({...form, mobile: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Opening Advance (৳)</label><input type="number" value={form.opening_advance} onChange={e => setForm({...form, opening_advance: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="0" /></div>
              <div><label className="block text-xs font-medium text-gray-600 mb-1">Bank Details</label><textarea value={form.bank_details} onChange={e => setForm({...form, bank_details: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" rows={2} /></div>
              <button type="submit" disabled={saving} className="w-full bg-blue-700 text-white font-bold py-3.5 rounded-xl disabled:opacity-50">{saving ? 'Saving...' : 'Save Agent'}</button>
            </form>
          </div>
        </div>
      )}
      {loading ? <div className="text-center py-12 text-gray-400">Loading...</div> : agents.length === 0 ? (
        <div className="text-center py-12"><div className="text-5xl mb-3">🤝</div><p className="text-gray-400">No C&F agents found.</p></div>
      ) : (
        <div className="space-y-2">
          {agents.map(a => (
            <div key={a.id} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold text-gray-800">{a.agent_name}</p>
                  <p className="text-gray-400 text-xs">{a.customs_station}</p>
                  {a.responsible_person && <p className="text-gray-500 text-xs">{a.responsible_person} {a.mobile ? `• ${a.mobile}` : ''}</p>}
                  {a.license_number && <p className="text-gray-400 text-xs">License: {a.license_number}</p>}
                </div>
                <div className="text-right">
                  {a.license_expiry && (
                    <span className={`text-xs px-2 py-0.5 rounded-full ${isExpiringSoon(a.license_expiry) ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                      {isExpiringSoon(a.license_expiry) ? '⚠️ Expiring' : 'Valid'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
