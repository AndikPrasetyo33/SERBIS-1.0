import React from 'react';
import { ProfileSettingsView } from '../../components/profile/ProfileSettingsView';

export function AdminProfilePage() {
  return (
    <ProfileSettingsView
      title="Profil Administrator"
      subtitle="Kelola foto profil, informasi akun administrator, dan keamanan kata sandi."
      fallbackName="Administrator"
      roleLabel="Administrator"
    />
  );
}
