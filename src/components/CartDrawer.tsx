import { useEffect, useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatRupiah, FREE_SHIPPING_THRESHOLD, getNextTier } from '../utils/pricing';
import { getWhatsAppCartUrl } from '../utils/whatsapp';
import { ProductVisual } from './ProductVisual';
import { WhatsAppIcon } from './WhatsAppIcon';

export function CartDrawer() {
  const {
    route,
    products,
    isCartOpen,
    setIsCartOpen,
    cartSummary,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    navigate,
  } = useStore();

  const [confirmRemoveKey, setConfirmRemoveKey] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  useEffect(() => {
    if (!isCartOpen) {
      setConfirmRemoveKey(null);
      setConfirmClearAll(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCartOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;

  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - cartSummary.subtotal);

  const handleGoToCheckout = () => {
    setIsCartOpen(false);
    navigate('checkout');
  };

  const handleContinueShopping = () => {
    setIsCartOpen(false);
    if (route.page === 'checkout' || route.page === 'orders') {
      navigate('catalog');
    }
  };

  const handleExploreCatalog = () => {
    setIsCartOpen(false);
    navigate('catalog');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Keranjang Belanja AGS"
    >
      {/* Backdrop */}
      <div
        onClick={() => setIsCartOpen(false)}
        className="fixed inset-0 bg-[#1F181C]/45 backdrop-blur-[1px] transition-opacity"
      />

      {/* Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#FCF9FA] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#EADFE4] bg-white px-5 py-4">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#1F181C]">
              Keranjang Belanja
            </h2>
            <p className="text-xs text-[#6B5B63]">
              {cartSummary.totalQuantity > 0
                ? `${cartSummary.totalQuantity} pcs · Mode ${cartSummary.purchaseType}`
                : 'Belum ada produk dipilih'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Tutup keranjang belanja"
            className="flex h-10 w-10 items-center justify-center rounded-md border border-[#EADFE4] text-[#3D3137] transition-colors hover:bg-[#FCF9FA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Free shipping progress line */}
        {cartSummary.items.length > 0 && (
          <div className="border-b border-[#EADFE4] bg-[#F6EFF3] px-5 py-2.5 text-xs text-[#3D3137]">
            {remainingForFreeShipping > 0 ? (
              <span>
                Tambah belanja{' '}
                <strong className="font-mono tabular-nums text-[#C81E73]">
                  {formatRupiah(remainingForFreeShipping)}
                </strong>{' '}
                lagi untuk gratis ongkir Reguler.
              </span>
            ) : (
              <span className="font-medium text-[#C81E73]">
                Selamat! Pesanan Anda memenuhi syarat gratis ongkir pengiriman Reguler.
              </span>
            )}
          </div>
        )}

        {/* Itemized List */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cartSummary.items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <ShoppingBag className="h-10 w-10 text-[#B39CA8]" aria-hidden="true" />
              <p className="mt-4 font-editorial text-2xl font-semibold text-[#1F181C]">
                Keranjang masih kosong
              </p>
              <p className="mt-1.5 max-w-xs text-sm text-[#6B5B63]">
                Pilih produk kosmetik retail atau tambahkan jumlah grosir untuk mendapatkan harga
                berjenjang.
              </p>
              <button
                type="button"
                onClick={handleExploreCatalog}
                className="mt-6 min-h-[44px] rounded-md bg-[#C81E73] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#A6165E]"
              >
                Jelajahi Katalog Produk
              </button>
            </div>
          ) : (
            <>
              <div className="mb-3 flex items-center justify-between text-xs text-[#6B5B63]">
                <span>{cartSummary.items.length} jenis produk</span>
                {!confirmClearAll ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="font-medium text-[#6B5B63] hover:text-[#C81E73]"
                  >
                    Kosongkan Keranjang
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-[#991B1B]">Hapus semua?</span>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      className="rounded border border-[#E2D4DC] bg-white px-2 py-0.5 text-[11px] text-[#3D3137]"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        clearCart();
                        setConfirmClearAll(false);
                      }}
                      className="rounded bg-[#991B1B] px-2 py-0.5 text-[11px] font-medium text-white"
                    >
                      Ya, Kosongkan
                    </button>
                  </div>
                )}
              </div>

              <ul className="space-y-4">
                {cartSummary.items.map((item) => {
                  const product = products.find((p) => p.id === item.productId);
                  if (!product) return null;
                  const itemKey = `${item.productId}-${item.variant}`;
                  const isConfirmingDelete = confirmRemoveKey === itemKey;
                  const nextTier = getNextTier(product, item.quantity);
                  const qtyNeeded = nextTier ? nextTier.minQty - item.quantity : 0;

                  return (
                    <li
                      key={itemKey}
                      className="rounded-lg border border-[#EADFE4] bg-white p-3.5"
                    >
                      <div className="flex gap-3.5">
                        <div className="h-20 w-24 shrink-0 overflow-hidden rounded-md border border-[#F2E8ED]">
                          <ProductVisual product={product} className="h-full w-full" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setIsCartOpen(false);
                                navigate('product-detail', { productSlug: product.slug });
                              }}
                              className="text-left text-sm font-semibold leading-snug text-[#1F181C] hover:text-[#C81E73]"
                            >
                              {item.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveKey(itemKey)}
                              aria-label={`Hapus ${item.name}`}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-[#8C7A83] hover:bg-[#FCF9FA] hover:text-[#C81E73]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <p className="mt-0.5 text-xs text-[#6B5B63]">
                            {item.variant} <span aria-hidden="true">·</span>{' '}
                            <span className="font-medium text-[#C81E73]">{item.tierLabel}</span>
                          </p>

                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <div className="inline-flex items-center rounded border border-[#E2D4DC] bg-[#FCF9FA]">
                              <button
                                type="button"
                                onClick={() => {
                                  if (item.quantity <= 1) {
                                    setConfirmRemoveKey(itemKey);
                                  } else {
                                    updateCartQuantity(
                                      item.productId,
                                      item.variant,
                                      item.quantity - 1
                                    );
                                  }
                                }}
                                aria-label="Kurangi jumlah"
                                className="flex h-9 w-9 items-center justify-center text-[#3D3137] hover:bg-white"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <input
                                type="number"
                                min={1}
                                max={product.stock}
                                aria-label={`Jumlah ${item.name}`}
                                value={item.quantity}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value, 10);
                                  if (!Number.isNaN(val)) {
                                    if (val <= 0) {
                                      setConfirmRemoveKey(itemKey);
                                    } else {
                                      updateCartQuantity(item.productId, item.variant, val);
                                    }
                                  }
                                }}
                                className="h-9 w-12 border-x border-[#E2D4DC] bg-white text-center font-mono text-xs font-medium tabular-nums text-[#1F181C] focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateCartQuantity(
                                    item.productId,
                                    item.variant,
                                    item.quantity + 1
                                  )
                                }
                                aria-label="Tambah jumlah"
                                className="flex h-9 w-9 items-center justify-center text-[#3D3137] hover:bg-white"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <div className="text-right">
                              <p className="font-mono text-sm font-semibold tabular-nums text-[#1F181C]">
                                {formatRupiah(item.subtotal)}
                              </p>
                              <p className="font-mono text-[11px] tabular-nums text-[#6B5B63]">
                                {formatRupiah(item.unitPrice)} / pcs
                              </p>
                            </div>
                          </div>

                          {/* Delete Confirmation Prompt */}
                          {isConfirmingDelete && (
                            <div className="mt-3 flex items-center justify-between gap-2 rounded-md border border-[#F3D8D8] bg-[#FEF2F2] px-3 py-2 text-xs">
                              <span className="font-medium text-[#991B1B]">
                                Hapus produk ini?
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setConfirmRemoveKey(null)}
                                  className="rounded border border-[#E2D4DC] bg-white px-2.5 py-1 text-[11px] font-medium text-[#3D3137] hover:bg-[#FCF9FA]"
                                >
                                  Batal
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    removeFromCart(item.productId, item.variant);
                                    setConfirmRemoveKey(null);
                                  }}
                                  className="rounded bg-[#991B1B] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#7F1D1D]"
                                >
                                  Ya, Hapus
                                </button>
                              </div>
                            </div>
                          )}

                          {nextTier && qtyNeeded > 0 && qtyNeeded <= 12 && !isConfirmingDelete && (
                            <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#F2E8ED] pt-2 text-[11px] text-[#61525A]">
                              <span>
                                Tambah {qtyNeeded} pcs untuk harga {nextTier.label} (
                                <span className="font-mono tabular-nums">
                                  {formatRupiah(nextTier.price)}
                                </span>
                                )
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateCartQuantity(item.productId, item.variant, nextTier.minQty)
                                }
                                className="shrink-0 font-medium text-[#C81E73] hover:underline"
                              >
                                Set {nextTier.minQty}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        {/* Drawer Footer */}
        {cartSummary.items.length > 0 && (
          <div className="border-t border-[#EADFE4] bg-white p-5">
            <div className="space-y-2 text-sm">
              {cartSummary.wholesaleSavings > 0 && (
                <div className="flex items-center justify-between text-xs text-[#C81E73]">
                  <span>Total Hemat Harga Grosir</span>
                  <span className="font-mono font-medium tabular-nums">
                    -{formatRupiah(cartSummary.wholesaleSavings)}
                  </span>
                </div>
              )}
              <div className="flex items-baseline justify-between">
                <span className="font-medium text-[#1F181C]">Subtotal Belanja</span>
                <span className="font-mono text-xl font-semibold tabular-nums text-[#1F181C]">
                  {formatRupiah(cartSummary.subtotal)}
                </span>
              </div>
              <p className="text-[11px] text-[#6B5B63]">
                Ongkos kirim dihitung pada halaman checkout.
              </p>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleGoToCheckout}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#C81E73] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#A6165E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E73]"
              >
                <span>Checkout Sekarang</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <a
                href={getWhatsAppCartUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-md border border-[#16A34A]/40 bg-[#F0FDF4] px-5 py-2 text-xs font-medium text-[#15803D] transition-colors hover:border-[#16A34A] hover:bg-[#DCFCE7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A]"
              >
                <WhatsAppIcon className="h-4 w-4 shrink-0" />
                <span>Tanyakan Pesanan Saya</span>
              </a>
              <button
                type="button"
                onClick={handleContinueShopping}
                className="flex min-h-[40px] w-full items-center justify-center rounded-md border border-[#E2D4DC] bg-white px-5 py-2 text-xs font-medium text-[#3D3137] transition-colors hover:bg-[#FCF9FA]"
              >
                Lanjut Belanja
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
