import { useState } from 'react';
import {
  BarChart3,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useStore } from '../../context/StoreContext';
import { AdminCustomersTab } from './AdminCustomersTab';
import { AdminOrdersTab } from './AdminOrdersTab';
import { AdminOverviewTab, type AdminTabId } from './AdminOverviewTab';
import { AdminProductsTab } from './AdminProductsTab';
import { AdminReportsTab } from './AdminReportsTab';

const NAV_ITEMS: { id: AdminTabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Dashboard Utama', icon: LayoutDashboard },
  { id: 'orders', label: 'Manajemen Pesanan', icon: ShoppingBag },
  { id: 'products', label: 'Produk & Stok', icon: Package },
  { id: 'customers', label: 'Pelanggan', icon: Users },
  { id: 'reports', label: 'Laporan Penjualan', icon: BarChart3 },
];

export function AdminDashboardShell() {
  const { adminUser, logout } = useAdminAuth();
  const { navigate } = useStore();
  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const selectTab = (tab: AdminTabId) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-[#FCF9FA] text-[#1F181C]">
      {/* Desktop Left Sidebar (260px) */}
      <aside className="hidden w-[260px] shrink-0 flex-col border-r border-[#EADFE4] bg-white lg:flex">
        <div className="flex items-center gap-3 border-b border-[#EADFE4] px-5 py-4">
          <img
            src="/assets/ags-logo.png"
            alt="Logo AGS Kosmetik"
            className="h-10 w-auto object-contain"
          />
          <div className="min-w-0">
            <p className="font-editorial text-lg font-semibold leading-tight text-[#1F181C]">
              AGS Admin
            </p>
            <p className="truncate text-[11px] text-[#61525A]">Manajemen Toko</p>
          </div>
        </div>

        <nav aria-label="Menu Admin AGS" className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3.5 py-2 text-left text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#FDF2F8] font-semibold text-[#C81E73]'
                    : 'text-[#3D3137] hover:bg-[#FCF9FA] hover:text-[#1F181C]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-[#EADFE4] p-4 text-xs">
          <div className="rounded-lg bg-[#FCF9FA] px-3 py-2.5">
            <p className="truncate font-semibold text-[#1F181C]">
              {adminUser?.name || 'Admin AGS'}
            </p>
            <p className="truncate text-[11px] text-[#61525A]">{adminUser?.email}</p>
          </div>

          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-md border border-[#E2D4DC] bg-white px-3 py-2 font-medium text-[#1F181C] hover:bg-[#F6EFF3]"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Lihat Website Toko</span>
          </button>

          <button
            type="button"
            onClick={() => void logout()}
            className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 font-medium text-[#B91C1C] hover:bg-[#FEE2E2]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Keluar (Logout)</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-[#1F181C]/45"
          />
          <aside className="relative z-10 flex h-full w-64 flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EADFE4] px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <img
                  src="/assets/ags-logo.png"
                  alt="Logo AGS"
                  className="h-9 w-auto object-contain"
                />
                <span className="font-editorial text-lg font-semibold text-[#1F181C]">
                  AGS Admin
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="flex h-8 w-8 items-center justify-center rounded border border-[#EADFE4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3.5 py-2 text-left text-xs font-medium ${
                      active
                        ? 'bg-[#FDF2F8] font-semibold text-[#C81E73]'
                        : 'text-[#3D3137] hover:bg-[#FCF9FA]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="space-y-2 border-t border-[#EADFE4] p-4 text-xs">
              <button
                type="button"
                onClick={() => navigate('home')}
                className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-md border border-[#E2D4DC] bg-white px-3 py-2 font-medium text-[#1F181C]"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lihat Website Toko</span>
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 font-medium text-[#B91C1C]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Mobile / Utility Header */}
        <header className="flex items-center justify-between border-b border-[#EADFE4] bg-white px-4 py-3 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi admin"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#E2D4DC] text-[#1F181C] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-xs font-medium text-[#61525A]">
              {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="hidden text-[#61525A] sm:inline">
              Masuk sebagai <strong className="text-[#1F181C]">{adminUser?.email}</strong>
            </span>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E2D4DC] px-3 py-1.5 font-medium text-[#1F181C] hover:bg-[#FCF9FA] lg:hidden"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {activeTab === 'overview' && <AdminOverviewTab onNavigateTab={selectTab} />}
          {activeTab === 'orders' && <AdminOrdersTab />}
          {activeTab === 'products' && <AdminProductsTab />}
          {activeTab === 'customers' && <AdminCustomersTab />}
          {activeTab === 'reports' && <AdminReportsTab />}
        </main>
      </div>
    </div>
  );
}
