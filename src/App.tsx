import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { StoreProvider, useStore } from './context/StoreContext';
import { AdminPage } from './pages/admin/AdminPage';
import { CatalogPage } from './pages/CatalogPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { OrdersPage } from './pages/OrdersPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { WholesalePage } from './pages/WholesalePage';

function StorefrontRouter() {
  const { route, toast, dismissToast, setIsCartOpen, navigate } = useStore();

  if (route.page === 'admin') {
    return <AdminPage />;
  }

  const renderPage = () => {
    switch (route.page) {
      case 'catalog':
        return <CatalogPage />;
      case 'product-detail':
        return <ProductDetailPage slug={route.productSlug} />;
      case 'wholesale':
        return <WholesalePage />;
      case 'checkout':
        return <CheckoutPage />;
      case 'orders':
        return <OrdersPage initialOrderId={route.orderId} />;
      case 'home':
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FCF9FA] text-[#1F181C]">
      <Header />

      <main className="flex-1">{renderPage()}</main>

      <Footer />
      <CartDrawer />

      {/* Notification Toast with instant Cart & Checkout shortcuts */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 left-4 z-50 mx-auto flex max-w-md flex-col gap-2 rounded-lg border border-[#4D2239] bg-[#331224] px-4 py-3 text-xs text-white shadow-xl sm:left-auto sm:bottom-5 sm:right-5"
        >
          <div className="flex items-start gap-3">
            {toast.type === 'warning' ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FDE047]" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F5B8D5]" aria-hidden="true" />
            )}
            <span className="flex-1 leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Tutup notifikasi"
              className="rounded p-0.5 text-white/70 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {toast.showCartActions && (
            <div className="flex items-center justify-end gap-2 border-t border-white/15 pt-2">
              <button
                type="button"
                onClick={() => {
                  dismissToast();
                  setIsCartOpen(true);
                }}
                className="rounded px-2.5 py-1 text-[11px] font-medium text-[#F5B8D5] transition-colors hover:bg-white/10"
              >
                Lihat Keranjang
              </button>
              <button
                type="button"
                onClick={() => {
                  dismissToast();
                  navigate('checkout');
                }}
                className="rounded bg-[#C81E73] px-3 py-1 text-[11px] font-medium text-white transition-colors hover:bg-[#A6165E]"
              >
                Checkout
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <StorefrontRouter />
    </StoreProvider>
  );
}
