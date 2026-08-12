'use client';

import { useEffect, useState, useCallback } from 'react';
import { useApp } from '@/context/AppContext';

const fmt = (n: number) => new Intl.NumberFormat('en-BD', { maximumFractionDigits: 0 }).format(n || 0);

export default function CnfLedgerPage() {
  const { selectedCompany } = useApp();
  const [ledger, setLedger] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [selectedAgent, setSelectedAgent] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!selectedCompany) return;
    setLoading(true);
    const [lRes, aRes] = await Promise.all([
      fetch(`/api/cnf-ledger?company_id=${selectedCompany.id}${selectedAgent ? `&cnf_agent_id=${selectedAgent}` : ''}`).then(r => r.json()),
      fetch(`/api/cnf-agents?company_id=${selectedCompany.id}`).then(r => r.json()),
    ]);
    setLedger(lRes); setAgents(aRes);
    setLoading(false);
  }, [selectedCompany, selectedAgent]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const totalAdvance = ledger.reduce((sum, l) => sum + (l.advance_amount || 0), 0);
  const totalAdjusted = ledger.reduce((sum, l) => sum + (l.bill_adjustment || 0), 0);
  const totalAdditional = ledger.reduce((sum, l) => sum + (l.additional_payment || 0), 0);
  const balance = ledger.length > 0 ? ledger[ledger.length - 1].running_balance : 0;

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      <div className="mb-5">
        <h1 className="text-2xl font-black text-gray-800">C&F Ledger</h1>
        <p className="text-gray-500 text-sm">{selectedCompany?.name}</p>
      </div>

      <div className="mb-4">
        <select value={selectedAgent} onChange={e => setSelectedAgent(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white w-full max-w-xs">
          <option value="">All C&F Agents</option>
          {agents.map(a => <option key={a.id} value={a.id}>{a.agent_name}</option>)}
        </select>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-4 gap-2 mb-5">
        {[
          { label: 'Total Advance', value: totalAdvance, color: 'text-blue-900 bg-blue-50' },
          { label: 'Adjusted', value: totalAdjusted, color: 'text-green-900 bg-green-50' },
          { label: 'Additional', value: totalAdditional, color: 'text-purple-900 bg-purple-50' },
          { label: 'Balance', value: balance, color: balance > 0 ? 'text-amber-900 bg-amber-50' : 'text-gray-900 bg-gray-50' },
        ].map(({ label, value, color }) => (
          <div key={label} className={`${color} rounded-xl p-2 text-center`}>
            <div className="text-xs opacity-75">{label}</div>
            <div className="text-sm font-black">৳ {fmt(value)}</div>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : ledger.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-5xl mb-3">📒</div>
          <p className="text-gray-400">No ledger entries found. Create payments and adjustments.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-100">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gray-50">
                <th className="text-left px-3 py-2 font-semibold text-gray-600">Date</th>
                <th className="text-left px-3 py-2 font-semibold text-gray-600">Agent / Particulars</th>
                <th className="text-right px-3 py-2 font-semibold text-blue-600">Advance</th>
                <th className="text-right px-3 py-2 font-semibold text-green-600">Adjustment</th>
                <th className="text-right px-3 py-2 font-semibold text-gray-600">Balance</th>
              </tr>
            </thead>
            <tbody>
              {ledger.map((entry, i) => (
                <tr key={entry.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                  <td className="px-3 py-2 text-gray-500">{entry.entry_date}</td>
                  <td className="px-3 py-2">
                    <p className="font-medium text-gray-800">{entry.agent_name}</p>
                    <p className="text-gray-400">{entry.particulars}</p>
                    {entry.shipment_no && <p className="text-gray-400">{entry.shipment_no}</p>}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold text-blue-700">
                    {entry.advance_amount > 0 ? `৳ ${fmt(entry.advance_amount)}` : '—'}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold text-green-700">
                    {entry.bill_adjustment > 0 ? `৳ ${fmt(entry.bill_adjustment)}` : '—'}
                  </td>
                  <td className="px-3 py-2 text-right font-black text-gray-800">৳ {fmt(entry.running_balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
