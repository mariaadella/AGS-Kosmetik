import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { ProductVisual } from '../components/ProductVisual';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { useStore } from '../context/StoreContext';
import { formatRupiah, getActiveTier, getRetailPrice } from '../utils/pricing';
import { getWhatsAppProductUrl } from '../utils/whatsapp';

interface ProductDetailPageProps {
  slug?: string;
}

export function ProductDetailPage({ slug }: ProductDetailPageProps) {
  const { navigate, goBack, addToCart, products } = useStore();
  const product = products.find((p) => p.slug === slug) || products[0];
  const isOutOfStock = !product || product.stock <= 0;

  const [selectedVariant, setSelectedVariant] = useState(product?.variants[0] || 'Standar');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants[0] || 'Standar');
      setQuantity(1);
    }
  }, [product]);

  if (!product) {
    return null;
  }

  const activeTier = getActiveTier(product, quantity);
  const retailPrice = getRetailPrice(product);
  const lineTotal = activeTier.price * quantity;
  const totalSavings = Math.max(0, (retailPrice - activeTier.price) * quantity);

  const relatedProducts = products.filter(
    (p) => p.id !== product.id && (p.category === product.category || p.featured)
  ).slice(0, 3);

  const handleQtyChange = (nextQty: number) => {
    if (Number.isNaN(nextQty)) return;
    const clamped = Math.max(1, Math.min(Math.max(1, product.stock), nextQty));
    setQuantity(clamped);
  };

  const handleAddToCart = () => {
    addToCart(product.id, selectedVariant, quantity, false);
  };

  const handleBuyNow = () => {
    const ok = addToCart(product.id, selectedVariant, quantity, false);
    if (ok) {
      navigate('checkout');
    }
  };

  const presetQuantities = product.tiers.map((t) => t.minQty);
  const productUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}#/produk/${product.slug}`
      : `#/produk/${product.slug}`;
  const whatsAppProductUrl = getWhatsAppProductUrl({
    name: product.name,
    priceText: formatRupiah(activeTier.price),
    url: productUrl,
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Breadcrumb & Back Navigation */}
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B5B63]">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => goBack('catalog')}
            className="inline-flex min-h-[36px] items-center gap-1.5 font-medium text-[#1F181C] transition-colors hover:text-[#C81E73] whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali</span>
          </button>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={() => navigate('catalog')}
            className="hover:text-[#C81E73] whitespace-nowrap"
          >
            Produk
          </button>
          <span aria-hidden="true">/</span>
          <span className="truncate text-[#1F181C]">{product.name}</span>
        </div>

        <button
          type="button"
          onClick={() => navigate('catalog')}
          className="font-medium text-[#C81E73] hover:underline whitespace-nowrap"
        >
          Lanjut Belanja
        </button>
      </nav>

      {/* Main 2-column Contiguous Purchase Module */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        {/* Sticky Gallery Left */}
        <div className="lg:sticky lg:top-24 lg:col-span-6">
          <div className="aspect-[4/3] overflow-hidden rounded-lg border border-[#E6E0D6] bg-white">
            <ProductVisual product={product} className="h-full w-full" />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B635B]">
            <span>SKU: {product.sku}</span>
            <span>BPOM: {product.bpomCode}</span>
            <span>Netto: {product.netWeight}</span>
          </div>
        </div>

        {/* Purchase Module Right */}
        <div className="lg:col-span-6">
          <p className="text-xs font-medium text-[#C81E73]">
            {product.brand} <span aria-hidden="true">·</span> {product.category}
          </p>
          <h1 className="mt-1.5 font-editorial text-3xl font-semibold leading-tight text-[#1F1C19] sm:text-4xl">
            {product.name}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#5E564E]">{product.description}</p>

          {/* Active Price Readout */}
          <div className="mt-6 rounded-lg border border-[#E6E0D6] bg-white p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-xs text-[#6B635B]">
                  Harga Aktif ({activeTier.label} · {quantity} pcs)
                </p>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="font-mono text-2xl font-semibold tabular-nums text-[#1F1C19]">
                    {formatRupiah(activeTier.price)}
                  </span>
                  <span className="text-xs text-[#6B635B]">/ pcs</span>
                  {activeTier.price < retailPrice && (
                    <span className="font-mono text-sm tabular-nums text-[#8A8075] line-through">
                      {formatRupiah(retailPrice)}
                    </span>
                  )}
                </div>
              </div>
              <span className="text-xs font-medium text-[#5E564E]">
                Stok tersedia: <strong className="font-mono tabular-nums">{product.stock}</strong>
              </span>
            </div>

            {/* Tiered Pricing Table */}
            <div className="mt-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#1F1C19]">
                  Daftar Harga Berjenjang (Klik untuk pilih jumlah)
                </p>
              </div>
              <div className="mt-2.5 overflow-hidden rounded-md border border-[#E6E0D6]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8F5] text-[#6B635B]">
                    <tr>
                      <th className="px-3 py-2 font-medium">Tingkatan</th>
                      <th className="px-3 py-2 font-medium">Jumlah Beli</th>
                      <th className="px-3 py-2 text-right font-medium">Harga / pcs</th>
                      <th className="px-3 py-2 text-right font-medium">Hemat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEAE2]">
                    {product.tiers.map((tier) => {
                      const isActive = activeTier.label === tier.label;
                      const discountPct =
                        retailPrice > 0
                          ? Math.round(((retailPrice - tier.price) / retailPrice) * 100)
                          : 0;
                      return (
                        <tr
                          key={tier.label}
                          onClick={() => handleQtyChange(tier.minQty)}
                          className={`cursor-pointer transition-colors ${
                            isActive
                              ? 'bg-[#C81E73]/8 font-medium text-[#1F1C19]'
                              : 'hover:bg-[#FAF8F5] text-[#5E564E]'
                          }`}
                        >
                          <td className="px-3 py-2.5">
                            <span className={isActive ? 'font-semibold text-[#C81E73]' : ''}>
                              {tier.label}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 font-mono tabular-nums">
                            {tier.maxQty
                              ? `${tier.minQty}–${tier.maxQty} pcs`
                              : `${tier.minQty}+ pcs`}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#1F1C19]">
                            {formatRupiah(tier.price)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                            {discountPct > 0 ? (
                              <span className="text-[#C81E73]">-{discountPct}%</span>
                            ) : (
                              <span className="text-[#8A8075]">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Variant Selection */}
            <div className="mt-5">
              <p className="text-xs font-semibold text-[#1F1C19]">
                Pilih Varian: <span className="font-normal text-[#5E564E]">{selectedVariant}</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const selected = selectedVariant === variant;
                  return (
                    <button
                      key={variant}
                      type="button"
                      onClick={() => setSelectedVariant(variant)}
                      className={`rounded-md border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        selected
                          ? 'border-[#C81E73] bg-[#C81E73] text-white'
                          : 'border-[#DED6CA] bg-[#FAF8F5] text-[#3B352F] hover:border-[#B8AC9B]'
                      }`}
                    >
                      {variant}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity Stepper & Presets */}
            <div className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="pdp-qty" className="text-xs font-semibold text-[#1F1C19]">
                  Jumlah Pembelian
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {presetQuantities.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleQtyChange(preset)}
                      className={`rounded border px-2.5 py-1 font-mono text-[11px] tabular-nums transition-colors ${
                        quantity === preset
                          ? 'border-[#C81E73] bg-[#C81E73]/10 font-semibold text-[#C81E73]'
                          : 'border-[#E2D9CC] bg-white text-[#5E564E] hover:border-[#B8AC9B]'
                      }`}
                    >
                      {preset} pcs
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-2.5 flex items-center gap-4">
                <div className="inline-flex items-center rounded-md border border-[#DED6CA] bg-white">
                  <button
                    type="button"
                    onClick={() => handleQtyChange(quantity - 1)}
                    aria-label="Kurangi jumlah"
                    className="flex h-10 w-10 items-center justify-center text-[#3B352F] transition-colors hover:bg-[#FAF8F5] disabled:opacity-40"
                    disabled={quantity <= 1}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    id="pdp-qty"
                    type="number"
                    min={1}
                    max={product.stock}
                    value={quantity}
                    onChange={(e) => handleQtyChange(parseInt(e.target.value, 10))}
                    className="h-10 w-16 border-x border-[#DED6CA] text-center font-mono text-sm font-medium tabular-nums text-[#1F1C19] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleQtyChange(quantity + 1)}
                    aria-label="Tambah jumlah"
                    className="flex h-10 w-10 items-center justify-center text-[#3B352F] transition-colors hover:bg-[#FAF8F5]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex-1 text-right">
                  <p className="text-xs text-[#6B635B]">Subtotal</p>
                  <p className="font-mono text-lg font-semibold tabular-nums text-[#1F1C19]">
                    {formatRupiah(lineTotal)}
                  </p>
                  {totalSavings > 0 && (
                    <p className="text-xs font-medium text-[#C81E73]">
                      Hemat {formatRupiah(totalSavings)} (Harga {activeTier.label})
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Action CTAs */}
            {isOutOfStock ? (
              <div className="mt-6 rounded-md border border-[#F3D8D8] bg-[#FEF2F2] px-4 py-3 text-center text-sm font-medium text-[#991B1B]">
                Maaf, produk sedang tidak tersedia saat ini.
              </div>
            ) : (
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-md border border-[#C81E73] bg-white px-5 py-3 text-sm font-medium text-[#C81E73] transition-colors hover:bg-[#FDF2F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E73]"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  <span>Tambah ke Keranjang</span>
                </button>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-md bg-[#C81E73] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#A6165E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E73]"
                >
                  Beli Sekarang
                </button>
              </div>
            )}

            <a
              href={whatsAppProductUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-[#16A34A]/40 bg-[#F0FDF4] px-5 py-2.5 text-sm font-medium text-[#15803D] transition-colors hover:border-[#16A34A] hover:bg-[#DCFCE7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A]"
            >
              <WhatsAppIcon className="h-4 w-4 shrink-0" />
              <span>Tanyakan Produk Ini</span>
            </a>
          </div>

          {/* Product Details Specifications */}
          <div className="mt-8 space-y-6 border-t border-[#E6E0D6] pt-6">
            <div>
              <h2 className="font-sans text-sm font-semibold text-[#1F1C19]">Manfaat Utama</h2>
              <ul className="mt-2.5 space-y-2 text-sm text-[#5E564E]">
                {product.benefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#C81E73]" aria-hidden="true" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-sm font-semibold text-[#1F1C19]">Cara Pemakaian</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#5E564E]">{product.howToUse}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      <section className="mt-16 border-t border-[#E6E0D6] pt-12">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-2xl font-semibold text-[#1F1C19] sm:text-3xl">
            Produk Terkait Lainnya
          </h2>
          <button
            type="button"
            onClick={() => navigate('catalog')}
            className="text-xs font-medium text-[#C81E73] hover:underline"
          >
            Lihat Semua
          </button>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {relatedProducts.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>
    </div>
  );
}
