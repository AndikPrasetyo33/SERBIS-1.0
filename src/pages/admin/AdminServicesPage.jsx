// ====================================================================
// SERBIS - ADMIN SERVICES MANAGEMENT
// ====================================================================
import React, { useEffect, useState } from 'react';
import {
  Package,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  Search,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { formatRupiah } from '../../utils/formatters';
import { INITIAL_SERVICES } from '../../lib/constants';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export function AdminServicesPage() {
  const toast = useToast();
  const [services, setServices] = useState(INITIAL_SERVICES);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    price: '',
    estimated_time: '1-2 Hari',
    is_active: true,
  });
  const [saving, setSaving] = useState(false);

  const fetchServices = async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data && data.length > 0) {
        setServices(data);
      }
    } catch (err) {
      console.error('Error fetching admin services:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const openAddModal = () => {
    setEditingService(null);
    setFormData({
      name: '',
      slug: '',
      description: '',
      price: '',
      estimated_time: '1-2 Hari',
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (svc) => {
    setEditingService(svc);
    setFormData({
      name: svc.name,
      slug: svc.slug,
      description: svc.description,
      price: svc.price,
      estimated_time: svc.estimated_time || '1-2 Hari',
      is_active: svc.is_active,
    });
    setIsModalOpen(true);
  };

  const generateSlug = (name) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleNameChange = (e) => {
    const val = e.target.value;
    setFormData((prev) => ({
      ...prev,
      name: val,
      slug: editingService ? prev.slug : generateSlug(val),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.price) {
      toast.error('Harap isi nama dan harga layanan.');
      return;
    }

    try {
      setSaving(true);
      if (!isSupabaseConfigured) {
        throw new Error('Supabase belum dikonfigurasi di file .env');
      }

      const payload = {
        name: formData.name.trim(),
        slug: formData.slug.trim() || generateSlug(formData.name),
        description: formData.description.trim(),
        price: Number(formData.price),
        estimated_time: formData.estimated_time.trim(),
        is_active: formData.is_active,
      };

      if (editingService?.id && !editingService.id.startsWith('s')) {
        // Update existing service in Supabase
        const { error } = await supabase
          .from('services')
          .update(payload)
          .eq('id', editingService.id);

        if (error) throw error;
        toast.success(`Layanan "${payload.name}" berhasil diperbarui!`);
      } else {
        // Insert new service in Supabase
        const { error } = await supabase.from('services').insert(payload);
        if (error) throw error;
        toast.success(`Layanan "${payload.name}" berhasil ditambahkan!`);
      }

      setIsModalOpen(false);
      await fetchServices();
    } catch (err) {
      console.error('Error saving service:', err);
      toast.error('Gagal menyimpan layanan: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Toggle active status
  const handleToggleActive = async (svc) => {
    try {
      if (!isSupabaseConfigured) return;
      const { error } = await supabase
        .from('services')
        .update({ is_active: !svc.is_active })
        .eq('id', svc.id);

      if (error) throw error;
      toast.success(
        `Layanan "${svc.name}" ${!svc.is_active ? 'diaktifkan' : 'dinonaktifkan'}.`
      );
      await fetchServices();
    } catch (err) {
      toast.error('Gagal mengubah status layanan: ' + err.message);
    }
  };

  // Delete service
  const handleDeleteService = async (svc) => {
    if (!window.confirm(`Yakin ingin menghapus layanan "${svc.name}"?`)) return;

    try {
      if (!isSupabaseConfigured) return;
      const { error } = await supabase.from('services').delete().eq('id', svc.id);
      if (error) throw error;
      toast.success(`Layanan "${svc.name}" berhasil dihapus.`);
      await fetchServices();
    } catch (err) {
      toast.error('Gagal menghapus layanan: ' + err.message);
    }
  };

  const filteredServices = services.filter((s) => {
    const q = searchQuery.toLowerCase();
    return s.name.toLowerCase().includes(q) || (s.description && s.description.toLowerCase().includes(q));
  });

  return (
    <div className="space-y-6">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Manajemen Layanan Digital
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Kelola katalog jasa, tarif harga, deskripsi pengerjaan, dan status aktif layanan SERBIS.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs sm:text-sm shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          Tambah Layanan Baru
        </button>
      </div>

      {/* Search & Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari layanan berdasarkan nama..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <div className="text-xs text-slate-500 font-medium">
          Total: <strong>{filteredServices.length}</strong> layanan
        </div>
      </div>

      {/* Services Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <LoadingSpinner text="Memuat daftar layanan..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[11px]">
                <tr>
                  <th className="px-5 py-3.5">Layanan</th>
                  <th className="px-5 py-3.5">Harga</th>
                  <th className="px-5 py-3.5">Estimasi</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredServices.map((svc) => (
                  <tr key={svc.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-5 py-4 max-w-xs">
                      <p className="font-bold text-slate-900">{svc.name}</p>
                      <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                        {svc.description}
                      </p>
                      <span className="text-[10px] font-mono text-slate-400">
                        slug: {svc.slug}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-bold text-brand-700 text-sm whitespace-nowrap">
                      {formatRupiah(svc.price)}
                    </td>
                    <td className="px-5 py-4 text-xs whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {svc.estimated_time || '1-2 Hari'}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <button
                        onClick={() => handleToggleActive(svc)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition ${
                          svc.is_active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                        }`}
                      >
                        {svc.is_active ? (
                          <>
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                            Aktif
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5 text-slate-400" />
                            Nonaktif
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditModal(svc)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-brand-600 hover:bg-slate-100 transition"
                          title="Edit Layanan"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteService(svc)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Hapus Layanan"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Service Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingService ? 'Edit Layanan Digital' : 'Tambah Layanan Baru'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Layanan <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={handleNameChange}
              placeholder="Contoh: Jasa Olah Data SPSS"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Slug URL <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.slug}
              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
              placeholder="jasa-olah-data-spss"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Harga (Rupiah) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                required
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="25000"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Estimasi Pengerjaan
              </label>
              <input
                type="text"
                value={formData.estimated_time}
                onChange={(e) =>
                  setFormData({ ...formData, estimated_time: e.target.value })
                }
                placeholder="1-2 Hari"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Deskripsi Layanan
            </label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Penjelasan detail tentang cakupan pengerjaan jasa..."
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="is_active"
              checked={formData.is_active}
              onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              className="w-4 h-4 text-brand-600 rounded focus:ring-brand-500 border-slate-300"
            />
            <label htmlFor="is_active" className="text-xs font-semibold text-slate-700">
              Tampilkan layanan di website (Status Aktif)
            </label>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs transition disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan Layanan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

