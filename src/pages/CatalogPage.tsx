import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { PRODUCT_CATEGORIES } from '../data/products';
import { ProductCategory } from '../types/ecommerce';
import { getLowestTierPrice, getMaxDiscountPercent, getRetailPrice } from '../utils/pricing';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount-desc';

export function CatalogPage() {
  const { products } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | ProductCategory>('Semua');
  const [priceMode, setPriceMode] = useState<'retail' | 'grosir'>('retail');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'Semua' || product.category === selectedCategory;

      if (!matchesCategory) return false;
      if (!query) return true;

      return (
        product.name.toLowerCase().includes(query) ||
        product.brand.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        product.shortDesc.toLowerCase().includes(query)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') {
        const priceA = priceMode === 'grosir' ? getLowestTierPrice(a) : getRetailPrice(a);
        const priceB = priceMode === 'grosir' ? getLowestTierPrice(b) : getRetailPrice(b);
        return priceA - priceB;
      }
      if (sortBy === 'price-desc') {
        const priceA = priceMode === 'grosir' ? getLowestTierPrice(a) : getRetailPrice(a);
        const priceB = priceMode === 'grosir' ? getLowestTierPrice(b) : getRetailPrice(b);
        return priceB - priceA;
      }
      if (sortBy === 'discount-desc') {
        return getMaxDiscountPercent(b) - getMaxDiscountPercent(a);
      }
      return Number(b.featured) - Number(a.featured);
    });
  }, [products, searchQuery, selectedCategory, priceMode, sortBy]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('Semua');
    setSortBy('featured');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      {/* Page Header */}
      <div className="border-b border-[#E6E0D6] pb-8">
        <p className="text-xs font-medium text-[#C81E73]">Katalog Lengkap AGS</p>
        <div className="mt-1 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[#1F1C19] sm:text-4xl">
              Produk Kosmetik &amp; Kecantikan
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5E564E]">
              Jelajahi produk skincare, complexion, lip cream, hingga paket usaha. Harga otomatis
              menyesuaikan jumlah pembelian retail maupun grosir di keranjang Anda.
            </p>
          </div>

          {/* Segmented control for retail vs wholesale preview */}
          <div
            role="group"
            aria-label="Mode tampilan harga katalog"
            className="inline-flex self-start rounded-lg border border-[#E2D9CC] bg-[#F2EEE8] p-1 md:self-auto"
          >
            <button
              type="button"
              onClick={() => setPriceMode('retail')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                priceMode === 'retail'
                  ? 'bg-white text-[#1F1C19] shadow-xs'
                  : 'text-[#5E564E] hover:text-[#1F1C19]'
              }`}
            >
              Harga Retail
            </button>
            <button
              type="button"
              onClick={() => setPriceMode('grosir')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                priceMode === 'grosir'
                  ? 'bg-white text-[#C81E73] shadow-xs'
                  : 'text-[#5E564E] hover:text-[#1F1C19]'
              }`}
            >
              Simulasi Grosir
            </button>
          </div>
        </div>

        {/* Search & Sort Controls */}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-lg">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C7A83]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama produk kosmetik, merek, atau SKU..."
              aria-label="Cari produk berdasarkan nama"
              className="min-h-[44px] w-full rounded-md border border-[#E2D4DC] bg-white py-2.5 pl-10 pr-10 text-sm text-[#1F181C] placeholder:text-[#8C7A83] focus:border-[#C81E73] focus:outline-none focus:ring-1 focus:ring-[#C81E73]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus kata kunci pencarian"
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-[#6B5B63] hover:bg-[#F6EFF3] hover:text-[#1F181C]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="catalog-sort" className="text-xs text-[#6B5B63] whitespace-nowrap">
              Urutkan:
            </label>
            <select
              id="catalog-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="min-h-[44px] flex-1 rounded-md border border-[#E2D4DC] bg-white px-3 py-2 text-xs font-medium text-[#1F181C] focus:border-[#C81E73] focus:outline-none focus:ring-1 focus:ring-[#C81E73] sm:flex-initial"
            >
              <option value="featured">Produk Unggulan</option>
              <option value="price-asc">Harga: Termurah ke Termahal</option>
              <option value="price-desc">Harga: Termahal ke Termurah</option>
              <option value="discount-desc">Diskon Grosir Terbesar</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter kategori produk"
          className="mt-5 flex flex-wrap items-center gap-2"
        >
          {(['Semua', ...PRODUCT_CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat;
            const count =
              cat === 'Semua'
                ? products.length
                : products.filter((p) => p.category === cat).length;
            return (
              <button
                key={cat}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[40px] rounded-md border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[#C81E73] bg-[#C81E73] text-white'
                    : 'border-[#E2D4DC] bg-white text-[#61525A] hover:border-[#C9B3BF] hover:text-[#1F181C]'
                }`}
              >
                {cat} <span className={active ? 'text-white/80' : 'text-[#8C7A83]'}>({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Count */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B5B63]">
        <span>
          Menampilkan <strong className="font-medium text-[#1F181C]">{filteredProducts.length}</strong>{' '}
          produk{selectedCategory !== 'Semua' ? ` pada kategori ${selectedCategory}` : ''}
        </span>
        {priceMode === 'grosir' && (
          <span className="text-[#C81E73]">
            Menampilkan estimasi harga terendah untuk pembelian grosir / agen
          </span>
        )}
      </div>

      {/* Product Grid */}
      {filteredProducts.length > 0 ? (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} priceMode={priceMode} />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-lg border border-[#EADFE4] bg-white px-6 py-14 text-center">
          <p className="font-editorial text-2xl font-semibold text-[#1F181C]">
            Produk tidak tersedia
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#6B5B63]">
            Maaf, tidak ada produk yang sesuai dengan pencarian{' '}
            {searchQuery ? <>&ldquo;{searchQuery}&rdquo;</> : 'Anda'} pada kategori{' '}
            {selectedCategory}.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-6 min-h-[44px] rounded-md bg-[#C81E73] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#A6165E]"
          >
            Reset Pencarian &amp; Filter
          </button>
        </div>
      )}
    </div>
  );
}
