import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Package,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Order, OrderStatus } from '../types/ecommerce';
import { formatRupiah } from '../utils/pricing';

interface OrdersPageProps {
  initialOrderId?: string;
}

const TRACKING_STEPS: OrderStatus[] = [
  'Pesanan Baru',
  'Menunggu Pembayaran',
  'Pembayaran Berhasil',
  'Sedang Diproses',
  'Dikirim',
  'Selesai',
];

function formatOrderDate(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));
}

function getStatusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'Selesai':
    case 'Pembayaran Berhasil':
      return 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]';
    case 'Dikirim':
    case 'Sedang Diproses':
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

export function OrdersPage({ initialOrderId }: OrdersPageProps) {
  const {
    orders,
    ordersLoading,
    refreshOrders,
    lookupOrderById,
    confirmOrderPayment,
    navigate,
  } = useStore();
  const [searchId, setSearchId] = useState('');
  const [trackingQuery, setTrackingQuery] = useState('');
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [confirmingPaymentId, setConfirmingPaymentId] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | undefined>(
    initialOrderId || orders[0]?.id
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (initialOrderId) {
      setSelectedOrderId(initialOrderId);
      const exists = orders.some((o) => o.id === initialOrderId);
      if (!exists) {
        void lookupOrderById(initialOrderId);
      }
    }
  }, [initialOrderId, orders, lookupOrderById]);

  const filteredOrders = useMemo(() => {
    const q = searchId.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        (o.customer.storeName && o.customer.storeName.toLowerCase().includes(q))
    );
  }, [orders, searchId]);

  const activeOrder: Order | undefined =
    orders.find((o) => o.id === selectedOrderId) || filteredOrders[0];

  const handleCopyOrderId = (id: string) => {
    navigator.clipboard?.writeText(id);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  const handleTrackById = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackingError(null);
    const q = trackingQuery.trim();
    if (!q) return;
    setTrackingLoading(true);
    const found = await lookupOrderById(q);
    setTrackingLoading(false);
    if (!found) {
      setTrackingError(`Pesanan dengan nomor #${q} tidak ditemukan.`);
      return;
    }
    setSelectedOrderId(found.id);
    setTrackingQuery('');
  };

  const handleConfirmPayment = async (orderId: string) => {
    setConfirmingPaymentId(orderId);
    await confirmOrderPayment(orderId);
    setConfirmingPaymentId(null);
  };

  if (orders.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <Package className="mx-auto h-12 w-12 text-[#A89E92]" aria-hidden="true" />
        <h1 className="mt-4 font-editorial text-3xl font-semibold text-[#1F1C19]">
          Belum Ada Riwayat Pesanan
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#5E564E]">
          Pesanan retail maupun grosir yang Anda buat melalui halaman checkout akan tampil di sini,
          atau lacak pesanan menggunakan nomor order AGS Anda.
        </p>

        <form
          onSubmit={handleTrackById}
          className="mx-auto mt-6 flex max-w-md flex-col gap-2 sm:flex-row"
        >
          <input
            type="text"
            value={trackingQuery}
            onChange={(e) => setTrackingQuery(e.target.value)}
            placeholder="Masukkan nomor pesanan (mis. AGS-261201-1234)"
            aria-label="Nomor pesanan"
            className="min-h-[42px] flex-1 rounded-md border border-[#E2D4DC] bg-white px-3.5 py-2 text-xs text-[#1F181C] placeholder:text-[#8C7A83] focus:border-[#C81E73] focus:outline-none"
          />
          <button
            type="submit"
            disabled={trackingLoading}
            className="min-h-[42px] rounded-md bg-[#1F181C] px-4 py-2 text-xs font-medium text-white hover:bg-[#3A2E35] disabled:opacity-60 whitespace-nowrap"
          >
            {trackingLoading ? 'Mencari...' : 'Lacak Pesanan'}
          </button>
        </form>
        {trackingError && <p className="mt-2 text-xs text-[#B91C1C]">{trackingError}</p>}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('catalog')}
            className="rounded-md bg-[#C81E73] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#A6165E]"
          >
            Belanja di Katalog
          </button>
          <button
            type="button"
            onClick={() => navigate('wholesale')}
            className="rounded-md border border-[#DED6CA] bg-white px-6 py-2.5 text-sm font-medium text-[#1F1C19] hover:bg-[#F2EEE8]"
          >
            Buka Order Grosir
          </button>
        </div>
      </div>
    );
  }

  const showPaymentInstructions =
    activeOrder &&
    activeOrder.status !== 'Dibatalkan' &&
    activeOrder.paymentMethod.id !== 'cod' &&
    activeOrder.paymentStatus !== 'Lunas' &&
    (activeOrder.status === 'Pesanan Baru' || activeOrder.status === 'Menunggu Pembayaran');

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="flex flex-col justify-between gap-4 border-b border-[#EADFE4] pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-[#C81E73]">Pelacakan &amp; Invoice AGS</p>
          <h1 className="mt-1 font-editorial text-3xl font-semibold text-[#1F181C] sm:text-4xl">
            Daftar Pesanan Anda
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-56">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C7A83]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              placeholder="Filter riwayat..."
              aria-label="Filter riwayat pesanan"
              className="min-h-[40px] w-full rounded-md border border-[#E2D4DC] bg-white py-2 pl-9 pr-3 text-xs text-[#1F181C] placeholder:text-[#8C7A83] focus:border-[#C81E73] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => void refreshOrders()}
            disabled={ordersLoading}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#E2D4DC] bg-white px-3 py-2 text-xs font-medium text-[#3D3137] hover:bg-[#FCF9FA] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${ordersLoading ? 'animate-spin' : ''}`} />
            <span>Perbarui Status</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('catalog')}
            className="min-h-[40px] rounded-md border border-[#C81E73] bg-white px-4 py-2 text-xs font-medium text-[#C81E73] transition-colors hover:bg-[#FDF2F8] whitespace-nowrap"
          >
            Lanjut Belanja
          </button>
        </div>
      </div>

      {/* Direct Order ID Lookup Bar */}
      <form
        onSubmit={handleTrackById}
        className="mt-5 flex flex-col gap-2 rounded-lg border border-[#EADFE4] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="text-xs text-[#61525A]">
          <strong className="font-semibold text-[#1F181C]">Lacak Nomor Pesanan:</strong> Masukkan
          kode invoice (contoh: <span className="font-mono">AGS-...</span>) untuk memuat status terbaru.
        </div>
        <div className="flex flex-1 gap-2 sm:max-w-sm">
          <input
            type="text"
            value={trackingQuery}
            onChange={(e) => setTrackingQuery(e.target.value)}
            placeholder="Nomor pesanan AGS..."
            className="min-h-[38px] flex-1 rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-1.5 font-mono text-xs text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={trackingLoading}
            className="min-h-[38px] rounded-md bg-[#1F181C] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#3A2E35] disabled:opacity-60 whitespace-nowrap"
          >
            {trackingLoading ? 'Mencari...' : 'Lacak'}
          </button>
        </div>
      </form>
      {trackingError && <p className="mt-2 text-xs text-[#B91C1C]">{trackingError}</p>}

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Order List */}
        <div className="space-y-3 lg:col-span-4">
          {filteredOrders.length === 0 ? (
            <div className="rounded-lg border border-[#E6E0D6] bg-white p-6 text-center text-xs text-[#6B635B]">
              Tidak ada pesanan yang cocok dengan pencarian &ldquo;{searchId}&rdquo;.
            </div>
          ) : (
            filteredOrders.map((order) => {
              const isSelected = activeOrder?.id === order.id;
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => setSelectedOrderId(order.id)}
                  className={`w-full rounded-lg border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-[#C81E73] bg-white shadow-xs'
                      : 'border-[#E6E0D6] bg-white/70 hover:border-[#C9BFAF] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#1F1C19]">
                      #{order.id}
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${getStatusBadgeClass(
                        order.status
                      )}`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#5E564E]">
                    {order.customer.storeName || order.customer.fullName} · {order.purchaseType}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between border-t border-[#F2EEE8] pt-2 text-xs">
                    <span className="text-[#6B635B]">{formatOrderDate(order.createdAt)}</span>
                    <span className="font-mono font-semibold tabular-nums text-[#1F1C19]">
                      {formatRupiah(order.totalAmount)}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right: Active Order Detail / Receipt */}
        {activeOrder && (
          <div className="lg:col-span-8">
            <div className="rounded-lg border border-[#E6E0D6] bg-white p-6 sm:p-8">
              {/* Confirmation Header */}
              <div className="flex flex-col justify-between gap-4 border-b border-[#E6E0D6] pb-6 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-semibold ${getStatusBadgeClass(
                        activeOrder.status
                      )}`}
                    >
                      {activeOrder.status === 'Dibatalkan' ? (
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{activeOrder.status}</span>
                    </span>
                    {activeOrder.paymentStatus && (
                      <span className="text-[#61525A]">
                        Pembayaran: <strong className="text-[#1F181C]">{activeOrder.paymentStatus}</strong>
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2.5 font-editorial text-2xl font-semibold text-[#1F1C19] sm:text-3xl">
                    Ringkasan &amp; Bukti Pesanan #{activeOrder.id}
                  </h2>
                  <p className="mt-1 text-xs text-[#6B635B]">
                    Dibuat pada {formatOrderDate(activeOrder.createdAt)} · Kategori Pembelian:{' '}
                    <strong className="text-[#1F1C19]">{activeOrder.purchaseType}</strong>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyOrderId(activeOrder.id)}
                  className="inline-flex items-center gap-1.5 self-start rounded-md border border-[#DED6CA] bg-[#FAF8F5] px-3 py-1.5 font-mono text-xs text-[#1F1C19] hover:bg-[#F2EEE8]"
                >
                  <ClipboardCheck className="h-3.5 w-3.5 text-[#C81E73]" aria-hidden="true" />
                  <span>{copiedId === activeOrder.id ? 'Disalin' : `Salin #${activeOrder.id}`}</span>
                </button>
              </div>

              {/* Status Progression Bar */}
              <div className="mt-6">
                <p className="text-xs font-semibold text-[#1F1C19]">Progres Pesanan</p>
                {activeOrder.status === 'Dibatalkan' ? (
                  <div className="mt-3 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]">
                    Pesanan ini telah dibatalkan oleh toko dan stok produk telah dikembalikan ke gudang.
                  </div>
                ) : (
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                    {TRACKING_STEPS.map((step, index) => {
                      const currentIdx = TRACKING_STEPS.indexOf(activeOrder.status);
                      const reached = index <= currentIdx;
                      return (
                        <div
                          key={step}
                          className={`rounded-md border px-2.5 py-2 text-[11px] leading-snug ${
                            reached
                              ? 'border-[#C81E73]/40 bg-[#C81E73]/8 font-medium text-[#C81E73]'
                              : 'border-[#EFEAE2] bg-[#FAF8F5] text-[#8A8075]'
                          }`}
                        >
                          <div className="font-mono text-[10px]">0{index + 1}.</div>
                          <div className="mt-0.5">{step}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Payment Instructions Box */}
              {showPaymentInstructions && (
                <div className="mt-6 rounded-md border border-[#E2D9CC] bg-[#FAF8F5] p-4 text-xs text-[#3B352F]">
                  <p className="font-semibold text-[#1F1C19]">
                    Instruksi Pembayaran ({activeOrder.paymentMethod.name})
                  </p>
                  <p className="mt-1 leading-relaxed text-[#5E564E]">
                    Silakan transfer tepat sebesar{' '}
                    <strong className="font-mono tabular-nums text-[#1F1C19]">
                      {formatRupiah(activeOrder.totalAmount)}
                    </strong>{' '}
                    ke rekening resmi <strong>PT April Grosir Sentosa</strong> (
                    {activeOrder.paymentMethod.id === 'bca'
                      ? 'BCA 8220-4190-88'
                      : activeOrder.paymentMethod.id === 'mandiri'
                      ? 'Mandiri 142-00-1928374-5'
                      : 'Scan QRIS AGS Official di aplikasi bank Anda'}
                    ). Setelah transfer, klik tombol konfirmasi di bawah agar pesanan segera
                    diproses admin.
                  </p>
                  <button
                    type="button"
                    disabled={confirmingPaymentId === activeOrder.id}
                    onClick={() => void handleConfirmPayment(activeOrder.id)}
                    className="mt-3 rounded-md bg-[#C81E73] px-4 py-2 text-xs font-medium text-white hover:bg-[#A6165E] disabled:opacity-60"
                  >
                    {confirmingPaymentId === activeOrder.id
                      ? 'Mengirim Konfirmasi...'
                      : 'Konfirmasi Sudah Transfer / Bayar'}
                  </button>
                </div>
              )}

              {/* Shipping & Customer Grid */}
              <div className="mt-6 grid grid-cols-1 gap-6 border-t border-[#EFEAE2] pt-6 sm:grid-cols-2">
                <div className="text-xs">
                  <h3 className="font-semibold text-[#1F1C19]">Tujuan Pengiriman</h3>
                  <p className="mt-2 font-medium text-[#1F1C19]">
                    {activeOrder.customer.fullName}
                    {activeOrder.customer.storeName ? ` (${activeOrder.customer.storeName})` : ''}
                  </p>
                  <p className="mt-1 text-[#5E564E]">{activeOrder.customer.phone}</p>
                  <p className="mt-1 leading-relaxed text-[#5E564E]">
                    {activeOrder.customer.address}, {activeOrder.customer.city}{' '}
                    {activeOrder.customer.postalCode}
                  </p>
                  {activeOrder.customer.notes && (
                    <p className="mt-1.5 text-[#6B635B]">
                      Catatan: {activeOrder.customer.notes}
                    </p>
                  )}
                </div>

                <div className="text-xs">
                  <h3 className="font-semibold text-[#1F1C19]">Ekspedisi &amp; Pembayaran</h3>
                  <p className="mt-2 text-[#5E564E]">
                    Pengiriman:{' '}
                    <strong className="font-medium text-[#1F1C19]">
                      {activeOrder.shippingMethod.name}
                    </strong>
                  </p>
                  <p className="mt-1 text-[#5E564E]">
                    Estimasi: {activeOrder.shippingMethod.estimate}
                  </p>
                  <p className="mt-1 text-[#5E564E]">
                    Pembayaran:{' '}
                    <strong className="font-medium text-[#1F1C19]">
                      {activeOrder.paymentMethod.name}
                    </strong>
                  </p>
                  {activeOrder.paymentStatus && (
                    <p className="mt-1 text-[#5E564E]">
                      Status Pembayaran:{' '}
                      <strong className="font-medium text-[#1F1C19]">
                        {activeOrder.paymentStatus}
                      </strong>
                    </p>
                  )}
                </div>
              </div>

              {/* Itemized Table */}
              <div className="mt-6 overflow-x-auto border-t border-[#EFEAE2] pt-6">
                <h3 className="text-xs font-semibold text-[#1F1C19]">Rincian Produk</h3>
                <table className="mt-3 w-full min-w-[500px] text-left text-xs">
                  <thead className="border-b border-[#E6E0D6] text-[#6B635B]">
                    <tr>
                      <th className="pb-2 font-medium">Produk</th>
                      <th className="pb-2 font-medium">Tingkatan</th>
                      <th className="pb-2 text-right font-medium">Harga / pcs</th>
                      <th className="pb-2 text-right font-medium">Qty</th>
                      <th className="pb-2 text-right font-medium">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2EEE8]">
                    {activeOrder.items.map((item) => (
                      <tr key={`${item.productId}-${item.variant}`}>
                        <td className="py-3">
                          <p className="font-medium text-[#1F1C19]">{item.name}</p>
                          <p className="text-[#6B635B]">
                            {item.sku} · {item.variant}
                          </p>
                        </td>
                        <td className="py-3 text-[#C81E73]">{item.tierLabel}</td>
                        <td className="py-3 text-right font-mono tabular-nums text-[#5E564E]">
                          {formatRupiah(item.unitPrice)}
                        </td>
                        <td className="py-3 text-right font-mono tabular-nums text-[#1F1C19]">
                          {item.quantity}
                        </td>
                        <td className="py-3 text-right font-mono font-medium tabular-nums text-[#1F1C19]">
                          {formatRupiah(item.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <dl className="mt-4 ml-auto max-w-xs space-y-2 border-t border-[#E6E0D6] pt-4 text-xs">
                  <div className="flex justify-between text-[#5E564E]">
                    <dt>Subtotal Produk</dt>
                    <dd className="font-mono tabular-nums text-[#1F1C19]">
                      {formatRupiah(activeOrder.subtotal)}
                    </dd>
                  </div>
                  {activeOrder.wholesaleSavings > 0 && (
                    <div className="flex justify-between text-[#C81E73]">
                      <dt>Total Hemat Grosir</dt>
                      <dd className="font-mono font-medium tabular-nums">
                        -{formatRupiah(activeOrder.wholesaleSavings)}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between text-[#5E564E]">
                    <dt>Ongkos Kirim</dt>
                    <dd className="font-mono tabular-nums text-[#1F1C19]">
                      {activeOrder.shippingCost === 0
                        ? 'Gratis'
                        : formatRupiah(activeOrder.shippingCost)}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-[#E6E0D6] pt-2.5 text-sm">
                    <dt className="font-semibold text-[#1F1C19]">Total Pembayaran</dt>
                    <dd className="font-mono text-lg font-semibold tabular-nums text-[#C81E73]">
                      {formatRupiah(activeOrder.totalAmount)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
