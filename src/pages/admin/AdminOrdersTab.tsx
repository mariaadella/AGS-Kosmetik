import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Search, X } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { Order, OrderStatus, PaymentStatus } from '../../types/ecommerce';
import { formatRupiah } from '../../utils/pricing';

const ALL_ORDER_STATUSES: OrderStatus[] = [
  'Pesanan Baru',
  'Menunggu Pembayaran',
  'Pembayaran Berhasil',
  'Sedang Diproses',
  'Dikirim',
  'Selesai',
  'Dibatalkan',
];

const ALL_PAYMENT_STATUSES: PaymentStatus[] = [
  'Belum Dibayar',
  'Lunas',
  'Bayar di Tempat (COD)',
  'Dibatalkan',
];

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));
}

function getStatusPillClass(status: OrderStatus): string {
  switch (status) {
    case 'Selesai':
    case 'Pembayaran Berhasil':
      return 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]';
    case 'Sedang Diproses':
    case 'Dikirim':
      return 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]';
    case 'Menunggu Pembayaran':
      return 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]';
    case 'Dibatalkan':
      return 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]';
    case 'Pesanan Baru':
    default:
      return 'border-[#FBCFE8] bg-[#FDF2F8] text-[#C81E73]';
  }
}

export function AdminOrdersTab() {
  const { adminFetch } = useAdminAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Semua');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter !== 'Semua') params.set('status', statusFilter);
      if (fromDate) params.set('from', fromDate);
      if (toDate) params.set('to', toDate);

      const res = await adminFetch(`/api/admin/orders?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat daftar pesanan.');
      setOrders(data.orders || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar pesanan.');
    } finally {
      setLoading(false);
    }
  }, [adminFetch, search, statusFilter, fromDate, toDate]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleUpdateOrder = async (
    orderId: string,
    patch: { status?: OrderStatus; paymentStatus?: PaymentStatus }
  ) => {
    setSavingOrderId(orderId);
    setActionMsg(null);
    setError(null);
    try {
      const res = await adminFetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memperbarui status pesanan.');
      }
      const updated: Order = data.order;
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      if (selectedOrder?.id === updated.id) {
        setSelectedOrder(updated);
      }
      setActionMsg(`Pesanan #${updated.id} diperbarui menjadi "${updated.status}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui status pesanan.');
    } finally {
      setSavingOrderId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#1F181C] sm:text-3xl">
            Manajemen Pesanan
          </h1>
          <p className="mt-1 text-xs text-[#61525A]">
            Periksa detail pesanan konsumen dan perbarui status pemrosesan secara real-time.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadOrders()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E2D4DC] bg-white px-3.5 py-2 text-xs font-medium text-[#1F181C] hover:bg-[#F6EFF3]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Segarkan</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#EADFE4] bg-white p-4 sm:grid-cols-2 lg:grid-cols-12">
        <div className="relative lg:col-span-4">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C7A83]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari no. pesanan, nama, toko, atau WA..."
            className="min-h-[40px] w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] py-2 pl-9 pr-3 text-xs text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="lg:col-span-3">
          <select
            aria-label="Filter status pesanan"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-[40px] w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-2 text-xs text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
          >
            <option value="Semua">Semua Status Pesanan</option>
            {ALL_ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 lg:col-span-4">
          <input
            type="date"
            aria-label="Dari tanggal"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="min-h-[40px] w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-2.5 py-2 text-xs text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
          />
          <span className="text-xs text-[#6B5B63]">s/d</span>
          <input
            type="date"
            aria-label="Sampai tanggal"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="min-h-[40px] w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-2.5 py-2 text-xs text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end lg:col-span-1">
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('Semua');
              setFromDate('');
              setToDate('');
            }}
            className="min-h-[40px] w-full rounded-md border border-[#E2D4DC] px-3 text-xs font-medium text-[#61525A] hover:bg-[#F6EFF3]"
          >
            Reset
          </button>
        </div>
      </div>

      {actionMsg && (
        <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-xs font-medium text-[#15803D]">
          {actionMsg}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs font-medium text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* Orders Table */}
      <div className="overflow-hidden rounded-xl border border-[#EADFE4] bg-white">
        {loading && orders.length === 0 ? (
          <div className="py-16 text-center text-xs text-[#61525A]">Memuat data pesanan...</div>
        ) : orders.length === 0 ? (
          <div className="py-16 text-center text-xs text-[#61525A]">
            Tidak ada pesanan yang ditemukan sesuai filter saat ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead className="border-b border-[#EADFE4] bg-[#FCF9FA] text-[#61525A]">
                <tr>
                  <th className="px-4 py-3 font-medium">No. Pesanan &amp; Waktu</th>
                  <th className="px-4 py-3 font-medium">Pelanggan &amp; WhatsApp</th>
                  <th className="px-4 py-3 font-medium">Item Produk</th>
                  <th className="px-4 py-3 font-medium">Pembayaran</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Status Pesanan</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2E8ED]">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#FCF9FA]/80">
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-mono font-semibold text-[#1F181C]">#{order.id}</p>
                      <p className="mt-0.5 text-[11px] text-[#6B5B63]">
                        {formatDateTime(order.createdAt)}
                      </p>
                      <span className="mt-1 inline-block text-[10px] font-medium text-[#C81E73]">
                        {order.purchaseType}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <p className="font-medium text-[#1F181C]">
                        {order.customer.fullName}
                        {order.customer.storeName ? ` (${order.customer.storeName})` : ''}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#61525A]">
                        WA: {order.customer.phone}
                      </p>
                      <p className="mt-0.5 max-w-[220px] truncate text-[11px] text-[#8C7A83]">
                        {order.customer.city} · {order.customer.address}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <p className="font-medium text-[#1F181C]">
                        {order.items[0]?.name}
                        {order.items.length > 1 ? ` (+${order.items.length - 1} lainnya)` : ''}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#61525A]">
                        Total{' '}
                        {order.items.reduce((s, item) => s + item.quantity, 0)} pcs
                      </p>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <p className="font-medium text-[#1F181C]">{order.paymentMethod.name}</p>
                      <p className="mt-0.5 text-[11px] text-[#61525A]">
                        {order.paymentStatus || 'Belum Dibayar'}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 align-top text-right font-mono font-semibold tabular-nums text-[#1F181C]">
                      {formatRupiah(order.totalAmount)}
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <select
                        aria-label={`Ubah status pesanan ${order.id}`}
                        disabled={savingOrderId === order.id}
                        value={order.status}
                        onChange={(e) =>
                          void handleUpdateOrder(order.id, {
                            status: e.target.value as OrderStatus,
                          })
                        }
                        className={`rounded-md border px-2 py-1 text-[11px] font-semibold focus:outline-none ${getStatusPillClass(
                          order.status
                        )}`}
                      >
                        {ALL_ORDER_STATUSES.map((st) => (
                          <option key={st} value={st} className="bg-white text-[#1F181C]">
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-4 py-3.5 align-top text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="rounded-md border border-[#E2D4DC] bg-white px-3 py-1.5 text-[11px] font-medium text-[#1F181C] hover:border-[#C81E73] hover:text-[#C81E73]"
                      >
                        Detail Lengkap
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail Modal / Drawer */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Detail Pesanan ${selectedOrder.id}`}
        >
          <div
            onClick={() => setSelectedOrder(null)}
            className="fixed inset-0 bg-[#1F181C]/45 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-[#FCF9FA] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EADFE4] bg-white px-6 py-4">
              <div>
                <p className="font-mono text-xs font-semibold text-[#C81E73]">
                  #{selectedOrder.id}
                </p>
                <h2 className="font-editorial text-2xl font-semibold text-[#1F181C]">
                  Detail Lengkap Pesanan
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Tutup detail pesanan"
                className="flex h-9 w-9 items-center justify-center rounded-md border border-[#EADFE4] text-[#3D3137] hover:bg-[#FCF9FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {/* Status Management */}
              <div className="rounded-lg border border-[#EADFE4] bg-white p-4">
                <h3 className="text-xs font-semibold text-[#1F181C]">
                  Pengelolaan Status Pesanan &amp; Pembayaran
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-medium text-[#61525A]">
                      Status Pesanan
                    </label>
                    <select
                      disabled={savingOrderId === selectedOrder.id}
                      value={selectedOrder.status}
                      onChange={(e) =>
                        void handleUpdateOrder(selectedOrder.id, {
                          status: e.target.value as OrderStatus,
                        })
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-2 text-xs font-semibold text-[#1F181C] focus:border-[#C81E73] focus:outline-none"
                    >
                      {ALL_ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#61525A]">
                      Status Pembayaran
                    </label>
                    <select
                      disabled={savingOrderId === selectedOrder.id}
                      value={selectedOrder.paymentStatus || 'Belum Dibayar'}
                      onChange={(e) =>
                        void handleUpdateOrder(selectedOrder.id, {
                          paymentStatus: e.target.value as PaymentStatus,
                        })
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-2 text-xs font-semibold text-[#1F181C] focus:border-[#C81E73] focus:outline-none"
                    >
                      {ALL_PAYMENT_STATUSES.map((pst) => (
                        <option key={pst} value={pst}>
                          {pst}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-[#6B5B63]">
                  Catatan: Mengubah status menjadi <strong>Dibatalkan</strong> otomatis
                  mengembalikan stok produk ke gudang.
                </p>
              </div>

              {/* Customer & Shipping Info */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-[#EADFE4] bg-white p-4 text-xs">
                  <h3 className="font-semibold text-[#1F181C]">Informasi Pelanggan</h3>
                  <dl className="mt-2.5 space-y-1.5">
                    <div>
                      <dt className="text-[#8C7A83]">Nama Pelanggan</dt>
                      <dd className="font-medium text-[#1F181C]">
                        {selectedOrder.customer.fullName}
                        {selectedOrder.customer.storeName
                          ? ` (${selectedOrder.customer.storeName})`
                          : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#8C7A83]">Nomor WhatsApp</dt>
                      <dd className="font-mono font-medium text-[#1F181C]">
                        {selectedOrder.customer.phone}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#8C7A83]">Email</dt>
                      <dd className="text-[#3D3137]">{selectedOrder.customer.email}</dd>
                    </div>
                    <div>
                      <dt className="text-[#8C7A83]">Alamat Pengiriman</dt>
                      <dd className="leading-relaxed text-[#3D3137]">
                        {selectedOrder.customer.address}, {selectedOrder.customer.city}{' '}
                        {selectedOrder.customer.postalCode}
                      </dd>
                    </div>
                    {selectedOrder.customer.notes && (
                      <div>
                        <dt className="text-[#8C7A83]">Catatan Pelanggan</dt>
                        <dd className="text-[#C81E73]">{selectedOrder.customer.notes}</dd>
                      </div>
                    )}
                  </dl>
                </div>

                <div className="rounded-lg border border-[#EADFE4] bg-white p-4 text-xs">
                  <h3 className="font-semibold text-[#1F181C]">Waktu, Pengiriman &amp; Pembayaran</h3>
                  <dl className="mt-2.5 space-y-1.5">
                    <div>
                      <dt className="text-[#8C7A83]">Tanggal &amp; Waktu Pemesanan</dt>
                      <dd className="font-medium text-[#1F181C]">
                        {formatDateTime(selectedOrder.createdAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#8C7A83]">Jenis Pembelian</dt>
                      <dd className="font-medium text-[#C81E73]">{selectedOrder.purchaseType}</dd>
                    </div>
                    <div>
                      <dt className="text-[#8C7A83]">Metode Pengiriman</dt>
                      <dd className="font-medium text-[#1F181C]">
                        {selectedOrder.shippingMethod.name}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#8C7A83]">Metode Pembayaran</dt>
                      <dd className="font-medium text-[#1F181C]">
                        {selectedOrder.paymentMethod.name}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#8C7A83]">Status Pembayaran</dt>
                      <dd className="font-semibold text-[#1F181C]">
                        {selectedOrder.paymentStatus || 'Belum Dibayar'}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Ordered Products Table */}
              <div className="rounded-lg border border-[#EADFE4] bg-white p-4">
                <h3 className="text-xs font-semibold text-[#1F181C]">Produk yang Dipesan</h3>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[460px] text-left text-xs">
                    <thead className="border-b border-[#EADFE4] text-[#6B5B63]">
                      <tr>
                        <th className="pb-2 font-medium">Produk</th>
                        <th className="pb-2 font-medium">Tier</th>
                        <th className="pb-2 text-right font-medium">Harga Satuan</th>
                        <th className="pb-2 text-right font-medium">Jumlah</th>
                        <th className="pb-2 text-right font-medium">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2E8ED]">
                      {selectedOrder.items.map((item) => (
                        <tr key={`${item.productId}-${item.variant}`}>
                          <td className="py-2.5">
                            <p className="font-medium text-[#1F181C]">{item.name}</p>
                            <p className="text-[11px] text-[#6B5B63]">
                              {item.sku} · {item.variant}
                            </p>
                          </td>
                          <td className="py-2.5 text-[#C81E73]">{item.tierLabel}</td>
                          <td className="py-2.5 text-right font-mono tabular-nums text-[#3D3137]">
                            {formatRupiah(item.unitPrice)}
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums text-[#1F181C]">
                            {item.quantity} pcs
                          </td>
                          <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-[#1F181C]">
                            {formatRupiah(item.subtotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <dl className="mt-4 ml-auto max-w-xs space-y-1.5 border-t border-[#EADFE4] pt-3 text-xs">
                  <div className="flex justify-between text-[#61525A]">
                    <dt>Subtotal Produk</dt>
                    <dd className="font-mono tabular-nums text-[#1F181C]">
                      {formatRupiah(selectedOrder.subtotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-[#61525A]">
                    <dt>Ongkos Kirim</dt>
                    <dd className="font-mono tabular-nums text-[#1F181C]">
                      {selectedOrder.shippingCost === 0
                        ? 'Gratis'
                        : formatRupiah(selectedOrder.shippingCost)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-[#EADFE4] pt-2 text-sm font-semibold">
                    <dt className="text-[#1F181C]">Total Pembayaran</dt>
                    <dd className="font-mono tabular-nums text-[#C81E73]">
                      {formatRupiah(selectedOrder.totalAmount)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
