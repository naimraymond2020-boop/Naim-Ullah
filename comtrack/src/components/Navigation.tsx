'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: '🏠' },
  { href: '/payments', label: 'Payments', icon: '💳' },
  { href: '/cnf-advances', label: 'C&F Advance', icon: '📤' },
  { href: '/cnf-bills', label: 'C&F Bills', icon: '📋' },
  { href: '/cnf-ledger', label: 'C&F Ledger', icon: '📒' },
  { href: '/shipments', label: 'Shipments', icon: '🚢' },
  { href: '/lcs', label: 'LC/TT', icon: '🏦' },
  { href: '/suppliers', label: 'Suppliers', icon: '🏭' },
  { href: '/parties', label: 'Parties', icon: '👥' },
  { href: '/cnf-agents', label: 'C&F Agents', icon: '🤝' },
  { href: '/compliance', label: 'Compliance', icon: '📜' },
  { href: '/legal', label: 'Legal', icon: '⚖️' },
  { href: '/reports', label: 'Reports', icon: '📊' },
  { href: '/settings', label: 'Settings', icon: '⚙️' },
];

export function Sidebar({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  const { user, selectedCompany, logout } = useApp();

  if (mobile) {
    return (
      <nav className="flex overflow-x-auto gap-1 px-2 py-2 bg-white border-t border-gray-200">
        {navItems.slice(0, 5).map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center px-3 py-1.5 rounded-lg min-w-[60px] text-center transition-colors ${
              pathname.startsWith(item.href) ? 'bg-blue-700 text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <span className="text-lg">{item.icon}</span>
            <span className="text-[10px] font-medium mt-0.5 whitespace-nowrap">{item.label}</span>
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <div className="hidden md:flex flex-col w-64 bg-blue-900 text-white min-h-screen">
      <div className="p-4 border-b border-blue-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
            <span className="text-blue-800 font-black text-sm">CT</span>
          </div>
          <div>
            <div className="font-black text-lg leading-none">ComTrack</div>
            <div className="text-blue-300 text-xs">Commercial Manager</div>
          </div>
        </div>
        {selectedCompany && (
          <div className="mt-3 bg-blue-800 rounded-lg px-3 py-2">
            <div className="text-xs text-blue-300">Active Company</div>
            <div className="text-sm font-semibold truncate">{selectedCompany.name}</div>
          </div>
        )}
      </div>
      <nav className="flex-1 overflow-y-auto py-2">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
              pathname.startsWith(item.href)
                ? 'bg-blue-700 text-white'
                : 'text-blue-200 hover:bg-blue-800 hover:text-white'
            }`}
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
      <div className="p-4 border-t border-blue-700">
        <div className="text-xs text-blue-300 mb-1">{user?.full_name}</div>
        <div className="text-xs text-blue-400 capitalize mb-2">{user?.role?.replace('_', ' ')}</div>
        <button
          onClick={logout}
          className="w-full text-left text-xs text-blue-300 hover:text-red-300 transition-colors"
        >
          → Sign Out
        </button>
      </div>
    </div>
  );
}

export function TopBar() {
  const { user, selectedCompany, setSelectedCompany, logout } = useApp();

  return (
    <header className="sticky top-0 z-50 bg-blue-800 text-white px-4 py-3 flex items-center justify-between shadow-md md:hidden">
      <div className="flex items-center gap-2">
        <span className="font-black text-xl">CT</span>
        <span className="text-sm font-bold">ComTrack</span>
      </div>
      {selectedCompany && (
        <div className="text-xs bg-blue-700 rounded-lg px-2 py-1 max-w-[140px] truncate">
          {selectedCompany.short_name || selectedCompany.name}
        </div>
      )}
      <button onClick={logout} className="text-xs text-blue-300">Out</button>
    </header>
  );
}
