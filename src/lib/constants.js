// ====================================================================
// SERBIS - APPLICATION CONSTANTS & ENUMS
// ====================================================================

export const ORDER_METHODS = {
  TEXT: 'text',
  FILE: 'file',
};

export const ORDER_STATUSES = {
  WAITING_PAYMENT: 'Menunggu Pembayaran',
  WAITING_VERIFICATION: 'Menunggu Verifikasi',
  PAYMENT_ACCEPTED: 'Pembayaran Diterima',
  PROCESSING: 'Pesanan Diproses',
  REVISION: 'Revisi',
  COMPLETED: 'Pesanan Selesai',
  CANCELLED: 'Pesanan Dibatalkan',
};

export const ORDER_STATUS_LIST = [
  ORDER_STATUSES.WAITING_PAYMENT,
  ORDER_STATUSES.WAITING_VERIFICATION,
  ORDER_STATUSES.PAYMENT_ACCEPTED,
  ORDER_STATUSES.PROCESSING,
  ORDER_STATUSES.REVISION,
  ORDER_STATUSES.COMPLETED,
  ORDER_STATUSES.CANCELLED,
];

export const PAYMENT_STATUSES = {
  WAITING_PAYMENT: 'Menunggu Pembayaran',
  WAITING_VERIFICATION: 'Menunggu Verifikasi',
  ACCEPTED: 'Pembayaran Diterima',
  REJECTED: 'Pembayaran Ditolak',
};

export const PAYMENT_STATUS_LIST = [
  PAYMENT_STATUSES.WAITING_PAYMENT,
  PAYMENT_STATUSES.WAITING_VERIFICATION,
  PAYMENT_STATUSES.ACCEPTED,
  PAYMENT_STATUSES.REJECTED,
];

export const USER_ROLES = {
  CONSUMER: 'consumer',
  ADMIN: 'admin',
};

// Storage & Upload Constraints (configurable)
export const MAX_FILE_SIZE_MB = 10;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export const ALLOWED_EXTENSIONS = [
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'jpg',
  'jpeg',
  'png',
  'zip',
];

export const ALLOWED_MIME_TYPES = [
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
  'application/x-zip-compressed',
];

// Badge color definitions for status
export const STATUS_COLORS = {
  [ORDER_STATUSES.WAITING_PAYMENT]: {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
  },
  [ORDER_STATUSES.WAITING_VERIFICATION]: {
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    dot: 'bg-blue-500',
  },
  [ORDER_STATUSES.PAYMENT_ACCEPTED]: {
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    border: 'border-indigo-200',
    dot: 'bg-indigo-500',
  },
  [ORDER_STATUSES.PROCESSING]: {
    bg: 'bg-cyan-50',
    text: 'text-cyan-700',
    border: 'border-cyan-200',
    dot: 'bg-cyan-500',
  },
  [ORDER_STATUSES.REVISION]: {
    bg: 'bg-orange-50',
    text: 'text-orange-700',
    border: 'border-orange-200',
    dot: 'bg-orange-500',
  },
  [ORDER_STATUSES.COMPLETED]: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
  },
  [ORDER_STATUSES.CANCELLED]: {
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
  },
};

export const PAYMENT_STATUS_COLORS = {
  [PAYMENT_STATUSES.WAITING_PAYMENT]: {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
  },
  [PAYMENT_STATUSES.WAITING_VERIFICATION]: {
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
  },
  [PAYMENT_STATUSES.ACCEPTED]: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
  },
  [PAYMENT_STATUSES.REJECTED]: {
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
  },
};

// Initial default services fallback for display & testing
export const INITIAL_SERVICES = [
  {
    id: 's1',
    name: 'Jasa Pengetikan',
    slug: 'jasa-pengetikan',
    description: 'Layanan pengetikan dokumen rapi, cepat, dan sesuai format baku (skripsi, makalah, laporan, buku, surat resmi, dll).',
    price: 10000,
    estimated_time: '1 Hari',
    is_active: true,
  },
  {
    id: 's2',
    name: 'Entry Data',
    slug: 'entry-data',
    description: 'Input data akurat dari berbagai sumber (dokumen cetak, PDF, gambar) ke dalam spreadsheet atau sistem basis data.',
    price: 10000,
    estimated_time: '1-2 Hari',
    is_active: true,
  },
  {
    id: 's3',
    name: 'Data Cleaning',
    slug: 'data-cleaning',
    description: 'Pembersihan data mentah, penghapusan duplikasi, perbaikan format teks/tanggal, dan standardisasi data.',
    price: 15000,
    estimated_time: '1-2 Hari',
    is_active: true,
  },
  {
    id: 's4',
    name: 'Rekap Data Excel',
    slug: 'rekap-data-excel',
    description: 'Olah dan rekap data menggunakan rumus Excel canggih (VLOOKUP, INDEX/MATCH, Pivot Table, Charts & Dashboard).',
    price: 20000,
    estimated_time: '1-2 Hari',
    is_active: true,
  },
  {
    id: 's5',
    name: 'Desain Poster/Banner',
    slug: 'desain-poster-banner',
    description: 'Desain grafis profesional untuk kegiatan kampus, seminar, promosi bisnis, media sosial, atau banner cetak.',
    price: 20000,
    estimated_time: '1-2 Hari',
    is_active: true,
  },
  {
    id: 's6',
    name: 'Pembuatan PPT',
    slug: 'pembuatan-ppt',
    description: 'Presentasi PowerPoint interaktif, visual menarik, modern, dan komunikatif untuk sidang skripsi, pitching, atau kuliah.',
    price: 25000,
    estimated_time: '1-2 Hari',
    is_active: true,
  },
  {
    id: 's7',
    name: 'Pembuatan CV Sederhana',
    slug: 'pembuatan-cv-sederhana',
    description: 'Curriculum Vitae dengan tata letak minimalis, elegan, dan informatif untuk lamaran kerja atau magang.',
    price: 25000,
    estimated_time: '1 Hari',
    is_active: true,
  },
  {
    id: 's8',
    name: 'CV ATS',
    slug: 'cv-ats',
    description: 'Curriculum Vitae berstandar Applicant Tracking System (ATS-friendly) dengan keyword relevan untuk menembus filter HRD perusahaan top.',
    price: 40000,
    estimated_time: '1-2 Hari',
    is_active: true,
  },
  {
    id: 's9',
    name: 'Cover Letter',
    slug: 'cover-letter',
    description: 'Surat lamaran kerja persuasif dan profesional yang disesuaikan dengan posisi yang dituju.',
    price: 15000,
    estimated_time: '1 Hari',
    is_active: true,
  },
  {
    id: 's10',
    name: 'Infografis',
    slug: 'infografis',
    description: 'Penyajian data visual ringkas, informatif, dan estetik untuk laporan, riset, atau kampanye publik.',
    price: 25000,
    estimated_time: '2 Hari',
    is_active: true,
  },
  {
    id: 's11',
    name: 'Landing Page',
    slug: 'landing-page',
    description: 'Website landing page modern, responsive, fast loading, dan siap online untuk promosi jasa, portofolio, atau produk.',
    price: 300000,
    estimated_time: '3-5 Hari',
    is_active: true,
  },
  {
    id: 's12',
    name: 'Paket Student',
    slug: 'paket-student',
    description: 'Paket hemat khusus pelajar/mahasiswa: Pengetikan Makalah + Desain PPT Presentasi + Format Referensi.',
    price: 50000,
    estimated_time: '2 Hari',
    is_active: true,
  },
];

