import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Search, ArrowRight, Filter, PlusCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { formatRupiah, formatDate } from '../../utils/formatters';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';

export function ConsumerOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    async function fetchOrders() {
      if (!user || !isSupabaseConfigured) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('orders')
          .select(`
            id,
            order_number,
            order_method,
            total_price,
            payment_status,
            order_status,
            created_at,
            services (
              id,
              name,
              slug
            )
          `)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (!error && data) {
          setOrders(data);
        }
      } catch (err) {
        console.error('Error fetching orders:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchOrders();
  }, [user]);

  const filteredOrders = orders.filter((order) => {
    // Search match
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      order.order_number.toLowerCase().includes(q) ||
      (order.services?.name && order.services.name.toLowerCase().includes(q));

    // Status filter
    if (statusFilter === 'ALL') return matchesSearch;
    if (statusFilter === 'WAITING') {
      return (
        matchesSearch &&
        (order.payment_status === 'Menunggu Pembayaran' ||
          order.order_status === 'Menunggu Pembayaran')
      );
    }
    if (statusFilter === 'PROCESSING') {
      return (
        matchesSearch &&
        ['Menunggu Verifikasi', 'Pembayaran Diterima', 'Pesanan Diproses', 'Revisi'].includes(
          order.order_status
        )
      );
    }
    if (statusFilter === 'COMPLETED') {
      return matchesSearch && order.order_status === 'Pesanan Selesai';
    }
    if (statusFilter === 'CANCELLED') {
      return matchesSearch && order.order_status === 'Pesanan Dibatalkan';
    }
    return matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Page Title & Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Riwayat Pesanan Saya
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Daftar lengkap seluruh transaksi dan pesanan yang pernah Anda buat di SERBIS.
          </p>
        </div>
        <Link
          to="/order/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs sm:text-sm shadow-sm transition"
        >
          <PlusCircle className="w-4 h-4" />
          Pesan Layanan Baru
        </Link>
      </div>

      {/* Filter Tabs & Search */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          {/* Search box */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nomor pesanan / layanan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          {/* Filter tabs */}
          <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {[
              { id: 'ALL', label: 'Semua' },
              { id: 'WAITING', label: 'Menunggu Bayar' },
              { id: 'PROCESSING', label: 'Diproses' },
              { id: 'COMPLETED', label: 'Selesai' },
              { id: 'CANCELLED', label: 'Dibatalkan' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  statusFilter === tab.id
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <LoadingSpinner text="Memuat riwayat pesanan..." />
        ) : filteredOrders.length > 0 ? (
          <div className="divide-y divide-slate-100 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[11px]">
                <tr>
                  <th className="px-5 py-3.5">No. Pesanan</th>
                  <th className="px-5 py-3.5">Layanan</th>
                  <th className="px-5 py-3.5">Metode</th>
                  <th className="px-5 py-3.5">Total Harga</th>
                  <th className="px-5 py-3.5">Status Pembayaran</th>
                  <th className="px-5 py-3.5">Status Pengerjaan</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-5 py-4 font-mono font-semibold text-slate-900">
                      {order.order_number}
                      <span className="block text-[10px] font-sans text-slate-400 font-normal">
                        {formatDate(order.created_at)}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-800">
                      {order.services?.name || 'Layanan Digital'}
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                        {order.order_method === 'text' ? 'Ketik' : 'File'}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-bold text-slate-900">
                      {formatRupiah(order.total_price)}
                    </td>
                    <td className="px-5 py-4">
                      <PaymentStatusBadge status={order.payment_status} size="sm" />
                    </td>
                    <td className="px-5 py-4">
                      <OrderStatusBadge status={order.order_status} size="sm" />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        to={`/order/${order.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 font-semibold text-xs transition"
                      >
                        Lihat Detail
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8">
            <EmptyState
              icon={ShoppingBag}
              title="Pesanan Tidak Ditemukan"
              description="Tidak ada pesanan yang sesuai dengan filter atau pencarian Anda."
              actionLabel="Reset Filter"
              onAction={() => {
                setSearchQuery('');
                setStatusFilter('ALL');
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

