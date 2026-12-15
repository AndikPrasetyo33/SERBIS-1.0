import React from 'react';
import { Layers, Target, Compass, Award, ShieldCheck, HeartHandshake, Zap } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
      {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-brand-50 border border-brand-100 text-brand-700 text-xs font-bold uppercase tracking-wider">
          <Layers className="w-3.5 h-3.5 text-brand-600" />
          Mengenal Lebih Dekat
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
          Tentang SERBIS
          <span className="block text-brand-600 text-xl sm:text-3xl lg:text-4xl font-bold mt-2 whitespace-nowrap">
            (Serba Bisa Digital)
          </span>
        </h1>
        <p className="text-base sm:text-lg text-slate-500 leading-relaxed font-light">
          Platform layanan jasa digital yang menghubungkan kebutuhan produktivitas harian mahasiswa, pelajar, dan masyarakat umum dengan pengerjaan profesional, cepat, dan aman.
        </p>
      </div>

      {/* Background & Purpose Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center">
            <Compass className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Latar Belakang</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Perkembangan teknologi informasi memudahkan berbagai pekerjaan digital, seperti pengolahan dokumen, desain, data, dan komunikasi. Namun, keterbatasan waktu, keterampilan, maupun perangkat membuat sebagian masyarakat masih membutuhkan bantuan jasa digital.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            Kebutuhan tersebut menjadi dasar lahirnya SERBIS (Serba Bisa), sebuah layanan jasa digital terpadu dengan slogan “Satu Tempat, Berbagai Kebutuhan Digital”. SERBIS menyediakan berbagai layanan, mulai dari administrasi, pengolahan data, desain, hingga pengembangan teknologi sederhana.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            SERBIS dirancang sebagai ide usaha berbasis keterampilan mahasiswa Teknik Informatika untuk memberikan kemudahan kepada pelanggan sekaligus menjadi sarana pembelajaran kewirausahaan, pemasaran, pelayanan, dan pengelolaan usaha.
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Target className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Tujuan dan Manfaat</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Tujuan perancangan SERBIS adalah menyediakan layanan digital terpadu yang praktis, memudahkan pelanggan memperoleh berbagai jasa dalam satu tempat, serta mengembangkan kemampuan kewirausahaan anggota kelompok.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            Manfaat yang diharapkan meliputi kemudahan layanan bagi pelanggan, dukungan pekerjaan administratif dan promosi bagi UMKM maupun organisasi, serta pengalaman kelompok dalam mengelola bisnis, melayani pelanggan, dan mengatur keuangan.
          </p>
        </div>
      </div>

      {/* Core Values */}
      <div className="bg-navy-950 text-white rounded-3xl p-8 sm:p-12 shadow-xl border border-navy-800 space-y-8">
        <div className="text-center max-w-xl mx-auto">
          <h3 className="text-2xl font-bold text-white mb-2">Nilai-Nilai Utama SERBIS</h3>
          <p className="text-xs sm:text-sm text-slate-300">
            Prinsip kerja yang kami pegang teguh dalam melayani setiap pesanan Anda.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-5 rounded-2xl bg-navy-900/60 border border-navy-800">
            <Zap className="w-8 h-8 text-amber-400 mb-3" />
            <h4 className="font-bold text-base mb-1">Kecepatan &amp; Ketepatan</h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Memahami urgensi waktu dengan penyelesaian tepat waktu tanpa mengorbankan kualitas.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-navy-900/60 border border-navy-800">
            <ShieldCheck className="w-8 h-8 text-emerald-400 mb-3" />
            <h4 className="font-bold text-base mb-1">Keamanan Data Mutlak</h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Semua file pesanan dan data konsumen dilindungi enkripsi dan hanya dapat diakses oleh pihak berwenang.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-navy-900/60 border border-navy-800">
            <HeartHandshake className="w-8 h-8 text-sky-400 mb-3" />
            <h4 className="font-bold text-base mb-1">Harga Ramah Pelajar</h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Tarif bersahabat mulai dari Rp10.000 dengan opsi pembayaran transfer bank dan e-wallet yang fleksibel.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

