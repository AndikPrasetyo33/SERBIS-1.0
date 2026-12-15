import React, { useState, useEffect } from 'react';
import { Search, Sparkles, SlidersHorizontal } from 'lucide-react';
import { ServiceCard } from '../../components/services/ServiceCard';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { INITIAL_SERVICES } from '../../lib/constants';

export function ServicesPage() {
  const [services, setServices] = useState(INITIAL_SERVICES);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchServices() {
      if (!isSupabaseConfigured) return;

      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('services')
          .select('*')
          .eq('is_active', true)
          .order('price', { ascending: true });

        if (!error && data && data.length > 0) {
          setServices(data);
        }
      } catch (err) {
        console.error('Error fetching services:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchServices();
  }, []);

  const filteredServices = services.filter((s) => {
    const q = searchQuery.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      (s.description && s.description.toLowerCase().includes(q))
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-10">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-brand-50 text-brand-700 border border-brand-100 mb-3">
          <Sparkles className="w-3.5 h-3.5 text-brand-600" />
          Katalog Layanan Digital
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Pilihan Jasa Digital Terlengkap &amp; Terpercaya
        </h1>
        <p className="text-sm sm:text-base text-slate-500 mt-3">
          Temukan layanan digital yang sesuai dengan kebutuhan tugas kuliah, pekerjaan kantor, atau proyek Anda dengan jaminan pengerjaan rapi dan harga transparan.
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="max-w-xl mx-auto mb-12">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Cari layanan (misal: pengetikan, excel, PPT, CV, landing page)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3.5 bg-white border border-slate-200 rounded-2xl shadow-sm text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition"
          />
        </div>
      </div>

      {/* Services Grid */}
      {loading ? (
        <LoadingSpinner text="Memuat katalog layanan..." />
      ) : filteredServices.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map((service) => (
            <ServiceCard key={service.id} service={service} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Layanan Tidak Ditemukan"
          description={`Tidak ada layanan yang cocok dengan kata kunci "${searchQuery}". Silakan coba kata kunci lain.`}
          actionLabel="Tampilkan Semua Layanan"
          onAction={() => setSearchQuery('')}
        />
      )}
    </div>
  );
}

