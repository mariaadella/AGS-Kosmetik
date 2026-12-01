import { ShoppingBag, Zap } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Product } from '../types/ecommerce';
import { formatRupiah, getLowestTierPrice, getMaxDiscountPercent, getRetailPrice } from '../utils/pricing';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
  priceMode?: 'retail' | 'grosir';
}

export function ProductCard({ product, priceMode = 'retail' }: ProductCardProps) {
  const { navigate, addToCart } = useStore();
  const retailPrice = getRetailPrice(product);
  const lowestPrice = getLowestTierPrice(product);
  const maxDiscount = getMaxDiscountPercent(product);
  const lowestTier = product.tiers[product.tiers.length - 1];
  const isOutOfStock = product.stock <= 0;

  const defaultVariant = product.variants[0];
  const defaultQty = priceMode === 'grosir' ? product.tiers[1]?.minQty || 6 : 1;

  const handleOpenDetail = () => {
    navigate('product-detail', { productSlug: product.slug });
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product.id, defaultVariant, defaultQty, false);
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = addToCart(product.id, defaultVariant, defaultQty, false);
    if (ok) {
      navigate('checkout');
    }
  };

  return (
    <article
      onClick={handleOpenDetail}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-lg border border-[#EADFE4] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D9C6D0] hover:shadow-[0_12px_30px_-12px_rgba(200,30,115,0.12)]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <ProductVisual product={product} className="h-full w-full" />
      </div>

      <div className="flex flex-1 flex-col p-5">
        {/* Unboxed 1-line metadata with typographic separator */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#6B5B63]">
          <span className="truncate">
            {product.category} <span aria-hidden="true">·</span> {product.netWeight}
          </span>
          <span
            className={`shrink-0 font-mono text-[11px] ${
              isOutOfStock ? 'font-semibold text-[#B91C1C]' : 'text-[#8C7A83]'
            }`}
          >
            {isOutOfStock ? 'Stok Habis' : `Stok ${product.stock}`}
          </span>
        </div>

        <h3 className="mt-2 line-clamp-2 text-base font-semibold leading-snug text-[#1F181C] transition-colors group-hover:text-[#C81E73]">
          {product.name}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#6B5B63]">
          {product.shortDesc}
        </p>

        {/* Pricing alignment block pushed to bottom */}
        <div className="mt-auto pt-4">
          <div className="border-t border-[#F2E8ED] pt-3.5">
            {priceMode === 'retail' ? (
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <p className="text-[11px] text-[#6B5B63]">Harga Retail</p>
                  <p className="font-mono text-base font-medium tabular-nums text-[#1F181C]">
                    {formatRupiah(retailPrice)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-[#C81E73]">
                    Grosir ({lowestTier.minQty}+ pcs)
                  </p>
                  <p className="font-mono text-sm font-medium tabular-nums text-[#C81E73]">
                    {formatRupiah(lowestPrice)}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <p className="text-[11px] text-[#C81E73]">
                    Mulai {lowestTier.minQty}+ pcs (Hemat {maxDiscount}%)
                  </p>
                  <p className="font-mono text-base font-medium tabular-nums text-[#C81E73]">
                    {formatRupiah(lowestPrice)}
                    <span className="text-xs font-normal text-[#6B5B63]"> /pcs</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-[#8C7A83]">Retail</p>
                  <p className="font-mono text-xs tabular-nums text-[#8C7A83] line-through">
                    {formatRupiah(retailPrice)}
                  </p>
                </div>
              </div>
            )}

            {isOutOfStock ? (
              <div className="mt-3.5 rounded-md border border-[#F3D8D8] bg-[#FEF2F2] px-3 py-2.5 text-center text-xs font-medium text-[#991B1B]">
                Produk sedang tidak tersedia
              </div>
            ) : (
              <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-md border border-[#C81E73] bg-white px-3 py-2 text-xs font-medium text-[#C81E73] transition-colors hover:bg-[#FDF2F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E73] whitespace-nowrap"
                >
                  <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {priceMode === 'grosir' ? `+Keranjang (${defaultQty})` : 'Tambah ke Keranjang'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-md bg-[#C81E73] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#A6165E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E73] whitespace-nowrap"
                >
                  <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Beli Sekarang</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
