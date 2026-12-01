import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Package,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { Order, Product } from '../../types/ecommerce';
import { formatRupiah } from '../../utils/pricing';

export type AdminTabId = 'overview' | 'orders' | 'products' | 'customers' | 'reports';

interface OverviewStats {
  totalOrders: number;
  newOrders: number;
  processingOrders: number;
  completedOrders: number;
  totalRevenue: number;
  availableProducts: number;
  lowStockCount: number;
}

interface AdminOverviewTabProps {
  onNavigateTab: (tab: AdminTabId) => void;
}

export function AdminOverviewTab({ onNavigateTab }: AdminOverviewTabProps) {
  const { adminFetch } = useAdminAuth();
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch('/api/admin/overview');
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memuat ringkasan.');
      }
      setStats(data.stats);
      setRecentOrders(data.recentOrders || []);
      setLowStockProducts(data.lowStockProducts || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data dashboard.');
    } finally {
      setLoading(false);
    }
  }, [adminFetch]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-[#EADFE4] bg-white py-20 text-xs text-[#61525A]">
        Memuat ringkasan aktivitas toko...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-6 text-xs text-[#991B1B]">
        <p className="font-semibold">Gagal Memuat Ringkasan</p>
        <p className="mt-1">{error}</p>
        <button
          type="button"
          onClick={() => void loadOverview()}
          className="mt-3 rounded bg-[#991B1B] px-3 py-1.5 font-medium text-white"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Penjualan',
      value: formatRupiah(stats?.totalRevenue ?? 0),
      sub: 'Akumulasi omzet pesanan aktif',
      icon: TrendingUp,
      accent: 'text-[#C81E73]',
      isMono: true,
    },
    {
      label: 'Total Pesanan',
      value: String(stats?.totalOrders ?? 0),
      sub: 'Seluruh pesanan masuk',
      icon: ShoppingBag,
      accent: 'text-[#1F181C]',
      isMono: true,
    },
    {
      label: 'Pesanan Baru',
      value: String(stats?.newOrders ?? 0),
      sub: 'Baru & menunggu bayar',
      icon: Clock,
      accent: 'text-[#B45309]',
      isMono: true,
    },
    {
      label: 'Sedang Diproses',
      value: String(stats?.processingOrders ?? 0),
      sub: 'Dibayar, dikemas, dikirim',
      icon: Package,
      accent: 'text-[#1D4ED8]',
      isMono: true,
    },
    {
      label: 'Pesanan Selesai',
      value: String(stats?.completedOrders ?? 0),
      sub: 'Transaksi tuntas',
      icon: CheckCircle2,
      accent: 'text-[#15803D]',
      isMono: true,
    },
    {
      label: 'Produk Tersedia',
      value: String(stats?.availableProducts ?? 0),
      sub: 'SKU aktif & siap jual',
      icon: Package,
      accent: 'text-[#1F181C]',
      isMono: true,
    },
    {
      label: 'Produk Stok Menipis',
      value: String(stats?.lowStockCount ?? 0),
      sub: 'Perlu restok segera',
      icon: AlertTriangle,
      accent: (stats?.lowStockCount ?? 0) > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]',
      isMono: true,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#1F181C] sm:text-3xl">
            Ringkasan Operasional Toko
          </h1>
          <p className="mt-1 text-xs text-[#61525A]">
            Pantau pesanan masuk, total omzet, dan status stok produk AGS secara real-time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadOverview()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E2D4DC] bg-white px-3.5 py-2 text-xs font-medium text-[#1F181C] hover:bg-[#F6EFF3] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {/* 7 KPI Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-[#EADFE4] bg-white p-5 transition-colors hover:border-[#D9C6D0]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#61525A]">{card.label}</span>
                <Icon className={`h-4 w-4 ${card.accent}`} aria-hidden="true" />
              </div>
              <p className={`mt-2.5 font-mono text-2xl font-semibold tabular-nums ${card.accent}`}>
                {card.value}
              </p>
              <p className="mt-1 text-[11px] text-[#8C7A83]">{card.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Orders Panel */}
        <section className="rounded-xl border border-[#EADFE4] bg-white p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2 border-b border-[#F2E8ED] pb-3.5">
            <h2 className="text-sm font-semibold text-[#1F181C]">Pesanan Terbaru</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#C81E73] hover:underline"
            >
              <span>Kelola Semua</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {recentOrders.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#61525A]">
              Belum ada pesanan masuk dari konsumen. Pesanan baru setelah checkout akan otomatis
              tampil di sini.
            </div>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[460px] text-left text-xs">
                <thead className="border-b border-[#F2E8ED] text-[#6B5B63]">
                  <tr>
                    <th className="py-2 font-medium">No. Pesanan</th>
                    <th className="py-2 font-medium">Pelanggan</th>
                    <th className="py-2 font-medium">Status</th>
                    <th className="py-2 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F6EFF3]">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#FCF9FA]">
                      <td className="py-2.5 font-mono font-semibold text-[#1F181C]">
                        #{order.id}
                      </td>
                      <td className="py-2.5">
                        <p className="font-medium text-[#1F181C]">{order.customer.fullName}</p>
                        <p className="text-[11px] text-[#6B5B63]">{order.purchaseType}</p>
                      </td>
                      <td className="py-2.5">
                        <span className="rounded border border-[#EADFE4] bg-[#FCF9FA] px-2 py-0.5 text-[11px] font-medium text-[#3D3137]">
                          {order.status}
                        </span>
                      </td>
                      <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-[#1F181C]">
                        {formatRupiah(order.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Low Stock Alert Panel */}
        <section className="rounded-xl border border-[#EADFE4] bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#F2E8ED] pb-3.5">
            <h2 className="text-sm font-semibold text-[#1F181C]">Peringatan Stok Menipis</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#C81E73] hover:underline"
            >
              <span>Kelola Stok</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {lowStockProducts.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#15803D]">
              Seluruh stok produk masih dalam batas aman di atas ambang minimum.
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-[#F6EFF3]">
              {lowStockProducts.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#1F181C]">{item.name}</p>
                    <p className="text-[11px] text-[#6B5B63]">
                      {item.sku} · Batas min. {item.lowStockThreshold ?? 20} pcs
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      item.stock === 0
                        ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                        : 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                    }`}
                  >
                    {item.stock === 0 ? 'Habis (0)' : `Sisa ${item.stock}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
