import React, { useState, useEffect, useRef } from 'react';
import {
  User,
  Lock,
  ShieldCheck,
  Camera,
  Trash2,
  Crop,
  Mail,
  Calendar,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { formatDate } from '../../utils/formatters';
import { validateAvatarFile, uploadCroppedAvatar } from '../../utils/storage';
import { AvatarCropModal } from './AvatarCropModal';

export function ProfileSettingsView({
  title = 'Profil & Pengaturan Akun',
  subtitle = 'Kelola foto profil, data pribadi, dan keamanan kata sandi akun Anda.',
  fallbackName = 'Pengguna SERBIS',
  roleLabel,
}) {
  const {
    user,
    profile,
    avatarUrl,
    updateProfile,
    updateAvatar,
    removeAvatar,
    reloadProfile,
  } = useAuth();
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('profile');
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [pendingImageSrc, setPendingImageSrc] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
    }
  }, [profile]);

  const displayName = profile?.full_name || user?.email?.split('@')[0] || fallbackName;
  const initialLetter = (profile?.full_name || user?.email)?.[0]?.toUpperCase() || 'U';
  const resolvedRoleLabel = roleLabel || (profile?.role === 'admin' ? 'Administrator' : 'Konsumen');

  const handleAvatarFileSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;

    const validation = validateAvatarFile(file);
    if (!validation.valid) {
      toast.error(validation.error);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingImageSrc(reader.result);
        setCropModalOpen(true);
      }
    };
    reader.onerror = () => {
      toast.error('Gagal membaca file gambar.');
    };
    reader.readAsDataURL(file);
  };

  const handleAdjustExistingAvatar = () => {
    if (!avatarUrl) return;
    setPendingImageSrc(avatarUrl);
    setCropModalOpen(true);
  };

  const handleConfirmCroppedAvatar = async ({ blob, dataUrl }) => {
    if (!user) return;
    try {
      setUploadingAvatar(true);
      const uploadedUrl = await uploadCroppedAvatar(user.id, blob, dataUrl);
      await updateAvatar(uploadedUrl);
      setCropModalOpen(false);
      setPendingImageSrc('');
      toast.success('Foto profil berhasil diperbarui!');
    } catch (err) {
      console.error('Upload avatar error:', err);
      toast.error(err.message || 'Gagal mengunggah foto profil.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    try {
      setUploadingAvatar(true);
      await removeAvatar();
      toast.success('Foto profil berhasil dihapus.');
    } catch (err) {
      console.error('Remove avatar error:', err);
      toast.error('Gagal menghapus foto profil: ' + err.message);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error('Nama lengkap tidak boleh kosong.');
      return;
    }

    try {
      setSavingProfile(true);
      await updateProfile({ fullName: fullName.trim(), phone: phone.trim() });
      toast.success('Profil berhasil diperbarui!');
      await reloadProfile();
    } catch (err) {
      console.error('Update profile error:', err);
      toast.error('Gagal memperbarui profil: ' + err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    try {
      setSavingPassword(true);
      if (!isSupabaseConfigured) throw new Error('Supabase belum dikonfigurasi.');

      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      toast.success('Kata sandi berhasil diperbarui!');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      console.error('Update password error:', err);
      toast.error('Gagal memperbarui kata sandi: ' + err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{title}</h1>
        <p className="text-xs sm:text-sm text-slate-500">{subtitle}</p>
      </div>

      {/* 1. Profile Identity & Avatar Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="relative shrink-0 self-start">
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-navy-900 to-brand-600 text-white font-extrabold text-3xl flex items-center justify-center overflow-hidden shadow-md ring-4 ring-brand-50">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                initialLetter
              )}
              {uploadingAvatar && (
                <div className="absolute inset-0 bg-slate-900/50 rounded-2xl flex items-center justify-center">
                  <Loader2 className="w-6 h-6 text-white animate-spin" />
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={uploadingAvatar}
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-2 -right-2 w-9 h-9 rounded-xl bg-brand-600 hover:bg-brand-700 text-white flex items-center justify-center shadow-md border-2 border-white transition disabled:opacity-60"
              title="Pilih Foto Profil"
              aria-label="Pilih Foto Profil"
            >
              <Camera className="w-4 h-4" />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarFileSelect}
              className="hidden"
            />
          </div>

          <div className="flex-1 min-w-0 space-y-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 truncate">
                  {displayName}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-100 text-[10px] font-bold uppercase tracking-wider">
                  {resolvedRoleLabel}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {user?.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  Bergabung {formatDate(profile?.created_at || user?.created_at, false)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 font-semibold text-xs transition disabled:opacity-60"
              >
                <Camera className="w-3.5 h-3.5" />
                {avatarUrl ? 'Ganti Foto' : 'Tambah Foto Profil'}
              </button>

              {avatarUrl && (
                <>
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={handleAdjustExistingAvatar}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition disabled:opacity-60"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    Sesuaikan Bingkai
                  </button>
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={handleRemoveAvatar}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 font-semibold text-xs transition disabled:opacity-60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus Foto
                  </button>
                </>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              Format JPG, PNG, atau WEBP (maks. 5MB). Anda dapat memangkas &amp; menyesuaikan posisi foto di bingkai.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Tabbed Account Settings (Data Pribadi & Keamanan) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex border-b border-slate-200 bg-slate-50/70 p-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition ${
              activeTab === 'profile'
                ? 'bg-white text-brand-700 shadow-xs border border-slate-200'
                : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
            }`}
          >
            <User className="w-4 h-4" />
            Data Pribadi &amp; Akun
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition ${
              activeTab === 'security'
                ? 'bg-white text-brand-700 shadow-xs border border-slate-200'
                : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
            }`}
          >
            <Lock className="w-4 h-4" />
            Keamanan &amp; Kata Sandi
          </button>
        </div>

        <div className="p-6 sm:p-7">
          {activeTab === 'profile' ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block font-medium">Alamat Email</span>
                  <span className="font-semibold text-slate-800 text-sm break-all">
                    {user?.email}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block font-medium">Status Verifikasi</span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 text-sm mt-0.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Akun Aktif ({resolvedRoleLabel})
                  </span>
                </div>
              </div>

              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nomor WhatsApp / HP
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="081234567890"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl shadow-sm transition disabled:opacity-60"
                >
                  {savingProfile ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </form>
            </div>
          ) : (
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kata Sandi Baru (Minimal 6 karakter)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Konfirmasi Kata Sandi Baru
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <button
                type="submit"
                disabled={savingPassword}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl shadow-sm transition disabled:opacity-60"
              >
                {savingPassword ? 'Memperbarui...' : 'Ganti Kata Sandi'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Interactive Photo Crop & Frame Adjustment Modal */}
      <AvatarCropModal
        isOpen={cropModalOpen}
        imageSrc={pendingImageSrc}
        onClose={() => {
          setCropModalOpen(false);
          setPendingImageSrc('');
        }}
        onConfirm={handleConfirmCroppedAvatar}
        saving={uploadingAvatar}
      />
    </div>
  );
}
