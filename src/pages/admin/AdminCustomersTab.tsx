import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search, Users, X } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { Order } from '../../types/ecommerce';
import { formatRupiah } from '../../utils/pricing';

interface AdminCustomer {
  id: number;
  fullName: string;
  storeName?: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  postalCode: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string;
  orders: Order[];
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
  }).format(new Date(iso));
}

export function AdminCustomersTab() {
  const { adminFetch } = useAdminAuth();
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<AdminCustomer | null>(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch('/api/admin/customers');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat data pelanggan.');
      setCustomers(data.customers || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data pelanggan.');
    } finally {
      setLoading(false);
    }
  }, [adminFetch]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        (c.storeName && c.storeName.toLowerCase().includes(q)) ||
        c.phone.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
    );
  }, [customers, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#1F181C] sm:text-3xl">
            Manajemen Pelanggan
          </h1>
          <p className="mt-1 text-xs text-[#61525A]">
            Daftar pelanggan retail maupun mitra grosir beserta total pembelanjaan dan riwayat
            transaksi.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadCustomers()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E2D4DC] bg-white px-3.5 py-2 text-xs font-medium text-[#1F181C] hover:bg-[#F6EFF3]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Segarkan</span>
        </button>
      </div>

      <div className="rounded-xl border border-[#EADFE4] bg-white p-4">
        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C7A83]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama pelanggan, nama toko, WhatsApp, atau kota..."
            className="min-h-[40px] w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] py-2 pl-9 pr-3 text-xs text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs font-medium text-[#B91C1C]">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-[#EADFE4] bg-white">
        {loading && customers.length === 0 ? (
          <div className="py-16 text-center text-xs text-[#61525A]">Memuat data pelanggan...</div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center text-xs text-[#61525A]">
            <Users className="mb-2 h-8 w-8 text-[#B39CA8]" aria-hidden="true" />
            <p>
              {customers.length === 0
                ? 'Belum ada data pelanggan tercatat. Data pelanggan otomatis tersimpan saat konsumen menyelesaikan checkout.'
                : 'Tidak ada pelanggan yang sesuai dengan pencarian.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-[#EADFE4] bg-[#FCF9FA] text-[#61525A]">
                <tr>
                  <th className="px-4 py-3 font-medium">Nama Pelanggan / Toko</th>
                  <th className="px-4 py-3 font-medium">WhatsApp &amp; Email</th>
                  <th className="px-4 py-3 font-medium">Kota Pengiriman</th>
                  <th className="px-4 py-3 text-right font-medium">Jumlah Pesanan</th>
                  <th className="px-4 py-3 text-right font-medium">Total Belanja</th>
                  <th className="px-4 py-3 text-right font-medium">Terakhir Order</th>
                  <th className="px-4 py-3 text-right font-medium">Riwayat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2E8ED]">
                {filtered.map((customer) => (
                  <tr key={customer.id} className="hover:bg-[#FCF9FA]/80">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#1F181C]">{customer.fullName}</p>
                      {customer.storeName && (
                        <p className="mt-0.5 text-[11px] font-medium text-[#C81E73]">
                          {customer.storeName}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-mono text-[#1F181C]">{customer.phone}</p>
                      <p className="mt-0.5 text-[11px] text-[#6B5B63]">{customer.email}</p>
                    </td>
                    <td className="px-4 py-3.5 text-[#3D3137]">
                      {customer.city} ({customer.postalCode})
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-[#1F181C]">
                      {customer.orderCount}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-[#C81E73]">
                      {formatRupiah(customer.totalSpent)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-[#61525A]">
                      {formatDate(customer.lastOrderAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedCustomer(customer)}
                        className="rounded-md border border-[#E2D4DC] bg-white px-3 py-1.5 text-[11px] font-medium text-[#1F181C] hover:border-[#C81E73] hover:text-[#C81E73]"
                      >
                        Lihat Riwayat
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer History Drawer */}
      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Riwayat Pelanggan ${selectedCustomer.fullName}`}
        >
          <div
            onClick={() => setSelectedCustomer(null)}
            className="fixed inset-0 bg-[#1F181C]/45 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 flex h-full w-full max-w-xl flex-col bg-[#FCF9FA] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EADFE4] bg-white px-6 py-4">
              <div>
                <p className="text-xs font-medium text-[#C81E73]">Profil Pelanggan</p>
                <h2 className="font-editorial text-2xl font-semibold text-[#1F181C]">
                  {selectedCustomer.fullName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                aria-label="Tutup profil pelanggan"
                className="flex h-9 w-9 items-center justify-center rounded-md border border-[#EADFE4] text-[#3D3137] hover:bg-[#FCF9FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6 text-xs">
              <div className="rounded-lg border border-[#EADFE4] bg-white p-4 space-y-1.5">
                {selectedCustomer.storeName && (
                  <p>
                    <span className="text-[#8C7A83]">Nama Toko:</span>{' '}
                    <strong className="text-[#C81E73]">{selectedCustomer.storeName}</strong>
                  </p>
                )}
                <p>
                  <span className="text-[#8C7A83]">WhatsApp:</span>{' '}
                  <strong className="font-mono text-[#1F181C]">{selectedCustomer.phone}</strong>
                </p>
                <p>
                  <span className="text-[#8C7A83]">Email:</span>{' '}
                  <span className="text-[#1F181C]">{selectedCustomer.email}</span>
                </p>
                <p>
                  <span className="text-[#8C7A83]">Alamat:</span>{' '}
                  <span className="text-[#3D3137]">
                    {selectedCustomer.address}, {selectedCustomer.city}{' '}
                    {selectedCustomer.postalCode}
                  </span>
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-[#1F181C]">
                  Riwayat Pembelian ({selectedCustomer.orders.length} Pesanan)
                </h3>
                <div className="mt-3 space-y-3">
                  {selectedCustomer.orders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-lg border border-[#EADFE4] bg-white p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-[#1F181C]">#{order.id}</span>
                        <span className="rounded border border-[#EADFE4] bg-[#FCF9FA] px-2 py-0.5 text-[11px] font-medium text-[#3D3137]">
                          {order.status}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#6B5B63]">
                        {formatDate(order.createdAt)} · {order.purchaseType} ·{' '}
                        {order.paymentMethod.name}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between border-t border-[#F2E8ED] pt-2">
                        <span className="text-[#61525A]">
                          {order.items.reduce((s, i) => s + i.quantity, 0)} pcs produk
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-[#C81E73]">
                          {formatRupiah(order.totalAmount)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
