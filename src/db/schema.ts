import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface DbPriceTier {
  minQty: number;
  maxQty: number | null;
  label: string;
  price: number;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name'),
  role: text('role').notNull().default('user'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  description: text('description'),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: text('id').primaryKey(),
  sku: text('sku').notNull().unique(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  brand: text('brand').notNull(),
  categoryId: integer('category_id').references(() => categories.id, { onDelete: 'set null' }),
  category: text('category').notNull(),
  shortDesc: text('short_desc').notNull(),
  description: text('description').notNull(),
  netWeight: text('net_weight').notNull(),
  bpomCode: text('bpom_code').notNull(),
  stock: integer('stock').notNull().default(0),
  lowStockThreshold: integer('low_stock_threshold').notNull().default(20),
  isActive: boolean('is_active').notNull().default(true),
  featured: boolean('featured').notNull().default(false),
  image: text('image'),
  svgVisual: text('svg_visual'),
  variants: jsonb('variants').$type<string[]>().notNull(),
  benefits: jsonb('benefits').$type<string[]>().notNull(),
  howToUse: text('how_to_use').notNull(),
  tiers: jsonb('tiers').$type<DbPriceTier[]>().notNull(),
  retailPrice: integer('retail_price').notNull(),
  wholesalePrice: integer('wholesale_price').notNull(),
  wholesaleMinQty: integer('wholesale_min_qty').notNull().default(6),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const productImages = pgTable('product_images', {
  id: serial('id').primaryKey(),
  productId: text('product_id')
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  imageUrl: text('image_url').notNull(),
  altText: text('alt_text'),
  isPrimary: boolean('is_primary').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const customers = pgTable('customers', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  storeName: text('store_name'),
  phone: text('phone').notNull().unique(),
  email: text('email').notNull(),
  address: text('address').notNull(),
  city: text('city').notNull(),
  postalCode: text('postal_code').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: text('id').primaryKey(),
  customerId: integer('customer_id').references(() => customers.id),
  customerName: text('customer_name').notNull(),
  storeName: text('store_name'),
  customerPhone: text('customer_phone').notNull(),
  customerEmail: text('customer_email').notNull(),
  shippingAddress: text('shipping_address').notNull(),
  shippingCity: text('shipping_city').notNull(),
  postalCode: text('postal_code').notNull(),
  notes: text('notes'),
  shippingMethodId: text('shipping_method_id').notNull(),
  shippingMethodName: text('shipping_method_name').notNull(),
  shippingEstimate: text('shipping_estimate').notNull(),
  paymentMethodId: text('payment_method_id').notNull(),
  paymentMethodName: text('payment_method_name').notNull(),
  paymentStatus: text('payment_status').notNull().default('Belum Dibayar'),
  status: text('status').notNull().default('Pesanan Baru'),
  purchaseType: text('purchase_type').notNull(),
  subtotal: integer('subtotal').notNull(),
  wholesaleSavings: integer('wholesale_savings').notNull().default(0),
  shippingCost: integer('shipping_cost').notNull().default(0),
  totalAmount: integer('total_amount').notNull(),
  stockDeducted: boolean('stock_deducted').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: text('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  productId: text('product_id').references(() => products.id, { onDelete: 'set null' }),
  sku: text('sku').notNull(),
  name: text('name').notNull(),
  variant: text('variant').notNull(),
  quantity: integer('quantity').notNull(),
  unitPrice: integer('unit_price').notNull(),
  retailUnitPrice: integer('retail_unit_price').notNull(),
  tierLabel: text('tier_label').notNull(),
  subtotal: integer('subtotal').notNull(),
});

export const agsMigrationHistory = pgTable('ags_migration_history', {
  id: serial('id').primaryKey(),
  version: text('version').notNull().unique(),
  name: text('name').notNull(),
  checksum: text('checksum').notNull(),
  appliedAt: timestamp('applied_at').defaultNow().notNull(),
});

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  categoryRef: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  images: many(productImages),
}));

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, {
    fields: [productImages.productId],
    references: [products.id],
  }),
}));

export const customersRelations = relations(customers, ({ many }) => ({
  orders: many(orders),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, {
    fields: [orders.customerId],
    references: [customers.id],
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));
