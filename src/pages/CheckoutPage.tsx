import { useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, ShieldCheck, ShoppingBag } from 'lucide-react';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { useStore } from '../context/StoreContext';
import { PAYMENT_METHODS, SHIPPING_METHODS } from '../data/products';
import { PaymentMethodId, ShippingMethodId } from '../types/ecommerce';
import { formatRupiah, FREE_SHIPPING_THRESHOLD } from '../utils/pricing';
import { getWhatsAppCheckoutHelpUrl } from '../utils/whatsapp';

interface FormErrors {
  fullName?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  postalCode?: string;
}

export function CheckoutPage() {
  const { cart, cartSummary, placeOrder, navigate, goBack } = useStore();

  const [fullName, setFullName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [notes, setNotes] = useState('');

  const [shippingId, setShippingId] = useState<ShippingMethodId>(
    cartSummary.totalQuantity >= 24 ? 'kargo' : 'reguler'
  );
  const [paymentId, setPaymentId] = useState<PaymentMethodId>('bca');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (cartSummary.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <ShoppingBag className="mx-auto h-12 w-12 text-[#B39CA8]" aria-hidden="true" />
        <h1 className="mt-4 font-editorial text-3xl font-semibold text-[#1F181C]">
          Keranjang Belanja Kosong
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#61525A]">
          Tambahkan produk kosmetik retail atau grosir terlebih dahulu sebelum melanjutkan proses
          checkout.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('catalog')}
            className="min-h-[44px] rounded-md bg-[#C81E73] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#A6165E]"
          >
            Lanjut Belanja di Katalog
          </button>
          <button
            type="button"
            onClick={() => navigate('wholesale')}
            className="min-h-[44px] rounded-md border border-[#E2D4DC] bg-white px-6 py-2.5 text-sm font-medium text-[#1F181C] hover:bg-[#F6EFF3]"
          >
            Order Cepat Grosir
          </button>
        </div>
      </div>
    );
  }

  const selectedShipping =
    SHIPPING_METHODS.find((m) => m.id === shippingId) || SHIPPING_METHODS[0];
  const isFreeReguler =
    selectedShipping.id === 'reguler' && cartSummary.subtotal >= FREE_SHIPPING_THRESHOLD;
  const effectiveShippingCost = isFreeReguler ? 0 : selectedShipping.cost;
  const grandTotal = cartSummary.subtotal + effectiveShippingCost;
  const isCodBlocked = grandTotal > 2500000;

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (fullName.trim().length < 3) nextErrors.fullName = 'Nama lengkap minimal 3 karakter.';
    if (!/^[0-9+\-\s]{9,16}$/.test(phone.trim())) {
      nextErrors.phone = 'Masukkan nomor WhatsApp / telepon yang valid.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Masukkan alamat email yang valid.';
    }
    if (address.trim().length < 10) {
      nextErrors.address = 'Mohon lengkapi alamat pengiriman (jalan, nomor, RT/RW).';
    }
    if (city.trim().length < 3) nextErrors.city = 'Masukkan nama kota atau kabupaten.';
    if (!/^\d{5}$/.test(postalCode.trim())) {
      nextErrors.postalCode = 'Kode pos harus terdiri dari 5 digit angka.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate() || submitting) return;

    const chosenPaymentId: PaymentMethodId =
      isCodBlocked && paymentId === 'cod' ? 'bca' : paymentId;

    setSubmitting(true);
    try {
      const created = await placeOrder({
        customer: {
          fullName: fullName.trim(),
          storeName: storeName.trim() || undefined,
          phone: phone.trim(),
          email: email.trim(),
          address: address.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
          notes: notes.trim() || undefined,
        },
        shippingMethodId: shippingId,
        paymentMethodId: chosenPaymentId,
        items: cart,
      });
      navigate('orders', { orderId: created.id });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Gagal membuat pesanan. Silakan coba kembali.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => goBack('catalog')}
          className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-[#61525A] hover:text-[#C81E73]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Kembali</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('catalog')}
          className="text-xs font-medium text-[#C81E73] hover:underline"
        >
          Lanjut Belanja
        </button>
      </div>

      <div className="mt-3 border-b border-[#EADFE4] pb-6">
        <p className="text-xs font-medium text-[#C81E73]">
          Penyelesaian Pesanan · Mode Pembelian {cartSummary.purchaseType}
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-semibold text-[#1F181C] sm:text-4xl">
          Checkout Pesanan AGS
        </h1>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left Form Column */}
        <div className="space-y-8 lg:col-span-7">
          {/* Customer Details */}
          <section className="rounded-lg border border-[#E6E0D6] bg-white p-6">
            <h2 className="font-editorial text-2xl font-semibold text-[#1F1C19]">
              01. Data Penerima &amp; Alamat
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-1">
                <label htmlFor="fullName" className="block text-xs font-medium text-[#1F1C19]">
                  Nama Lengkap *
                </label>
                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Siti Rahmawati"
                  className="mt-1.5 w-full rounded-md border border-[#DED6CA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1F1C19] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-[#A33038]">{errors.fullName}</p>
                )}
              </div>

              <div className="sm:col-span-1">
                <label htmlFor="storeName" className="block text-xs font-medium text-[#1F1C19]">
                  Nama Toko / Usaha (Opsional untuk Grosir)
                </label>
                <input
                  id="storeName"
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="Contoh: Toko Cantik Nusantara"
                  className="mt-1.5 w-full rounded-md border border-[#DED6CA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1F1C19] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="phone" className="block text-xs font-medium text-[#1F1C19]">
                  Nomor WhatsApp / Telepon *
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="081234567890"
                  className="mt-1.5 w-full rounded-md border border-[#DED6CA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1F1C19] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                />
                {errors.phone && <p className="mt-1 text-xs text-[#A33038]">{errors.phone}</p>}
              </div>

              <div>
                <label htmlFor="email" className="block text-xs font-medium text-[#1F1C19]">
                  Alamat Email *
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="mt-1.5 w-full rounded-md border border-[#DED6CA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1F1C19] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                />
                {errors.email && <p className="mt-1 text-xs text-[#A33038]">{errors.email}</p>}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="address" className="block text-xs font-medium text-[#1F1C19]">
                  Alamat Lengkap Pengiriman *
                </label>
                <textarea
                  id="address"
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Nama jalan, nomor rumah/ruko, kecamatan, dan patokan lokasi"
                  className="mt-1.5 w-full rounded-md border border-[#DED6CA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1F1C19] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                />
                {errors.address && <p className="mt-1 text-xs text-[#A33038]">{errors.address}</p>}
              </div>

              <div>
                <label htmlFor="city" className="block text-xs font-medium text-[#1F1C19]">
                  Kota / Kabupaten *
                </label>
                <input
                  id="city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Contoh: Surabaya"
                  className="mt-1.5 w-full rounded-md border border-[#DED6CA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1F1C19] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                />
                {errors.city && <p className="mt-1 text-xs text-[#A33038]">{errors.city}</p>}
              </div>

              <div>
                <label htmlFor="postalCode" className="block text-xs font-medium text-[#1F1C19]">
                  Kode Pos *
                </label>
                <input
                  id="postalCode"
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="60226"
                  className="mt-1.5 w-full rounded-md border border-[#DED6CA] bg-[#FAF8F5] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#1F1C19] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                />
                {errors.postalCode && (
                  <p className="mt-1 text-xs text-[#A33038]">{errors.postalCode}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="notes" className="block text-xs font-medium text-[#1F1C19]">
                  Catatan untuk Gudang (Opsional)
                </label>
                <input
                  id="notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Packing kayu / sertakan faktur toko"
                  className="mt-1.5 w-full rounded-md border border-[#DED6CA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1F1C19] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Shipping Method */}
          <section className="rounded-lg border border-[#E6E0D6] bg-white p-6">
            <h2 className="font-editorial text-2xl font-semibold text-[#1F1C19]">
              02. Metode Pengiriman
            </h2>
            <div className="mt-4 space-y-3">
              {SHIPPING_METHODS.map((method) => {
                const selected = shippingId === method.id;
                const freeApplied =
                  method.id === 'reguler' && cartSummary.subtotal >= FREE_SHIPPING_THRESHOLD;
                const displayCost = freeApplied ? 0 : method.cost;

                return (
                  <label
                    key={method.id}
                    className={`flex cursor-pointer items-start justify-between gap-4 rounded-md border p-4 transition-colors ${
                      selected
                        ? 'border-[#C81E73] bg-[#C81E73]/5'
                        : 'border-[#E6E0D6] hover:border-[#C9BFAF]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="shippingMethod"
                        checked={selected}
                        onChange={() => setShippingId(method.id)}
                        className="mt-1 accent-[#C81E73]"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#1F1C19]">{method.name}</p>
                        <p className="mt-0.5 text-xs text-[#6B635B]">
                          Estimasi {method.estimate} <span aria-hidden="true">·</span> {method.note}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-medium tabular-nums text-[#1F1C19]">
                      {displayCost === 0 ? 'Gratis' : formatRupiah(displayCost)}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Payment Method */}
          <section className="rounded-lg border border-[#E6E0D6] bg-white p-6">
            <h2 className="font-editorial text-2xl font-semibold text-[#1F1C19]">
              03. Metode Pembayaran
            </h2>
            <div className="mt-4 space-y-3">
              {PAYMENT_METHODS.map((method) => {
                const disabled = method.id === 'cod' && isCodBlocked;
                const selected = !disabled && paymentId === method.id;

                return (
                  <label
                    key={method.id}
                    className={`flex items-start gap-3 rounded-md border p-4 transition-colors ${
                      disabled
                        ? 'cursor-not-allowed border-[#EFEAE2] bg-[#FAF8F5] opacity-60'
                        : selected
                        ? 'cursor-pointer border-[#C81E73] bg-[#C81E73]/5'
                        : 'cursor-pointer border-[#E6E0D6] hover:border-[#C9BFAF]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      disabled={disabled}
                      checked={selected}
                      onChange={() => setPaymentId(method.id)}
                      className="mt-1 accent-[#C81E73]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#1F1C19]">{method.name}</p>
                      <p className="mt-0.5 text-xs text-[#6B635B]">
                        {disabled
                          ? 'COD hanya tersedia untuk total pesanan maksimal Rp 2.500.000.'
                          : method.description}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Summary Column */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-lg border border-[#E6E0D6] bg-white p-6">
            <h2 className="font-editorial text-2xl font-semibold text-[#1F1C19]">
              Ringkasan Pesanan
            </h2>
            <p className="mt-1 text-xs text-[#6B635B]">
              {cartSummary.items.length} jenis produk ({cartSummary.totalQuantity} pcs)
            </p>

            <ul className="mt-5 divide-y divide-[#EFEAE2] border-y border-[#EFEAE2]">
              {cartSummary.items.map((item) => (
                <li
                  key={`${item.productId}-${item.variant}`}
                  className="flex items-start justify-between gap-3 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#1F1C19]">{item.name}</p>
                    <p className="mt-0.5 text-[#6B635B]">
                      {item.variant} · {item.quantity} pcs ×{' '}
                      <span className="font-mono tabular-nums">
                        {formatRupiah(item.unitPrice)}
                      </span>{' '}
                      ({item.tierLabel})
                    </p>
                  </div>
                  <span className="shrink-0 font-mono font-semibold tabular-nums text-[#1F1C19]">
                    {formatRupiah(item.subtotal)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-[#5E564E]">
                <dt>Subtotal Produk</dt>
                <dd className="font-mono tabular-nums text-[#1F1C19]">
                  {formatRupiah(cartSummary.subtotal)}
                </dd>
              </div>
              {cartSummary.wholesaleSavings > 0 && (
                <div className="flex justify-between text-xs text-[#C81E73]">
                  <dt>Potongan Harga Grosir</dt>
                  <dd className="font-mono font-medium tabular-nums">
                    -{formatRupiah(cartSummary.wholesaleSavings)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between text-[#5E564E]">
                <dt>Biaya Pengiriman ({selectedShipping.id === 'reguler' ? 'Reguler' : selectedShipping.id === 'kargo' ? 'Kargo' : 'Ambil Gudang'})</dt>
                <dd className="font-mono tabular-nums text-[#1F1C19]">
                  {effectiveShippingCost === 0 ? 'Gratis' : formatRupiah(effectiveShippingCost)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-[#E6E0D6] pt-3">
                <dt className="font-semibold text-[#1F1C19]">Total Pembayaran</dt>
                <dd className="font-mono text-xl font-semibold tabular-nums text-[#C81E73]">
                  {formatRupiah(grandTotal)}
                </dd>
              </div>
            </dl>

            {submitError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-md bg-[#C81E73] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#A6165E] disabled:cursor-not-allowed disabled:bg-[#C6B9BB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E73]"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Memproses Pesanan...' : 'Buat Pesanan Sekarang'}</span>
            </button>

            <a
              href={getWhatsAppCheckoutHelpUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-md border border-[#16A34A]/40 bg-[#F0FDF4] px-5 py-2.5 text-xs font-medium text-[#15803D] transition-colors hover:border-[#16A34A] hover:bg-[#DCFCE7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A]"
            >
              <WhatsAppIcon className="h-4 w-4 shrink-0" />
              <span>Bantuan Checkout</span>
            </a>

            <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-[#6B635B]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#C81E73]" aria-hidden="true" />
              <span>Garansi keaslian BPOM &amp; pengemasan aman dari gudang AGS</span>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
