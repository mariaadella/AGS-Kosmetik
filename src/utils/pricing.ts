import { CartItem, OrderItem, PriceTier, Product } from '../types/ecommerce';

export const FREE_SHIPPING_THRESHOLD = 1500000;

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getActiveTier(product: Product, quantity: number): PriceTier {
  const safeQty = Math.max(1, quantity);
  let matched = product.tiers[0];
  for (const tier of product.tiers) {
    if (safeQty >= tier.minQty && (tier.maxQty === null || safeQty <= tier.maxQty)) {
      matched = tier;
      break;
    }
  }
  return matched;
}

export function getNextTier(product: Product, quantity: number): PriceTier | null {
  const safeQty = Math.max(1, quantity);
  for (const tier of product.tiers) {
    if (tier.minQty > safeQty) {
      return tier;
    }
  }
  return null;
}

export function getLowestTierPrice(product: Product): number {
  return product.tiers[product.tiers.length - 1].price;
}

export function getRetailPrice(product: Product): number {
  return product.tiers[0].price;
}

export function getMaxDiscountPercent(product: Product): number {
  const retail = getRetailPrice(product);
  const lowest = getLowestTierPrice(product);
  if (retail <= 0) return 0;
  return Math.round(((retail - lowest) / retail) * 100);
}

export interface CartCalculationResult {
  items: OrderItem[];
  totalQuantity: number;
  subtotal: number;
  retailSubtotal: number;
  wholesaleSavings: number;
  purchaseType: 'Retail' | 'Grosir' | 'Campuran';
}

export function calculateCartSummary(
  cartItems: CartItem[],
  products: Product[]
): CartCalculationResult {
  const items: OrderItem[] = [];
  let totalQuantity = 0;
  let subtotal = 0;
  let retailSubtotal = 0;
  let hasRetailTier = false;
  let hasWholesaleTier = false;

  for (const cartItem of cartItems) {
    const product = products.find((p) => p.id === cartItem.productId);
    if (!product) continue;

    const qty = Math.max(1, cartItem.quantity);
    const activeTier = getActiveTier(product, qty);
    const retailUnitPrice = getRetailPrice(product);
    const lineSubtotal = activeTier.price * qty;
    const lineRetailSubtotal = retailUnitPrice * qty;

    if (activeTier.price < retailUnitPrice || product.category === 'Paket Usaha') {
      hasWholesaleTier = true;
    } else {
      hasRetailTier = true;
    }

    totalQuantity += qty;
    subtotal += lineSubtotal;
    retailSubtotal += lineRetailSubtotal;

    items.push({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      variant: cartItem.variant,
      quantity: qty,
      unitPrice: activeTier.price,
      retailUnitPrice,
      tierLabel: activeTier.label,
      subtotal: lineSubtotal,
    });
  }

  let purchaseType: 'Retail' | 'Grosir' | 'Campuran' = 'Retail';
  if (hasWholesaleTier && hasRetailTier) {
    purchaseType = 'Campuran';
  } else if (hasWholesaleTier) {
    purchaseType = 'Grosir';
  }

  return {
    items,
    totalQuantity,
    subtotal,
    retailSubtotal,
    wholesaleSavings: Math.max(0, retailSubtotal - subtotal),
    purchaseType,
  };
}
