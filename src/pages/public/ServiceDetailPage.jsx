import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  CheckCircle,
  FileText,
  ShieldCheck,
  HelpCircle,
  Check,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { INITIAL_SERVICES } from '../../lib/constants';
import { formatRupiah } from '../../utils/formatters';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export function ServiceDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDetail() {
      // 1. First check fallback array
      const local = INITIAL_SERVICES.find((s) => s.slug === slug || s.id === slug);
      if (local) {
        setService(local);
      }

      if (isSupabaseConfigured) {
        try {
          const { data, error } = await supabase
            .from('services')
            .select('*')
            .or(`slug.eq.${slug},id.eq.${slug}`)
            .maybeSingle();

          if (!error && data) {
            setService(data);
          }
        } catch (err) {
          console.error('Error fetching detail:', err);
        }
      }
      setLoading(false);
    }

    fetchDetail();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <LoadingSpinner text="Memuat detail layanan..." />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-800 mb-2">
          Layanan Tidak Ditemukan
        </h2>
        <p className="text-sm text-slate-500 mb-6">
          Layanan yang Anda tuju mungkin telah dinonaktifkan atau tautan tidak valid.
        </p>
        <Link
          to="/services"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Back button */}
      <div className="mb-6">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-500 hover:text-brand-600 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Main Details */}
        <div className="lg:col-span-2 space-y-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-100 mb-3">
              <CheckCircle className="w-3.5 h-3.5 text-brand-600" />
              Layanan Digital Resmi SERBIS
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {service.name}
            </h1>
          </div>

          {/* Description */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">Deskripsi Lengkap</h3>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {service.description}
            </p>
          </div>

          {/* Ketentuan Pengerjaan */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">Ketentuan Pengerjaan</h3>
            <ul className="space-y-3 text-xs sm:text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Konsumen wajib memberikan detail atau bahan materi yang jelas melalui metode <strong>Ketik Pesanan</strong> atau <strong>Unggah File</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Pengerjaan baru akan dimulai setelah pembayaran manual terverifikasi oleh Admin SERBIS.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Estimasi pengerjaan standar adalah <strong>{service.estimated_time || '1-2 Hari'}</strong> terhitung sejak pembayaran terverifikasi.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Disediakan kesempatan revisi minor jika hasil belum sesuai instruksi awal yang disepakati.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Hasil pekerjaan dapat diunduh langsung dalam format dokumen/file digital di halaman detail pesanan Anda.
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Pricing & Order Card (Sticky Sidebar) */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-lg sticky top-24 space-y-6">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Biaya Layanan
              </p>
              <div className="text-3xl font-extrabold text-brand-700">
                {formatRupiah(service.price)}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Tarif dasar transparan tanpa biaya tersembunyi
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="flex items-center gap-1.5 font-medium">
                  <Clock className="w-4 h-4 text-brand-600" />
                  Estimasi Waktu
                </span>
                <span className="font-bold text-slate-900">
                  {service.estimated_time || '1-2 Hari'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Garansi Kerahasiaan
                </span>
                <span className="font-bold text-emerald-600">100% Aman</span>
              </div>
            </div>

            <div className="pt-2">
              <Link
                to={`/order/new?service=${service.slug || service.id}`}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md shadow-brand-600/30 transition transform hover:-translate-y-0.5"
              >
                Pesan Layanan Ini
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <p className="text-[11px] text-center text-slate-400 leading-normal">
              Membutuhkan akun SERBIS untuk membuat pesanan. Login atau daftar cepat di langkah berikutnya.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

