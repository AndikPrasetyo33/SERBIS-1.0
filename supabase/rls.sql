-- ====================================================================
-- SERBIS (Serba Bisa Digital) - ROW LEVEL SECURITY (RLS) POLICIES
-- ====================================================================

-- 1. Helper function: verify if current authenticated user has 'admin' role
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Trigger to strictly forbid non-admins from changing their role or block status
CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS TRIGGER AS $$
BEGIN
    -- If role is modified and current user is NOT an admin, reject the modification
    IF NEW.role IS DISTINCT FROM OLD.role AND NOT public.is_admin() THEN
        RAISE EXCEPTION 'Akses ditolak: Hanya administrator yang dapat mengubah hak akses (role).';
    END IF;
    -- If block status/reason/timestamp is modified and current user is NOT an admin, reject
    IF (
        NEW.is_blocked IS DISTINCT FROM OLD.is_blocked
        OR NEW.blocked_reason IS DISTINCT FROM OLD.blocked_reason
        OR NEW.blocked_at IS DISTINCT FROM OLD.blocked_at
    ) AND NOT public.is_admin() THEN
        RAISE EXCEPTION 'Akses ditolak: Hanya administrator yang dapat mengubah status blokir pengguna.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_profile_role ON public.profiles;
CREATE TRIGGER trg_protect_profile_role
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.protect_profile_role();

-- ====================================================================
-- ENABLE ROW LEVEL SECURITY ON ALL TABLES
-- ====================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;

-- ====================================================================
-- POLICIES: profiles
-- ====================================================================
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
CREATE POLICY "profiles_select_policy" ON public.profiles
    FOR SELECT TO authenticated, anon
    USING (
        id = auth.uid() 
        OR public.is_admin()
        OR true -- Allows displaying reviewer/author names on public reviews
    );

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
    FOR UPDATE TO authenticated
    USING (id = auth.uid() OR public.is_admin())
    WITH CHECK (id = auth.uid() OR public.is_admin());

-- ====================================================================
-- POLICIES: services
-- ====================================================================
DROP POLICY IF EXISTS "services_select_all" ON public.services;
CREATE POLICY "services_select_all" ON public.services
    FOR SELECT TO public
    USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "services_admin_insert" ON public.services;
CREATE POLICY "services_admin_insert" ON public.services
    FOR INSERT TO authenticated
    WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "services_admin_update" ON public.services;
CREATE POLICY "services_admin_update" ON public.services
    FOR UPDATE TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "services_admin_delete" ON public.services;
CREATE POLICY "services_admin_delete" ON public.services
    FOR DELETE TO authenticated
    USING (public.is_admin());

-- ====================================================================
-- POLICIES: orders
-- ====================================================================
DROP POLICY IF EXISTS "orders_select_policy" ON public.orders;
CREATE POLICY "orders_select_policy" ON public.orders
    FOR SELECT TO authenticated
    USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "orders_insert_consumer" ON public.orders;
CREATE POLICY "orders_insert_consumer" ON public.orders
    FOR INSERT TO authenticated
    WITH CHECK (
        user_id = auth.uid()
        AND NOT EXISTS (
            SELECT 1 FROM public.profiles p
            WHERE p.id = auth.uid() AND p.is_blocked = true
        )
    );

DROP POLICY IF EXISTS "orders_update_policy" ON public.orders;
CREATE POLICY "orders_update_policy" ON public.orders
    FOR UPDATE TO authenticated
    USING (
        public.is_admin() 
        OR (user_id = auth.uid() AND order_status IN ('Menunggu Pembayaran', 'Menunggu Verifikasi'))
    )
    WITH CHECK (
        public.is_admin() 
        OR (user_id = auth.uid() AND order_status IN ('Menunggu Pembayaran', 'Menunggu Verifikasi'))
    );

-- ====================================================================
-- POLICIES: order_files
-- ====================================================================
DROP POLICY IF EXISTS "order_files_select_policy" ON public.order_files;
CREATE POLICY "order_files_select_policy" ON public.order_files
    FOR SELECT TO authenticated
    USING (
        public.is_admin()
        OR EXISTS (
            SELECT 1 FROM public.orders o
            WHERE o.id = order_files.order_id AND o.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "order_files_insert_policy" ON public.order_files;
CREATE POLICY "order_files_insert_policy" ON public.order_files
    FOR INSERT TO authenticated
    WITH CHECK (
        public.is_admin()
        OR (
            file_type = 'input'
            AND EXISTS (
                SELECT 1 FROM public.orders o
                WHERE o.id = order_files.order_id AND o.user_id = auth.uid()
            )
        )
    );

DROP POLICY IF EXISTS "order_files_delete_policy" ON public.order_files;
CREATE POLICY "order_files_delete_policy" ON public.order_files
    FOR DELETE TO authenticated
    USING (public.is_admin());

-- ====================================================================
-- POLICIES: payments
-- ====================================================================
DROP POLICY IF EXISTS "payments_select_policy" ON public.payments;
CREATE POLICY "payments_select_policy" ON public.payments
    FOR SELECT TO authenticated
    USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "payments_insert_consumer" ON public.payments;
CREATE POLICY "payments_insert_consumer" ON public.payments
    FOR INSERT TO authenticated
    WITH CHECK (
        user_id = auth.uid()
        AND NOT EXISTS (
            SELECT 1 FROM public.profiles p
            WHERE p.id = auth.uid() AND p.is_blocked = true
        )
    );

DROP POLICY IF EXISTS "payments_update_admin" ON public.payments;
CREATE POLICY "payments_update_admin" ON public.payments
    FOR UPDATE TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ====================================================================
-- POLICIES: reviews
-- ====================================================================
DROP POLICY IF EXISTS "reviews_select_all" ON public.reviews;
CREATE POLICY "reviews_select_all" ON public.reviews
    FOR SELECT TO public
    USING (true);

DROP POLICY IF EXISTS "reviews_insert_consumer" ON public.reviews;
CREATE POLICY "reviews_insert_consumer" ON public.reviews
    FOR INSERT TO authenticated
    WITH CHECK (
        user_id = auth.uid()
        AND EXISTS (
            SELECT 1 FROM public.orders o
            WHERE o.id = reviews.order_id 
              AND o.user_id = auth.uid() 
              AND o.order_status = 'Pesanan Selesai'
        )
    );

DROP POLICY IF EXISTS "reviews_update_owner_or_admin" ON public.reviews;
CREATE POLICY "reviews_update_owner_or_admin" ON public.reviews
    FOR UPDATE TO authenticated
    USING (user_id = auth.uid() OR public.is_admin())
    WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "reviews_delete_admin" ON public.reviews;
CREATE POLICY "reviews_delete_admin" ON public.reviews
    FOR DELETE TO authenticated
    USING (public.is_admin());

-- ====================================================================
-- POLICIES: payment_methods
-- ====================================================================
DROP POLICY IF EXISTS "payment_methods_select_all" ON public.payment_methods;
CREATE POLICY "payment_methods_select_all" ON public.payment_methods
    FOR SELECT TO public
    USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "payment_methods_admin_manage" ON public.payment_methods;
CREATE POLICY "payment_methods_admin_manage" ON public.payment_methods
    FOR ALL TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

