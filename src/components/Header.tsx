import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { AppPage } from '../types/ecommerce';
import { getWhatsAppContactUrl } from '../utils/whatsapp';
import { WhatsAppIcon } from './WhatsAppIcon';

const NAV_ITEMS: { label: string; page: AppPage }[] = [
  { label: 'Home', page: 'home' },
  { label: 'Produk', page: 'catalog' },
  { label: 'Grosir', page: 'wholesale' },
  { label: 'Pesanan', page: 'orders' },
];

export function Header() {
  const { route, navigate, cartSummary, setIsCartOpen } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (page: AppPage) => {
    setMobileMenuOpen(false);
    navigate(page);
  };

  const isNavActive = (page: AppPage) => {
    if (page === 'catalog' && route.page === 'product-detail') return true;
    return route.page === page;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#EADFE4] bg-[#FCF9FA]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Official AGS Logo with proportional sizing & breathing room */}
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('home');
          }}
          aria-label="AGS — Home"
          className="inline-flex shrink-0 items-center py-1 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C81E73]"
        >
          <img
            src="/assets/ags-logo.png"
            alt="AGS Kosmetik Store"
            className="h-10 w-auto object-contain sm:h-11"
          />
        </a>

        {/* Zone 2: Clean single-line text navigation links + Hubungi Kami WhatsApp CTA */}
        <div className="hidden md:flex items-center gap-7">
          <nav
            aria-label="Navigasi utama"
            className="flex items-center gap-8 text-sm font-medium text-[#61525A]"
          >
            {NAV_ITEMS.map((item) => {
              const active = isNavActive(item.page);
              return (
                <a
                  key={item.page}
                  href={`#/${item.page === 'home' ? '' : item.page}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.page);
                  }}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C81E73] ${
                    active
                      ? 'text-[#C81E73] font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[#C81E73]'
                      : 'hover:text-[#1F181C]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <a
            href={getWhatsAppContactUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#16A34A]/35 bg-[#F0FDF4] px-3 py-1.5 text-xs font-medium text-[#15803D] transition-colors hover:border-[#16A34A] hover:bg-[#DCFCE7] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A]"
          >
            <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
            <span>Hubungi Kami</span>
          </a>
        </div>

        {/* Zone 3: 1 primary action button (+ mobile menu toggle on small screens) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label={`Buka keranjang belanja, ${cartSummary.totalQuantity} item`}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#C81E73] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#A6165E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E73] whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>
              Keranjang{cartSummary.totalQuantity > 0 ? ` (${cartSummary.totalQuantity})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#E2D4DC] bg-white text-[#1F181C] md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E73]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive mobile drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Navigasi seluler"
          className="border-t border-[#EADFE4] bg-white px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isNavActive(item.page);
              return (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => handleNavClick(item.page)}
                  className={`flex min-h-[44px] w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#FDF2F8] text-[#C81E73] font-semibold'
                      : 'text-[#3D3137] hover:bg-[#FCF9FA]'
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              );
            })}

            <a
              href={getWhatsAppContactUrl()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-1 flex min-h-[44px] w-full items-center gap-2 rounded-md border border-[#16A34A]/35 bg-[#F0FDF4] px-3 py-2.5 text-sm font-medium text-[#15803D] transition-colors hover:bg-[#DCFCE7]"
            >
              <WhatsAppIcon className="h-4 w-4 shrink-0" />
              <span>Hubungi Kami (WhatsApp)</span>
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
