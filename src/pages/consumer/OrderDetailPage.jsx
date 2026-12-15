// ====================================================================
// SERBIS - CONSUMER ORDER DETAIL PAGE
// ====================================================================
import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  UploadCloud,
  CreditCard,
  Download,
  Star,
  ExternalLink,
  MessageSquare,
  ShieldCheck,
  Send,
  Building,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { formatRupiah, formatDate, formatFileSize } from '../../utils/formatters';
import { uploadPaymentProofFile, getPrivateSignedUrl } from '../../utils/storage';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [order, setOrder] = useState(null);
  const [orderFiles, setOrderFiles] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [paymentRecord, setPaymentRecord] = useState(null);
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(true);

  // Payment proof upload states
  const [proofFile, setProofFile] = useState(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);

  // Review states
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Load all order information
  const loadOrderDetails = useCallback(async () => {
    if (!id || !user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      // 1. Fetch Order with service details
      const { data: orderData, error: orderErr } = await supabase
        .from('orders')
        .select(`
          *,
          services (
            id,
            name,
            slug,
            description,
            estimated_time
          )
        `)
        .eq('id', id)
        .eq('user_id', user.id)
        .single();

      if (orderErr || !orderData) {
        throw new Error(orderErr?.message || 'Pesanan tidak ditemukan.');
      }
      setOrder(orderData);

      // 2. Fetch Order Files (both input and result)
      const { data: filesData } = await supabase
        .from('order_files')
        .select('*')
        .eq('order_id', id)
        .order('created_at', { ascending: true });

      setOrderFiles(filesData || []);

      // 3. Fetch active payment methods
      const { data: payMethods } = await supabase
        .from('payment_methods')
        .select('*')
        .eq('is_active', true);

      setPaymentMethods(payMethods || []);
      if (payMethods && payMethods.length > 0) {
        setSelectedPaymentMethod(payMethods[0].bank_name);
      }

      // 4. Fetch latest payment submission if any
      const { data: payData } = await supabase
        .from('payments')
        .select('*')
        .eq('order_id', id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      setPaymentRecord(payData || null);

      // 5. Fetch existing review if finished
      const { data: revData } = await supabase
        .from('reviews')
        .select('*')
        .eq('order_id', id)
        .maybeSingle();

      setReview(revData || null);
    } catch (err) {
      console.error('Error fetching order details:', err);
      toast.error('Gagal memuat detail pesanan: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [id, user, toast]);

  useEffect(() => {
    loadOrderDetails();
  }, [loadOrderDetails]);

  // Handler: Download file using signed URL
  const handleDownloadFile = async (bucket, filePath, originalName) => {
    try {
      toast.info('Menyiapkan tautan unduhan aman...');
      const signedUrl = await getPrivateSignedUrl(bucket, filePath, 300);
      window.open(signedUrl, '_blank');
    } catch (err) {
      toast.error('Gagal mengunduh file: ' + err.message);
    }
  };

  // Handler: Upload payment proof
  const handleUploadPaymentProof = async (e) => {
    e.preventDefault();
    if (!proofFile) {
      toast.error('Harap pilih file bukti transfer Anda.');
      return;
    }

    try {
      setUploadingProof(true);
      // 1. Upload file to 'payment-proofs' bucket
      const uploadedPath = await uploadPaymentProofFile(order.id, user.id, proofFile);

      // 2. Insert record into payments table
      const { error: payErr } = await supabase.from('payments').insert({
        order_id: order.id,
        user_id: user.id,
        amount: order.total_price,
        payment_method: selectedPaymentMethod || 'Transfer Bank / E-Wallet',
        proof_file_path: uploadedPath,
        payment_status: 'Menunggu Verifikasi',
      });

      if (payErr) throw payErr;

      // 3. Update orders payment_status & order_status to 'Menunggu Verifikasi'
      const { error: updateOrderErr } = await supabase
        .from('orders')
        .update({
          payment_status: 'Menunggu Verifikasi',
          order_status: 'Menunggu Verifikasi',
        })
        .eq('id', order.id);

      if (updateOrderErr) throw updateOrderErr;

      toast.success('Bukti pembayaran berhasil diunggah! Menunggu verifikasi admin.');
      setProofFile(null);
      await loadOrderDetails();
    } catch (err) {
      console.error('Error uploading proof:', err);
      toast.error('Gagal mengunggah bukti pembayaran: ' + err.message);
    } finally {
      setUploadingProof(false);
    }
  };

  // Handler: Submit review
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      toast.error('Tuliskan sedikit komentar ulasan Anda.');
      return;
    }

    try {
      setSubmittingReview(true);
      const { error: revErr } = await supabase.from('reviews').insert({
        order_id: order.id,
        user_id: user.id,
        rating,
        comment: reviewComment.trim(),
      });

      if (revErr) throw revErr;

      toast.success('Terima kasih! Ulasan Anda berhasil disimpan.');
      await loadOrderDetails();
    } catch (err) {
      console.error('Error submitting review:', err);
      toast.error('Gagal menyimpan ulasan: ' + err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner text="Memuat detail pesanan..." />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-xl font-bold text-slate-800">Pesanan Tidak Ditemukan</h2>
        <p className="text-xs text-slate-500">
          Pesanan ini mungkin telah dihapus atau Anda tidak memiliki izin untuk melihatnya.
        </p>
        <Link
          to="/dashboard/orders"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold hover:bg-brand-700 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Riwayat
        </Link>
      </div>
    );
  }

  const inputFiles = orderFiles.filter((f) => f.file_type === 'input');
  const resultFiles = orderFiles.filter((f) => f.file_type === 'result');

  const canUploadPayment =
    order.payment_status === 'Menunggu Pembayaran' ||
    order.payment_status === 'Pembayaran Ditolak';

  const isCompleted = order.order_status === 'Pesanan Selesai';

  return (
    <div className="max-w-5xl mx-auto py-8 space-y-8">
      {/* Top Header & Breadcrumb */}
      <div>
        <Link
          to="/dashboard/orders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-600 transition mb-3"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Riwayat Pesanan
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-mono">
                {order.order_number}
              </h1>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Dipesan pada {formatDate(order.created_at)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <OrderStatusBadge status={order.order_status} size="md" />
            <PaymentStatusBadge status={order.payment_status} size="md" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Order Information & Deliverables */}
        <div className="lg:col-span-2 space-y-8">
          {/* Service & Pricing Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">
                  Layanan yang Dipesan
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">
                  {order.services?.name || 'Layanan Digital'}
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md">
                  {order.services?.description}
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-400 block font-medium">Total Harga</span>
                <span className="text-2xl font-extrabold text-brand-700">
                  {formatRupiah(order.total_price)}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-brand-600" />
                Estimasi: {order.services?.estimated_time || '1-2 Hari'}
              </span>
              <span>•</span>
              <span className="capitalize">
                Metode Pengiriman:{' '}
                <strong>
                  {order.order_method === 'text' ? 'Ketik Pesanan' : 'Unggah File'}
                </strong>
              </span>
            </div>
          </div>

          {/* Section: Customer Input (Method 1 or Method 2) */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-brand-600" />
              Detail Dokumen / Instruksi Anda
            </h3>

            {order.order_method === 'text' ? (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm whitespace-pre-line leading-relaxed">
                {order.instructions || 'Tidak ada catatan tertulis.'}
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-500">
                  Berikut adalah file yang Anda unggah saat melakukan pemesanan:
                </p>
                {inputFiles.length > 0 ? (
                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
                    {inputFiles.map((f) => (
                      <div
                        key={f.id}
                        className="p-3.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 truncate">{f.file_name}</p>
                          <p className="text-[11px] text-slate-400">
                            {formatFileSize(f.file_size)} • {formatDate(f.created_at)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadFile('order-files', f.file_path, f.file_name)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-semibold text-slate-700 hover:text-brand-600 hover:border-brand-300 transition shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Unduh
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">Tidak ada file yang dilampirkan.</p>
                )}
              </div>
            )}
          </div>

          {/* Section: Admin Deliverables (File Hasil Pekerjaan) */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                Hasil Pekerjaan dari Admin
              </h3>
              {resultFiles.length > 0 && (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  {resultFiles.length} File Tersedia
                </span>
              )}
            </div>

            {resultFiles.length > 0 ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600">
                  Pekerjaan Anda telah selesai dikerjakan! Klik tombol unduh di bawah ini untuk mengunduh hasil pekerjaan ke perangkat Anda:
                </p>
                <div className="divide-y divide-emerald-100 rounded-2xl border border-emerald-200 bg-emerald-50/40 overflow-hidden">
                  {resultFiles.map((file) => (
                    <div
                      key={file.id}
                      className="p-4 flex items-center justify-between gap-4 text-xs sm:text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">{file.file_name}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Ukuran: {formatFileSize(file.file_size)} • Diunggah: {formatDate(file.created_at)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleDownloadFile('result-files', file.file_path, file.file_name)
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition shrink-0"
                      >
                        <Download className="w-4 h-4" />
                        Unduh Hasil
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center">
                <Clock className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">Hasil Belum Tersedia</p>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                  Admin sedang memproses pesanan Anda. File hasil pekerjaan akan ditampilkan di sini segera setelah selesai.
                </p>
              </div>
            )}
          </div>

          {/* Admin Notes if present */}
          {order.admin_notes && (
            <div className="p-5 rounded-2xl bg-blue-50/80 border border-blue-200 text-xs sm:text-sm space-y-1">
              <h4 className="font-bold text-blue-900 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-blue-600" />
                Catatan dari Admin:
              </h4>
              <p className="text-blue-800 whitespace-pre-line leading-relaxed">
                {order.admin_notes}
              </p>
            </div>
          )}

          {/* Section: Customer Review (Allowed once order is completed) */}
          {isCompleted && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm space-y-5">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500" />
                Ulasan &amp; Rating Layanan
              </h3>

              {review ? (
                <div className="p-5 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-2">
                  <div className="flex items-center gap-1 text-amber-500">
                    {[...Array(review.rating || 5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                    <span className="text-xs font-bold text-amber-800 ml-2">
                      ({review.rating} dari 5 Bintang)
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 italic">"{review.comment}"</p>
                  <p className="text-[10px] text-slate-400">
                    Diulas pada {formatDate(review.created_at)}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmitReview} className="space-y-4">
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Bagaimana pengalaman Anda menggunakan layanan SERBIS? Berikan penilaian dan saran Anda untuk membantu kami menjadi lebih baik:
                  </p>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-2">
                      Pilih Rating Bintang:
                    </label>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className="p-1 hover:scale-110 transition"
                        >
                          <Star
                            className={`w-7 h-7 ${
                              star <= rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="text-xs font-bold text-slate-700 ml-2">
                        {rating} Bintang
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Komentar / Pengalaman Anda:
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Contoh: Pengerjaan sangat cepat, format rapi sekali, dan admin komunikatif. Terima kasih banyak!"
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-sm transition disabled:opacity-60"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {submittingReview ? 'Mengirim...' : 'Kirim Ulasan'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Payment Instructions & Proof Upload */}
        <div className="lg:col-span-1 space-y-6">
          {/* Manual Payment Instruction Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5 sticky top-24">
            <div>
              <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">
                Pembayaran Manual
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                Instruksi Transfer
              </h3>
            </div>

            {/* Rekening Info */}
            <div className="space-y-3">
              <p className="text-xs text-slate-500 leading-relaxed">
                Silakan transfer tepat sebesar{' '}
                <strong className="text-brand-700 font-extrabold text-sm block">
                  {formatRupiah(order.total_price)}
                </strong>
                ke salah satu rekening / e-wallet resmi berikut:
              </p>

              <div className="space-y-2">
                {paymentMethods.map((pm) => (
                  <div
                    key={pm.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-bold text-slate-900">
                      <span className="flex items-center gap-1.5">
                        {pm.payment_type === 'bank' ? (
                          <Building className="w-3.5 h-3.5 text-brand-600" />
                        ) : (
                          <Smartphone className="w-3.5 h-3.5 text-brand-600" />
                        )}
                        {pm.bank_name}
                      </span>
                    </div>
                    <div className="font-mono font-extrabold text-brand-700 text-sm tracking-wide select-all">
                      {pm.account_number}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      a.n. {pm.account_name}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Payment Upload Form or Current Payment Status */}
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Bukti Pembayaran
              </h4>

              {canUploadPayment ? (
                <form onSubmit={handleUploadPaymentProof} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Metode yang Digunakan:
                    </label>
                    <select
                      value={selectedPaymentMethod}
                      onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      {paymentMethods.map((pm) => (
                        <option key={pm.id} value={pm.bank_name}>
                          {pm.bank_name}
                        </option>
                      ))}
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Pilih Foto / Screenshot Bukti:
                    </label>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,application/pdf"
                      onChange={(e) => setProofFile(e.target.files[0] || null)}
                      className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">
                      Format: JPG, PNG, atau PDF. Maks 10MB.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={uploadingProof || !proofFile}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow transition disabled:opacity-50"
                  >
                    <UploadCloud className="w-4 h-4" />
                    {uploadingProof ? 'Mengunggah Bukti...' : 'Unggah Bukti Transfer'}
                  </button>
                </form>
              ) : (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Status Verifikasi:</span>
                    <PaymentStatusBadge status={order.payment_status} size="sm" />
                  </div>
                  {paymentRecord?.proof_file_path && (
                    <div className="pt-2 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() =>
                          handleDownloadFile(
                            'payment-proofs',
                            paymentRecord.proof_file_path,
                            'bukti_transfer'
                          )
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Lihat Bukti yang Anda Unggah
                      </button>
                    </div>
                  )}
                  {order.payment_status === 'Menunggu Verifikasi' && (
                    <p className="text-[11px] text-slate-500 leading-normal">
                      Bukti Anda sedang dicek oleh Admin SERBIS. Kami akan segera memperbarui status pengerjaan pesanan Anda.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

