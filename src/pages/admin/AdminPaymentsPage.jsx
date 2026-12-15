// ====================================================================
// SERBIS - ADMIN PAYMENTS MANAGEMENT & MANUAL STATUS CONTROLLER
// ====================================================================
import React, { useEffect, useState, useCallback } from 'react';
import {
  CreditCard,
  Building,
  Smartphone,
  CheckCircle,
  XCircle,
  ExternalLink,
  Search,
  Filter,
  AlertCircle,
  Clock,
  Plus,
  Trash2,
  Edit2,
  DollarSign,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatRupiah, formatDate } from '../../utils/formatters';
import { getPrivateSignedUrl } from '../../utils/storage';
import { PaymentStatusBadge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import { PAYMENT_STATUS_LIST } from '../../lib/constants';

export function AdminPaymentsPage() {
  const { user } = useAuth();
  const toast = useToast();

  // Transactions state (loaded from orders + payments)
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Payment methods state (grouped Bank vs E-Wallet)
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [showMethodsSection, setShowMethodsSection] = useState(true);
  const [methodModalOpen, setMethodModalOpen] = useState(false);
  const [methodFormData, setMethodFormData] = useState({
    bank_name: '',
    account_name: '',
    account_number: '',
    payment_type: 'bank', // 'bank' or 'ewallet'
    is_active: true,
  });
  const [savingMethod, setSavingMethod] = useState(false);

  // Manual payment status change modal state
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [newPaymentStatus, setNewPaymentStatus] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // 1. Fetch orders transactions with payment details
  const fetchTransactions = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      // Fetch all orders with profiles, services, and payments
      const { data, error } = await supabase
        .from('orders')
        .select(`
          id,
          order_number,
          total_price,
          payment_status,
          order_status,
          admin_notes,
          created_at,
          profiles (
            full_name,
            email,
            phone
          ),
          services (
            name
          ),
          payments (
            id,
            payment_method,
            proof_file_path,
            payment_status,
            created_at
          )
        `)
        .order('created_at', { ascending: false });

      if (!error && data) {
        setOrders(data);
      }

      // Fetch payment methods
      const { data: methodsData } = await supabase
        .from('payment_methods')
        .select('*')
        .order('payment_type', { ascending: true });

      setPaymentMethods(methodsData || []);
    } catch (err) {
      console.error('Error fetching admin payments data:', err);
      toast.error('Gagal memuat data pembayaran: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // View proof in new tab using signed URL
  const handleViewProof = async (proofPath) => {
    if (!proofPath) {
      toast.warning('Konsumen belum mengunggah file bukti transfer.');
      return;
    }
    try {
      toast.info('Menyiapkan pratinjau bukti transfer...');
      const url = await getPrivateSignedUrl('payment-proofs', proofPath, 300);
      window.open(url, '_blank');
    } catch (err) {
      toast.error('Gagal membuka bukti transfer: ' + err.message);
    }
  };

  // Open modal to update payment status manually (exactly like order management!)
  const openStatusModal = (ord) => {
    setSelectedOrder(ord);
    setNewPaymentStatus(ord.payment_status);
    setAdminNotes(ord.admin_notes || '');
    setStatusModalOpen(true);
  };

  // Save manual payment status
  const handleSavePaymentStatus = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;

    try {
      setUpdatingStatus(true);

      const updates = {
        payment_status: newPaymentStatus,
        admin_notes: adminNotes.trim(),
      };

      // If status is changed to 'Pembayaran Diterima' and order is still waiting, progress to 'Pesanan Diproses'
      if (
        newPaymentStatus === 'Pembayaran Diterima' &&
        ['Menunggu Pembayaran', 'Menunggu Verifikasi'].includes(selectedOrder.order_status)
      ) {
        updates.order_status = 'Pesanan Diproses';
      }

      // 1. Update orders table
      const { error: ordErr } = await supabase
        .from('orders')
        .update(updates)
        .eq('id', selectedOrder.id);

      if (ordErr) throw ordErr;

      // 2. If there are payment records for this order, synchronize the payment status
      if (selectedOrder.payments && selectedOrder.payments.length > 0) {
        await supabase
          .from('payments')
          .update({
            payment_status: newPaymentStatus,
            admin_notes: adminNotes.trim(),
            verified_by: user?.id,
            verified_at: new Date().toISOString(),
          })
          .eq('order_id', selectedOrder.id);
      }

      toast.success(
        `Status pembayaran pesanan #${selectedOrder.order_number} berhasil diubah menjadi "${newPaymentStatus}"!`
      );
      setStatusModalOpen(false);
      await fetchTransactions();
    } catch (err) {
      console.error('Error updating payment status:', err);
      toast.error('Gagal memperbarui status pembayaran: ' + err.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Quick Approve
  const handleQuickApprove = async (ord) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({
          payment_status: 'Pembayaran Diterima',
          order_status:
            ord.order_status === 'Menunggu Verifikasi' || ord.order_status === 'Menunggu Pembayaran'
              ? 'Pesanan Diproses'
              : ord.order_status,
        })
        .eq('id', ord.id);

      if (error) throw error;

      if (ord.payments?.length > 0) {
        await supabase
          .from('payments')
          .update({
            payment_status: 'Pembayaran Diterima',
            verified_by: user?.id,
            verified_at: new Date().toISOString(),
          })
          .eq('order_id', ord.id);
      }

      toast.success(`Pembayaran pesanan #${ord.order_number} disetujui (Diterima)!`);
      await fetchTransactions();
    } catch (err) {
      toast.error('Gagal memverifikasi: ' + err.message);
    }
  };

  // Add / Edit Payment Method
  const handleSavePaymentMethod = async (e) => {
    e.preventDefault();
    if (!methodFormData.bank_name || !methodFormData.account_number || !methodFormData.account_name) {
      toast.error('Lengkapi nama rekening, nomor akun, dan atas nama.');
      return;
    }

    try {
      setSavingMethod(true);
      const payload = {
        bank_name: methodFormData.bank_name.trim(),
        account_name: methodFormData.account_name.trim(),
        account_number: methodFormData.account_number.trim(),
        payment_type: methodFormData.payment_type,
        is_active: methodFormData.is_active,
      };

      const { error } = await supabase.from('payment_methods').insert(payload);
      if (error) throw error;

      toast.success(`Metode pembayaran ${payload.bank_name} berhasil ditambahkan!`);
      setMethodModalOpen(false);
      setMethodFormData({
        bank_name: '',
        account_name: '',
        account_number: '',
        payment_type: 'bank',
        is_active: true,
      });

      // Reload methods
      const { data } = await supabase.from('payment_methods').select('*');
      setPaymentMethods(data || []);
    } catch (err) {
      toast.error('Gagal menambahkan metode: ' + err.message);
    } finally {
      setSavingMethod(false);
    }
  };

  // Toggle active payment method
  const handleToggleMethodActive = async (method) => {
    try {
      const { error } = await supabase
        .from('payment_methods')
        .update({ is_active: !method.is_active })
        .eq('id', method.id);

      if (error) throw error;
      toast.success(`${method.bank_name} ${!method.is_active ? 'diaktifkan' : 'dinonaktifkan'}.`);

      const { data } = await supabase.from('payment_methods').select('*');
      setPaymentMethods(data || []);
    } catch (err) {
      toast.error('Gagal mengubah status metode: ' + err.message);
    }
  };

  // Delete payment method
  const handleDeleteMethod = async (methodId, name) => {
    if (!window.confirm(`Hapus metode pembayaran ${name}?`)) return;
    try {
      const { error } = await supabase.from('payment_methods').delete().eq('id', methodId);
      if (error) throw error;
      toast.success(`Metode pembayaran ${name} dihapus.`);
      const { data } = await supabase.from('payment_methods').select('*');
      setPaymentMethods(data || []);
    } catch (err) {
      toast.error('Gagal menghapus: ' + err.message);
    }
  };

  // Grouped Payment Methods
  const bankAccounts = paymentMethods.filter((m) => m.payment_type === 'bank');
  const ewallets = paymentMethods.filter((m) => m.payment_type === 'ewallet');

  // Filtered orders transactions
  const filteredOrders = orders.filter((ord) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      ord.order_number.toLowerCase().includes(q) ||
      (ord.profiles?.full_name && ord.profiles.full_name.toLowerCase().includes(q)) ||
      (ord.profiles?.email && ord.profiles.email.toLowerCase().includes(q)) ||
      (ord.services?.name && ord.services.name.toLowerCase().includes(q));

    if (statusFilter === 'ALL') return matchesSearch;
    return matchesSearch && ord.payment_status === statusFilter;
  });

  // Calculate totals
  const totalVerifiedRevenue = orders
    .filter((o) => o.payment_status === 'Pembayaran Diterima')
    .reduce((sum, o) => sum + (Number(o.total_price) || 0), 0);
  const pendingCount = orders.filter((o) => o.payment_status === 'Menunggu Verifikasi').length;
  const waitingPayCount = orders.filter((o) => o.payment_status === 'Menunggu Pembayaran').length;

  return (
    <div className="space-y-8">
      {/* Page Title & KPI Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Manajemen Pembayaran &amp; Rekening
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Kelola metode transfer (Bank &amp; E-Wallet) dan atur status verifikasi pembayaran secara manual.
          </p>
        </div>
        <button
          onClick={() => setMethodModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs sm:text-sm shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          Tambah Rekening / E-Wallet
        </button>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400">Total Diterima (Omset)</span>
            <p className="text-xl sm:text-2xl font-extrabold text-emerald-700 mt-0.5">
              {formatRupiah(totalVerifiedRevenue)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-blue-600">Perlu Verifikasi</span>
            <p className="text-xl sm:text-2xl font-extrabold text-blue-700 mt-0.5">
              {pendingCount} Transaksi
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-amber-600">Menunggu Pembayaran</span>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-800 mt-0.5">
              {waitingPayCount} Transaksi
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* SECTION 1: METODE PEMBAYARAN RESMI (DIKUMPULKAN: BANK VS E-WALLET) */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-brand-600" />
              Metode Pembayaran Resmi SERBIS
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Rekening dan E-Wallet yang ditampilkan kepada konsumen saat memesan jasa.
            </p>
          </div>
          <button
            onClick={() => setShowMethodsSection(!showMethodsSection)}
            className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 font-semibold p-1"
          >
            {showMethodsSection ? 'Sembunyikan' : 'Tampilkan'}
            {showMethodsSection ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {showMethodsSection && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* KELOMPOK 1: REKENING BANK */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Building className="w-4 h-4 text-brand-600" />
                  Kategori Transfer Bank ({bankAccounts.length})
                </span>
              </div>

              {bankAccounts.length > 0 ? (
                <div className="space-y-2">
                  {bankAccounts.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900">{item.bank_name}</p>
                        <p className="font-mono text-sm font-extrabold text-brand-700">
                          {item.account_number}
                        </p>
                        <p className="text-[11px] text-slate-500">a.n. {item.account_name}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleMethodActive(item)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            item.is_active
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {item.is_active ? 'Aktif' : 'Nonaktif'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMethod(item.id, item.bank_name)}
                          className="p-1 text-slate-400 hover:text-rose-600 transition"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-400">
                  Belum ada rekening bank yang ditambahkan.
                </div>
              )}
            </div>

            {/* KELOMPOK 2: E-WALLET */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-emerald-600" />
                  Kategori E-Wallet ({ewallets.length})
                </span>
              </div>

              {ewallets.length > 0 ? (
                <div className="space-y-2">
                  {ewallets.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900">{item.bank_name}</p>
                        <p className="font-mono text-sm font-extrabold text-emerald-700">
                          {item.account_number}
                        </p>
                        <p className="text-[11px] text-slate-500">a.n. {item.account_name}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleMethodActive(item)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            item.is_active
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {item.is_active ? 'Aktif' : 'Nonaktif'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMethod(item.id, item.bank_name)}
                          className="p-1 text-slate-400 hover:text-rose-600 transition"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-400">
                  Belum ada e-wallet yang ditambahkan.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* SECTION 2: DAFTAR TRANSAKSI & KONTROL STATUS PEMBAYARAN MANUAL */}
      {/* ==================================================================== */}
      <div className="space-y-4">
        {/* Search & Status Filter bar */}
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
              {PAYMENT_STATUS_LIST.map((st) => {
                const count = orders.filter((o) => o.payment_status === st).length;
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

        {/* Transactions Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {loading ? (
            <LoadingSpinner text="Memuat data transaksi pembayaran..." />
          ) : filteredOrders.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[11px]">
                  <tr>
                    <th className="px-5 py-3.5">No. Pesanan</th>
                    <th className="px-5 py-3.5">Konsumen</th>
                    <th className="px-5 py-3.5">Layanan</th>
                    <th className="px-5 py-3.5">Total Biaya</th>
                    <th className="px-5 py-3.5">Bukti Transfer</th>
                    <th className="px-5 py-3.5">Status Pembayaran</th>
                    <th className="px-5 py-3.5 text-right">Atur Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredOrders.map((ord) => {
                    const latestPayment = ord.payments?.[0];
                    const hasProof = Boolean(latestPayment?.proof_file_path);

                    return (
                      <tr key={ord.id} className="hover:bg-slate-50/80 transition">
                        {/* Order Number */}
                        <td className="px-5 py-4 font-mono font-semibold text-slate-900">
                          {ord.order_number}
                          <span className="block text-[10px] font-sans text-slate-400 font-normal">
                            {formatDate(ord.created_at)}
                          </span>
                        </td>

                        {/* Customer */}
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-900">
                            {ord.profiles?.full_name || 'Konsumen'}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate max-w-[140px]">
                            {ord.profiles?.email}
                          </p>
                        </td>

                        {/* Service */}
                        <td className="px-5 py-4 font-semibold text-slate-800">
                          {ord.services?.name || 'Layanan Digital'}
                        </td>

                        {/* Total Price */}
                        <td className="px-5 py-4 font-bold text-slate-900">
                          {formatRupiah(ord.total_price)}
                        </td>

                        {/* Proof of transfer */}
                        <td className="px-5 py-4">
                          {hasProof ? (
                            <button
                              type="button"
                              onClick={() => handleViewProof(latestPayment.proof_file_path)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 text-xs font-semibold transition"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Lihat Foto
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">
                              Belum diunggah
                            </span>
                          )}
                        </td>

                        {/* Payment Status Badge */}
                        <td className="px-5 py-4">
                          <PaymentStatusBadge status={ord.payment_status} size="sm" />
                          {ord.admin_notes && (
                            <p className="text-[10px] text-slate-500 mt-1 line-clamp-1 italic">
                              Catatan: {ord.admin_notes}
                            </p>
                          )}
                        </td>

                        {/* Actions: Manual Status Controller */}
                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {ord.payment_status === 'Menunggu Verifikasi' && (
                              <button
                                type="button"
                                onClick={() => handleQuickApprove(ord)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition"
                                title="Setujui Pembayaran"
                              >
                                <CheckCircle className="w-3 h-3" />
                                Terima
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => openStatusModal(ord)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-navy-900 hover:bg-navy-800 text-white rounded-lg text-xs font-semibold shadow-sm transition"
                            >
                              <Edit2 className="w-3 h-3" />
                              Ubah Status
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8">
              <EmptyState
                icon={CreditCard}
                title="Transaksi Tidak Ditemukan"
                description="Belum ada transaksi pembayaran yang cocok dengan filter atau pencarian Anda."
                actionLabel="Tampilkan Semua"
                onAction={() => {
                  setSearchQuery('');
                  setStatusFilter('ALL');
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* MODAL 1: UBAH STATUS PEMBAYARAN SECARA MANUAL (PERSIS MANAJEMEN PESANAN) */}
      {/* ==================================================================== */}
      <Modal
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        title={`Atur Status Pembayaran #${selectedOrder?.order_number}`}
      >
        <form onSubmit={handleSavePaymentStatus} className="space-y-4">
          <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Konsumen:</span>
              <span className="font-semibold text-slate-800">
                {selectedOrder?.profiles?.full_name} ({selectedOrder?.profiles?.email})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tagihan:</span>
              <span className="font-bold text-brand-700">
                {formatRupiah(selectedOrder?.total_price)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Pilih Status Pembayaran Baru:
            </label>
            <select
              value={newPaymentStatus}
              onChange={(e) => setNewPaymentStatus(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {PAYMENT_STATUS_LIST.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Catatan Admin / Alasan (Opsional):
            </label>
            <textarea
              rows={3}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Contoh: Dana telah masuk ke rekening BCA pada pukul 14:00, atau Bukti transfer tidak terbaca."
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setStatusModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={updatingStatus}
              className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs transition disabled:opacity-50"
            >
              {updatingStatus ? 'Menyimpan...' : 'Simpan Status Pembayaran'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ==================================================================== */}
      {/* MODAL 2: TAMBAH METODE PEMBAYARAN RESMI (BANK VS EWALLET) */}
      {/* ==================================================================== */}
      <Modal
        isOpen={methodModalOpen}
        onClose={() => setMethodModalOpen(false)}
        title="Tambah Rekening / E-Wallet Baru"
      >
        <form onSubmit={handleSavePaymentMethod} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kategori Metode:
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMethodFormData({ ...methodFormData, payment_type: 'bank' })}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
                  methodFormData.payment_type === 'bank'
                    ? 'border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-100'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Building className="w-4 h-4" />
                Transfer Bank
              </button>
              <button
                type="button"
                onClick={() => setMethodFormData({ ...methodFormData, payment_type: 'ewallet' })}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
                  methodFormData.payment_type === 'ewallet'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-100'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Smartphone className="w-4 h-4" />
                E-Wallet
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama {methodFormData.payment_type === 'bank' ? 'Bank' : 'E-Wallet'}:
            </label>
            <input
              type="text"
              required
              placeholder={methodFormData.payment_type === 'bank' ? 'Contoh: Bank BNI / Mandiri' : 'Contoh: GoPay / ShopeePay'}
              value={methodFormData.bank_name}
              onChange={(e) => setMethodFormData({ ...methodFormData, bank_name: e.target.value })}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor {methodFormData.payment_type === 'bank' ? 'Rekening' : 'Akun / HP'}:
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: 1234567890"
              value={methodFormData.account_number}
              onChange={(e) =>
                setMethodFormData({ ...methodFormData, account_number: e.target.value })
              }
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Atas Nama Pemilik:
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: SERBA BISA DIGITAL / Nama Anda"
              value={methodFormData.account_name}
              onChange={(e) =>
                setMethodFormData({ ...methodFormData, account_name: e.target.value })
              }
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setMethodModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingMethod}
              className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs transition disabled:opacity-50"
            >
              {savingMethod ? 'Menyimpan...' : 'Tambahkan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
