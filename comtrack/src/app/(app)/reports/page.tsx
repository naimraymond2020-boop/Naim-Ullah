'use client';

import { useState, useCallback } from 'react';
import { useApp } from '@/context/AppContext';

const REPORTS = [
  { key: 'daily_payment', label: 'Daily Payment Register', icon: '💳', needsDates: true },
  { key: 'cnf_advance_register', label: 'C&F Advance Register', icon: '📤', needsDates: false },
  { key: 'cnf_bill_register', label: 'C&F Bill Register', icon: '📋', needsDates: false },
  { key: 'cnf_outstanding', label: 'C&F Outstanding', icon: '⏳', needsDates: false },
  { key: 'shipment_expense', label: 'Shipment Expense Summary', icon: '🚢', needsDates: false },
  { key: 'compliance_expiring', label: 'Compliance Expiring (30 days)', icon: '📜', needsDates: false },
  { key: 'legal_active', label: 'Active Legal Cases', icon: '⚖️', needsDates: false },
  { key: 'audit_log', label: 'Audit Log', icon: '🔍', needsDates: false },
];

const fmt = (n: number) => new Intl.NumberFormat('en-BD', { maximumFractionDigits: 0 }).format(n || 0);

export default function ReportsPage() {
  const { selectedCompany } = useApp();
  const [activeReport, setActiveReport] = useState('');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [dateFrom, setDateFrom] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);

  const runReport = useCallback(async (reportKey: string) => {
    if (!selectedCompany) return;
    setActiveReport(reportKey);
    setLoading(true);
    const params = new URLSearchParams({ report: reportKey, company_id: selectedCompany.id, date_from: dateFrom, date_to: dateTo });
    const result = await fetch(`/api/reports?${params}`).then(r => r.json());
    setData(Array.isArray(result) ? result : []);
    setLoading(false);
  }, [selectedCompany, dateFrom, dateTo]);

  const exportCSV = () => {
    if (!data.length) return;
    const keys = Object.keys(data[0]);
    const csv = [keys.join(','), ...data.map(row => keys.map(k => JSON.stringify(row[k] ?? '')).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `${activeReport}_${dateFrom}.csv`; a.click();
  };

  const activeReportMeta = REPORTS.find(r => r.key === activeReport);

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-6xl mx-auto">
      <div className="mb-5">
        <h1 className="text-2xl font-black text-gray-800">Reports</h1>
        <p className="text-gray-500 text-sm">{selectedCompany?.name}</p>
      </div>

      {/* Date filter */}
      <div className="flex gap-3 mb-5 flex-wrap">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Date From</label>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Date To</label>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm" />
        </div>
        {activeReport && data.length > 0 && (
          <div className="flex items-end">
            <button onClick={exportCSV} className="bg-green-700 text-white px-4 py-2 rounded-lg font-bold text-sm">⬇ CSV Export</button>
          </div>
        )}
      </div>

      {/* Report list */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        {REPORTS.map(r => (
          <button
            key={r.key}
            onClick={() => runReport(r.key)}
            className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all active:scale-95 ${activeReport === r.key ? 'border-blue-700 bg-blue-50' : 'border-gray-100 bg-white hover:border-blue-200'}`}
          >
            <span className="text-2xl">{r.icon}</span>
            <span className="text-xs font-semibold text-center text-gray-700 leading-tight">{r.label}</span>
          </button>
        ))}
      </div>

      {/* Results */}
      {loading && <div className="text-center py-12 text-gray-400">Generating report...</div>}

      {!loading && activeReport && data.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-400">No data found for the selected criteria.</p>
        </div>
      )}

      {!loading && data.length > 0 && (
        <div>
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-bold text-gray-800">{activeReportMeta?.label} — {data.length} records</h2>
          </div>
          <div className="overflow-x-auto rounded-xl border border-gray-100 shadow-sm">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-50">
                  {Object.keys(data[0]).slice(0, 10).map(k => (
                    <th key={k} className="text-left px-3 py-2 font-semibold text-gray-600 whitespace-nowrap capitalize">{k.replace(/_/g, ' ')}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((row, i) => (
                  <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                    {Object.keys(row).slice(0, 10).map(k => (
                      <td key={k} className="px-3 py-2 text-gray-700 whitespace-nowrap">
                        {typeof row[k] === 'number' && k.includes('amount') || k.includes('balance') || k.includes('value')
                          ? `৳ ${fmt(row[k])}`
                          : String(row[k] ?? '—')
                        }
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
