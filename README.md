# SERBIS (Serba Bisa Digital) 🚀

> **Platform Layanan Jasa Digital Terpercaya, Cepat, dan Profesional untuk Mahasiswa, Pelajar, dan Masyarakat Umum.**

---

## 📌 Daftar Isi

1. [Tentang Proyek](#-tentang-proyek)
2. [Teknologi yang Digunakan](#-teknologi-yang-digunakan)
3. [Fitur Utama](#-fitur-utama)
4. [Struktur Folder](#-struktur-folder)
5. [Panduan Instalasi & Menjalankan Lokal](#-panduan-instalasi--menjalankan-lokal)
6. [Panduan Setup Supabase Lengkap](#-panduan-setup-supabase-lengkap)
   - [A. Membuat Project Supabase](#a-membuat-project-supabase)
   - [B. Menjalankan SQL Migration (Skrip Database)](#b-menjalankan-sql-migration-skrip-database)
   - [C. Konfigurasi Supabase Storage](#c-konfigurasi-supabase-storage)
   - [D. Membuat Akun Admin Pertama Secara Aman](#d-membuat-akun-admin-pertama-secara-aman)
7. [Variabel Lingkungan (.env)](#-variabel-lingkungan-env)
8. [Panduan Alur Sistem Pemesanan](#-panduan-alur-sistem-pemesanan)
9. [Panduan Deployment (Vercel & Netlify)](#-panduan-deployment-vercel--netlify)
10. [Kebijakan Keamanan & RLS](#-kebijakan-keamanan--rls)

---

## 📖 Tentang Proyek

**SERBIS (Serba Bisa Digital)** adalah web application modern yang menghubungkan konsumen (pelajar, mahasiswa, akademisi, pencari kerja, dan umum) dengan admin penyedia jasa digital.

Platform ini menyediakan berbagai layanan esensial:
- **Jasa Pengetikan Dokumen** (Makalah, skripsi, tugas, laporan, surat).
- **Entry Data & Pengolahan Data Excel** (Cleaning data, rekap rumus, pivot table).
- **Desain Presentasi & Visual** (PowerPoint sidang/kuliah, poster, infografis).
- **Dokumen Karier** (CV Standar, CV ATS-Friendly, Cover Letter lamaran kerja).
- **Web Development** (Pembuatan Landing Page responsif).
- **Paket Student** (Solusi hemat terintegrasi untuk mahasiswa).

---

## 🛠 Teknologi yang Digunakan

- **Frontend Core**: React 18 & Vite
- **Bahasa**: JavaScript (ESModule)
- **Styling**: Tailwind CSS v3 & Tailwind Forms/Utilities
- **Ikonografi**: Lucide React
- **Routing**: React Router DOM v6
- **Backend as a Service (BaaS)**: Supabase
  - **Supabase Auth**: Autentikasi email & kata sandi, session management, reset password.
  - **Supabase PostgreSQL**: Database relasional dengan Row Level Security (RLS) ketat.
  - **Supabase Storage**: Penyimpanan berkas private untuk dokumen konsumen, bukti pembayaran, dan file hasil deliverables.
- **Hosting Target**: Vercel atau Netlify.

---

## ✨ Fitur Utama

### 1. Sistem Pengguna & Hak Akses Berjenjang (RBAC)
- **Konsumen**: Registrasi mandiri publik secara otomatis hanya menghasilkan peran `consumer`. Dapat melihat layanan, membuat pesanan, mengunggah materi, membayar manual, memantau status, mengunduh file hasil pekerjaan, dan memberi ulasan bintang.
- **Administrator**: Hak akses khusus yang dilindungi Row Level Security (RLS) di database. Memiliki panel lengkap untuk mengelola layanan, pesanan, verifikasi pembayaran manual, pengunduhan file konsumen, pengunggahan hasil kerja, moderasi ulasan, dan laporan transaksi.

### 2. Sistem Pemesanan Fleksibel (2 Metode Pengiriman)
Penting: SERBIS menerapkan **dua metode pengiriman pesanan yang terpisah secara tegas**:
- **Metode 1: Ketik Pesanan**: Konsumen menuliskan detail kebutuhan, format margin, dan instruksi langsung pada textarea formulir tanpa wajib unggah dokumen.
- **Metode 2: Unggah File dari Perangkat**: Fitur **Drag and Drop Uploader** interaktif. Konsumen dapat menyeret file dari Windows File Explorer atau mengeklik area berbingkai putus-putus. Mendukung multi-file (PDF, Word, Excel, PowerPoint, Gambar, ZIP) maksimal 10MB per file dengan indikator progres unggah.

### 3. Sistem Pembayaran Manual & Verifikasi
- Tampilan nomor rekening bank resmi (BCA, Mandiri, BRI) dan e-wallet (GoPay, OVO, DANA).
- Konsumen mengunggah foto / screenshot bukti transfer ke Supabase Storage bucket `payment-proofs`.
- Admin dapat meninjau bukti transfer dan memilih **Terima** (otomatis mengubah status pesanan ke *Pesanan Diproses*) atau **Tolak** dengan menyertakan alasan.

### 4. Pengiriman & Pengunduhan Hasil Pekerjaan Aman
- Admin mengunggah file deliverables langsung ke bucket private `result-files`.
- Konsumen mengunduh hasil pekerjaan melalui **Signed URL** dengan waktu kedaluwarsa terbatas, sehingga file terlindungi dan tidak bisa diakses publik secara ilegal.

### 5. Sistem Ulasan Kepuasan
- Konsumen yang pesanannya telah berstatus `Pesanan Selesai` dapat memberikan rating 1-5 bintang beserta komentar kepuasan.
- Ulasan terpilih otomatis ditampilkan di halaman Beranda.

---

## 📁 Struktur Folder

```
SERBIS/
├── .env.example              # Template variabel lingkungan
├── .gitignore                # Berkas yang diabaikan git
├── index.html                # Entry point HTML dengan font Inter
├── package.json              # Definisi dependensi & skrip npm
├── postcss.config.js         # Konfigurasi PostCSS
├── tailwind.config.js        # Konfigurasi tema warna & font Tailwind
├── vite.config.js            # Konfigurasi Vite & chunk splitting
├── README.md                 # Dokumentasi lengkap proyek
├── public/
│   └── logo.svg              # Logo vektor SERBIS
├── supabase/
│   ├── schema.sql            # Definisi tabel, relasi, constraint & trigger
│   ├── rls.sql               # Fungsi is_admin() & kebijakan Row Level Security
│   ├── storage.sql           # Konfigurasi 4 bucket storage & security policies
│   ├── seed.sql              # Data awal 12 layanan & rekening pembayaran
│   └── full_setup.sql        # Skrip all-in-one untuk Supabase SQL Editor
└── src/
    ├── main.jsx              # Mount root React
    ├── App.jsx               # Konfigurasi rute & provider
    ├── index.css             # Direktif Tailwind CSS & scrollbar kustom
    ├── components/
    │   ├── auth/             # ProtectedRoute & AdminRoute guards
    │   ├── common/           # Badge, LoadingSpinner, EmptyState, Modal, ConfigBanner
    │   ├── layout/           # Navbar, Footer, PublicLayout, ConsumerLayout, AdminLayout
    │   ├── services/         # ServiceCard catalog
    │   └── upload/           # DragDropUploader (Drag & Drop multi-file)
    ├── context/
    │   ├── AuthContext.jsx   # Supabase Auth, profile caching, login, register, logout
    │   └── ToastContext.jsx  # Sistem notifikasi toast global
    ├── lib/
    │   ├── constants.js      # Status pesanan, status bayar, batas ukuran berkas
    │   └── supabase.js       # Inisialisasi Supabase client & koneksi
    ├── pages/
    │   ├── public/           # Beranda, Layanan, Detail Layanan, Tentang Kami, Login, Register, Lupa Sandi
    │   ├── consumer/         # Dashboard Konsumen, Riwayat Pesanan, Form Pesan Jasa, Detail Pesanan, Profil
    │   └── admin/            # Dashboard Ringkasan, Layanan, Pesanan, Pembayaran, Pengguna, Ulasan, Laporan
    └── utils/
        ├── formatters.js     # Format Rupiah, tanggal lokal, ukuran file
        └── storage.js        # Helper upload & signed URL Supabase Storage
```

---

## 🚀 Panduan Instalasi & Menjalankan Lokal

### Prasyarat
- Node.js versi 18 atau lebih baru (`node -v`).
- Akun gratis di [Supabase](https://supabase.com).

### Langkah Instalasi:

1. **Clone atau Buka Direktori Proyek**:
   ```bash
   cd "d:\SERBIS vol1"
   ```

2. **Instal Dependensi**:
   ```bash
   npm install
   ```

3. **Buat File Konfigurasi Environment**:
   Salin `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```

4. **Isi Kredensial Supabase**:
   Buka file `.env` dan masukkan `VITE_SUPABASE_URL` serta `VITE_SUPABASE_ANON_KEY` (lihat panduan Supabase di bawah).

5. **Jalankan Aplikasi pada Mode Development**:
   ```bash
   npm run dev
   ```
   Aplikasi akan berjalan di `http://localhost:3000`.

6. **Build Produksi**:
   ```bash
   npm run build
   ```

---

## 🗄 Panduan Setup Supabase Lengkap

### A. Membuat Project Supabase
1. Masuk ke [Supabase Dashboard](https://supabase.com/dashboard).
2. Klik tombol **New Project**.
3. Masukkan **Name**: `SERBIS Digital`, tentukan **Database Password**, dan pilih region terdekat (misal: `Singapore (ap-southeast-1)`).
4. Pilih **Free Plan** dan klik **Create New Project**. Tunggu 1-2 menit hingga provisioning selesai.

### B. Menjalankan SQL Migration (Skrip Database)
Kami telah menyediakan berkas SQL all-in-one yang siap pakai:
1. Pada Dashboard Supabase, buka menu **SQL Editor** pada sidebar kiri.
2. Klik tombol **New Query**.
3. Buka berkas [supabase/full_setup.sql](file:///d:/SERBIS%20vol1/supabase/full_setup.sql) pada editor kode Anda, lalu salin seluruh kodenya.
4. Tempelkan ke Supabase SQL Editor, kemudian klik tombol **Run** (atau tekan `Ctrl + Enter`).
5. Skrip akan secara otomatis:
   - Mengaktifkan ekstensi `uuid-ossp`.
   - Membuat tabel: `profiles`, `services`, `orders`, `order_files`, `payments`, `reviews`, dan `payment_methods`.
   - Membuat trigger otomatis `handle_new_user()` yang membuat profil konsumen saat pengguna baru mendaftar di auth.
   - Mengaktifkan Row Level Security (RLS) pada seluruh tabel beserta kebijakan izin aksesnya.
   - Mengisi data awal 12 layanan SERBIS dan metode pembayaran manual.

### C. Konfigurasi Supabase Storage
Jika Anda menjalankan [supabase/storage.sql](file:///d:/SERBIS%20vol1/supabase/storage.sql) atau membuatnya melalui UI:
Pastikan terdapat 4 Bucket di menu **Storage**:
1. **`order-files`**
   - Public: **Disabled (Private)**
   - Digunakan untuk berkas materi yang diunggah konsumen.
2. **`result-files`**
   - Public: **Disabled (Private)**
   - Digunakan untuk berkas hasil pekerjaan dari admin.
3. **`payment-proofs`**
   - Public: **Disabled (Private)**
   - Digunakan untuk berkas foto/screenshot bukti transfer konsumen.
4. **`service-images`**
   - Public: **Enabled (Public)**
   - Digunakan untuk gambar banner/ikon katalog layanan.

Jalankan skrip [supabase/storage.sql](file:///d:/SERBIS%20vol1/supabase/storage.sql) di SQL Editor untuk menerapkan Storage Policies keamanan akses file.

### D. Membuat Akun Admin Pertama Secara Aman
Ketentuan keamanan: Registrasi di website selalu menghasilkan hak akses `consumer`. Untuk mengangkat akun menjadi `admin`:

1. Buka website SERBIS secara lokal atau yang sudah di-deploy.
2. Masuk ke halaman **Daftar** (`/register`) dan buat akun dengan email Anda, misalnya `admin@serbisdigital.com`.
3. Buka **Supabase Dashboard** -> **SQL Editor**, lalu jalankan satu baris query SQL:
   ```sql
   UPDATE public.profiles
   SET role = 'admin'
   WHERE email = 'admin@serbisdigital.com';
   ```
4. Logout dan login kembali di website. Sistem sekarang mengenali akun tersebut sebagai **Administrator**, dan Anda dapat mengakses URL `/admin`!

---

## 🔑 Variabel Lingkungan (.env)

Buat file `.env` di direktori utama:

```env
# URL Project Supabase (didapat dari Project Settings -> API)
VITE_SUPABASE_URL=https://xxxxxxxxxxxxxxxxxxxx.supabase.co

# Supabase Anon / Public Key (didapat dari Project Settings -> API)
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.xxxxxxxxxxxxxxxxxxxx
```

> ⚠️ **PERHATIAN PENTING**: 
> Jangan pernah memasukkan `service_role` key ke dalam frontend atau file `.env` Vite! `service_role` key memiliki wewenang untuk melewati seluruh RLS. Gunakan selalu `anon key`.

---

## 🔄 Panduan Alur Sistem Pemesanan

```
Konsumen Memilih Layanan
        │
        ▼
Halaman Pemesanan (/order/new)
        │
        ├─────────────────────────────┬─────────────────────────────┐
        ▼                                                           ▼
Metode 1: Ketik Pesanan                                 Metode 2: Unggah File
(Konsumen mengetikkan naskah/instruksi                  (Konsumen Drag & Drop file PDF, Word,
 pada textarea, tanpa wajib upload file)                 Excel, PPT, Gambar, atau ZIP)
        │                                                           │
        └─────────────────────────────┬─────────────────────────────┘
                                      ▼
                        Konfirmasi & Kirim Pesanan
                                      │
                                      ▼
                   Pesanan Masuk ke Database (Supabase)
                  Status: "Menunggu Pembayaran"
                                      │
                                      ▼
             Konsumen Transfer Manual & Unggah Bukti Bayar
                                      │
                                      ▼
                   Admin Memverifikasi Bukti Pembayaran
                     (Status -> "Pesanan Diproses")
                                      │
                                      ▼
                   Admin Mengunggah Hasil Pekerjaan
                                      │
                                      ▼
                    Pesanan Selesai & Beri Ulasan
        (Konsumen mengunduh file hasil pekerjaan via Signed URL)
```

---

## 🌐 Panduan Deployment

### Deployment ke Vercel:
1. Hubungkan repository GitHub Anda ke [Vercel](https://vercel.com).
2. Pilih framework preset: **Vite**.
3. Build command: `npm run build`.
4. Output directory: `dist`.
5. Buka tab **Environment Variables**, tambahkan:
   - `VITE_SUPABASE_URL`: URL project Supabase Anda.
   - `VITE_SUPABASE_ANON_KEY`: Anon key Supabase Anda.
6. Buat file `vercel.json` jika diperlukan untuk rewrite SPA:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
7. Klik **Deploy**.

### Deployment ke Netlify:
1. Hubungkan repository ke [Netlify](https://netlify.com).
2. Build command: `npm run build`.
3. Publish directory: `dist`.
4. Di bagian **Build & Deploy** -> **Environment**, tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
5. Buat file `public/_redirects`:
   ```
   /*    /index.html   200
   ```
6. Klik **Deploy site**.

---

## 🛡 Kebijakan Keamanan & RLS

1. **Row Level Security (RLS)**:
   - Tabel `orders`: Konsumen hanya dapat membaca dan memasukkan pesanan miliknya sendiri (`user_id = auth.uid()`). Admin memiliki hak akses penuh membaca seluruh pesanan melalui fungsi `public.is_admin()`.
   - Tabel `profiles`: Perubahan kolom `role` dilindungi oleh trigger database `protect_profile_role()`. Konsumen tidak bisa menaikkan level role dirinya sendiri dari frontend.
   - Tabel `order_files`: Hanya pemilik pesanan dan admin yang diizinkan mengunduh atau menyisipkan file.
2. **Private Storage & Signed URLs**:
   - File dokumen dan hasil pekerjaan tersimpan pada bucket non-publik.
   - Akses pengunduhan dilakukan melalui fungsi `createSignedUrl` dengan masa kedaluwarsa singkat (5-60 menit), mencegah akses tak sah ke berkas sensitif konsumen.

---

## 📞 Bantuan & Lisensi

- Proyek ini dikembangkan khusus untuk platform **SERBIS (Serba Bisa Digital)**.
- Pertanyaan teknis atau kendala konfigurasi dapat dikonsultasikan melalui customer support atau dokumentasi resmi [Supabase Docs](https://supabase.com/docs).

