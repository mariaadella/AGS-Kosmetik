import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { and, count, desc, eq, gte, inArray, lte, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  categories,
  customers,
  orderItems,
  orders,
  productImages,
  products,
  type DbPriceTier,
} from './src/db/schema.ts';
import { requireAdmin, requireAuth } from './src/middleware/auth.ts';
import { checkSupabaseConnection } from './src/lib/supabase-admin.ts';
import {
  PAYMENT_METHODS,
  PRODUCT_CATEGORIES,
  PRODUCTS as INITIAL_PRODUCTS,
  SHIPPING_METHODS,
} from './src/data/products.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_ORDER_STATUSES = [
  'Pesanan Baru',
  'Menunggu Pembayaran',
  'Pembayaran Berhasil',
  'Sedang Diproses',
  'Dikirim',
  'Selesai',
  'Dibatalkan',
] as const;

const ALLOWED_PAYMENT_STATUSES = [
  'Belum Dibayar',
  'Lunas',
  'Bayar di Tempat (COD)',
  'Dibatalkan',
] as const;

const FREE_SHIPPING_THRESHOLD = 1500000;

let seedPromise: Promise<void> | null = null;
let hasCheckedSeed = false;

async function ensureCategoryId(categoryName: string): Promise<number> {
  const cleanName = categoryName.trim() || 'Skincare';
  const existing = await db
    .select()
    .from(categories)
    .where(eq(categories.name, cleanName))
    .limit(1);
  if (existing.length > 0) return existing[0].id;

  const [inserted] = await db
    .insert(categories)
    .values({
      name: cleanName,
      slug: slugify(cleanName) || `cat-${Date.now()}`,
      isActive: true,
    })
    .onConflictDoNothing()
    .returning();

  if (inserted) return inserted.id;
  const retry = await db
    .select()
    .from(categories)
    .where(eq(categories.name, cleanName))
    .limit(1);
  return retry[0].id;
}

async function ensureCatalogSeeded() {
  if (hasCheckedSeed) return;
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        // Ensure core categories exist
        const categoryIdMap = new Map<string, number>();
        for (let i = 0; i < PRODUCT_CATEGORIES.length; i++) {
          const catName = PRODUCT_CATEGORIES[i];
          await db
            .insert(categories)
            .values({
              name: catName,
              slug: slugify(catName),
              sortOrder: i,
              isActive: true,
            })
            .onConflictDoNothing();
        }
        const allCatRows = await db.select().from(categories);
        for (const row of allCatRows) {
          categoryIdMap.set(row.name, row.id);
        }

        const [{ total }] = await db.select({ total: count() }).from(products);
        if (Number(total) === 0) {
          for (const item of INITIAL_PRODUCTS) {
            const retailPrice = item.tiers[0]?.price ?? 0;
            const wholesaleTier = item.tiers[1] ?? item.tiers[0];
            const lowestTier = item.tiers[item.tiers.length - 1] ?? item.tiers[0];
            const catId = categoryIdMap.get(item.category) ?? null;

            await db
              .insert(products)
              .values({
                id: item.id,
                sku: item.sku,
                slug: item.slug,
                name: item.name,
                brand: item.brand,
                categoryId: catId,
                category: item.category,
                shortDesc: item.shortDesc,
                description: item.description,
                netWeight: item.netWeight,
                bpomCode: item.bpomCode,
                stock: item.stock,
                lowStockThreshold: 20,
                isActive: true,
                featured: item.featured,
                image: item.image || null,
                svgVisual: item.svgVisual || null,
                variants: item.variants,
                benefits: item.benefits,
                howToUse: item.howToUse,
                tiers: item.tiers,
                retailPrice,
                wholesalePrice: lowestTier?.price ?? retailPrice,
                wholesaleMinQty: wholesaleTier?.minQty ?? 6,
              })
              .onConflictDoNothing();

            if (item.image) {
              await db
                .insert(productImages)
                .values({
                  productId: item.id,
                  imageUrl: item.image,
                  altText: item.name,
                  isPrimary: true,
                  sortOrder: 0,
                })
                .onConflictDoNothing();
            }
          }
        } else {
          // Backfill categoryId and productImages non-destructively for existing rows
          const existingProducts = await db.select().from(products);
          const existingImgs = await db.select().from(productImages);
          const productIdsWithImg = new Set(existingImgs.map((img) => img.productId));

          for (const prod of existingProducts) {
            if (!prod.categoryId && categoryIdMap.has(prod.category)) {
              await db
                .update(products)
                .set({ categoryId: categoryIdMap.get(prod.category)! })
                .where(eq(products.id, prod.id));
            }
            if (prod.image && !productIdsWithImg.has(prod.id)) {
              await db.insert(productImages).values({
                productId: prod.id,
                imageUrl: prod.image,
                altText: prod.name,
                isPrimary: true,
                sortOrder: 0,
              });
            }
          }
        }
        hasCheckedSeed = true;
      } catch (err) {
        seedPromise = null;
        throw err;
      }
    })();
  }
  await seedPromise;
}

function sanitizeImageUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    if (trimmed.length <= 4 * 1024 * 1024) {
      return trimmed;
    }
  }
  return null;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function buildTiersFromPricing(
  retailPrice: number,
  wholesalePrice: number,
  wholesaleMinQty: number
): DbPriceTier[] {
  const minQty = Math.max(1, Math.floor(wholesaleMinQty));
  const safeRetail = Math.max(0, Math.round(retailPrice));
  const safeWholesale = Math.max(0, Math.round(wholesalePrice));

  if (minQty <= 1) {
    return [{ minQty: 1, maxQty: null, label: 'Grosir', price: safeWholesale || safeRetail }];
  }

  return [
    {
      minQty: 1,
      maxQty: minQty - 1,
      label: 'Retail',
      price: safeRetail,
    },
    {
      minQty,
      maxQty: null,
      label: 'Grosir',
      price: safeWholesale,
    },
  ];
}

function resolveTier(tiers: DbPriceTier[], quantity: number): DbPriceTier {
  const safeQty = Math.max(1, quantity);
  let matched = tiers[0];
  for (const tier of tiers) {
    if (safeQty >= tier.minQty && (tier.maxQty === null || safeQty <= tier.maxQty)) {
      matched = tier;
      break;
    }
  }
  return matched;
}

function formatDbProduct(row: typeof products.$inferSelect) {
  return {
    id: row.id,
    sku: row.sku,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    category: row.category,
    shortDesc: row.shortDesc,
    description: row.description,
    netWeight: row.netWeight,
    bpomCode: row.bpomCode,
    stock: row.stock,
    lowStockThreshold: row.lowStockThreshold,
    isActive: row.isActive,
    featured: row.featured,
    image: row.image || undefined,
    svgVisual: row.svgVisual || undefined,
    variants: Array.isArray(row.variants) && row.variants.length > 0 ? row.variants : ['Standar'],
    benefits: Array.isArray(row.benefits) ? row.benefits : [],
    howToUse: row.howToUse,
    tiers: Array.isArray(row.tiers) && row.tiers.length > 0
      ? row.tiers
      : buildTiersFromPricing(row.retailPrice, row.wholesalePrice, row.wholesaleMinQty),
    retailPrice: row.retailPrice,
    wholesalePrice: row.wholesalePrice,
    wholesaleMinQty: row.wholesaleMinQty,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function formatDbOrder(
  orderRow: typeof orders.$inferSelect,
  itemRows: (typeof orderItems.$inferSelect)[]
) {
  const shippingMeta =
    SHIPPING_METHODS.find((m) => m.id === orderRow.shippingMethodId) || {
      id: orderRow.shippingMethodId,
      name: orderRow.shippingMethodName,
      estimate: orderRow.shippingEstimate,
      cost: orderRow.shippingCost,
      note: '',
    };

  const paymentMeta =
    PAYMENT_METHODS.find((p) => p.id === orderRow.paymentMethodId) || {
      id: orderRow.paymentMethodId,
      name: orderRow.paymentMethodName,
      description: '',
    };

  return {
    id: orderRow.id,
    createdAt: orderRow.createdAt.toISOString(),
    updatedAt: orderRow.updatedAt.toISOString(),
    status: orderRow.status,
    paymentStatus: orderRow.paymentStatus,
    purchaseType: orderRow.purchaseType,
    subtotal: orderRow.subtotal,
    wholesaleSavings: orderRow.wholesaleSavings,
    shippingCost: orderRow.shippingCost,
    totalAmount: orderRow.totalAmount,
    stockDeducted: orderRow.stockDeducted,
    customer: {
      fullName: orderRow.customerName,
      storeName: orderRow.storeName || undefined,
      phone: orderRow.customerPhone,
      email: orderRow.customerEmail,
      address: orderRow.shippingAddress,
      city: orderRow.shippingCity,
      postalCode: orderRow.postalCode,
      notes: orderRow.notes || undefined,
    },
    shippingMethod: {
      ...shippingMeta,
      name: orderRow.shippingMethodName,
      estimate: orderRow.shippingEstimate,
      cost: orderRow.shippingCost,
    },
    paymentMethod: {
      ...paymentMeta,
      name: orderRow.paymentMethodName,
    },
    items: itemRows.map((item) => ({
      productId: item.productId || item.sku,
      sku: item.sku,
      name: item.name,
      variant: item.variant,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      retailUnitPrice: item.retailUnitPrice,
      tierLabel: item.tierLabel,
      subtotal: item.subtotal,
    })),
  };
}

async function attachItemsToOrders(orderList: (typeof orders.$inferSelect)[]) {
  if (orderList.length === 0) return [];
  const orderIds = orderList.map((o) => o.id);
  const allItems = await db
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, orderIds));

  const grouped = new Map<string, (typeof orderItems.$inferSelect)[]>();
  for (const item of allItems) {
    const existing = grouped.get(item.orderId) || [];
    existing.push(item);
    grouped.set(item.orderId, existing);
  }

  return orderList.map((o) => formatDbOrder(o, grouped.get(o.id) || []));
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // --- Auth inspection ---
  app.get('/api/auth/me', requireAuth, (req, res) => {
    res.json({ user: req.dbUser });
  });

  // --- Public Storefront APIs ---
  app.get('/api/products', async (_req, res) => {
    try {
      await ensureCatalogSeeded();
      const rows = await db
        .select()
        .from(products)
        .where(eq(products.isActive, true))
        .orderBy(desc(products.featured), products.createdAt);

      res.json({ products: rows.map(formatDbProduct) });
    } catch (error) {
      console.error('Failed to fetch products:', error);
      res.status(500).json({ error: 'Gagal memuat daftar produk dari server.' });
    }
  });

  app.post('/api/orders', async (req, res) => {
    try {
      await ensureCatalogSeeded();
      const { customer, shippingMethodId, paymentMethodId, items } = req.body ?? {};

      if (!customer || typeof customer !== 'object') {
        res.status(400).json({ error: 'Data pelanggan tidak lengkap.' });
        return;
      }

      const fullName = String(customer.fullName || '').trim();
      const storeName = customer.storeName ? String(customer.storeName).trim() : null;
      const phone = String(customer.phone || '').trim();
      const email = String(customer.email || '').trim();
      const address = String(customer.address || '').trim();
      const city = String(customer.city || '').trim();
      const postalCode = String(customer.postalCode || '').trim();
      const notes = customer.notes ? String(customer.notes).trim() : null;

      if (
        fullName.length < 3 ||
        !/^[0-9+\-\s]{9,16}$/.test(phone) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        address.length < 10 ||
        city.length < 2 ||
        !/^\d{5}$/.test(postalCode)
      ) {
        res.status(400).json({ error: 'Mohon periksa kembali data penerima dan alamat pengiriman.' });
        return;
      }

      if (!Array.isArray(items) || items.length === 0) {
        res.status(400).json({ error: 'Keranjang belanja kosong.' });
        return;
      }

      const shippingMeta = SHIPPING_METHODS.find((m) => m.id === shippingMethodId);
      const paymentMeta = PAYMENT_METHODS.find((p) => p.id === paymentMethodId);
      if (!shippingMeta || !paymentMeta) {
        res.status(400).json({ error: 'Metode pengiriman atau pembayaran tidak valid.' });
        return;
      }

      const cleanItems: { productId: string; variant: string; quantity: number }[] = [];
      for (const rawItem of items) {
        const productId = String(rawItem?.productId || '').trim();
        const variant = String(rawItem?.variant || 'Standar').trim() || 'Standar';
        const quantity = Math.floor(Number(rawItem?.quantity));
        if (!productId || !Number.isFinite(quantity) || quantity <= 0) {
          res.status(400).json({ error: 'Item pesanan tidak valid.' });
          return;
        }
        cleanItems.push({ productId, variant, quantity });
      }

      const requestedQtyByProduct = new Map<string, number>();
      for (const ci of cleanItems) {
        requestedQtyByProduct.set(
          ci.productId,
          (requestedQtyByProduct.get(ci.productId) || 0) + ci.quantity
        );
      }

      const createdOrder = await db.transaction(async (tx) => {
        const productIds = Array.from(requestedQtyByProduct.keys());
        const productRows = await tx
          .select()
          .from(products)
          .where(inArray(products.id, productIds));

        const productMap = new Map(productRows.map((p) => [p.id, p]));

        for (const [productId, totalQty] of requestedQtyByProduct.entries()) {
          const prod = productMap.get(productId);
          if (!prod || !prod.isActive) {
            throw Object.assign(
              new Error(`Produk ${prod?.name || productId} sudah tidak tersedia.`),
              { statusCode: 409 }
            );
          }
          if (prod.stock < totalQty) {
            throw Object.assign(
              new Error(
                `Stok ${prod.name} tidak mencukupi (tersisa ${prod.stock} pcs, diminta ${totalQty} pcs).`
              ),
              { statusCode: 409 }
            );
          }

          const updatedRows = await tx
            .update(products)
            .set({
              stock: sql`${products.stock} - ${totalQty}`,
              updatedAt: new Date(),
            })
            .where(and(eq(products.id, productId), gte(products.stock, totalQty)))
            .returning();

          if (updatedRows.length === 0) {
            throw Object.assign(
              new Error(`Stok ${prod.name} baru saja berubah dan tidak mencukupi.`),
              { statusCode: 409 }
            );
          }
        }

        let subtotal = 0;
        let retailSubtotal = 0;
        let hasRetail = false;
        let hasWholesale = false;

        const computedOrderItems: {
          productId: string;
          sku: string;
          name: string;
          variant: string;
          quantity: number;
          unitPrice: number;
          retailUnitPrice: number;
          tierLabel: string;
          subtotal: number;
        }[] = [];

        for (const ci of cleanItems) {
          const prod = productMap.get(ci.productId)!;
          const tiers =
            Array.isArray(prod.tiers) && prod.tiers.length > 0
              ? prod.tiers
              : buildTiersFromPricing(prod.retailPrice, prod.wholesalePrice, prod.wholesaleMinQty);
          const activeTier = resolveTier(tiers, ci.quantity);
          const retailUnitPrice = tiers[0]?.price ?? prod.retailPrice;
          const lineSubtotal = activeTier.price * ci.quantity;
          const lineRetailSubtotal = retailUnitPrice * ci.quantity;

          if (activeTier.price < retailUnitPrice || prod.category === 'Paket Usaha') {
            hasWholesale = true;
          } else {
            hasRetail = true;
          }

          subtotal += lineSubtotal;
          retailSubtotal += lineRetailSubtotal;

          computedOrderItems.push({
            productId: prod.id,
            sku: prod.sku,
            name: prod.name,
            variant: ci.variant,
            quantity: ci.quantity,
            unitPrice: activeTier.price,
            retailUnitPrice,
            tierLabel: activeTier.label,
            subtotal: lineSubtotal,
          });
        }

        const wholesaleSavings = Math.max(0, retailSubtotal - subtotal);
        const purchaseType =
          hasWholesale && hasRetail ? 'Campuran' : hasWholesale ? 'Grosir' : 'Retail';

        const isFreeReguler =
          shippingMeta.id === 'reguler' && subtotal >= FREE_SHIPPING_THRESHOLD;
        const shippingCost = isFreeReguler ? 0 : shippingMeta.cost;
        const totalAmount = subtotal + shippingCost;

        if (paymentMeta.id === 'cod' && totalAmount > 2500000) {
          throw Object.assign(
            new Error('COD hanya tersedia untuk total pesanan maksimal Rp 2.500.000.'),
            { statusCode: 400 }
          );
        }

        const normalizedPhone = phone.replace(/[\s-]/g, '');
        const [customerRow] = await tx
          .insert(customers)
          .values({
            fullName,
            storeName,
            phone: normalizedPhone,
            email,
            address,
            city,
            postalCode,
          })
          .onConflictDoUpdate({
            target: customers.phone,
            set: {
              fullName,
              storeName,
              email,
              address,
              city,
              postalCode,
              updatedAt: new Date(),
            },
          })
          .returning();

        const now = new Date();
        const dateStamp = `${String(now.getFullYear()).slice(-2)}${String(
          now.getMonth() + 1
        ).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
        const randomDigits = Math.floor(1000 + Math.random() * 9000);
        const orderId = `AGS-${dateStamp}-${randomDigits}`;

        const initialStatus = 'Pesanan Baru';
        const initialPaymentStatus =
          paymentMeta.id === 'cod' ? 'Bayar di Tempat (COD)' : 'Belum Dibayar';

        const [insertedOrder] = await tx
          .insert(orders)
          .values({
            id: orderId,
            customerId: customerRow.id,
            customerName: fullName,
            storeName,
            customerPhone: phone,
            customerEmail: email,
            shippingAddress: address,
            shippingCity: city,
            postalCode,
            notes,
            shippingMethodId: shippingMeta.id,
            shippingMethodName: shippingMeta.name,
            shippingEstimate: shippingMeta.estimate,
            paymentMethodId: paymentMeta.id,
            paymentMethodName: paymentMeta.name,
            paymentStatus: initialPaymentStatus,
            status: initialStatus,
            purchaseType,
            subtotal,
            wholesaleSavings,
            shippingCost,
            totalAmount,
            stockDeducted: true,
          })
          .returning();

        const insertedItems = await tx
          .insert(orderItems)
          .values(
            computedOrderItems.map((item) => ({
              orderId,
              productId: item.productId,
              sku: item.sku,
              name: item.name,
              variant: item.variant,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              retailUnitPrice: item.retailUnitPrice,
              tierLabel: item.tierLabel,
              subtotal: item.subtotal,
            }))
          )
          .returning();

        return formatDbOrder(insertedOrder, insertedItems);
      });

      res.status(201).json({ order: createdOrder });
    } catch (error: unknown) {
      const err = error as { statusCode?: number; message?: string };
      if (err?.statusCode) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      console.error('Failed to create order:', error);
      res.status(500).json({ error: 'Terjadi kesalahan saat memproses pesanan Anda.' });
    }
  });

  app.post('/api/orders/lookup', async (req, res) => {
    try {
      const idsRaw = req.body?.ids;
      if (!Array.isArray(idsRaw) || idsRaw.length === 0) {
        res.json({ orders: [] });
        return;
      }
      const ids = idsRaw
        .map((id) => String(id).trim())
        .filter(Boolean)
        .slice(0, 50);

      if (ids.length === 0) {
        res.json({ orders: [] });
        return;
      }

      const rows = await db
        .select()
        .from(orders)
        .where(inArray(orders.id, ids))
        .orderBy(desc(orders.createdAt));

      const formatted = await attachItemsToOrders(rows);
      res.json({ orders: formatted });
    } catch (error) {
      console.error('Order lookup error:', error);
      res.status(500).json({ error: 'Gagal memuat riwayat pesanan.' });
    }
  });

  app.get('/api/orders/:id', async (req, res) => {
    try {
      const orderId = String(req.params.id || '').trim();
      if (!orderId) {
        res.status(400).json({ error: 'Nomor pesanan tidak valid.' });
        return;
      }
      const rows = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
      if (rows.length === 0) {
        res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
        return;
      }
      const formatted = await attachItemsToOrders(rows);
      res.json({ order: formatted[0] });
    } catch (error) {
      console.error('Single order lookup error:', error);
      res.status(500).json({ error: 'Gagal memuat detail pesanan.' });
    }
  });

  app.post('/api/orders/:id/confirm-payment', async (req, res) => {
    try {
      const orderId = String(req.params.id || '').trim();
      const rows = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
      if (rows.length === 0) {
        res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
        return;
      }
      const current = rows[0];
      if (current.status === 'Dibatalkan') {
        res.status(400).json({ error: 'Pesanan yang dibatalkan tidak dapat dikonfirmasi.' });
        return;
      }

      const nextStatus =
        current.status === 'Pesanan Baru' || current.status === 'Menunggu Pembayaran'
          ? 'Pembayaran Berhasil'
          : current.status;

      const [updated] = await db
        .update(orders)
        .set({
          status: nextStatus,
          paymentStatus: 'Lunas',
          updatedAt: new Date(),
        })
        .where(eq(orders.id, orderId))
        .returning();

      const formatted = await attachItemsToOrders([updated]);
      res.json({ order: formatted[0] });
    } catch (error) {
      console.error('Confirm payment error:', error);
      res.status(500).json({ error: 'Gagal mengonfirmasi pembayaran.' });
    }
  });

  app.get('/api/categories', async (_req, res) => {
    try {
      await ensureCatalogSeeded();
      const rows = await db
        .select()
        .from(categories)
        .where(eq(categories.isActive, true))
        .orderBy(categories.sortOrder, categories.name);
      res.json({ categories: rows });
    } catch (error) {
      console.error('Failed to fetch categories:', error);
      res.status(500).json({ error: 'Gagal memuat kategori produk.' });
    }
  });

  // --- Protected Admin APIs ---
  app.get('/api/admin/supabase-status', requireAuth, requireAdmin, async (_req, res) => {
    const status = await checkSupabaseConnection();
    res.json(status);
  });

  app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
    try {
      await ensureCatalogSeeded();
      const [allOrders, allProducts] = await Promise.all([
        db.select().from(orders).orderBy(desc(orders.createdAt)),
        db.select().from(products).orderBy(products.stock),
      ]);

      const totalOrders = allOrders.length;
      const newOrders = allOrders.filter(
        (o) => o.status === 'Pesanan Baru' || o.status === 'Menunggu Pembayaran'
      ).length;
      const processingOrders = allOrders.filter(
        (o) =>
          o.status === 'Pembayaran Berhasil' ||
          o.status === 'Sedang Diproses' ||
          o.status === 'Dikirim'
      ).length;
      const completedOrders = allOrders.filter((o) => o.status === 'Selesai').length;
      const totalRevenue = allOrders
        .filter((o) => o.status !== 'Dibatalkan')
        .reduce((sum, o) => sum + o.totalAmount, 0);

      const availableProducts = allProducts.filter((p) => p.isActive && p.stock > 0).length;
      const lowStockList = allProducts.filter((p) => p.stock <= p.lowStockThreshold);

      const recentOrders = await attachItemsToOrders(allOrders.slice(0, 6));

      res.json({
        stats: {
          totalOrders,
          newOrders,
          processingOrders,
          completedOrders,
          totalRevenue,
          availableProducts,
          lowStockCount: lowStockList.length,
        },
        recentOrders,
        lowStockProducts: lowStockList.map(formatDbProduct),
      });
    } catch (error) {
      console.error('Admin overview error:', error);
      res.status(500).json({ error: 'Gagal memuat ringkasan dashboard admin.' });
    }
  });

  app.get('/api/admin/orders', requireAuth, requireAdmin, async (req, res) => {
    try {
      const search = String(req.query.search || '').trim().toLowerCase();
      const statusFilter = String(req.query.status || 'Semua').trim();
      const fromDate = String(req.query.from || '').trim();
      const toDate = String(req.query.to || '').trim();

      const conditions = [];
      if (statusFilter && statusFilter !== 'Semua') {
        conditions.push(eq(orders.status, statusFilter));
      }
      if (fromDate) {
        const start = new Date(`${fromDate}T00:00:00.000Z`);
        if (!Number.isNaN(start.getTime())) {
          conditions.push(gte(orders.createdAt, start));
        }
      }
      if (toDate) {
        const end = new Date(`${toDate}T23:59:59.999Z`);
        if (!Number.isNaN(end.getTime())) {
          conditions.push(lte(orders.createdAt, end));
        }
      }

      const rows =
        conditions.length > 0
          ? await db
              .select()
              .from(orders)
              .where(and(...conditions))
              .orderBy(desc(orders.createdAt))
          : await db.select().from(orders).orderBy(desc(orders.createdAt));

      const formatted = await attachItemsToOrders(rows);
      const filtered = search
        ? formatted.filter(
            (o) =>
              o.id.toLowerCase().includes(search) ||
              o.customer.fullName.toLowerCase().includes(search) ||
              (o.customer.storeName && o.customer.storeName.toLowerCase().includes(search)) ||
              o.customer.phone.toLowerCase().includes(search)
          )
        : formatted;

      res.json({ orders: filtered });
    } catch (error) {
      console.error('Admin orders error:', error);
      res.status(500).json({ error: 'Gagal memuat daftar pesanan.' });
    }
  });

  app.patch('/api/admin/orders/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const orderId = String(req.params.id || '').trim();
      const nextStatus = req.body?.status ? String(req.body.status).trim() : undefined;
      const nextPaymentStatus = req.body?.paymentStatus
        ? String(req.body.paymentStatus).trim()
        : undefined;

      if (
        nextStatus &&
        !ALLOWED_ORDER_STATUSES.includes(nextStatus as (typeof ALLOWED_ORDER_STATUSES)[number])
      ) {
        res.status(400).json({ error: 'Status pesanan tidak valid.' });
        return;
      }

      if (
        nextPaymentStatus &&
        !ALLOWED_PAYMENT_STATUSES.includes(
          nextPaymentStatus as (typeof ALLOWED_PAYMENT_STATUSES)[number]
        )
      ) {
        res.status(400).json({ error: 'Status pembayaran tidak valid.' });
        return;
      }

      const updatedOrder = await db.transaction(async (tx) => {
        const existingRows = await tx
          .select()
          .from(orders)
          .where(eq(orders.id, orderId))
          .limit(1);

        if (existingRows.length === 0) {
          throw Object.assign(new Error('Pesanan tidak ditemukan.'), { statusCode: 404 });
        }

        const currentOrder = existingRows[0];
        const items = await tx
          .select()
          .from(orderItems)
          .where(eq(orderItems.orderId, orderId));

        const targetStatus = nextStatus || currentOrder.status;
        let targetStockDeducted = currentOrder.stockDeducted;

        // Transactional stock adjustment when cancelling or un-cancelling
        if (targetStatus === 'Dibatalkan' && currentOrder.stockDeducted) {
          const qtyByProduct = new Map<string, number>();
          for (const item of items) {
            if (!item.productId) continue;
            qtyByProduct.set(
              item.productId,
              (qtyByProduct.get(item.productId) || 0) + item.quantity
            );
          }
          for (const [productId, qty] of qtyByProduct.entries()) {
            await tx
              .update(products)
              .set({
                stock: sql`${products.stock} + ${qty}`,
                updatedAt: new Date(),
              })
              .where(eq(products.id, productId));
          }
          targetStockDeducted = false;
        } else if (
          currentOrder.status === 'Dibatalkan' &&
          targetStatus !== 'Dibatalkan' &&
          !currentOrder.stockDeducted
        ) {
          const qtyByProduct = new Map<string, number>();
          for (const item of items) {
            if (!item.productId) continue;
            qtyByProduct.set(
              item.productId,
              (qtyByProduct.get(item.productId) || 0) + item.quantity
            );
          }
          for (const [productId, qty] of qtyByProduct.entries()) {
            const updatedProd = await tx
              .update(products)
              .set({
                stock: sql`${products.stock} - ${qty}`,
                updatedAt: new Date(),
              })
              .where(and(eq(products.id, productId), gte(products.stock, qty)))
              .returning();

            if (updatedProd.length === 0) {
              throw Object.assign(
                new Error('Stok produk tidak cukup untuk mengaktifkan kembali pesanan ini.'),
                { statusCode: 409 }
              );
            }
          }
          targetStockDeducted = true;
        }

        let resolvedPaymentStatus = nextPaymentStatus || currentOrder.paymentStatus;
        if (!nextPaymentStatus) {
          if (targetStatus === 'Pembayaran Berhasil' || targetStatus === 'Selesai') {
            resolvedPaymentStatus = 'Lunas';
          } else if (targetStatus === 'Dibatalkan') {
            resolvedPaymentStatus = 'Dibatalkan';
          } else if (
            currentOrder.paymentStatus === 'Dibatalkan' &&
            targetStatus !== 'Dibatalkan'
          ) {
            resolvedPaymentStatus =
              currentOrder.paymentMethodId === 'cod'
                ? 'Bayar di Tempat (COD)'
                : 'Belum Dibayar';
          }
        }

        const [savedOrder] = await tx
          .update(orders)
          .set({
            status: targetStatus,
            paymentStatus: resolvedPaymentStatus,
            stockDeducted: targetStockDeducted,
            updatedAt: new Date(),
          })
          .where(eq(orders.id, orderId))
          .returning();

        return formatDbOrder(savedOrder, items);
      });

      res.json({ order: updatedOrder });
    } catch (error: unknown) {
      const err = error as { statusCode?: number; message?: string };
      if (err?.statusCode) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      console.error('Admin order update error:', error);
      res.status(500).json({ error: 'Gagal memperbarui status pesanan.' });
    }
  });

  app.get('/api/admin/products', requireAuth, requireAdmin, async (_req, res) => {
    try {
      await ensureCatalogSeeded();
      const rows = await db.select().from(products).orderBy(desc(products.updatedAt));
      res.json({ products: rows.map(formatDbProduct) });
    } catch (error) {
      console.error('Admin products error:', error);
      res.status(500).json({ error: 'Gagal memuat produk.' });
    }
  });

  app.post('/api/admin/products', requireAuth, requireAdmin, async (req, res) => {
    try {
      await ensureCatalogSeeded();
      const body = req.body ?? {};
      const name = String(body.name || '').trim();
      const brand = String(body.brand || 'AGS Cosmetic').trim();
      const category = String(body.category || 'Skincare').trim();
      const sku = String(body.sku || `AGS-${Date.now().toString().slice(-5)}`)
        .trim()
        .toUpperCase();
      const shortDesc = String(body.shortDesc || '').trim();
      const description = String(body.description || shortDesc).trim();
      const netWeight = String(body.netWeight || '30 ml').trim();
      const bpomCode = String(body.bpomCode || 'NA18250000000').trim();
      const howToUse = String(
        body.howToUse || 'Gunakan sesuai petunjuk pada kemasan.'
      ).trim();

      const retailPrice = Math.round(Number(body.retailPrice));
      const wholesalePrice = Math.round(Number(body.wholesalePrice));
      const wholesaleMinQty = Math.max(1, Math.floor(Number(body.wholesaleMinQty || 6)));
      const stock = Math.max(0, Math.floor(Number(body.stock ?? 0)));
      const lowStockThreshold = Math.max(0, Math.floor(Number(body.lowStockThreshold ?? 20)));
      const isActive = body.isActive !== false;
      const featured = Boolean(body.featured);
      const image = sanitizeImageUrl(body.image);

      if (
        !name ||
        !shortDesc ||
        !Number.isFinite(retailPrice) ||
        retailPrice <= 0 ||
        !Number.isFinite(wholesalePrice) ||
        wholesalePrice <= 0
      ) {
        res.status(400).json({
          error: 'Nama, deskripsi singkat, harga retail, dan harga grosir wajib diisi dengan benar.',
        });
        return;
      }

      const variants =
        Array.isArray(body.variants) && body.variants.length > 0
          ? body.variants.map((v: unknown) => String(v).trim()).filter(Boolean)
          : ['Standar'];
      const benefits =
        Array.isArray(body.benefits) && body.benefits.length > 0
          ? body.benefits.map((b: unknown) => String(b).trim()).filter(Boolean)
          : ['Terdaftar resmi BPOM & aman digunakan harian', 'Kualitas terjamin dari gudang AGS'];

      const id = `ags-${Date.now().toString(36)}-${Math.floor(100 + Math.random() * 900)}`;
      const baseSlug = slugify(name) || id;
      const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
      const tiers = buildTiersFromPricing(retailPrice, wholesalePrice, wholesaleMinQty);
      const categoryId = await ensureCategoryId(category);

      const [inserted] = await db
        .insert(products)
        .values({
          id,
          sku,
          slug,
          name,
          brand,
          categoryId,
          category,
          shortDesc,
          description,
          netWeight,
          bpomCode,
          stock,
          lowStockThreshold,
          isActive,
          featured,
          image,
          svgVisual: null,
          variants,
          benefits,
          howToUse,
          tiers,
          retailPrice,
          wholesalePrice,
          wholesaleMinQty,
        })
        .returning();

      if (image) {
        await db.insert(productImages).values({
          productId: inserted.id,
          imageUrl: image,
          altText: inserted.name,
          isPrimary: true,
          sortOrder: 0,
        });
      }

      res.status(201).json({ product: formatDbProduct(inserted) });
    } catch (error: unknown) {
      const err = error as { code?: string; message?: string };
      if (err?.code === '23505') {
        res.status(409).json({ error: 'SKU atau slug produk sudah digunakan.' });
        return;
      }
      console.error('Admin create product error:', error);
      res.status(500).json({ error: 'Gagal menambahkan produk baru.' });
    }
  });

  app.put('/api/admin/products/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const productId = String(req.params.id || '').trim();
      const existingRows = await db
        .select()
        .from(products)
        .where(eq(products.id, productId))
        .limit(1);

      if (existingRows.length === 0) {
        res.status(404).json({ error: 'Produk tidak ditemukan.' });
        return;
      }

      const existing = existingRows[0];
      const body = req.body ?? {};

      const name = body.name !== undefined ? String(body.name).trim() : existing.name;
      const brand = body.brand !== undefined ? String(body.brand).trim() : existing.brand;
      const category =
        body.category !== undefined ? String(body.category).trim() : existing.category;
      const sku =
        body.sku !== undefined ? String(body.sku).trim().toUpperCase() : existing.sku;
      const shortDesc =
        body.shortDesc !== undefined ? String(body.shortDesc).trim() : existing.shortDesc;
      const description =
        body.description !== undefined ? String(body.description).trim() : existing.description;
      const netWeight =
        body.netWeight !== undefined ? String(body.netWeight).trim() : existing.netWeight;
      const bpomCode =
        body.bpomCode !== undefined ? String(body.bpomCode).trim() : existing.bpomCode;
      const howToUse =
        body.howToUse !== undefined ? String(body.howToUse).trim() : existing.howToUse;

      const retailPrice =
        body.retailPrice !== undefined
          ? Math.round(Number(body.retailPrice))
          : existing.retailPrice;
      const wholesalePrice =
        body.wholesalePrice !== undefined
          ? Math.round(Number(body.wholesalePrice))
          : existing.wholesalePrice;
      const wholesaleMinQty =
        body.wholesaleMinQty !== undefined
          ? Math.max(1, Math.floor(Number(body.wholesaleMinQty)))
          : existing.wholesaleMinQty;
      const stock =
        body.stock !== undefined
          ? Math.max(0, Math.floor(Number(body.stock)))
          : existing.stock;
      const lowStockThreshold =
        body.lowStockThreshold !== undefined
          ? Math.max(0, Math.floor(Number(body.lowStockThreshold)))
          : existing.lowStockThreshold;
      const isActive =
        body.isActive !== undefined ? Boolean(body.isActive) : existing.isActive;
      const featured =
        body.featured !== undefined ? Boolean(body.featured) : existing.featured;

      const image =
        body.image !== undefined
          ? body.image === null || body.image === ''
            ? null
            : sanitizeImageUrl(body.image)
          : existing.image;

      const variants =
        Array.isArray(body.variants) && body.variants.length > 0
          ? body.variants.map((v: unknown) => String(v).trim()).filter(Boolean)
          : existing.variants;

      const benefits =
        Array.isArray(body.benefits) && body.benefits.length > 0
          ? body.benefits.map((b: unknown) => String(b).trim()).filter(Boolean)
          : existing.benefits;

      if (
        !name ||
        !shortDesc ||
        !Number.isFinite(retailPrice) ||
        retailPrice <= 0 ||
        !Number.isFinite(wholesalePrice) ||
        wholesalePrice <= 0
      ) {
        res.status(400).json({ error: 'Data produk dan harga harus valid.' });
        return;
      }

      const pricingChanged =
        retailPrice !== existing.retailPrice ||
        wholesalePrice !== existing.wholesalePrice ||
        wholesaleMinQty !== existing.wholesaleMinQty;

      const tiers = pricingChanged
        ? buildTiersFromPricing(retailPrice, wholesalePrice, wholesaleMinQty)
        : existing.tiers;

      const categoryId = await ensureCategoryId(category);

      const [updated] = await db
        .update(products)
        .set({
          sku,
          name,
          brand,
          categoryId,
          category,
          shortDesc,
          description,
          netWeight,
          bpomCode,
          howToUse,
          stock,
          lowStockThreshold,
          isActive,
          featured,
          image,
          variants,
          benefits,
          tiers,
          retailPrice,
          wholesalePrice,
          wholesaleMinQty,
          updatedAt: new Date(),
        })
        .where(eq(products.id, productId))
        .returning();

      if (body.image !== undefined) {
        await db
          .delete(productImages)
          .where(and(eq(productImages.productId, productId), eq(productImages.isPrimary, true)));
        if (image) {
          await db.insert(productImages).values({
            productId,
            imageUrl: image,
            altText: updated.name,
            isPrimary: true,
            sortOrder: 0,
          });
        }
      }

      res.json({ product: formatDbProduct(updated) });
    } catch (error: unknown) {
      const err = error as { code?: string };
      if (err?.code === '23505') {
        res.status(409).json({ error: 'SKU produk sudah digunakan oleh produk lain.' });
        return;
      }
      console.error('Admin update product error:', error);
      res.status(500).json({ error: 'Gagal memperbarui produk.' });
    }
  });

  app.delete('/api/admin/products/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const productId = String(req.params.id || '').trim();
      const deleted = await db
        .delete(products)
        .where(eq(products.id, productId))
        .returning();

      if (deleted.length === 0) {
        res.status(404).json({ error: 'Produk tidak ditemukan.' });
        return;
      }
      res.json({ deletedId: productId });
    } catch (error) {
      console.error('Admin delete product error:', error);
      res.status(500).json({ error: 'Gagal menghapus produk.' });
    }
  });

  app.get('/api/admin/customers', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const [customerRows, orderRows] = await Promise.all([
        db.select().from(customers).orderBy(desc(customers.updatedAt)),
        db.select().from(orders).orderBy(desc(orders.createdAt)),
      ]);

      const formattedOrders = await attachItemsToOrders(orderRows);
      const ordersByCustomerId = new Map<number, ReturnType<typeof formatDbOrder>[]>();
      for (let i = 0; i < orderRows.length; i++) {
        const custId = orderRows[i].customerId;
        if (!custId) continue;
        const list = ordersByCustomerId.get(custId) || [];
        list.push(formattedOrders[i]);
        ordersByCustomerId.set(custId, list);
      }

      const result = customerRows.map((c) => {
        const custOrders = ordersByCustomerId.get(c.id) || [];
        const activeOrders = custOrders.filter((o) => o.status !== 'Dibatalkan');
        const totalSpent = activeOrders.reduce((sum, o) => sum + o.totalAmount, 0);
        return {
          id: c.id,
          fullName: c.fullName,
          storeName: c.storeName || undefined,
          phone: c.phone,
          email: c.email,
          address: c.address,
          city: c.city,
          postalCode: c.postalCode,
          orderCount: custOrders.length,
          totalSpent,
          lastOrderAt: custOrders[0]?.createdAt || c.updatedAt.toISOString(),
          orders: custOrders,
        };
      });

      res.json({ customers: result });
    } catch (error) {
      console.error('Admin customers error:', error);
      res.status(500).json({ error: 'Gagal memuat data pelanggan.' });
    }
  });

  app.get('/api/admin/reports', requireAuth, requireAdmin, async (req, res) => {
    try {
      const fromDate = String(req.query.from || '').trim();
      const toDate = String(req.query.to || '').trim();

      const allOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
      const allFormatted = await attachItemsToOrders(allOrders);

      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const startOfWeek = new Date(startOfToday);
      startOfWeek.setDate(startOfWeek.getDate() - 6);
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const validAll = allFormatted.filter((o) => o.status !== 'Dibatalkan');

      const sumRevenue = (list: typeof validAll) =>
        list.reduce((sum, o) => sum + o.totalAmount, 0);

      const dailySales = sumRevenue(
        validAll.filter((o) => new Date(o.createdAt) >= startOfToday)
      );
      const weeklySales = sumRevenue(
        validAll.filter((o) => new Date(o.createdAt) >= startOfWeek)
      );
      const monthlySales = sumRevenue(
        validAll.filter((o) => new Date(o.createdAt) >= startOfMonth)
      );

      const fromTs = fromDate ? new Date(`${fromDate}T00:00:00.000Z`).getTime() : null;
      const toTs = toDate ? new Date(`${toDate}T23:59:59.999Z`).getTime() : null;

      const filteredOrders = allFormatted.filter((o) => {
        const ts = new Date(o.createdAt).getTime();
        if (fromTs && !Number.isNaN(fromTs) && ts < fromTs) return false;
        if (toTs && !Number.isNaN(toTs) && ts > toTs) return false;
        return true;
      });

      const filteredValid = filteredOrders.filter((o) => o.status !== 'Dibatalkan');
      const filteredRevenue = sumRevenue(filteredValid);
      const filteredUnits = filteredValid.reduce(
        (sum, o) => sum + o.items.reduce((s, item) => s + item.quantity, 0),
        0
      );

      const retailOrders = filteredValid.filter((o) => o.purchaseType === 'Retail');
      const wholesaleOrders = filteredValid.filter((o) => o.purchaseType === 'Grosir');
      const mixedOrders = filteredValid.filter((o) => o.purchaseType === 'Campuran');

      const productMap = new Map<
        string,
        {
          productId: string;
          sku: string;
          name: string;
          totalQty: number;
          totalRevenue: number;
          orderCount: number;
        }
      >();

      for (const order of filteredValid) {
        const seenInOrder = new Set<string>();
        for (const item of order.items) {
          const key = item.sku || item.productId;
          const existing = productMap.get(key) || {
            productId: item.productId,
            sku: item.sku,
            name: item.name,
            totalQty: 0,
            totalRevenue: 0,
            orderCount: 0,
          };
          existing.totalQty += item.quantity;
          existing.totalRevenue += item.subtotal;
          if (!seenInOrder.has(key)) {
            existing.orderCount += 1;
            seenInOrder.add(key);
          }
          productMap.set(key, existing);
        }
      }

      const topProducts = Array.from(productMap.values())
        .sort((a, b) => b.totalQty - a.totalQty || b.totalRevenue - a.totalRevenue)
        .slice(0, 10);

      const trendMap = new Map<string, { date: string; orders: number; revenue: number }>();
      for (const order of filteredValid) {
        const dateKey = order.createdAt.slice(0, 10);
        const entry = trendMap.get(dateKey) || { date: dateKey, orders: 0, revenue: 0 };
        entry.orders += 1;
        entry.revenue += order.totalAmount;
        trendMap.set(dateKey, entry);
      }
      const dailyTrend = Array.from(trendMap.values()).sort((a, b) =>
        a.date.localeCompare(b.date)
      );

      res.json({
        summary: {
          dailySales,
          weeklySales,
          monthlySales,
          filteredRevenue,
          totalTransactions: filteredValid.length,
          cancelledTransactions: filteredOrders.length - filteredValid.length,
          totalUnitsSold: filteredUnits,
        },
        comparison: {
          retail: {
            orders: retailOrders.length,
            revenue: sumRevenue(retailOrders),
            units: retailOrders.reduce(
              (s, o) => s + o.items.reduce((x, i) => x + i.quantity, 0),
              0
            ),
          },
          grosir: {
            orders: wholesaleOrders.length,
            revenue: sumRevenue(wholesaleOrders),
            units: wholesaleOrders.reduce(
              (s, o) => s + o.items.reduce((x, i) => x + i.quantity, 0),
              0
            ),
          },
          campuran: {
            orders: mixedOrders.length,
            revenue: sumRevenue(mixedOrders),
            units: mixedOrders.reduce(
              (s, o) => s + o.items.reduce((x, i) => x + i.quantity, 0),
              0
            ),
          },
        },
        topProducts,
        dailyTrend,
      });
    } catch (error) {
      console.error('Admin reports error:', error);
      res.status(500).json({ error: 'Gagal memuat laporan penjualan.' });
    }
  });

  // --- Vite dev middleware or production static assets ---
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: {
          server: httpServer,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`AGS Storefront & Admin server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
