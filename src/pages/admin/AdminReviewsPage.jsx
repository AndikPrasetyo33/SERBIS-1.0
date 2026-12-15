// ====================================================================
// SERBIS - ADMIN REVIEWS MANAGEMENT
// ====================================================================
import React, { useEffect, useState, useCallback } from 'react';
import { Star, Trash2, MessageSquare, Search } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';

export function AdminReviewsPage() {
  const toast = useToast();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchReviews = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('reviews')
        .select(`
          *,
          profiles (
            full_name,
            email
          ),
          orders (
            order_number,
            services (
              name
            )
          )
        `)
        .order('created_at', { ascending: false });

      if (!error && data) {
        setReviews(data);
      }
    } catch (err) {
      console.error('Error fetching admin reviews:', err);
      toast.error('Gagal memuat ulasan: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleDeleteReview = async (revId) => {
    if (!window.confirm('Yakin ingin menghapus ulasan ini?')) return;

    try {
      const { error } = await supabase.from('reviews').delete().eq('id', revId);
      if (error) throw error;
      toast.success('Ulasan berhasil dihapus.');
      await fetchReviews();
    } catch (err) {
      toast.error('Gagal menghapus ulasan: ' + err.message);
    }
  };

  const filteredReviews = reviews.filter((r) => {
    const q = searchQuery.toLowerCase();
    return (
      r.comment.toLowerCase().includes(q) ||
      (r.profiles?.full_name && r.profiles.full_name.toLowerCase().includes(q)) ||
      (r.orders?.order_number && r.orders.order_number.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Manajemen Ulasan &amp; Rating
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Ulasan kepuasan dari konsumen setelah pesanan berstatus selesai.
        </p>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari kata dalam ulasan / nama konsumen..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <div className="text-xs text-slate-500 font-medium">
          Total Ulasan: <strong>{filteredReviews.length}</strong>
        </div>
      </div>

      {/* Reviews Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <LoadingSpinner text="Memuat ulasan konsumen..." />
        ) : filteredReviews.length > 0 ? (
          <div className="divide-y divide-slate-100 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[11px]">
                <tr>
                  <th className="px-5 py-3.5">Konsumen</th>
                  <th className="px-5 py-3.5">Pesanan &amp; Layanan</th>
                  <th className="px-5 py-3.5">Rating Bintang</th>
                  <th className="px-5 py-3.5">Komentar</th>
                  <th className="px-5 py-3.5">Tanggal</th>
                  <th className="px-5 py-3.5 text-right">Moderasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredReviews.map((rev) => (
                  <tr key={rev.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-5 py-4 font-semibold text-slate-900">
                      {rev.profiles?.full_name || 'Konsumen'}
                      <span className="block text-[10px] text-slate-400 font-normal">
                        {rev.profiles?.email}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-mono font-bold text-slate-800">
                        {rev.orders?.order_number || '-'}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {rev.orders?.services?.name}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-1 text-amber-400">
                        {[...Array(rev.rating || 5)].map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                        ))}
                        <span className="text-xs font-bold text-slate-700 ml-1">
                          {rev.rating}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600 max-w-sm italic">
                      "{rev.comment}"
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-400 whitespace-nowrap">
                      {formatDate(rev.created_at, false)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(rev.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="Hapus Ulasan Ini"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8">
            <EmptyState
              icon={Star}
              title="Belum Ada Ulasan"
              description="Ulasan dari konsumen yang telah menyelesaikan pesanan akan muncul di sini."
            />
          </div>
        )}
      </div>
    </div>
  );
}

