'use client';

import { useEffect, useState } from 'react';
import { useApp } from '@/context/AppContext';

export default function SettingsPage() {
  const { user, selectedCompany, setSelectedCompany, logout } = useApp();
  const [companies, setCompanies] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/companies').then(r => r.json()).then(setCompanies).catch(() => {});
    if (user?.role === 'admin') {
      fetch('/api/users').then(r => r.json()).then(setUsers).catch(() => {});
    }
  }, [user]);

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-2xl mx-auto">
      <h1 className="text-2xl font-black text-gray-800 mb-5">Settings</h1>

      {/* User info */}
      <section className="bg-white border border-gray-100 rounded-2xl p-5 mb-4 shadow-sm">
        <h2 className="font-bold text-gray-700 mb-3">My Account</h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-gray-400">Name</span><span className="font-semibold">{user?.full_name}</span></div>
          <div className="flex justify-between"><span className="text-gray-400">Username</span><span className="font-semibold">{user?.username}</span></div>
          <div className="flex justify-between"><span className="text-gray-400">Role</span><span className="font-semibold capitalize">{user?.role?.replace(/_/g, ' ')}</span></div>
        </div>
        <button onClick={logout} className="mt-4 w-full bg-red-50 text-red-700 font-semibold py-2.5 rounded-xl text-sm">Sign Out</button>
      </section>

      {/* Company switcher */}
      <section className="bg-white border border-gray-100 rounded-2xl p-5 mb-4 shadow-sm">
        <h2 className="font-bold text-gray-700 mb-3">Active Company</h2>
        <div className="space-y-2">
          {companies.map(c => (
            <button
              key={c.id}
              onClick={() => setSelectedCompany(c)}
              className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all ${selectedCompany?.id === c.id ? 'border-blue-700 bg-blue-50' : 'border-gray-100 hover:border-blue-200'}`}
            >
              <p className="font-semibold text-gray-800">{c.name}</p>
              <p className="text-xs text-gray-400">{c.short_name}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Users (admin only) */}
      {user?.role === 'admin' && (
        <section className="bg-white border border-gray-100 rounded-2xl p-5 mb-4 shadow-sm">
          <h2 className="font-bold text-gray-700 mb-3">System Users</h2>
          <div className="space-y-2">
            {users.map(u => (
              <div key={u.id} className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="font-semibold text-sm text-gray-800">{u.full_name}</p>
                  <p className="text-xs text-gray-400">{u.username} • {u.role?.replace(/_/g, ' ')}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${u.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{u.is_active ? 'Active' : 'Inactive'}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
        <h2 className="font-bold text-gray-700 mb-2">About ComTrack</h2>
        <p className="text-sm text-gray-500">Commercial, C&F, Supplier & Compliance Manager</p>
        <p className="text-xs text-gray-400 mt-1 italic">Pay. Verify. Adjust. Track.</p>
        <p className="text-xs text-gray-400 mt-3">Phase 1 — Core Modules Active</p>
      </section>
    </div>
  );
}
