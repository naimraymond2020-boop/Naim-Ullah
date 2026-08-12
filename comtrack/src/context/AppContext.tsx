'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface Company {
  id: string;
  name: string;
  short_name: string;
}

interface User {
  userId: string;
  username: string;
  full_name: string;
  role: string;
  companies: Company[];
}

interface AppContextType {
  user: User | null;
  selectedCompany: Company | null;
  setSelectedCompany: (c: Company) => void;
  loading: boolean;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AppContext = createContext<AppContextType>({
  user: null,
  selectedCompany: null,
  setSelectedCompany: () => {},
  loading: true,
  logout: async () => {},
  refreshUser: async () => {},
});

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [selectedCompany, setSelectedCompanyState] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        if (!selectedCompany && data.companies?.length > 0) {
          const saved = localStorage.getItem('selectedCompanyId');
          const found = data.companies.find((c: Company) => c.id === saved);
          setSelectedCompanyState(found || data.companies[0]);
        }
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { refreshUser(); }, []);

  const setSelectedCompany = (c: Company) => {
    setSelectedCompanyState(c);
    localStorage.setItem('selectedCompanyId', c.id);
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setSelectedCompanyState(null);
    window.location.href = '/login';
  };

  return (
    <AppContext.Provider value={{ user, selectedCompany, setSelectedCompany, loading, logout, refreshUser }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
