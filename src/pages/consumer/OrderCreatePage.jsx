// ====================================================================
// SERBIS - ORDER CREATE PAGE (FITUR UTAMA SISTEM PEMESANAN)
// ====================================================================
import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { INITIAL_SERVICES, ORDER_METHODS } from '../../lib/constants';
import { formatRupiah, generateOrderNumber } from '../../utils/formatters';
import { uploadOrderInputFile } from '../../utils/storage';
import { DragDropUploader } from '../../components/upload/DragDropUploader';
import { Modal } from '../../components/common/Modal';

export function OrderCreatePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [services, setServices] = useState(INITIAL_SERVICES);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  // STRICTLY ONLY TWO METHODS: 'text' or 'file'
  const [orderMethod, setOrderMethod] = useState(ORDER_METHODS.TEXT);
  const [instructions, setInstructions] = useState('');
  const [files, setFiles] = useState([]);

  const [loadingServices, setLoadingServices] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [formError, setFormError] = useState('');

  // 1. Fetch available services from Supabase
  useEffect(() => {
    async function fetchServices() {
      if (!isSupabaseConfigured) return;

      try {
        setLoadingServices(true);
        const { data, error } = await supabase
          .from('services')
          .select('*')
          .eq('is_active', true)
          .order('name');

        if (!error && data && data.length > 0) {
          setServices(data);
        }
      } catch (err) {
        console.error('Error fetching services:', err);
      } finally {
        setLoadingServices(false);
      }
    }

    fetchServices();
  }, []);

  // 2. Select initial service from URL query param if present
  useEffect(() => {
    const serviceParam = searchParams.get('service');
    if (serviceParam && services.length > 0) {
      const found = services.find(
        (s) => s.slug === serviceParam || s.id === serviceParam
      );
      if (found) {
        setSelectedServiceId(found.id);
      } else {
        setSelectedServiceId(services[0].id);
      }
    } else if (services.length > 0 && !selectedServiceId) {
      setSelectedServiceId(services[0].id);
    }
  }, [searchParams, services, selectedServiceId]);

  const activeService = services.find((s) => s.id === selectedServiceId) || services[0];

  // Validate form before opening confirmation modal
  const handleProceedConfirm = (e) => {
    e.preventDefault();
    setFormError('');

    if (!activeService) {
      setFormError('Harap pilih salah satu layanan digital.');
      return;
    }

    // Method 1: Ketik Pesanan Validation
    if (orderMethod === ORDER_METHODS.TEXT) {
      if (!instructions.trim()) {
        setFormError('Harap tuliskan instruksi pesanan Anda pada kolom yang disediakan.');
        return;
      }
      if (instructions.trim().length < 10) {
        setFormError('Instruksi pesanan terlalu singkat. Berikan penjelasan kebutuhan minimal 10 karakter.');
        return;
      }
    }

    // Method 2: Unggah File Validation
    if (orderMethod === ORDER_METHODS.FILE) {
      if (files.length === 0) {
        setFormError('Harap unggah minimal 1 (satu) file materi atau dokumen pesanan.');
        return;
      }
    }

    setShowConfirmModal(true);
  };

  // Submit order to Supabase
  const handleFinalSubmit = async () => {
    setShowConfirmModal(false);
    setFormError('');

    if (!user) {
      toast.error('Sesi Anda berakhir. Silakan login kembali.');
      navigate('/login');
      return;
    }

    if (!isSupabaseConfigured) {
      toast.error('Supabase belum dikonfigurasi. Hubungkan kredensial di file .env.');
      return;
    }

    setSubmitting(true);
    setUploadProgress(0);

    try {
      const orderNumber = generateOrderNumber();

      // Step A: Insert into orders table
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          user_id: user.id,
          service_id: activeService.id,
          order_method: orderMethod,
          instructions: orderMethod === ORDER_METHODS.TEXT ? instructions.trim() : null,
          total_price: activeService.price,
          payment_status: 'Menunggu Pembayaran',
          order_status: 'Menunggu Pembayaran',
        })
        .select()
        .single();

      if (orderError) {
        throw new Error(`Gagal menyimpan pesanan: ${orderError.message}`);
      }

      const createdOrderId = orderData.id;

      // Step B: If orderMethod is 'file', upload files to Supabase Storage bucket 'order-files'
      if (orderMethod === ORDER_METHODS.FILE && files.length > 0) {
        const totalFiles = files.length;
        for (let i = 0; i < totalFiles; i++) {
          const file = files[i];
          const uploadRes = await uploadOrderInputFile(createdOrderId, user.id, file);

          // Insert record to order_files table
          const { error: fileRecordError } = await supabase.from('order_files').insert({
            order_id: createdOrderId,
            file_name: uploadRes.fileName,
            file_path: uploadRes.filePath,
            file_size: uploadRes.fileSize,
            mime_type: uploadRes.mimeType,
            file_type: 'input',
            uploaded_by: user.id,
          });

          if (fileRecordError) {
            console.error('Error recording order file:', fileRecordError);
          }

          setUploadProgress(Math.round(((i + 1) / totalFiles) * 100));
        }
      }

      toast.success(`Pesanan ${orderNumber} berhasil dibuat!`);
      // Redirect to Order Detail Page for payment instruction
      navigate(`/order/${createdOrderId}`);
    } catch (err) {
      console.error('Order submission error:', err);
      setFormError(err.message || 'Terjadi kesalahan saat memproses pesanan.');
      toast.error('Gagal mengirim pesanan: ' + (err.message || 'Error'));
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8">
      {/* Header */}
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
          Formulir Pemesanan Layanan
        </span>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
          Buat Pesanan Digital Baru
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Pilih layanan, tentukan metode pengiriman detail, dan kirimkan pesanan Anda untuk segera diproses admin.
        </p>
      </div>

      {/* Error Alert */}
      {formError && (
        <div className="mb-6 flex items-start gap-2.5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-500" />
          <div className="flex-1 font-medium">{formError}</div>
        </div>
      )}

      <form onSubmit={handleProceedConfirm} className="space-y-8">
        {/* Step 1: Select Service */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <span className="w-7 h-7 rounded-full bg-brand-600 text-white font-bold text-xs flex items-center justify-center">
              1
            </span>
            <h2 className="text-lg font-bold text-slate-900">Pilih Layanan Digital</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Jenis Layanan
            </label>
            <select
              value={selectedServiceId}
              onChange={(e) => setSelectedServiceId(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition"
            >
              {services.map((svc) => (
                <option key={svc.id} value={svc.id}>
                  {svc.name} — {formatRupiah(svc.price)}
                </option>
              ))}
            </select>
          </div>

          {/* Active Service Card Preview */}
          {activeService && (
            <div className="p-4 rounded-2xl bg-brand-50/70 border border-brand-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h4 className="font-bold text-brand-950 text-base">{activeService.name}</h4>
                <p className="text-xs text-brand-800/80 mt-0.5 line-clamp-2">
                  {activeService.description}
                </p>
                <div className="flex items-center gap-3 mt-2 text-xs text-brand-700 font-medium">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Estimasi: {activeService.estimated_time || '1-2 Hari'}
                  </span>
                </div>
              </div>

              <div className="text-right sm:border-l sm:border-brand-200/80 sm:pl-6 shrink-0">
                <span className="text-[11px] font-semibold text-brand-600 uppercase tracking-wider block">
                  Harga Layanan
                </span>
                <span className="text-2xl font-extrabold text-brand-900">
                  {formatRupiah(activeService.price)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Step 2: Choose Delivery Method (STRICTLY TWO OPTIONS ONLY) */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <span className="w-7 h-7 rounded-full bg-brand-600 text-white font-bold text-xs flex items-center justify-center">
              2
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Pilih Metode Pengiriman Pesanan
              </h2>
              <p className="text-xs text-slate-400">
                Pilih salah satu dari 2 metode di bawah untuk menyampaikan detail pekerjaan.
              </p>
            </div>
          </div>

          {/* 2-Option Radio Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Option 1: Ketik Pesanan */}
            <div
              onClick={() => setOrderMethod(ORDER_METHODS.TEXT)}
              className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${
                orderMethod === ORDER_METHODS.TEXT
                  ? 'border-brand-600 bg-brand-50/50 shadow-sm ring-2 ring-brand-100'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    orderMethod === ORDER_METHODS.TEXT
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <FileText className="w-5 h-5" />
                </div>
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    orderMethod === ORDER_METHODS.TEXT
                      ? 'border-brand-600 bg-brand-600'
                      : 'border-slate-300'
                  }`}
                >
                  {orderMethod === ORDER_METHODS.TEXT && (
                    <div className="w-2 h-2 rounded-full bg-white" />
                  )}
                </div>
              </div>
              <h3 className="font-bold text-slate-900 text-base mb-1">
                Metode 1: Ketik Pesanan
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Tuliskan instruksi, draft teks, atau detail kebutuhan pekerjaan langsung pada kolom formulir website.
              </p>
            </div>

            {/* Option 2: Unggah File dari Perangkat */}
            <div
              onClick={() => setOrderMethod(ORDER_METHODS.FILE)}
              className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${
                orderMethod === ORDER_METHODS.FILE
                  ? 'border-brand-600 bg-brand-50/50 shadow-sm ring-2 ring-brand-100'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    orderMethod === ORDER_METHODS.FILE
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    orderMethod === ORDER_METHODS.FILE
                      ? 'border-brand-600 bg-brand-600'
                      : 'border-slate-300'
                  }`}
                >
                  {orderMethod === ORDER_METHODS.FILE && (
                    <div className="w-2 h-2 rounded-full bg-white" />
                  )}
                </div>
              </div>
              <h3 className="font-bold text-slate-900 text-base mb-1">
                Metode 2: Unggah File
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Seret dan lepaskan file dokumen mentah, gambar, atau materi kerja Anda langsung dari perangkat (Word, Excel, PDF, ZIP).
              </p>
            </div>
          </div>

          {/* Conditional Input Section based on Selected Method */}
          <div className="pt-4 border-t border-slate-100">
            {orderMethod === ORDER_METHODS.TEXT ? (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-800">
                  Instruksi &amp; Detail Kebutuhan Pesanan <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={6}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Tuliskan instruksi lengkap untuk admin SERBIS di sini...&#10;&#10;Contoh:&#10;- Tolong ketikkan naskah makalah 10 halaman dengan format margin 4-4-3-3 font Times New Roman 12 pt.&#10;- Sertakan daftar pustaka model APA style.&#10;- Judul materi: Dampak Kecerdasan Buatan bagi Produktivitas Mahasiswa."
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition"
                />
                <p className="text-xs text-slate-400">
                  * Pada metode ini, Anda tidak perlu mengunggah dokumen fisik/file. Cukup jelaskan kebutuhan Anda secara tertulis.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-slate-800">
                  Unggah File Materi / Dokumen Pesanan <span className="text-rose-500">*</span>
                </label>
                <DragDropUploader
                  files={files}
                  onFilesChange={setFiles}
                  uploadProgress={uploadProgress}
                  disabled={submitting}
                />
                <p className="text-xs text-slate-400">
                  * Pada metode ini, Anda tidak perlu menuliskan deskripsi teks panjang. Cukup unggah berkas materi dari laptop atau ponsel Anda.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Step 3: Review & Submit */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
              Ringkasan Pembayaran
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-3xl font-extrabold text-brand-700">
                {formatRupiah(activeService?.price || 0)}
              </span>
              <span className="text-xs text-slate-400 font-medium">
                (Metode Pembayaran Manual)
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Setelah dikirim, Anda dapat melakukan pembayaran via Transfer Bank atau E-Wallet.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-lg shadow-brand-600/30 transition transform hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed shrink-0"
          >
            {submitting ? 'Memproses Pesanan...' : 'Kirim Pesanan Sekarang'}
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      </form>

      {/* Confirmation Modal */}
      <Modal
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        title="Konfirmasi Pengiriman Pesanan"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            Pastikan seluruh rincian pesanan yang Anda masukkan sudah benar sebelum dikirimkan ke sistem:
          </p>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Layanan:</span>
              <span className="font-bold text-slate-900">{activeService?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Total Harga:</span>
              <span className="font-bold text-brand-700 text-sm">
                {formatRupiah(activeService?.price || 0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Metode Pengiriman:</span>
              <span className="font-semibold text-slate-800">
                {orderMethod === ORDER_METHODS.TEXT
                  ? 'Ketik Pesanan (Teks)'
                  : `Unggah File (${files.length} file)`}
              </span>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowConfirmModal(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
            >
              Periksa Kembali
            </button>
            <button
              type="button"
              onClick={handleFinalSubmit}
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition shadow-sm"
            >
              Ya, Kirim Pesanan
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

