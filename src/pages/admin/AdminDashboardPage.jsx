// ====================================================================
// SERBIS - ADMIN DASHBOARD OVERVIEW PAGE
// ====================================================================
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  CreditCard,
  Clock,
  CheckCircle2,
  TrendingUp,
  DollarSign,
  ArrowRight,
  Package,
  Users,
  AlertTriangle,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { formatRupiah, formatDate } from '../../utils/formatters';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export function AdminDashboardPage() {
  const [orders, setOrders] = useState([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalServices, setTotalServices] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAdminStats() {
      if (!isSupabaseConfigured) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        // Fetch all orders
        const { data: orderData, error: orderErr } = await supabase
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

        if (!orderErr && orderData) {
          setOrders(orderData);
        }

        // Count profiles
        const { count: usersCount } = await supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true });
        setTotalUsers(usersCount || 0);

        // Count services
        const { count: svcCount } = await supabase
          .from('services')
          .select('*', { count: 'exact', head: true });
        setTotalServices(svcCount || 0);
      } catch (err) {
        console.error('Error loading admin stats:', err);
      } finally {
        setLoading(false);
      }
    }

    loadAdminStats();
  }, []);

  // Metrics computation
  const totalOrders = orders.length;
  const newOrders = orders.filter((o) => o.order_status === 'Menunggu Verifikasi').length;
  const waitingPayment = orders.filter((o) => o.order_status === 'Menunggu Pembayaran').length;
  const processing = orders.filter((o) =>
    ['Pembayaran Diterima', 'Pesanan Diproses', 'Revisi'].includes(o.order_status)
  ).length;
  const completed = orders.filter((o) => o.order_status === 'Pesanan Selesai').length;

  // Verified revenue
  const totalRevenue = orders
    .filter((o) => o.payment_status === 'Pembayaran Diterima')
    .reduce((sum, o) => sum + (Number(o.total_price) || 0), 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Ringkasan Dashboard Admin
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Ikhtisar performa penjualan, antrean verifikasi pembayaran, dan perkembangan pengerjaan layanan SERBIS.
        </p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Total Pendapatan Diverifikasi */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm lg:col-span-1">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400">Total Pendapatan</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-emerald-700">
            {formatRupiah(totalRevenue)}
          </p>
          <p className="text-[11px] text-emerald-600 mt-1 font-medium">
            Transaksi terverifikasi
          </p>
        </div>

        {/* Total Seluruh Pesanan */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400">Total Pesanan</span>
            <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{totalOrders}</p>
          <p className="text-[11px] text-slate-400 mt-1">Seluruh transaksi masuk</p>
        </div>

        {/* Pesanan Baru / Menunggu Verifikasi */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-blue-600">Perlu Verifikasi</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-blue-700">{newOrders}</p>
          <p className="text-[11px] text-blue-600 mt-1">Bukti transfer baru</p>
        </div>

        {/* Sedang Dikerjakan */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-cyan-600">Sedang Dikerjakan</span>
            <div className="w-8 h-8 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-cyan-700">{processing}</p>
          <p className="text-[11px] text-cyan-600 mt-1">Dalam proses produksi</p>
        </div>

        {/* Pesanan Selesai */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-emerald-600">Pesanan Selesai</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{completed}</p>
          <p className="text-[11px] text-emerald-600 mt-1">Tuntas dikirimkan</p>
        </div>

        {/* Menunggu Pembayaran */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-amber-600">Menunggu Bayar</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{waitingPayment}</p>
          <p className="text-[11px] text-amber-600 mt-1">Belum transfer</p>
        </div>
      </div>

      {/* Quick Navigation Action Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          to="/admin/payments"
          className="p-5 rounded-2xl bg-navy-900 text-white flex items-center justify-between hover:bg-navy-800 transition shadow-sm"
        >
          <div>
            <h4 className="font-bold text-sm">Verifikasi Pembayaran</h4>
            <p className="text-xs text-slate-300 mt-0.5">Cek bukti transfer yang masuk</p>
          </div>
          <CreditCard className="w-6 h-6 text-brand-400 shrink-0" />
        </Link>

        <Link
          to="/admin/orders"
          className="p-5 rounded-2xl bg-brand-700 text-white flex items-center justify-between hover:bg-brand-600 transition shadow-sm"
        >
          <div>
            <h4 className="font-bold text-sm">Kelola Pesanan</h4>
            <p className="text-xs text-brand-100 mt-0.5">Unggah hasil &amp; update status</p>
          </div>
          <ShoppingBag className="w-6 h-6 text-brand-200 shrink-0" />
        </Link>

        <Link
          to="/admin/services"
          className="p-5 rounded-2xl bg-slate-800 text-white flex items-center justify-between hover:bg-slate-700 transition shadow-sm"
        >
          <div>
            <h4 className="font-bold text-sm">Katalog Layanan</h4>
            <p className="text-xs text-slate-300 mt-0.5">{totalServices} layanan aktif</p>
          </div>
          <Package className="w-6 h-6 text-slate-300 shrink-0" />
        </Link>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Pesanan Masuk Terbaru</h3>
            <p className="text-xs text-slate-400">Pantau dan tindak lanjuti pesanan konsumen</p>
          </div>
          <Link
            to="/admin/orders"
            className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1"
          >
            Semua Pesanan
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner text="Memuat pesanan admin..." />
        ) : orders.length > 0 ? (
          <div className="divide-y divide-slate-100 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[11px]">
                <tr>
                  <th className="px-5 py-3.5">No. Pesanan</th>
                  <th className="px-5 py-3.5">Konsumen</th>
                  <th className="px-5 py-3.5">Layanan</th>
                  <th className="px-5 py-3.5">Metode</th>
                  <th className="px-5 py-3.5">Total Harga</th>
                  <th className="px-5 py-3.5">Status Pengerjaan</th>
                  <th className="px-5 py-3.5 text-right">Kelola</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {orders.slice(0, 7).map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-5 py-4 font-mono font-semibold text-slate-900">
                      {order.order_number}
                      <span className="block text-[10px] font-sans text-slate-400 font-normal">
                        {formatDate(order.created_at)}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-800">
                      {order.profiles?.full_name || 'Konsumen'}
                      <span className="block text-[10px] text-slate-400 truncate max-w-[120px]">
                        {order.profiles?.email}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-800">
                      {order.services?.name || 'Layanan Digital'}
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                        {order.order_method === 'text' ? 'Ketik' : 'File'}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-bold text-slate-900">
                      {formatRupiah(order.total_price)}
                    </td>
                    <td className="px-5 py-4">
                      <OrderStatusBadge status={order.order_status} size="sm" />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        to={`/admin/orders/${order.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-semibold text-xs transition"
                      >
                        Buka
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-slate-400">
            Belum ada data pesanan yang masuk ke database.
          </div>
        )}
      </div>
    </div>
  );
}

