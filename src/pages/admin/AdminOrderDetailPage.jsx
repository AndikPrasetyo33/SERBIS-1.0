// ====================================================================
// SERBIS - ADMIN ORDER DETAIL & WORKFLOW EXECUTION
// ====================================================================
import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  UploadCloud,
  CheckCircle2,
  Clock,
  Download,
  AlertCircle,
  MessageSquare,
  User,
  ShieldCheck,
  CreditCard,
  Send,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { formatRupiah, formatDate, formatFileSize } from '../../utils/formatters';
import { uploadResultDeliverableFile, getPrivateSignedUrl } from '../../utils/storage';
import { ORDER_STATUS_LIST } from '../../lib/constants';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export function AdminOrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();

  const [order, setOrder] = useState(null);
  const [orderFiles, setOrderFiles] = useState([]);
  const [paymentRecord, setPaymentRecord] = useState(null);
  const [loading, setLoading] = useState(true);

  // Status & Notes form state
  const [orderStatus, setOrderStatus] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Result file upload state
  const [resultFilesToUpload, setResultFilesToUpload] = useState([]);
  const [uploadingResult, setUploadingResult] = useState(false);

  // Fetch full order data
  const loadOrderDetail = useCallback(async () => {
    if (!id || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      // 1. Fetch Order + profile + service
      const { data: orderData, error: orderErr } = await supabase
        .from('orders')
        .select(`
          *,
          profiles (
            id,
            full_name,
            email,
            phone
          ),
          services (
            id,
            name,
            price,
            estimated_time,
            description
          )
        `)
        .eq('id', id)
        .single();

      if (orderErr || !orderData) {
        throw new Error(orderErr?.message || 'Pesanan tidak ditemukan.');
      }

      setOrder(orderData);
      setOrderStatus(orderData.order_status);
      setAdminNotes(orderData.admin_notes || '');

      // 2. Fetch order files
      const { data: filesData } = await supabase
        .from('order_files')
        .select('*')
        .eq('order_id', id)
        .order('created_at', { ascending: true });

      setOrderFiles(filesData || []);

      // 3. Fetch payment
      const { data: payData } = await supabase
        .from('payments')
        .select('*')
        .eq('order_id', id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      setPaymentRecord(payData || null);
    } catch (err) {
      console.error('Error fetching admin order detail:', err);
      toast.error('Gagal memuat pesanan: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    loadOrderDetail();
  }, [loadOrderDetail]);

  // Handler: Download file using signed URL
  const handleDownload = async (bucket, filePath, originalName) => {
    try {
      toast.info('Menyiapkan tautan unduhan berkas...');
      const url = await getPrivateSignedUrl(bucket, filePath, 300);
      window.open(url, '_blank');
    } catch (err) {
      toast.error('Gagal mengunduh file: ' + err.message);
    }
  };

  // Handler: Update Order Status & Notes
  const handleUpdateStatusAndNotes = async (e) => {
    e.preventDefault();
    try {
      setUpdatingStatus(true);
      const { error } = await supabase
        .from('orders')
        .update({
          order_status: orderStatus,
          admin_notes: adminNotes.trim(),
        })
        .eq('id', order.id);

      if (error) throw error;

      toast.success('Status pengerjaan & catatan pesanan berhasil diperbarui!');
      await loadOrderDetail();
    } catch (err) {
      console.error('Error updating status:', err);
      toast.error('Gagal memperbarui status: ' + err.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Handler: Upload Deliverable Result File
  const handleUploadResultFile = async (e) => {
    e.preventDefault();
    if (resultFilesToUpload.length === 0) {
      toast.error('Pilih minimal 1 file hasil pekerjaan untuk diunggah.');
      return;
    }

    try {
      setUploadingResult(true);

      for (const file of resultFilesToUpload) {
        // Upload to bucket 'result-files'
        const uploaded = await uploadResultDeliverableFile(order.id, file);

        // Record into order_files table with file_type = 'result'
        const { error: recordErr } = await supabase.from('order_files').insert({
          order_id: order.id,
          file_name: uploaded.fileName,
          file_path: uploaded.filePath,
          file_size: uploaded.fileSize,
          mime_type: uploaded.mimeType,
          file_type: 'result',
          uploaded_by: user.id,
        });

        if (recordErr) throw recordErr;
      }

      // Automatically offer or suggest updating order status to 'Pesanan Selesai'
      const { error: autoStatusErr } = await supabase
        .from('orders')
        .update({ order_status: 'Pesanan Selesai' })
        .eq('id', order.id);

      if (!autoStatusErr) {
        setOrderStatus('Pesanan Selesai');
      }

      toast.success('Hasil pekerjaan berhasil diunggah! Status diubah menjadi Pesanan Selesai.');
      setResultFilesToUpload([]);
      await loadOrderDetail();
    } catch (err) {
      console.error('Error uploading result file:', err);
      toast.error('Gagal mengunggah hasil pekerjaan: ' + err.message);
    } finally {
      setUploadingResult(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner text="Memuat berkas pesanan..." />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="p-8 text-center text-slate-500">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
        <p className="font-bold">Pesanan tidak ditemukan.</p>
        <Link to="/admin/orders" className="text-xs text-brand-600 underline mt-2 block">
          Kembali ke Manajemen Pesanan
        </Link>
      </div>
    );
  }

  const inputFiles = orderFiles.filter((f) => f.file_type === 'input');
  const resultFiles = orderFiles.filter((f) => f.file_type === 'result');

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition mb-3"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Daftar Pesanan
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-mono">
              Pesanan #{order.order_number}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Dibuat pada {formatDate(order.created_at)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <OrderStatusBadge status={order.order_status} size="md" />
            <PaymentStatusBadge status={order.payment_status} size="md" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column (2 Cols): Customer Input & Deliverables */}
        <div className="lg:col-span-2 space-y-8">
          {/* Customer & Service Info Banner */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-slate-100">
              <div>
                <span className="text-xs font-semibold text-slate-400 block">Layanan</span>
                <span className="text-base font-bold text-slate-900">
                  {order.services?.name}
                </span>
                <span className="text-xs font-extrabold text-brand-700 block mt-0.5">
                  {formatRupiah(order.total_price)}
                </span>
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 block">Konsumen</span>
                <span className="text-base font-bold text-slate-900">
                  {order.profiles?.full_name || 'Konsumen'}
                </span>
                <span className="text-xs text-slate-500 block">{order.profiles?.email}</span>
                {order.profiles?.phone && (
                  <span className="text-xs text-slate-500 block">
                    WA/HP: {order.profiles.phone}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-600">
              <span className="font-medium">
                Metode Pengiriman:{' '}
                <strong className="text-slate-900 uppercase">
                  {order.order_method === 'text' ? 'Ketik Pesanan (Teks)' : 'Unggah File'}
                </strong>
              </span>
            </div>
          </div>

          {/* Customer Input Section (Method 1 or Method 2) */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-brand-600" />
              Bahan &amp; Materi dari Konsumen
            </h3>

            {order.order_method === 'text' ? (
              <div className="space-y-2">
                <p className="text-xs text-slate-500 font-medium">
                  Instruksi yang diketikkan konsumen langsung:
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm whitespace-pre-line leading-relaxed font-sans">
                  {order.instructions}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-500 font-medium">
                  File dokumen yang diunggah oleh konsumen ({inputFiles.length} file):
                </p>
                {inputFiles.length > 0 ? (
                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
                    {inputFiles.map((file) => (
                      <div
                        key={file.id}
                        className="p-3.5 flex items-center justify-between gap-4 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">
                            {file.file_name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {formatFileSize(file.file_size)} • {formatDate(file.created_at)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleDownload('order-files', file.file_path, file.file_name)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 hover:text-brand-600 hover:border-brand-300 font-semibold transition shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Unduh Berkas
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">Belum ada file diunggah.</p>
                )}
              </div>
            )}
          </div>

          {/* Section: Upload Result / Deliverables to Consumer */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  Pengiriman Hasil Pekerjaan ke Konsumen
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Unggah file jadi ke Supabase Storage (hanya bisa diunduh oleh pemilik pesanan ini dan admin).
                </p>
              </div>
            </div>

            {/* List of already uploaded result files */}
            {resultFiles.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-semibold text-emerald-800">
                  Hasil yang sudah dikirim ({resultFiles.length}):
                </span>
                <div className="divide-y divide-emerald-100 rounded-2xl border border-emerald-200 bg-emerald-50/50 overflow-hidden">
                  {resultFiles.map((f) => (
                    <div
                      key={f.id}
                      className="p-3.5 flex items-center justify-between gap-4 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">{f.file_name}</p>
                        <p className="text-[11px] text-slate-500">
                          {formatFileSize(f.file_size)} • {formatDate(f.created_at)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleDownload('result-files', f.file_path, f.file_name)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700 transition shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Unduh
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Upload form for new result file */}
            <form onSubmit={handleUploadResultFile} className="space-y-4 pt-3 border-t border-slate-100">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Pilih File Hasil Pekerjaan dari Laptop / Komputer:
                </label>
                <input
                  type="file"
                  multiple
                  onChange={(e) => setResultFilesToUpload(Array.from(e.target.files || []))}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 transition"
                />
              </div>

              {resultFilesToUpload.length > 0 && (
                <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-600 space-y-1">
                  <span className="font-semibold text-slate-800 block">
                    File siap diunggah ({resultFilesToUpload.length}):
                  </span>
                  {resultFilesToUpload.map((f, i) => (
                    <div key={i} className="flex justify-between">
                      <span className="truncate">{f.name}</span>
                      <span>{formatFileSize(f.size)}</span>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="submit"
                disabled={uploadingResult || resultFilesToUpload.length === 0}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow transition disabled:opacity-50"
              >
                <UploadCloud className="w-4 h-4" />
                {uploadingResult ? 'Mengunggah Hasil...' : 'Unggah & Selesaikan Pesanan'}
              </button>
            </form>
          </div>
        </div>

        {/* Right Column (1 Col): Status Management & Payment Check */}
        <div className="lg:col-span-1 space-y-6">
          {/* Status & Notes Control Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div>
              <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">
                Aksi Administrator
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                Perbarui Status
              </h3>
            </div>

            <form onSubmit={handleUpdateStatusAndNotes} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Status Pengerjaan Pesanan:
                </label>
                <select
                  value={orderStatus}
                  onChange={(e) => setOrderStatus(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  {ORDER_STATUS_LIST.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Catatan untuk Konsumen (Opsional):
                </label>
                <textarea
                  rows={4}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Misal: Pesanan sedang diolah. Revisi bagian bab 3 telah diperbarui."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <button
                type="submit"
                disabled={updatingStatus}
                className="w-full py-2.5 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs shadow transition disabled:opacity-50"
              >
                {updatingStatus ? 'Menyimpan...' : 'Simpan Status & Catatan'}
              </button>
            </form>
          </div>

          {/* Payment Proof Quick Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-brand-600" />
              Bukti Transfer Konsumen
            </h4>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Status Pembayaran:</span>
                <PaymentStatusBadge status={order.payment_status} size="sm" />
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Jumlah Tagihan:</span>
                <span className="font-bold text-slate-900">
                  {formatRupiah(order.total_price)}
                </span>
              </div>

              {paymentRecord?.proof_file_path ? (
                <div className="pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() =>
                      handleDownload(
                        'payment-proofs',
                        paymentRecord.proof_file_path,
                        'bukti_transfer'
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Lihat Bukti Transfer
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-amber-700 italic pt-1">
                  Konsumen belum mengunggah bukti pembayaran.
                </p>
              )}
            </div>

            <Link
              to="/admin/payments"
              className="block text-center text-xs font-semibold text-brand-600 hover:underline"
            >
              Buka Halaman Manajemen Pembayaran &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

