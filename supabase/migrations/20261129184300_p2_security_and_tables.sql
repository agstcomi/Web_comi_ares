-- ============================================================================
-- P2 Migration: Security RLS, Dedicated Admin Tables, Audit Log & Product Schema
-- Project: Comissió de Festes d'Ares del Maestrat (comiares.es)
-- Idempotent: safe to run multiple times in Supabase SQL Editor or `supabase db push`
-- ============================================================================

-- 1. Dedicated private table for Admin Kanban Tasks (migrating off public `events` table)
CREATE TABLE IF NOT EXISTS public.admin_tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'todo',
    project TEXT DEFAULT 'General',
    assignee TEXT DEFAULT '',
    due_date TEXT DEFAULT '',
    tags JSONB DEFAULT '[]'::jsonb,
    subtasks JSONB DEFAULT '[]'::jsonb,
    comments JSONB DEFAULT '[]'::jsonb,
    attachments JSONB DEFAULT '[]'::jsonb,
    sort_order INTEGER DEFAULT 0,
    created_by TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.admin_tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_tasks_authenticated_all" ON public.admin_tasks;
CREATE POLICY "admin_tasks_authenticated_all"
    ON public.admin_tasks
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- 2. Dedicated key-value table for public-safe site settings (FAQs, countdown, home, colors, shop_config)
CREATE TABLE IF NOT EXISTS public.site_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ DEFAULT now(),
    updated_by TEXT DEFAULT ''
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "site_settings_public_read_safe_keys" ON public.site_settings;
CREATE POLICY "site_settings_public_read_safe_keys"
    ON public.site_settings
    FOR SELECT
    TO anon, authenticated
    USING (key IN ('faqs', 'countdown', 'home', 'category_colors', 'shop_config'));

DROP POLICY IF EXISTS "site_settings_authenticated_write" ON public.site_settings;
CREATE POLICY "site_settings_authenticated_write"
    ON public.site_settings
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- 3. Append-only Admin Audit Log (tracks payment validations, deletions, mass emails, etc.)
CREATE TABLE IF NOT EXISTS public.admin_audit_log (
    id BIGSERIAL PRIMARY KEY,
    user_email TEXT NOT NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT DEFAULT '',
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_log_created_at ON public.admin_audit_log (created_at DESC);

ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_audit_log_authenticated_select" ON public.admin_audit_log;
CREATE POLICY "admin_audit_log_authenticated_select"
    ON public.admin_audit_log
    FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "admin_audit_log_authenticated_insert" ON public.admin_audit_log;
CREATE POLICY "admin_audit_log_authenticated_insert"
    ON public.admin_audit_log
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- 4. Lock down `weather_cache`: public SELECT only (writes now happen via SERVICE_ROLE_KEY in aemet-weather)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'weather_cache') THEN
        ALTER TABLE public.weather_cache ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "Allow public write" ON public.weather_cache;
        DROP POLICY IF EXISTS "Allow anon insert" ON public.weather_cache;
        DROP POLICY IF EXISTS "Allow anon update" ON public.weather_cache;
        DROP POLICY IF EXISTS "weather_cache_public_read" ON public.weather_cache;
        CREATE POLICY "weather_cache_public_read"
            ON public.weather_cache
            FOR SELECT
            TO anon, authenticated
            USING (true);
    END IF;
END $$;

-- 5. Ensure `products` table has all columns used by the admin catalog & storefront
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'products') THEN
        ALTER TABLE public.products ADD COLUMN IF NOT EXISTS sizes_es TEXT DEFAULT '';
        ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_food BOOLEAN DEFAULT false;
        ALTER TABLE public.products ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'transfer';
        ALTER TABLE public.products ADD COLUMN IF NOT EXISTS payment_notice TEXT DEFAULT '';
        ALTER TABLE public.products ADD COLUMN IF NOT EXISTS payment_notice_es TEXT DEFAULT '';
        ALTER TABLE public.products ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true;
        ALTER TABLE public.products ADD COLUMN IF NOT EXISTS max_capacity INTEGER DEFAULT NULL;
        ALTER TABLE public.products ADD COLUMN IF NOT EXISTS close_at TIMESTAMPTZ DEFAULT NULL;
    END IF;
END $$;

-- 6. Ensure `reservations` supports idempotent pickup notifications
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'reservations') THEN
        ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS pickup_notified_at TIMESTAMPTZ DEFAULT NULL;
    END IF;
END $$;
