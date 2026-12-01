import { useMemo, useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag } from 'lucide-react';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { useStore } from '../context/StoreContext';
import { formatRupiah, getActiveTier, getRetailPrice } from '../utils/pricing';
import { getWhatsAppWholesaleUrl } from '../utils/whatsapp';

interface BulkRowState {
  variant: string;
  quantity: number;
}

export function WholesalePage() {
  const { addToCart, navigate, setIsCartOpen, products } = useStore();

  const [bulkRows, setBulkRows] = useState<Record<string, BulkRowState>>({});

  const updateRowQty = (productId: string, nextQty: number) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    const clamped = Math.max(0, Math.min(product.stock, Number.isNaN(nextQty) ? 0 : nextQty));
    setBulkRows((prev) => ({
      ...prev,
      [productId]: {
        variant: prev[productId]?.variant || product.variants[0] || 'Standar',
        quantity: clamped,
      },
    }));
  };

  const updateRowVariant = (productId: string, variant: string) => {
    setBulkRows((prev) => ({
      ...prev,
      [productId]: {
        variant,
        quantity: prev[productId]?.quantity || 0,
      },
    }));
  };

  const summary = useMemo(() => {
    let totalUnits = 0;
    let totalAmount = 0;
    let totalSavings = 0;
    let selectedSkuCount = 0;

    for (const product of products) {
      const row = bulkRows[product.id];
      if (!row || row.quantity <= 0) continue;
      selectedSkuCount += 1;
      const tier = getActiveTier(product, row.quantity);
      const retail = getRetailPrice(product);
      totalUnits += row.quantity;
      totalAmount += tier.price * row.quantity;
      totalSavings += Math.max(0, (retail - tier.price) * row.quantity);
    }
    return { totalUnits, totalAmount, totalSavings, selectedSkuCount };
  }, [bulkRows, products]);

  const handleAddAllToCart = () => {
    if (summary.totalUnits === 0) return;
    for (const product of products) {
      const row = bulkRows[product.id];
      if (row && row.quantity > 0) {
        addToCart(product.id, row.variant || product.variants[0] || 'Standar', row.quantity, false);
      }
    }
    setBulkRows({});
    setIsCartOpen(true);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      {/* Header */}
      <div className="border-b border-[#E6E0D6] pb-8">
        <p className="text-xs font-medium text-[#C81E73]">Program Grosir &amp; Mitra Reseller</p>
        <div className="mt-1 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <h1 className="text-balance font-editorial text-3xl font-semibold tracking-tight text-[#1F1C19] sm:text-4xl">
              Sistem Harga Berjenjang &amp; Order Cepat Grosir
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#5E564E]">
              AGS melayani pembelian eceran maupun partai besar dalam satu akun dan satu
              keranjang belanja. Tentukan jumlah masing-masing produk di bawah untuk langsung
              menghitung total pengadaan dan memasukkannya ke keranjang.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
            <a
              href={getWhatsAppWholesaleUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-[#16A34A]/40 bg-[#F0FDF4] px-4 py-2 text-xs font-medium text-[#15803D] transition-colors hover:border-[#16A34A] hover:bg-[#DCFCE7] whitespace-nowrap"
            >
              <WhatsAppIcon className="h-4 w-4 shrink-0" />
              <span>Konsultasi Grosir</span>
            </a>
            <button
              type="button"
              onClick={() => navigate('catalog')}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-[#DED6CA] bg-white px-4 py-2 text-xs font-medium text-[#1F1C19] hover:bg-[#F2EEE8] whitespace-nowrap"
            >
              <span>Jelajahi Katalog Visual</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 4-tier explanation strip */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-[#E6E0D6] bg-white p-4">
            <p className="text-xs font-semibold text-[#1F1C19]">01. Retail (1–5 pcs)</p>
            <p className="mt-1 text-xs leading-relaxed text-[#5E564E]">
              Harga normal satuan tanpa minimum pembelian, cocok untuk pembeli pribadi dan sampel.
            </p>
          </div>
          <div className="rounded-lg border border-[#E6E0D6] bg-white p-4">
            <p className="text-xs font-semibold text-[#1F1C19]">02. Semi-Grosir (6–23 pcs)</p>
            <p className="mt-1 text-xs leading-relaxed text-[#5E564E]">
              Potongan otomatis sekitar 14%–16% per SKU untuk reseller pemula dan dropshipper.
            </p>
          </div>
          <div className="rounded-lg border border-[#E6E0D6] bg-white p-4">
            <p className="text-xs font-semibold text-[#C81E73]">03. Grosir (24–47 pcs)</p>
            <p className="mt-1 text-xs leading-relaxed text-[#5E564E]">
              Potongan hingga 26% per SKU untuk toko kosmetik, klinik kecantikan, dan stok etalase.
            </p>
          </div>
          <div className="rounded-lg border border-[#E6E0D6] bg-white p-4">
            <p className="text-xs font-semibold text-[#C81E73]">04. Agen (48+ pcs)</p>
            <p className="mt-1 text-xs leading-relaxed text-[#5E564E]">
              Harga terbaik hingga hemat 35% dengan dukungan pengiriman kargo karton hemat.
            </p>
          </div>
        </div>
      </div>

      {/* Bulk Quick-Order Matrix */}
      <div className="mt-10">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <h2 className="font-editorial text-2xl font-semibold text-[#1F1C19]">
            Form Order Cepat Grosir
          </h2>
          <span className="text-xs text-[#6B635B]">
            Klik tombol cepat (+6 / +24) atau ketik jumlah langsung pada kolom produk
          </span>
        </div>

        <div className="mt-4 overflow-x-auto rounded-lg border border-[#E6E0D6] bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-[#E6E0D6] bg-[#FAF8F5] text-xs text-[#6B635B]">
              <tr>
                <th className="px-4 py-3 font-medium">Produk &amp; SKU</th>
                <th className="px-4 py-3 font-medium">Varian</th>
                <th className="px-4 py-3 text-right font-medium">Harga Retail</th>
                <th className="px-4 py-3 text-right font-medium">Harga Aktif</th>
                <th className="px-4 py-3 text-center font-medium">Jumlah Beli</th>
                <th className="px-4 py-3 text-right font-medium">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE2]">
              {products.map((product) => {
                const row = bulkRows[product.id] || {
                  variant: product.variants[0] || 'Standar',
                  quantity: 0,
                };
                const activeTier = getActiveTier(product, Math.max(1, row.quantity));
                const retailPrice = getRetailPrice(product);
                const lineSubtotal = row.quantity > 0 ? activeTier.price * row.quantity : 0;

                return (
                  <tr key={product.id} className="hover:bg-[#FAF8F5]/70">
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => navigate('product-detail', { productSlug: product.slug })}
                        className="text-left font-medium text-[#1F1C19] hover:text-[#C81E73]"
                      >
                        {product.name}
                      </button>
                      <div className="mt-0.5 text-xs text-[#6B635B]">
                        {product.sku} · {product.category} · Stok {product.stock}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Pilih varian ${product.name}`}
                        value={row.variant}
                        onChange={(e) => updateRowVariant(product.id, e.target.value)}
                        className="w-full max-w-[170px] rounded border border-[#DED6CA] bg-white px-2.5 py-1.5 text-xs text-[#1F1C19] focus:border-[#C81E73] focus:outline-none"
                      >
                        {product.variants.map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#6B635B]">
                      {formatRupiah(retailPrice)}
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <div className="font-mono text-xs font-semibold tabular-nums text-[#1F1C19]">
                        {formatRupiah(activeTier.price)}
                      </div>
                      <div className="text-[11px] text-[#C81E73]">
                        {row.quantity > 0 ? activeTier.label : 'Mulai 1 pcs'}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex flex-col items-center gap-1.5">
                        <div className="inline-flex items-center rounded border border-[#DED6CA] bg-white">
                          <button
                            type="button"
                            onClick={() => updateRowQty(product.id, row.quantity - 1)}
                            aria-label={`Kurangi ${product.name}`}
                            className="flex h-8 w-8 items-center justify-center text-[#5E564E] hover:bg-[#FAF8F5]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <input
                            type="number"
                            min={0}
                            max={product.stock}
                            aria-label={`Jumlah ${product.name}`}
                            value={row.quantity}
                            onChange={(e) =>
                              updateRowQty(product.id, parseInt(e.target.value, 10))
                            }
                            className="h-8 w-14 border-x border-[#DED6CA] text-center font-mono text-xs font-medium tabular-nums text-[#1F1C19] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => updateRowQty(product.id, row.quantity + 1)}
                            aria-label={`Tambah ${product.name}`}
                            className="flex h-8 w-8 items-center justify-center text-[#5E564E] hover:bg-[#FAF8F5]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          {[6, 24, 48].map((step) => (
                            <button
                              key={step}
                              type="button"
                              onClick={() => updateRowQty(product.id, row.quantity + step)}
                              className="rounded border border-[#E6E0D6] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#5E564E] hover:border-[#C81E73] hover:text-[#C81E73]"
                            >
                              +{step}
                            </button>
                          ))}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-right font-mono text-sm font-medium tabular-nums text-[#1F1C19]">
                      {lineSubtotal > 0 ? formatRupiah(lineSubtotal) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Summary Bar */}
        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-lg border border-[#E2D9CC] bg-[#F2EEE8] p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="text-xs text-[#6B635B]">
              Ringkasan Pilihan Grosir ({summary.selectedSkuCount} SKU ·{' '}
              <span className="font-mono tabular-nums">{summary.totalUnits}</span> pcs)
            </p>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-mono text-2xl font-semibold tabular-nums text-[#1F1C19]">
                {formatRupiah(summary.totalAmount)}
              </span>
              {summary.totalSavings > 0 && (
                <span className="text-xs font-medium text-[#C81E73]">
                  Total Hemat Grosir: {formatRupiah(summary.totalSavings)}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={summary.totalUnits === 0}
            onClick={handleAddAllToCart}
            className="inline-flex items-center gap-2 rounded-md bg-[#C81E73] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#A6165E] disabled:cursor-not-allowed disabled:bg-[#C6B9BB] whitespace-nowrap"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>Masukkan Semua ke Keranjang</span>
          </button>
        </div>
      </div>
    </div>
  );
}
