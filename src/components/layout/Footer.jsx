import React from 'react';
import { Link } from 'react-router-dom';
import { Layers, Mail, Phone, MapPin, CheckCircle, ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-navy-950 text-slate-300 pt-16 pb-12 border-t border-navy-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          {/* Brand Column */}
          <div className="md:col-span-1 space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-brand-500 flex items-center justify-center text-white shadow-md">
                <Layers className="w-5 h-5 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-extrabold text-white tracking-tight">
                  SERBIS
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-400">
                  Serba Bisa Digital
                </span>
              </div>
            </Link>
            <p className="text-xs text-slate-400 leading-relaxed">
              Platform layanan jasa digital terpercaya untuk kebutuhan mahasiswa, pelajar, profesional, dan masyarakat umum. Cepat, berkualitas, dan transparan.
            </p>
            <div className="flex items-center gap-2 text-xs text-brand-300 pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Sistem Pembayaran &amp; File Aman</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              Navigasi
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/" className="hover:text-brand-400 transition">
                  Beranda
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-brand-400 transition">
                  Daftar Layanan
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-brand-400 transition">
                  Tentang SERBIS
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-brand-400 transition">
                  Masuk Akun
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-brand-400 transition">
                  Pendaftaran Konsumen
                </Link>
              </li>
            </ul>
          </div>

          {/* Layanan Unggulan */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              Layanan Utama
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-brand-500" />
                Jasa Pengetikan &amp; Makalah
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-brand-500" />
                Entry Data &amp; Olah Data Excel
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-brand-500" />
                Desain Presentasi PPT &amp; Poster
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-brand-500" />
                Pembuatan CV ATS Friendly
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-brand-500" />
                Pembuatan Landing Page Cepat
              </li>
            </ul>
          </div>

          {/* Kontak & Informasi */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              Hubungi Kami
            </h4>
            <ul className="space-y-3 text-xs text-slate-400">
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
                <a
                  href="mailto:serbisdigital@gmail.com"
                  className="hover:text-brand-400 transition"
                >
                  serbisdigital@gmail.com
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
                <a
                  href="https://wa.me/6282398459316"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-brand-400 transition"
                >
                  +62 823-9845-9316 (Customer Care)
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
                <span>Indonesia — Layanan Online 24/7</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-navy-800 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} SERBIS (Serba Bisa Digital). Hak cipta dilindungi undang-undang.</p>
          <div className="flex gap-4">
            <span className="hover:text-slate-400 transition cursor-pointer">Privasi &amp; Keamanan</span>
            <span>•</span>
            <span className="hover:text-slate-400 transition cursor-pointer">Syarat &amp; Ketentuan</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

