import { Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getWhatsAppContactUrl } from '../utils/whatsapp';

export function Footer() {
  const { navigate } = useStore();

  return (
    <footer className="border-t-2 border-[#C81E73] bg-[#331224] text-[#F9F1F5]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-8 lg:gap-12">
          {/* Brand & About */}
          <div className="md:col-span-5">
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                navigate('home');
              }}
              className="inline-flex items-center gap-4 rounded-lg py-1 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5B8D5]"
            >
              <img
                src="/assets/ags-logo.png"
                alt="Logo Resmi AGS Kosmetik Store"
                className="h-14 w-auto shrink-0 object-contain sm:h-16"
              />
              <div className="min-w-0">
                <p className="font-editorial text-xl font-bold leading-tight tracking-tight text-white sm:text-2xl">
                  AGS Kosmetik Store
                </p>
                <p className="mt-0.5 text-xs font-semibold tracking-wide text-[#F5B8D5]">
                  April Grosir Supplier Kosmetik
                </p>
              </div>
            </a>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#EADBE3]">
              Mitra distribusi dan toko kosmetik terpercaya yang melayani pembelian retail satuan
              maupun grosir skala reseller, klinik kecantikan, dan toko kosmetik di seluruh
              Indonesia. Seluruh produk terjamin asli dan terdaftar resmi BPOM.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium text-[#DFC8D4]">
              <span>Resmi BPOM</span>
              <span aria-hidden="true" className="text-[#F5B8D5]">·</span>
              <span>Harga Berjenjang Otomatis</span>
              <span aria-hidden="true" className="text-[#F5B8D5]">·</span>
              <span>Pengiriman Seluruh Indonesia</span>
            </div>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3 md:pt-1">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Navigasi Toko
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#EADBE3]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  className="transition-colors hover:text-[#F5B8D5]"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('catalog')}
                  className="transition-colors hover:text-[#F5B8D5]"
                >
                  Katalog Produk
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('wholesale')}
                  className="transition-colors hover:text-[#F5B8D5]"
                >
                  Program &amp; Order Grosir
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('orders')}
                  className="transition-colors hover:text-[#F5B8D5]"
                >
                  Lacak &amp; Riwayat Pesanan
                </button>
              </li>
            </ul>
          </div>

          {/* Contact & Store Info */}
          <div className="md:col-span-4 md:pt-1">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Informasi Toko &amp; Gudang
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[#EADBE3]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-1 h-4 w-4 shrink-0 text-[#F5B8D5]" aria-hidden="true" />
                <span className="leading-relaxed">
                  Jl. Rinjani No.118, Perumahan Pertamina, Sidanegara, Kec. Cilacap Tengah,
                  Kabupaten Cilacap, Jawa Tengah 53263
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#F5B8D5]" aria-hidden="true" />
                <a
                  href={getWhatsAppContactUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tabular-nums transition-colors hover:text-[#F5B8D5]"
                >
                  085717821921 (Retail &amp; Grosir)
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#F5B8D5]" aria-hidden="true" />
                <a
                  href="mailto:halo@aprilgrosir.id"
                  className="transition-colors hover:text-[#F5B8D5]"
                >
                  halo@aprilgrosir.id
                </a>
              </li>
              <li className="pt-0.5 text-xs text-[#DFC8D4]">
                Jam Operasional: Senin – Sabtu, 09.00 – 17.00 WIB
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/15 pt-6 text-xs text-[#DFC8D4] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} AGS — April Grosir Supplier Kosmetik. Hak cipta dilindungi.</p>
          <p className="text-[#EADBE3]">Pembayaran: BCA · Mandiri · QRIS · COD · Pengiriman Reguler &amp; Kargo</p>
        </div>
      </div>
    </footer>
  );
}
