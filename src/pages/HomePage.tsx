import { ArrowRight, CheckCircle2, Layers, PackageCheck, ShieldCheck, Truck } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { HERO_IMAGE } from '../data/products';

const ADVANTAGES = [
  {
    icon: ShieldCheck,
    title: '100% Original & Resmi BPOM',
    desc: 'Seluruh produk memiliki nomor registrasi BPOM aktif, bersegel pabrik, dan tanggal kedaluwarsa panjang.',
  },
  {
    icon: Layers,
    title: 'Harga Berjenjang Otomatis',
    desc: 'Beli 1 pcs untuk pemakaian pribadi atau 24+ pcs untuk stok toko—harga otomatis turun sesuai jumlah.',
  },
  {
    icon: Truck,
    title: 'Pengiriman Reguler & Kargo',
    desc: 'Pilihan ekspedisi reguler hingga kargo grosir hemat dengan pengemasan bubble wrap berlapis.',
  },
  {
    icon: PackageCheck,
    title: 'Stok Gudang Terjaga',
    desc: 'Ketersediaan stok real-time untuk mendukung kontinuitas penjualan reseller dan klinik kecantikan.',
  },
];

export function HomePage() {
  const { navigate, products } = useStore();
  const featuredProducts = products.filter((p) => p.featured).slice(0, 6);

  return (
    <div className="bg-[#FCF9FA]">
      {/* Section 1: Storefront Hero */}
      <section className="border-b border-[#EADFE4]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-semibold tracking-wide text-[#C81E73]">
                April Grosir Supplier Kosmetik
              </p>
              <h1 className="mt-3 text-balance font-editorial text-4xl font-semibold leading-[1.12] tracking-tight text-[#1F181C] sm:text-5xl lg:text-[54px]">
                Kosmetik Resmi untuk Retail &amp; Grosir Terpercaya
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#61525A]">
                Satu sistem toko terpadu untuk kebutuhan kecantikan harian maupun pengadaan stok
                usaha. Nikmati transparansi harga berjenjang otomatis dari satuan hingga skala agen.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate('catalog')}
                  className="inline-flex items-center gap-2 rounded-md bg-[#C81E73] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#A6165E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E73] whitespace-nowrap"
                >
                  <span>Belanja Sekarang</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('wholesale')}
                  className="inline-flex items-center gap-2 rounded-md border border-[#E2D4DC] bg-white px-6 py-3 text-sm font-medium text-[#1F181C] transition-colors hover:border-[#C9B3BF] hover:bg-[#F6EFF3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E73] whitespace-nowrap"
                >
                  <span>Cek Harga Grosir</span>
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#EADFE4] pt-6 text-xs text-[#6B5B63]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#C81E73]" aria-hidden="true" />
                  Terdaftar BPOM
                </span>
                <span aria-hidden="true">·</span>
                <span>Bisa Beli Satuan &amp; Karton</span>
                <span aria-hidden="true">·</span>
                <span>Gratis Ongkir &gt; Rp 1,5 Juta</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] overflow-hidden rounded-lg border border-[#EADFE4] bg-[#F2E8ED] sm:min-h-[360px]">
                <img
                  src={HERO_IMAGE}
                  alt="Koleksi serum skincare, lip cream matte, dan cushion powder AGS di atas batu alam"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Produk Unggulan */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col justify-between gap-4 border-b border-[#EADFE4] pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold text-[#C81E73]">Katalog Pilihan</p>
            <h2 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#1F181C] sm:text-4xl">
              Produk Unggulan AGS
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('catalog')}
            className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-[#C81E73] transition-colors hover:text-[#8F1250] sm:self-auto whitespace-nowrap"
          >
            <span>Lihat Semua Produk</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} priceMode="retail" />
          ))}
        </div>
      </section>

      {/* Section 3: Keunggulan Berbelanja di AGS & Banner Promosi */}
      <section className="border-t border-[#EADFE4] bg-[#F6EFF3]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            {/* Value Propositions */}
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold text-[#C81E73]">Mengapa Memilih AGS</p>
              <h2 className="mt-1 text-balance font-editorial text-3xl font-semibold tracking-tight text-[#1F181C] sm:text-4xl">
                Standar Supplier Profesional untuk Setiap Skala Pembelian
              </h2>

              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
                {ADVANTAGES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-lg border border-[#E5D6DF] bg-white p-5"
                    >
                      <Icon className="h-5 w-5 text-[#C81E73]" aria-hidden="true" />
                      <h3 className="mt-3 text-base font-semibold text-[#1F181C]">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#61525A]">
                        {item.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Promotional Banner */}
            <div className="lg:col-span-5">
              <div className="flex h-full flex-col justify-between rounded-lg bg-[#331224] p-8 text-[#FCF9FA]">
                <div>
                  <p className="text-xs font-medium tracking-wide text-[#F5B8D5]">
                    Promosi Mitra &amp; Reseller
                  </p>
                  <h3 className="mt-3 text-balance font-editorial text-3xl font-semibold leading-snug text-white">
                    Hemat hingga 35% untuk Pengadaan Grosir &amp; Paket Usaha
                  </h3>
                  <p className="mt-4 text-sm leading-relaxed text-[#EADBE3]">
                    Aktifkan harga grosir secara langsung mulai pembelian 6 pcs per SKU atau pilih
                    Paket Usaha Skincare 12 Set siap jual. Tersedia opsi kargo hemat dan gratis
                    ongkir untuk pembelanjaan di atas Rp 1.500.000.
                  </p>

                  <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-white/15 pt-5">
                    <div>
                      <dt className="text-xs text-[#DFC8D4]">Minimal Semi-Grosir</dt>
                      <dd className="mt-1 font-mono text-lg font-medium tabular-nums text-white">
                        6 pcs / SKU
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#DFC8D4]">Tingkat Harga Agen</dt>
                      <dd className="mt-1 font-mono text-lg font-medium tabular-nums text-white">
                        48+ pcs / SKU
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => navigate('wholesale')}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#C81E73] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#A6165E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap"
                  >
                    <span>Order Cepat Grosir</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('catalog')}
                    className="inline-flex items-center justify-center rounded-md border border-white/25 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap"
                  >
                    Lihat Katalog
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
