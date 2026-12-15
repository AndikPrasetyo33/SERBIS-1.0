-- ====================================================================
-- SERBIS (Serba Bisa Digital) - SUPABASE STORAGE CONFIGURATION & POLICIES
-- ====================================================================

-- 1. Create Buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
    (
        'order-files', 
        'order-files', 
        false, 
        10485760, -- 10MB limit per file
        ARRAY[
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-powerpoint',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            'image/jpeg',
            'image/png',
            'application/zip',
            'application/x-zip-compressed'
        ]
    ),
    (
        'result-files', 
        'result-files', 
        false, 
        52428800, -- 50MB limit for admin deliverables
        NULL -- all types allowed for final delivery
    ),
    (
        'payment-proofs', 
        'payment-proofs', 
        false, 
        10485760, -- 10MB limit
        ARRAY['image/jpeg', 'image/png', 'application/pdf']
    ),
    (
        'service-images', 
        'service-images', 
        true, 
        5242880, -- 5MB limit
        ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
    ),
    (
        'avatars', 
        'avatars', 
        true, 
        5242880, -- 5MB limit
        ARRAY['image/jpeg', 'image/png', 'image/webp']
    )
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Storage Policies for `service-images` (Public read, admin write)
DROP POLICY IF EXISTS "Public can view service images" ON storage.objects;
CREATE POLICY "Public can view service images" ON storage.objects
    FOR SELECT TO public
    USING (bucket_id = 'service-images');

DROP POLICY IF EXISTS "Admin can manage service images" ON storage.objects;
CREATE POLICY "Admin can manage service images" ON storage.objects
    FOR ALL TO authenticated
    USING (bucket_id = 'service-images' AND public.is_admin())
    WITH CHECK (bucket_id = 'service-images' AND public.is_admin());

-- 3. Storage Policies for `order-files` (Consumer can upload, owner & admin can read)
DROP POLICY IF EXISTS "Consumer can upload order files" ON storage.objects;
CREATE POLICY "Consumer can upload order files" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
        bucket_id = 'order-files' 
        AND (auth.uid() IS NOT NULL)
    );

DROP POLICY IF EXISTS "Owner and admin can read order files" ON storage.objects;
CREATE POLICY "Owner and admin can read order files" ON storage.objects
    FOR SELECT TO authenticated
    USING (
        bucket_id = 'order-files'
        AND (
            public.is_admin()
            OR (storage.foldername(name))[1] = auth.uid()::text
            OR EXISTS (
                SELECT 1 FROM public.order_files f
                JOIN public.orders o ON o.id = f.order_id
                WHERE f.file_path = storage.objects.name
                  AND o.user_id = auth.uid()
            )
        )
    );

-- 4. Storage Policies for `result-files` (Admin uploads, owner & admin can read)
DROP POLICY IF EXISTS "Admin can manage result files" ON storage.objects;
CREATE POLICY "Admin can manage result files" ON storage.objects
    FOR ALL TO authenticated
    USING (bucket_id = 'result-files' AND public.is_admin())
    WITH CHECK (bucket_id = 'result-files' AND public.is_admin());

DROP POLICY IF EXISTS "Consumer can download own result files" ON storage.objects;
CREATE POLICY "Consumer can download own result files" ON storage.objects
    FOR SELECT TO authenticated
    USING (
        bucket_id = 'result-files'
        AND (
            public.is_admin()
            OR EXISTS (
                SELECT 1 FROM public.order_files f
                JOIN public.orders o ON o.id = f.order_id
                WHERE f.file_path = storage.objects.name
                  AND o.user_id = auth.uid()
                  AND f.file_type = 'result'
            )
        )
    );

-- 5. Storage Policies for `payment-proofs` (Consumer can upload, owner & admin can view)
DROP POLICY IF EXISTS "Consumer can upload payment proofs" ON storage.objects;
CREATE POLICY "Consumer can upload payment proofs" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'payment-proofs');

DROP POLICY IF EXISTS "Owner and admin can view payment proofs" ON storage.objects;
CREATE POLICY "Owner and admin can view payment proofs" ON storage.objects
    FOR SELECT TO authenticated
    USING (
        bucket_id = 'payment-proofs'
        AND (
            public.is_admin()
            OR (storage.foldername(name))[1] = auth.uid()::text
            OR EXISTS (
                SELECT 1 FROM public.payments p
                WHERE p.proof_file_path = storage.objects.name
                  AND p.user_id = auth.uid()
            )
        )
    );

-- 6. Storage Policies for `avatars` (Public read, authenticated user manages own folder)
DROP POLICY IF EXISTS "Public can view avatars" ON storage.objects;
CREATE POLICY "Public can view avatars" ON storage.objects
    FOR SELECT TO public
    USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Users can upload own avatar" ON storage.objects;
CREATE POLICY "Users can upload own avatar" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
        bucket_id = 'avatars'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

DROP POLICY IF EXISTS "Users can update own avatar" ON storage.objects;
CREATE POLICY "Users can update own avatar" ON storage.objects
    FOR UPDATE TO authenticated
    USING (
        bucket_id = 'avatars'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

DROP POLICY IF EXISTS "Users can delete own avatar" ON storage.objects;
CREATE POLICY "Users can delete own avatar" ON storage.objects
    FOR DELETE TO authenticated
    USING (
        bucket_id = 'avatars'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

