-- Migration: 20261201000003_ags_postgrest_grants
-- Purpose: Grant schema & table privileges for Supabase PostgREST roles (anon, authenticated, service_role)
--          while preserving strict Row Level Security (RLS) boundaries, and record migration history.

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Public catalog read privileges (enforced by RLS is_active = TRUE)
GRANT SELECT ON public.categories, public.products, public.product_images TO anon, authenticated;

-- Authenticated read/write privileges (strictly enforced by RLS policies & is_ags_admin())
GRANT SELECT ON public.users, public.customers, public.orders, public.order_items, public.ags_migration_history TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.categories, public.products, public.product_images, public.users, public.customers, public.orders, public.order_items TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Server-side service_role full access for Express backend & migration tooling
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;

-- Ensure future tables & sequences created by migrations inherit service_role privileges automatically
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT ALL PRIVILEGES ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT ALL PRIVILEGES ON SEQUENCES TO service_role;

-- Record baseline migrations in ags_migration_history safely (idempotent)
INSERT INTO public.ags_migration_history (version, name, checksum)
VALUES
  ('20261201000001', 'initial_ags_schema', '1d14168d1b2f2b30'),
  ('20261201000002', 'ags_rls_security_policies', '6ab55ce231f3ae64'),
  ('20261201000003', 'ags_postgrest_grants', 'applied_via_supabase_cli')
ON CONFLICT (version) DO NOTHING;
