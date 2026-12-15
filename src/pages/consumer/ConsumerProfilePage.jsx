import React from 'react';
import { ProfileSettingsView } from '../../components/profile/ProfileSettingsView';

export function ConsumerProfilePage() {
  return (
    <ProfileSettingsView
      title="Profil & Pengaturan Akun"
      subtitle="Kelola foto profil, data pribadi, dan keamanan kata sandi akun Anda."
      fallbackName="Konsumen SERBIS"
      roleLabel="Konsumen"
    />
  );
}
