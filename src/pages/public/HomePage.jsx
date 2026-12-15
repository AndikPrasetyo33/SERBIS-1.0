import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Clock,
  ShieldCheck,
  Star,
  Users,
  Sparkles,
  Layers,
  UploadCloud,
  CreditCard,
  Download,
} from 'lucide-react';
import { ServiceCard } from '../../components/services/ServiceCard';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { INITIAL_SERVICES } from '../../lib/constants';

export function HomePage() {
  const [featuredServices, setFeaturedServices] = useState(INITIAL_SERVICES.slice(0, 6));
  const [reviews, setReviews] = useState([]);
  const [loadingServices, setLoadingServices] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (!isSupabaseConfigured) return;

      try {
        setLoadingServices(true);
        // Load active services
        const { data: svcData } = await supabase
          .from('services')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(6);

        if (svcData && svcData.length > 0) {
          setFeaturedServices(svcData);
        }

        // Load recent top reviews
        const { data: revData } = await supabase
          .from('reviews')
          .select('*, profiles(full_name), orders(order_number)')
          .order('created_at', { ascending: false })
          .limit(3);

        if (revData && revData.length > 0) {
          setReviews(revData);
        }
      } catch (err) {
        console.error('Error fetching home data:', err);
      } finally {
        setLoadingServices(false);
      }
    }

    loadData();
  }, []);

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-navy-950 via-navy-900 to-slate-900 text-white pt-20 pb-24 lg:pt-28 lg:pb-32">
        {/* Subtle background glow effect */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-brand-500/20 blur-[120px] rounded-full pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-900/60 border border-brand-500/30 text-brand-300 text-xs font-semibold uppercase tracking-wider mb-8 animate-fade-in">
            <Sparkles className="w-3.5 h-3.5 text-brand-400" />
            Platform Jasa Digital Serba Bisa #1
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight sm:leading-tight lg:leading-tight mb-6">
            Bereskan Tugas &amp; Kebutuhan Digital Anda dengan{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-sky-300">
              Cepat dan Profesional
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed font-light">
            SERBIS hadir untuk mahasiswa, pelajar, dan masyarakat umum. Dari pengetikan dokumen, olah data Excel, pembuatan PPT sidang, desain grafis, hingga landing page bisnis.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto mb-16">
            <a
              href="#services"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-sm shadow-lg shadow-brand-600/30 transition transform hover:-translate-y-0.5"
            >
              Pesan Jasa Sekarang
              <ArrowRight className="w-4 h-4" />
            </a>
            <Link
              to="/services"
              className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 rounded-xl bg-navy-800/80 hover:bg-navy-800 text-slate-200 border border-navy-700 font-semibold text-sm transition"
            >
              Jelajahi Layanan
            </Link>
          </div>

          {/* Key Metric Highlights */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto pt-8 border-t border-navy-800/80 text-left">
            <div className="p-4 rounded-xl bg-navy-900/40 border border-navy-800/50">
              <p className="text-2xl sm:text-3xl font-extrabold text-brand-400">12+</p>
              <p className="text-xs text-slate-400 mt-0.5">Pilihan Jasa Digital</p>
            </div>
            <div className="p-4 rounded-xl bg-navy-900/40 border border-navy-800/50">
              <p className="text-2xl sm:text-3xl font-extrabold text-emerald-400">100%</p>
              <p className="text-xs text-slate-400 mt-0.5">Hasil Rapi &amp; Terverifikasi</p>
            </div>
            <div className="p-4 rounded-xl bg-navy-900/40 border border-navy-800/50">
              <p className="text-2xl sm:text-3xl font-extrabold text-sky-400">1-2 Hari</p>
              <p className="text-xs text-slate-400 mt-0.5">Estimasi Pengerjaan Cepat</p>
            </div>
            <div className="p-4 rounded-xl bg-navy-900/40 border border-navy-800/50">
              <p className="text-2xl sm:text-3xl font-extrabold text-amber-400">Rp10.000</p>
              <p className="text-xs text-slate-400 mt-0.5">Harga Terjangkau Mulai Dari</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Services Section */}
      <section id="services" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Katalog Unggulan
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              Layanan Digital Terpopuler
            </h2>
          </div>
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-600 hover:text-brand-700 transition"
          >
            Lihat Semua 12 Layanan
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredServices.map((service) => (
            <ServiceCard key={service.id} service={service} />
          ))}
        </div>
      </section>

      {/* Why Choose SERBIS Section */}
      <section className="bg-slate-100/70 py-16 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Keunggulan SERBIS
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              Mengapa Memilih Kami?
            </h2>
            <p className="text-sm text-slate-500 mt-3">
              Kami menggabungkan ketelitian, kecepatan kerja, dan sistem digital yang aman untuk memastikan setiap pesanan Anda selesai sesuai ekspektasi.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-5">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Pengerjaan Tepat Waktu</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Kami memahami deadline akademik dan profesional Anda. Setiap layanan dikerjakan sesuai estimasi dengan proses pengerjaan yang transparan.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-5">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Privasi &amp; Data Terjamin</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Dokumen dan data Anda disimpan secara aman pada Supabase Storage berproteksi tinggi. Berkas Anda tidak dibagikan ke pihak ketiga mana pun.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center mb-5">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Garansi Kualitas &amp; Revisi</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Hasil pekerjaan dicek teliti sebelum dikirim. Jika diperlukan penyesuaian, Anda dapat mengajukan revisi hingga pesanan tuntas sempurna.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How to Order Workflow */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
            Alur Pemesanan
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            4 Langkah Mudah Memesan di SERBIS
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            Pemesanan praktis dari gawai Anda tanpa ribet.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="relative bg-white rounded-2xl p-6 border border-slate-200 text-center">
            <div className="w-10 h-10 rounded-full bg-brand-600 text-white font-extrabold text-sm flex items-center justify-center mx-auto mb-4 shadow">
              1
            </div>
            <h4 className="font-bold text-slate-900 text-base mb-1">Pilih Layanan</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Tentukan jenis jasa yang Anda butuhkan dan pelajari detail ketentuan pengerjaannya.
            </p>
          </div>

          <div className="relative bg-white rounded-2xl p-6 border border-slate-200 text-center">
            <div className="w-10 h-10 rounded-full bg-brand-600 text-white font-extrabold text-sm flex items-center justify-center mx-auto mb-4 shadow">
              2
            </div>
            <h4 className="font-bold text-slate-900 text-base mb-1">Kirim Dokumen</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Pilih metode: ketik instruksi pesanan langsung atau drag &amp; drop file dari laptop/HP Anda.
            </p>
          </div>

          <div className="relative bg-white rounded-2xl p-6 border border-slate-200 text-center">
            <div className="w-10 h-10 rounded-full bg-brand-600 text-white font-extrabold text-sm flex items-center justify-center mx-auto mb-4 shadow">
              3
            </div>
            <h4 className="font-bold text-slate-900 text-base mb-1">Bayar Manual</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Transfer ke rekening bank / e-wallet dan unggah bukti transfer untuk diverifikasi admin.
            </p>
          </div>

          <div className="relative bg-white rounded-2xl p-6 border border-slate-200 text-center">
            <div className="w-10 h-10 rounded-full bg-brand-600 text-white font-extrabold text-sm flex items-center justify-center mx-auto mb-4 shadow">
              4
            </div>
            <h4 className="font-bold text-slate-900 text-base mb-1">Unduh Hasil</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Admin mengerjakan pesanan Anda. Unduh file hasil pekerjaan langsung dari dashboard Anda.
            </p>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-slate-100/60 py-16 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Testimoni Konsumen
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              Kata Mereka Tentang SERBIS
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.length > 0 ? (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-1 text-amber-400 mb-3">
                      {[...Array(rev.rating || 5)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-400" />
                      ))}
                    </div>
                    <p className="text-sm text-slate-600 italic leading-relaxed mb-4">
                      "{rev.comment}"
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center text-xs">
                      {rev.profiles?.full_name?.[0] || 'K'}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">
                        {rev.profiles?.full_name || 'Pelanggan Terverifikasi'}
                      </h4>
                      <p className="text-[10px] text-slate-400">Konsumen SERBIS</p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <>
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                  <div className="flex items-center gap-1 text-amber-400 mb-3">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-600 italic leading-relaxed mb-4">
                    "Sangat membantu saat deadline skripsi mepet! Format pengetikan dan referensi rapi sekali sesuai pedoman kampus saya. Recommended!"
                  </p>
                  <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center text-xs">
                      A
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Anisa Rahmawati</h4>
                      <p className="text-[10px] text-slate-400">Mahasiswi Tingkat Akhir</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                  <div className="flex items-center gap-1 text-amber-400 mb-3">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-600 italic leading-relaxed mb-4">
                    "Desain presentasi PPT untuk sidang luar biasa bagus. Dosen penguji bahkan memuji visualisasinya yang komunikatif dan bersih."
                  </p>
                  <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center text-xs">
                      F
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Fajar Pratama</h4>
                      <p className="text-[10px] text-slate-400">Mahasiswa Teknik</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                  <div className="flex items-center gap-1 text-amber-400 mb-3">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-600 italic leading-relaxed mb-4">
                    "CV ATS dan cover letter buatan SERBIS membawa saya lolos screening di 3 perusahaan incaran. Proses pemesanannya juga sangat mudah."
                  </p>
                  <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center text-xs">
                      D
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Dian Kartika</h4>
                      <p className="text-[10px] text-slate-400">Fresh Graduate</p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-navy-900 via-navy-950 to-brand-900 text-white p-8 sm:p-14 text-center shadow-xl border border-navy-800">
          <h2 className="text-2xl sm:text-4xl font-extrabold max-w-2xl mx-auto mb-4">
            Siap Menyelesaikan Kebutuhan Digital Anda Hari Ini?
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto mb-8 font-light">
            Daftar sekarang dan nikmati layanan pengerjaan tugas &amp; dokumen digital dengan hasil terbaik dan harga ramah kantong.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/order/new"
              className="px-8 py-3.5 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-xl text-sm transition shadow-lg shadow-brand-600/30"
            >
              Mulai Pemesanan
            </Link>
            <Link
              to="/services"
              className="px-8 py-3.5 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl text-sm transition border border-white/20"
            >
              Lihat Daftar Harga
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

