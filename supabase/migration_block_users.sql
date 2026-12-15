-- ====================================================================
-- SERBIS - MIGRASI FITUR BLOKIR & BUKA BLOKIR KONSUMEN
-- Jalankan skrip ini sekali di Supabase Dashboard -> SQL Editor
-- ====================================================================

ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS blocked_reason TEXT,
    ADD COLUMN IF NOT EXISTS blocked_at TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.role IS DISTINCT FROM OLD.role AND NOT public.is_admin() THEN
        RAISE EXCEPTION 'Akses ditolak: Hanya administrator yang dapat mengubah hak akses (role).';
    END IF;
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
