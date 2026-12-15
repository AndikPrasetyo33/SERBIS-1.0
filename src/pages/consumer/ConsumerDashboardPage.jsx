import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Clock,
  CheckCircle2,
  PlusCircle,
  ArrowRight,
  TrendingUp,
  LayoutDashboard,
  Search,
  History,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { formatRupiah, formatDate } from '../../utils/formatters';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';

export function ConsumerDashboardPage({ defaultTab = 'summary' }) {
  const { user, profile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState(defaultTab);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Sync tab when navigating between /dashboard and /dashboard/orders
  useEffect(() => {
    if (location.pathname === '/dashboard/orders') {
      setActiveTab('orders');
    } else if (location.pathname === '/dashboard') {
      setActiveTab(defaultTab);
    }
  }, [location.pathname, defaultTab]);

  useEffect(() => {
    async function loadOrders() {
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
        console.error('Error loading dashboard orders:', err);
      } finally {
        setLoading(false);
      }
    }

    loadOrders();
  }, [user]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    if (tab === 'orders' && location.pathname !== '/dashboard/orders') {
      navigate('/dashboard/orders', { replace: true });
    } else if (tab === 'summary' && location.pathname !== '/dashboard') {
      navigate('/dashboard', { replace: true });
    }
  };

  // Calculate summary metrics
  const totalOrders = orders.length;
  const waitingPayment = orders.filter(
    (o) => o.payment_status === 'Menunggu Pembayaran' || o.order_status === 'Menunggu Pembayaran'
  ).length;
  const inProgress = orders.filter((o) =>
    ['Menunggu Verifikasi', 'Pembayaran Diterima', 'Pesanan Diproses', 'Revisi'].includes(
      o.order_status
    )
  ).length;
  const completed = orders.filter((o) => o.order_status === 'Pesanan Selesai').length;

  // Filter orders for Riwayat Pesanan tab
  const filteredOrders = orders.filter((order) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      order.order_number.toLowerCase().includes(q) ||
      (order.services?.name && order.services.name.toLowerCase().includes(q));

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
      {/* Welcome Hero Card */}
      <div className="bg-gradient-to-r from-navy-900 to-brand-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <span className="text-xs uppercase tracking-wider text-brand-300 font-semibold">
            Dashboard Konsumen
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            Halo, {profile?.full_name || user?.email?.split('@')[0]}!
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-lg">
            Pantau ringkasan aktivitas dan kelola seluruh riwayat pesanan jasa digital Anda di sini.
          </p>
        </div>
        <Link
          to="/services"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-navy-950 font-bold text-xs sm:text-sm hover:bg-slate-100 transition shadow shrink-0"
        >
          <PlusCircle className="w-4 h-4 text-brand-600" />
          Buat Pesanan Baru
        </Link>
      </div>

      {/* Bundled Dashboard Tabs: Ringkasan & Riwayat Pesanan */}
      <div className="bg-white rounded-2xl border border-slate-200 p-1.5 shadow-xs inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => switchTab('summary')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
            activeTab === 'summary'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          Ringkasan
        </button>
        <button
          type="button"
          onClick={() => switchTab('orders')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
            activeTab === 'orders'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <History className="w-4 h-4" />
          Riwayat Pesanan
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              activeTab === 'orders'
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {totalOrders}
          </span>
        </button>
      </div>

      {activeTab === 'summary' ? (
        <div className="space-y-6">
          {/* Summary Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-400">Total Pesanan</span>
                <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900">{totalOrders}</p>
              <p className="text-[11px] text-slate-400 mt-1">Semua riwayat transaksi</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-amber-600">Menunggu Bayar</span>
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900">{waitingPayment}</p>
              <p className="text-[11px] text-amber-600 mt-1">Perlu upload bukti</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-blue-600">Sedang Diproses</span>
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900">{inProgress}</p>
              <p className="text-[11px] text-blue-600 mt-1">Dikerjakan oleh Admin</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-emerald-600">Pesanan Selesai</span>
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900">{completed}</p>
              <p className="text-[11px] text-emerald-600 mt-1">Siap diunduh hasilnya</p>
            </div>
          </div>

          {/* Recent Orders Section */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Pesanan Terakhir Anda</h3>
                <p className="text-xs text-slate-400">Daftar transaksi layanan digital terbaru</p>
              </div>
              {orders.length > 0 && (
                <button
                  type="button"
                  onClick={() => switchTab('orders')}
                  className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1"
                >
                  Lihat Riwayat Lengkap
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {loading ? (
              <LoadingSpinner text="Memuat data pesanan..." />
            ) : orders.length > 0 ? (
              <div className="divide-y divide-slate-100 overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[11px]">
                    <tr>
                      <th className="px-5 py-3.5">No. Pesanan</th>
                      <th className="px-5 py-3.5">Layanan</th>
                      <th className="px-5 py-3.5">Metode</th>
                      <th className="px-5 py-3.5">Total Biaya</th>
                      <th className="px-5 py-3.5">Status Pengerjaan</th>
                      <th className="px-5 py-3.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {orders.slice(0, 5).map((order) => (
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
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                            {order.order_method === 'text' ? 'Ketik Pesanan' : 'Unggah File'}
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
                            to={`/order/${order.id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-brand-50 hover:text-brand-600 font-semibold text-xs transition"
                          >
                            Detail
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
                  title="Belum Ada Pesanan"
                  description="Anda belum pernah membuat pesanan jasa di SERBIS. Pilih layanan digital dan pesan sekarang!"
                  actionLabel="Pesan Layanan Pertama"
                  onAction={() => navigate('/services')}
                />
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Filter Tabs & Search */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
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
                    type="button"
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

          {/* Full Orders Table */}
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
                            Detail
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
                  title="Tidak Ada Pesanan Ditemukan"
                  description="Belum ada transaksi yang sesuai dengan filter atau pencarian Anda."
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

