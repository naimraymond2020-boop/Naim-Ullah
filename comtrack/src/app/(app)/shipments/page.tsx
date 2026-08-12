'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { useApp } from '@/context/AppContext';

const STATUSES = ['PI Stage','LC Opened','Shipment Pending','In Transit','Arrived','Under Customs Clearance','Duty Paid','Delivery Pending','Delivered','Closed'];

function ShipmentsPageInner() {
  const { selectedCompany } = useApp();
  const searchParams = useSearchParams();
  const [shipments, setShipments] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(searchParams.get('new') === '1');
  const [filterStatus, setFilterStatus] = useState(searchParams.get('status') || '');
  const [form, setForm] = useState({
    supplier_id: '', product_name: '', product_category: '', country_of_origin: '',
    shipment_mode: 'Sea', port_of_loading: '', port_of_discharge: 'Chattogram',
    customs_station: 'Chattogram Customs House', cnf_agent_id: '', shipping_line: '',
    vessel_flight: '', container_number: '', container_size: '20ft',
    quantity: '', quantity_unit: 'MT', gross_weight: '', net_weight: '',
    etd: '', eta: '', shipment_status: 'PI Stage', remarks: '',
  });
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    if (!selectedCompany) return;
    setLoading(true);
    const params = new URLSearchParams({ company_id: selectedCompany.id });
    if (filterStatus) params.set('status', filterStatus);
    const [sRes, supRes, agRes] = await Promise.all([
      fetch(`/api/shipments?${params}`).then(r => r.json()),
      fetch(`/api/suppliers?company_id=${selectedCompany.id}`).then(r => r.json()),
      fetch(`/api/cnf-agents?company_id=${selectedCompany.id}`).then(r => r.json()),
    ]);
    setShipments(sRes); setSuppliers(supRes); setAgents(agRes);
    setLoading(false);
  }, [selectedCompany, filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch('/api/shipments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, company_id: selectedCompany?.id, quantity: parseFloat(form.quantity) || 0, gross_weight: parseFloat(form.gross_weight) || 0, net_weight: parseFloat(form.net_weight) || 0 }),
    });
    if (res.ok) { setShowForm(false); fetchData(); }
    setSaving(false);
  };

  const statusColor = (status: string) => {
    if (['Delivered','Closed'].includes(status)) return 'bg-green-100 text-green-700';
    if (['Under Customs Clearance','Duty Paid'].includes(status)) return 'bg-orange-100 text-orange-700';
    if (['In Transit','Arrived'].includes(status)) return 'bg-blue-100 text-blue-700';
    return 'bg-gray-100 text-gray-600';
  };

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-black text-gray-800">Shipments</h1>
          <p className="text-gray-500 text-sm">{selectedCompany?.name}</p>
        </div>
        <button onClick={() => setShowForm(true)} className="bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm">+ New</button>
      </div>

      <div className="mb-4 overflow-x-auto">
        <div className="flex gap-2 pb-1">
          <button onClick={() => setFilterStatus('')} className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${!filterStatus ? 'bg-blue-700 text-white' : 'bg-gray-100 text-gray-600'}`}>All</button>
          {['In Transit','Arrived','Under Customs Clearance','Duty Paid'].map(s => (
            <button key={s} onClick={() => setFilterStatus(s)} className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${filterStatus === s ? 'bg-blue-700 text-white' : 'bg-gray-100 text-gray-600'}`}>{s}</button>
          ))}
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between">
              <h2 className="text-lg font-black">New Shipment</h2>
              <button onClick={() => setShowForm(false)} className="text-gray-400 text-xl">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Supplier</label>
                <select value={form.supplier_id} onChange={e => setForm({...form, supplier_id: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                  <option value="">Select supplier</option>
                  {suppliers.map(s => <option key={s.id} value={s.id}>{s.supplier_name} ({s.country})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Product Name *</label>
                <input value={form.product_name} onChange={e => setForm({...form, product_name: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="e.g. PP Yarn" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Mode</label>
                  <select value={form.shipment_mode} onChange={e => setForm({...form, shipment_mode: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                    <option>Sea</option><option>Air</option><option>Land</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
                  <select value={form.shipment_status} onChange={e => setForm({...form, shipment_status: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                    {STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Port of Loading</label>
                  <input value={form.port_of_loading} onChange={e => setForm({...form, port_of_loading: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="e.g. Shanghai" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Port of Discharge</label>
                  <input value={form.port_of_discharge} onChange={e => setForm({...form, port_of_discharge: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">C&F Agent</label>
                <select value={form.cnf_agent_id} onChange={e => setForm({...form, cnf_agent_id: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                  <option value="">Select agent</option>
                  {agents.map(a => <option key={a.id} value={a.id}>{a.agent_name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">ETD</label>
                  <input type="date" value={form.etd} onChange={e => setForm({...form, etd: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">ETA</label>
                  <input type="date" value={form.eta} onChange={e => setForm({...form, eta: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Container No.</label>
                <input value={form.container_number} onChange={e => setForm({...form, container_number: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="XXXX1234567" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Remarks</label>
                <textarea value={form.remarks} onChange={e => setForm({...form, remarks: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" rows={2} />
              </div>
              <button type="submit" disabled={saving} className="w-full bg-blue-700 text-white font-bold py-3.5 rounded-xl disabled:opacity-50">
                {saving ? 'Saving...' : 'Create Shipment'}
              </button>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : shipments.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-5xl mb-3">🚢</div>
          <p className="text-gray-400">No shipments found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {shipments.map((s) => (
            <div key={s.id} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
              <div className="flex justify-between items-start mb-1">
                <p className="font-mono text-xs text-blue-600 font-bold">{s.shipment_no}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor(s.shipment_status)}`}>{s.shipment_status}</span>
              </div>
              <p className="font-bold text-gray-800">{s.product_name}</p>
              <p className="text-gray-400 text-xs">{s.supplier_name} • {s.country_of_origin}</p>
              <div className="flex gap-4 mt-2 text-xs text-gray-500">
                {s.eta && <span>ETA: {s.eta}</span>}
                {s.container_number && <span>📦 {s.container_number}</span>}
                {s.cnf_agent_name && <span>C&F: {s.cnf_agent_name}</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { Suspense } from 'react';
export default function ShipmentsPage() { return <Suspense><ShipmentsPageInner /></Suspense>; }
