-- ====================================================================
-- SERBIS (Serba Bisa Digital) - FULL SUPABASE SETUP SCRIPT
-- Jalankan seluruh skrip ini di Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- ====================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Helper function: auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- --------------------------------------------------------------------
-- TABLE: profiles
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'consumer' CHECK (role IN ('consumer', 'admin')),
    is_blocked BOOLEAN NOT NULL DEFAULT false,
    blocked_reason TEXT,
    blocked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Function & Trigger: Automatically create consumer profile on auth sign up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, email, phone, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.email,
        NEW.raw_user_meta_data->>'phone',
        'consumer'
    )
    ON CONFLICT (id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        email = EXCLUDED.email;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- --------------------------------------------------------------------
-- TABLE: services
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    price BIGINT NOT NULL CHECK (price >= 0),
    image_url TEXT,
    estimated_time TEXT NOT NULL DEFAULT '1-2 Hari',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS update_services_updated_at ON public.services;
CREATE TRIGGER update_services_updated_at
    BEFORE UPDATE ON public.services
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- --------------------------------------------------------------------
-- TABLE: orders
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_number TEXT NOT NULL UNIQUE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    service_id UUID NOT NULL REFERENCES public.services(id),
    order_method TEXT NOT NULL CHECK (order_method IN ('text', 'file')),
    instructions TEXT,
    total_price BIGINT NOT NULL CHECK (total_price >= 0),
    payment_status TEXT NOT NULL DEFAULT 'Menunggu Pembayaran'
        CHECK (payment_status IN (
            'Menunggu Pembayaran',
            'Menunggu Verifikasi',
            'Pembayaran Diterima',
            'Pembayaran Ditolak'
        )),
    order_status TEXT NOT NULL DEFAULT 'Menunggu Pembayaran'
        CHECK (order_status IN (
            'Menunggu Pembayaran',
            'Menunggu Verifikasi',
            'Pembayaran Diterima',
            'Pesanan Diproses',
            'Revisi',
            'Pesanan Selesai',
            'Pesanan Dibatalkan'
        )),
    admin_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    CONSTRAINT chk_order_text_method CHECK (
        order_method != 'text' OR (instructions IS NOT NULL AND length(trim(instructions)) > 0)
    )
);

DROP TRIGGER IF EXISTS update_orders_updated_at ON public.orders;
CREATE TRIGGER update_orders_updated_at
    BEFORE UPDATE ON public.orders
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON public.orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(order_status);

-- --------------------------------------------------------------------
-- TABLE: order_files
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size BIGINT NOT NULL CHECK (file_size >= 0),
    mime_type TEXT,
    file_type TEXT NOT NULL CHECK (file_type IN ('input', 'result')),
    uploaded_by UUID NOT NULL REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_files_order_id ON public.order_files(order_id);

-- --------------------------------------------------------------------
-- TABLE: payments
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id),
    amount BIGINT NOT NULL CHECK (amount > 0),
    payment_method TEXT NOT NULL,
    proof_file_path TEXT NOT NULL,
    payment_status TEXT NOT NULL DEFAULT 'Menunggu Verifikasi'
        CHECK (payment_status IN (
            'Menunggu Verifikasi',
            'Pembayaran Diterima',
            'Pembayaran Ditolak'
        )),
    admin_notes TEXT,
    verified_by UUID REFERENCES public.profiles(id),
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_order_id ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON public.payments(user_id);

-- --------------------------------------------------------------------
-- TABLE: reviews
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id),
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- TABLE: payment_methods
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_methods (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    bank_name TEXT NOT NULL,
    account_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    payment_type TEXT NOT NULL CHECK (payment_type IN ('bank', 'ewallet')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ====================================================================
-- RLS FUNCTIONS & POLICIES
-- ====================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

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

DROP TRIGGER IF EXISTS trg_protect_profile_role ON public.profiles;
CREATE TRIGGER trg_protect_profile_role
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.protect_profile_role();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;

-- Profiles policies
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
CREATE POLICY "profiles_select_policy" ON public.profiles FOR SELECT TO authenticated, anon USING (true);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated
    USING (id = auth.uid() OR public.is_admin())
    WITH CHECK (id = auth.uid() OR public.is_admin());

-- Services policies
DROP POLICY IF EXISTS "services_select_all" ON public.services;
CREATE POLICY "services_select_all" ON public.services FOR SELECT TO public USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "services_admin_insert" ON public.services;
CREATE POLICY "services_admin_insert" ON public.services FOR INSERT TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "services_admin_update" ON public.services;
CREATE POLICY "services_admin_update" ON public.services FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "services_admin_delete" ON public.services;
CREATE POLICY "services_admin_delete" ON public.services FOR DELETE TO authenticated USING (public.is_admin());

-- Orders policies
DROP POLICY IF EXISTS "orders_select_policy" ON public.orders;
CREATE POLICY "orders_select_policy" ON public.orders FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "orders_insert_consumer" ON public.orders;
CREATE POLICY "orders_insert_consumer" ON public.orders FOR INSERT TO authenticated
    WITH CHECK (user_id = auth.uid() AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_blocked = true));

DROP POLICY IF EXISTS "orders_update_policy" ON public.orders;
CREATE POLICY "orders_update_policy" ON public.orders FOR UPDATE TO authenticated
    USING (public.is_admin() OR (user_id = auth.uid() AND order_status IN ('Menunggu Pembayaran', 'Menunggu Verifikasi')))
    WITH CHECK (public.is_admin() OR (user_id = auth.uid() AND order_status IN ('Menunggu Pembayaran', 'Menunggu Verifikasi')));

-- Order Files policies
DROP POLICY IF EXISTS "order_files_select_policy" ON public.order_files;
CREATE POLICY "order_files_select_policy" ON public.order_files FOR SELECT TO authenticated
    USING (public.is_admin() OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_files.order_id AND o.user_id = auth.uid()));

DROP POLICY IF EXISTS "order_files_insert_policy" ON public.order_files;
CREATE POLICY "order_files_insert_policy" ON public.order_files FOR INSERT TO authenticated
    WITH CHECK (public.is_admin() OR (file_type = 'input' AND EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_files.order_id AND o.user_id = auth.uid())));

DROP POLICY IF EXISTS "order_files_delete_policy" ON public.order_files;
CREATE POLICY "order_files_delete_policy" ON public.order_files FOR DELETE TO authenticated USING (public.is_admin());

-- Payments policies
DROP POLICY IF EXISTS "payments_select_policy" ON public.payments;
CREATE POLICY "payments_select_policy" ON public.payments FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "payments_insert_consumer" ON public.payments;
CREATE POLICY "payments_insert_consumer" ON public.payments FOR INSERT TO authenticated
    WITH CHECK (user_id = auth.uid() AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_blocked = true));

DROP POLICY IF EXISTS "payments_update_admin" ON public.payments;
CREATE POLICY "payments_update_admin" ON public.payments FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Reviews policies
DROP POLICY IF EXISTS "reviews_select_all" ON public.reviews;
CREATE POLICY "reviews_select_all" ON public.reviews FOR SELECT TO public USING (true);

DROP POLICY IF EXISTS "reviews_insert_consumer" ON public.reviews;
CREATE POLICY "reviews_insert_consumer" ON public.reviews FOR INSERT TO authenticated
    WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.orders o WHERE o.id = reviews.order_id AND o.user_id = auth.uid() AND o.order_status = 'Pesanan Selesai'));

DROP POLICY IF EXISTS "reviews_update_owner_or_admin" ON public.reviews;
CREATE POLICY "reviews_update_owner_or_admin" ON public.reviews FOR UPDATE TO authenticated USING (user_id = auth.uid() OR public.is_admin()) WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "reviews_delete_admin" ON public.reviews;
CREATE POLICY "reviews_delete_admin" ON public.reviews FOR DELETE TO authenticated USING (public.is_admin());

-- Payment Methods policies
DROP POLICY IF EXISTS "payment_methods_select_all" ON public.payment_methods;
CREATE POLICY "payment_methods_select_all" ON public.payment_methods FOR SELECT TO public USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "payment_methods_admin_manage" ON public.payment_methods;
CREATE POLICY "payment_methods_admin_manage" ON public.payment_methods FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ====================================================================
-- SEED INITIAL DATA
-- ====================================================================
INSERT INTO public.services (name, slug, description, price, estimated_time, is_active)
VALUES
    ('Jasa Pengetikan', 'jasa-pengetikan', 'Layanan pengetikan dokumen rapi, cepat, dan sesuai format baku (skripsi, makalah, laporan, buku, surat resmi, dll).', 10000, '1 Hari', true),
    ('Entry Data', 'entry-data', 'Input data akurat dari berbagai sumber (dokumen cetak, PDF, gambar) ke dalam spreadsheet atau sistem basis data.', 10000, '1-2 Hari', true),
    ('Data Cleaning', 'data-cleaning', 'Pembersihan data mentah, penghapusan duplikasi, perbaikan format teks/tanggal, dan standardisasi data.', 15000, '1-2 Hari', true),
    ('Rekap Data Excel', 'rekap-data-excel', 'Olah dan rekap data menggunakan rumus Excel canggih (VLOOKUP, INDEX/MATCH, Pivot Table, Charts & Dashboard).', 20000, '1-2 Hari', true),
    ('Desain Poster/Banner', 'desain-poster-banner', 'Desain grafis profesional untuk kegiatan kampus, seminar, promosi bisnis, media sosial, atau banner cetak.', 20000, '1-2 Hari', true),
    ('Pembuatan PPT', 'pembuatan-ppt', 'Presentasi PowerPoint interaktif, visual menarik, modern, dan komunikatif untuk sidang skripsi, pitching, atau kuliah.', 25000, '1-2 Hari', true),
    ('Pembuatan CV Sederhana', 'pembuatan-cv-sederhana', 'Curriculum Vitae dengan tata letak minimalis, elegan, dan informatif untuk lamaran kerja atau magang.', 25000, '1 Hari', true),
    ('CV ATS', 'cv-ats', 'Curriculum Vitae berstandar Applicant Tracking System (ATS-friendly) dengan keyword relevan untuk menembus filter HRD perusahaan top.', 40000, '1-2 Hari', true),
    ('Cover Letter', 'cover-letter', 'Surat lamaran kerja persuasif dan profesional yang disesuaikan dengan posisi yang dituju.', 15000, '1 Hari', true),
    ('Infografis', 'infografis', 'Penyajian data visual ringkas, informatif, dan estetik untuk laporan, riset, atau kampanye publik.', 25000, '2 Hari', true),
    ('Landing Page', 'landing-page', 'Website landing page modern, responsive, fast loading, dan siap online untuk promosi jasa, portofolio, atau produk.', 300000, '3-5 Hari', true),
    ('Paket Student', 'paket-student', 'Paket hemat khusus pelajar/mahasiswa: Pengetikan Makalah + Desain PPT Presentasi + Format Referensi.', 50000, '2 Hari', true)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    price = EXCLUDED.price,
    estimated_time = EXCLUDED.estimated_time;

INSERT INTO public.payment_methods (bank_name, account_name, account_number, payment_type, is_active)
VALUES
    ('Bank Central Asia (BCA)', 'SERBA BISA DIGITAL', '8735091234', 'bank', true),
    ('Bank Mandiri', 'SERBA BISA DIGITAL', '1370012345678', 'bank', true),
    ('Bank Rakyat Indonesia (BRI)', 'SERBA BISA DIGITAL', '020601001234567', 'bank', true),
    ('GoPay', 'SERBIS Official', '081234567890', 'ewallet', true),
    ('OVO', 'SERBIS Official', '081234567890', 'ewallet', true),
    ('DANA', 'SERBIS Official', '081234567890', 'ewallet', true)
ON CONFLICT DO NOTHING;

