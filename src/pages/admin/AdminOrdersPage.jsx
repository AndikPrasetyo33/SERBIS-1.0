// ====================================================================
// SERBIS - ADMIN ORDERS MANAGEMENT LIST
// ====================================================================
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Search, ArrowRight, Filter } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { formatRupiah, formatDate } from '../../utils/formatters';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import { ORDER_STATUS_LIST } from '../../lib/constants';

export function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    async function fetchOrders() {
      if (!isSupabaseConfigured) {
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
            profiles (
              full_name,
              email
            ),
            services (
              name
            )
          `)
          .order('created_at', { ascending: false });

        if (!error && data) {
          setOrders(data);
        }
      } catch (err) {
        console.error('Error fetching admin orders:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchOrders();
  }, []);

  const filteredOrders = orders.filter((order) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      order.order_number.toLowerCase().includes(q) ||
      (order.profiles?.full_name && order.profiles.full_name.toLowerCase().includes(q)) ||
      (order.profiles?.email && order.profiles.email.toLowerCase().includes(q)) ||
      (order.services?.name && order.services.name.toLowerCase().includes(q));

    if (statusFilter === 'ALL') return matchesSearch;
    return matchesSearch && order.order_status === statusFilter;
  });

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Manajemen Seluruh Pesanan
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Tinjau dokumen pesanan, unduh materi konsumen, perbarui status pengerjaan, dan unggah hasil pekerjaan.
        </p>
      </div>

      {/* Filter and Search */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari no. pesanan, konsumen, layanan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                statusFilter === 'ALL'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Semua ({orders.length})
            </button>
            {ORDER_STATUS_LIST.map((st) => {
              const count = orders.filter((o) => o.order_status === st).length;
              return (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                    statusFilter === st
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {st} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Orders List Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <LoadingSpinner text="Memuat daftar pesanan..." />
        ) : filteredOrders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[11px]">
                <tr>
                  <th className="px-5 py-3.5">No. Pesanan</th>
                  <th className="px-5 py-3.5">Konsumen</th>
                  <th className="px-5 py-3.5">Layanan</th>
                  <th className="px-5 py-3.5">Metode</th>
                  <th className="px-5 py-3.5">Total Harga</th>
                  <th className="px-5 py-3.5">Status Pembayaran</th>
                  <th className="px-5 py-3.5">Status Pengerjaan</th>
                  <th className="px-5 py-3.5 text-right">Kelola</th>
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
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">
                        {order.profiles?.full_name || 'Konsumen'}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate max-w-[140px]">
                        {order.profiles?.email}
                      </p>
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
                        to={`/admin/orders/${order.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-semibold text-xs transition"
                      >
                        Detail &amp; Pengerjaan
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
              description="Tidak ada pesanan yang sesuai dengan filter atau kata kunci pencarian Anda."
              actionLabel="Tampilkan Semua Pesanan"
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

