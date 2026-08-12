'use client';

import { useEffect, useState, useCallback } from 'react';
import { useApp } from '@/context/AppContext';

const fmt = (n: number) => new Intl.NumberFormat('en-BD', { maximumFractionDigits: 0 }).format(n || 0);

export default function CnfAdvancesPage() {
  const { selectedCompany } = useApp();
  const [advances, setAdvances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');

  const fetchData = useCallback(async () => {
    if (!selectedCompany) return;
    setLoading(true);
    const params = new URLSearchParams({ company_id: selectedCompany.id });
    if (filterStatus) params.set('status', filterStatus);
    const data = await fetch(`/api/cnf-advances?${params}`).then(r => r.json());
    setAdvances(data);
    setLoading(false);
  }, [selectedCompany, filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const totalOutstanding = advances.reduce((sum, a) => sum + (a.remaining_balance || 0), 0);
  const totalAdvance = advances.reduce((sum, a) => sum + (a.advance_amount || 0), 0);
  const totalAdjusted = advances.reduce((sum, a) => sum + (a.adjusted_amount || 0), 0);

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      <div className="mb-5">
        <h1 className="text-2xl font-black text-gray-800">C&F Advance Register</h1>
        <p className="text-gray-500 text-sm">{selectedCompany?.name}</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-2 mb-5">
        <div className="bg-blue-50 rounded-xl p-3 text-center">
          <div className="text-xs text-blue-600 font-medium">Total Advance</div>
          <div className="text-lg font-black text-blue-900">৳ {fmt(totalAdvance)}</div>
        </div>
        <div className="bg-green-50 rounded-xl p-3 text-center">
          <div className="text-xs text-green-600 font-medium">Adjusted</div>
          <div className="text-lg font-black text-green-900">৳ {fmt(totalAdjusted)}</div>
        </div>
        <div className="bg-amber-50 rounded-xl p-3 text-center">
          <div className="text-xs text-amber-600 font-medium">Outstanding</div>
          <div className="text-lg font-black text-amber-900">৳ {fmt(totalOutstanding)}</div>
        </div>
      </div>

      <div className="mb-4">
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">All Status</option>
          <option>Unadjusted</option>
          <option>Partially Adjusted</option>
          <option>Fully Adjusted</option>
        </select>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : advances.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-5xl mb-3">📤</div>
          <p className="text-gray-400">No C&F advances found. Create a payment with category &quot;C&F Advance&quot;.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {advances.map((a) => (
            <div key={a.id} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-bold text-gray-800">{a.agent_name}</p>
                  <p className="text-gray-400 text-xs">{a.advance_date} {a.shipment_no ? `• ${a.shipment_no}` : ''}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                  a.status === 'Fully Adjusted' ? 'bg-green-100 text-green-700' :
                  a.status === 'Partially Adjusted' ? 'bg-blue-100 text-blue-700' :
                  'bg-amber-100 text-amber-700'
                }`}>{a.status}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-xs text-gray-400">Advance</p>
                  <p className="font-bold text-gray-800 text-sm">৳ {fmt(a.advance_amount)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Adjusted</p>
                  <p className="font-bold text-green-700 text-sm">৳ {fmt(a.adjusted_amount)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Remaining</p>
                  <p className="font-bold text-amber-700 text-sm">৳ {fmt(a.remaining_balance)}</p>
                </div>
              </div>
              {a.aging_days > 0 && a.status !== 'Fully Adjusted' && (
                <div className={`mt-2 text-xs px-2 py-1 rounded-lg ${
                  a.aging_days > 30 ? 'bg-red-50 text-red-700' :
                  a.aging_days > 15 ? 'bg-orange-50 text-orange-700' :
                  a.aging_days > 7 ? 'bg-amber-50 text-amber-700' :
                  'bg-gray-50 text-gray-500'
                }`}>
                  {a.aging_days > 30 ? '🔴' : a.aging_days > 15 ? '🟠' : a.aging_days > 7 ? '🟡' : '🟢'} {a.aging_days} days old
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
