export type ProductCategory =
  | 'Skincare'
  | 'Lip & Cheek'
  | 'Complexion'
  | 'Body Care'
  | 'Paket Usaha';

export interface PriceTier {
  minQty: number;
  maxQty: number | null;
  label: string;
  price: number;
}

export type SvgVisualVariant =
  | 'sunscreen'
  | 'micellar'
  | 'powder'
  | 'toner';

export interface Product {
  id: string;
  sku: string;
  slug: string;
  name: string;
  brand: string;
  category: ProductCategory;
  shortDesc: string;
  description: string;
  netWeight: string;
  bpomCode: string;
  stock: number;
  lowStockThreshold?: number;
  isActive?: boolean;
  featured: boolean;
  image?: string;
  svgVisual?: SvgVisualVariant;
  variants: string[];
  benefits: string[];
  howToUse: string;
  tiers: PriceTier[];
  retailPrice?: number;
  wholesalePrice?: number;
  wholesaleMinQty?: number;
}

export interface CartItem {
  productId: string;
  variant: string;
  quantity: number;
}

export type ShippingMethodId = 'reguler' | 'kargo' | 'ambil_toko';

export interface ShippingMethod {
  id: ShippingMethodId;
  name: string;
  estimate: string;
  cost: number;
  note: string;
}

export type PaymentMethodId = 'bca' | 'mandiri' | 'qris' | 'cod';

export interface PaymentMethod {
  id: PaymentMethodId;
  name: string;
  description: string;
}

export type OrderStatus =
  | 'Pesanan Baru'
  | 'Menunggu Pembayaran'
  | 'Pembayaran Berhasil'
  | 'Sedang Diproses'
  | 'Dikirim'
  | 'Selesai'
  | 'Dibatalkan';

export type PaymentStatus =
  | 'Belum Dibayar'
  | 'Lunas'
  | 'Bayar di Tempat (COD)'
  | 'Dibatalkan';

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  variant: string;
  quantity: number;
  unitPrice: number;
  retailUnitPrice: number;
  tierLabel: string;
  subtotal: number;
}

export interface OrderCustomer {
  fullName: string;
  storeName?: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  postalCode: string;
  notes?: string;
}

export interface Order {
  id: string;
  createdAt: string;
  updatedAt?: string;
  status: OrderStatus;
  paymentStatus?: PaymentStatus;
  customer: OrderCustomer;
  shippingMethod: ShippingMethod;
  paymentMethod: PaymentMethod;
  items: OrderItem[];
  subtotal: number;
  wholesaleSavings: number;
  shippingCost: number;
  totalAmount: number;
  purchaseType: 'Retail' | 'Grosir' | 'Campuran';
}

export type AppPage =
  | 'home'
  | 'catalog'
  | 'product-detail'
  | 'wholesale'
  | 'checkout'
  | 'orders'
  | 'admin';
