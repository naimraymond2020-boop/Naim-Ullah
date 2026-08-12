import { Providers } from '@/components/Providers';
import { Sidebar, TopBar } from '@/components/Navigation';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
          <TopBar />
          <main className="flex-1 overflow-y-auto">
            {children}
          </main>
          {/* Mobile bottom nav */}
          <div className="md:hidden">
            <Sidebar mobile />
          </div>
        </div>
      </div>
    </Providers>
  );
}
