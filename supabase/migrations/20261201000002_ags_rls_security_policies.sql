-- Migration: 20261201000002_ags_rls_security_policies
-- Purpose: Enable Row Level Security (RLS) across all AGS tables with strict role-based access control

-- Helper to determine if the current Supabase JWT caller is an authorized AGS Admin
CREATE OR REPLACE FUNCTION public.is_ags_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users u
    WHERE u.role = 'admin'
      AND (
        u.uid = auth.uid()::text
        OR LOWER(u.email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
      )
  );
$$;

-- Enable RLS on all AGS tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ags_migration_history ENABLE ROW LEVEL SECURITY;

-- 1. Categories: Public read only for active categories; Admin full write
DROP POLICY IF EXISTS "Public can view active categories" ON public.categories;
CREATE POLICY "Public can view active categories"
  ON public.categories FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "Admins manage categories" ON public.categories;
CREATE POLICY "Admins manage categories"
  ON public.categories FOR ALL
  TO authenticated
  USING (public.is_ags_admin())
  WITH CHECK (public.is_ags_admin());

-- 2. Products: Public read only for active products; Admin full write
DROP POLICY IF EXISTS "Public can view active products" ON public.products;
CREATE POLICY "Public can view active products"
  ON public.products FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "Admins manage products" ON public.products;
CREATE POLICY "Admins manage products"
  ON public.products FOR ALL
  TO authenticated
  USING (public.is_ags_admin())
  WITH CHECK (public.is_ags_admin());

-- 3. Product Images: Public read for active products; Admin full write
DROP POLICY IF EXISTS "Public can view images of active products" ON public.product_images;
CREATE POLICY "Public can view images of active products"
  ON public.product_images FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_images.product_id AND p.is_active = TRUE
    )
  );

DROP POLICY IF EXISTS "Admins manage product images" ON public.product_images;
CREATE POLICY "Admins manage product images"
  ON public.product_images FOR ALL
  TO authenticated
  USING (public.is_ags_admin())
  WITH CHECK (public.is_ags_admin());

-- 4. Users: Authenticated users can view their own record; Admin full access
DROP POLICY IF EXISTS "Users view own profile" ON public.users;
CREATE POLICY "Users view own profile"
  ON public.users FOR SELECT
  TO authenticated
  USING (uid = auth.uid()::text OR public.is_ags_admin());

DROP POLICY IF EXISTS "Admins manage users" ON public.users;
CREATE POLICY "Admins manage users"
  ON public.users FOR ALL
  TO authenticated
  USING (public.is_ags_admin())
  WITH CHECK (public.is_ags_admin());

-- 5. Customers: Customers can view own profile by email; Admin full access
DROP POLICY IF EXISTS "Customers view own record" ON public.customers;
CREATE POLICY "Customers view own record"
  ON public.customers FOR SELECT
  TO authenticated
  USING (
    LOWER(email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
    OR public.is_ags_admin()
  );

DROP POLICY IF EXISTS "Admins manage customers" ON public.customers;
CREATE POLICY "Admins manage customers"
  ON public.customers FOR ALL
  TO authenticated
  USING (public.is_ags_admin())
  WITH CHECK (public.is_ags_admin());

-- 6. Orders: Customers can only read orders belonging to their email; Admin manages all orders
DROP POLICY IF EXISTS "Customers view own orders" ON public.orders;
CREATE POLICY "Customers view own orders"
  ON public.orders FOR SELECT
  TO authenticated
  USING (
    LOWER(customer_email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
    OR public.is_ags_admin()
  );

DROP POLICY IF EXISTS "Admins manage orders" ON public.orders;
CREATE POLICY "Admins manage orders"
  ON public.orders FOR ALL
  TO authenticated
  USING (public.is_ags_admin())
  WITH CHECK (public.is_ags_admin());

-- 7. Order Items: Customers can only read items of their own orders; Admin manages all order items
DROP POLICY IF EXISTS "Customers view own order items" ON public.order_items;
CREATE POLICY "Customers view own order items"
  ON public.order_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
        AND (
          LOWER(o.customer_email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
          OR public.is_ags_admin()
        )
    )
  );

DROP POLICY IF EXISTS "Admins manage order items" ON public.order_items;
CREATE POLICY "Admins manage order items"
  ON public.order_items FOR ALL
  TO authenticated
  USING (public.is_ags_admin())
  WITH CHECK (public.is_ags_admin());

-- 8. Migration History: Admin read-only; writes happen via migration runner / service role
DROP POLICY IF EXISTS "Admins view migration history" ON public.ags_migration_history;
CREATE POLICY "Admins view migration history"
  ON public.ags_migration_history FOR SELECT
  TO authenticated
  USING (public.is_ags_admin());
