// ====================================================================
// SERBIS - ADMIN USERS MANAGEMENT (WITH CONSUMER BLOCK / UNBLOCK)
// ====================================================================
import React, { useEffect, useState } from 'react';
import {
  Search,
  Shield,
  ShieldBan,
  ShieldCheck,
  Ban,
  Unlock,
  AlertTriangle,
  Copy,
  Check,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';

const BLOCK_MIGRATION_SQL = `ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS blocked_reason TEXT,
  ADD COLUMN IF NOT EXISTS blocked_at TIMESTAMPTZ;`;

export function AdminUsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL | ACTIVE | BLOCKED

  // Block / Unblock modal state
  const [targetUser, setTargetUser] = useState(null);
  const [blockReason, setBlockReason] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [needsMigration, setNeedsMigration] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const fetchUsers = async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          *,
          orders (
            id
          )
        `)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching users:', error);
        toast.error('Gagal memuat daftar pengguna: ' + error.message);
        return;
      }

      const rows = data || [];
      if (rows.length > 0 && !Object.prototype.hasOwnProperty.call(rows[0], 'is_blocked')) {
        setNeedsMigration(true);
      } else {
        setNeedsMigration(false);
      }
      setUsers(rows);
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleBlock = async (userRecord, shouldBlock, reasonText = '') => {
    if (!userRecord || userRecord.role === 'admin') return;

    try {
      setProcessingId(userRecord.id);
      const payload = shouldBlock
        ? {
            is_blocked: true,
            blocked_reason: reasonText.trim() || 'Pelanggaran ketentuan layanan SERBIS',
            blocked_at: new Date().toISOString(),
          }
        : {
            is_blocked: false,
            blocked_reason: null,
            blocked_at: null,
          };

      const { data, error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', userRecord.id)
        .select()
        .single();

      if (error) {
        if (
          error.message?.includes('is_blocked') ||
          error.message?.includes('blocked_reason') ||
          error.message?.includes('column')
        ) {
          setNeedsMigration(true);
          throw new Error(
            'Kolom pemblokiran belum ada di database Supabase. Jalankan skrip migrasi yang tampil di atas.'
          );
        }
        throw error;
      }

      setUsers((prev) =>
        prev.map((u) => (u.id === userRecord.id ? { ...u, ...data } : u))
      );

      toast.success(
        shouldBlock
          ? `Akun ${userRecord.full_name || userRecord.email} berhasil diblokir.`
          : `Blokir akun ${userRecord.full_name || userRecord.email} berhasil dibuka.`
      );
      setTargetUser(null);
      setBlockReason('');
    } catch (err) {
      console.error('Error updating block status:', err);
      toast.error(err.message || 'Gagal memperbarui status blokir pengguna.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(BLOCK_MIGRATION_SQL);
      setCopiedSql(true);
      toast.success('SQL migrasi berhasil disalin!');
      setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      toast.error('Gagal menyalin otomatis, silakan salin manual.');
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      (u.full_name && u.full_name.toLowerCase().includes(q)) ||
      (u.email && u.email.toLowerCase().includes(q)) ||
      (u.phone && u.phone.includes(q));

    if (!matchesSearch) return false;
    if (statusFilter === 'BLOCKED') return Boolean(u.is_blocked);
    if (statusFilter === 'ACTIVE') return !u.is_blocked;
    return true;
  });

  const blockedCount = users.filter((u) => Boolean(u.is_blocked)).length;
  const activeConsumerCount = users.filter((u) => u.role !== 'admin' && !u.is_blocked).length;

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Manajemen Pengguna
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Kelola daftar pengguna, pantau aktivitas, serta blokir atau buka blokir akun konsumen bermasalah.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
            Aktif: {activeConsumerCount}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold">
            Diblokir: {blockedCount}
          </span>
        </div>
      </div>

      {/* Missing column migration banner (only shown if DB migration not yet applied) */}
      {needsMigration && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1 flex-1">
              <h3 className="text-sm font-bold text-amber-900">
                Aktivasi Kolom Blokir di Database Supabase
              </h3>
              <p className="text-xs text-amber-800 leading-relaxed">
                Database Anda belum memiliki kolom <code>is_blocked</code>. Salin dan jalankan perintah SQL berikut di{' '}
                <strong>Supabase Dashboard → SQL Editor</strong> (atau jalankan file{' '}
                <code>supabase/migration_block_users.sql</code>):
              </p>
            </div>
          </div>
          <div className="relative bg-slate-900 text-slate-100 rounded-xl p-3.5 text-xs font-mono overflow-x-auto">
            <pre>{BLOCK_MIGRATION_SQL}</pre>
            <button
              type="button"
              onClick={handleCopySql}
              className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-[11px] font-sans font-semibold transition"
            >
              {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedSql ? 'Tersalin' : 'Salin SQL'}
            </button>
          </div>
        </div>
      )}

      {/* Search Bar & Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari berdasarkan nama, email, no. HP..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'ALL', label: `Semua (${users.length})` },
            { id: 'ACTIVE', label: 'Aktif' },
            { id: 'BLOCKED', label: `Diblokir (${blockedCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                statusFilter === tab.id
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Users List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <LoadingSpinner text="Memuat daftar pengguna..." />
        ) : filteredUsers.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-slate-400">
            Tidak ada pengguna yang sesuai dengan pencarian atau filter.
          </div>
        ) : (
          <>
            {/* Mobile / Tablet Card View (always shows Block / Unblock button without horizontal scroll) */}
            <div className="lg:hidden divide-y divide-slate-100">
              {filteredUsers.map((u) => {
                const isUserAdmin = u.role === 'admin';
                const isUserBlocked = Boolean(u.is_blocked);
                const isBusy = processingId === u.id;

                return (
                  <div
                    key={u.id}
                    className={`p-4 space-y-3 ${isUserBlocked ? 'bg-rose-50/40' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-full font-bold flex items-center justify-center text-xs overflow-hidden shrink-0 ${
                            isUserBlocked
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-brand-100 text-brand-700'
                          }`}
                        >
                          {u.avatar_url ? (
                            <img
                              src={u.avatar_url}
                              alt={u.full_name || 'Avatar'}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            u.full_name?.[0]?.toUpperCase() || 'U'
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {u.full_name || 'Tanpa Nama'}
                          </p>
                          <p className="text-xs text-slate-500 truncate">{u.email}</p>
                          <p className="text-[11px] text-slate-400">
                            {u.phone || 'No. HP belum diisi'} • {u.orders?.length || 0} pesanan
                          </p>
                        </div>
                      </div>

                      {isUserBlocked ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 border border-rose-200 shrink-0">
                          <ShieldBan className="w-3 h-3" />
                          Diblokir
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                          <ShieldCheck className="w-3 h-3" />
                          Aktif
                        </span>
                      )}
                    </div>

                    {isUserBlocked && u.blocked_reason && (
                      <p className="text-[11px] text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-3 py-1.5">
                        Alasan: {u.blocked_reason}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          isUserAdmin
                            ? 'bg-navy-900 text-white'
                            : 'bg-brand-50 text-brand-700 border border-brand-200'
                        }`}
                      >
                        {isUserAdmin && <Shield className="w-3 h-3 text-brand-400" />}
                        {u.role || 'consumer'}
                      </span>

                      {isUserAdmin ? (
                        <span className="text-[11px] font-semibold text-slate-400">
                          Dilindungi
                        </span>
                      ) : isUserBlocked ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleBlock(u, false)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition disabled:opacity-60"
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          {isBusy ? 'Membuka...' : 'Buka Blokir'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setTargetUser(u);
                            setBlockReason('');
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 text-xs font-bold transition disabled:opacity-60"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          Blokir
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Compact 5-Column Table (fits cleanly without horizontal overflow) */}
            <div className="hidden lg:block">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[11px]">
                  <tr>
                    <th className="px-4 py-3.5">Pengguna</th>
                    <th className="px-4 py-3.5">Email &amp; Kontak</th>
                    <th className="px-4 py-3.5">Peran &amp; Pesanan</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredUsers.map((u) => {
                    const isUserAdmin = u.role === 'admin';
                    const isUserBlocked = Boolean(u.is_blocked);
                    const isBusy = processingId === u.id;

                    return (
                      <tr
                        key={u.id}
                        className={`transition ${
                          isUserBlocked ? 'bg-rose-50/35 hover:bg-rose-50/60' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="px-4 py-3.5 font-semibold text-slate-900">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-8 h-8 rounded-full font-bold flex items-center justify-center text-xs overflow-hidden shrink-0 ${
                                isUserBlocked
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-brand-100 text-brand-700'
                              }`}
                            >
                              {u.avatar_url ? (
                                <img
                                  src={u.avatar_url}
                                  alt={u.full_name || 'Avatar'}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                u.full_name?.[0]?.toUpperCase() || 'U'
                              )}
                            </div>
                            <div className="min-w-0">
                              <span className="block truncate max-w-[160px]">
                                {u.full_name || 'Tanpa Nama'}
                              </span>
                              <span className="block text-[10px] font-normal text-slate-400">
                                Gabung {formatDate(u.created_at, false)}
                              </span>
                              {isUserBlocked && u.blocked_reason && (
                                <span
                                  className="block text-[10px] font-normal text-rose-600 truncate max-w-[170px]"
                                  title={u.blocked_reason}
                                >
                                  Alasan: {u.blocked_reason}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="block text-slate-700 font-medium truncate max-w-[190px]">
                            {u.email}
                          </span>
                          <span className="block text-[11px] text-slate-400">
                            {u.phone || 'No. HP belum diisi'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              isUserAdmin
                                ? 'bg-navy-900 text-white'
                                : 'bg-brand-50 text-brand-700 border border-brand-200'
                            }`}
                          >
                            {isUserAdmin && <Shield className="w-3 h-3 text-brand-400" />}
                            {u.role || 'consumer'}
                          </span>
                          <span className="block text-[11px] font-semibold text-slate-500 mt-1">
                            {u.orders?.length || 0} pesanan
                          </span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {isUserBlocked ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                              <ShieldBan className="w-3 h-3" />
                              Diblokir
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <ShieldCheck className="w-3 h-3" />
                              Aktif
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          {isUserAdmin ? (
                            <span className="text-[11px] font-semibold text-slate-400">
                              Dilindungi
                            </span>
                          ) : isUserBlocked ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleBlock(u, false)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition disabled:opacity-60"
                            >
                              <Unlock className="w-3.5 h-3.5" />
                              {isBusy ? 'Membuka...' : 'Buka Blokir'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setTargetUser(u);
                                setBlockReason('');
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 text-xs font-bold transition disabled:opacity-60"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              Blokir
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Block Confirmation Modal with Reason */}
      <Modal
        isOpen={Boolean(targetUser)}
        onClose={() => {
          if (!processingId) {
            setTargetUser(null);
            setBlockReason('');
          }
        }}
        title="Blokir Akun Konsumen"
        maxWidth="max-w-md"
      >
        {targetUser && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleToggleBlock(targetUser, true, blockReason);
            }}
            className="space-y-4"
          >
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1">
              <p className="font-bold">
                Anda akan memblokir akun: {targetUser.full_name || targetUser.email}
              </p>
              <p>
                Konsumen yang diblokir tidak akan dapat masuk ke akun maupun membuat pesanan baru hingga blokir dibuka kembali.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Alasan Pemblokiran (Opsional)
              </label>
              <textarea
                rows={3}
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder="Contoh: Spam pesanan fiktif atau unggah bukti transfer palsu"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={Boolean(processingId)}
                onClick={() => {
                  setTargetUser(null);
                  setBlockReason('');
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={Boolean(processingId)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition disabled:opacity-60"
              >
                <ShieldBan className="w-3.5 h-3.5" />
                {processingId ? 'Memblokir...' : 'Konfirmasi Blokir'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

