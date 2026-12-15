-- ====================================================================
-- SERBIS (Serba Bisa Digital) - SEED DATA
-- ====================================================================

-- 1. SEED INITIAL SERVICES (Data Awal Layanan SERBIS)
INSERT INTO public.services (name, slug, description, price, estimated_time, is_active)
VALUES
    (
        'Jasa Pengetikan',
        'jasa-pengetikan',
        'Layanan pengetikan dokumen rapi, cepat, dan sesuai format baku (skripsi, makalah, laporan, buku, surat resmi, dll).',
        10000,
        '1 Hari',
        true
    ),
    (
        'Entry Data',
        'entry-data',
        'Input data akurat dari berbagai sumber (dokumen cetak, PDF, gambar) ke dalam spreadsheet atau sistem basis data.',
        10000,
        '1-2 Hari',
        true
    ),
    (
        'Data Cleaning',
        'data-cleaning',
        'Pembersihan data mentah, penghapusan duplikasi, perbaikan format teks/tanggal, dan standardisasi data.',
        15000,
        '1-2 Hari',
        true
    ),
    (
        'Rekap Data Excel',
        'rekap-data-excel',
        'Olah dan rekap data menggunakan rumus Excel canggih (VLOOKUP, INDEX/MATCH, Pivot Table, Charts & Dashboard).',
        20000,
        '1-2 Hari',
        true
    ),
    (
        'Desain Poster/Banner',
        'desain-poster-banner',
        'Desain grafis profesional untuk kegiatan kampus, seminar, promosi bisnis, media sosial, atau banner cetak.',
        20000,
        '1-2 Hari',
        true
    ),
    (
        'Pembuatan PPT',
        'pembuatan-ppt',
        'Presentasi PowerPoint interaktif, visual menarik, modern, dan komunikatif untuk sidang skripsi, pitching, atau kuliah.',
        25000,
        '1-2 Hari',
        true
    ),
    (
        'Pembuatan CV Sederhana',
        'pembuatan-cv-sederhana',
        'Curriculum Vitae dengan tata letak minimalis, elegan, dan informatif untuk lamaran kerja atau magang.',
        25000,
        '1 Hari',
        true
    ),
    (
        'CV ATS',
        'cv-ats',
        'Curriculum Vitae berstandar Applicant Tracking System (ATS-friendly) dengan keyword relevan untuk menembus filter HRD perusahaan top.',
        40000,
        '1-2 Hari',
        true
    ),
    (
        'Cover Letter',
        'cover-letter',
        'Surat lamaran kerja persuasif dan profesional yang disesuaikan dengan posisi yang dituju.',
        15000,
        '1 Hari',
        true
    ),
    (
        'Infografis',
        'infografis',
        'Penyajian data visual ringkas, informatif, dan estetik untuk laporan, riset, atau kampanye publik.',
        25000,
        '2 Hari',
        true
    ),
    (
        'Landing Page',
        'landing-page',
        'Website landing page modern, responsive, fast loading, dan siap online untuk promosi jasa, portofolio, atau produk.',
        300000,
        '3-5 Hari',
        true
    ),
    (
        'Paket Student',
        'paket-student',
        'Paket hemat khusus pelajar/mahasiswa: Pengetikan Makalah + Desain PPT Presentasi + Format Referensi.',
        50000,
        '2 Hari',
        true
    )
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    price = EXCLUDED.price,
    estimated_time = EXCLUDED.estimated_time;

-- 2. SEED PAYMENT METHODS (Metode Pembayaran Manual)
INSERT INTO public.payment_methods (bank_name, account_name, account_number, payment_type, is_active)
VALUES
    ('Bank Central Asia (BCA)', 'SERBA BISA DIGITAL', '8735091234', 'bank', true),
    ('Bank Mandiri', 'SERBA BISA DIGITAL', '1370012345678', 'bank', true),
    ('Bank Rakyat Indonesia (BRI)', 'SERBA BISA DIGITAL', '020601001234567', 'bank', true),
    ('GoPay', 'SERBIS Official', '081234567890', 'ewallet', true),
    ('OVO', 'SERBIS Official', '081234567890', 'ewallet', true),
    ('DANA', 'SERBIS Official', '081234567890', 'ewallet', true)
ON CONFLICT DO NOTHING;

-- --------------------------------------------------------------------
-- CARA MENGANGKAT ADMIN PERTAMA SECARA AMAN:
-- 1. Daftar akun melalui halaman /register di website (atau Supabase Auth UI).
-- 2. Buka Supabase SQL Editor, lalu jalankan query:
--
--    UPDATE public.profiles
--    SET role = 'admin'
--    WHERE email = 'email_admin_anda@example.com';
--
-- --------------------------------------------------------------------

