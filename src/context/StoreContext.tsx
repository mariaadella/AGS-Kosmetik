import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { PRODUCTS as FALLBACK_PRODUCTS } from '../data/products';
import {
  AppPage,
  CartItem,
  Order,
  OrderCustomer,
  PaymentMethodId,
  Product,
  ShippingMethodId,
} from '../types/ecommerce';
import { calculateCartSummary, CartCalculationResult } from '../utils/pricing';

interface RouteState {
  page: AppPage;
  productSlug?: string;
  orderId?: string;
}

interface ToastMessage {
  id: number;
  text: string;
  type?: 'success' | 'warning';
  showCartActions?: boolean;
}

export interface PlaceOrderPayload {
  customer: OrderCustomer;
  shippingMethodId: ShippingMethodId;
  paymentMethodId: PaymentMethodId;
  items: CartItem[];
}

interface StoreContextValue {
  route: RouteState;
  navigate: (page: AppPage, options?: { productSlug?: string; orderId?: string }) => void;
  goBack: (fallbackPage?: AppPage) => void;
  products: Product[];
  productsLoading: boolean;
  refreshProducts: () => Promise<void>;
  cart: CartItem[];
  cartSummary: CartCalculationResult;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (productId: string, variant: string, quantity: number, openDrawer?: boolean) => boolean;
  updateCartQuantity: (productId: string, variant: string, quantity: number) => void;
  removeFromCart: (productId: string, variant: string) => void;
  clearCart: () => void;
  orders: Order[];
  ordersLoading: boolean;
  refreshOrders: () => Promise<void>;
  lookupOrderById: (orderId: string) => Promise<Order | null>;
  placeOrder: (payload: PlaceOrderPayload) => Promise<Order>;
  confirmOrderPayment: (orderId: string) => Promise<Order | null>;
  toast: ToastMessage | null;
  dismissToast: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'ags_cosmetics_cart_v1';
const ORDER_IDS_STORAGE_KEY = 'ags_cosmetics_order_ids_v1';
const LEGACY_ORDERS_STORAGE_KEY = 'ags_cosmetics_orders_v1';

function parseHashToRoute(): RouteState {
  const rawHash = window.location.hash.replace(/^#/, '');
  if (!rawHash || rawHash === '/') return { page: 'home' };

  const [pathPart, queryPart] = rawHash.split('?');
  const segments = pathPart.split('/').filter(Boolean);

  if (segments[0] === 'admin') {
    return { page: 'admin' };
  }
  if (segments[0] === 'produk' && segments[1]) {
    return { page: 'product-detail', productSlug: segments[1] };
  }
  if (segments[0] === 'produk') {
    return { page: 'catalog' };
  }
  if (segments[0] === 'grosir') {
    return { page: 'wholesale' };
  }
  if (segments[0] === 'checkout') {
    return { page: 'checkout' };
  }
  if (segments[0] === 'pesanan') {
    const params = new URLSearchParams(queryPart || '');
    return { page: 'orders', orderId: params.get('id') || undefined };
  }
  return { page: 'home' };
}

function routeToHash(page: AppPage, options?: { productSlug?: string; orderId?: string }): string {
  switch (page) {
    case 'admin':
      return '#/admin';
    case 'catalog':
      return '#/produk';
    case 'product-detail':
      return `#/produk/${options?.productSlug || ''}`;
    case 'wholesale':
      return '#/grosir';
    case 'checkout':
      return '#/checkout';
    case 'orders':
      return options?.orderId ? `#/pesanan?id=${encodeURIComponent(options.orderId)}` : '#/pesanan';
    case 'home':
    default:
      return '#/';
  }
}

function loadSavedOrderIds(): string[] {
  const ids = new Set<string>();
  try {
    const savedIds = localStorage.getItem(ORDER_IDS_STORAGE_KEY);
    if (savedIds) {
      const parsed = JSON.parse(savedIds);
      if (Array.isArray(parsed)) {
        for (const id of parsed) {
          if (typeof id === 'string' && id.trim()) ids.add(id.trim());
        }
      }
    }
    const legacy = localStorage.getItem(LEGACY_ORDERS_STORAGE_KEY);
    if (legacy) {
      const parsedLegacy = JSON.parse(legacy);
      if (Array.isArray(parsedLegacy)) {
        for (const item of parsedLegacy) {
          if (item && typeof item.id === 'string') ids.add(item.id);
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
  return Array.from(ids);
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<RouteState>(() => parseHashToRoute());
  const [routeHistory, setRouteHistory] = useState<RouteState[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [products, setProducts] = useState<Product[]>(FALLBACK_PRODUCTS);
  const [productsLoading, setProductsLoading] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const [orderIds, setOrderIds] = useState<string[]>(() => loadSavedOrderIds());
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const refreshProducts = useCallback(async () => {
    try {
      const res = await fetch('/api/products');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.products)) {
          setProducts(data.products);
        }
      }
    } catch {
      // Keep fallback/current products on transient network error
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    if (orderIds.length === 0) {
      setOrders([]);
      return;
    }
    setOrdersLoading(true);
    try {
      const res = await fetch('/api/orders/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: orderIds }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.orders)) {
          setOrders(data.orders);
        }
      }
    } catch {
      // Ignore network error
    } finally {
      setOrdersLoading(false);
    }
  }, [orderIds]);

  useEffect(() => {
    void refreshProducts();
  }, [refreshProducts]);

  useEffect(() => {
    void refreshOrders();
  }, [refreshOrders]);

  // Refresh live products & orders whenever navigating across storefront pages
  useEffect(() => {
    if (route.page === 'home' || route.page === 'catalog' || route.page === 'wholesale' || route.page === 'product-detail') {
      void refreshProducts();
    }
    if (route.page === 'orders') {
      void refreshOrders();
    }
  }, [route.page, refreshProducts, refreshOrders]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDER_IDS_STORAGE_KEY, JSON.stringify(orderIds));
    } catch {
      // Ignore storage errors
    }
  }, [orderIds]);

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(parseHashToRoute());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const showToast = useCallback(
    (text: string, type: 'success' | 'warning' = 'success', showCartActions = false) => {
      const id = Date.now();
      setToast({ id, text, type, showCartActions });
      window.setTimeout(() => {
        setToast((prev) => (prev && prev.id === id ? null : prev));
      }, 4000);
    },
    []
  );

  const dismissToast = useCallback(() => setToast(null), []);

  const navigate = useCallback(
    (page: AppPage, options?: { productSlug?: string; orderId?: string }) => {
      setRouteHistory((prev) => [...prev.slice(-10), route]);
      const targetHash = routeToHash(page, options);
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      } else {
        setRoute({ page, ...options });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [route]
  );

  const goBack = useCallback(
    (fallbackPage: AppPage = 'catalog') => {
      if (routeHistory.length > 0) {
        const prevRoute = routeHistory[routeHistory.length - 1];
        setRouteHistory((prev) => prev.slice(0, -1));
        const targetHash = routeToHash(prevRoute.page, {
          productSlug: prevRoute.productSlug,
          orderId: prevRoute.orderId,
        });
        if (window.location.hash !== targetHash) {
          window.location.hash = targetHash;
        } else {
          setRoute(prevRoute);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }
      navigate(fallbackPage);
    },
    [routeHistory, navigate]
  );

  const addToCart = useCallback(
    (productId: string, variant: string, quantity: number, openDrawer = false): boolean => {
      const product = products.find((p) => p.id === productId);
      if (!product || product.stock <= 0 || product.isActive === false) {
        showToast('Maaf, produk sedang tidak tersedia atau stok habis.', 'warning', false);
        return false;
      }

      const safeQty = Math.max(1, Math.floor(quantity));
      const totalInCartForProduct = cart
        .filter((item) => item.productId === productId)
        .reduce((sum, item) => sum + item.quantity, 0);

      const remainingAllowed = product.stock - totalInCartForProduct;
      if (remainingAllowed <= 0) {
        showToast(
          `Jumlah ${product.name} di keranjang sudah mencapai batas stok (${product.stock} pcs).`,
          'warning',
          true
        );
        return false;
      }

      const addedQty = Math.min(remainingAllowed, safeQty);

      setCart((prev) => {
        const existingIndex = prev.findIndex(
          (item) => item.productId === productId && item.variant === variant
        );
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: updated[existingIndex].quantity + addedQty,
          };
          return updated;
        }
        return [...prev, { productId, variant, quantity: addedQty }];
      });

      if (addedQty < safeQty) {
        showToast(
          `${product.name} ditambahkan ${addedQty} pcs sesuai sisa stok tersedia (${product.stock} pcs).`,
          'warning',
          !openDrawer
        );
      } else {
        showToast(
          `${product.name} (${addedQty} pcs) berhasil ditambahkan ke keranjang.`,
          'success',
          !openDrawer
        );
      }

      if (openDrawer) {
        setIsCartOpen(true);
      }
      return true;
    },
    [cart, products, showToast]
  );

  const updateCartQuantity = useCallback(
    (productId: string, variant: string, quantity: number) => {
      const product = products.find((p) => p.id === productId);
      const otherVariantsQty = cart
        .filter((item) => item.productId === productId && item.variant !== variant)
        .reduce((sum, item) => sum + item.quantity, 0);
      const maxStock = product ? Math.max(0, product.stock - otherVariantsQty) : 9999;
      const safeQty = Math.floor(quantity);
      if (safeQty <= 0) {
        setCart((prev) =>
          prev.filter((item) => !(item.productId === productId && item.variant === variant))
        );
        return;
      }
      const clampedQty = Math.min(maxStock, safeQty);
      if (product && safeQty > maxStock) {
        showToast(
          `Maksimal stok tersedia untuk ${product.name} adalah ${product.stock} pcs.`,
          'warning',
          false
        );
      }
      setCart((prev) =>
        prev.map((item) =>
          item.productId === productId && item.variant === variant
            ? { ...item, quantity: clampedQty }
            : item
        )
      );
    },
    [cart, products, showToast]
  );

  const removeFromCart = useCallback(
    (productId: string, variant: string) => {
      const product = products.find((p) => p.id === productId);
      setCart((prev) =>
        prev.filter((item) => !(item.productId === productId && item.variant === variant))
      );
      if (product) {
        showToast(`${product.name} dihapus dari keranjang.`, 'success', false);
      }
    },
    [products, showToast]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    showToast('Semua produk di keranjang telah dikosongkan.', 'success', false);
  }, [showToast]);

  const placeOrder = useCallback(
    async (payload: PlaceOrderPayload): Promise<Order> => {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal membuat pesanan. Silakan coba lagi.');
      }
      const created: Order = data.order;
      setOrderIds((prev) => [created.id, ...prev.filter((id) => id !== created.id)]);
      setOrders((prev) => [created, ...prev.filter((o) => o.id !== created.id)]);
      setCart([]);
      void refreshProducts();
      showToast(`Pesanan #${created.id} berhasil dibuat.`, 'success', false);
      return created;
    },
    [refreshProducts, showToast]
  );

  const lookupOrderById = useCallback(async (orderId: string): Promise<Order | null> => {
    const cleanId = orderId.trim();
    if (!cleanId) return null;
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(cleanId)}`);
      if (!res.ok) return null;
      const data = await res.json();
      const found: Order | undefined = data.order;
      if (!found) return null;
      setOrderIds((prev) => (prev.includes(found.id) ? prev : [found.id, ...prev]));
      setOrders((prev) => [found, ...prev.filter((o) => o.id !== found.id)]);
      return found;
    } catch {
      return null;
    }
  }, []);

  const confirmOrderPayment = useCallback(
    async (orderId: string): Promise<Order | null> => {
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/confirm-payment`, {
          method: 'POST',
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Gagal mengonfirmasi pembayaran.', 'warning', false);
          return null;
        }
        const updated: Order = data.order;
        setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
        showToast('Konfirmasi pembayaran berhasil dikirim.', 'success', false);
        return updated;
      } catch {
        showToast('Terjadi kendala koneksi saat mengonfirmasi pembayaran.', 'warning', false);
        return null;
      }
    },
    [showToast]
  );

  const cartSummary = useMemo(() => calculateCartSummary(cart, products), [cart, products]);

  const value: StoreContextValue = {
    route,
    navigate,
    goBack,
    products,
    productsLoading,
    refreshProducts,
    cart,
    cartSummary,
    isCartOpen,
    setIsCartOpen,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    orders,
    ordersLoading,
    refreshOrders,
    lookupOrderById,
    placeOrder,
    confirmOrderPayment,
    toast,
    dismissToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within StoreProvider');
  }
  return ctx;
}
